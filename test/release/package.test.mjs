import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { unzipSync, strFromU8 } from 'fflate';
import path from 'node:path';
import { extension } from '../../config/extension.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const pkg = JSON.parse(await readFile(path.join(root, 'package.json')));
const archives = {};
for (const target of ['chrome', 'firefox', 'edge', 'sources']) {
  archives[target] = unzipSync(await readFile(path.join(root, `artifacts/${pkg.name}-${pkg.version}-${target}.zip`)));
}
const manifestOf = target => JSON.parse(strFromU8(archives[target]['manifest.json']));

async function outputFiles(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = {};
  for (const entry of entries) {
    const relative = prefix + entry.name;
    if (entry.isDirectory()) Object.assign(files, await outputFiles(path.join(directory, entry.name), relative + '/'));
    else files[relative] = await readFile(path.join(directory, entry.name));
  }
  return files;
}

for (const target of ['chrome', 'firefox', 'edge']) {
  test(`${target}: WXT archive matches every generated runtime file`, async () => {
    const files = await outputFiles(path.join(root, `.output/${target}-mv3`));
    assert.deepEqual(Object.keys(archives[target]).sort(), Object.keys(files).sort());
    for (const [name, data] of Object.entries(files)) assert.deepEqual(Buffer.from(archives[target][name]), data, name);
    for (const name of Object.keys(files)) assert.ok(!/\.env|\.map$|test\/|README|store-assets|node_modules|\.wxt\//i.test(name), name);
  });

  test(`${target}: production permissions and entrypoints preserve the single purpose`, () => {
    const manifest = manifestOf(target);
    assert.equal(manifest.version, pkg.version);
    assert.equal(manifest.name, extension.name);
    assert.equal(manifest.manifest_version, 3);
    assert.deepEqual(manifest.background, target === 'firefox' ? { scripts: ['background.js'] } : { service_worker: 'background.js' });
    assert.deepEqual(manifest.permissions, ['storage']);
    assert.deepEqual(manifest.host_permissions, extension.hosts);
    assert.equal(manifest.action.default_popup, 'popup.html');
    assert.deepEqual(manifest.content_scripts.flatMap(script => script.matches), extension.matches);
    assert.ok(manifest.content_scripts.every(script => script.run_at === 'document_end'));
    const archive = archives[target];
    const paths = [...Object.values(manifest.icons), 'background.js', manifest.action.default_popup, ...manifest.content_scripts.flatMap(script => [...script.js, ...(script.css || [])])];
    const html = strFromU8(archive[manifest.action.default_popup]);
    for (const match of html.matchAll(/(?:src|href)=["']([^"']+)/g)) paths.push(match[1].replace(/^\//, ''));
    for (const name of paths) assert.ok(archive[name]?.length > 0, name);
    assert.ok(!Object.keys(archive).some(name => name.includes('localhost')));
  });
}

test('Firefox has the stable identity and consent metadata; Chromium excludes Firefox settings', () => {
  const firefox = manifestOf('firefox');
  assert.equal(firefox.browser_specific_settings.gecko.id, extension.firefoxId);
  assert.deepEqual(firefox.browser_specific_settings.gecko.data_collection_permissions.required, ['none']);
  assert.equal(firefox.minimum_chrome_version, undefined);
  for (const target of ['chrome', 'edge']) {
    assert.equal(manifestOf(target).browser_specific_settings, undefined);
    assert.equal(manifestOf(target).minimum_chrome_version, '120');
  }
});

test('Firefox and Edge ship exactly the same application JS and CSS verified in Chromium', () => {
  const runtimeFiles = Object.keys(archives.chrome).filter(name => /\.(js|css)$/.test(name));
  assert.ok(runtimeFiles.some(name => name.startsWith('chunks/popup-')));
  for (const target of ['firefox', 'edge']) {
    assert.deepEqual(Object.keys(archives[target]).filter(name => /\.(js|css)$/.test(name)).sort(), runtimeFiles.slice().sort());
    for (const name of runtimeFiles) assert.deepEqual(archives[target][name], archives.chrome[name], `${target}: ${name}`);
  }
});

test('Firefox source archive contains rebuild inputs and no local or unrelated files', () => {
  const files = archives.sources;
  for (const name of ['package.json', 'package-lock.json', 'wxt.config.mjs', 'config/extension.mjs', 'jsconfig.json', 'entrypoints/course.content.js', 'entrypoints/background.js', 'entrypoints/popup/index.html', 'entrypoints/popup/main.jsx', 'src/content.js', 'src/App.jsx', 'src/comparison.mjs', 'SOURCE_CODE_REVIEW.md']) assert.ok(files[name]?.length > 0, name);
  for (const name of Object.keys(files)) {
    assert.ok(!/(^|\/)\.|node_modules|^artifacts\/|^dist|store-assets|^test\/|\.zip$/i.test(name), name);
    assert.ok(!name.includes('..'));
  }
  assert.equal(JSON.parse(strFromU8(files['package.json'])).scripts.postinstall, 'wxt prepare');
});

test('store metadata and legacy Chrome ZIP stay consistent with current WXT releases', async () => {
  const listing = JSON.parse(await readFile(path.join(root, 'store-assets/listing.json')));
  const manifest = manifestOf('chrome');
  assert.equal(listing.version, pkg.version);
  assert.equal(listing.name, manifest.name);
  assert.equal(listing.summary, manifest.description);
  assert.ok(listing.summary.length <= 132);
  assert.equal(listing.website, manifest.homepage_url);
  assert.deepEqual(await readFile(path.join(root, 'dist.zip')), await readFile(path.join(root, `artifacts/${pkg.name}-${pkg.version}-chrome.zip`)));
});
