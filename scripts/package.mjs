// WXT owns extension/source archives. This copies its outputs into one release folder.
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const root = path.resolve(import.meta.dirname, '..');
const pkg = JSON.parse(await readFile(path.join(root, 'package.json')));
const output = path.join(root, 'artifacts');
await mkdir(output, { recursive: true });
const packages = [];
for (const browser of ['chrome', 'firefox', 'edge', 'sources']) {
  const filename = `${pkg.name}-${pkg.version}-${browser}.zip`;
  const input = path.join(root, '.output', filename);
  const data = await readFile(input);
  await copyFile(input, path.join(output, filename));
  packages.push({ browser, filename, bytes: data.length, sha256: createHash('sha256').update(data).digest('hex') });
  if (browser === 'chrome') await copyFile(input, path.join(root, 'dist.zip'));
}
await writeFile(path.join(output, 'package-report.json'), JSON.stringify({ version: pkg.version, packages }, null, 2) + '\n');
console.log(`Copied ${packages.length} WXT archives into artifacts/ (Chrome, Firefox, Edge, and Firefox review sources).`);
