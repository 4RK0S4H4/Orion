#!/usr/bin/env node
/* npm run test:use (round 162): an app is used for a while, not only opened. The faults of the last review showed only after something had been
   done: a filter panel whose choice threw the focus to <body>, two chosen tabs in one bar once the window had been short, more and more rows
   left in a table that had been scrolled. Every suite before looked at one thing on a fresh page.
   Six templates at 390 and 1280. Each is used in rounds of the same steps, with a real mouse and real keys: every place in the navigation and Back,
   tabs, every menu and Escape, every panel and Escape, the palette, the first row opened and closed, two rows ticked and unticked, a filter panel's choices, a
   chip on and off, a long scroll and back, a smaller window and back. After EVERY step:
     focus     the step did not leave it on <body>
     tabs      each tab bar on screen has exactly one chosen tab, and it says so to the keyboard too (tabindex)
     boxes     the page does not scroll sideways, and no control or figure sticks out of the card, pane, bar or panel it stands in
     still     what moves ends: nothing is on its way after 4s, and no part keeps the mark of a motion (data-s4-moving)
     quiet     no error in the console, and none thrown
   And at the end of each round, back where it began: as many elements and listeners as after the second (within 2% and 40), so an app left open all day stays as it was.
   Usage: node tests/use.mjs [--only=data-table,workspace] [--width=390] [--rounds=4] [--root=<another checkout>] [--say] [--shots=dir]
   Chromium (it counts nodes with DevTools). S4_JOBS: how many pages at once (4). */
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import * as Q from '../skill/orion/scripts/quiet.mjs';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([\w-]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const root = typeof args.root === 'string' ? resolve(args.root) : join(dirname(fileURLToPath(import.meta.url)), '..'), ROUNDS = +args.rounds || 4, SAY = !!args.say;
const PAGES = (typeof args.only === 'string' ? args.only.split(',') : ['data-table', 'desktop-app', 'workspace', 'dashboard', 'list-detail', 'kanban']);
const WIDTHS = args.width ? [+args.width] : [390, 1280];
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const server = createServer((req, res) => {
  const file = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;

/* in the page: what a person could press now that fits a selector (on screen after a scroll, enabled, not covered), marked so that Playwright finds it again */
function targets([sel, most, from]) {
  document.querySelectorAll('[data-use]').forEach((e) => e.removeAttribute('data-use'));
  const top = [...document.querySelectorAll('dialog[open], .s4-sheet, .s4-side-sheet')].filter((d) => d.checkVisibility() && d.open).pop(), seen = new Set(), out = [];
  for (const e of (from && document.querySelector(from) || top || document).querySelectorAll(sel)) {
    if (out.length >= most) break;
    if (!e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || e.disabled || e.getAttribute('aria-disabled') === 'true' || e.closest('[inert]')) continue;
    const name = (e.getAttribute('aria-label') || e.textContent).trim().replace(/\s+/g, ' ').slice(0, 30); if (seen.has(name + e.dataset.menu)) continue; seen.add(name + e.dataset.menu);
    e.setAttribute('data-use', out.length); out.push(name);
  }
  return out;
}
/* in the page: what must hold after every step */
function audit() {
  const out = [], name = (e) => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''} "${(e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24)}"`;
  const on = (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && e.getClientRects().length > 0;
  for (const bar of document.querySelectorAll('[role="tablist"]')) {
    if (!on(bar)) continue;
    const tabs = [...bar.querySelectorAll('[role="tab"]')].filter((t) => t.closest('[role="tablist"]') === bar); if (!tabs.length) continue;
    const chosen = tabs.filter((t) => t.getAttribute('aria-selected') === 'true'), keyed = tabs.filter((t) => t.tabIndex === 0);
    if (chosen.length !== 1) out.push(`tabs: ${chosen.length} chosen in one bar (${chosen.map((t) => t.textContent.trim().slice(0, 20)).join(', ') || tabs.map((t) => t.textContent.trim().slice(0, 12)).join(', ')})`);
    else if (keyed.length !== 1 || keyed[0] !== chosen[0]) out.push(`tabs: the keyboard stops at ${keyed.length} tabs of ${name(bar)}`);
  }
  const d = document.documentElement; if (d.scrollWidth > d.clientWidth + 1) out.push(`boxes: the page is ${d.scrollWidth - d.clientWidth}px wider than the window`);
  const BOX = '.s4-card, .s4-pane, .s4-menu, dialog, .s4-sheet, .s4-side-sheet, .s4-workspace-pane, .s4-split-pane, .s4-toolbar, .s4-top-app-bar, .s4-selection-bar, .s4-statusbar, .s4-titlebar, .s4-filter-bar';
  for (const e of document.querySelectorAll('button, a[href], input:not([type="checkbox"], [type="radio"], [type="range"]), select, textarea, .s4-stat-value, .s4-num, .s4-status, h1, h2, h3')) {
    const box = e.parentElement && e.parentElement.closest(BOX); if (!box || !on(e)) continue;
    const r = e.getBoundingClientRect(), b = box.getBoundingClientRect(); if (r.width < 8 || r.height < 8 || b.width < 8 || (r.right <= b.right + 2 && r.left >= b.left - 2)) continue;
    let scrolls = false; for (let p = e.parentElement; p && p !== box.parentElement; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) { scrolls = true; break; }   /* in a strip that scrolls, or cut with an ellipsis: other tests' */
    if (!scrolls && !e.closest('.s4-visually-hidden')) out.push(`boxes: ${name(e)} sticks ${Math.round(Math.max(r.right - b.right, b.left - r.left))}px out of ${name(box)}`);
  }
  const mark = document.querySelector('[data-s4-moving]'); if (mark) out.push(`still: ${name(mark)} keeps the mark of a motion`);
  return [...new Set(out)].slice(0, 6);
}

/* faults that are being fixed somewhere else: said, not failed. One that no longer happens fails the run until its line here is gone, so nothing hides behind it */
const KNOWN = [
  [/^data-table at \d+: (focus: on <body>|a panel stays open after Escape twice)  \[after: (choose|let go|chip|close panel|window)/, 'components/filter/filter.js writes its choices and its view chips again on every press (round162/tables)'],
];
const browser = await pw.chromium.launch({ args: ['--hide-scrollbars'] });
const failures = [];
async function use(file, width) {
  const at = `${file} at ${width}`, t0 = Date.now(), ctx = await browser.newContext({ viewport: { width, height: width < 600 ? 844 : 860 }, colorScheme: width < 600 ? 'dark' : 'light' }), page = await ctx.newPage(), errs = [], wrong = new Map(), counts = [], did = {};
  page.setDefaultTimeout(4000); page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await Q.arm(page); await page.goto(`${ORIGIN}/templates/${file}.html`, { waitUntil: 'load' }); await Q.ready(page);
  const cdp = await ctx.newCDPSession(page), home = await page.evaluate(() => location.href);
  const focused = () => page.evaluate(() => document.activeElement !== document.body && !!document.activeElement);
  let round = 0;
  const miss = async (what, step) => { const k = `${what}  [after: ${step}]`; if (!wrong.has(k)) { wrong.set(k, round); if (typeof args.shots === 'string') { mkdirSync(args.shots, { recursive: true }); await page.screenshot({ path: join(args.shots, `${file}-${width}-${wrong.size}.png`) }); } } };
  /* one step: do it, let it end, look. acts: it was a press or a key, so the focus has to be somewhere (a scroll or a resize only must not lose it) */
  const step = async (name, run, acts = true) => {
    const had = await focused(); try { await run(); } catch (e) { await miss(`could not be done: ${String(e.message).split('\n')[0].slice(0, 120)} ${(String(e.message).match(/<[^\n]*intercepts[^\n]*/) || [''])[0].slice(0, 160)}`, name); return false; }
    did[name.split(' ')[0]] = (did[name.split(' ')[0]] || 0) + 1;
    if (!await Q.quiet(page, { timeout: 4000 })) await miss(`still: ${await page.evaluate(Q.busy)} after 4s`, name);
    if ((acts || had) && !await focused()) await miss('focus: on <body>', name);
    await Q.until(page, () => !document.querySelector('[data-s4-moving]'), null, 2000);   /* a mark goes a moment after the motion; one that stays is the fault */
    for (const x of await page.evaluate(audit)) await miss(x, name);
    for (const e of errs.splice(0)) await miss(`quiet: ${e.slice(0, 200)}`, name);
    if (SAY) console.log(`    ${at}: ${name}`);
    return true;
  };
  const list = (sel, most = 3, from = null) => page.evaluate(targets, [sel, most, from]), hit = (i, o) => page.locator(`[data-use="${i}"]`).click(o), key = (k) => page.keyboard.press(k);
  const view = () => page.evaluate(() => [...document.querySelectorAll('.s4-view:not([hidden])')].map((v) => v.dataset.view || v.id).join() + location.hash);
  const openLayers = () => page.evaluate(() => [...document.querySelectorAll('dialog[open], .s4-menu:popover-open')].filter((e) => e.checkVisibility()).length);
  for (round = 1; round <= ROUNDS; round++) {
    /* every place, and Back from each */
    const NAV = '.s4-nav-rail .s4-nav-item, .s4-nav-bar .s4-nav-item';
    const places = await list(NAV, 5);
    for (let i = 1; i < places.length; i++) {
      await list(NAV, 5); const was = await view(); if (!await step(`go to ${places[i]}`, () => hit(i))) continue;
      if (await view() === was || round === 2 && i % 2) continue;
      if (i % 2) { await step(`Back from ${places[i]}`, () => page.goBack({ waitUntil: 'commit' })); if (await view() !== was) await miss(`Back went to ${await view()}, not to ${was}`, `Back from ${places[i]}`); }
    }
    if (places.length) { await list(NAV, 5); await step(`go to ${places[0]}`, () => hit(0)); }
    /* tabs of the page and of the window */
    for (const n of (await list('main [role="tab"][aria-selected="false"], .s4-doc-tabs [role="tab"][aria-selected="false"]', 2)).map((_, i) => i)) if ((await list('main [role="tab"][aria-selected="false"], .s4-doc-tabs [role="tab"][aria-selected="false"]', 2)).length > n) await step(`tab ${n + 1}`, () => hit(n));
    if ((await list('[role="tablist"] [role="tab"]', 1)).length) { await step('tab first', () => hit(0)); await step('tab by key', () => key('ArrowRight')); await step('tab by key back', () => key('ArrowLeft')); }
    /* menus, each opened, gone through and closed */
    const MENU = 'button[data-menu]:not([role="menuitem"], .s4-doc-tabs-all), .s4-menubar-item';
    for (let i = 0, l = await list(MENU, 5); i < l.length; i++) { await list(MENU, 5); if (!await step(`open menu ${l[i]}`, () => hit(i))) continue; await step('keys in menu', () => key('ArrowDown')); await step(`close menu ${l[i]}`, () => key('Escape')); if (await openLayers()) { await miss('a menu stays open after Escape', `close menu ${l[i]}`); await key('Escape'); } }
    /* panels: opened, a choice or a tab in them, and closed */
    const PANEL = 'button[data-sheet], button[data-dialog]';
    for (let i = 0, l = await list(PANEL, 3); i < l.length; i++) {
      await list(PANEL, 3); if (!await step(`open panel ${l[i]}`, () => hit(i)) || !await openLayers()) continue;
      for (const k of [0, 1]) { const c = await list('dialog[open] .s4-filter-options label, dialog[open] .s4-chip', 2, 'body'); if (c[k]) { await step(`choose ${c[k]} in panel`, () => hit(k)); } }
      for (const k of [0, 1]) { const c = await list('dialog[open] .s4-filter-options label:has(:checked), dialog[open] .s4-chip[aria-pressed="true"]', 1, 'body'); if (c[0]) await step(`let go ${c[0]} in panel`, () => hit(0)); }
      await step(`close panel ${l[i]}`, () => key('Escape')); if (await openLayers()) { await step('close panel again', () => key('Escape')); if (await openLayers()) await miss('a panel stays open after Escape twice', `close panel ${l[i]}`); }
    }
    /* the palette */
    if (await page.evaluate(() => !!(window.S4 && S4.palette && S4.commands && S4.commands.list().length))) { await step('open palette', () => key('Control+k')); if (await openLayers()) { await step('type in palette', () => page.keyboard.type('se')); await step('close palette', () => key('Escape')); if (await openLayers()) await step('close palette again', () => key('Escape')); } }
    /* a row opened and closed again */
    const where = await view(), ROW = 'main [data-page-open], main [data-split-open]:not([aria-current="true"], [aria-selected="true"]), main tbody [data-page-open]';
    if ((await list(ROW, 1)).length && await step('open a row', () => hit(0))) { if (await page.evaluate(() => [...document.querySelectorAll('.s4-app-bar-back, [data-split-back], [data-page-back]')].some((e) => e.checkVisibility({ visibilityProperty: true })))) await step('Back from a row', () => page.goBack({ waitUntil: 'commit' })); if (await view() !== where) await miss(`Back from a row went to ${await view()}, not to ${where}`, 'Back from a row'); }
    /* picking, and letting go */
    const TICK = 'main tbody .s4-checkbox, main .s4-list-item .s4-checkbox';
    for (const k of [0, 1]) if ((await page.evaluate(targets, [TICK, 0])) && await page.evaluate((s) => document.querySelectorAll(s).length, TICK)) { await page.evaluate(([s, k]) => { document.querySelectorAll('[data-use]').forEach((e) => e.removeAttribute('data-use')); const e = [...document.querySelectorAll(s)].filter((e) => e.checkVisibility({ visibilityProperty: true }))[k]; if (e) e.setAttribute('data-use', 0); }, [TICK, k]); if (await page.locator('[data-use="0"]').count()) await step(`tick row ${k + 1}`, () => hit(0)); }
    if (await page.evaluate((s) => [...document.querySelectorAll(s)].some((e) => e.querySelector(':checked')), TICK)) { await step('untick with Escape', () => key('Escape')); if (await page.evaluate((s) => [...document.querySelectorAll(s)].some((e) => e.querySelector(':checked')), TICK)) { for (let n = 0; n < 2; n++) if ((await list('main tbody .s4-checkbox:has(:checked), main .s4-list-item .s4-checkbox:has(:checked)', 1)).length) await step('untick', () => hit(0)); } }
    /* a chip on and off */
    if ((await list('main .s4-chip-set .s4-chip[aria-pressed="false"]', 1)).length) { const c = await page.evaluate(() => { const e = document.querySelector('[data-use="0"]'); const on = e.parentElement.querySelector('.s4-chip[aria-pressed="true"]'); return { view: e.dataset.view || null, back: on ? on.textContent.trim() : null }; }); await step('chip on', () => hit(0)); const s = c.back ? `main .s4-chip-set .s4-chip` : 'main .s4-chip-set .s4-chip[aria-pressed="true"]', l = await list(s, 12), i = c.back ? l.findIndex((x) => x.startsWith(c.back.slice(0, 20))) : 0; if (l.length && i >= 0) await step('chip off', () => hit(i)); }
    /* down a long way with the wheel, and back */
    const wheel = async (dy) => { await page.mouse.move(width / 2 + 40, 480); for (let n = 0; n < 6; n++) { await page.mouse.wheel(0, dy); await Q.frame(page, 2); } };
    await step('scroll down', () => wheel(500), false); await step('scroll up', () => wheel(-900), false);
    /* a smaller window and back */
    for (const [w, h] of width < 600 ? [[390, 480], [320, 640], [390, 844]] : [[1280, 500], [900, 860], [700, 620], [1280, 860]]) await step(`window ${w}x${h}`, () => page.setViewportSize({ width: w, height: h }), false);
    /* the same place, nothing open, its messages gone: what is there now */
    if (await page.evaluate(() => location.href) !== home) { const l = await list(NAV, 5); if (l.length) await step(`go to ${l[0]}`, () => hit(0)); }
    await page.evaluate(() => { document.querySelectorAll('[data-use]').forEach((e) => e.removeAttribute('data-use')); });
    await page.mouse.move(2, 2); await page.waitForFunction(() => ![...document.querySelectorAll('.s4-snackbar, .s4-tooltip')].some((e) => e.checkVisibility()), null, { timeout: 12000 }).catch(() => {});
    await Q.quiet(page); await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage');
    const m = await cdp.send('Memory.getDOMCounters'); counts.push([m.nodes, m.jsEventListeners]);
  }
  const first = counts[1], end = counts[counts.length - 1];
  if (first) for (const [i, what] of [[0, 'nodes'], [1, 'listeners']]) { const rises = counts.slice(2).every((c, n) => c[i] > counts[n + 1][i]); if (rises && end[i] > first[i] * 1.02 + 40) wrong.set(`grows: ${what} ${counts.map((c) => c[i]).join(', ')} after each round`, ROUNDS); }
  await ctx.close();
  const steps = Object.values(did).reduce((a, b) => a + b, 0);
  console.log(`${wrong.size ? '✗' : '✓'} ${at}: ${steps} steps in ${ROUNDS} rounds, ${((Date.now() - t0) / 1000).toFixed(0)}s (${Object.entries(did).map(([k, v]) => `${k} ${v}`).join(', ')}); nodes ${counts.map((c) => c[0]).join(', ')}, listeners ${counts.map((c) => c[1]).join(', ')}`);
  for (const [k, r] of wrong) { const known = KNOWN.find((x) => x[0].test(`${at}: ${k}`)); if (known) known.seen = true; else failures.push(`${at}: ${k}`); console.log(`    ${known ? `(known: ${known[1]}) ` : ''}${k} (round ${r})`); }
  if (steps < 12 * ROUNDS) { failures.push(`${at}: only ${steps} steps`); console.log(`    only ${steps} steps: the test no longer finds what to press`); }
}
const jobs = WIDTHS.flatMap((w) => PAGES.map((p) => [p, w])); let next = 0;
await Promise.all(Array.from({ length: Math.min(+process.env.S4_JOBS || 4, jobs.length) }, async () => { while (next < jobs.length) { const [p, w] = jobs[next++]; await use(p, w); } }));
if (!args.only && !args.width) for (const k of KNOWN) if (!k.seen) failures.push(`"${k[1]}" no longer happens: take it out of KNOWN in tests/use.mjs`);
await browser.close(); server.close();
if (failures.length) console.error('\n' + failures.join('\n'));
if (failures.length) { console.error(`\n${failures.length} problem(s) after using the app`); process.exit(1); }
console.log('\nuse: ok');
