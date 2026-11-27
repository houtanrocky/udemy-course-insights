export const COURSE_URL = 'https://www.udemy.com/course/course-insights-demo/';
export const COURSE = { id: 314159, title: 'Modern JavaScript: From Fundamentals to Projects', created: '2020-04-16T12:00:00Z', last_update_date: '2026-09-12' };

export function courseHTML({ title = COURSE.title, id = COURSE.id, update = '<span data-purpose="last-update-date">Last updated 9/2026</span>', embedded = '', heading = true, main = true, dark = true } = {}) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>
    *{box-sizing:border-box}body{margin:0;font:16px/1.6 Arial,sans-serif;color:#272334;background:#fff}nav{height:74px;padding:20px 48px;display:flex;gap:32px;align-items:center;border-bottom:1px solid #e6e1ec}.wordmark{font-size:25px;font-weight:750;letter-spacing:-1px}.search{border:1px solid #aaa0b5;border-radius:30px;padding:8px 24px;flex:1;color:#6c637a;font-size:14px}.demo{font-size:11px;color:#71677e;background:#f4f0fa;padding:4px 12px;border-radius:5px}.hero{padding:28px max(32px,calc((100vw - 1120px)/2));background:${dark ? '#222035' : '#f9f7fc'};color:${dark ? '#fff' : '#272334'}}.hero-content{max-width:740px}.breadcrumb{font-size:13px;color:${dark ? '#d7c6ff' : '#6840c6'};margin-bottom:18px}h1{font-size:34px;line-height:1.2;letter-spacing:-.8px;max-width:730px;margin:0 0 16px}.subtitle{font-size:18px;color:${dark ? '#dedbe7' : '#625b74'};margin:0 0 18px}.rating{font-size:14px;margin:15px 0}.rating strong{color:${dark ? '#efcb8e' : '#855b0e'}}.creator{font-size:13px;margin-bottom:12px}.meta{display:flex;flex-wrap:wrap;gap:6px 20px;font-size:13px}.learn{padding:28px max(32px,calc((100vw - 1120px)/2))}.learn-box{max-width:740px;border:1px solid #ded8e5;padding:22px 28px}.learn h2{margin:0 0 10px;font-size:24px}.points{display:grid;grid-template-columns:1fr 1fr;gap:12px 26px;font-size:14px}.points p{margin:0}.footnote{font-size:11px;color:#756b82;margin-top:18px}@media(max-width:600px){nav{padding:12px 20px}.search{display:none}.hero{padding:24px}h1{font-size:27px}.learn{padding:24px}.points{grid-template-columns:1fr}.demo{margin-left:auto}}
    </style></head><body ${id ? `data-clp-course-id="${id}"` : ''}><nav aria-label="Example course navigation"><span class="wordmark">Course preview</span><span class="search">Explore your next skill</span><span class="demo">Demonstration course</span></nav>${main ? '<main>' : ''}<section class="hero"><div class="hero-content"><div class="breadcrumb">Development &nbsp; › &nbsp; Programming &nbsp; › &nbsp; JavaScript</div>${heading ? `<h1 data-purpose="lead-title">${title}</h1>` : ''}<p class="subtitle">Build a solid foundation and put your skills to work with practical projects.</p><div class="rating"><strong>4.7 ★★★★★</strong> &nbsp; Course information preview</div><p class="creator">Created by Example instructor</p><div class="meta" data-purpose="course-meta-info">${update}<span>English</span><span>English captions</span></div></div></section><section class="learn"><div class="learn-box"><h2>What you’ll learn</h2><div class="points"><p>✓ Understand JavaScript fundamentals</p><p>✓ Build interactive projects</p><p>✓ Work with modern browser APIs</p><p>✓ Practice problem-solving skills</p></div></div><p class="footnote">Demonstration page for Udemy Course Insights. Course details and dates are sample data.</p></section>${main ? '</main>' : ''}${embedded}</body></html>`;
}

export async function fixtureRoutes(context, { html = courseHTML(), data = COURSE, status = 200, delay = 0, projectFields = false } = {}) {
  const requests = [];
  await context.route('https://**.udemy.com/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname.startsWith('/api-2.0/')) {
      requests.push(request.url());
      if (delay) await new Promise(resolve => setTimeout(resolve, delay));
      const fields = url.searchParams.get('fields[course]')?.split(',');
      const result = projectFields && fields ? Object.fromEntries(Object.entries(data).filter(([field]) => fields.includes(field))) : data;
      await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(result) }).catch(() => {});
    } else if (request.isNavigationRequest()) {
      await route.fulfill({ contentType: 'text/html', body: html });
    } else await route.abort();
  });
  return requests;
}
