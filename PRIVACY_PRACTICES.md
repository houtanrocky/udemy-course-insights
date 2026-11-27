# Store privacy answers — version 2.3.1

These answers describe the current code. Review the dashboard questions as presented when submitting. Do not certify unreviewed declarations automatically.

## Single purpose

Help learners evaluate Udemy courses by showing course creation and update dates and comparing up to three saved courses by date, length, rating, rating count, and total learners.

## Host permission justification

The extension needs `https://*.udemy.com/*` to read the current Udemy course URL and course metadata, insert the creation-date panel on `/course/` pages, and fetch comparison fields directly from that Udemy origin. Page information is processed locally.

## Storage permission justification

Udemy Course Insights uses `storage` to keep up to three Udemy courses you add to Compare Courses. It saves each course’s URL, title, and available dates, length, rating, rating count, and learner count in your browser so your comparison is available after closing the popup or restarting the browser. You can remove saved courses at any time. The list stays in your browser and does not sync or get sent to the developer.

## Other permissions

WXT’s cross-browser `browser.tabs.query` can expose the selected Udemy URL under the existing Udemy host permission. The popup uses extension messaging to share the page’s course snapshot and can reload that course tab at the learner’s request.

Firefox additionally declares `browser_specific_settings.gecko.data_collection_permissions.required: ["none"]`, reflecting no developer collection or tracking. Direct Udemy requests are part of the course information feature and are disclosed in the policy. Preserve the Gecko ID when publishing future Firefox updates.

## Remote code

No remotely hosted code. All executable JavaScript, CSS, and React code is bundled in the ZIP. Udemy requests retrieve JSON metadata only. No eval, remote scripts, analytics scripts, or dynamic code downloads.

## Data handling

The developer collects no user data through the extension. Course URLs, identifiers, titles, dates, lengths, ratings, rating counts, and total learner counts are processed in the browser. If the learner adds a course to comparison, the extension keeps its canonical URL, title, and available comparison fields in browser-local storage until removal or uninstall. Visiting a saved course refreshes its available fields. Udemy receives normal same-origin metadata requests, which may include existing session cookies.

For dashboard questions about data collection, select the answers consistent with no developer collection and local feature processing. The publicly accessible privacy policy must disclose both local access and direct requests to Udemy; see [PRIVACY_POLICY.md](PRIVACY_POLICY.md).

## Reviewer instructions

1. Install the submitted ZIP. No extension account or subscription is required.
2. Open an accessible Udemy course landing page and refresh it if it was open before installation.
3. Look below the course’s last-update information for “Originally created.” If metadata placement is missing, the panel uses the heading or main content area.
4. Select “Add to comparison” on two Udemy course pages. In the extension popup, select “Compare courses” and check that available dates, lengths, ratings, rating counts, and total learner counts appear side by side. Remove a course and verify it disappears.
5. If Udemy blocks metadata access, the panel displays “Not available” and offers a retry. Missing dates are intentionally not guessed.
6. On other websites the popup explains how to open a course. The extension does not insert content there.

## Public policy publication

Publish the updated policy before submitting version 2.3.1. The proposed URL is `https://github.com/houtanrocky/udemy-course-insights/blob/master/PRIVACY_POLICY.md`, and the accessible HTML version is `privacy-policy.html` if hosted.

References: [Chrome Web Store user data policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), [permission minimization](https://developer.chrome.com/docs/webstore/program-policies/permissions).
