export const MESSAGE = 'course-insights:status';

export function courseSlug(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !/(^|\.)udemy\.com$/i.test(url.hostname)) return null;
    return url.pathname.match(/^\/course\/([^/]+)(?:\/|$)/)?.[1] || null;
  } catch { return null; }
}

export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(value)) return null;
  const day = value.slice(0, 10);
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  const calendar = new Date(`${day}T00:00:00Z`);
  if (calendar.toISOString().slice(0, 10) !== day) return null;
  return value;
}

export function formatDate(value, locale = 'en-US') {
  if (!validDate(value)) return 'Not available';
  return new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(value));
}

export function normalizeCourse(raw, source = 'Udemy API') {
  return {
    created: validDate(raw?.created) || validDate(raw?.dateCreated),
    updated: validDate(raw?.last_update_date) || validDate(raw?.dateModified),
    title: typeof (raw?.title || raw?.name) === 'string' ? (raw.title || raw.name).slice(0, 500) : '',
    source,
  };
}

export function findEmbeddedCourse(raw, identity, depth = 0, context = '') {
  if (!raw || typeof raw !== 'object' || depth > 12) return null;
  if (Array.isArray(raw)) {
    for (const item of raw.slice(0, 100)) {
      const found = findEmbeddedCourse(item, identity, depth + 1, context);
      if (found) return found;
    }
    return null;
  }
  const types = [].concat(raw['@type'] || raw._class || []);
  const isCourse = types.some(type => /^course$/i.test(type)) || /^(course|courseData|course_data)$/i.test(context);
  const candidateId = raw.id || raw.course_id;
  let candidateSlug = raw.slug;
  try { if (raw.url) candidateSlug = courseSlug(new URL(raw.url, 'https://www.udemy.com').href); } catch { return null; }
  const matches = (!candidateId || !identity.id || String(candidateId) === String(identity.id)) &&
    (!candidateSlug || candidateSlug === identity.slug);
  if (isCourse && matches) {
    const data = normalizeCourse(raw, 'Udemy page data');
    if (data.created || data.updated) return { ...data, id: candidateId };
  }
  for (const [key, value] of Object.entries(raw)) {
    if (/review|instructor|recommend|related|itemList/i.test(key)) continue;
    const found = findEmbeddedCourse(value, identity, depth + 1, key);
    if (found) return found;
  }
  return null;
}

export async function fetchCourse({ origin, id, slug, signal, fetcher = fetch }) {
  if (!courseSlug(`${origin}/course/${slug}/`)) throw new Error('Unsupported course URL');
  const key = /^\d+$/.test(String(id)) ? id : slug;
  const url = new URL(`/api-2.0/courses/${encodeURIComponent(key)}/`, origin);
  url.searchParams.set('fields[course]', 'created,last_update_date,title');
  const response = await fetcher(url.href, {
    credentials: 'same-origin', headers: { Accept: 'application/json' }, signal,
  });
  if (!response.ok) throw new Error(`Udemy returned ${response.status}`);
  return normalizeCourse(await response.json());
}
