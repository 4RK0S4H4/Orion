#!/usr/bin/env node
/* What Orion's own parts cost when they are put in a page (decision 0145): each component's page, its content put in again in one go
   as an app draws a view, and the layouts Orion's script forces before the browser would have laid it out anyway. Read together, write
   together (S4.util.measure, placed, tracks): none, for most. HOLD lists the parts that still ask, with the most they may: never raise
   one; a part that needs fewer says so. Chromium only (DevTools trace).
   Usage: node tests/mount.mjs [--only=a,b]   SPEED_ROOT=<dir> serves another checkout */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';

const only = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const root = resolve(process.env.SPEED_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..'));
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
/* what still measures words or a picture of its own as it is set up */
const HOLD = { assistant: 1 /* its field's height, as in message */, 'a view of twelve groups, six tab rows, a nav bar and three bars': 1, 'top-app-bar': 1, tabs: 2,   /* one for everything a page of parts asks as it is set up */
  board: 4, cells: 10  /* a table's own word measuring, as in table */, chart: 20, copy: 5, desktop: 5, 'doc-tabs': 2, expand: 1, fab: 5, 'image-color': 5, 'jump-pill': 1, message: 1, month: 4, motion: 4, 'nav-rail': 7, rating: 4, site: 4, table: 12, 'tag-input': 1, 'text-field': 2, words: 2 /* one ruler for each of its two charts, as on the chart page */,
  workspace: 3 /* its own size, a tab bar's height, and the one for everything (decision 0147) */ };
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const BLANK = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Mount</title><link rel="stylesheet" href="/components/orion.css"></head><body><main id="m"></main><script src="/components/assets/icons.js"></script><script src="/components/orion.js"></script></body></html>';
const server = createServer((q, a) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = join(root, path);
  if (path === '/components/mount/blank.html') { a.writeHead(200, { 'content-type': MIME['.html'] }); return a.end(BLANK); }
  if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { a.writeHead(404); return a.end(); }
  a.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); a.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;

const group = (n) => `<div class="s4-button-group" data-connected data-select="single" aria-label="Range ${n}"><button class="s4-button" aria-pressed="true">Day</button><button class="s4-button">Week</button><button class="s4-button">Month</button></div>`;
const tabs = (n) => `<div class="s4-tabs" role="tablist" aria-label="Part ${n}"><button class="s4-tab" aria-controls="a${n}"><span class="s4-tab-label">One</span></button><button class="s4-tab" aria-controls="b${n}"><span class="s4-tab-label">Two</span></button></div><div id="a${n}">A</div><div id="b${n}" hidden>B</div>`;
const bar = `<nav class="s4-nav-bar" aria-label="Main">${['Home', 'Bills', 'Trips'].map((x, i) => `<a class="s4-nav-item" href="#${x}"${i ? '' : ' aria-current="page"'}><span class="s4-nav-indicator"><span class="s4-icon" data-icon="home"></span></span><span class="s4-nav-label">${x}</span></a>`).join('')}</nav>`;
const head = (n) => `<div style="block-size:120px;overflow:auto"><header class="s4-top-app-bar" data-size="medium"><h2 class="s4-app-bar-title">Pane ${n}</h2></header><p>Words</p></div>`;
const many = (f, n) => Array.from({ length: n }, (_, i) => f(i)).join('');
const PARTS = { 'a view of twelve groups, six tab rows, a nav bar and three bars': many(group, 12) + many(tabs, 6) + bar + many(head, 3) };
const inside = (html) => { const d = html.slice(html.search(/<main[\s>]/), html.lastIndexOf('</main>')).replace(/^<main[^>]*>/, ''); return (html.includes('</main>') ? d : html.replace(/^[\s\S]*<body[^>]*>|<\/body>[\s\S]*$/g, '')).replace(/<script[\s\S]*?<\/script>|<iframe[\s\S]*?<\/iframe>/g, ''); };
for (const c of readdirSync(join(root, 'components')).sort()) { const f = join(root, 'components', c, c + '.html'); if (existsSync(f)) PARTS[c] = inside(readFileSync(f, 'utf8')); }

/* going somewhere, in the showcase: the layouts Orion's script forces in the tap itself. One is due: the scroll position is set, and it needs to know how tall
   the new screen is. Anything more is laid out twice (the title used to ask whether it shows, after the new view had come in) */
const MOVES = { 'a view change': ['.s4-nav-rail .s4-nav-item[data-view="board"]', 1], 'a page opening': ['.s4-view:not([hidden]) [data-page-open]', 1] };

const browser = await pw.chromium.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), fails = [], fewer = [];
for (const [name, html] of Object.entries(PARTS)) {
  if (only.length && !only.includes(name)) continue;
  await page.goto(ORIGIN + '/components/mount/blank.html'); await page.evaluate(() => Promise.all([S4.ready, ...[...document.fonts].map((f) => f.load())]));   /* the faces first: one that came in the middle of the count made every FAB measure itself again, one run in twelve */
  await page.waitForTimeout(80);
  await browser.startTracing(page, { categories: ['-*', 'devtools.timeline', 'disabled-by-default-devtools.timeline.stack'] });
  await page.evaluate(async (h) => { document.getElementById('m').innerHTML = h; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }, html);
  const events = JSON.parse((await browser.stopTracing()).toString()).traceEvents, by = {}; let n = 0;
  for (const e of events) {
    const s = e.name === 'Layout' && e.args && e.args.beginData && e.args.beginData.stackTrace; if (!s || !s.length) continue;
    n++; const at = s.slice(0, 2).map((f) => `${f.functionName || 'a function'} (orion.js:${f.lineNumber})`).join(' from '); by[at] = (by[at] || 0) + 1;
  }
  const most = HOLD[name] || 0;
  if (n > most) fails.push(`${name}: ${n} forced layouts, at most ${most}. ${Object.entries(by).map(([k, v]) => `${v} by ${k}`).join('; ')}`);
  else if (n < most) fewer.push(`${name} ${n} of ${most}`);
}
for (const [name, [sel, most]] of Object.entries(MOVES)) {
  if (only.length && !only.includes(name)) continue;
  await page.goto(ORIGIN + '/demo/index.html'); await page.evaluate(() => Promise.all([S4.ready, document.fonts.ready])); await page.waitForTimeout(400);
  /* there and back once: the first time also reads the tokens, which are kept */
  await page.evaluate((s) => [...document.querySelectorAll(s)].find((x) => x.getClientRects().length).click(), sel); await page.waitForTimeout(700); await page.evaluate(() => history.back()); await page.waitForTimeout(700);
  await browser.startTracing(page, { categories: ['-*', 'devtools.timeline', 'disabled-by-default-devtools.timeline.stack'] });
  await page.evaluate(async (s) => { /* a press takes the focus with it */ const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); e.focus({ preventScroll: true }); await new Promise((r) => requestAnimationFrame(r)); e.click(); await new Promise((r) => setTimeout(r)); }, sel);
  const events = JSON.parse((await browser.stopTracing()).toString()).traceEvents, by = [];
  const click = events.find((e) => e.name === 'EventDispatch' && e.args.data.type === 'click'); if (!click) throw new Error(`${name}: nothing was pressed`);
  const paint = events.filter((e) => e.name === 'Paint' && e.ts > click.ts).sort((a, b) => a.ts - b.ts)[0];
  for (const e of events) { const s = e.name === 'Layout' && e.args && e.args.beginData && e.args.beginData.stackTrace; if (s && s.length && e.ts >= click.ts && (!paint || e.ts < paint.ts)) by.push(s.slice(0, 2).map((f) => `${f.functionName || 'a function'} (${f.url.split('/').pop().split('?')[0]}:${f.lineNumber}${process.env.COL ? ':' + f.columnNumber : ''})`).join(' from ')); }
  if (by.length > most) fails.push(`${name}: ${by.length} forced layouts, at most ${most}. ${by.join('; ')}`); else if (by.length < most) fewer.push(`${name} ${by.length} of ${most}`);
}
await browser.close(); server.close();
if (fewer.length) console.log('Fewer than held (fonts and pictures can come a frame later): ' + fewer.join(', '));
if (fails.length) { console.log('Putting a part in a page made the browser lay it out for Orion:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log(`Mount: ${only.length || Object.keys(PARTS).length} pages put in again; no part lays the page out for itself beyond the ${Object.keys(HOLD).length} held.`);
