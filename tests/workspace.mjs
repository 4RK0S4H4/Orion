#!/usr/bin/env node
/* The workspace (decision 0147): several panes in one window. On templates/workspace.html and small pages of its own:
   1. the fault it answers: splits inside splits leave a pane of 0 px at 1280; the workspace with the same four never goes under a pane's smallest;
   2. folding: at every width from 1800 to 320 (and short windows) each pane shown is as large as it asks, the least important is a tab first, and with the room back everything stands where it was;
   3. commands: every move, from the palette's list and the menu bar's; where the focus is after each, never on the body;
   4. a pane keeps its scroll, its selection and half-typed text through a move, a fold and back, a close and back;
   5. a drag: a tab onto an edge, a middle, the tabs, the whole edge, Escape; a finger that holds first;
   6. dividers: keys, drag, double-click, and by a count (Chromium): one that moves lays out the two panes beside it and no other;
   7. the bottom pane;
   8. arrangements: plain data and back, by name, kept in the browser, and safe with names that are gone, twice, unknown or no data at all;
   9. F6 and the pane with the keyboard; the frame's and the sheets' tones are a desktop window's, light, dark and with a tinted seed;
  10. a phone: one pane and its tabs, the Panes commands still there;
  11. right-to-left, forced colors, reduced motion and not, 200% and 400% zoom, print;
  12. panes that come and go from the app, S4.destroy and S4.init, two workspaces, no leaks;
  13. what does not ask is as it was: a split and document tabs without a workspace.
   --browser=firefox|webkit runs what needs no DevTools protocol or touch: --only=1,2,3,4,7,8,9,12 (CI does).
   Usage: node tests/workspace.mjs [--only=<numbers>] [--shots=dir] */
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import * as Q from '../skill/orion/scripts/quiet.mjs';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([\w-]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const only = typeof args.only === 'string' ? new Set(args.only.split(',')) : null, want = (n) => !only || only.has(String(n));
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const shell = (main, o = {}) => `<!doctype html><html lang="en" ${o.html || ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>t</title><link rel="stylesheet" href="/components/orion.min.css">${o.head || ''}</head><body>${o.before || ''}<div class="s4-app" data-window>
<header class="s4-titlebar"><div class="s4-menubar" aria-label="Application" data-menus="app"></div><span class="s4-titlebar-title">Trace</span></header>${o.rail || ''}<div class="s4-app-body"><main class="s4-content" data-width="full">${main}</main></div>${o.after || ''}</div>
<script src="/components/assets/icons.js"></script><script src="/components/orion.min.js"></script><script>S4.commands.menu('app', [{ label: 'Panes', items: S4.workspace.menu }]);${o.js || ''}</script></body></html>`;
const pane = (id, more = '', body = '') => `<section class="s4-workspace-pane" data-pane="${id}" aria-label="${id[0].toUpperCase() + id.slice(1)}" ${more}>${body || `<p>${id}</p>`}</section>`;
const long = '<ul style="margin:0">' + Array.from({ length: 80 }, (_, i) => `<li>Line ${i + 1}</li>`).join('') + '</ul>';
const four = `<div class="s4-workspace" id="w" data-arrange='{ "column": [{ "row": ["runs", { "column": ["left", "right"] }, "facts"] }, "log"] }'>${pane('runs', 'data-priority="3" data-min="240 160" data-size="280"', long)}${pane('left', 'data-priority="1" data-min="360 200"', '<label>Draft <textarea id="ta" rows="4"></textarea></label><input id="in" aria-label="Name">' + long)}${pane('right', 'data-priority="2" data-min="320 160"')}${pane('facts', 'data-priority="4" data-min="220 160" data-size="260"', '<button id="b" type="button">Do</button>')}${pane('log', 'data-priority="5" data-min="240 96" data-place="bottom" data-size="160"', long)}</div>`;
let made = '';
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/made') { res.writeHead(200, { 'content-type': MIME['.html'] }); return res.end(made); }
  const file = join(root, path);
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port, REF = ORIGIN + '/templates/workspace.html';
let fails = 0;
const expect = (ok, what, got) => { console.log(`  ${ok ? 'ok' : 'FAIL'}  ${what}${ok ? '' : '  got: ' + String(JSON.stringify(got)).slice(0, 500)}`); if (!ok) fails++; };
const same = (a, b, what) => expect(JSON.stringify(a) === JSON.stringify(b), what, { got: a, not: b });

const engine = typeof args.browser === 'string' ? args.browser : 'chromium', browser = await pw[engine].launch(), cdp = engine === 'chromium';
const errs = [];
async function open(o = {}) {
  const ctx = o.of || await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce', ...o.ctx });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  await p.addInitScript(() => addEventListener('error', (e) => { if (/ResizeObserver/.test(e.message)) console.error('at ' + innerWidth + ': ' + e.message); }));   /* Chromium says it here only, WebKit as a page error */
  if (o.init) await p.addInitScript(o.init);
  p.on('pageerror', (e) => { errs.push(e.message); console.log('  page error: ' + (e.stack || e.message).split('\n').slice(0, 4).join(' | ')); }); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  if (o.main !== undefined) made = shell(o.main, o);
  await Q.arm(p); await p.goto(o.url || (o.main !== undefined ? ORIGIN + '/made' : REF)); await Q.ready(p); await p.evaluate(() => { window.W = S4.workspace(document.querySelector('.s4-workspace')); window.arranged = []; document.addEventListener('s4-arrange', (e) => arranged.push(e.detail.why)); });
  return p;
}
const size = async (p, w, h) => { await p.setViewportSize({ width: w, height: h || 860 }); await Q.quiet(p); };
/* what is on the screen: the groups in reading order, each 'on top[+tabs behind it]' */
const seen = (p) => p.evaluate(() => [...document.querySelectorAll('.s4-workspace > .s4-doc-tabs')].map((b) => { const t = [...b.querySelectorAll('.s4-doc-tab-label')], on = t.find((x) => x.getAttribute('aria-selected') === 'true'), id = (x) => document.getElementById(x.getAttribute('aria-controls')).dataset.pane; return [id(on), ...t.filter((x) => x !== on).map(id)].join('+'); }).join(' '));
const boxes = (p) => p.evaluate(() => { const o = {}; document.querySelectorAll('.s4-workspace-pane').forEach((e) => { const r = e.getBoundingClientRect(); if (getComputedStyle(e).visibility !== 'hidden') o[e.dataset.pane] = [r.x, r.y, r.width, r.height].map(Math.round); }); return o; });
const where = (p) => p.evaluate(() => { const a = document.activeElement; return a === document.body ? 'BODY' : a.closest('.s4-workspace-pane') ? 'in ' + a.closest('.s4-workspace-pane').dataset.pane : a.matches('.s4-doc-tab-label') ? 'tab ' + a.textContent.trim() : a.id || a.className.split(' ')[0] || a.tagName; });
const run = async (p, id) => { const ok = await p.evaluate((id) => S4.commands.run(id, { source: 'palette' }), id); await Q.quiet(p); return ok; };
const keys = async (p, ...ks) => { for (const k of ks) await p.keyboard.press(k); await Q.quiet(p); };
const can = (p, ids) => p.evaluate((ids) => ids.map((i) => S4.commands.enabled(i)), ids);
/* every pane shown is as large as it asks (or all there is), inside the workspace, none over another; each bar has one chosen tab, the
   pane it shows (round 162: two bars made one kept both of theirs) */
const sound = (p) => p.evaluate(() => {
  const w = document.querySelector('.s4-workspace'), R = w.getBoundingClientRect(), em = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16, bad = [], on = [...w.querySelectorAll(':scope > .s4-workspace-pane')].filter((e) => !e.hasAttribute('data-s4-away'));
  on.forEach((e) => { const r = e.getBoundingClientRect(), m = (e.dataset.min || '280 160').split(' ').map((x) => +x * em); if (on.length > 1 && (r.width < m[0] - 1 || r.height < m[1] - 1)) bad.push(e.dataset.pane + ' ' + [r.width, r.height].map(Math.round) + ' asks ' + m); if (r.left < R.left - 1 || r.right > R.right + 1 || r.bottom > R.bottom + 1) bad.push(e.dataset.pane + ' outside'); });
  on.forEach((a, i) => on.slice(i + 1).forEach((b) => { const x = a.getBoundingClientRect(), y = b.getBoundingClientRect(); if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1) bad.push(a.dataset.pane + ' over ' + b.dataset.pane); }));
  w.querySelectorAll(':scope > .s4-doc-tabs').forEach((b) => { const t = [...b.querySelectorAll('[aria-selected="true"]')], one = t[0] && document.getElementById(t[0].getAttribute('aria-controls')); if (t.length !== 1 || !on.includes(one) || b.querySelectorAll('[role="tab"][tabindex="0"]').length !== 1) bad.push(t.length + ' chosen: ' + t.map((x) => x.textContent.trim())); });
  return bad;
});

