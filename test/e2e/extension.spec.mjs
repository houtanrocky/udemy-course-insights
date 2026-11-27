import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { launchExtension, openPopup } from '../helpers/browser.mjs';
import { COURSE_URL, COURSE, courseHTML, fixtureRoutes } from '../helpers/fixtures.mjs';

let extension;
let page;
test.beforeEach(async ({}, testInfo) => { extension = await launchExtension({ target: testInfo.project.name }); page = await extension.context.newPage(); });
test.afterEach(async () => { await extension?.close(); extension = null; });

const panel = () => page.locator('#udemy-course-insights');
async function ready() { await expect(panel().locator('time')).toHaveText('April 16, 2020'); }

test('installs with minimal permissions and displays the creation date below last update', async () => {
  const requests = await fixtureRoutes(extension.context);
  await page.goto(COURSE_URL);
  await ready();
  expect(extension.manifest.permissions).toEqual(['storage']);
  await expect(page.locator('h1')).toHaveText(COURSE.title);
  expect(await page.locator('[data-purpose="course-meta-info"]').evaluate(node => node.nextElementSibling.id)).toBe('udemy-course-insights');
  await expect(panel()).toContainText('Originally created');
  await expect(panel()).toContainText('Udemy API');
  await expect(panel().locator('time')).toHaveAttribute('datetime', COURSE.created);
  await panel().getByRole('button', { name: 'Add to comparison' }).click();
  await expect(panel().getByRole('button', { name: 'Added to comparison' })).toBeDisabled();
  expect(requests).toHaveLength(1);
});

test('falls back to last-update text when selectors and original heading are gone', async () => {
  await fixtureRoutes(extension.context, { html: courseHTML({ heading: false, update: '<div id="new-metadata">Last updated 9/2026</div>' }).replace('data-purpose="course-meta-info"', '') });
  await page.goto(COURSE_URL);
  await ready();
  expect(await page.locator('#new-metadata').evaluate(node => node.nextElementSibling.id)).toBe('udemy-course-insights');
});

test('supports localized update metadata by stable attribute', async () => {
  await fixtureRoutes(extension.context, { html: courseHTML({ update: '<span data-purpose="last-update-date">Zuletzt aktualisiert 9/2026</span>' }) });
  await page.goto(COURSE_URL);
  await ready();
  expect(await page.locator('[data-purpose="course-meta-info"]').evaluate(node => node.nextElementSibling.id)).toBe('udemy-course-insights');
});

test('uses a heading sibling then main when metadata and title disappear', async () => {
  const requests = await fixtureRoutes(extension.context, { html: courseHTML({ update: '' }) });
  await page.goto(COURSE_URL);
  await ready();
  expect(await page.locator('h1').evaluate(node => node.nextElementSibling.id)).toBe('udemy-course-insights');
  await page.locator('.hero').evaluate(node => node.remove());
  await expect.poll(() => page.locator('main').evaluate(node => node.firstElementChild.id)).toBe('udemy-course-insights');
  expect(requests).toHaveLength(1);
});

test('restores a removed panel and replaced metadata without duplicate requests or badges', async () => {
  const requests = await fixtureRoutes(extension.context);
  await page.goto(COURSE_URL);
  await ready();
  await panel().evaluate(node => node.remove());
  await ready();
  await page.locator('[data-purpose="course-meta-info"]').evaluate(node => {
    const replacement = document.createElement('div');
    replacement.dataset.purpose = 'last-update-date';
    replacement.textContent = 'Last updated 10/2026';
    node.replaceWith(replacement);
  });
  await expect.poll(() => page.locator('[data-purpose="last-update-date"]').evaluate(node => node.nextElementSibling.id)).toBe('udemy-course-insights');
  await expect(panel()).toHaveCount(1);
  expect(requests).toHaveLength(1);
});

test('waits for late page content and ID', async () => {
  const requests = await fixtureRoutes(extension.context, { html: '<!doctype html><html><head><title>Loading</title></head><body></body></html>' });
  await page.goto(COURSE_URL);
  await page.evaluate(html => { document.body.innerHTML = new DOMParser().parseFromString(html, 'text/html').body.innerHTML; document.body.dataset.clpCourseId = '314159'; }, courseHTML());
  await ready();
  expect(requests.some(url => url.includes('/314159/'))).toBe(true);
});

