// Generate the production worker after CRA emits its hashed bundles.
const fs = require("node:fs");
const { createHash } = require("node:crypto");
const manifest = require("./build/asset-manifest.json");
const template = fs.readFileSync("offline-worker.js", "utf8");
const core = ["index.html", "forma.svg", ...manifest.entrypoints];
// The only dynamic import in the application is the photo reader.
const lazy = Object.values(manifest.files)
  .filter((file) => file.endsWith(".js"))
  .map((file) => file.slice(file.indexOf("static/")))
  .filter((file) => !core.includes(file));
const ocr = fs
  .readdirSync("build/local-ocr")
  .map((file) => "local-ocr/" + file);
if (
  !core.some((file) => file.endsWith(".js")) ||
  ocr.length < 3 ||
  !lazy.length
) {
  throw new Error("Missing offline assets");
}
function version(files, source = "") {
  const hash = createHash("sha256").update(source);
  for (const file of files)
    hash.update(file).update(fs.readFileSync("build/" + file));
  return hash.digest("hex").slice(0, 16);
}
const config = {
  version: version(core, template),
  readerVersion: version([...lazy, ...ocr]),
  core,
  reader: [...lazy, ...ocr],
};
fs.writeFileSync(
  "build/sw.js",
  "const assets = " + JSON.stringify(config) + ";\n" + template,
);