if (want(1)) {
  console.log('1. the pane of 88');
  const rail = '<nav class="s4-nav-rail" aria-label="Main" data-expand="collapsed"><a class="s4-nav-item" href="#" aria-current="page"><span class="s4-nav-icon"><span class="s4-icon" data-icon="search"></span></span><span class="s4-nav-label">Search</span></a></nav>', after = '<aside class="s4-inspector" aria-label="Facts"><div class="s4-inspector-header"><h2 class="s4-inspector-title">Facts</h2></div><div class="s4-inspector-body">Fields</div></aside>';
  const part = (id, body) => `<section class="s4-split-pane" aria-label="${id}" data-p="${id}">${body || `<div class="s4-pane">${id}</div>`}</section>`;
  let p = await open({ main: `<div class="s4-split" data-resizable>${part('runs')}${part('run', `<div class="s4-split" data-resizable data-layout="supporting">${part('left')}${part('right')}</div>`)}</div><div class="s4-workspace" hidden></div>`, rail, after });
  const wide = await p.evaluate(() => Math.round(document.querySelector('[data-p="left"]').getBoundingClientRect().width));
  expect(wide < 120, `splits inside splits: the middle pane is ${wide} px wide at 1280`, wide); await p.context().close();
  p = await open({ main: four, rail }); const b = await boxes(p); same(await sound(p), [], 'the same four in a workspace: none under its smallest'); expect(b.left[2] >= 315, `  the middle one is ${b.left && b.left[2]} px`, b); await p.context().close();
}

if (want(2)) {
  console.log('2. folding');
  const p = await open({ main: four }), first = await seen(p), at = await boxes(p);
  same(first, 'runs left right facts log', 'at 1280 all five are there'); const path = []; let bad = [];
  for (let w = 1800; w >= 320; w -= 40) { await size(p, w); const s = await seen(p); if (s !== path.at(-1)?.[1]) path.push([w, s]); bad.push(...(await sound(p)).map((x) => w + ': ' + x)); const f = await p.evaluate(() => { const b = document.querySelector('.s4-app-body'); return b.scrollWidth - b.clientWidth; }); if (f > 1) bad.push(w + ' wide by ' + f); }
  same(bad, [], 'at 38 widths, 1800 to 320, every pane shown is as large as it asks'); console.log('      ' + path.map((x) => x[0] + ': ' + x[1]).join(' | '));
  const gone = path.map((x) => x[1].split(' ')); expect(gone.some((g) => g.length === 4 && !g.includes('facts')), 'the least important in the row folds first', path); same(path.at(-1)[1].split(' ').length, 1, 'at the end there is one, with four tabs');
  await size(p, 1280); same([await seen(p), await boxes(p)], [first, at], 'with the room back everything stands where it was, to the pixel');
  bad = []; for (const [w, h] of [[1280, 500], [1280, 400], [1280, 300], [1280, 220], [900, 420]]) { await size(p, w, h); bad.push(...(await sound(p)).map((x) => w + 'x' + h + ': ' + x)); } same(bad, [], 'short windows: the same'); await size(p, 1280);
  await p.evaluate(() => W.show('facts')); await size(p, 760); expect((await seen(p)).split(' ').some((g) => /^facts\+/.test(g)), 'the pane someone works in is the one on top when it folds', await seen(p)); same(await where(p), 'in facts', '  and the focus stays in it');
  await size(p, 1280); same(await seen(p), first, '  and it comes back too'); same(await p.evaluate(() => W.arrangement()), { column: [{ row: [{ tabs: ['runs'], size: 280 }, { column: [{ tabs: ['left'] }, { tabs: ['right'] }] }, { tabs: ['facts'], size: 260 }] }, { tabs: ['log'], size: 160, bottom: true }], closed: [] }, 'a narrow window never changed what was arranged');
  await p.context().close();
  const t = await open({ ctx: { viewport: { width: 1440, height: 900 } } }), all = await seen(t); bad = [];
  for (const h of [500, 900, 420, 900]) { await size(t, 1440, h); bad.push(...(await sound(t)).map((x) => h + ': ' + x)); }
  same(bad, [], 'the template at 1440, made short and tall again, twice: one chosen tab in each bar'); same(await seen(t), all, '  and it stands as it did'); await t.context().close();
}