test('keeps loading finite on request timeout', async () => {
  await fixtureRoutes(extension.context, { delay: 15_000 });
  await page.goto(COURSE_URL);
  await expect(panel().locator('time')).toHaveText('Finding the date…');
  await expect(panel().getByRole('button', { name: 'Try again' })).toBeVisible({ timeout: 13_000 });
  await expect(panel().locator('section')).toHaveAttribute('aria-busy', 'false');
});

test('uses matching embedded Course data when API is blocked and ignores review dates', async () => {
  const embedded = `<script type="application/ld+json">${JSON.stringify({ '@graph': [
    { '@type': 'Review', dateCreated: '1999-01-01' },
    { '@type': 'Course', id: COURSE.id, dateCreated: '2020-04-16', dateModified: '2026-09-12', name: COURSE.title },
  ] })}</script>`;
  await fixtureRoutes(extension.context, { status: 403, html: courseHTML({ embedded }) });
  await page.goto(COURSE_URL);
  await ready();
  await expect(panel()).toContainText('Udemy page data');
});

for (const [name, data] of [['missing', { last_update_date: '2026-09-12' }], ['invalid', { created: '2023-02-29' }], ['publication-only', { datePublished: '2020-04-16' }]]) {
  test(`${name} creation date has an honest unavailable state`, async () => {
    await fixtureRoutes(extension.context, { data });
    await page.goto(COURSE_URL);
    await expect(panel().locator('time')).toHaveText('Not available');
    await expect(panel()).toContainText('not used as a substitute');
    await expect(panel().getByRole('button', { name: 'Try again' })).toBeVisible();
  });
}

test('failed request can be retried successfully', async () => {
  await fixtureRoutes(extension.context, { status: 403 });
  await page.goto(COURSE_URL);
  await expect(panel().getByRole('button')).toBeVisible();
  await extension.context.unrouteAll({ behavior: 'wait' });
  await fixtureRoutes(extension.context);
  await panel().getByRole('button').click();
  await ready();
});

test('SPA navigation replaces course data and removes the panel off course pages', async () => {
  await fixtureRoutes(extension.context);
  await page.goto(COURSE_URL);
  await ready();
  await extension.context.route('**/api-2.0/courses/99/**', route => route.fulfill({ json: { created: '2025-01-01', title: 'Second course' } }));
  await page.evaluate(() => { history.pushState({}, '', '/course/second-course/'); document.body.dataset.clpCourseId = '99'; });
  await expect(panel().locator('time')).toHaveText('January 1, 2025');
  await page.evaluate(() => history.pushState({}, '', '/courses/'));
  await expect(panel()).toHaveCount(0);
});

test('stale response from previous SPA course cannot overwrite the new course', async () => {
  await fixtureRoutes(extension.context, { delay: 1500 });
  await page.goto(COURSE_URL);
  await expect(panel().locator('time')).toHaveText('Finding the date…');
  await extension.context.route('**/api-2.0/courses/99/**', route => route.fulfill({ json: { created: '2025-01-01' } }));
  await page.evaluate(() => { history.pushState({}, '', '/course/second-course/'); document.body.dataset.clpCourseId = '99'; });
  await expect(panel().locator('time')).toHaveText('January 1, 2025');
  await page.waitForTimeout(1700);
  await expect(panel().locator('time')).toHaveText('January 1, 2025');
});

