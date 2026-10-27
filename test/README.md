# Automated checks

Install dependencies with `npm ci`, then browsers with `npx playwright install chromium firefox`. `npm test` runs unit checks, all production builds, browser tests, WXT packaging, release checks, and Firefox lint.

## Commands

| Command | Checks |
| --- | --- |
| `npm run test:unit` | Course URL restrictions, calendar validation, date/source separation, course identity, excluded review/instructor records, API fields, network errors |
| `npm run test:e2e` | Full Chrome/Edge target behavior plus native Firefox page behavior; requires `build:all` first |
| `npm run test:e2e -- --project=firefox` | Installed extension’s page behavior in actual Firefox |
| `npm run test:release` | WXT archive contents, runtime references, version/permissions, browser settings, Firefox sources, listing consistency; requires `package` first |
| `npm run lint:firefox` | Mozilla validation, failing on errors and unexpected warnings |
| `npm run verify:sources` | Fresh install/rebuild from the Firefox source ZIP and byte comparison; requires `package` |
| `npm run verify:assets` | Screenshot dimensions, opacity, capture version, and summary length |

Each E2E test starts a fresh profile and installs the production build from `.output/<target>-mv3`. Chrome and Edge target builds run in Playwright Chromium; this verifies Edge packaging/runtime code but is not a test of the branded Edge binary. Firefox runs its native engine, with the real temporary add-on installed over a loopback-only Remote Debugging Protocol connection. The test helper does not add test entrypoints, permissions, or code to production packages.

Playwright’s Firefox `JugglerFrameChild.jsm` returns early for `moz-extension://` documents, preventing popup page automation. Tests tagged `@popup` run on Chrome/Edge targets, and the Firefox project explicitly selects the page-only tests. Release tests confirm all application JavaScript and CSS is identical across the three packages. Native Firefox popup/toolbar behavior remains a manual release check. See the upstream [Firefox extension support discussion](https://github.com/microsoft/playwright/issues/7297).

Udemy HTTPS requests are intercepted with deterministic course fixtures, so tests do not depend on live Udemy access. The popup is opened in an inactive extension tab while the course tab remains selected. Actual extension messaging, tab queries, and reload APIs run without mocks. Toolbar window positioning remains a manual check.

The behavior suite covers preferred/changed/localized/hidden anchors, absent headings, main fallback, late page data, panel restoration, duplicate prevention, request reuse, timeouts, embedded metadata, malformed data, retries, navigation races, old IDs after route changes, style isolation, narrow screens, all popup states, retry/reload actions, HTML injection, reduced motion, keyboard access, WCAG audits, and avoiding access-verification pages.

Failed browser checks retain traces, screenshots, and an HTML report. Use `HEADED=1` when a visible browser is wanted, or set `PLAYWRIGHT_EXECUTABLE_PATH` / `PLAYWRIGHT_FIREFOX_EXECUTABLE_PATH` for compatible binaries. Existing Playwright caches are detected automatically.

Firefox lint retains two `UNSAFE_VAR_ASSIGNMENT` warnings from generated React DOM code. Only that exact warning in the popup’s framework chunk is allowed; application code never uses `dangerouslySetInnerHTML`. Other warnings and all errors fail validation. The report is saved to `artifacts/firefox-lint.json`.

The runtime dependency audit (`npm audit --omit=dev`) is separate from browser checks. At migration time, the full audit reports four development-only advisories in WXT/web-ext’s transitive Android tooling (`adbkit` → `node-forge`); these packages are not shipped in extension ZIPs. No patched `node-forge` release was available, and the framework was not force-downgraded to silence the report.

Live capture is separate (`npm run screenshots`). Before publishing, check the pinned toolbar popup and an accessible real course. Fixture tests cannot establish compatibility with future site changes or bypass Udemy access restrictions.
