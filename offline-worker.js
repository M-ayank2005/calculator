/* global assets */
const prefix = "forma-" + self.registration.scope + "-";
const coreCache = prefix + assets.version;
const readerCache = prefix + "reader-" + assets.readerVersion;
const urlFor = (path) => new URL(path, self.registration.scope).href;
const core = new Set(assets.core.map(urlFor));
const reader = new Set(assets.reader.map(urlFor));

async function ensure(name, urls, download = true) {
  const cache = await caches.open(name);
  const missing = [];
  for (const url of urls) {
    if (await cache.match(url)) continue;
    if (!download) return false;
    // Reuse the browser's copy of the content-hashed JS and CSS from the page load.
    missing.push(
      new Request(url, {
        cache: url.startsWith(urlFor("static/")) ? "force-cache" : "no-cache",
      }),
    );
  }
  if (missing.length) await cache.addAll(missing);
  return true;
}

// Keep an existing release active until all its tabs have closed.
self.addEventListener("install", (event) =>
  event.waitUntil(ensure(coreCache, core)),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== coreCache && key !== readerCache)
          await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  ),
);

let download;
self.addEventListener("message", (event) => {
  if (event.data === "prepare-offline") {
    event.waitUntil(
      ensure(coreCache, core)
        .then(
          () => "ready",
          () => "unavailable",
        )
        .then((offlineStatus) => event.source.postMessage({ offlineStatus })),
    );
    return;
  }
  if (event.data === "download-reader" && !download) {
    download = ensure(readerCache, reader).finally(() => {
      download = null;
    });
  }
  if (["reader-status", "download-reader"].includes(event.data)) {
    const check = download || ensure(readerCache, reader, false);
    event.waitUntil(
      check
        .then(
          (ready) => (ready ? "ready" : "available"),
          () => "failed",
        )
        .then((readerStatus) => event.source.postMessage({ readerStatus })),
    );
  }
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const entry = urlFor("index.html");
  const page = url.origin + url.pathname;
  const key =
    request.mode === "navigate" &&
    (page === self.registration.scope || page === entry)
      ? entry
      : request.url;
  const cacheName = core.has(key)
    ? coreCache
    : reader.has(key)
      ? readerCache
      : null;
  if (!cacheName) return;
  event.respondWith(
    caches.match(key, { cacheName }).then((hit) => hit || fetch(request)),
  );
});