if (want(3)) {
  console.log('3. commands');
  const p = await open({ main: four, ctx: { viewport: { width: 1280, height: 1000 } } }), shown = async (cmd, to, focus) => { const ok = await run(p, cmd), s = await seen(p), f = await where(p); same([s, f], [to, focus], cmd + ': ' + to + ', focus ' + focus); same(await sound(p), [], '  sound'); return ok; };
  await p.click('#b'); same(await where(p), 'in facts', 'working in Facts');
  await shown('pane.move-left', 'runs facts left right log', 'in facts'); await shown('pane.move-left', 'facts runs left right log', 'in facts'); await shown('pane.move-left', 'facts runs left right log', 'in facts');
  await shown('pane.move-right', 'runs facts left right log', 'in facts'); await shown('pane.join', 'runs facts+left right log', 'in facts'); await shown('pane.split-right', 'runs left facts right log', 'in facts');
  await shown('pane.move-down', 'runs left right facts log', 'in facts'); let b = await boxes(p); expect(b.facts[1] > b.right[1] && b.facts[0] === b.right[0], '  it is under Right', b);
  await shown('pane.next', 'runs left right facts log', 'in log'); await shown('pane.next', 'runs left right facts log', 'in runs'); await shown('pane.previous', 'runs left right facts log', 'in log');
  await p.evaluate(() => W.show('left')); const w0 = (await boxes(p)).left; await run(p, 'pane.bigger'); const w1 = (await boxes(p)).left; expect(w1[2] > w0[2] || w1[3] > w0[3], 'bigger is bigger', [w0, w1]); await run(p, 'pane.smaller'); const w2 = (await boxes(p)).left; expect(w2[2] < w1[2] || w2[3] < w1[3], 'smaller is smaller', [w1, w2]);
  await shown('pane.only', 'left', 'in left'); await shown('pane.only', 'runs left right facts log', 'in left');
  await p.click('#b'); await shown('pane.close', 'runs left right log', 'tab Right'); same(await p.evaluate(() => W.arrangement().closed), ['facts'], '  it is closed, not gone'); await shown('pane.reopen', 'runs left right facts log', 'in facts');
  await shown('pane.show.log', 'runs left right facts log', 'in log'); await shown('arrange.reset', 'runs left right facts log', 'in log');
  same(await can(p, ['pane.split-right', 'pane.reopen']), [false, false], 'what cannot be done now is off');
  /* the same list everywhere */
  const menu = await p.evaluate(() => { const out = [], go = (l) => l.forEach((i) => (i.items ? go(i.items) : i !== '-' && out.push(i.id || i))); go(S4.workspace.menu); const all = S4.commands.list().filter((c) => /^(pane|arrange)\./.test(c.id)).map((c) => c.id); return [all.filter((i) => !out.includes(i)), out.filter((i) => !all.includes(i)), all.length]; });
  same(menu.slice(0, 2), [[], []], `the menu bar's list and the palette's are the same ${menu[2]} commands`);
  await p.click('.s4-menubar-item'); await Q.quiet(p); expect(await p.evaluate(() => [...document.querySelectorAll('.s4-menu-item')].some((x) => x.getClientRects().length && x.textContent.trim().startsWith('Split Right'))), 'they are in the menu bar'); await keys(p, 'Escape');
  await p.evaluate(() => W.show('facts')); await p.evaluate(() => S4.palette.open()); await Q.quiet(p); await p.keyboard.type('move pane left'); await Q.quiet(p); await keys(p, 'Enter'); await p.waitForFunction(() => document.activeElement.closest('.s4-workspace')); same([await seen(p), await where(p)], ['runs facts left right log', 'in facts'], 'the palette runs one, and the focus is back in the pane');
  await p.click('.s4-doc-tab-label:has-text("Right")', { button: 'right' }); await Q.quiet(p); await p.click('.s4-menu-item:has-text("Close Pane"):visible'); await Q.quiet(p); same([await seen(p), (await where(p)) !== 'BODY'], ['runs facts left log', true], 'a right-click on a tab: its own actions');
  await p.locator('.s4-doc-tab:has-text("Runs") .s4-doc-tab-close').click(); await Q.quiet(p); expect((await where(p)) !== 'BODY' && (await seen(p)) === 'facts left log', 'a tab’s close button', [await seen(p), await where(p)]);
  const said = await p.evaluate(() => [...document.querySelectorAll('[aria-live]')].map((e) => e.textContent).join(' ')); expect(/Runs closed/.test(said), 'it is said', said);
  await p.evaluate(() => { W.arrange({ row: [{ tabs: ['runs', 'left', 'facts'], show: 'left' }, 'right'] }); W.pane.get('left')._s4tab.firstChild.focus(); }); await keys(p, 'Control+Shift+PageDown'); same([await p.evaluate(() => W.at('left').n.t.slice()), await where(p)], [['runs', 'facts', 'left'], 'tab Left'], 'Ctrl+Shift+Page Down on a tab moves it along, as in document tabs');
  for (let i = 0; i < 6; i++) await run(p, 'pane.close'); expect((await seen(p)).length > 0 && (await where(p)) !== 'BODY' && !(await can(p, ['pane.close']))[0], 'the last one stays', [await seen(p), await where(p)]);
  await p.context().close();
  const q = await open(); await q.click('[data-pane="frame"] h2'); await run(q, 'pane.split-right'); same(await seen(q), 'plan frame frame-1 sky notes console', 'data-can-split: Split Right puts a second one beside it'); await run(q, 'pane.close'); same(await seen(q), 'plan frame sky notes console', '  and it closes');
  if (args.shots) { mkdirSync(args.shots, { recursive: true }); await q.click('.s4-menubar-item >> nth=1'); await Q.quiet(q); await q.screenshot({ path: join(args.shots, 'menu.png') }); }
  await q.context().close();
}

