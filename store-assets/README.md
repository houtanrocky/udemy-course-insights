# Store submission kit

The PNGs are finished upload assets. HTML mockups and drawn fake screenshots have been replaced. Review [listing.json](listing.json) and [the description](../CHROME_STORE_DESCRIPTION.md) for dashboard text.

| Asset | Dimensions | Purpose |
| --- | --- | --- |
| `store-icon.png` | 128 × 128 | Store icon; calendar/play mark representing a video course's creation date, with transparent padding |
| `small-promo-tile.png` | 440 × 280 | Required small promotional image |
| `marquee-promo-tile.png` | 1400 × 560 | Optional marquee promotional image |
| `screenshot-2.png` | 1280 × 800 | Recommended first image, showing two courses compared in the popup |
| `screenshot-1.png` | 1280 × 800 | Course page creation-date panel |
| `screenshot-3.png` | 1280 × 800 | Light layout and fallback placement |

Promo and screenshot PNGs are opaque, with full-size canvases. SVG sources are included for promotional artwork and the icon. Do not upload raw diagnostic images or SVG files as store screenshots.

## Screenshot authenticity

All extension UI in the screenshots comes from the **actual built extension loaded in Chromium**, using actual Chrome extension messaging. The surrounding page is a visibly labeled demonstration course with sample metadata, served at an intercepted Udemy URL. It is not a live Udemy course or a reconstruction of the extension UI.

Screenshot 2 combines a course page capture with an unscaled capture of the comparison popup after saving two demonstration courses. `raw/popup.png` preserves the popup capture. `raw/narrow-layout.png` shows the panel on a narrow viewport. `capture-provenance.json` records the version, browser, source, and live capture attempt. The live Udemy response was an access verification page.

## Reproduce

```sh
npm run generate-icons
npm run generate-store-assets
npm run build
npm run screenshots
npm run verify:assets
npm run package
npm run verify:sources
npm run package:store
```

`npm run screenshots` tries an unmodified live Udemy page first, then captures deterministic demonstration pages. Set `LIVE_COURSE_URL` to try a different publicly accessible course. If available, a live page capture is saved separately to `raw/live-course.png`; dates are never invented for a live page.

`artifacts/extension-store-kit-2.3.1.zip` bundles WXT’s Chrome, Firefox, and Edge ZIPs, Firefox review sources, upload images, listing text, privacy files, and capture provenance. Upload the browser ZIP inside it to the relevant store. See [PUBLISHING.md](../PUBLISHING.md) for store-specific instructions.

## Submit

1. Run `npm test`, `npm run verify:assets`, and `npm run package`.
2. Publish the updated public privacy policy and support documentation from this repository. Check that the public URLs in `listing.json` show the updated files. Local edits are not public until published.
3. Upload `artifacts/udemy-course-insights-2.3.1-chrome.zip` (also saved as `dist.zip`) to the existing Chrome store item. Firefox and Edge use the browser-specific ZIPs listed in `PUBLISHING.md`.
4. Copy the name, summary, and detailed description into the dashboard. Use the available learning/education category and English as the language. Set website, support, and privacy URLs from `listing.json`.
5. Upload the icon, small promo, optional marquee, and the three screenshots in the order above. The demonstration disclosure is included in the description.
6. Complete the privacy answers using [PRIVACY_PRACTICES.md](../PRIVACY_PRACTICES.md). No broad tabs permission or remote code is used. Review any dashboard certifications before selecting them.
7. Paste reviewer instructions from that file. Verify on an accessible live course before submission because this environment could not reach Udemy.
8. Review and submit through the publisher account. This task prepares assets and a ZIP; it does not publish the extension.

Developer contact email, account identity, distribution choices, and legal/trader declarations must come from the publisher account; no personal details are fabricated in this kit.

## Discoverability

The summary and description explain course creation dates, course age, and last updates in natural language. Keep the listing focused and accurate. Provide working support/privacy links and screenshots matching the release. Do not add repetitive keyword lists or promise rankings. Inserting text into a browser page does not change Udemy’s public SEO.

Requirements checked against Google’s [image specifications](https://developer.chrome.com/docs/webstore/images) and [listing recommendations](https://developer.chrome.com/docs/webstore/best-listing) on October 18, 2026.
