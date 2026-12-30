const fs = require("node:fs");
const path = require("node:path");
const dest = "public/local-ocr";
fs.mkdirSync(dest, { recursive: true });
for (const file of [
  "tesseract.js/dist/worker.min.js",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
]) {
  fs.copyFileSync(require.resolve(file), path.join(dest, path.basename(file)));
}
