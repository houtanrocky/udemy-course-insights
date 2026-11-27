// Shadow DOM styles stay inside the content bundle; no page stylesheets are loaded.
export default `
:host { color-scheme: light; text-align: start; }
* { box-sizing: border-box; }
.panel { font: 14px/1.5 -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #242237; background: #f5f2ff; border: 1px solid #d9cef5; border-inline-start: 4px solid #6840c6; border-radius: 10px; padding: 14px 18px; }
.eyebrow { display: flex; align-items: center; gap: 5px; color: #6344a2; font-size: 10px; font-weight: 750; letter-spacing: 1.4px; margin-bottom: 6px; }
.eyebrow svg { display: block; width: 20px; height: 20px; flex: 0 0 20px; }
.date-row { display: flex; gap: 6px 18px; flex-wrap: wrap; align-items: baseline; }
.date-row span { font-weight: 550; }
time { font-weight: 750; font-size: 17px; color: #452588; }
p { margin: 6px 0 0; color: #625b74; font-size: 12px; }
button { font: inherit; font-size: 12px; font-weight: 650; background: #fff; color: #452588; border: 1px solid #a48dce; border-radius: 6px; padding: 6px 12px; margin-top: 10px; cursor: pointer; }
button:hover { background: #ece5fc; }
button[aria-disabled="true"] { background: #f5f2ff; color: #625b74; cursor: default; }
button:focus-visible { outline: 3px solid #6840c6; outline-offset: 3px; }
.comparison-action { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 10px; color: #625b74; font-size: 12px; }
@media (max-width: 420px) { .panel { padding: 12px; } .date-row { display: grid; } }
`;
