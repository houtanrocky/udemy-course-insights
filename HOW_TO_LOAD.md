# Load the WXT extension locally

1. Install Node.js 22 or newer and run `npm ci`.
2. Run `npm run build:all`, or build just your browser using a command below.
3. Load the generated output for your browser:

| Browser | Build | Load |
| --- | --- | --- |
| Chrome | `npm run build` | `chrome://extensions` → Developer mode → Load unpacked → `.output/chrome-mv3` |
| Edge | `npm run build:edge` | `edge://extensions` → Developer mode → Load unpacked → `.output/edge-mv3` |
| Firefox | `npm run build:firefox` | `about:debugging` → This Firefox → Load Temporary Add-on → `.output/firefox-mv3/manifest.json` |

Refresh an accessible Udemy course page and look for **Originally created** below the last-update details. Click the extension icon for the popup. Missing metadata is shown as **Not available**; it is never guessed.

For development with automatic reload, use `npm run dev`, `npm run dev:firefox`, or `npm run dev:edge`. WXT opens the development browser. Production builds require Chrome/Edge 120+ or Firefox desktop 140+.

Unload the old Parcel extension before loading the WXT output. The old `dist` folder is obsolete and can contain stale code. After a manual production rebuild, reload the extension and refresh course tabs.

Run `npm test` for all automated checks. `npm run package` creates store packages in `artifacts/`; Firefox also needs the source archive for review. See [PUBLISHING.md](PUBLISHING.md).