test('page styling cannot override the panel, and it fits narrow screens', async () => {
  await fixtureRoutes(extension.context);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(COURSE_URL);
  await ready();
  await page.addStyleTag({ content: 'time,button {color:red !important;font-size:100px !important;}' });
  expect(await panel().locator('time').evaluate(node => getComputedStyle(node).fontSize)).toBe('17px');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('popup uses the page snapshot without a second API request; both UIs pass accessibility checks', { tag: '@popup' }, async () => {
  const requests = await fixtureRoutes(extension.context);
  await page.goto(COURSE_URL);
  await ready();
  const popup = await openPopup(extension, page);
  await expect(popup.getByRole('heading', { name: COURSE.title })).toBeVisible();
  await expect(popup.locator('time').first()).toHaveText('April 16, 2020');
  await expect(popup.locator('time').last()).toHaveText('September 12, 2026');
  expect(requests).toHaveLength(1);
  const popupAudit = await new AxeBuilder({ page: popup }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(popupAudit.violations).toEqual([]);
  const pageAudit = await new AxeBuilder({ page }).include('#udemy-course-insights').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(pageAudit.violations).toEqual([]);
  await popup.keyboard.press('Tab');
  await expect(popup.getByRole('button', { name: 'Course details' })).toBeFocused();
});

test('compares saved courses across tabs, reaches the limit, and frees a slot after removal', { tag: '@popup' }, async () => {
  const requests = await fixtureRoutes(extension.context, {
    data: { ...COURSE, content_length_min: 720, avg_rating: 4.7, num_reviews: 234277, num_subscribers: 1044544 },
    projectFields: true,
  });
  await page.goto(`${COURSE_URL}?ref=demo`);
  await panel().getByRole('button', { name: 'Add to comparison' }).click();
  await expect(panel().getByRole('button', { name: 'Added to comparison' })).toBeDisabled();
  await page.reload();
  await expect(panel().getByRole('button', { name: 'Added to comparison' })).toBeDisabled();

  const others = await Promise.all(['second', 'third', 'fourth'].map(async word => {
    const tab = await extension.context.newPage();
    await tab.goto(`https://www.udemy.com/course/${word}-course/`);
    return tab.locator('#udemy-course-insights');
  }));
  const addButtons = others.map(item => item.getByRole('button', { name: 'Add to comparison', exact: true }));
  await Promise.all(addButtons.map(button => expect(button).toBeEnabled()));
  await Promise.all(addButtons.map(button => button.press('Enter')));
  await expect.poll(async () => (await Promise.all(others.map(item => item.getByRole('button', { name: 'Added to comparison' }).count()))).reduce((sum, count) => sum + count, 0)).toBe(2);
  await expect.poll(async () => (await Promise.all(others.map(item => item.getByText('Comparison is full.', { exact: false }).isVisible()))).filter(Boolean).length).toBe(1);

  await page.goto('about:blank');
  const popup = await openPopup(extension, page);
  await popup.getByRole('button', { name: 'Compare courses (3)', exact: true }).click();
  const comparison = popup.getByRole('table');
  await expect(comparison.getByRole('columnheader')).toHaveCount(3);
  const original = comparison.getByRole('link').first();
  await expect(original).toHaveAttribute('href', COURSE_URL);
  await expect(comparison.getByRole('row', { name: /Created/ })).toContainText('Apr 16, 2020');
  await expect(comparison.getByRole('row', { name: /Last updated/ })).toContainText('Sep 12, 2026');
  await expect(comparison.getByRole('row', { name: /Length/ })).toContainText('12h');
  await expect(comparison.getByRole('row', { name: /^Rating / })).toContainText('4.7 / 5');
  await expect(comparison.getByRole('row', { name: /^Ratings / })).toContainText('234,277');
  await expect(comparison.getByRole('row', { name: /Total learners/ })).toContainText('1,044,544');
  expect(await popup.locator('main').evaluate(node => node.scrollWidth <= innerWidth)).toBe(true);
  const audit = await new AxeBuilder({ page: popup }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(audit.violations).toEqual([]);
  await comparison.getByRole('button', { name: /^Remove/ }).first().click();
  await expect(comparison.getByRole('columnheader')).toHaveCount(2);
  await expect(comparison.getByRole('link').first()).not.toHaveAttribute('href', COURSE_URL);
  await expect.poll(async () => (await Promise.all(addButtons.map(button => button.isEnabled({ timeout: 200 }).catch(() => false)))).filter(Boolean).length).toBe(1);
  expect(requests).toHaveLength(5);
});

test('revisiting a saved course fills missing metrics from the course page when metadata is blocked', { tag: '@popup' }, async () => {
  await page.goto('about:blank');
  const popup = await openPopup(extension, page);
  await popup.evaluate(async saved => chrome.storage.local.set({ comparisonCourses: [saved] }), {
    url: COURSE_URL, title: COURSE.title, created: COURSE.created, updated: COURSE.last_update_date, length: '',
  });
  await popup.getByRole('button', { name: 'Compare courses (1)', exact: true }).click();
  await expect(popup.getByRole('row', { name: /Length/ })).toContainText('Not available');

  const html = courseHTML()
    .replace('4.7 ★★★★★', 'Rating: 4.7 out of 5 4.7</strong><span>(234,277 ratings)</span><strong>')
    .replace('<p class="creator">', '<p>1,044,544 students</p><p class="creator">')
    .replace('</main>', '<h2>Course content</h2><div>21 sections • 332 lectures • 71h&nbsp;10m total length</div></main>');
  await fixtureRoutes(extension.context, { html, status: 403 });
  await page.goto(COURSE_URL);
  await expect(panel().getByRole('button', { name: 'Added to comparison' })).toBeVisible();
  await expect(popup.getByRole('row', { name: /Length/ })).toContainText('71h 10m');
  await expect(popup.getByRole('row', { name: /^Ratings / })).toContainText('234,277');
  await expect(popup.getByRole('row', { name: /^Rating / })).toContainText('4.7 / 5');
  await expect(popup.getByRole('row', { name: /Total learners/ })).toContainText('1,044,544');
  await expect(popup.getByRole('row', { name: /^Created / })).toContainText('Apr 16, 2020');
});

test('popup offers onboarding on other sites; no content script or API requests', { tag: '@popup' }, async () => {
  await extension.context.route('https://example.com/**', route => route.fulfill({ contentType: 'text/html', body: '<html><title>Other site</title><body>Example</body></html>' }));
  await page.goto('https://example.com/');
  const popup = await openPopup(extension, page);
  await expect(popup.getByRole('heading', { name: 'Start with a course' })).toBeVisible();
  await expect(popup.getByRole('link', { name: /Browse Udemy/ })).toHaveAttribute('href', 'https://www.udemy.com/courses/');
  await expect(panel()).toHaveCount(0);
});

test('popup shows error and retry without technical API error details', { tag: '@popup' }, async () => {
  await fixtureRoutes(extension.context, { status: 403 });
  await page.goto(COURSE_URL);
  await expect(panel().getByRole('button')).toBeVisible();
  const popup = await openPopup(extension, page);
  await expect(popup.getByRole('heading', { name: 'The dates aren’t available yet' })).toBeVisible();
  await extension.context.unrouteAll({ behavior: 'wait' });
  await fixtureRoutes(extension.context);
  await popup.getByRole('button', { name: 'Try again' }).click();
  await expect(popup.locator('time').first()).toHaveText('April 16, 2020');
});

test('course title is rendered as text rather than executable HTML', { tag: '@popup' }, async () => {
  const attack = '<img src=x onerror="window.compromised=true">';
  await fixtureRoutes(extension.context, { data: { ...COURSE, title: attack } });
  await page.goto(COURSE_URL);
  await ready();
  const popup = await openPopup(extension, page);
  await expect(popup.locator('.course-title')).toHaveText(attack);
  await expect(popup.locator('.course-title img')).toHaveCount(0);
});

test('a hidden desktop update is skipped in favor of visible metadata', async () => {
  await fixtureRoutes(extension.context, { html: courseHTML({ update: '<span hidden data-purpose="last-update-date">Last updated 1/2000</span><span id="visible-update">Last updated 9/2026</span>' }).replace('data-purpose="course-meta-info"', '') });
  await page.goto(COURSE_URL);
  await ready();
  expect(await page.locator('#visible-update').evaluate(node => node.nextElementSibling.id)).toBe('udemy-course-insights');
});

test('a panel appears when a page without any safe placement later adds main', async () => {
  const requests = await fixtureRoutes(extension.context, { html: '<!doctype html><html><title>Loading course</title><body data-clp-course-id="314159">Loading</body></html>' });
  await page.goto(COURSE_URL);
  await expect.poll(() => requests.length).toBe(1);
  await page.evaluate(() => { const main = document.createElement('main'); main.textContent = 'Course details'; document.body.append(main); });
  await ready();
  expect(requests).toHaveLength(1);
});

test('uses slug endpoint when course ID is absent', async () => {
  const requests = await fixtureRoutes(extension.context, { html: courseHTML({ id: null }) });
  await page.goto(COURSE_URL);
  await ready();
  expect(new URL(requests[0]).pathname).toBe('/api-2.0/courses/course-insights-demo/');
});

test('ignores malformed JSON-LD and falls back to valid matching page data', async () => {
  await fixtureRoutes(extension.context, { status: 500, html: courseHTML({ embedded: `<script type="application/ld+json">{bad json</script><script type="application/json">${JSON.stringify({ course: { id: COURSE.id, created: COURSE.created } })}</script>` }) });
  await page.goto(COURSE_URL);
  await ready();
  await expect(panel()).toContainText('Udemy page data');
});

test('popup loading is exclusive and follows the page request', { tag: '@popup' }, async () => {
  const requests = await fixtureRoutes(extension.context, { delay: 1800 });
  await page.goto(COURSE_URL);
  const popup = await openPopup(extension, page);
  await expect(popup.getByRole('heading', { name: 'Finding the course dates…' })).toBeVisible();
  await expect(popup.getByRole('heading', { name: 'Start with a course' })).toHaveCount(0);
  await expect(popup.locator('time').first()).toHaveText('April 16, 2020');
  expect(requests).toHaveLength(1);
});

test('popup unavailable state keeps update date separate and retries', { tag: '@popup' }, async () => {
  await fixtureRoutes(extension.context, { data: { ...COURSE, created: null } });
  await page.goto(COURSE_URL);
  await expect(panel().locator('time')).toHaveText('Not available');
  const popup = await openPopup(extension, page);
  await expect(popup.locator('.original dd')).toHaveText('Not available');
  await expect(popup.locator('time')).toHaveText('September 12, 2026');
  await expect(popup.getByRole('button', { name: 'Try again' })).toBeVisible();
});

test('disconnected popup explains refresh and provides a working reload action', { tag: '@popup' }, async () => {
  await extension.context.route('https://www.udemy.com/**', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><title>Udemy</title><body><h1>Browse courses</h1></body></html>' }));
  await page.goto('https://www.udemy.com/courses/');
  // A site navigation before the extension content script was installed there.
  await page.evaluate(() => history.pushState({}, '', '/course/new-course/'));
  const popup = await openPopup(extension, page);
  await expect(popup.getByRole('heading', { name: 'Refresh this course page' })).toBeVisible();
  const navigation = page.waitForEvent('framenavigated');
  await popup.getByRole('button', { name: 'Refresh course page' }).click();
  await navigation;
});

test('reduced motion preference disables popup animation', { tag: '@popup' }, async () => {
  await fixtureRoutes(extension.context, { delay: 1800 });
  await page.goto(COURSE_URL);
  const popup = await openPopup(extension, page);
  await popup.emulateMedia({ reducedMotion: 'reduce' });
  await expect(popup.locator('.loading-dot')).toBeVisible();
  expect(await popup.locator('.loading-dot').evaluate(node => getComputedStyle(node).animationName)).toBe('none');
});

test('SPA slug changes work even while the old course ID remains in the DOM', { tag: '@popup' }, async () => {
  await fixtureRoutes(extension.context);
  await page.goto(COURSE_URL);
  await ready();
  await extension.context.route('**/api-2.0/courses/second-course/**', route => route.fulfill({ json: { created: '2025-01-01', title: 'Second course' } }));
  await page.evaluate(() => history.pushState({}, '', '/course/second-course/'));
  await expect(panel().locator('time')).toHaveText('January 1, 2025');
  const popup = await openPopup(extension, page);
  await expect(popup.getByRole('heading', { name: 'Second course' })).toBeVisible();
});

test('access verification pages are left untouched and do not trigger metadata requests', { tag: '@popup' }, async () => {
  const requests = await fixtureRoutes(extension.context, { html: '<!doctype html><html><title>Just a moment...</title><body><main><h1>www.udemy.com</h1><h2>Performing security verification</h2></main></body></html>' });
  await page.goto(COURSE_URL);
  const popup = await openPopup(extension, page);
  await expect(popup.getByRole('heading', { name: 'The dates aren’t available yet' })).toBeVisible();
  await expect(panel()).toHaveCount(0);
  expect(requests).toHaveLength(0);
});

test('popup opens safely on an internal browser page', { tag: '@popup' }, async () => {
  await page.goto('about:blank');
  const popup = await openPopup(extension, page);
  await expect(popup.getByRole('heading', { name: 'Start with a course' })).toBeVisible();
});
