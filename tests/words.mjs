#!/usr/bin/env node
/* Words at once (round 149, decision 0145): how long after a tap or a key the new words can be read. Input to next paint (speed.mjs)
   says when something answered; the frame it counts may have no words in it. This one watches the words themselves: every frame after
   the release it reads the text that is arriving (a handful of words from the first to the last in sight), how visible it is (every
   opacity above it multiplied) and how far it is from where it comes to rest. Words can be read once the least visible of them is
   half there and within 8px of its place, and stay so.
     words    release to that frame being drawn (ms), and how many frames it was
     still    release to the last movement (ms)
     inp      input to next paint, as speed.mjs counts it
   Actions: a view, a tab, a page and Back, a menu, a panel, a question, the palette; at 390 wide with a 4x slower CPU, at 1280 at full
   speed and 4x slower, and each again with reduced motion.
   The guard counts frames, never the clock alone: a slow machine draws fewer frames in the same time, so a budget of frames can fail
   only because Orion waited. An action fails when its median is over its frames and over the same time at 60 frames a second. The
   known-bad page (tests/fixtures/bad-late-words.html, the timings before round 149) must fail, or the guard has gone blind.
   Usage: node tests/words.mjs [--report] [--only=text] [--repeats=5] [--conditions=390x4,1280,1280x4] [--motion=full,reduced]
   SPEED_ROOT=<dir> serves another checkout (before and after side by side); --json=<file> writes the numbers. */
import { readFileSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([\w-]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const REPEATS = Math.max(1, +args.repeats || 5), ONLY = typeof args.only === 'string' ? args.only : '';
const list = (v, all) => (typeof v === 'string' ? all.filter((c) => v.split(',').includes(c.id || c)) : all);
const root = resolve(process.env.SPEED_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..'));
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer((req, res) => {
  const file = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const median = (xs) => { const a = xs.filter((x) => x != null).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; };

const CONDITIONS = list(args.conditions, [
  { id: '390x4', label: '390 wide, 4x slower CPU', width: 390, height: 844, cpu: 4, mobile: true },
  { id: '1280', label: '1280 wide, full speed', width: 1280, height: 800, cpu: 1 },
  { id: '1280x4', label: '1280 wide, 4x slower CPU', width: 1280, height: 800, cpu: 4 },
]);
const MOTION = list(args.motion, ['full', 'reduced']);

/* ---------- what is watched in the page ---------- */
const PROBE = () => {
  const W = window.__words = { ev: [] };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) W.ev.push({ t: e.startTime, d: e.duration }); }).observe({ type: 'event', durationThreshold: 16, buffered: true }); } catch (e) { /* no Event Timing */ }
  /* the words in sight inside el: up to eight, from the first to the last */
  const sample = (el) => {
    const out = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), r = document.createRange();
    for (let n = walk.nextNode(), i = 0; n && i < 400; n = walk.nextNode(), i++) {
      if (!n.nodeValue.trim() || !n.parentElement) continue;
      const no = n.parentElement.closest('[aria-hidden="true"], [data-s4-skip], script, style, option'); if (no && el.contains(no)) continue;
      if (!n.parentElement.checkVisibility({ visibilityProperty: true })) continue;
      r.selectNodeContents(n); const b = r.getBoundingClientRect();
      if (b.width < 4 || b.height < 6 || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) continue;
      out.push(n);
    }
    return out.length <= 8 ? out : Array.from({ length: 8 }, (_, i) => out[Math.round(i * (out.length - 1) / 7)]);
  };
  const seen = (n) => { let o = 1; for (let e = n.parentElement; e; e = e.parentElement) { const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden') return 0; o *= +c.opacity; if (e.matches(':popover-open, dialog[open]')) break; } return o; };
  W.watch = (sel, key) => {
    const S = W.now = { up: null, frames: [], words: null }, r = document.createRange();
    const release = (e) => { if (S.up == null && e.isTrusted) S.up = e.timeStamp; };
    for (const t of key ? ['keydown'] : ['pointerup']) addEventListener(t, release, { capture: true, once: true });
    const c = new MessageChannel(), drawn = [];
    c.port1.onmessage = () => { const f = drawn.shift(); f.t = performance.now() - S.up; };
    const frame = () => {
      if (W.now !== S) return;
      requestAnimationFrame(frame);
      if (S.up == null) return;
      const f = { t: null, at: null }; S.frames.push(f); drawn.push(f);
      const el = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length);
      if (el) {
        if (!S.words || !S.words.length || S.words.some((n) => !n.isConnected)) { S.words = sample(el); S.frames.forEach((x) => { x.at = null; }); }
        f.at = S.words.map((n) => { r.selectNodeContents(n); const b = r.getBoundingClientRect(); return [seen(n), b.left, b.top]; });
      }
      c.port2.postMessage(0);
    };
    requestAnimationFrame(frame);
  };
  W.done = (mark) => {
    const S = W.now; W.now = null;
    const F = S.frames.filter((f) => f.t != null), last = F.length && F[F.length - 1].at;
    if (!last || !last.length) return null;
    const near = (f, px, o) => f.at && f.at.length === last.length && f.at.every((w, i) => w[0] >= o && Math.abs(w[1] - last[i][1]) <= px && Math.abs(w[2] - last[i][2]) <= px);
    const from = (px, o) => { let k = F.length; while (k && near(F[k - 1], px, o)) k--; return F[k] && { t: F[k].t, n: k + 1 }; };
    const half = F.find((f) => f.at && f.at.length && f.at.every((w) => w[0] >= .5));
    const ev = W.ev.filter((e) => e.t >= mark - 1);
    return { words: from(8, .5), half: half && half.t, still: from(.5, .98), inp: ev.length ? Math.max(...ev.map((e) => e.d)) : 0, n: last.length };
  };
};

/* the n-th visible element matching sel, scrolled into view: its centre, and what its attributes name */
const find = (p, sel, n = 0) => p.evaluate(([sel, n]) => {
  const vis = [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length && !e.closest('[hidden], [inert]') && getComputedStyle(e).visibility !== 'hidden'), el = vis[n % vis.length];
  if (!el) return null;
  const s = el.getBoundingClientRect(); if (s.top < 60 || s.bottom > innerHeight - 90) el.scrollIntoView({ block: 'center', behavior: 'instant' });
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, view: el.dataset.view, panel: el.getAttribute('aria-controls') };
}, [sel, n]);
const NAV = '.s4-nav-bar .s4-nav-item[data-view], .s4-nav-rail .s4-nav-item[data-view]', HERE = '.s4-view:not([hidden]) ';
const go = (view) => (p) => p.evaluate((v) => { S4.app.go(document.querySelector('.s4-app'), v); }, view).then(() => sleep(800));
const esc = (p) => p.keyboard.press('Escape').then(() => sleep(700));
const DEMO = 'demo/index.html', DESK = 'templates/desktop-app.html', DASH = 'templates/dashboard.html', ROOM = 'templates/workspace.html';
/* in the page: a table too narrow for its columns (under 600 it is cards, with none hidden); the table makes the button that says how many are hidden, and its menu (decision 0146) */
const narrow = () => {
  const box = document.createElement('div'), names = { name: 'Name', place: 'Place', packed: 'Packed On', state: 'State', grams: 'Grams', price: 'Price' };
  box.id = 'words-fit-box'; box.style.inlineSize = '610px';
  box.innerHTML = '<div class="s4-table-wrap" data-sticky><table class="s4-table" id="words-fit" data-fit-columns aria-label="Stock"><thead><tr>' +
    Object.keys(names).map((x, i) => `<th scope="col" data-field="${x}"${i ? ` data-priority="${i}"` : ' data-primary'}>${names[x]}</th>`).join('') + '</tr></thead></table></div>';
  document.querySelector('main').prepend(box); S4.init(box);
  S4.table(document.getElementById('words-fit'), {}).setRows([1, 2, 3].map((i) => ({ id: i, name: 'Borage ' + i, place: 'Northernmost-shed-shelf-' + i, packed: '2025-03-04-morning-' + i, state: 'Awaiting-inspection', grams: i * 40, price: '$' + i + '.31' })));
};
const ACTIONS = [
  { id: 'view, Showcase', page: DEMO, target: (p, i) => find(p, NAV, [1, 2, 3, 4, 0][i % 5]), words: (a) => `.s4-view[data-view="${a.view}"]` },
  { id: 'view, dashboard', page: DASH, target: (p, i) => find(p, NAV, [1, 2, 0][i % 3]), words: (a) => `.s4-view[data-view="${a.view}"]` },
  { id: 'view, desktop app', page: DESK, target: (p, i) => find(p, NAV, [1, 2, 3, 0][i % 4]), words: (a) => `.s4-view[data-view="${a.view}"]` },
  { id: 'tab', page: DEMO, setup: go('controls'), target: (p) => find(p, HERE + '.s4-tabs[aria-label="Sections"] .s4-tab[aria-selected="false"]'), words: (a) => '#' + a.panel },
  { id: 'page', page: DEMO, setup: go('home'), target: (p) => find(p, HERE + '[data-page-open="library"]'), words: () => '.s4-subpage[data-page="library"]', after: (p) => p.evaluate(() => history.back()).then(() => sleep(800)) },
  { id: 'Back', page: DEMO, setup: go('home'), before: async (p, tap) => { await tap(await find(p, HERE + '[data-page-open="library"]')); await sleep(900); }, target: (p) => find(p, '.s4-app-bar-back'), words: () => '.s4-view[data-view="home"]' },
  { id: 'menu', page: DEMO, setup: go('forms'), target: (p) => find(p, HERE + 'button.s4-button[data-menu="more-menu"]'), words: () => '#more-menu', after: esc },
  { id: 'panel', page: DEMO, setup: go('forms'), target: (p) => find(p, HERE + 'button[data-sheet="share-note"]'), words: () => '#share-note', after: esc },
  { id: 'question', page: DEMO, setup: go('forms'), target: (p) => find(p, HERE + 'button[data-dialog="confirm-delete"]'), words: () => '#confirm-delete', after: esc },
  { id: 'snackbar', page: DEMO, setup: go('forms'), target: (p) => find(p, '#snack-btn'), words: () => '.s4-snackbar', after: (p) => p.evaluate(() => { S4.snackbar({ text: 'Gone', duration: 1 }); }).then(() => sleep(900)) },
  { id: 'question, a paste', page: 'components/cells/cells.html', target: (p) => find(p, '#paste'), words: () => 'dialog.s4-cell-paste[open]', after: esc },
  { id: 'menu, hidden columns', page: 'components/table/table.html', setup: (p) => p.evaluate(narrow).then(() => sleep(600)), target: (p) => find(p, '#words-fit-box .s4-table-more'), words: () => '.s4-menu[data-table-columns="#words-fit"]', after: esc },
  { id: 'palette', page: DESK, key: 'ControlOrMeta+k', words: () => 'dialog.s4-palette[open]', after: esc },
  { id: 'pane, its tab', page: ROOM, setup: (p) => p.evaluate(() => { const w = S4.workspace(document.querySelector('.s4-workspace')); if (w.at('sky').n !== w.at('frame').n) w.move('sky', 'in', 'frame'); }).then(() => sleep(600)), target: (p) => find(p, '.s4-workspace > .s4-doc-tabs [aria-controls][aria-selected="false"]'), words: (a) => '#' + a.panel },
  { id: 'pane, by its key', page: ROOM, before: (p) => p.evaluate(() => { const w = S4.workspace(document.querySelector('.s4-workspace')); if (w.phone) w.show('plan'); else w.bottom(false); }).then(() => sleep(600)), key: 'ControlOrMeta+j', words: () => '[data-pane="console"]' },
  { id: 'known bad: words that wait', page: 'tests/fixtures/bad-late-words.html', bad: true, target: (p) => find(p, NAV, 1), words: (a) => `.s4-view[data-view="${a.view}"]`, after: go('home') },
].filter((x) => !ONLY || x.bad || ONLY.split(',').some((o) => x.id.includes(o)));