if (want(4)) {
  console.log('4. what a pane holds stays');
  /* three browsers in one: moveBefore as this one has it, one whose moveBefore forgets the scroll (Firefox), and one with none (Safari) */
  for (const [how, init] of [['', null], [', moveBefore that forgets the scroll', () => { Element.prototype.moveBefore = function (el, before) { const a = document.activeElement, mine = el.contains(a) && a, at = mine && 'selectionStart' in a ? [a.selectionStart, a.selectionEnd] : 0; this.insertBefore(el, before); if (mine) mine.focus({ preventScroll: true }); if (at) mine.setSelectionRange(...at); }; }], [', without moveBefore', () => { delete Element.prototype.moveBefore; }]]) {
  if (how) console.log('  ' + how.slice(2));
  const p = await open({ main: four, init }), hold = () => p.evaluate(() => { const l = document.querySelector('[data-pane="left"]'), t = document.getElementById('ta'); return [Math.round(l.scrollTop), t.value, t.selectionStart, t.selectionEnd, document.activeElement === t, document.querySelector('[data-pane="runs"]').scrollTop, window.same === l]; });
  await p.click('#ta'); await p.keyboard.type('half a thought'); await p.evaluate(() => { const l = document.querySelector('[data-pane="left"]'), t = document.getElementById('ta'); window.same = l; l.scrollTop = 44; t.setSelectionRange(2, 6); document.querySelector('[data-pane="runs"]').scrollTop = 333; }); const was = await hold();
  for (const [what, fn] of [['a move left', () => W.move('left', 'left')], ['a move to the end', () => { W.move('left', 'right'); W.move('left', 'right'); }], ['a tab of another', () => W.move('left', 'in', 'runs')], ['out again', () => W.move('left', 'right')], ['a reset', () => W.reset()]]) { await p.evaluate(fn); await Q.quiet(p); same(await hold(), was, what); }
  await size(p, 640); await size(p, 360); same(await hold(), was, 'folded into tabs at 360'); await p.evaluate(() => W.open('runs')); await Q.quiet(p); expect((await seen(p)).startsWith('runs+'), '  another tab over it'); await size(p, 1280); const now = await hold(); same([now[1], now[2], now[3], now[5], now[6]], [was[1], 2, 6, 333, true], '  and back: the text, the selection, the scroll of both'); same(now[0], was[0], '  its own scroll');
  await p.evaluate(() => { W.close('left'); W.close('runs'); W.open('left'); W.open('runs'); }); await Q.quiet(p); const c = await hold(); same([c[0], c[1], c[5]], [was[0], was[1], 333], 'closed and opened again'); await p.context().close();
  }
}

if (want(5) && cdp) {
  console.log('5. a drag');
  const p = await open({ main: four }), tab = (t) => p.locator(`.s4-doc-tab-label:has-text("${t}")`), drag = async (from, x, y, end = 'up') => { const b = await tab(from).boundingBox(); await p.mouse.move(b.x + 20, b.y + 12); await p.mouse.down(); await p.mouse.move(b.x + 30, b.y + 22); await p.mouse.move(x, y, { steps: 4 }); const drop = await p.evaluate(() => { const d = document.querySelector('.s4-workspace-drop'); return d.hidden ? null : [d.offsetWidth, d.offsetHeight]; }); if (args.shots && end === 'up') await p.screenshot({ path: join(args.shots, `drag-${from}.png`) }); if (end === 'esc') await p.keyboard.press('Escape'); await p.mouse.up(); await Q.quiet(p); return drop; };
  let b = await boxes(p); let d = await drag('Facts', b.left[0] + 20, b.left[1] + 100); same(await seen(p), 'runs facts left right log', 'onto the left edge of a pane: beside it'); expect(d && Math.abs(d[0] - b.left[2] / 2) < 2, '  the filled part shows half of it', d);
  b = await boxes(p); await drag('Facts', b.right[0] + b.right[2] / 2, b.right[1] + b.right[3] / 2); same(await seen(p), 'runs left facts+right log', 'onto the middle: a tab of it');
  const r = await tab('Runs').boundingBox(); await drag('Facts', r.x + 4, r.y + 10); same(await seen(p), 'facts+runs left right log', 'onto the tabs: there');
  same(await p.evaluate(() => [...document.querySelector('.s4-doc-tabs-list').children].map((x) => x.textContent.trim())), ['Facts', 'Runs'], '  before the one it was dropped before');
  const R = await p.locator('.s4-workspace').boundingBox(); d = await drag('Facts', R.x + R.width - 3, R.y + 300); expect(d[1] < b.log[1] - R.y, '  the filled part ends above the log', d); b = await boxes(p); expect(b.facts[0] > b.left[0] && b.log[2] > b.facts[2] * 2, 'onto the workspace’s own edge: along all of it, the log still under everything', b);
  const s = await seen(p); await drag('Log', b.left[0] + 100, b.left[1] + 60, 'esc'); same(await seen(p), s, 'Escape puts it back'); d = await drag('Log', 5, 5); same([await seen(p), d], [s, null], 'so does letting go outside');
  b = await boxes(p); await drag('Left', b.left[0] + b.left[2] / 2, b.left[1] + b.left[3] / 2); same(await seen(p), s, 'and on itself'); expect(!(await p.locator('[data-s4-dragging]').count()), 'nothing is left behind'); await p.context().close();
  const t = await open({ main: four, ctx: { hasTouch: true, viewport: { width: 1180, height: 820 } } }), c = await t.context().newCDPSession(t), touch = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), was = await seen(t);
  const f = await t.locator('.s4-doc-tab-label:has-text("Facts")').boundingBox(), l = (await boxes(t)).left; await touch('touchStart', f.x + 20, f.y + 12); await t.waitForTimeout(420); for (let i = 1; i <= 6; i++) await touch('touchMove', f.x + 20 + (l[0] + 20 - f.x - 20) * i / 6, f.y + 12 + (l[1] + 100 - f.y - 12) * i / 6); await touch('touchEnd'); await Q.quiet(t); same(await seen(t), 'runs facts left right log', 'a finger holds, then drags');
  expect(was !== await seen(t) && !(await t.evaluate(() => [...document.querySelectorAll('.s4-menu')].some((m) => m.matches(':popover-open')))), '  and no menu opened under it'); await t.context().close();
}

