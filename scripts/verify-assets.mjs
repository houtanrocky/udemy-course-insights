import sharp from 'sharp';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const expected = [['store-icon.png', 128, 128], ['small-promo-tile.png', 440, 280], ['marquee-promo-tile.png', 1400, 560], ...[1, 2, 3].map(i => [`screenshot-${i}.png`, 1280, 800])];
for (const [file, width, height] of expected) {
  const meta = await sharp(path.join(root, 'store-assets', file)).metadata();
  assert.equal(meta.width, width, `${file} width`);
  assert.equal(meta.height, height, `${file} height`);
  assert.equal(meta.format, 'png');
  if (!file.includes('icon')) assert.equal(meta.hasAlpha, false, `${file} must be opaque`);
}
const provenance = JSON.parse(await readFile(path.join(root, 'store-assets/capture-provenance.json')));
const manifest = JSON.parse(await readFile(path.join(root, '.output/chrome-mv3/manifest.json')));
assert.equal(provenance.extensionVersion, manifest.version);
assert.equal(provenance.screenshots.length, 3);
assert.ok(manifest.description.length <= 132);
console.log(`Verified ${expected.length} assets, capture provenance, and summary length.`);
