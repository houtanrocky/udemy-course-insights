# Privacy policy — Udemy Course Insights

Updated November 27, 2026. Applies to version 2.3.1 on Chrome, Firefox, and Edge.

Udemy Course Insights displays course creation and update dates and lets you compare up to three saved courses. The developer does not collect, retain, sell, or receive your personal information through the extension. The extension contains no analytics, advertising, telemetry, or developer-operated backend.

## Information used in your browser

On Udemy course pages, the extension reads the course URL, identifier, title, creation and update dates, length, rating, rating count, total learner count, and relevant page elements. Opening the popup queries the selected tab and asks the Udemy content script for its current course snapshot.

## Requests to Udemy

Course metadata is requested directly from the Udemy origin you are visiting, using its `/api-2.0/courses/` endpoint. Like other same-origin browser requests, these requests may include your existing Udemy session cookies, and Udemy receives ordinary network information such as your IP address and the course requested. The extension does not read passwords or extract cookies. Udemy handles its own service data under its privacy policy.

If the API is unavailable, the extension may use matching course metadata already embedded in the page. Creation dates are never inferred from reviews, publication dates, or last-update text.

## Storage and sharing

The current course snapshot exists temporarily in memory. When you select “Add to comparison,” the extension saves the course’s title, course URL without tracking parameters or fragments, and available dates, length, rating, rating count, and total learner count in extension-local browser storage. Visiting a saved course updates its available details. The list stays in the browser profile across browser sessions and is not synced or transferred. Course metadata requests go only to Udemy.

Support and privacy links open GitHub when you choose them. The browse link opens Udemy. Those websites handle visits under their own policies. If you submit an issue, only share information you intend to make public; support issues are separate from extension operation.

## Permissions

Website access is limited to `https://*.udemy.com/*`, enabling course-page operation and access to the selected Udemy tab’s URL. Content scripts run only on matching `/course/` paths. The `storage` permission saves and manages your comparison list.

## Your controls and contact

Remove a saved course in the popup to delete it from the list. Uninstalling the extension clears its local storage. You can also disable the extension or restrict its site access through your browser’s extension settings.

Questions: [GitHub support](https://github.com/houtanrocky/udemy-course-insights/issues). Developer: Hootan Rocky.

Changes to information handling will be documented here with an updated date. This independent extension is not affiliated with or endorsed by Udemy.