/* frames from the release to words that can be read, by condition (decision 0145): 6 frames are 100 ms */
const FRAMES = { '390x4': 9, 1280: 6, '1280x4': 9 }, MS = 1000 / 60;
const over = (c, r) => r.n > FRAMES[c.id] && r.words > FRAMES[c.id] * MS;

const browser = await pw.chromium.launch(), problems = [], all = {};
for (const motion of MOTION) for (const c of CONDITIONS) {
  console.log(`\n=== ${c.label}${motion === 'reduced' ? ', reduced motion' : ''} (medians of ${REPEATS}) ===\n${'action'.padEnd(28)}${'words'.padStart(8)}${'frames'.padStart(8)}${'(min to max)'.padStart(14)}${'half'.padStart(7)}${'still'.padStart(7)}${'inp'.padStart(6)}`);
  const ctx = await browser.newContext({ viewport: { width: c.width, height: c.height }, deviceScaleFactor: c.mobile ? 3 : 1, isMobile: !!c.mobile, hasTouch: !!c.mobile, reducedMotion: motion === 'reduced' ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(PROBE);
  let p, cdp, page;
  for (const x of ACTIONS) {
    if ((x.bad && motion === 'reduced') || !existsSync(join(root, x.page))) continue;   /* an older checkout has fewer pages */
    const runs = [];
    if (page !== x.page) { if (p) await p.close(); p = await ctx.newPage(); p.on('pageerror', (e) => problems.push(`${x.id}: ${e.message}`)); cdp = await ctx.newCDPSession(p); await p.goto(ORIGIN + '/' + x.page); await sleep(1200); page = x.page; }
    if (x.setup) await x.setup(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.cpu });
    const tap = (at) => (c.mobile ? p.touchscreen.tap(at.x, at.y) : p.mouse.click(at.x, at.y));
    for (let i = 0; i < REPEATS + 1; i++) {   /* the first is a warm-up */
      if (x.before) await x.before(p, tap);
      const at = x.key ? {} : await x.target(p, i);
      if (!at) break;
      if (!c.mobile && !x.key) await p.mouse.move(at.x, at.y);
      await sleep(250);
      const mark = await p.evaluate(([s, k]) => { __words.watch(s, k); return performance.now(); }, [x.words(at), !!x.key]);
      if (x.key) await p.keyboard.press(x.key); else await tap(at);
      await sleep(c.cpu > 1 ? 1300 : 900);
      const r = await p.evaluate((m) => __words.done(m), mark);
      if (r && r.words && i) runs.push(r);
      if (x.after) await x.after(p);
    }
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    if (!runs.length) { console.log(`${x.id.padEnd(28)}  not here`); if (c.id === '1280' && !x.bad) problems.push(`${x.id}: no words seen at 1280`); continue; }
    const m = { words: median(runs.map((r) => r.words.t)), n: median(runs.map((r) => r.words.n)), half: median(runs.map((r) => r.half)), still: median(runs.map((r) => r.still && r.still.t)), inp: median(runs.map((r) => r.inp)) };
    const w = runs.map((r) => Math.round(r.words.t));
    all[`${c.id} ${motion} ${x.id}`] = m;
    const bad = over(c, m);
    console.log(`${x.id.padEnd(28)}${Math.round(m.words).toString().padStart(8)}${String(m.n).padStart(8)}${`${Math.min(...w)} to ${Math.max(...w)}`.padStart(14)}${Math.round(m.half).toString().padStart(7)}${Math.round(m.still || 0).toString().padStart(7)}${Math.round(m.inp).toString().padStart(6)}${bad ? (x.bad ? '   caught' : '   LATE') : ''}`);
    if (x.bad && !bad) problems.push(`${c.id}: the known-bad page passed (${Math.round(m.words)} ms, ${m.n} frames); the guard has gone blind`);
    if (!x.bad && bad) problems.push(`${x.id} at ${c.label}${motion === 'reduced' ? ' with reduced motion' : ''}: words after ${Math.round(m.words)} ms, ${m.n} frames (at most ${FRAMES[c.id]} frames, ${Math.round(FRAMES[c.id] * MS)} ms)`);
  }
  await ctx.close();
}
await browser.close(); server.close();
if (args.json) writeFileSync(args.json, JSON.stringify(all, null, 1));
if (problems.length) { console.log('\n' + problems.map((x) => '- ' + x).join('\n')); process.exit(args.report ? 0 : 1); }
console.log('\nWords are there at once: every action within its frames.');