if (want(6)) {
  console.log('6. dividers');
  const p = await open({ main: four }), g = p.locator('.s4-split-grip[aria-orientation="vertical"]').first(); let a = await boxes(p); await g.focus(); await keys(p, 'ArrowRight'); let b = await boxes(p); same([b.runs[2] - a.runs[2], b.left[2] - a.left[2], b.facts], [16, -16, a.facts], 'an arrow: 16 from one to the other, nobody else moves'); await keys(p, 'Shift+ArrowLeft'); b = await boxes(p); expect(b.runs[2] <= a.runs[2] - 38, 'Shift: 64, or to its smallest', b.runs);
  await keys(p, 'Home'); b = await boxes(p); same(await sound(p), [], 'Home: as far as the smallest allows'); await keys(p, 'End'); same(await sound(p), [], 'End: the same the other way'); expect((await where(p)) === 's4-split-grip', '  the focus stays on it'); const v = await g.evaluate((e) => [e.getAttribute('role'), e.getAttribute('aria-label'), +e.getAttribute('aria-valuenow')]); expect(v[0] === 'separator' && v[1] === 'Resize Runs and Left' && v[2] > 0 && v[2] < 100, '  it says what it is', v);
  await g.dblclick(); await Q.quiet(p); b = await boxes(p); same(await sound(p), [], 'a double-click shares evenly'); const before = await boxes(p); await size(p, 1500); await size(p, 1280); same(await boxes(p), before, 'a wider window and back: the same');
  const h = p.locator('.s4-split-grip[aria-orientation="horizontal"]').last(); await h.focus(); a = await boxes(p); await keys(p, 'ArrowUp'); b = await boxes(p); same([b.log[3] - a.log[3], b.log[2]], [16, a.log[2]], 'the one above the log goes up and down'); await p.context().close();
  if (cdp) {   /* a pane of 6,000 parts beside two small ones: held by what the browser lays out, not a clock */
    const heavy = '<table>' + Array.from({ length: 2000 }, (_, i) => `<tr><td>${i}</td><td>a</td><td>b</td></tr>`).join('') + '</table>', q = await open({ main: `<div class="s4-workspace" data-arrange='["x"]'>${pane('heavy', '', heavy)}${pane('one')}${pane('two')}</div>` });
    await q.evaluate(() => { window.sized = {}; document.querySelectorAll('.s4-workspace-pane').forEach((e) => new ResizeObserver(() => { sized[e.dataset.pane] = (sized[e.dataset.pane] || 0) + 1; }).observe(e)); }); await Q.quiet(q); await q.evaluate(() => { window.sized = {}; });
    const gb = await q.locator('.s4-split-grip').nth(1).boundingBox(); await q.mouse.move(gb.x + 4, gb.y + 200); await q.mouse.down(); await q.mouse.move(gb.x + 8, gb.y + 200); await Q.quiet(q);
    await browser.startTracing(q, { categories: ['devtools.timeline'] }); const n = 20; for (let i = 1; i <= n; i++) { await q.mouse.move(gb.x + 8 + i * 5, gb.y + 200); await q.evaluate(() => new Promise((r) => requestAnimationFrame(() => r()))); }
    const ev = JSON.parse((await browser.stopTracing()).toString()).traceEvents.filter((e) => e.name === 'Layout' && e.args.beginData), dirty = Math.max(0, ...ev.map((e) => e.args.beginData.dirtyObjects)); await q.mouse.up(); await Q.quiet(q);
    const z = await q.evaluate(() => Object.keys(sized).sort()); same(z, ['one', 'two'], 'a drag sizes the two panes beside it, not the third'); expect(ev.length <= n * 2, `  ${ev.length} layouts in ${n} moves`, ev.length); expect(dirty < 200, `  the largest had ${dirty} parts to lay out, of more than 6,000 on the page`, dirty); await q.context().close();
  }
}

if (want(7)) {
  console.log('7. the bottom pane');
  const p = await open({ main: four }), on = () => p.evaluate(() => S4.commands.checked('pane.bottom')); let b = await boxes(p), w = await p.locator('.s4-workspace').boundingBox(); expect(Math.abs(b.log[2] - w.width) < 2, 'it has the full width', b.log); expect(await on(), 'its command is on');
  await run(p, 'pane.next'); await p.evaluate(() => W.show('log')); await keys(p, 'Control+j'); same([await seen(p), await on()], ['runs left right facts', false], 'Ctrl+J puts it away'); expect(/^tab /.test(await where(p)), '  the focus that was in it goes to a pane that is there', await where(p));
  await keys(p, 'Control+j'); same([await seen(p), (await boxes(p)).log], ['runs left right facts log', b.log], 'and brings it back at its size'); await p.evaluate(() => W.close('log')); await Q.quiet(p); same(await on(), false, 'closed, it is off'); await keys(p, 'Control+j'); same(await seen(p), 'runs left right facts log', '  and the same command opens it'); await p.context().close();
}

if (want(8)) {
  console.log('8. arrangements');
  const p = await open({ main: four.replace('id="w"', 'id="w" data-workspace-key="t"') });
  await p.evaluate(() => { W.move('facts', 'left'); W.close('right'); W.resize('runs', 32); }); await Q.quiet(p); const a = await p.evaluate(() => JSON.parse(JSON.stringify(W.arrangement()))), s = await seen(p), b = await boxes(p); await p.reload(); await Q.ready(p); await p.evaluate(() => { window.W = S4.workspace(document.querySelector('.s4-workspace')); window.arranged = []; document.addEventListener('s4-arrange', (e) => arranged.push(e.detail.why)); }); same([await seen(p), await boxes(p)], [s, b], 'the browser keeps the last one through a reload');
  await p.evaluate(() => W.show('runs')); await run(p, 'arrange.save'); await p.waitForFunction(() => document.activeElement.matches('.s4-workspace-input')); if (args.shots) await p.screenshot({ path: join(args.shots, 'name.png') }); await p.keyboard.type('Night Shift'); await keys(p, 'Enter'); same([await p.evaluate(() => W.names()), await where(p)], [['Night Shift'], 'in runs'], 'Save asks for a name in place, and gives the focus back');
  await run(p, 'arrange.reset'); same(await seen(p), 'runs left right facts log', 'reset'); expect(await run(p, 'arrange.load.Night Shift'), 'its own command loads it'); same([await seen(p), await p.evaluate(() => W.arrangement())], [s, a], '  exactly as it was'); expect(await p.evaluate(() => S4.commands.checked('arrange.load.Night Shift')), '  and is ticked'); await p.evaluate(() => W.move('facts', 'right')); expect(!(await p.evaluate(() => S4.commands.checked('arrange.load.Night Shift'))), '  until something moves');
  await run(p, 'arrange.load.Night Shift'); await run(p, 'arrange.rename'); await p.waitForFunction(() => document.activeElement.matches('.s4-workspace-input')); await p.keyboard.type('Dawn'); await keys(p, 'Escape'); same(await p.evaluate(() => W.names()), ['Night Shift'], 'Escape keeps the name'); await run(p, 'arrange.forget'); same(await p.evaluate(() => [W.names(), !!S4.commands.get('arrange.load.Night Shift')]), [[], false], 'Delete takes it and its command away'); await p.click('.s4-snackbar button'); await Q.quiet(p); same(await p.evaluate(() => [W.names(), S4.commands.get('arrange.load.Night Shift').label]), [['Night Shift'], 'Night Shift'], '  Undo brings both back');
  /* data that is not what it should be */
  const all = ['facts', 'left', 'log', 'right', 'runs'], cases = { 'nothing': null, 'a number': 7, 'a word': 'runs', 'an empty object': {}, 'a pane that is gone': { row: ['runs', 'ghost', 'left'] }, 'only panes that are gone': { row: ['ghost', { tabs: ['spook'] }] }, 'a pane twice': { row: ['runs', 'runs', { tabs: ['runs', 'left', 'left'] }] }, 'sizes that are no sizes': { row: [{ tabs: ['runs'], size: -40 }, { tabs: ['left'], size: 'wide' }, { tabs: ['right'], size: 1e12 }] }, 'all of it closed': { row: [], closed: all }, 'all of it away': { row: [{ tabs: ['runs'], away: true }, { tabs: ['left'], away: true }], closed: ['right', 'facts', 'log'] }, 'lists that are not lists': { row: 'runs', tabs: 4, closed: 'left' }, 'far too deep': JSON.parse('{"row":['.repeat(40) + '"runs"' + ']}'.repeat(40)) };
  for (const [what, data] of Object.entries(cases)) { const r = await p.evaluate((d) => { W.arrange(d); const a = W.arrangement(), out = []; (function go(n) { if (n.tabs) out.push(...n.tabs); (n.row || n.column || []).forEach(go); })(a); return [out.concat(a.closed).sort(), out.length > 0]; }, data); await Q.quiet(p); const ok = await sound(p); same([r, ok, (await seen(p)).length > 0], [[all, true], [], true], what + ': every pane once, open or closed, something on the screen'); }
  same(await p.evaluate(() => { W.arrange({ row: ['runs', 'left'], closed: ['facts'] }); return [W.arrangement().closed, !!W.at('right'), !!W.at('log')]; }), [['facts'], true, true], 'an old one that never heard of a pane: the new pane is shown, a closed one stays closed');
  await p.evaluate(() => localStorage.setItem('s4-workspace:t', '{ "last": [1, {"row"')); await p.reload(); await Q.ready(p); same(await seen(p), 'runs left right facts log', 'and storage that is not even JSON: the app’s own'); await p.context().close();
  const q = await open(); await run(q, 'arrange.load.Framing'); same(await seen(q), 'plan frame console', 'one the app gave'); expect(!(await can(q, ['arrange.forget']))[0], '  cannot be deleted'); await run(q, 'arrange.load.Watching the Sky'); same(await seen(q), 'frame console sky', '  another'); await run(q, 'arrange.reset'); same(await seen(q), 'plan frame sky notes console', '  and back'); await q.context().close();
}

