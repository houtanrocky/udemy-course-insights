export const MESSAGE = 'course-insights:status';
const DATE_FIELDS = 'created,last_update_date,title';
const COMPARISON_FIELDS = 'content_info,content_info_short,content_length_min,avg_rating,rating,num_reviews,num_subscribers';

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

export function formatDate(value, locale = 'en-US', month = 'long') {
  if (!validDate(value)) return 'Not available';
  return new Intl.DateTimeFormat(locale, { month, day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(value));
}

export function validRating(value) {
  if (typeof value === 'string' && /^\d(?:[.,]\d+)?$/.test(value.trim())) value = Number(value.trim().replace(',', '.'));
  return typeof value === 'number' && value >= 0 && value <= 5 ? value : null;
}

export function validCount(value) {
  if (typeof value === 'string') {
    const count = value.trim();
    if (!/^(?:\d+|\d{1,3}(?:[,.\s]\d{3})+)$/.test(count)) return null;
    value = Number(count.replace(/[,.\s]/g, ''));
  }
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function displayDuration(minutes) {
  if (typeof minutes === 'string' && /^\d+(?:\.\d+)?$/.test(minutes)) minutes = Number(minutes);
  if (!Number.isFinite(minutes) || minutes <= 0) return '';
  const total = Math.max(1, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const remainder = total % 60;
  return [hours && `${hours}h`, remainder && `${remainder}m`].filter(Boolean).join(' ');
}

function durationFromISO(value) {
  const match = typeof value === 'string' && value.match(/^P(?:(\d+)D)?T?(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?$/i);
  return match ? displayDuration(Number(match[1] || 0) * 1440 + Number(match[2] || 0) * 60 + Number(match[3] || 0) + Number(match[4] || 0) / 60) : '';
}

export function mergeCourseData(base, incoming) {
  return { ...base, ...Object.fromEntries(Object.entries(incoming || {}).filter(([, value]) => value != null && value !== '')) };
}

export function normalizeCourse(raw, source = 'Udemy API') {
  return {
    created: validDate(raw?.created) || validDate(raw?.dateCreated),
    updated: validDate(raw?.last_update_date) || validDate(raw?.dateModified),
    title: typeof (raw?.title || raw?.name) === 'string' ? (raw.title || raw.name).slice(0, 500) : '',
    length: displayDuration(raw?.content_length_min) || displayDuration((raw?.durationInSeconds || raw?.durationVideoContent) / 60) ||
      durationFromISO(raw?.timeRequired || raw?.duration) ||
      [raw?.content_info, raw?.content_info_short].find(text => typeof text === 'string' && text.trim())?.trim().slice(0, 80) || '',
    rating: validRating(raw?.aggregateRating?.ratingValue) ?? validRating(raw?.avg_rating ?? raw?.avgRating) ?? validRating(raw?.rating),
    ratingCount: validCount(raw?.aggregateRating?.ratingCount) ?? validCount(raw?.num_ratings ?? raw?.numRatings) ?? validCount(raw?.num_reviews ?? raw?.numReviews),
    learners: validCount(raw?.num_subscribers) ?? validCount(raw?.numSubscribers),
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
    if (data.created || data.updated || data.length || data.rating != null || data.ratingCount != null || data.learners != null) {
      return { ...data, id: candidateId };
    }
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
  url.searchParams.set('fields[course]', `${DATE_FIELDS},${COMPARISON_FIELDS}`);
  const options = {
    credentials: 'same-origin', headers: { Accept: 'application/json' }, signal,
  };
  let response = await fetcher(url.href, options);
  if ([400, 422].includes(response.status)) {
    url.searchParams.set('fields[course]', DATE_FIELDS);
    response = await fetcher(url.href, options);
  }
  if (!response.ok) throw new Error(`Udemy returned ${response.status}`);
  return normalizeCourse(await response.json());
}
