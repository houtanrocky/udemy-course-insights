import { MESSAGE, courseSlug, findEmbeddedCourse, fetchCourse, formatDate } from './course-data.mjs';
import panelStyles from './panel-styles.js';
import { browser } from 'wxt/browser';

const HOST_ID = 'udemy-course-insights';

function accessInterstitial(doc = document) {
  return /^(just a moment|attention required|access denied)/i.test(doc.title.trim()) &&
    !doc.querySelector('[data-purpose="lead-title"], [data-clp-course-id]');
}

function visible(node) {
  return node instanceof HTMLElement && !node.closest('[hidden], [aria-hidden="true"]') && node.getClientRects().length > 0;
}

export function findPlacement(doc = document) {
  if (accessInterstitial(doc)) return null;
  const candidates = doc.querySelectorAll('[data-purpose="last-update-date"], [data-purpose="last-updated"], [class*="last-update"], [class*="lastUpdate"]');
  let update = Array.from(candidates).find(visible);
  if (!update) {
    const scope = doc.querySelector('main') || doc.body;
    const walker = doc.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    let text;
    let count = 0;
    while ((text = walker.nextNode()) && count++ < 3000) {
      const parent = text.parentElement;
      if (parent && !parent.closest('script,style,nav,footer,button,a') &&
          /^\s*(last\s+updated|updated\s+on)\b/i.test(text.textContent) && visible(parent)) {
        update = parent;
        break;
      }
    }
  }
  if (update) {
    const row = update.closest('[data-purpose="course-meta-info"], .clp-lead__element-meta-info');
    return { node: row || update, mode: 'after' };
  }
  const title = Array.from(doc.querySelectorAll('[data-purpose="lead-title"], main h1, h1')).find(visible);
  if (title) return { node: title, mode: 'after' };
  const main = doc.querySelector('main, [role="main"]');
  if (main && visible(main)) return { node: main, mode: 'prepend' };
  return null;
}

function pageIdentity() {
  const slug = courseSlug(location.href);
  const idNode = document.querySelector('[data-clp-course-id], [data-course-id]');
  const id = idNode?.getAttribute('data-clp-course-id') || idNode?.getAttribute('data-course-id') || null;
  let embedded = null;
  const nodes = document.querySelectorAll('script[type="application/json"], script[type="application/ld+json"], [data-module-args]');
  for (const node of Array.from(nodes).slice(0, 100)) {
    const text = node.getAttribute('data-module-args') || node.textContent;
    if (text.length > 2_000_000) continue;
    try {
      const data = findEmbeddedCourse(JSON.parse(text), { id, slug });
      if (data?.created) { embedded = data; break; }
      if (data) embedded = data;
    } catch { /* Ignore malformed or unrelated page data. */ }
  }
  return { slug, id: id || embedded?.id, embedded };
}

