# Publish the WXT builds

Version **2.3.1** fixes missing course durations and adds the course rating, number of ratings, and total learners to the comparison. Use the release notes, listing copy, and updated screenshots in `store-assets/` when updating the existing listing.

The production manifest is generated from `wxt.config.mjs`, `config/extension.mjs`, entrypoints, and the version in `package.json`. Do not edit output manifests directly. Keep the Firefox Gecko ID stable across releases; if this project already has a published AMO item under another ID, set that ID before submitting its update.

## Validate and package

```sh
npm ci
npx playwright install chromium firefox
npm test
npm run verify:sources
npm run screenshots
npm run verify:assets
npm run package:store
```

`npm test` calls `npm run package`, which uses WXT’s native `zip`, `zip:firefox`, and `zip:edge` commands. Those commands rebuild production targets before zipping. Runtime and source archives are copied to `artifacts/`, with hashes in `package-report.json`. The source archive includes only the explicit build-input allowlist.

| Store | Upload | Additional material |
| --- | --- | --- |
| Chrome Web Store | `udemy-course-insights-2.3.1-chrome.zip` | Existing listing copy, screenshots, icon, promo images, public privacy URL |
| Firefox Add-ons | `udemy-course-insights-2.3.1-firefox.zip` | `udemy-course-insights-2.3.1-sources.zip`, rebuild instructions from `SOURCE_CODE_REVIEW.md`, privacy disclosure |
| Microsoft Edge Add-ons | `udemy-course-insights-2.3.1-edge.zip` | Shared description, support/privacy links, and dashboard-specific image fields |

The full `artifacts/extension-store-kit-2.3.1.zip` bundles the packages and publishing materials. Upload the browser ZIP inside it, not the entire kit. Firefox ZIPs are unsigned submission packages; AMO supplies signing. No store credentials or automatic publication are configured.

Use [listing.json](store-assets/listing.json) for shared name/summary/support fields and [CHROME_STORE_DESCRIPTION.md](CHROME_STORE_DESCRIPTION.md) for detailed copy. Adapt category and image fields to the dashboard. Do not copy a Chrome store review/install link into other stores. The extension itself links only to shared GitHub support/privacy pages and Udemy browsing.

Publish the updated privacy policy before submission. Review the publisher-account contact, identity, distribution, and certification fields in each dashboard. No personal information is invented by the build. Check at least one accessible live Udemy course and the real toolbar popup; automated screenshots use a labeled demonstration course.

Production builds have Udemy-only website access and use `storage` for the comparison list. Submit the archives produced by `npm run package`.

See [WXT browser targeting](https://wxt.dev/guide/essentials/target-different-browsers.html), [WXT packaging guidance](https://wxt.dev/guide/essentials/publishing.html), and [Firefox source review instructions](https://extensionworkshop.com/documentation/publish/source-code-submission/).
