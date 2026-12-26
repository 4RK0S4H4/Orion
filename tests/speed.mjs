#!/usr/bin/env node
/* Orion interaction speed (round 117, issue 24: "apps feel laggy"). In Chromium with the DevTools protocol, on a local server, it
   uses pages the way a person does (real taps, clicks, keys and wheel turns) and measures every interaction:
     inp      input to next paint: the Event Timing entries of the interaction (PerformanceObserver 'event', durationThreshold 16),
              the longest of them, as INP counts it; "<16" when the browser did not report it because it was under 16 ms
     paint    the same from the page's side: from the input event's time stamp to just after the next frame (rAF, then a message)
     long     long tasks (over 50 ms) in the second after the input: how many and their total
     layouts / styles   layout and style recalculations in that second (Performance.getMetrics deltas: LayoutCount, RecalcStyleCount)
     layout ms / style ms / script ms   LayoutDuration, RecalcStyleDuration and ScriptDuration deltas
     jank/max frame   frames over 50 ms apart in that second, and the longest gap between two frames (a stutter in the motion)
     at rest  layouts in a second before the interaction, with nothing touched (a loop that lays the page out every frame)
     forced   layouts (and style recalculations) forced by a script reading layout after a write: from a trace of one more run,
              each Layout or UpdateLayoutTree that runs inside a script (or carries the script's stack)
   under three conditions: 390 wide at 4x and 6x CPU slowdown (Emulation.setCPUThrottlingRate) and 1280 wide at full speed.
   Interactions: the Showcase (nav destinations, a button group, tabs, opening a menu and a panel, typing, scrolling a list and a
   virtual table), the dashboard, data-table and list-detail templates, the docs template's keymap layer switch (the site bundle's
   [data-period] switch rolls 47 keys), and tests/fixtures/speed-tabs.html, a stand-in for an owner's app whose views draw
   themselves again each time they are shown (its own repository is private and CI checks out only Orion).
   The guard: medians over several runs, each interaction held to its budgets (below: input to next paint and long tasks at 390
   and 6x in yardsticks of the machine's speed; style recalculations, elements restyled, forced layouts and layouts at rest at
   390 and 4x; 1.75 times what each measured in round 130, so a twofold regression fails); and the known-bad page
   tests/fixtures/bad-speed-thrash.html (a read-after-write loop) must fail them on input to next paint, or the guard has gone blind.
   Usage: node tests/speed.mjs [--report] [--only=text] [--repeats=5] [--conditions=390x4,390x6,1280]
     --report   print the tables and the verdicts, exit 0 even over budget (the bad page must still be caught)
   SPEED_ROOT=<dir> serves another checkout (to measure before and after side by side).
   The scrollbar's cost (decision 0134): wheel, keys and a pointer sweep with classic scrollbars, Orion's pill against
   data-scrollbar="system", held by the work counted, never by the clock (below, decision 0144). */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([\w-]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const REPORT = !!args.report;
const REPEATS = Math.max(1, +args.repeats || 5);
const ONLY = typeof args.only === 'string' ? args.only : '';
const SELECTORS = !!args.selectors;   /* one more traced run per interaction at 390x4 with CSS selector stats: the selectors that cost the most style time */
const root = resolve(process.env.SPEED_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..'));
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = createServer((req, res) => {
  const file = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;

const ALL_CONDITIONS = [
  { id: '390x4', label: '390 wide, 4x slower CPU', width: 390, height: 844, cpu: 4, mobile: true, trace: true },
  { id: '390x6', label: '390 wide, 6x slower CPU', width: 390, height: 844, cpu: 6, mobile: true },
  { id: '1280', label: '1280 wide, full speed', width: 1280, height: 800, cpu: 1, mobile: false, trace: true },
];
const CONDITIONS = typeof args.conditions === 'string' ? ALL_CONDITIONS.filter((c) => args.conditions.split(',').includes(c.id)) : ALL_CONDITIONS;
const SETTLE = 1000;   /* ms watched after each input: long tasks, layouts and script in that window belong to the interaction */

/* ---------- budgets ----------
   inp and long: medians at 390x6, in yardsticks (the machine's own speed under that throttle, measured first; 70 to 100 ms
   on a GitHub runner); styles (style recalculations), restyled (elements restyled, all recalculations added up) and forced
   (forced layouts): one traced run at 390x4, counts that do not depend on the machine; rest: layouts in a second with nothing
   touched. Round 130 (GitHub #34, decision 0126): every interaction is held to 1.75 times what it measured after round 130
   (MEASURED, medians of three CI machines), so a twofold regression in any of them fails, with a floor where a number is too
   small or too noisy to double cleanly (half a yardstick of input to next paint, two of long tasks, 2 forced layouts, 10
   recalculations, 50 elements). The round's own base fails them (the button group, tabs, nav). DEFAULT holds anything not
   measured here, and the known-bad page, which must fail it on input to next paint (thrash: about 2.5 yardsticks) as well as
   on forced layouts and recalculations. */
const DEFAULT = { inp: 1.6, long: 4, forced: 12, rest: 10, styles: 60, restyled: 2000 };
const MEASURED = {   /* inp, long (yardsticks at 390x6; the larger of two three-machine medians), styles, restyled, forced (390x4) */
  'showcase: nav destination': [1.15, 4.42, 53, 781, 8],
  'showcase: button group': [1.45, 0.94, 70, 1195, 0],
  'showcase: tabs': [2.16, 2.51, 73, 1120, 5],
  'showcase: typing': [0.23, 0.7, 16, 1254, 9],
  'showcase: open menu': [1.82, 1.6, 31, 1170, 4],
  'showcase: open panel': [2.95, 2.71, 33, 1460, 4],
  'showcase: scroll list': [0, 0, 17, 205, 0],
  'showcase: scroll table': [0, 0, 16, 8, 8],
  'dashboard: nav destination': [0.92, 0.68, 38, 334, 8],
  'dashboard: button group': [0.57, 0, 21, 198, 0],
  'data-table: search typing': [2.38, 6.96, 67, 1450, 17],
  'data-table: sort column': [3.75, 3.38, 25, 1428, 2],
  'data-table: scroll table': [0, 5.11, 6, 0, 6],
  'list-detail: open item': [1.03, 0.63, 34, 159, 3],
  'list-detail: scroll list': [0, 0, 7, 116, 0],
  'docs: keymap layer switch': [1.36, 0.83, 27, 687, 2],
  'app stand-in: tab switch': [1.35, 1.85, 49, 487, 7],
};
const budget = (id) => {
  const m = MEASURED[id]; if (!m) return Object.assign({}, DEFAULT);
  const k = 1.75, up = (v, floor, step) => Math.max(floor, Math.ceil(v * k / step) * step);
  return { inp: up(m[0], 0.5, 0.1), long: up(m[1], 2, 0.1), styles: up(m[2], 10, 1), restyled: up(m[3], 50, 10), forced: up(m[4], 2, 1), rest: DEFAULT.rest };
};

/* ---------- what is measured in the page ---------- */
const PROBE = () => {
  const S = window.__sp = { ev: [], lt: [], paint: [], frames: null, et: false };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) S.ev.push({ n: e.name, t: e.startTime, d: e.duration, id: e.interactionId || 0 }); }).observe({ type: 'event', durationThreshold: 16, buffered: true }); S.et = true; } catch (e) { /* no Event Timing: paint still measures */ }
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) S.lt.push({ t: e.startTime, d: e.duration }); }).observe({ type: 'longtask', buffered: true }); } catch (e) { /* none */ }
  const after = (ts, type) => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => S.paint.push({ t: ts, n: type, d: performance.now() - ts }); c.port2.postMessage(0); });
  for (const type of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(type, (e) => { if (e.isTrusted) after(e.timeStamp, type); }, true);
  S.startFrames = () => { const f = S.frames = []; const loop = (t) => { if (S.frames !== f) return; f.push(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop); };
  S.stopFrames = () => { const f = S.frames || []; S.frames = null; let max = 0, jank = 0; for (let i = 1; i < f.length; i++) { const g = f[i] - f[i - 1]; max = Math.max(max, g); if (g > 50) jank++; } return { frames: f.length, max, jank }; };
};

const median = (xs) => { const a = xs.filter((x) => x != null && !Number.isNaN(x)).sort((x, y) => x - y); if (!a.length) return null; const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const METRICS = ['LayoutCount', 'RecalcStyleCount', 'LayoutDuration', 'RecalcStyleDuration', 'ScriptDuration', 'TaskDuration'];
async function metrics(cdp) { const { metrics: m } = await cdp.send('Performance.getMetrics'); const o = {}; for (const x of m) if (METRICS.includes(x.name)) o[x.name] = x.value; return o; }

/* the n-th visible element matching sel, scrolled into view; its centre in the viewport, or null */
async function find(p, sel, n = 0) {
  return p.evaluate(([sel, n]) => {
    const vis = [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length && !e.closest('[hidden], [inert]') && getComputedStyle(e).visibility !== 'hidden');
    const el = vis[((n % vis.length) + vis.length) % vis.length];
    if (!el) return null;
    el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, count: vis.length };
  }, [sel, n]);
}
const tapAt = (p, cond, at) => (cond.mobile ? p.touchscreen.tap(at.x, at.y) : p.mouse.click(at.x, at.y));
const go = (p, view) => p.evaluate((v) => { const app = document.querySelector('.s4-app'); S4.app.go(app, v); }, view).then(() => sleep(900));
const back = (p) => p.evaluate(() => history.back()).then(() => sleep(900));

/* ---------- the interactions ----------
   page; kind tap | type | scroll; setup(p, cond) once before the runs; target(p, cond, i) -> where to act on run i (null skips);
   after(p, cond) after each run, not measured */
const NAV = '.s4-nav-bar .s4-nav-item, .s4-nav-rail .s4-nav-item';
const navCycle = [1, 2, 3, 4, 0];
const INTERACTIONS = [
  { id: 'showcase: nav destination', page: 'demo/index.html', kind: 'tap', target: (p, c, i) => find(p, NAV, navCycle[i % 5]), after: () => sleep(300) },
  { id: 'showcase: button group', page: 'demo/index.html', kind: 'tap', setup: (p) => go(p, 'controls'), target: (p) => find(p, '.s4-view:not([hidden]) .s4-button-group[aria-label="View"] > button[aria-pressed="false"]') },
  { id: 'showcase: tabs', page: 'demo/index.html', kind: 'tap', target: (p) => find(p, '.s4-view:not([hidden]) .s4-tabs[aria-label="Sections"] .s4-tab[aria-selected="false"]') },
  { id: 'showcase: typing', page: 'demo/index.html', kind: 'type', text: 'Maya Lin', setup: (p) => go(p, 'forms'), target: (p) => find(p, '#f-name') },
  { id: 'showcase: open menu', page: 'demo/index.html', kind: 'tap', target: (p) => find(p, '.s4-view:not([hidden]) button.s4-button[data-menu="more-menu"]'), after: (p) => p.keyboard.press('Escape').then(() => sleep(700)) },
  { id: 'showcase: open panel', page: 'demo/index.html', kind: 'tap', target: (p) => find(p, '.s4-view:not([hidden]) button[data-sheet="share-note"]'), after: (p) => p.keyboard.press('Escape').then(() => sleep(800)) },
  { id: 'showcase: scroll list', page: 'demo/index.html', kind: 'scroll', setup: (p) => go(p, 'home'), target: (p) => find(p, '#note-list') },
  { id: 'showcase: scroll table', page: 'demo/index.html', kind: 'scroll', setup: async (p, c) => { const at = await find(p, '[data-page-open="library"]'); if (at) { await tapAt(p, c, at); await sleep(1200); } }, target: (p) => find(p, '.s4-table-wrap[data-virtual]') },
  { id: 'dashboard: nav destination', page: 'templates/dashboard.html', kind: 'tap', target: (p, c, i) => find(p, NAV, [1, 2, 0][i % 3]), after: () => sleep(300) },
  { id: 'dashboard: button group', page: 'templates/dashboard.html', kind: 'tap', setup: (p) => go(p, 'overview'), target: (p) => find(p, '.s4-view:not([hidden]) .s4-button-group[data-connected] > button[aria-pressed="false"]') },
  { id: 'data-table: search typing', page: 'templates/data-table.html', kind: 'type', text: 'oak', target: (p) => find(p, '.s4-view:not([hidden]) input.s4-search-input') },
  { id: 'data-table: sort column', page: 'templates/data-table.html', kind: 'tap', target: (p, c, i) => find(p, '.s4-view:not([hidden]) th[aria-sort] button', i % 2) },
  { id: 'data-table: scroll table', page: 'templates/data-table.html', kind: 'scroll', target: (p) => find(p, '.s4-view:not([hidden]) .s4-table-wrap') },
  { id: 'list-detail: open item', page: 'templates/list-detail.html', kind: 'tap', target: (p) => find(p, '#rl-list .s4-list-item[aria-selected="false"]'), after: async (p) => { if (await p.evaluate(() => !!document.querySelector('.s4-split[data-open]') && innerWidth < 840)) await back(p); else await sleep(300); } },
  { id: 'list-detail: scroll list', page: 'templates/list-detail.html', kind: 'scroll', target: (p) => find(p, '#rl-list') },
  { id: 'docs: keymap layer switch', page: 'templates/docs.html', kind: 'tap', target: (p) => find(p, '.ml-keymap .s4-button-group > button[aria-pressed="false"]') },
  /* decision 0115's question (GitHub #34): what a rail section title's padding, opening and closing with the edge on Morph,
     costs beside the rail's own moving width; the same toggle with the titles' padding snapping (not animated) beside it */
  { id: 'desktop-app: rail toggle', page: 'templates/desktop-app.html', kind: 'tap', info: true, target: (p) => find(p, '.s4-nav-rail [data-rail-toggle]'), after: () => sleep(300) },
  { id: 'desktop-app: rail toggle, titles snap', page: 'templates/desktop-app.html?titles-snap', kind: 'tap', info: true, setup: (p) => p.addStyleTag({ content: '.s4-nav-rail .s4-nav-rail-title { transition: opacity var(--s4-motion-state) !important }' }), target: (p) => find(p, '.s4-nav-rail [data-rail-toggle]'), after: () => sleep(300) },
  { id: 'app stand-in: tab switch', page: 'tests/fixtures/speed-tabs.html', kind: 'tap', target: (p, c, i) => find(p, NAV, navCycle[i % 5]), after: () => sleep(300) },
  /* the same app on Orion 1.3.0, the release it ships today (releases/1.3.0): measured beside it, never held to a budget */
  { id: 'app stand-in on 1.3.0: tab switch', page: 'tests/fixtures/speed-tabs.html?orion=1.3.0', kind: 'tap', info: true, target: (p, c, i) => find(p, NAV, navCycle[i % 5]), after: () => sleep(300) },
  { id: 'known bad: layout thrash', page: 'tests/fixtures/bad-speed-thrash.html', kind: 'tap', bad: true, target: (p) => find(p, '#thrash') },
].filter((x) => !ONLY || x.id.includes(ONLY) || x.bad);

/* ---------- forced layouts from a trace ---------- */
const TRACE_CATS = ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.stack', 'v8.execute', 'blink'];
const JS_EVENTS = new Set(['FunctionCall', 'EventDispatch', 'TimerFire', 'FireAnimationFrame', 'RunMicrotasks', 'v8.callFunction', 'EvaluateScript', 'FireIdleCallback', 'V8.Execute', 'v8.run', 'ResizeObserver::DeliverObservations', 'IntersectionObserverController::computeIntersections']);
function forcedFrom(buf) {
  let data; try { data = JSON.parse(buf.toString('utf8')); } catch { return null; }
  const evs = Array.isArray(data) ? data : data.traceEvents || [];
  const mains = new Set(evs.filter((e) => e.ph === 'M' && e.name === 'thread_name' && e.args && e.args.name === 'CrRendererMain').map((e) => e.pid + ':' + e.tid));
  const spans = {}, open = {}, hits = [];
  const top = (st) => { const f = Array.isArray(st) && st[0]; return f ? `${f.functionName || '(anonymous)'} ${String(f.url || '').split('/').pop().split('?')[0]}:${f.lineNumber}:${f.columnNumber}` : null; };
  const label = (e) => { const d = e.args && e.args.data; return d && d.functionName ? `${d.functionName} ${String(d.url || '').split('/').pop().split('?')[0]}:${d.lineNumber}:${d.columnNumber}` : e.name + (d && d.type ? ':' + d.type : ''); };
  for (const e of evs) {
    const k = e.pid + ':' + e.tid;
    if (!mains.has(k)) continue;
    const isJs = JS_EVENTS.has(e.name), isLayout = e.name === 'Layout' || e.name === 'UpdateLayoutTree';
    if (!isJs && !isLayout) continue;
    let start = e.ts, end = e.ts + (e.dur || 0);
    if (e.ph === 'B') { (open[k + e.name] = open[k + e.name] || []).push(e); continue; }
    if (e.ph === 'E') { const b = (open[k + e.name] || []).pop(); if (!b) continue; start = b.ts; end = e.ts; if (isLayout) hits.push({ k, name: e.name, start, stack: top(b.args && b.args.beginData && b.args.beginData.stackTrace) }); else (spans[k] = spans[k] || []).push([start, end, label(b)]); continue; }
    if (e.ph !== 'X') continue;
    if (isLayout) hits.push({ k, name: e.name, start, stack: top((e.args && e.args.beginData && e.args.beginData.stackTrace) || (e.args && e.args.data && e.args.data.stackTrace)) });
    else (spans[k] = spans[k] || []).push([start, end, label(e)]);
  }
  /* every style recalculation in the run (not only the forced ones): how many, and how many elements each restyled (the
     cost a broad :has() or an inherited custom property change shows up in); and, with --selectors, the selectors that cost */
  let recalcs = 0, restyled = 0, calls = 0;
  const sizes = [], why = {};
  const sel = {};
  for (const e of evs) {
    if (!mains.has(e.pid + ':' + e.tid)) continue;
    if (e.name === 'FunctionCall' && e.ph !== 'E') calls++;   /* the browser calls into script: a listener, a timer, a frame, an observer */
    if (e.name === 'UpdateLayoutTree' && (e.ph === 'X' || e.ph === 'E')) {
      const a = e.args || {}, n = a.elementCount ?? (a.endData && a.endData.elementCount) ?? (a.data && a.data.elementCount);
      recalcs++; if (typeof n === 'number') { restyled += n; sizes.push(n); }
    }
    /* why elements were restyled (invalidation tracking, with --selectors): reason and node, counted */
    if (/InvalidationTracking$/.test(e.name) && e.args && e.args.data) {
      const d = e.args.data, k = `${e.name.replace(/InvalidationTracking$/, '')}: ${d.reason || d.invalidationList && JSON.stringify(d.invalidationList).slice(0, 120) || '?'} @ ${d.nodeName || '?'}${d.subtree ? ' (subtree)' : ''}`;
      why[k] = (why[k] || 0) + 1;
    }
    if (e.name === 'SelectorStats' && e.args && e.args.selector_stats) {
      for (const t of e.args.selector_stats.selector_timings || []) {
        const k = t.selector, o = sel[k] || (sel[k] = { us: 0, attempts: 0, matches: 0 });
        o.us += t['elapsed (us)'] ?? t.elapsed_us ?? t.elapsed ?? 0; o.attempts += t.match_attempts || 0; o.matches += t.match_count || 0;
      }
    }
  }
  let layouts = 0, styles = 0, allLayouts = 0;
  const where = {};   /* who forced the layouts: the script's top frame, else the innermost script around it */
  for (const h of hits) {
    if (h.name === 'Layout') allLayouts++;
    const around = (spans[h.k] || []).filter(([s, en]) => s <= h.start && h.start <= en).sort((a, b) => b[0] - a[0])[0];
    if (!h.stack && !around) continue;
    if (h.name === 'Layout') { layouts++; const w = h.stack || around[2]; where[w] = (where[w] || 0) + 1; } else styles++;
  }
  return { layouts, styles, allLayouts, where, recalcs, restyled, calls, sel, big: sizes.sort((a, b) => b - a).slice(0, 4), why };
}

/* the source around file:line:col of a top frame, so a forced layout names its code in the log */
const sources = {};
function snippet(page, where) {
  const m = / ([\w.-]+\.js):(\d+):(\d+)$/.exec(where); if (!m) return '';
  const base = join(root, dirname(page)), cands = [join(base, m[1]), join(root, 'components', m[1]), join(root, 'components/assets', m[1]), join(root, 'demo', m[1])];
  const file = cands.find((f) => existsSync(f)); if (!file) return '';
  const lines = sources[file] || (sources[file] = readFileSync(file, 'utf8').split('\n')), n = +m[2], c = +m[3] - 1, line = lines[n - 1] || '';   /* trace frames count lines and columns from 1 */
  return `  [${line.slice(Math.max(0, c - 70), c).replace(/\s+/g, ' ')} >>> ${line.slice(c, c + 50).replace(/\s+/g, ' ')}]`;
}

/* ---------- one run of one interaction ---------- */
async function run(p, cdp, cond, x, i, browser, traced) {
  const at = await x.target(p, cond, i);
  if (!at) return null;
  await sleep(150);   /* the scroll into view settles before the input */
  if (x.kind === 'scroll') await p.mouse.move(at.x, at.y);
  if (traced) await browser.startTracing(p, { categories: traced === 'selectors' ? [...TRACE_CATS, 'disabled-by-default-blink.debug', 'disabled-by-default-devtools.timeline.invalidationTracking'] : TRACE_CATS });
  const m0 = await metrics(cdp);
  const from = await p.evaluate(() => { const S = window.__sp; S.mark = performance.now(); if (S.startFrames) S.startFrames(); return S.mark; });
  if (x.kind === 'tap') await tapAt(p, cond, at);
  else if (x.kind === 'type') {
    await tapAt(p, cond, at); await sleep(250);
    await p.evaluate(() => { const S = window.__sp; S.mark2 = performance.now(); });
    for (const ch of x.text) { await p.keyboard.press(ch === ' ' ? 'Space' : ch); await sleep(120); }
  } else {
    const dir = i % 2 ? -1 : 1;
    for (let k = 0; k < 8; k++) { await p.mouse.wheel(0, 220 * dir); await sleep(60); }
  }
  await sleep(SETTLE);
  const m1 = await metrics(cdp);
  const pageSide = await p.evaluate(([from, kind]) => {
    const S = window.__sp, t0 = kind === 'type' ? S.mark2 : from;
    const ev = S.ev.filter((e) => e.t >= t0 - 1 && e.id);
    const byId = {}; for (const e of ev) byId[e.id] = Math.max(byId[e.id] || 0, e.d);
    const lat = Object.values(byId);
    const paints = S.paint.filter((e) => e.t >= t0 - 1).map((e) => e.d);
    const lt = S.lt.filter((e) => e.t >= t0 - 1);
    return { et: S.et, lat, paints, long: { n: lt.length, ms: lt.reduce((a, e) => a + e.d, 0) }, frames: S.stopFrames ? S.stopFrames() : null };
  }, [from, x.kind]);
  let trace = null;
  if (traced) trace = forcedFrom(await browser.stopTracing());
  if (x.kind === 'type') { await p.keyboard.press('ControlOrMeta+A'); await p.keyboard.press('Backspace'); await sleep(400); }
  if (x.after) await x.after(p, cond);
  const d = (k) => (m1[k] || 0) - (m0[k] || 0);
  const per = x.kind === 'type';
  return {
    inp: pageSide.lat.length ? (per ? median(pageSide.lat) : Math.max(...pageSide.lat)) : (pageSide.et ? 0 : null),
    inpMax: pageSide.lat.length ? Math.max(...pageSide.lat) : 0,
    paint: pageSide.paints.length ? (per ? median(pageSide.paints) : Math.max(...pageSide.paints)) : null,
    longN: pageSide.long.n, longMs: pageSide.long.ms,
    layouts: d('LayoutCount'), styles: d('RecalcStyleCount'), layoutMs: d('LayoutDuration') * 1000, styleMs: d('RecalcStyleDuration') * 1000, scriptMs: d('ScriptDuration') * 1000,
    frames: pageSide.frames, trace,
  };
}

/* ---------- main ---------- */
const browser = await pw.chromium.launch();
const results = {};   /* results[cond][id] = summary */
const yard = {};      /* yard[cond] = the yardstick, ms */
const problems = [];
for (const cond of CONDITIONS) {
  console.log(`\n=== ${cond.label} (${REPEATS} runs each, medians) ===`);
  const ctx = await browser.newContext({ viewport: { width: cond.width, height: cond.height }, deviceScaleFactor: cond.mobile ? 3 : 1, isMobile: cond.mobile, hasTouch: cond.mobile, colorScheme: cond.mobile ? 'dark' : 'light' });
  await ctx.addInitScript(PROBE);
  results[cond.id] = {};
  /* the yardstick: how fast this machine is under this throttle (CI machines differ by 2x): a fixed piece of script, style
     and layout work, median of five; budgets are held in yardsticks, so a slower machine gets proportionally more room */
  {
    const yp = await ctx.newPage(), ycdp = await ctx.newCDPSession(yp);
    await yp.goto(ORIGIN + '/tests/fixtures/bad-speed-thrash.html'); await sleep(300);
    await ycdp.send('Emulation.setCPUThrottlingRate', { rate: cond.cpu });
    const t = [];
    for (let i = 0; i < 5; i++) t.push(await yp.evaluate((i) => {
      const t0 = performance.now(), box = document.createElement('div');
      box.innerHTML = Array.from({ length: 800 }, (_, k) => `<p class="s4-body-medium" style="margin:2px">Row ${k} ${i}</p>`).join('');
      document.body.appendChild(box); box.offsetHeight;
      const a = Array.from({ length: 20000 }, (_, k) => (k * 7919 + i) % 10007).sort((x, y) => x - y);
      box.remove();
      return performance.now() - t0 + a.length * 0;
    }, i));
    yard[cond.id] = median(t);
    await yp.close();
    console.log(`  yardstick: ${Math.round(yard[cond.id])} ms`);
  }
  let p = null, cdp = null, loaded = null;
  for (const x of INTERACTIONS) {
    try {
      if (loaded !== x.page) {
        if (p) await p.close();
        p = await ctx.newPage();
        p.on('pageerror', (e) => console.log(`     page error on ${x.page}: ${e.message}`));
        cdp = await ctx.newCDPSession(p);
        await cdp.send('Performance.enable');
        await p.goto(ORIGIN + '/' + x.page, { waitUntil: 'load' });
        await p.evaluate(() => document.fonts.ready);
        await sleep(800);
        loaded = x.page;
      }
      if (x.setup) await x.setup(p, cond);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: cond.cpu });
      /* the page at rest: layouts in a second with nothing touched, and what is animating (a loop that lays out every frame) */
      let idle = null;
      if (cond.trace) {
        const a0 = await metrics(cdp); await sleep(1000); const a1 = await metrics(cdp);
        idle = { layouts: a1.LayoutCount - a0.LayoutCount, ms: (a1.LayoutDuration - a0.LayoutDuration) * 1000, styles: a1.RecalcStyleCount - a0.RecalcStyleCount, styleMs: (a1.RecalcStyleDuration - a0.RecalcStyleDuration) * 1000, anims: await p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => {
          const t = a.effect && a.effect.target, kf = a.effect && a.effect.getKeyframes ? a.effect.getKeyframes() : [];
          const props = [...new Set(kf.flatMap((k) => Object.keys(k)))].filter((k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k));
          const name = t ? t.tagName.toLowerCase() + (t.id ? '#' + t.id : '') + (typeof t.className === 'string' && t.className.trim() ? '.' + t.className.trim().split(/\s+/).slice(0, 2).join('.') : '') : '?';
          return `${name}${(a.effect && a.effect.pseudoElement) || ''} ${a.animationName || a.transitionProperty || 'script'}: ${props.join(',')}`;
        })) };
      }
      const runs = [];
      for (let i = 0; i < REPEATS; i++) { const r = await run(p, cdp, cond, x, i, browser, false); if (r) runs.push(r); }
      let trace = null;
      if (cond.trace && runs.length) { const r = await run(p, cdp, cond, x, REPEATS, browser, true); trace = r && r.trace; }
      if (SELECTORS && cond.id === '390x4' && runs.length) {
        const r = await run(p, cdp, cond, x, REPEATS + 1, browser, 'selectors'), sel = r && r.trace && r.trace.sel;
        const top = sel ? Object.entries(sel).sort((a, b) => b[1].us - a[1].us).slice(0, 12) : [];
        if (top.length) console.log(`     ${x.id}: style time by selector (one run, selector stats on; ${r.trace.recalcs} recalcs, ${r.trace.restyled} elements):\n` + top.map(([k, o]) => `       ${String(Math.round(o.us / 1000 * 10) / 10).padStart(6)} ms  ${String(o.attempts).padStart(7)} tries  ${String(o.matches).padStart(5)} hits  ${k.slice(0, 150)}`).join('\n'));
        else console.log(`     ${x.id}: no selector stats in the trace`);
        const why = r && r.trace && Object.entries(r.trace.why).sort((a, b) => b[1] - a[1]).slice(0, 14);
        if (why && why.length) console.log(`     ${x.id}: why elements were restyled (invalidation tracking):\n` + why.map(([k, n]) => `       ${String(n).padStart(5)}  ${k.slice(0, 200)}`).join('\n'));
      }
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      if (!runs.length) { console.log(`  skip  ${x.id}: nothing to act on at this width`); continue; }
      const s = {
        inp: median(runs.map((r) => r.inp)), inpMax: Math.max(...runs.map((r) => r.inpMax || 0)), paint: median(runs.map((r) => r.paint)),
        longN: median(runs.map((r) => r.longN)), longMs: median(runs.map((r) => r.longMs)),
        layouts: median(runs.map((r) => r.layouts)), styles: median(runs.map((r) => r.styles)), layoutMs: median(runs.map((r) => r.layoutMs)), scriptMs: median(runs.map((r) => r.scriptMs)),
        styleMs: median(runs.map((r) => r.styleMs)), jank: median(runs.map((r) => r.frames && r.frames.jank)), maxFrame: median(runs.map((r) => r.frames && r.frames.max)),
        forced: trace ? trace.layouts : null, forcedStyles: trace ? trace.styles : null, n: runs.length, rest: idle ? idle.layouts : null,
        restyled: trace ? trace.restyled : null, restStyles: idle ? idle.styles : null, restStyleMs: idle ? idle.styleMs : null,
      };
      results[cond.id][x.id] = s;
      if (trace && trace.restyled > 400) console.log(`     ${x.id}: ${trace.recalcs} style recalculations restyled ${trace.restyled} elements; the largest ${trace.big.join(', ')}`);
      if (trace && trace.layouts > 3) {
        const top = Object.entries(trace.where).sort((a, b) => b[1] - a[1]).slice(0, 4);
        for (const [w, n] of top) console.log(`     ${x.id}: ${n} forced layout(s) from ${w}${snippet(x.page, w)}`);
      }
      if (idle && idle.layouts >= 5) {
        console.log(`     ${x.id}: while idle, ${idle.layouts} layouts (${Math.round(idle.ms)} ms) in a second; running: ${idle.anims.slice(0, 6).join(' | ') || 'no animations'}`);
        /* which loop lays out: every animation paused, then each kind alone running, and count again */
        const only = async (n) => {
          await p.evaluate((n) => { window.__spPaused = window.__spPaused || document.getAnimations().filter((a) => a.playState === 'running'); window.__spPaused.forEach((a) => { if ((a.animationName || a.transitionProperty) === n) a.play(); else a.pause(); }); }, n);
          await sleep(200); const b0 = await metrics(cdp); await sleep(1000); const b1 = await metrics(cdp);
          console.log(`       ${n ? 'only ' + n + ' running' : 'every animation paused'}: ${b1.LayoutCount - b0.LayoutCount} layouts (${Math.round((b1.LayoutDuration - b0.LayoutDuration) * 1000)} ms)`);
        };
        await only('');
        for (const name of [...new Set(idle.anims.map((a) => a.split(' ')[1].replace(/:$/, '')))]) await only(name);
        await p.evaluate(() => { (window.__spPaused || []).forEach((a) => a.play()); window.__spPaused = null; });
      }
    } catch (e) {
      console.log(`  ERROR ${x.id}: ${String(e && e.message || e).split('\n')[0]}`);
      try { await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); } catch { /* the page went away */ }
      loaded = null;
    }
  }
  if (p) await p.close();
  await ctx.close();

  /* the table */
  const f = (v, unit = '') => (v == null ? '-' : v === 0 && unit === 'inp' ? '<16' : String(Math.round(v)));
  const rows = [['interaction', 'inp', 'inp max', 'paint', 'long n', 'long ms', 'layouts', 'styles', 'forced', 'forced st', 'layout ms', 'style ms', 'script ms', 'jank/max frame', 'at rest', 'rest st', 'restyled']];
  for (const x of INTERACTIONS) {
    const s = results[cond.id][x.id]; if (!s) continue;
    rows.push([x.id, f(s.inp, 'inp'), f(s.inpMax, 'inp'), f(s.paint), f(s.longN), f(s.longMs), f(s.layouts), f(s.styles), f(s.forced), f(s.forcedStyles), f(s.layoutMs), f(s.styleMs), f(s.scriptMs), s.jank == null ? '-' : `${f(s.jank)}/${f(s.maxFrame)}`, f(s.rest), s.restStyles == null ? '-' : `${f(s.restStyles)}/${f(s.restStyleMs)}ms`, f(s.restyled)]);
  }
  const w = rows[0].map((_, c) => Math.max(...rows.map((r) => r[c].length)));
  for (const [k, r] of rows.entries()) { console.log('  ' + r.map((v, c) => (c ? v.padStart(w[c]) : v.padEnd(w[c]))).join('  ')); if (!k) console.log('  ' + w.map((n) => '-'.repeat(n)).join('  ')); }
}

