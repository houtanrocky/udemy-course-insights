import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';

const root = path.resolve(import.meta.dirname, '..');
const cli = fileURLToPath(new URL('./bin/web-ext.js', import.meta.resolve('web-ext')));
const result = spawnSync(process.execPath, [cli, 'lint', '--source-dir', '.output/firefox-mv3', '--output', 'json', '--no-config-discovery'], { cwd: root, encoding: 'utf8' });
if (result.error) throw result.error;
if (!result.stdout.trim()) throw new Error(result.stderr || 'Firefox validation produced no report');
const report = JSON.parse(result.stdout);
await mkdir(path.join(root, 'artifacts'), { recursive: true });
await writeFile(path.join(root, 'artifacts/firefox-lint.json'), JSON.stringify(report, null, 2) + '\n');
// React DOM contains framework-internal HTML setters. App code never uses
// dangerouslySetInnerHTML; the injection regression runs in actual Firefox.
// Permit this warning only in the generated React popup chunk, never app code.
const unexpected = (report.warnings || []).filter(item => !(item.code === 'UNSAFE_VAR_ASSIGNMENT' && /^chunks\/popup-[\w-]+\.js$/.test(item.file || '')));
const errors = report.errors || [];
console.log(`Firefox validation: ${errors.length} errors, ${(report.warnings || []).length} known React warnings, ${unexpected.length} unexpected warnings.`);
if (result.status !== 0 || errors.length || unexpected.length) {
  console.error(JSON.stringify({ errors, unexpectedWarnings: unexpected }, null, 2));
  process.exitCode = 1;
}
