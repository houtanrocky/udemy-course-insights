# Store privacy answers — version 2.2.0

These answers describe the current code. Review the dashboard questions as presented when submitting. Do not certify unreviewed declarations automatically.

## Single purpose

Display the creation date reported in Udemy course metadata alongside its last update, directly on course pages and in a popup, to help learners understand course age.

## Host permission justification

The extension needs `https://*.udemy.com/*` to read the current Udemy course URL and course metadata, insert the creation-date panel on `/course/` pages, and fetch creation/update fields directly from that Udemy origin. It has no website access outside Udemy. Page information is processed locally and is not uploaded to the developer.

## Other permissions

Production builds have no `tabs`, storage, scripting, activeTab, or history permission. WXT’s cross-browser `browser.tabs.query` can expose the selected Udemy URL under the existing Udemy host permission; the popup uses extension messaging to share the page’s course snapshot. The optional refresh button reloads that course tab at the user’s request. WXT development builds may request extra permissions for live reload; do not submit development builds.

Firefox additionally declares `browser_specific_settings.gecko.data_collection_permissions.required: ["none"]`, reflecting no developer collection or tracking. Direct Udemy requests are part of the course information feature and are disclosed in the policy. Preserve the Gecko ID when publishing future Firefox updates.

## Remote code

No remotely hosted code. All executable JavaScript, CSS, and React code is bundled in the ZIP. Udemy requests retrieve JSON metadata only. No eval, remote scripts, analytics scripts, or dynamic code downloads.

## Data handling

The developer collects no user data through the extension. Course URLs, identifiers, titles, and dates are processed in browser memory to provide the feature. No persistent storage, analytics, profiling, advertising, sales, or transfer to developer servers. Udemy receives normal same-origin metadata requests, which may include existing session cookies. The extension does not extract credentials or cookies. Voluntarily opening GitHub support/privacy links or Udemy browsing links is separate website activity.

For dashboard questions about data collection, select the answers consistent with no developer collection and local feature processing. The publicly accessible privacy policy must disclose both local access and direct requests to Udemy; see [PRIVACY_POLICY.md](PRIVACY_POLICY.md).

## Reviewer instructions

1. Install the submitted ZIP. No extension account or subscription is required.
2. Open an accessible Udemy course landing page and refresh it if it was open before installation.
3. Look below the course’s last-update information for “Originally created.” If metadata placement is missing, the panel uses the heading or main content area.
4. Open the extension popup to see the same course’s dates.
5. If Udemy blocks metadata access, the panel displays “Not available” and offers a retry. Missing dates are intentionally not guessed.
6. On other websites the popup explains how to open a course. The extension does not insert content there.

## Public policy publication

Publish the updated policy before submitting version 2.2.0. The proposed URL is `https://github.com/houtanrocky/chrome-extenstion-udemy-helper/blob/master/PRIVACY_POLICY.md`, and the accessible HTML version is `privacy-policy.html` if hosted. The updated local files are not made public by building or packaging.

References: [Chrome Web Store user data policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), [permission minimization](https://developer.chrome.com/docs/webstore/program-policies/permissions).