/* ---------- the scrollbar's cost (decision 0134, GitHub #37) ----------
   Orion's scrollbar is CSS on the native scrollbar (no script scrollbar) and one passive scroll listener (app.js). Measured where
   it shows: Chromium drawing a desktop's classic scrollbars, 1280 wide, 4x slower CPU; the same wheel turns, key presses and a
   pointer sweep across a list, once with Orion's pill and once with data-scrollbar="system" on <html> (the browser's own bar,
   the dial). Held by counts (decision 0144): style recalculations, how many elements the largest restyled, layouts, layouts a
   script forced and calls into script, each at most 1.5 times the system's plus a small floor, and at most 20 more elements in each
   recalculation (the pill fades on what the pointer is in, about 8 boxes deep). It compared milliseconds of style and of long tasks before: two
   timings of a few frames, on a shared machine, for the same work (30.7 against 16.7 ms with 19 recalculations each; and a long
   task counts from 50 ms, so 49 counted as nothing and 51 as 51), and failed twice on commits that touched neither. The times are
   still printed. The known-bad rule at the end restyles what is inside a scroller each time it starts and stops: the counts must fail it. */
const SCROLL_PAIRS = [
  { id: 'showcase: wheel a list', page: 'demo/index.html', kind: 'wheel', setup: (p) => go(p, 'home'), target: (p) => find(p, '#note-list') },
  { id: 'showcase: wheel a virtual table', page: 'demo/index.html', kind: 'wheel', setup: async (p) => { const at = await find(p, '[data-page-open="library"]'); if (at) { await p.mouse.click(at.x, at.y); await sleep(1200); } }, target: (p) => find(p, '.s4-table-wrap[data-virtual]') },
  { id: 'data-table: wheel the table', page: 'templates/data-table.html', kind: 'wheel', target: (p) => find(p, '.s4-view:not([hidden]) .s4-table-wrap') },
  { id: 'list-detail: wheel the list', page: 'templates/list-detail.html', kind: 'wheel', height: 420, target: (p) => find(p, '#rl-list') },
  { id: 'list-detail: pointer across the list', page: 'templates/list-detail.html', kind: 'sweep', target: (p) => find(p, '#rl-list') },
  { id: 'docs: keys down the page', page: 'templates/docs.html', kind: 'keys', target: () => ({ x: 640, y: 400 }) },
  { id: 'known bad: a list restyled by its scrollbar', page: 'templates/list-detail.html', kind: 'wheel', height: 420, bad: true, css: '[data-s4-scrolling] * { outline-offset: 1px; }', target: (p) => find(p, '#rl-list') },
].filter((x) => !ONLY || x.id.includes(ONLY) || x.bad);
const BAR_LIMITS = { styles: ['style recalculations', 6], most: ['elements in one recalculation', 40], layouts: ['layouts', 2], forced: ['layouts forced by a script', 1], calls: ['calls into script', 12] };   /* at most 1.5 times the system's, plus this */
let badBar = null;
const barPairs = {};
if (SCROLL_PAIRS.length && (!args.conditions || CONDITIONS.some((c) => c.id === '1280'))) {
  const bars = await pw.chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
  console.log('\n=== the scrollbar\'s cost: 1280 wide, 4x slower CPU, classic scrollbars; Orion\'s pill against data-scrollbar="system" (3 runs each, medians) ===');
  for (const x of SCROLL_PAIRS) {
    const got = {};
    for (const mode of ['orion', 'system']) {
      const ctx = await bars.newContext({ viewport: { width: 1280, height: x.height || 800 }, deviceScaleFactor: 1, colorScheme: 'light' });
      await ctx.addInitScript(PROBE);
      const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
      try {
        await cdp.send('Performance.enable');
        await p.goto(ORIGIN + '/' + x.page, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await sleep(800);
        if (x.css && mode === 'orion') await p.addStyleTag({ content: x.css });
        if (x.setup) await x.setup(p);
        if (mode === 'system') await p.evaluate(() => document.documentElement.setAttribute('data-scrollbar', 'system'));
        await sleep(300);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        await p.evaluate(() => { window.__moved = 0; addEventListener('scroll', () => { window.__moved++; }, true); });
        const runs = []; let trace = null;
        for (let i = 0; i < 4; i++) {   /* three timed, and one traced: the counts only a trace has */
          const at = await x.target(p); if (!at) break;
          await p.mouse.move(at.x, at.y); await sleep(500);   /* the pill has faded in where the pointer is */
          if (i === 3) await bars.startTracing(p, { categories: TRACE_CATS });
          const m0 = await metrics(cdp), lt0 = await p.evaluate(() => window.__sp.lt.length);
          if (x.kind === 'wheel') { const dir = i % 2 ? -1 : 1; for (let k = 0; k < 8; k++) { await p.mouse.wheel(0, 220 * dir); await sleep(60); } }
          else if (x.kind === 'keys') { for (let k = 0; k < 4; k++) { await p.keyboard.press(i % 2 ? 'PageUp' : 'PageDown'); await sleep(120); } }
          else { const box = await p.evaluate(() => { const r = document.querySelector('#rl-list').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 8, h: Math.min(r.height, innerHeight - r.top) - 16 }; }); for (let k = 0; k <= 20; k++) { await p.mouse.move(box.x, box.y + (box.h * (i % 2 ? 20 - k : k)) / 20); await sleep(50); } }
          await sleep(SETTLE + 700);   /* and the pill has faded out after it (--s4-motion-linger) */
          if (i === 3) { trace = forcedFrom(await bars.stopTracing()); break; }
          const m1 = await metrics(cdp), lt = await p.evaluate((n) => window.__sp.lt.slice(n), lt0);
          runs.push({ styles: m1.RecalcStyleCount - m0.RecalcStyleCount, styleMs: (m1.RecalcStyleDuration - m0.RecalcStyleDuration) * 1000, layouts: m1.LayoutCount - m0.LayoutCount, longN: lt.length, longMs: lt.reduce((a, e) => a + e.d, 0) });
        }
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        if (runs.length && trace) got[mode] = { styles: median(runs.map((r) => r.styles)), styleMs: median(runs.map((r) => r.styleMs)), layouts: median(runs.map((r) => r.layouts)), longN: median(runs.map((r) => r.longN)), longMs: median(runs.map((r) => r.longMs)), restyled: trace.restyled, most: trace.big[0] || 0, per: trace.recalcs ? trace.restyled / trace.recalcs : 0, forced: trace.layouts, calls: trace.calls, moved: await p.evaluate(() => window.__moved) };
      } catch (e) { console.log(`  ERROR ${x.id} (${mode}): ${String(e && e.message || e).split('\n')[0]}`); }
      await ctx.close();
    }
    barPairs[x.id] = got;
    const o = got.orion, sy = got.system;
    if (!o || !sy) { console.log(`  FAIL  ${x.id}: not measured`); problems.push(`the scrollbar's cost, ${x.id}: not measured`); continue; }
    const over = Object.entries(BAR_LIMITS).filter(([k, [, floor]]) => o[k] > sy[k] * 1.5 + floor).map(([k, [name, floor]]) => `${o[k]} ${name} > 1.5 x the system's ${sy[k]} + ${floor}`);
    if (o.per > sy.per + 20) over.push(`${o.per.toFixed(1)} elements in each recalculation > the system's ${sy.per.toFixed(1)} + 20`);
    if (x.kind === 'wheel' && !(o.moved > 0 && sy.moved > 0)) over.push('nothing scrolled, so nothing was measured');
    const line = (m) => `${m.styles} recalcs of ${m.restyled} elements (the largest ${m.most}), ${m.layouts} layouts (${m.forced} forced), ${m.calls} script calls; ${m.styleMs.toFixed(1)} ms style, ${m.longN} long tasks (${Math.round(m.longMs)} ms)`;
    if (x.bad) { badBar = over.length > 0; console.log(`  ${badBar ? 'ok  ' : 'FAIL'}  ${x.id}: ${badBar ? 'caught (' + over.join('; ') + ')' : `not caught: Orion ${line(o)}; system ${line(sy)}`}`); continue; }
    console.log(`  ${over.length ? (REPORT ? 'OVER' : 'FAIL') : 'ok  '}  ${x.id}: Orion ${line(o)}; system ${line(sy)}${over.length ? ' -- ' + over.join('; ') : ''}`);
    if (over.length) problems.push(`the scrollbar's cost, ${x.id}: ${over.join('; ')}`);
  }
  await bars.close();
}