if (want(9)) {
  console.log('9. the keyboard and the window');
  const p = await open(), walk = []; for (let i = 0; i < 8; i++) { await p.keyboard.press('F6'); walk.push(await where(p)); } same(walk, ['s4-menubar-item', 'in plan', 'in frame', 'in sky', 'in notes', 'in console', 's4-statusbar', 's4-menubar-item'], 'F6 walks the menu bar, each pane, the status bar'); await keys(p, 'Shift+F6', 'Shift+F6'); same(await where(p), 'in console', 'Shift+F6 goes back');
  await p.evaluate(() => { W.show('sky'); document.activeElement.blur(); S4.util.land(); }); expect(await where(p) === 'in sky', '"Skip to Content" lands in the pane last used', await where(p)); await keys(p, 'F6'); same(await where(p), 'in notes', '  and F6 goes on from there'); await p.evaluate(() => W.show('console')); await keys(p, 'F6', 'Shift+F6');
  expect(!(await p.evaluate(() => S4.util.typable(document.activeElement))), 'never into a field'); const inv = () => p.evaluate(() => [...document.querySelectorAll('.s4-doc-tabs')].map((b) => { const t = b.querySelector('[aria-selected="true"]'); return getComputedStyle(t.parentNode).backgroundColor; })); const c = await inv(); same(c.filter((x) => x === c[4]).length, 1, 'the pane with the keyboard is the only one whose tab is inverted'); await p.click('.s4-menubar-item'); await Q.quiet(p); await keys(p, 'Escape');
  { const marks = (a) => p.evaluate((a) => { const t = document.querySelector(`[data-pane="${a}"]`)._s4tab.closest('.s4-doc-tabs'); return t.hasAttribute('data-s4-in'); }, a), more = (n) => p.locator('.s4-workspace-more').nth(n), seen = [];
    await p.evaluate(() => { W.show('plan'); window.flips = 0; new MutationObserver((l) => { flips += l.length; }).observe(document.querySelector('.s4-workspace'), { subtree: true, attributes: true, attributeFilter: ['data-s4-in'] }); });
    await more(0).click(); await Q.quiet(p); seen.push(await marks('plan')); await p.keyboard.press('Escape'); await Q.quiet(p);
    await p.evaluate(() => { document.activeElement.blur(); }); await Q.quiet(p); await p.evaluate(() => { flips = 0; }); await more(0).click(); await Q.quiet(p); seen.push(await marks('plan'), await p.evaluate(() => flips)); await p.keyboard.press('Escape'); await Q.quiet(p); same(seen, [false, false, 0], 'pressing a pane’s ⋯ with a mouse never flashes its tab');
    await p.evaluate(() => { W.pane.get('plan')._s4tab.firstElementChild.focus(); }); await keys(p, 'Shift+F10'); await Q.quiet(p); expect(await p.evaluate(() => !!document.activeElement.closest('.s4-menu')) && await marks('plan'), 'a pane keeps its mark while its menu is open'); await p.keyboard.press('Escape'); await Q.quiet(p); }
  await p.locator('.s4-doc-tab-label:has-text("Sky")').focus(); await keys(p, 'F6'); same(await where(p), 'in notes', 'from a pane’s tab F6 goes to the next pane'); await p.locator('.s4-split-grip').first().focus(); await keys(p, 'F6'); expect(/^in /.test(await where(p)), 'and from a divider', await where(p)); await size(p, 700); await p.evaluate(() => W.show('frame')); const w2 = []; for (let i = 0; i < 4; i++) { await p.keyboard.press('F6'); w2.push(await where(p)); } expect(!w2.includes('in sky') && !w2.includes('BODY'), 'a pane behind another is not a stop', w2); await p.context().close();
  const tones = (q) => q.evaluate(() => { const c = (s) => { const e = document.querySelector(s); return e && getComputedStyle(e).backgroundColor; }; return [c('.s4-titlebar'), c('.s4-workspace-pane') || c('.s4-app-body')]; });
  for (const scheme of ['light', 'dark']) for (const seed of [null, '#8a4b2a']) { const got = []; for (const main of [four, '<p>One page</p>']) { const q = await open({ main: main === four ? four : main + '<div class="s4-workspace" hidden style="display:none"></div>', ctx: { colorScheme: scheme }, js: seed ? `S4.theme({ seed: '${seed}', surfaces: 'tinted' });` : '' }); await Q.quiet(q); if (seed) await q.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue('--md-sys-color-primary') && getComputedStyle(document.querySelector('.s4-titlebar')).backgroundColor !== 'rgb(239, 239, 239)'); got.push([await tones(q), await q.evaluate(() => getComputedStyle(document.querySelector('.s4-app-body')).backgroundColor)]); await q.context().close(); } same([got[0][0][0], got[0][0][1], got[0][1]], [got[1][0][0], got[1][1], got[1][0][0]], `frame and sheets as in a desktop window: ${scheme}${seed ? ', a tinted seed' : ''}`); }
}

