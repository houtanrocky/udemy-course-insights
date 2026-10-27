import test from 'node:test';
import assert from 'node:assert/strict';
import { courseSlug, validDate, formatDate, normalizeCourse, findEmbeddedCourse, fetchCourse } from '../../src/course-data.mjs';

test('only HTTPS Udemy course URLs are supported', () => {
  for (const host of ['www.udemy.com', 'udemy.com', 'business.udemy.com']) assert.equal(courseSlug(`https://${host}/course/example/learn/?x=1`), 'example');
  for (const url of ['https://udemy.com.evil.test/course/x/', 'https://evil.test/udemy.com/course/x/', 'http://udemy.com/course/x/', 'https://www.udemy.com/courses/', 'invalid', undefined]) assert.equal(courseSlug(url), null);
});

test('dates reject missing, impossible and ambiguous values', () => {
  for (const date of [null, undefined, '', 'invalid', '2023-02-29', '2026-13-01', '2026-04-31', '9/10/2025', 0, {}, '2026-01-01T99:00:00Z']) assert.equal(validDate(date), null);
  for (const date of ['2024-02-29', '2020-04-16T12:00:00Z']) assert.equal(validDate(date), date);
  assert.equal(formatDate('2020-04-16'), 'April 16, 2020');
  assert.equal(formatDate('garbage'), 'Not available');
});

test('publication and update dates never become creation dates', () => {
  const data = normalizeCourse({ datePublished: '2020-04-16', last_update_date: '2026-09-12', title: '<script>alert(1)</script>' });
  assert.equal(data.created, null);
  assert.equal(data.updated, '2026-09-12');
  assert.equal(data.title, '<script>alert(1)</script>');
});

test('nested course records are scoped to the current course', () => {
  const identity = { id: '12', slug: 'example' };
  const course = { '@type': 'Course', id: 12, url: '/course/example/', dateCreated: '2020-04-16', name: 'Example' };
  assert.equal(findEmbeddedCourse({ '@graph': [{ '@type': 'Review', dateCreated: '2000-01-01' }, course] }, identity).created, '2020-04-16');
  assert.equal(findEmbeddedCourse({ course: { ...course, id: 13 } }, identity), null);
  assert.equal(findEmbeddedCourse({ course: { ...course, url: '/course/other/' } }, identity), null);
  assert.equal(findEmbeddedCourse({ reviews: [course], recommendations: [course] }, identity), null);
  assert.equal(findEmbeddedCourse({ dateCreated: '2020-04-16' }, identity), null);
  assert.equal(findEmbeddedCourse({ '@type': 'Course', datePublished: '2020-04-16' }, identity), null);
});

test('fetch is same-origin, requests only course fields and prefers numeric ID', async () => {
  let called;
  const result = await fetchCourse({ origin: 'https://business.udemy.com', id: 12, slug: 'example', fetcher: async (url, options) => {
    called = { url: new URL(url), options };
    return { ok: true, json: async () => ({ created: '2020-04-16' }) };
  } });
  assert.equal(called.url.origin, 'https://business.udemy.com');
  assert.equal(called.url.pathname, '/api-2.0/courses/12/');
  assert.equal(called.url.searchParams.get('fields[course]'), 'created,last_update_date,title');
  assert.equal(called.options.credentials, 'same-origin');
  assert.equal(result.created, '2020-04-16');
});

test('fetch uses the slug without a numeric ID and propagates errors', async () => {
  await assert.rejects(fetchCourse({ origin: 'https://evil.test', slug: 'x' }), /Unsupported/);
  await assert.rejects(fetchCourse({ origin: 'https://www.udemy.com', slug: 'my-course', fetcher: async url => {
    assert.equal(new URL(url).pathname, '/api-2.0/courses/my-course/');
    return { ok: false, status: 403 };
  } }), /403/);
  await assert.rejects(fetchCourse({ origin: 'https://www.udemy.com', slug: 'x', fetcher: async () => { throw new Error('offline'); } }), /offline/);
});
