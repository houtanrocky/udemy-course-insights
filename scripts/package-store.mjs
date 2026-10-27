import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { zipSync } from 'fflate';

const root = path.resolve(import.meta.dirname, '..');
const manifest = JSON.parse(await readFile(path.join(root, '.output/chrome-mv3/manifest.json')));
const report = JSON.parse(await readFile(path.join(root, 'artifacts/package-report.json')));
if (report.version !== manifest.version) throw new Error('Build the current release with npm run package first.');
const paths = [
  'CHROME_STORE_DESCRIPTION.md', 'PRIVACY_POLICY.md', 'PRIVACY_PRACTICES.md', 'privacy-policy.html',
  'PUBLISHING.md', 'SOURCE_CODE_REVIEW.md',
  'store-assets/README.md', 'store-assets/listing.json', 'store-assets/capture-provenance.json',
  'store-assets/store-icon.png', 'store-assets/small-promo-tile.png', 'store-assets/marquee-promo-tile.png',
  'store-assets/screenshot-1.png', 'store-assets/screenshot-2.png', 'store-assets/screenshot-3.png',
  'store-assets/raw/popup.png', 'store-assets/raw/narrow-layout.png',
];
const files = {};
for (const file of paths) files[file] = await readFile(path.join(root, file));
for (const item of report.packages) files[item.filename] = await readFile(path.join(root, 'artifacts', item.filename));
const directory = path.join(root, 'artifacts');
await mkdir(directory, { recursive: true });
const name = `extension-store-kit-${manifest.version}.zip`;
await writeFile(path.join(directory, name), zipSync(files, { level: 9 }));
console.log(`Created artifacts/${name} with ${Object.keys(files).length} files.`);
