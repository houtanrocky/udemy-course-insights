import React, { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';
import { MESSAGE, courseSlug, formatDate } from './course-data.mjs';
import { changeComparison, comparisonCourse, COMPARISON_LIMIT, watchComparison } from './comparison.mjs';
import './popup.css';

const SUPPORT = 'https://github.com/houtanrocky/udemy-course-insights/issues';
const POLICY = 'https://github.com/houtanrocky/udemy-course-insights/blob/master/PRIVACY_POLICY.md';
const countFormat = new Intl.NumberFormat('en-US');
const ratingFormat = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const displayCount = value => value == null ? 'Not available' : countFormat.format(value);

function Comparison({ courses, onRemove, saving }) {
  return <section className="insight comparison" aria-labelledby="comparison-title">
    <h1 id="comparison-title">Compare courses</h1>
    {courses?.length ? <table>
      <thead><tr>
        <td/>
        {courses.map(course => <th key={course.url} scope="col">
          <a href={course.url} target="_blank" rel="noreferrer">{course.title}</a>
        </th>)}
      </tr></thead>
      <tbody>
        <tr><th scope="row">Created</th>{courses.map(course => <td key={course.url}>{formatDate(course.created, 'en-US', 'short')}</td>)}</tr>
        <tr><th scope="row">Last updated</th>{courses.map(course => <td key={course.url}>{formatDate(course.updated, 'en-US', 'short')}</td>)}</tr>
        <tr><th scope="row">Length</th>{courses.map(course => <td key={course.url}>{course.length || 'Not available'}</td>)}</tr>
        <tr><th scope="row">Rating</th>{courses.map(course => <td key={course.url}>{course.rating == null ? 'Not available' : `${ratingFormat.format(course.rating)} / 5`}</td>)}</tr>
        <tr><th scope="row">Ratings</th>{courses.map(course => <td key={course.url}>{displayCount(course.ratingCount)}</td>)}</tr>
        <tr><th scope="row">Total learners</th>{courses.map(course => <td key={course.url}>{displayCount(course.learners)}</td>)}</tr>
        <tr><th scope="row">Manage</th>{courses.map(course => <td key={course.url}>
          <button type="button" className="text-button" aria-label={`Remove ${course.title}`} aria-disabled={saving} onClick={() => onRemove(course)}>Remove</button>
        </td>)}</tr>
      </tbody>
    </table> : courses && <p>Open a Udemy course and select “Add to comparison” to save it here.</p>}
    {courses?.length > 0 && courses.length < COMPARISON_LIMIT && <p className="comparison-hint">Add up to {COMPARISON_LIMIT} courses from their Udemy pages.</p>}
  </section>;
}

export function App() {
  const [state, setState] = useState({ status: 'loading', data: null });
  const [attempt, setAttempt] = useState(0);
  const [tabId, setTabId] = useState(null);
  const [courses, setCourses] = useState(null);
  const [showComparison, setShowComparison] = useState(false);
  const [saving, setSaving] = useState(false);
  const [comparisonStatus, setComparisonStatus] = useState('');

  useEffect(() => watchComparison(setCourses, () => setComparisonStatus('Comparison is unavailable.')), []);

  useEffect(() => {
    let cancelled = false;
    let timer;
    const started = Date.now();
    setState({ status: 'loading', data: null });
    async function read(retry = false) {
      try {
        const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
        if (cancelled) return;
        setTabId(tab?.id);
        if (!courseSlug(tab?.url)) { setState({ status: 'idle', data: null }); return; }
        const result = await browser.tabs.sendMessage(tab.id, { type: MESSAGE, retry });
        if (cancelled) return;
        if (!result || result.slug !== courseSlug(tab.url)) throw new Error('Page is changing');
        if (result.status === 'loading' && Date.now() - started > 12_000) {
          setState({ status: 'error', data: null });
          return;
        }
        setState({ ...result, url: tab.url });
        if (result.status === 'loading') timer = setTimeout(() => read(), 300);
      } catch {
        if (!cancelled) setState({ status: 'disconnected', data: null });
      }
    }
    read(attempt > 0);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [attempt]);

  const data = state.data;
  const hasData = state.status === 'ready' || state.status === 'unavailable';
  const currentCourse = comparisonCourse(state.url, data);
  const added = courses?.some(course => course.url === currentCourse?.url);
  const full = courses?.length >= COMPARISON_LIMIT;

  async function editComparison(action, course) {
    if (saving) return;
    setSaving(true);
    setComparisonStatus('');
    try {
      const result = await changeComparison(action, course);
      if (result === 'full') setComparisonStatus('Comparison is full. Remove a course to add another.');
      else if (result !== 'ok') setComparisonStatus('Could not update the comparison. Try again.');
      else setComparisonStatus(action === 'add' ? 'Course saved.' : 'Course removed.');
    } catch {
      setComparisonStatus('Could not update the comparison. Try again.');
    } finally {
      setSaving(false);
    }
  }

  return <main className="popup">
    <header className="brand">
      <img className="brand-icon" src="/icons/icon.svg" width="38" height="38" alt="" aria-hidden="true"/>
      <div><div className="brand-name">Udemy Course Insights</div><div className="brand-subtitle">A little more context. A better course choice.</div></div>
    </header>
    <nav className="popup-nav" aria-label="Extension views">
      <button className="text-button" type="button" aria-current={!showComparison ? 'page' : undefined} onClick={() => setShowComparison(false)}>Course details</button>
      <button className="text-button" type="button" aria-current={showComparison ? 'page' : undefined} onClick={() => setShowComparison(true)}>Compare courses{courses?.length > 0 ? ` (${courses.length})` : ''}</button>
    </nav>
    {showComparison ? <Comparison courses={courses} saving={saving} onRemove={course => editComparison('remove', course)}/> : <>
    <div className="intro"><span className="eyebrow">LOOK BEYOND THE LAST UPDATE</span><h1>When did it all begin?</h1><p>See the course’s original creation date alongside its latest update.</p></div>
    <section className="insight" aria-live="polite" aria-busy={state.status === 'loading'}>
      {state.status === 'loading' && <div className="state"><span className="loading-dot" aria-hidden="true"/><h2>Finding the course dates…</h2><p>Checking metadata from Udemy.</p></div>}
      {state.status === 'idle' && <div className="state"><div className="state-icon" aria-hidden="true">↗</div><h2>Start with a course</h2><p>Open a Udemy course page, then click this extension. Its creation date will also appear on the page.</p><a className="button" href="https://www.udemy.com/courses/" target="_blank" rel="noreferrer">Browse Udemy courses <span aria-hidden="true">↗</span></a></div>}
      {hasData && <>
        <div className="course-label">CURRENT COURSE</div><h2 className="course-title">{data?.title || 'Udemy course'}</h2>
        <dl className="timeline"><div className="date-item original"><dt><span className="dot"/>Originally created</dt><dd>{data?.created ? <time dateTime={data.created}>{formatDate(data.created)}</time> : 'Not available'}</dd></div><div className="date-item"><dt><span className="dot"/>Last updated</dt><dd>{data?.updated ? <time dateTime={data.updated}>{formatDate(data.updated)}</time> : 'Not available'}</dd></div></dl>
        <div className="source">Source: {data?.source || 'Udemy'}</div>
        {!data?.created && <p className="unavailable">Udemy did not provide the creation date. We never substitute the last update.</p>}
      </>}
      {['error', 'disconnected'].includes(state.status) && <div className="state"><div className="state-icon" aria-hidden="true">◷</div><h2>{state.status === 'disconnected' ? 'Refresh this course page' : 'The dates aren’t available yet'}</h2><p>{state.status === 'disconnected' ? 'The extension could not connect to this page. Refresh it, then reopen this popup.' : 'Udemy may be temporarily blocking the request. You can try again.'}</p></div>}
      {['error', 'unavailable'].includes(state.status) && <button className="button secondary" onClick={() => setAttempt(value => value + 1)}>Try again</button>}
      {state.status === 'disconnected' && <button className="button" onClick={async () => {
        try { await browser.tabs.reload(tabId); window.close(); } catch { setState({ status: 'error', data: null }); }
      }}>Refresh course page</button>}
      {currentCourse && <button type="button" className="button secondary" aria-disabled={saving || !courses || added || full}
        onClick={() => { if (courses && !added && !full) editComparison('add', currentCourse); }}>{added ? 'Added to comparison' : 'Add to comparison'}</button>}
      {currentCourse && full && !added && <p className="unavailable">Comparison is full. Remove a course in Compare courses.</p>}
    </section>
    <aside className="context"><span aria-hidden="true">ⓘ</span><p>A course’s age is one useful signal. Check its curriculum and reviews for content quality.</p></aside>
    </>}
    <p className="comparison-status" role="status">{comparisonStatus}</p>
    <footer><span>No tracking. No account needed.</span><nav aria-label="Help"><a href={SUPPORT} target="_blank" rel="noreferrer">Support</a><a href={POLICY} target="_blank" rel="noreferrer">Privacy</a></nav></footer>
  </main>;
}
