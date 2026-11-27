# Udemy Course Insights

See the original creation date of a Udemy course alongside its latest update. The extension uses **WXT and React**, with Manifest V3 builds for Chrome, Firefox, and Edge.

![The packaged extension running on a labeled demonstration course](store-assets/screenshot-2.png)

## Features

- A distinct **Originally created** panel below the last-update metadata, with fallback placement and recovery when Udemy replaces page elements.
- A compact, accessible popup sharing the page’s metadata snapshot.
- Loading, unavailable, retry, timeout, and navigation handling. Publication and review dates are never substituted for creation dates.
- Isolated panel styles and lifecycle cleanup when WXT reloads the content script.
- Save up to three Udemy courses from the course panel or popup. In **Compare courses**, see creation dates, last updates, course lengths, average ratings, number of ratings, and total learners side by side. Opening a saved course refreshes its available details.
- Udemy-only website access in production. The comparison list stays in extension-local browser storage.

Udemy must expose its course-record creation date for it to be displayed. That date may differ from its public launch date. Course age is context, not a measure of content quality.

## Develop

Requires Node.js 22 or newer; Node 24 is recommended.

```sh
npm ci
npm run dev
npm run dev:firefox
npm run dev:edge
```

Run the development command for your browser. WXT provides automatic reload. To build without opening a browser:

```sh
npm run build
npm run build:firefox
npm run build:edge
npm run build:all
```

Load `.output/chrome-mv3` in Chrome or `.output/edge-mv3` in Edge. For Firefox, use **about:debugging → This Firefox → Load Temporary Add-on** and select `.output/firefox-mv3/manifest.json`. Refresh existing course tabs after installation. See [loading instructions](HOW_TO_LOAD.md).

Production and development output directories are separate. Never upload a development build; WXT may add permissions and code for its development server. The former Parcel `dist` directory is obsolete.

## Project layout

| Path | Responsibility |
| --- | --- |
| `wxt.config.mjs` | WXT, React, browser-specific manifest settings, ZIP configuration |
| `config/extension.mjs` | Shared name, description, hosts, course matches, Firefox identity |
| `entrypoints/course.content.js` | Content script entrypoint and WXT lifecycle context |
| `entrypoints/popup/` | Popup HTML and React mount |
| `src/` | Course metadata, page panel, popup, and styles |
| `public/icons/` | Packaged original icons |
| `test/` | Unit tests, real installed-extension browser tests, archive validation |

## Test

```sh
npx playwright install chromium firefox
npm test
```

The complete behavior suite runs against Chrome and Edge builds in Chromium. Page/content-script scenarios also run with the real add-on installed in actual Firefox through its local debugging protocol. No `browser.*` or `chrome.*` runtime APIs are mocked. Udemy requests use deterministic fixtures. Coverage includes placement recovery, navigation races, retries, popup states, injection safety, narrow layouts, keyboard access, reduced motion, and axe accessibility audits.

Playwright’s Firefox binary explicitly excludes `moz-extension://` documents from automation. Native Firefox popup checks are therefore manual; release checks prove its shared application JavaScript/CSS is byte-identical to the Chromium-tested bundles. This limitation is explicit in the project configuration, rather than counting simulated Firefox popup tests as native coverage.

Unit tests cover metadata parsing and date handling. Release tests validate each generated ZIP, permissions, manifest differences, source exclusions, and listing consistency. Firefox lint fails on errors or unexpected warnings; React DOM’s two framework-internal HTML setter warnings are documented and retained in its report.

Set `PLAYWRIGHT_EXECUTABLE_PATH` for an alternative Chromium or `PLAYWRIGHT_FIREFOX_EXECUTABLE_PATH` for a compatible Playwright Firefox binary. Cached builds are detected automatically. `HEADED=1` opens visible test browsers when desired. See [test details](test/README.md).

## Package for the stores

```sh
npm run package
npm run verify:sources
npm run screenshots
npm run verify:assets
npm run package:store
```

WXT creates browser archives and a Firefox review source archive in `.output/`; `npm run package` collects them in `artifacts/`:

- `udemy-course-insights-2.3.1-chrome.zip`
- `udemy-course-insights-2.3.1-firefox.zip`
- `udemy-course-insights-2.3.1-edge.zip`
- `udemy-course-insights-2.3.1-sources.zip`

`dist.zip` remains a copy of the Chrome archive for existing publishing workflows. `extension-store-kit-2.3.1.zip` bundles the release packages, review sources, images, listing copy, and privacy documents. See [publishing instructions](PUBLISHING.md).

The source archive uses an explicit allowlist, excluding local environment files, screenshots, editor settings, test output, and unrelated files. `verify:sources` installs and rebuilds that archive in a fresh temporary directory, then compares every Firefox output file with the original build.

Screenshots capture the actual packaged extension on a visibly labeled demonstration course with sample dates. Screenshot 2 combines real page and popup captures. Live Udemy encountered timeouts or access verification here; provenance and raw images are retained. Set `LIVE_COURSE_URL` to attempt a different live page. Inline browser text does not change Udemy’s public SEO; discoverability relies on the store listing.

## Privacy and support

Metadata requests go directly to the current Udemy origin using normal same-origin credentials. The browser stores only courses you add to the comparison, and you can remove them in the popup. See the [privacy policy](PRIVACY_POLICY.md).

[Report an issue](https://github.com/houtanrocky/udemy-course-insights/issues) · Created by Hootan Rocky. Independent project; not affiliated with or endorsed by Udemy.