export function startCourseInsights(context) {
  let state = { status: 'loading', data: null };
  let identityKey = '';
  let generation = 0;
  let controller;
  let host;
  let timer;
  let loading = false;
  let disposed = false;
  let lastSlug = null;
  let lastRawId = null;
  let obsoleteId = null;

  function render() {
    if (!host) {
      host = document.createElement('aside');
      host.id = HOST_ID;
      host.setAttribute('aria-label', 'Udemy Course Insights');
      host.style.cssText = 'display:block;flex-basis:100%;width:100%;max-width:660px;margin:14px 0;clear:both;';
      host.attachShadow({ mode: 'open' });
    }
    const root = host.shadowRoot;
    root.replaceChildren();
    const style = document.createElement('style');
    style.textContent = panelStyles;
    const panel = document.createElement('section');
    panel.className = 'panel';
    panel.setAttribute('aria-label', 'Course creation date');
    panel.setAttribute('aria-live', 'polite');
    panel.setAttribute('aria-busy', String(state.status === 'loading'));
    const eyebrow = document.createElement('div');
    eyebrow.className = 'eyebrow';
    eyebrow.textContent = '◷  COURSE INSIGHTS';
    const row = document.createElement('div');
    row.className = 'date-row';
    const label = document.createElement('span');
    label.textContent = 'Originally created';
    const date = document.createElement('time');
    date.textContent = state.status === 'loading' ? 'Finding the date…' : formatDate(state.data?.created);
    if (state.data?.created) date.dateTime = state.data.created;
    row.append(label, date);
    const note = document.createElement('p');
    note.textContent = state.status === 'loading' ? 'Checking course metadata from Udemy.' :
      state.data?.created ? `${state.data.source} · Creation date is different from the last update.` :
      'Udemy did not provide a creation date. The last update is not used as a substitute.';
    panel.append(eyebrow, row, note);
    if (state.status === 'error' || state.status === 'unavailable') {
      const retry = document.createElement('button');
      retry.textContent = 'Try again';
      retry.addEventListener('click', () => load(true));
      panel.append(retry);
    }
    root.append(style, panel);
    place();
  }

  function place() {
    const placement = findPlacement();
    if (!placement || !host) return;
    if (placement.mode === 'prepend') {
      if (placement.node.firstElementChild !== host) placement.node.prepend(host);
    } else if (placement.node.nextElementSibling !== host) placement.node.after(host);
  }

  async function load(force = false) {
    if (disposed) return;
    if (accessInterstitial()) {
      generation++;
      controller?.abort();
      host?.remove();
      identityKey = '';
      loading = false;
      state = { status: 'error', data: null };
      return;
    }
    const info = pageIdentity();
    const rawId = info.id == null ? null : String(info.id);
    if (lastSlug && info.slug !== lastSlug && rawId && rawId === lastRawId) obsoleteId = rawId;
    if (rawId && rawId !== obsoleteId) obsoleteId = null;
    lastSlug = info.slug;
    lastRawId = rawId;
    // SPA routes can update before the old body's course ID/JSON is replaced.
    // Use the new slug rather than showing the previous course's dates.
    if (obsoleteId && rawId === obsoleteId) { info.id = null; info.embedded = null; }
    const key = info.slug ? `${info.slug}:${info.id || ''}` : '';
    if (!key) {
      if (identityKey) {
        generation++;
        controller?.abort();
        host?.remove();
        state = { status: 'idle', data: null };
        identityKey = '';
        loading = false;
      }
      return;
    }
    if (key === identityKey && !force) { place(); return; }
    if (loading && key === identityKey) return;
    identityKey = key;
    const version = ++generation;
    controller?.abort();
    controller = new AbortController();
    const currentController = controller;
    loading = true;
    state = { status: 'loading', data: null };
    render();
    const timeout = setTimeout(() => currentController.abort(), 10_000);
    try {
      let data;
      try {
        data = await fetchCourse({ ...info, origin: location.origin, signal: currentController.signal });
      } catch (error) {
        if (!info.embedded) throw error;
        data = info.embedded;
      }
      if (!data.created && info.embedded?.created) data = info.embedded;
      if (version !== generation || disposed) return;
      const title = document.querySelector('[data-purpose="lead-title"], h1')?.textContent?.trim();
      state = { status: data.created ? 'ready' : 'unavailable', data: { ...data, title: data.title || title || 'Udemy course' } };
    } catch {
      if (version !== generation || disposed) return;
      state = { status: 'error', data: null };
    } finally {
      clearTimeout(timeout);
      if (version === generation && !disposed) { loading = false; render(); }
    }
  }

  function schedule() {
    if (timer) return;
    timer = setTimeout(() => { timer = null; load(); }, 100);
  }
  const observer = new MutationObserver(schedule);
  observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-clp-course-id', 'data-course-id', 'hidden', 'class'] });
  const interval = setInterval(() => {
    if (courseSlug(location.href) !== identityKey.split(':')[0]) schedule();
  }, 1000);
  window.addEventListener('popstate', schedule);
  function onMessage(message, sender, respond) {
    if (sender.id !== browser.runtime.id || message?.type !== MESSAGE) return;
    load(Boolean(message.retry));
    respond({ ...state, slug: courseSlug(location.href) });
  }
  browser.runtime.onMessage.addListener(onMessage);
  function onPageHide(event) { if (!event.persisted) dispose(); }
  function dispose() {
    if (disposed) return;
    disposed = true;
    observer.disconnect();
    clearInterval(interval);
    clearTimeout(timer);
    controller?.abort();
    browser.runtime.onMessage.removeListener(onMessage);
    window.removeEventListener('popstate', schedule);
    window.removeEventListener('pagehide', onPageHide);
    host?.remove();
  }
  window.addEventListener('pagehide', onPageHide);
  context.onInvalidated(dispose);
  load();
  return dispose;
}
