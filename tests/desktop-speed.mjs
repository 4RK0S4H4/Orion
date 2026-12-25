#!/usr/bin/env node
/* A grown desktop app stays quick (round 148, decision 0138). tests/speed.mjs measures the light templates; this one uses
   tests/fixtures/bench-desktop.html, a made-up app of about 8,300 elements at 1440 by 900, the way a person does: opens a row,
   goes to another screen, opens the palette, types in it, filters a list, arrows through a table, ticks a row, and in a table
   drawn from data scrolls, groups, finds and refreshes; resizes the window, folds the sidebar, turns the dark theme on.
   For each it counts what the browser did in the second after the input:
     restyled   elements whose style was worked out again, all passes added up
     passes     how many times it did so (passes that touched nothing are left out)
     forced     how many times a script made it lay the page out in the middle of its work, by reading a size after a write
   from a trace, at full speed, so the numbers are the page's own and nearly the same on any machine: these are the budgets.
   With --time it also reports, at full speed and with the processor slowed four times, the time from the input to the next
   paint, the longest frame, the style work and all the work that followed (medians and the lowest and highest run). Times
   are never held to a budget here.
   The page with ?bad (rules that look inside the shell and table rows with :has()) must go over, or the guard is blind.
   Usage: node tests/desktop-speed.mjs [--time | --timeonly] [--rate=4] [--report] [--repeats=5] [--only=text] [--why=text]
     --why=text   print which elements were restyled, and for what, in the actions whose name has text
   SPEED_ROOT=<dir> measures another checkout's components with this page. Chromium only (DevTools protocol). */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([\w-]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const REPEATS = Math.max(1, +args.repeats || 5), ONLY = typeof args.only === 'string' ? args.only : '', WHY = typeof args.why === 'string' ? args.why : null;
const here = join(dirname(fileURLToPath(import.meta.url)), '..'), root = resolve(process.env.SPEED_ROOT || here);
const PAGE = 'tests/fixtures/bench-desktop.html';
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname).slice(1), base = path.startsWith('tests/') ? here : root, file = join(base, path);
  if (!file.startsWith(base) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port + '/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- the actions ---------- name; ready(p, i) once before each run, not measured; act(p, i); after(p) */
const nav = (p, v) => p.locator(`.s4-nav-rail [data-view="${v}"]`).click();
const ACTIONS = [
  { id: 'open a row', ready: (p) => nav(p, 'jobs'), act: (p, i) => p.locator('#jobs .s4-list-item').nth(1 + i % 6).click() },
  { id: 'go to another screen', ready: (p, i) => nav(p, i % 2 ? 'jobs' : 'orders'), act: (p, i) => nav(p, i % 2 ? 'orders' : 'jobs') },
  { id: 'open the palette', ready: (p) => nav(p, 'jobs'), act: (p) => p.keyboard.press('Control+k'), after: (p) => p.keyboard.press('Escape') },
  { id: 'type in the palette', ready: async (p) => { await nav(p, 'jobs'); await p.keyboard.press('Control+k'); }, act: (p, i) => p.keyboard.press('grsw'[i % 4]), after: async (p) => { await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); } },
  { id: 'filter a list', ready: async (p) => { await nav(p, 'jobs'); await p.locator('#find').click(); }, act: (p, i) => p.keyboard.press('erts'[i % 4]), after: (p) => p.locator('#find').fill('') },
  { id: 'arrow through a table', ready: async (p) => { await nav(p, 'orders'); await p.locator('#orders tbody tr').nth(2).focus(); }, act: (p) => p.keyboard.press('ArrowDown') },
  { id: 'tick a table row', ready: (p) => nav(p, 'hours'), act: (p, i) => p.locator('#hours tbody .s4-checkbox').nth(i % 5).click() },
  { id: 'scroll a data table', ready: async (p) => { await nav(p, 'stock'); await p.locator('#stock').hover(); }, act: async (p, i) => { for (let k = 0; k < 6; k++) { await p.mouse.wheel(0, i % 2 ? -260 : 260); await sleep(60); } } },
  { id: 'group a data table', ready: (p) => nav(p, 'stock'), act: (p, i) => p.evaluate((g) => { window.stock.group(g); }, i % 2 ? null : 'bay'), after: (p) => p.evaluate(() => { window.stock.sort('id', 'ascending'); }) },
  { id: 'find in a data table', ready: async (p) => { await nav(p, 'stock'); await p.locator('#stock-find').click(); }, act: (p, i) => p.keyboard.press('erts'[i % 4]), after: (p) => p.locator('#stock-find').fill('') },
  { id: 'refresh a data table', ready: (p) => nav(p, 'stock'), act: (p) => p.evaluate(() => { window.refresh(); }) },
  /* from a width where the table fills the window: above it the content has its full measure and nothing in the page changes */
  { id: 'resize the window', ready: async (p) => { await nav(p, 'stock'); await p.setViewportSize({ width: 1240, height: 900 }); }, act: async (p) => { for (let k = 1; k < 6; k++) { await p.setViewportSize({ width: 1240 - k * 24, height: 900 }); await sleep(60); } }, after: (p) => p.setViewportSize({ width: 1440, height: 900 }) },
  { id: 'fold the sidebar', ready: (p) => nav(p, 'jobs'), act: (p) => p.locator('[data-rail-toggle]').click(), after: (p) => p.locator('[data-rail-toggle]').click() },
  { id: 'turn dark on', ready: (p) => nav(p, 'jobs'), act: (p) => p.evaluate(() => { S4.theme({ mode: 'dark' }); }), after: (p) => p.evaluate(() => { S4.theme({ mode: 'light' }); }) },
].filter((a) => a.id.includes(ONLY)), FIRST = 'open the palette first';