if (want(10)) {
  console.log('10. a phone');
  const p = await open({ ctx: { viewport: { width: 390, height: 844 }, ...(engine === 'firefox' ? {} : { isMobile: true, hasTouch: true }) } }); let s = await seen(p); same(s.split(' ').length, 1, 'one pane and its tabs'); expect(s.startsWith('frame+'), '  the most important on top', s); const h = await p.evaluate(() => [...document.querySelectorAll('.s4-doc-tabs .s4-doc-tab-label, .s4-doc-tabs > button')].filter((x) => x.getClientRects().length).map((x) => Math.min(x.offsetWidth, x.offsetHeight))); expect(Math.min(...h) >= 44, 'every one of them 44 or more for a finger', h);
  await p.locator('.s4-doc-tab-label:has-text("Plan")').click(); await Q.quiet(p); expect((await seen(p)).startsWith('plan+'), 'a tab shows its pane'); expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight + 1), 'nothing hangs over'); same(await can(p, ['pane.split-right', 'pane.move-left', 'pane.close', 'pane.show.sky']), [false, false, true, true], 'what needs room is off, the rest is there');
  await p.locator('.s4-workspace-more').click(); await Q.quiet(p); expect(await p.evaluate(() => !!document.querySelector('#s4-pane-menu:popover-open')), 'Pane Actions opens'); same(await p.evaluate(() => [...document.querySelectorAll('#s4-pane-menu .s4-menu-item')].map((x) => x.textContent.trim() + (x.getAttribute('aria-checked') === 'true' ? ' on' : ''))), ['Plan on', 'Last Frame on', 'Sky on', 'Notes on', 'Console on', 'Close Pane'], '  with the panes to open or close, not moves that need room'); if (args.shots) await p.screenshot({ path: join(args.shots, 'phone-menu.png') }); await keys(p, 'Escape'); const plain = await p.evaluate(() => JSON.stringify(W.arrangement())); await size(p, 1280); same(await seen(p), 'plan frame sky notes console', 'the same page on a desk: five panes'); same(await p.evaluate(() => { const a = W.arrangement(); return a.column.length; }), JSON.parse(plain).column.length, '  as arranged'); await p.context().close();
}

if (want(11) && cdp) {
  console.log('11. right-to-left, forced colors, motion, zoom, paper');
  let p = await open({ main: four, html: 'dir="rtl"' }), b = await boxes(p); expect(b.runs[0] > b.left[0] && b.left[0] > b.facts[0], 'the first pane is on the right', b); same(await sound(p), [], '  sound'); await p.click('#b'); await run(p, 'pane.move-right'); same(await seen(p), 'runs facts left right log', 'Move Pane Right goes right'); b = await boxes(p); expect(b.facts[0] > b.left[0], '  on the screen', b);
  let g = p.locator('.s4-split-grip[aria-orientation="vertical"]').first(); await g.focus(); const r0 = (await boxes(p)).runs[2]; await keys(p, 'ArrowLeft'); same((await boxes(p)).runs[2] - r0, 16, 'the left arrow moves the divider left: the pane on the right grows'); const gb = await g.boundingBox(); await p.mouse.move(gb.x + 4, gb.y + 100); await p.mouse.down(); await p.mouse.move(gb.x - 46, gb.y + 100, { steps: 3 }); await p.mouse.up(); await Q.quiet(p); expect(Math.abs((await boxes(p)).runs[2] - r0 - 66) < 3, 'and so does a drag', (await boxes(p)).runs[2] - r0);
  b = await boxes(p); const f = await p.locator('.s4-doc-tab-label:has-text("Facts")').boundingBox(); await p.mouse.move(f.x + 20, f.y + 12); await p.mouse.down(); await p.mouse.move(f.x + 30, f.y + 22); await p.mouse.move(b.runs[0] + b.runs[2] - 20, b.runs[1] + 200, { steps: 4 }); await p.mouse.up(); await Q.quiet(p); b = await boxes(p); expect(b.facts[0] > b.runs[0], 'a tab dropped on the right edge stands on the right', b); await p.context().close();
  p = await open({ main: four, ctx: { forcedColors: 'active' } }); same(await p.evaluate(() => [...document.querySelectorAll('.s4-workspace-pane:not([data-s4-away])')].every((e) => getComputedStyle(e).borderTopStyle === 'solid') && getComputedStyle(document.querySelector('.s4-split-grip'), '::before').backgroundColor !== 'rgba(0, 0, 0, 0)'), true, 'forced colors: every sheet has an edge, every divider a mark'); same(await sound(p), [], '  sound'); await p.context().close();
  p = await open({ main: four, ctx: { reducedMotion: 'no-preference' } }); const moving2 = (p) => p.evaluate(() => document.getAnimations().filter((a) => a.effect.target && a.effect.target.closest('.s4-workspace') && a.effect.target.matches('.s4-workspace-pane')).map((a) => { const f = a.effect.getKeyframes(); return Object.keys(f[0]).filter((k) => !/offset|easing|composite/i.test(k) && !(k === 'transform' && f.every((x) => new DOMMatrix(x.transform).isIdentity))).join(); }).filter(Boolean)); const moving = () => moving2(p); await size(p, 760); same(await moving(), [], 'a narrower window: nothing animates'); await size(p, 1280); await p.evaluate(() => W.move('facts', 'left')); expect((await moving()).every((k) => k === 'opacity') && (await moving()).length <= 1, 'a move fades the pane in, and nothing else', await moving()); await Q.quiet(p); await p.context().close();
  p = await open({ main: four, ctx: { reducedMotion: 'reduce' } }); await p.evaluate(() => W.move('facts', 'left')); expect((await moving2(p)).every((k) => k === 'opacity'), 'with reduced motion too: only the fade', await moving2(p)); await p.context().close();
  p = await open({ main: four, ctx: { viewport: { width: 640, height: 430 }, deviceScaleFactor: 2 } }); same(await sound(p), [], '200% zoom of 1280 by 860: sound'); await p.context().close(); p = await open({ main: four, ctx: { viewport: { width: 320, height: 215 }, deviceScaleFactor: 4 } }); same([await sound(p), (await seen(p)).split(' ').length], [[], 1], '400%: one pane'); const z = await p.evaluate(() => { const e = document.querySelector('.s4-workspace-pane:not([data-s4-away])'), b = document.querySelector('.s4-app-body'); return [e.clientHeight, b.scrollHeight > b.clientHeight || document.documentElement.scrollHeight > innerHeight]; }); expect(z[0] >= 150 && z[1], '  with room to read in: the page scrolls', z); await p.context().close();
  p = await open({ main: four, html: 'style="font-size: 200%"' }); same(await sound(p), [], 'text at 200%: every smallest size is twice as large, and holds'); await p.context().close();
  p = await open({ main: four }); await p.emulateMedia({ media: 'print' }); const pr = await p.evaluate(() => [...document.querySelectorAll('.s4-workspace-pane')].map((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return [c.position, c.visibility, Math.round(r.top)]; })); expect(pr.every((x) => x[0] === 'static') && pr.every((x, i) => !i || x[2] > pr[i - 1][2]), 'on paper the panes follow each other', pr); await p.context().close();
}

