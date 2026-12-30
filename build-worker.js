// Build the offline asset list after CRA has emitted its hashed bundles.
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const manifest = require('./build/asset-manifest.json');
const template = fs.readFileSync('offline-worker.js', 'utf8');
const core = ['index.html', 'forma.svg', ...Object.values(manifest.files)
  .filter(file => /\.(css|js)$/.test(file))
  .map(file => file.slice(file.indexOf('static/')))];
const ocr = fs.readdirSync('build/local-ocr').map(file => 'local-ocr/' + file);
if (!core.some(file => file.endsWith('.js')) || ocr.length < 3) {
  throw new Error('Missing offline assets');
}
const hash = createHash('sha256').update(template);
for (const file of [...core, ...ocr]) {
  hash.update(file).update(fs.readFileSync('build/' + file));
}
const config = { version: hash.digest('hex').slice(0, 16), core, ocr };
fs.writeFileSync('build/sw.js', 'const assets = ' + JSON.stringify(config) + ';\n' + template);