/* ---------- budgets ---------- [elements restyled, passes, forced layouts], about 1.5 times what round 148 measured. Beside each:
   measured now; the round's first build, which fixed Orion's own large containers only, so the app's three :has() rules on its shell
   still woke the rest (that build was no faster in a real app, and this page shows why); before the round. A pass is a frame, so a
   busy machine drops some: what changes on every frame (the sidebar, the dark theme) counts highest on a free one, and its budget
   comes from there. The rest hardly moves */
const BUDGET = {
  'open a row':             [680, 32, 4],        /* 441 20 3 (585 while everything faded the scrollbar's paint); 2413 20 3; 2069 19 3 */
  'go to another screen':   [1050, 60, 6],       /* 704 39 5; 2161 38 5; 1070 42 7 */
  'open the palette':       [3200, 38, 4],       /* 2095 23 2; 2158 30 3; 3830 31 2 */
  'type in the palette':    [200, 6, 0],         /* 133 3 0; 134 3 0; 134 3 0 */
  'filter a list':          [420, 6, 0],         /* 69 3 0; 1000 3 0; 1155 3 0 */
  'arrow through a table':  [270, 30, 2],        /* 166 18 1; 424 18 1; 2528 19 1 */
  'tick a table row':       [600, 30, 0],        /* 344 17 0 (1207, as above); 5168 19 0; 6900 18 0 */
  'scroll a data table':    [1500, 90, 0],       /* 846 56 0; 830 56 0; 762 49 6 */
  'group a data table':     [20, 3, 0],          /* 6 1 0; 6 1 0; 321 2 1 */
  'find in a data table':   [40, 6, 0],          /* 21 3 0; 107 3 0; 615 4 1 */
  'refresh a data table':   [20, 3, 0],          /* 6 1 0; 6 1 0; 963 6 5 */
  'resize the window':      [440, 32, 0],        /* 257 19 0; 276 20 0; 783 21 5 */
  'fold the sidebar':       [4500, 57, 7],       /* 2987 38 4 (CI: 3004 38 4); 3851 39 4; 3357 36 2 */
  'turn dark on':           [14000, 20, 0],      /* 7092 7 0 (CI, where every frame of the change is drawn: 9379 13 0); 7090 7 0; 7090 7 0 */
  'open the palette first': [3700, 45, 5],       /* 2440 26 3; 2526 35 4; 14198 30 3 */
};