if (want(12)) {
  console.log('12. panes that come and go');
  { const q = await open({ main: `<div>${four}</div>` }); const [box, low] = await q.evaluate(() => { const e = document.querySelector('.s4-workspace'), r = e.getBoundingClientRect(); return [r.bottom, Math.max(...[...e.querySelectorAll('.s4-workspace-pane:not([data-s4-away])')].map((x) => x.getBoundingClientRect().bottom))]; }); expect(low <= box + 1, 'in a box with no height of its own no pane is cut', [box, low]); await q.context().close(); }
  const p = await open({ main: four, ctx: { viewport: { width: 1280, height: 1000 } } }), t = await p.evaluate(() => { const e = document.createElement('section'); e.dataset.pane = 'new'; e.dataset.min = '200 160'; e.setAttribute('aria-label', 'New'); e.innerHTML = '<button class="s4-button" type="button">Here</button>'; W.add(e, { beside: 'left', side: 'up' }); return [W.panes().length, !!S4.commands.get('pane.show.new')]; }); await Q.quiet(p); same([t, await seen(p)], [[6, true], 'runs new left right facts log'], 'added beside another, with its command'); same(await sound(p), [], '  sound');
  await p.evaluate(() => { W.show('new'); W.remove('new'); }); await Q.quiet(p); same([await seen(p), await p.evaluate(() => [W.panes().length, !!S4.commands.get('pane.show.new')]), (await where(p)) !== 'BODY'], ['runs left right facts log', [5, false], true], 'and removed, command and all; the focus stays in the workspace');
  same(await p.evaluate(() => { W.move('facts', 'left'); arranged.length = 0; W.close('facts'); W.open('facts'); return arranged; }), ['close', 'open'], 's4-arrange says why'); const plan = await p.evaluate(() => JSON.stringify(W.arrangement())), s = await seen(p);
  await p.evaluate(() => S4.destroy(document.querySelector('.s4-workspace'))); const left = await p.evaluate(() => [document.querySelectorAll('.s4-workspace > :not(.s4-workspace-pane)').length, document.querySelectorAll('.s4-workspace [style*="inset"]').length, document.querySelectorAll('[data-s4-away]').length, S4.commands.enabled('pane.close')]); same(left, [0, 0, 0, false], 'S4.destroy: only the panes are left, side by side, and the commands are off'); await p.evaluate(() => { S4.init(document); window.W = S4.workspace(document.querySelector('.s4-workspace')); }); await Q.quiet(p); same([await seen(p), await p.evaluate(() => JSON.stringify(W.arrangement()))], [s, plan], 'S4.init: as it was arranged');
  same(await p.evaluate(async () => { const n = document.querySelectorAll('body *').length; for (let i = 0; i < 6; i++) { W.move('facts', 'in', 'runs'); W.move('facts', 'left'); } await new Promise((r) => setTimeout(r, 50)); return document.querySelectorAll('body *').length - n; }), 0, 'twelve moves later the page has no more parts than before');
  await p.evaluate(() => { const w = document.querySelector('.s4-workspace'); w.remove(); }); await Q.quiet(p); same(await can(p, ['pane.close', 'pane.split-right', 'arrange.save']), [false, false, false], 'taken off the page its commands are off'); await p.context().close();
  const two = `<div style="block-size:360px">${four}</div><div style="block-size:300px">${four.replace('id="w"', 'id="w2"').replace(/data-pane="(\w+)"/g, 'data-pane="$1"').replace(/id="(ta|in|b)"/g, 'id="$12"')}</div>`, q = await open({ main: two }); await q.click('#b2'); await run(q, 'pane.close'); same(await q.evaluate(() => [...document.querySelectorAll('.s4-workspace')].map((w) => S4.workspace(w).arrangement().closed.length)), [0, 1], 'two on one page: a command is for the one last used'); await q.context().close();
}

if (want(13)) {
  console.log('13. what does not ask');
  const p = await open({ main: '<div class="s4-doc-tabs"><div class="s4-doc-tabs-list" aria-label="Files"><div class="s4-doc-tab"><button class="s4-doc-tab-label" type="button" aria-selected="true" aria-controls="one">One</button></div><div class="s4-doc-tab"><button class="s4-doc-tab-label" type="button" aria-controls="two">Two</button></div></div></div><section id="one">1</section><section id="two">2</section><div class="s4-split" data-resizable><section class="s4-split-pane"><p>A</p></section><section class="s4-split-pane"><p>B</p></section></div><div class="s4-workspace" hidden></div>' });
  const look = () => p.evaluate(() => { const g = document.querySelector('.s4-split-grip'), c = getComputedStyle(g), b = getComputedStyle(g, '::before'); return [document.getElementById('one').hidden, document.getElementById('two').hidden, c.display, c.cursor, c.position, b.width, b.height, document.querySelector('.s4-doc-tabs-list').dataset.reorder]; });
  same(await look(), [false, true, 'flex', 'col-resize', 'relative', '4px', '40px', 'horizontal'], 'document tabs hide the others’ panels, a split has its grip'); await p.click('.s4-doc-tab-label:has-text("Two")'); same((await look()).slice(0, 2), [true, false], '  and switch'); await size(p, 700); same((await look())[2], 'none', 'under 840 a split has none'); same(await p.evaluate(() => S4.desktop.regions().map((r) => r.tagName)), ['DIV', 'MAIN'], 'main is a region of its own'); same(await p.evaluate(() => S4.commands.list().filter((c) => /^(pane|arrange)\./.test(c.id)).length), 0, 'and with no panes there are no Panes commands'); await p.context().close();
}

if (errs.length) expect(false, 'no errors on the pages', errs.slice(0, 4));
await browser.close(); server.close();
console.log(fails ? `\n${fails} failed` : '\nThe workspace: all good');
process.exit(fails ? 1 : 0);
