import { browser } from 'wxt/browser';
import { courseSlug, mergeCourseData, validCount, validDate, validRating } from './course-data.mjs';

export const COMPARISON_MESSAGE = 'course-insights:comparison';
export const COMPARISON_LIMIT = 3;
const STORAGE_KEY = 'comparisonCourses';

export function comparisonCourse(value, data) {
  const slug = courseSlug(value);
  if (!slug || !data) return null;
  const url = new URL(value);
  const cleanText = (text, limit) => typeof text === 'string' ? text.trim().slice(0, limit) : '';
  return {
    url: `${url.origin}/course/${slug}/`,
    title: cleanText(data.title, 500) || slug.replaceAll('-', ' '),
    created: validDate(data.created),
    updated: validDate(data.updated),
    length: cleanText(data.length, 80),
    rating: validRating(data.rating),
    ratingCount: validCount(data.ratingCount),
    learners: validCount(data.learners),
  };
}

function savedCourses(value) {
  if (!Array.isArray(value)) return [];
  return value.map(course => comparisonCourse(course?.url, course)).filter(Boolean).slice(0, COMPARISON_LIMIT);
}

export async function readComparison() {
  const result = await browser.storage.local.get(STORAGE_KEY);
  return savedCourses(result[STORAGE_KEY]);
}

export function watchComparison(onChange, onError) {
  let initializing = true;
  function change(changes, area) {
    if (area !== 'local' || !(STORAGE_KEY in changes)) return;
    initializing = false;
    onChange(savedCourses(changes[STORAGE_KEY].newValue));
  }
  browser.storage.onChanged.addListener(change);
  readComparison().then(courses => {
    if (initializing) onChange(courses);
  }, () => { if (initializing) onError(); });
  return () => {
    initializing = false;
    browser.storage.onChanged.removeListener(change);
  };
}

export function changeComparison(action, course) {
  return browser.runtime.sendMessage({ type: COMPARISON_MESSAGE, action, course });
}

export async function updateComparison(action, value) {
  const course = comparisonCourse(value?.url, value);
  if (!course) return 'invalid';
  const courses = await readComparison();
  const exists = courses.some(item => item.url === course.url);
  if (action === 'add' && !exists) {
    if (courses.length >= COMPARISON_LIMIT) return 'full';
    await browser.storage.local.set({ [STORAGE_KEY]: [...courses, course] });
  }
  if (action === 'remove' && exists) {
    await browser.storage.local.set({ [STORAGE_KEY]: courses.filter(item => item.url !== course.url) });
  }
  if (action === 'refresh' && exists) {
    await browser.storage.local.set({
      [STORAGE_KEY]: courses.map(item => item.url === course.url ? mergeCourseData(item, course) : item),
    });
  }
  return 'ok';
}
