import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './test/e2e',
  fullyParallel: false,
  workers: 3,
  timeout: 30_000,
  expect: { timeout: 6000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  // Playwright's Firefox JugglerFrameChild explicitly excludes moz-extension
  // documents. Run native page coverage there; popup coverage runs in Chromium.
  projects: [{ name: 'chrome' }, { name: 'firefox', grepInvert: /@popup/ }, { name: 'edge' }],
});
