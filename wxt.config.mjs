import { defineConfig } from 'wxt';
import { extension } from './config/extension.mjs';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  imports: false,
  manifestVersion: 3,
  manifest: ({ browser }) => ({
    name: extension.name,
    description: extension.description,
    author: extension.author,
    homepage_url: extension.homepage,
    host_permissions: extension.hosts,
    permissions: ['storage'],
    action: { default_title: extension.name },
    icons: Object.fromEntries([16, 32, 48, 128].map(size => [size, `icons/icon${size}.png`])),
    ...(browser === 'firefox' ? {
      browser_specific_settings: {
        gecko: {
          id: extension.firefoxId,
          strict_min_version: '140.0',
          data_collection_permissions: { required: ['none'] },
        },
        gecko_android: { strict_min_version: '142.0' },
      },
    } : { minimum_chrome_version: '120' }),
  }),
  vite: () => ({ build: { sourcemap: false, target: ['chrome120', 'firefox140'] } }),
  zip: {
    artifactTemplate: '{{name}}-{{version}}-{{browser}}.zip',
    sourcesTemplate: '{{name}}-{{version}}-sources.zip',
    includeSources: ['package.json', 'package-lock.json', 'wxt.config.mjs', 'jsconfig.json', 'config/**', 'entrypoints/**', 'src/**', 'public/**', 'SOURCE_CODE_REVIEW.md'],
    excludeSources: ['.env', '.env.*', 'artifacts/**', 'dist/**', 'dist.zip', 'store-assets/**', 'test-results/**', 'playwright-report/**', '.idea/**'],
  },
});
