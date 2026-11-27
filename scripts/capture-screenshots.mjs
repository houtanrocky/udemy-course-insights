import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { expect } from '@playwright/test';
import { launchExtension, openPopup, root } from '../test/helpers/browser.mjs';
import { COURSE, COURSE_URL, courseHTML, fixtureRoutes } from '../test/helpers/fixtures.mjs';

const directory = path.join(root, 'store-assets');
await mkdir(path.join(directory, 'raw'), { recursive: true });
const extension = await launchExtension();
const provenance = { extensionVersion: extension.manifest.version, capturedAt: new Date().toISOString(), browser: extension.context.browser()?.version(), screenshots: [], live: null };
async function capture(page, filename, description) {
  await expect(page.locator('#udemy-course-insights .eyebrow svg')).toBeVisible();
  await page.screenshot({ path: path.join(directory, filename), animations: 'disabled' });
  provenance.screenshots.push({ filename, description, source: 'Packaged extension running in Chromium on a clearly labeled demonstration fixture; sample course metadata.' });
}
try {
  // Try a real, unmodified course page first. Never inject fabricated live dates.
  const live = await extension.context.newPage();
  const liveURL = process.env.LIVE_COURSE_URL || 'https://www.udemy.com/course/the-complete-javascript-course/';
  try {
    await live.goto(liveURL, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    if (/just a moment|attention required|access denied/i.test(await live.title())) {
      throw new Error('Udemy returned an access/security verification page rather than a course.');
    }
    await live.locator('#udemy-course-insights time').waitFor({ timeout: 15_000 });
    await expect(live.locator('#udemy-course-insights section')).toHaveAttribute('aria-busy', 'false', { timeout: 12_000 });
    await live.screenshot({ path: path.join(directory, 'raw/live-course.png') });
    provenance.live = { url: liveURL, status: 'captured', title: await live.title(), creationDate: await live.locator('#udemy-course-insights time').textContent() };
  } catch (error) {
    await live.screenshot({ path: path.join(directory, 'raw/live-attempt.png') }).catch(() => {});
    provenance.live = { url: liveURL, status: 'blocked-or-unavailable', title: await live.title().catch(() => ''), reason: error.message.split('\n')[0] };
  }
  await live.close();

  await fixtureRoutes(extension.context, {
    data: { ...COURSE, content_length_min: 720, avg_rating: 4.7, num_reviews: 3240, num_subscribers: 18200 },
    projectFields: true,
  });
  const page = await extension.context.newPage();
  await page.goto(COURSE_URL);
  await expect(page.locator('#udemy-course-insights time')).toHaveText('April 16, 2020');
  await capture(page, 'screenshot-1.png', 'Creation panel below last-update metadata; dark course header.');

  await page.locator('#udemy-course-insights').getByRole('button', { name: 'Add to comparison' }).click();
  await expect(page.locator('#udemy-course-insights').getByRole('button', { name: 'Added to comparison' })).toBeVisible();
  const alternative = { id: 271828, title: 'JavaScript Essentials: A Practical Guide', created: '2024-05-07', last_update_date: '2026-10-03',
    content_length_min: 510, avg_rating: 4.5, num_reviews: 920, num_subscribers: 5800 };
  await extension.context.route('**/course/javascript-essentials-demo/', route => route.fulfill({
    contentType: 'text/html',
    body: courseHTML({ id: alternative.id, title: alternative.title }),
  }));
  await extension.context.route(`**/api-2.0/courses/${alternative.id}/**`, route => route.fulfill({ json: alternative }));
  const otherCourse = await extension.context.newPage();
  await otherCourse.goto('https://www.udemy.com/course/javascript-essentials-demo/');
  await otherCourse.locator('#udemy-course-insights').getByRole('button', { name: 'Add to comparison' }).click();
  await expect(otherCourse.locator('#udemy-course-insights').getByRole('button', { name: 'Added to comparison' })).toBeVisible();
  await otherCourse.close();

  const savedPage = await page.screenshot({ animations: 'disabled' });
  const popup = await openPopup(extension, page);
  await expect(popup.locator('time').first()).toHaveText('April 16, 2020');
  await expect(popup.locator('.brand-icon')).toHaveJSProperty('naturalWidth', 128);
  await popup.getByRole('button', { name: 'Compare courses (2)', exact: true }).click();
  await expect(popup.getByRole('columnheader')).toHaveCount(2);
  await popup.locator('main').screenshot({ path: path.join(directory, 'raw/popup.png'), animations: 'disabled' });
  // Compose two real, unmodified browser captures for a store-sized overview.
  // The popup pixels are never redrawn; the full raw capture is retained.
  const popupImage = await sharp(path.join(directory, 'raw/popup.png')).toBuffer();
  const { width, height } = await sharp(popupImage).metadata();
  await sharp(savedPage).composite([
    { input: Buffer.from(`<svg width="${width + 32}" height="${height + 32}"><rect width="100%" height="100%" rx="18" fill="#d6cce7"/></svg>`), left: 836, top: 86 },
    { input: popupImage, left: 852, top: 102 },
  ]).removeAlpha().png().toFile(path.join(directory, 'screenshot-2.png'));
  provenance.screenshots.push({ filename: 'screenshot-2.png', description: 'Course page alongside the comparison popup with two saved courses.', source: 'Real page and popup captures from labeled demonstration fixtures with sample course metadata; original popup at raw/popup.png.' });
  await popup.close();

  await extension.context.unrouteAll({ behavior: 'wait' });
  await fixtureRoutes(extension.context, { html: courseHTML({ dark: false, heading: false, update: '<span id="changed-update">Last updated 9/2026</span>' }).replace('data-purpose="course-meta-info"', '') });
  await page.goto(COURSE_URL);
  await expect(page.locator('#udemy-course-insights time')).toHaveText('April 16, 2020');
  await capture(page, 'screenshot-3.png', 'Light course header with original heading and update selector removed; text fallback placement.');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: path.join(directory, 'raw/narrow-layout.png') });
  await writeFile(path.join(directory, 'capture-provenance.json'), JSON.stringify(provenance, null, 2) + '\n');
  console.log(JSON.stringify(provenance, null, 2));
} finally { await extension.close(); }
