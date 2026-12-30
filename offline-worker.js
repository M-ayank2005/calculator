/* global assets */
const prefix = 'forma-' + self.registration.scope + '-';
const cacheName = prefix + assets.version;
const urlFor = path => new URL(path, self.registration.scope).href;
const allowed = new Set([...assets.core, ...assets.ocr].map(urlFor));

async function addFiles(files) {
  const cache = await caches.open(cacheName);
  const missing = [];
  for (const file of files) {
    const url = urlFor(file);
    if (!(await cache.match(url))) missing.push(new Request(url, { cache: 'reload' }));
  }
  if (missing.length) await cache.addAll(missing);
}

// Keep an existing release active until all its tabs have closed.
self.addEventListener('install', event => event.waitUntil(addFiles(assets.core)));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
  }
  await self.clients.claim();
})()));

// A large or failed OCR download must not prevent offline calculator use.
let preparing;
self.addEventListener('message', event => {
  if (event.data !== 'prepare-offline') return;
  if (!preparing) {
    preparing = addFiles(assets.core)
      .then(() => addFiles(assets.ocr).then(() => 'ready', () => 'basic'))
      .catch(() => 'unavailable')
      .finally(() => { preparing = null; });
  }
  event.waitUntil(preparing.then(status => event.source.postMessage({ offlineStatus: status })));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const entry = urlFor('index.html');
  const page = url.origin + url.pathname;
  const key = request.mode === 'navigate' && (page === self.registration.scope || page === entry)
    ? entry : request.url;
  if (!allowed.has(key)) return;
  event.respondWith(caches.match(key, { cacheName }).then(hit => hit || fetch(request)));
});