/* ---------- verdicts ---------- */
const Y = yard['390x6'] || 68;
console.log(`\n=== budgets (inp and long: 390x6 medians in yardsticks of ${Math.round(Y)} ms; recalculations, elements restyled, forced layouts: 390x4) ===`);
let badCaught = null;
for (const x of INTERACTIONS) {
  const b = budget(x.id), s6 = results['390x6'] && results['390x6'][x.id], s4 = results['390x4'] && results['390x4'][x.id];
  const over = [], y = (ms) => (ms / Y).toFixed(1);
  if (s6 && s6.inp != null && x.kind !== 'scroll' && s6.inp > b.inp * Y) over.push(`input to next paint ${Math.round(s6.inp)} ms (${y(s6.inp)} yardsticks) > ${b.inp}`);
  if (s6 && s6.longMs > b.long * Y) over.push(`long tasks ${Math.round(s6.longMs)} ms (${y(s6.longMs)} yardsticks) > ${b.long}`);
  if (s4 && s4.forced != null && s4.forced > b.forced) over.push(`forced layouts ${s4.forced} > ${b.forced}`);
  if (s4 && s4.styles != null && s4.styles > b.styles) over.push(`${s4.styles} style recalculations > ${b.styles}`);
  if (s4 && s4.restyled != null && s4.restyled > b.restyled) over.push(`${s4.restyled} elements restyled > ${b.restyled}`);
  if (s4 && s4.rest != null && s4.rest > b.rest) over.push(`${s4.rest} layouts a second at rest > ${b.rest}`);
  if (!s6 && !s4) { console.log(`  -     ${x.id}: not measured under throttle`); continue; }
  if (x.info) { console.log(`  info  ${x.id}: measured, not held to a budget${over.length ? ' (over: ' + over.join('; ') + ')' : ''}`); continue; }
  if (x.bad) { badCaught = over.some((o) => o.startsWith('input to next paint')); console.log(`  ${badCaught ? 'ok  ' : 'FAIL'}  ${x.id}: the guard ${badCaught ? 'catches it (' + over.join('; ') + ')' : 'does not catch it on input to next paint: the budgets are blind to thrash' + (over.length ? ' (' + over.join('; ') + ')' : '')}`); continue; }
  console.log(`  ${over.length ? (REPORT ? 'OVER' : 'FAIL') : 'ok  '}  ${x.id}${over.length ? ': ' + over.join('; ') : ''}`);
  if (over.length) problems.push(`${x.id}: ${over.join('; ')}`);
}
console.log('\nSPEED-JSON ' + JSON.stringify({ yard, results, barPairs }));
await browser.close(); server.close();
if (badCaught === false) { console.log('\nFAIL: the known-bad page passed the budgets'); process.exit(1); }
if (badBar === false) { console.log('\nFAIL: the known-bad scrollbar rule passed the counts'); process.exit(1); }
if (problems.length && !REPORT) { console.log(`\nFAIL: ${problems.length} interaction(s) over budget`); process.exit(1); }
console.log(problems.length ? `\n${problems.length} interaction(s) over budget (report only)` : '\nall interactions within budget');