const med = (a) => { a = a.slice().sort((x, y) => x - y); return a[a.length >> 1]; }, span = (a) => `${Math.round(med(a))} (${Math.round(Math.min(...a))} to ${Math.round(Math.max(...a))})`;
const browser = await pw.chromium.launch();
async function open(query) {
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await c.newPage();
  p.on('pageerror', (e) => console.log('  page error: ' + e.message));
  await p.addInitScript(() => { window.__still = 1; window.__ev = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__ev.push([e.name, e.duration]))).observe({ type: 'event', durationThreshold: 16 }); });
  await p.goto(ORIGIN + PAGE + query); await p.evaluate(() => document.fonts.ready); await sleep(1200);
  return { c, p, cdp: await c.newCDPSession(p) };
}
const CATS = ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.stack', ...(WHY != null ? ['disabled-by-default-blink.debug', 'disabled-by-default-devtools.timeline.invalidationTracking'] : [])];
async function traced(p, cdp, act) {
  const ev = [], on = (d) => ev.push(...d.value); cdp.on('Tracing.dataCollected', on);
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: CATS } });
  await act(); await sleep(1000);
  await new Promise((r) => { cdp.once('Tracing.tracingComplete', r); cdp.send('Tracing.end'); });
  cdp.off('Tracing.dataCollected', on);
  return ev;
}
/* how many elements each style pass touched; the layouts a script forced go to `forced` */
function passes(ev, forced) {
  forced.push(ev.filter((e) => e.name === 'Layout' && (e.args.beginData?.stackTrace || []).some((f) => /orion|bench/.test(f.url))).length);
  return ev.filter((e) => e.name === 'UpdateLayoutTree').map((e) => e.args.elementCount ?? 0).filter(Boolean);
}
function why(ev) {
  const inv = {}, sel = {};
  for (const e of ev) {
    if (/InvalidationTracking/.test(e.name)) { const d = e.args.data || {}, k = [e.name.replace('InvalidationTracking', ''), d.reason || '', d.extraData || d.changedAttribute || d.changedClass || d.changedPseudo || '', (d.nodeName || '').slice(0, 70)].join(' | '); inv[k] = (inv[k] || 0) + 1; }
    if (e.name === 'SelectorStats') for (const t of e.args.selector_stats?.selector_timings || []) { const o = sel[t.selector] || (sel[t.selector] = [0, 0, 0]); o[0] += t['elapsed (us)'] || 0; o[1] += t.match_attempts || 0; o[2] += t.match_count || 0; }
  }
  const top = (o, f) => Object.entries(o).sort((a, b) => f(b[1]) - f(a[1])).slice(0, 26);
  console.log(top(inv, (x) => x).map(([k, v]) => `      ${v}x ${k}`).join('\n'));
  console.log(top(sel, (x) => x[0]).map(([k, v]) => `      ${(v[0] / 1000).toFixed(1)}ms tries ${v[1]} hits ${v[2]}  ${k.slice(0, 200)}`).join('\n'));
}
async function count(query) {
  const { c, p, cdp } = await open(query), out = {};
  console.log(`\n${PAGE}${query}: ${await p.evaluate(() => document.querySelectorAll('*').length)} elements`);
  for (const a of ACTIONS) {
    const R = [], P = [], L = [];
    for (let i = 0; i < REPEATS + 1; i++) {
      await a.ready(p, i); await sleep(900);
      const ev = await traced(p, cdp, () => a.act(p, i)), forced = [], each = passes(ev, forced);
      if (a.after) { await a.after(p); await sleep(500); }
      if (!i) continue;   /* the first run warms up */
      R.push(each.reduce((x, y) => x + y, 0)); P.push(each.length); L.push(forced[0]);
      if (WHY != null && a.id.includes(WHY) && i === REPEATS) { console.log('    passes: ' + each.join(' ')); why(ev); }
    }
    out[a.id] = [med(R), med(P), med(L)];
    console.log(`  ${a.id.padEnd(24)} restyled ${span(R).padEnd(22)} passes ${span(P).padEnd(14)} forced ${span(L)}`);
  }
  await c.close();
  /* the first opening after the page loads, with the pointer over the page: the scrollbar's fade used to style the whole page on
     every frame of it (GitHub #54) */
  const first = FIRST;
  if (first.includes(ONLY)) {
    const R = [], P = [], L = [];
    for (let i = 0; i < Math.min(REPEATS, 3); i++) {
      const { c, p, cdp } = await open(query); await p.mouse.move(700, 450); await sleep(500);
      const each = passes(await traced(p, cdp, () => p.keyboard.press('Control+k')), L);
      R.push(each.reduce((x, y) => x + y, 0)); P.push(each.length); await c.close();
    }
    out[first] = [med(R), med(P), med(L)];
    console.log(`  ${first.padEnd(24)} restyled ${span(R).padEnd(22)} passes ${span(P).padEnd(14)} forced ${span(L)}`);
  }
  return out;
}
async function time(rate) {
  const { c, p, cdp } = await open(''); await cdp.send('Performance.enable');
  const M = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value * 1000]));
  console.log(`\nprocessor ${rate === 1 ? 'at full speed' : `slowed ${rate} times`}, ms: median (lowest to highest)`);
  /* to paint: from the input to the next picture; what no input starts (a call, a wheel, a resize) is timed from its first
     frame to the picture after it. Longest frame: the longest time between two pictures while it ran */
  const measure = async (a, i) => {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await a.ready(p, i); await sleep(900);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate }); await sleep(100);
    await p.evaluate(() => { window.__ev.length = 0; window.__gaps = []; let last = performance.now(); window.__on = true; (function f() { const n = performance.now(); window.__gaps.push(n - last); last = n; if (window.__on) requestAnimationFrame(f); })(); });
    const m0 = await M(); await a.act(p, i); await sleep(1400); const m1 = await M();
    const [e, g] = await p.evaluate(() => { window.__on = false; return [Math.max(0, ...window.__ev.filter((e) => /click|pointerup|keydown/.test(e[0])).map((e) => e[1])), Math.max(...window.__gaps)]; });
    if (a.after) { await a.after(p); await sleep(500); }
    return [e, g, m1.TaskDuration - m0.TaskDuration, m1.RecalcStyleDuration - m0.RecalcStyleDuration, m1.LayoutDuration - m0.LayoutDuration, m1.ScriptDuration - m0.ScriptDuration];
  };
  for (const a of ACTIONS) {
    const rows = [];
    for (let i = 0; i < REPEATS + 1; i++) { const r = await measure(a, i); if (i) rows.push(r); }
    const col = (n) => span(rows.map((r) => r[n]));
    console.log(`  ${a.id.padEnd(24)} to paint ${(rows.some((r) => r[0]) ? col(0) : 'no input').padEnd(18)} longest frame ${col(1).padEnd(18)} all work ${col(2).padEnd(20)} style ${col(3).padEnd(18)} layout ${col(4).padEnd(16)} script ${col(5)}`);
  }
  await c.close();
  if (FIRST.includes(ONLY)) {
    const rows = [];
    for (let i = 0; i < REPEATS; i++) {
      const { c, p, cdp } = await open(''); await p.mouse.move(700, 450); await cdp.send('Performance.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate }); await sleep(500);
      const M = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value * 1000]));
      await p.evaluate(() => { window.__ev.length = 0; }); const m0 = await M(); await p.keyboard.press('Control+k'); await sleep(1400); const m1 = await M();
      rows.push([await p.evaluate(() => Math.max(0, ...window.__ev.filter((e) => /keydown/.test(e[0])).map((e) => e[1]))), m1.TaskDuration - m0.TaskDuration, m1.RecalcStyleDuration - m0.RecalcStyleDuration]); await c.close();
    }
    const col = (n) => span(rows.map((r) => r[n]));
    console.log(`  ${FIRST.padEnd(24)} to paint ${col(0).padEnd(18)} all work ${col(1).padEnd(20)} style ${col(2)}`);
  }
}
const over = (got) => Object.entries(got).flatMap(([id, [r, n, l]]) => { const b = BUDGET[id]; return !b ? [] : [...(r > b[0] ? [`${id}: ${r} elements restyled, at most ${b[0]}`] : []), ...(n > b[1] ? [`${id}: ${n} style passes, at most ${b[1]}`] : []), ...(l > b[2] ? [`${id}: ${l} forced layouts, at most ${b[2]}`] : [])]; });

let fail = 0;
const good = args.timeonly ? [] : over(await count(''));
for (const m of good) { fail = 1; console.log('FAIL ' + m); }
if (args.time || args.timeonly) for (const rate of args.rate ? [+args.rate] : [1, 4]) await time(rate);
if (!ONLY && WHY == null && !args.report) {
  const bad = over(await count('?bad'));
  if (bad.length) console.log(`ok   the known-bad page goes over (${bad.length} times)`); else { fail = 1; console.log('FAIL the known-bad page passed: the budgets no longer catch :has() on a large container'); }
}
await browser.close(); server.close();
if (!fail) console.log('ok   desktop speed');
process.exit(fail && !args.report ? 1 : 0);
