#!/usr/bin/env node
/* A grown desktop app stays quick (round 148, decision 0138). tests/speed.mjs measures the light templates; this one uses
   tests/fixtures/bench-desktop.html, a made-up app of about 9,000 elements at 1440 by 900, the way a person does: opens a row,
   goes to another screen, opens the palette, types in it, filters a list, arrows through a table, ticks a row.
   For each it counts what the browser did in the second after the input:
     restyled   elements whose style was worked out again, all passes added up
     passes     how many times it did so (passes that touched nothing are left out)
   from a trace, at full speed, so the numbers are the page's own and nearly the same on any machine: these are the budgets.
   With --time it also reports, with the processor slowed four times, the time from the input to the next paint, the style
   work and all the work that followed (medians and the lowest and highest run). Times are never held to a budget here.
   The page with ?bad (rules that look inside the shell and table rows with :has()) must go over, or the guard is blind.
   Usage: node tests/desktop-speed.mjs [--time] [--report] [--repeats=5] [--only=text] [--why=text]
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
].filter((a) => a.id.includes(ONLY));

/* ---------- budgets ---------- [elements restyled, passes]: 1.5 times what round 148 measured (its numbers are beside each) */
const BUDGET = {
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
const CATS = ['devtools.timeline', 'disabled-by-default-devtools.timeline', ...(WHY != null ? ['disabled-by-default-blink.debug', 'disabled-by-default-devtools.timeline.invalidationTracking'] : [])];
async function traced(p, cdp, act) {
  const ev = [], on = (d) => ev.push(...d.value); cdp.on('Tracing.dataCollected', on);
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: CATS } });
  await act(); await sleep(1000);
  await new Promise((r) => { cdp.once('Tracing.tracingComplete', r); cdp.send('Tracing.end'); });
  cdp.off('Tracing.dataCollected', on);
  return ev;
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
    const R = [], P = [];
    for (let i = 0; i < REPEATS + 1; i++) {
      await a.ready(p, i); await sleep(900);
      const ev = await traced(p, cdp, () => a.act(p, i)), each = ev.filter((e) => e.name === 'UpdateLayoutTree').map((e) => e.args.elementCount ?? 0).filter(Boolean);
      if (a.after) { await a.after(p); await sleep(500); }
      if (!i) continue;   /* the first run warms up */
      R.push(each.reduce((x, y) => x + y, 0)); P.push(each.length);
      if (WHY != null && a.id.includes(WHY) && i === REPEATS) { console.log('    passes: ' + each.join(' ')); why(ev); }
    }
    out[a.id] = [med(R), med(P)];
    console.log(`  ${a.id.padEnd(24)} restyled ${span(R).padEnd(22)} passes ${span(P)}`);
  }
  await c.close();
  return out;
}
async function time() {
  const { c, p, cdp } = await open(''); await cdp.send('Performance.enable');
  const M = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value * 1000]));
  console.log('\nprocessor slowed four times, ms: median (lowest to highest)');
  for (const a of ACTIONS) {
    const rows = [];
    for (let i = 0; i < REPEATS + 1; i++) {
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await a.ready(p, i); await sleep(900);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await sleep(100);
      await p.evaluate(() => { window.__ev.length = 0; }); const m0 = await M(); await a.act(p, i); await sleep(1400); const m1 = await M();
      const e = await p.evaluate(() => Math.max(0, ...window.__ev.filter((e) => /click|pointerup|keydown/.test(e[0])).map((e) => e[1])));
      if (a.after) { await a.after(p); await sleep(500); }
      if (i) rows.push([e, m1.TaskDuration - m0.TaskDuration, m1.RecalcStyleDuration - m0.RecalcStyleDuration, m1.LayoutDuration - m0.LayoutDuration, m1.ScriptDuration - m0.ScriptDuration]);
    }
    const col = (n) => span(rows.map((r) => r[n]));
    console.log(`  ${a.id.padEnd(24)} to paint ${col(0).padEnd(18)} all work ${col(1).padEnd(20)} style ${col(2).padEnd(18)} layout ${col(3).padEnd(16)} script ${col(4)}`);
  }
  await c.close();
}
const over = (got) => Object.entries(got).flatMap(([id, [r, n]]) => { const b = BUDGET[id]; return !b ? [] : [...(r > b[0] ? [`${id}: ${r} elements restyled, at most ${b[0]}`] : []), ...(n > b[1] ? [`${id}: ${n} style passes, at most ${b[1]}`] : [])]; });

let fail = 0;
const good = over(await count(''));
for (const m of good) { fail = 1; console.log('FAIL ' + m); }
if (args.time) await time();
if (!ONLY && WHY == null && !args.report) {
  const bad = over(await count('?bad'));
  if (bad.length) console.log(`ok   the known-bad page goes over (${bad.length} times)`); else { fail = 1; console.log('FAIL the known-bad page passed: the budgets no longer catch :has() on a large container'); }
}
await browser.close(); server.close();
if (!fail) console.log('ok   desktop speed');
process.exit(fail && !args.report ? 1 : 0);
