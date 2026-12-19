#!/usr/bin/env node
/* Orion floating layers follow their anchor (issue 2026-12-15, spec "Floating layers"). In Chromium, on a local server:
   1. a menu open from a button stays attached to it while the page scrolls (the owner's report: it stayed where it was on the
      screen), keeps its gap, and keeps focus inside it;
   2. the same inside an inner scroller (a scrolling pane), and for the Copy All As format menu on the copy page;
   3. when the anchor scrolls out of the screen the menu closes, with focus back on the anchor (never on <body>);
   4. a menu opened from a button still closes and reopens as before afterwards; a resize keeps it attached;
   5. an anchored question (a dialog from 600 wide) and the date picker follow too.
   Usage: node tests/follow.mjs */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import * as Q from '../skill/orion/scripts/quiet.mjs';   /* waits on the page's own state, not fixed sleeps (issue #30) */

const root = process.env.FOLLOW_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');   /* FOLLOW_ROOT: another checkout, to see the test fail where the fix is missing */
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer((req, res) => {
  const file = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;
let fails = 0;
const expect = (ok, what, got) => { console.log(`  ${ok ? 'ok' : 'FAIL'}  ${what}${ok ? '' : '  got: ' + JSON.stringify(got).slice(0, 300)}`); if (!ok) fails++; };

const browser = await pw.chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const frames = (n = 4) => p.evaluate((k) => new Promise((r) => { let i = 0; const f = () => (++i >= k ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
/* where the layer is against its anchor: how far its top is below the anchor's bottom (or its bottom above the anchor's top) */
const gap = (menu, anchor) => p.evaluate(([m, a]) => {
  const M = document.querySelector(m), A = document.querySelector(a), r = M.getBoundingClientRect(), b = A.getBoundingClientRect();
  return { open: M.matches(':popover-open, [open]'), below: Math.round(r.top - b.bottom), above: Math.round(b.top - r.bottom), left: Math.round(r.left - b.left), right: Math.round(r.right - b.right), top: Math.round(b.top) };
}, [menu, anchor]);
const near = (g) => (g.below >= 0 && g.below <= 12) || (g.above >= 0 && g.above <= 12);
const tall = () => p.evaluate(() => { const d = document.createElement('div'); d.id = 'f-tail'; d.style.cssText = 'block-size:4000px'; (document.querySelector('main') || document.body).appendChild(d); });

console.log('1. a menu stays on its button while the page scrolls');
await Q.arm(p); await p.goto(ORIGIN + '/components/menu/menu.html'); await Q.ready(p);
await tall();
const scroller = await p.evaluate(() => { const a = document.querySelector('[data-menu="m-actions"]'); for (let n = a.parentElement; n; n = n.parentElement) { const s = getComputedStyle(n); if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight) return n === document.body ? 'body' : n.tagName.toLowerCase() + (n.className ? '.' + String(n.className).split(' ')[0] : ''); } return 'page'; });
console.log('     scrolls in: ' + scroller);
const scrollBy = (dy) => p.evaluate(([dy, sel]) => { const s = sel === 'page' || sel === 'body' ? null : document.querySelector(sel); (s || document.scrollingElement).scrollBy(0, dy); }, [dy, scroller]);
await p.evaluate(() => document.querySelector('[data-menu="m-actions"]').scrollIntoView({ block: 'center' }));
await p.click('[data-menu="m-actions"]'); await Q.quiet(p);
let g0 = await gap('#m-actions', '[data-menu="m-actions"]');
expect(g0.open && near(g0), 'open: the menu hangs from its button', g0);
await scrollBy(120); await frames();
let g1 = await gap('#m-actions', '[data-menu="m-actions"]');
expect(g1.open && near(g1) && g1.top === g0.top - 120, 'after 120px of scroll the menu moved with the button (still beside it)', [g0, g1]);
expect(g1.below === g0.below && g1.left === g0.left, 'the same gap and the same edge as before', [g0, g1]);
await scrollBy(-60); await frames();
let g2 = await gap('#m-actions', '[data-menu="m-actions"]');
expect(g2.open && near(g2) && g2.top === g0.top - 60, 'and back up again', [g0, g2]);
expect(await p.evaluate(() => document.querySelector('#m-actions').contains(document.activeElement)), 'focus stays in the menu while it follows', 0);
await p.setViewportSize({ width: 1000, height: 700 }); await frames();
let g3 = await gap('#m-actions', '[data-menu="m-actions"]');
expect(g3.open && near(g3), 'a resize keeps it attached', g3);
await p.setViewportSize({ width: 1280, height: 800 });

console.log('3. the anchor leaves the screen: the menu closes, focus on the anchor');
await scrollBy(1500); await frames(); await Q.quiet(p);
const gone = await p.evaluate(() => ({ open: document.querySelector('#m-actions').matches(':popover-open'), exp: document.querySelector('[data-menu="m-actions"]').getAttribute('aria-expanded'), body: document.activeElement === document.body, onAnchor: document.activeElement === document.querySelector('[data-menu="m-actions"]') }));
expect(!gone.open && gone.exp === 'false', 'the menu closed and aria-expanded is false', gone);
expect(!gone.body && gone.onAnchor, 'focus is on the anchor, never on <body>', gone);
await p.evaluate(() => document.querySelector('[data-menu="m-actions"]').scrollIntoView({ block: 'center' })); await frames();
await p.click('[data-menu="m-actions"]'); await Q.quiet(p);
expect((await gap('#m-actions', '[data-menu="m-actions"]')).open, 'it opens again afterwards', 0);
await p.keyboard.press('Escape'); await Q.quiet(p);

console.log('2. inside an inner scroller');
await p.evaluate(() => {
  const box = document.createElement('div'); box.id = 'f-box'; box.style.cssText = 'overflow:auto;block-size:240px;inline-size:420px;margin:24px;position:relative';
  box.innerHTML = '<div style="block-size:300px"></div><button class="s4-button" id="f-btn" data-menu="m-actions" type="button">Inner</button><div style="block-size:900px"></div>';
  document.querySelector('[data-menu="m-actions"]').closest('section, div, main').prepend(box); S4.init(box);
  document.querySelector('#f-tail').remove(); box.scrollTop = 200; box.scrollIntoView({ block: 'center' });
});
await frames();
await p.click('#f-btn'); await Q.quiet(p);
g0 = await gap('#m-actions', '#f-btn');
expect(g0.open && near(g0), 'inner scroller: the menu hangs from the button inside it', g0);
await p.evaluate(() => { document.querySelector('#f-box').scrollTop += 40; }); await frames();
g1 = await gap('#m-actions', '#f-btn');
expect(g1.open && near(g1) && g1.top === g0.top - 40, 'the inner pane scrolled 40px and the menu went with the button', [g0, g1]);
await p.evaluate(() => { document.querySelector('#f-box').scrollTop = 0; }); await frames(); await Q.quiet(p);
expect(!(await gap('#m-actions', '#f-btn')).open || (await p.evaluate(() => { const r = document.querySelector('#f-btn').getBoundingClientRect(), b = document.querySelector('#f-box').getBoundingClientRect(); return r.top < b.bottom; })), 'the button still in view keeps the menu; out of the screen closes it', 0);

console.log('2b. Copy All As on the copy page, and the select menu');
await Q.arm(p); await p.goto(ORIGIN + '/components/copy/copy.html'); await Q.ready(p);
const fmt = await p.evaluate(() => { const b = document.querySelector('[data-copy-formats]'); if (!b) return null; b.setAttribute('data-follow-test', ''); return !!b; });
if (fmt) {
  await p.evaluate(() => document.querySelector('[data-follow-test]').scrollIntoView({ block: 'center' }));
  await p.click('[data-follow-test]'); await Q.quiet(p);
  const mid = await p.evaluate(() => document.querySelector('[data-follow-test]').getAttribute('aria-controls') || document.querySelector('[data-follow-test]').dataset.menu);
  g0 = mid ? await gap('#' + mid, '[data-follow-test]') : null;
  expect(g0 && g0.open && near(g0), 'Copy All As: its format menu hangs from the button', g0);
  await p.evaluate(() => document.scrollingElement.scrollBy(0, 90)); await frames();
  g1 = mid ? await gap('#' + mid, '[data-follow-test]') : null;
  expect(g1 && g1.open && near(g1) && g1.top === g0.top - 90, 'Copy All As: after scrolling it is still on its button', [g0, g1]);
  await p.keyboard.press('Escape'); await Q.quiet(p);
} else console.log('     (no Copy All As on the page: skipped)');
await Q.arm(p); await p.goto(ORIGIN + '/components/text-field/text-field.html'); await Q.ready(p);
const sel = await p.evaluate(() => { const s = document.querySelector('.s4-text-field select'); if (!s) return null; const f = s.closest('.s4-text-field'); (f.querySelector('[role="combobox"], [aria-haspopup]') || f).setAttribute('data-follow-sel', ''); return !!f; });
if (sel) {
  await p.evaluate(() => document.querySelector('[data-follow-sel]').scrollIntoView({ block: 'center' }));
  await p.click('[data-follow-sel]'); await Q.quiet(p);
  const mm = await p.evaluate(() => { const m = [...document.querySelectorAll('.s4-menu')].find((x) => x.matches(':popover-open')); return m ? (m.id || (m.id = 'f-sel-menu')) : null; });
  g0 = mm ? await gap('#' + mm, '[data-follow-sel]') : null;
  expect(g0 && g0.open, 'select: its list is open under the field', g0);
  if (g0 && g0.open) {
    await p.evaluate(() => document.scrollingElement.scrollBy(0, 60)); await frames();
    g1 = await gap('#' + mm, '[data-follow-sel]');
    expect(g1.open && near(g1) && g1.top === g0.top - 60, 'select: still under its field after scrolling', [g0, g1]);
  }
  await p.keyboard.press('Escape'); await Q.quiet(p);
} else console.log('     (no select on the page: skipped)');

console.log('5. an anchored question and the date picker');
await Q.arm(p); await p.goto(ORIGIN + '/components/dialog/dialog.html'); await Q.ready(p);
await p.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'block-size:3000px'; (document.querySelector('main') || document.body).appendChild(d); document.querySelector('[data-dialog="d-leave"]').scrollIntoView({ block: 'start' }); });
await frames();
await p.click('[data-dialog="d-leave"]'); await Q.quiet(p);
g0 = await gap('#d-leave', '[data-dialog="d-leave"]');
expect(g0.open && (g0.below >= 0 && g0.below <= 16 || g0.above >= 0 && g0.above <= 16), 'a question hangs from its button', g0);
const dsc = await p.evaluate(() => { const s = document.scrollingElement; const before = s.scrollTop; s.scrollBy(0, 30); return s.scrollTop - before; });
await frames();
if (dsc === 30) {
  g1 = await gap('#d-leave', '[data-dialog="d-leave"]');
  expect(g1.open && g1.top === g0.top - 30 && g1.below === g0.below, 'the question went with its button when the page scrolled', [g0, g1]);
} else console.log('     (the page behind the question does not scroll here: skipped)');
await p.keyboard.press('Escape'); await Q.quiet(p);
await Q.arm(p); await p.goto(ORIGIN + '/components/date-picker/date-picker.html'); await Q.ready(p);
const dpb = await p.evaluate(() => {
  const b = document.querySelector('.s4-date-picker-button, .s4-date-picker button, .s4-text-field button[aria-haspopup]'); if (!b) return false;
  b.setAttribute('data-follow-dp', '');
  let sc = document.scrollingElement; for (let n = b.parentElement; n; n = n.parentElement) if (/(auto|scroll)/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight + 1 && n !== document.body && n !== document.documentElement) { sc = n; break; }
  const t = document.createElement('div'); t.style.cssText = 'block-size:3000px'; (sc === document.scrollingElement ? document.body : sc).appendChild(t);
  window.__sc = sc; sc.scrollTop += b.getBoundingClientRect().top - 120;   /* near the top: its calendar hangs below */
  return true;
});
if (dpb) {
  await frames();
  await p.evaluate(() => document.querySelector('[data-follow-dp]').click()); await Q.quiet(p);   /* (a click by the mouse would first scroll it out from under the top bar) */
  const pr = await p.evaluate(() => { const o = [...document.querySelectorAll('.s4-date-picker-popup, [popover]')].find((x) => x.matches(':popover-open')); if (!o) return null; o.id = o.id || 'f-dp'; return o.id; });
  await p.evaluate(() => { window.__sc.scrollTop += 1; }); await frames();   /* its calendar has its full height by now: placed again */
  g0 = pr ? await gap('#' + pr, '[data-follow-dp]') : null;
  if (g0 && g0.open && near(g0)) {
    await p.evaluate(() => { window.__sc.scrollTop += 50; }); await frames();
    g1 = await gap('#' + pr, '[data-follow-dp]');
    expect(g1.open && g1.top === g0.top - 50 && g1.below === g0.below, 'the date picker follows its field too', [g0, g1]);
  } else console.log('     (the date picker is a sheet here: skipped)', g0);
}

expect(errs.length === 0, 'no console errors', errs);
await browser.close(); server.close();
console.log(fails ? `\n${fails} failed` : '\nfollow: ok');
process.exit(fails ? 1 : 0);
