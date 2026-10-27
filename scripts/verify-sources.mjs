import { mkdtemp, mkdir, readFile, writeFile, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { unzipSync } from 'fflate';
import assert from 'node:assert/strict';

const root = path.resolve(import.meta.dirname, '..');
const pkg = JSON.parse(await readFile(path.join(root, 'package.json')));
const files = unzipSync(await readFile(path.join(root, `artifacts/${pkg.name}-${pkg.version}-sources.zip`)));
const workspace = await mkdtemp(path.join(tmpdir(), 'course-insights-source-review-'));
const npmCLI = process.env.npm_execpath;
if (!npmCLI || !path.isAbsolute(npmCLI)) throw new Error('Run this script with npm run verify:sources.');

async function run(args) {
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [npmCLI, ...args], { cwd: workspace, stdio: 'inherit', windowsHide: true });
    child.once('error', reject);
    child.once('exit', code => code === 0 ? resolve() : reject(new Error(`npm ${args.join(' ')} exited ${code}`)));
  });
}
async function list(directory, prefix = '') {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) result.push(...await list(path.join(directory, entry.name), `${prefix}${entry.name}/`));
    else result.push(prefix + entry.name);
  }
  return result.sort();
}
try {
  for (const [name, data] of Object.entries(files)) {
    const target = path.resolve(workspace, name);
    if (!target.startsWith(workspace + path.sep)) throw new Error(`Unsafe archive path: ${name}`);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, data);
  }
  await run(['ci', '--no-audit', '--no-fund']);
  await run(['run', 'build:firefox']);
  const rebuilt = path.join(workspace, '.output/firefox-mv3');
  const original = path.join(root, '.output/firefox-mv3');
  const names = await list(original);
  assert.deepEqual(await list(rebuilt), names, 'Rebuilt output file list changed');
  for (const name of names) assert.deepEqual(await readFile(path.join(rebuilt, name)), await readFile(path.join(original, name)), `${name} is not reproducible`);
  console.log(`Firefox source review: clean npm ci and rebuild match all ${names.length} output files byte-for-byte.`);
} finally {
  if (path.dirname(workspace) !== tmpdir() || !path.basename(workspace).startsWith('course-insights-source-review-')) throw new Error('Unexpected source review directory');
  await rm(workspace, { recursive: true, force: true, maxRetries: 4, retryDelay: 200 });
}
