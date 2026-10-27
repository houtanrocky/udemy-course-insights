import { chromium, firefox } from '@playwright/test';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { connectFirefox, freePort } from './firefox-rdp.mjs';
import { extension as metadata } from '../../config/extension.mjs';

export const root = path.resolve(import.meta.dirname, '../..');
export const dist = path.join(root, '.output/chrome-mv3');

async function executable(name = 'chromium') {
  const override = name === 'firefox' ? process.env.PLAYWRIGHT_FIREFOX_EXECUTABLE_PATH : process.env.PLAYWRIGHT_EXECUTABLE_PATH;
  if (override) return override;
  const engine = name === 'firefox' ? firefox : chromium;
  if (existsSync(engine.executablePath())) return engine.executablePath();
  const cache = process.platform === 'win32' ? path.join(process.env.LOCALAPPDATA, 'ms-playwright') : path.join(process.env.HOME, '.cache/ms-playwright');
  const versions = (await readdir(cache).catch(() => [])).filter(entry => new RegExp(`^${name}-\\d+$`).test(entry)).sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
  for (const version of versions) {
    const base = path.join(cache, version);
    for (const relative of ['firefox/firefox.exe', 'firefox/firefox', 'firefox/Nightly.app/Contents/MacOS/firefox', 'chrome-win/chrome.exe', 'chrome-win64/chrome.exe', 'chrome-linux/chrome', 'chrome-linux64/chrome', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium']) {
      if (existsSync(path.join(base, relative))) return path.join(base, relative);
    }
  }
  throw new Error(`Install ${name}: npx playwright install ${name}, or set its PLAYWRIGHT executable override.`);
}

async function removeProfile(profile) {
  if (path.dirname(profile) !== tmpdir() || !path.basename(profile).startsWith('course-insights-')) throw new Error('Unexpected profile path');
  await rm(profile, { recursive: true, force: true, maxRetries: 4, retryDelay: 150 });
}

async function launchFirefoxExtension(options = {}) {
  const profile = await mkdtemp(path.join(tmpdir(), 'course-insights-'));
  const port = await freePort();
  const uuid = '2d1c64a0-1220-4b39-8d26-fcb477785498';
  let context;
  let remote;
  try {
    context = await firefox.launchPersistentContext(profile, {
      executablePath: await executable('firefox'),
      headless: process.env.HEADED !== '1',
      viewport: { width: 1280, height: 800 },
      args: ['--start-debugger-server', String(port)],
      firefoxUserPrefs: {
        'devtools.debugger.remote-enabled': true,
        'devtools.debugger.prompt-connection': false,
        'devtools.chrome.enabled': true,
        'devtools.debugger.force-local': true,
        'extensions.originControls.grantByDefault': true,
        'extensions.webextensions.uuids': JSON.stringify({ [metadata.firefoxId]: uuid }),
      },
      ...options,
    });
    remote = await connectFirefox(port);
    const directory = path.join(root, '.output/firefox-mv3');
    const installed = await remote.install(directory);
    if (installed.id !== metadata.firefoxId) throw new Error('Firefox add-on did not load');
    const addons = await remote.addons();
    const descriptor = addons.addons.find(item => item.id === metadata.firefoxId);
    const manifest = JSON.parse(await readFile(path.join(directory, 'manifest.json'), 'utf8'));
    return { context, id: metadata.firefoxId, manifest, popupURL: new URL(manifest.action.default_popup, descriptor.manifestURL).href, close: async () => {
      remote.disconnect();
      await context.close();
      await removeProfile(profile);
    } };
  } catch (error) {
    remote?.disconnect();
    await context?.close();
    await removeProfile(profile);
    throw error;
  }
}

export async function launchExtension(options = {}) {
  const { target = 'chrome', ...launchOptions } = options;
  if (target === 'firefox') return launchFirefoxExtension(launchOptions);
  if (!['chrome', 'edge'].includes(target)) throw new Error(`Unsupported Chromium target: ${target}`);
  const directory = path.join(root, `.output/${target}-mv3`);
  const profile = await mkdtemp(path.join(tmpdir(), 'course-insights-'));
  const context = await chromium.launchPersistentContext(profile, {
    executablePath: await executable(),
    channel: 'chromium',
    headless: process.env.HEADED !== '1',
    viewport: { width: 1280, height: 800 },
    args: [`--disable-extensions-except=${directory}`, `--load-extension=${directory}`],
    ...launchOptions,
  });
  const manager = await context.newPage();
  await manager.goto('chrome://extensions/');
  const extensions = await manager.evaluate(() => new Promise(resolve => chrome.developerPrivate.getExtensionsInfo({ includeDisabled: true, includeTerminated: true }, resolve)));
  const installed = extensions.find(item => item.name === 'Udemy Course Insights');
  if (!installed) {
    await context.close();
    await removeProfile(profile);
    throw new Error('Built extension did not load in Chromium.');
  }
  const manifest = JSON.parse(await readFile(path.join(directory, 'manifest.json'), 'utf8'));
  const popupURL = `chrome-extension://${installed.id}/${manifest.action.default_popup}`;
  await manager.close();
  return { context, id: installed.id, popupURL, manifest, close: async () => {
    await context.close();
    // Only the temporary profile created by this invocation is removed.
    await removeProfile(profile);
  } };
}

export async function openPopup(extension, coursePage) {
  const popup = await extension.context.newPage();
  await coursePage.bringToFront();
  // Load the real packaged popup in an inactive extension tab. Its tabs.query
  // sees the selected course, just as it does in an action popup; no API mocks.
  await popup.goto(extension.popupURL, { waitUntil: 'domcontentloaded', timeout: 8000 });
  return popup;
}
