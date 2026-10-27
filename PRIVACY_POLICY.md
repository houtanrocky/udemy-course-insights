# Privacy policy — Udemy Course Insights

Updated: October 18, 2026. Applies to version 2.2.0 on Chrome, Firefox, and Edge.

Udemy Course Insights displays course creation and update dates. The developer does not collect, retain, sell, or receive your personal information through the extension. The extension contains no analytics, advertising, telemetry, or developer-operated backend.

## Information used in your browser

On Udemy course pages, the extension reads the course URL, course identifier, title, creation/update metadata, and relevant page elements. It uses these to find the current course, request its metadata, and position the creation-date panel. Opening the popup queries the selected tab and asks the Udemy content script for its current course snapshot. It does not monitor or retain your browsing history.

## Requests to Udemy

Course metadata is requested directly from the Udemy origin you are visiting, using its `/api-2.0/courses/` endpoint. Like other same-origin browser requests, these requests may include your existing Udemy session cookies, and Udemy receives ordinary network information such as your IP address and the course requested. The extension does not read passwords or extract cookies. Udemy handles its own service data under its privacy policy.

If the API is unavailable, the extension may use matching course metadata already embedded in the page. Creation dates are never inferred from reviews, publication dates, or last-update text.

## Storage and sharing

The current course snapshot exists temporarily in memory. There is no persistent local storage or remote database. The extension sends no course page content or personal information to the developer, analytics providers, advertisers, or other third parties. Its network requests for course data go only to Udemy.

Support and privacy links open GitHub when you choose them. The browse link opens Udemy. Those websites handle visits under their own policies. If you submit an issue, only share information you intend to make public; support issues are separate from extension operation.

## Permissions

Website access is limited to `https://*.udemy.com/*`, enabling course-page operation and access to the selected Udemy tab’s URL. Content scripts run only on matching `/course/` paths. The extension does not request the broad `tabs` permission, access to other websites, storage, or browsing-history permissions.

## Your controls and contact

Disable, restrict site access, or uninstall the extension through your browser’s extension settings. No developer-held extension data needs deletion.

Questions: [GitHub support](https://github.com/houtanrocky/chrome-extenstion-udemy-helper/issues). Developer: Hootan Rocky.

Changes to information handling will be documented here with an updated date. This independent extension is not affiliated with or endorsed by Udemy.
