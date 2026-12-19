#!/usr/bin/env node
/* Fit to the box and color from a picture (decisions 0109 and 0108), in Chromium.
   Fit (components/fit/fit.html, the same card, stats, list and details in a 280, a 480 and an 800 wide pane):
   1. at 1280 each piece lays itself out by its box: the narrow card stacks its picture over its words, the medium and wide
      cards put it beside them; data-wide-only lines show only in the wide box; details take two columns only there; stats sit
      side by side in the medium and wide box; the list's gaps are tighter in the narrow box than in the wide one;
   2. at 390 every box is narrow: everything that is not data-wide-only shows, stacked, and nothing scrolls sideways;
   3. right-to-left: the medium card's picture is at its right (start);
   4. the shell keeps its window: in the Showcase at 1280 the rail shows and the nav bar does not, at 390 the other way round.
   Color from a picture (components/image-color/image-color.html):
   5. each drawn picture gets one to three suggestions, #rrggbb and named in words, and nothing is themed until a tap; a tap
      themes the page with that seed (data-accent on <html>);
   6. a picture another site does not allow reading resolves to [] and calls fail('cors'), from a URL and from an <img>; a
      broken URL fails 'load'; nothing throws.
   Usage: node tests/fit.mjs */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import * as Q from '../skill/orion/scripts/quiet.mjs';   /* waits on the page's own state, not fixed sleeps (issue #30) */

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer((req, res) => {
  const file = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port, ORIGIN = 'http://127.0.0.1:' + PORT, OTHER = 'http://localhost:' + PORT;   /* another origin, same files */
let fails = 0;
const expect = (ok, what, got) => { console.log(`  ${ok ? 'ok' : 'FAIL'}  ${what}${ok ? '' : '  got: ' + JSON.stringify(got).slice(0, 400)}`); if (!ok) fails++; };
const browser = await pw.chromium.launch();

const measure = (p) => p.evaluate(() => {
  const r = (e) => e && e.getBoundingClientRect(), shown = (e) => !!e && e.getClientRects().length > 0;
  const out = {};
  for (const box of document.querySelectorAll('[data-box]')) {
    const card = box.querySelector('.s4-card'), media = r(card.querySelector('.s4-card-media')), body = r(card.querySelector('.s4-card-body'));
    const stats = [...box.querySelectorAll('.s4-stat')].map(r), rows = [...box.querySelectorAll('.s4-dl-row')].filter(shown).map(r);
    const item = box.querySelector('.s4-list-item');
    out[box.dataset.box] = {
      width: Math.round(r(box).width),
      stacked: media.bottom <= body.top + 1, beside: Math.abs(media.top - body.top) < 2 && (media.right <= body.left + 1 || media.left >= body.right - 1), mediaStart: getComputedStyle(card).direction === 'rtl' ? media.right > body.right : media.left < body.left,
      wide: [...box.querySelectorAll('[data-wide-only]')].map(shown),
      dlCols: new Set(rows.map((x) => Math.round(x.left))).size, statsRow: stats.length === 2 && Math.abs(stats[0].top - stats[1].top) < 2,
      gap: parseFloat(getComputedStyle(item).columnGap),
      hidden: [...box.querySelectorAll('.s4-card-title, .s4-card-supporting:not([data-wide-only]), .s4-card-actions, .s4-stat, .s4-list-item, .s4-dl-row:not([data-wide-only])')].filter((e) => !shown(e)).length,
    };
  }
  out.sideways = document.documentElement.scrollWidth > innerWidth;
  return out;
});

/* 1 */
{
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await Q.arm(p); await p.goto(ORIGIN + '/components/fit/fit.html'); await Q.ready(p);
  const m = await measure(p);
  console.log('fit at 1280 (boxes ' + ['narrow', 'medium', 'wide'].map((k) => m[k].width).join(', ') + ')');
  expect(m.narrow.width === 280 && m.medium.width === 480 && m.wide.width === 800, 'the boxes are 280, 480 and 800 wide', m);
  expect(m.narrow.stacked && !m.narrow.beside, 'a narrow card stacks its picture above its words', m.narrow);
  expect(m.medium.beside && m.wide.beside, 'a medium and a wide card put the picture beside the words', [m.medium, m.wide]);
  expect(m.narrow.wide.every((x) => !x) && m.medium.wide.every((x) => !x) && m.wide.wide.every((x) => x), 'data-wide-only shows only in the wide box', [m.narrow.wide, m.medium.wide, m.wide.wide]);
  expect(m.narrow.dlCols === 1 && m.medium.dlCols === 1 && m.wide.dlCols === 2, 'details take two columns only in the wide box', [m.narrow.dlCols, m.medium.dlCols, m.wide.dlCols]);
  expect(m.medium.statsRow && m.wide.statsRow, 'stats sit side by side in the medium and wide box', [m.medium.statsRow, m.wide.statsRow]);
  expect(m.narrow.gap < m.wide.gap, 'the list is tighter in the narrow box than in the wide one', [m.narrow.gap, m.wide.gap]);
  expect(['narrow', 'medium', 'wide'].every((k) => m[k].hidden === 0), 'nothing but data-wide-only is ever hidden', m);
  expect(!errs.length, 'no page errors', errs);
}
/* 2 and 3 */
{
  const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })).newPage();
  await Q.arm(p); await p.goto(ORIGIN + '/components/fit/fit.html'); await Q.ready(p);
  const m = await measure(p);
  console.log('fit at 390');
  expect(['narrow', 'medium', 'wide'].every((k) => m[k].stacked && m[k].wide.every((x) => !x) && m[k].dlCols === 1 && m[k].hidden === 0), 'every box is narrow on a phone: stacked, everything shown but the extras', m);
  expect(!m.sideways, 'nothing scrolls sideways', m.sideways);
  const q = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })).newPage();
  await Q.arm(q); await q.goto(ORIGIN + '/components/fit/fit.html'); await q.evaluate(() => document.documentElement.setAttribute('dir', 'rtl')); await Q.quiet(q);
  const r = await measure(q);
  console.log('fit right-to-left');
  expect(r.medium.beside && r.medium.mediaStart, 'the medium card\'s picture sits at its start (the right)', r.medium);
}
/* 4 */
{
  console.log('the shell keeps its window');
  for (const [w, rail] of [[1280, true], [390, false]]) {
    const p = await (await browser.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' })).newPage();
    await Q.arm(p); await p.goto(ORIGIN + '/demo/index.html'); await Q.ready(p);
    const s = await p.evaluate(() => ({ rail: !!document.querySelector('.s4-app > .s4-nav-rail')?.getClientRects().length, bar: !!document.querySelector('.s4-app > .s4-nav-bar')?.getClientRects().length }));
    expect(s.rail === rail && s.bar === !rail, `at ${w} the ${rail ? 'rail' : 'nav bar'} shows`, s);
  }
}
/* 5 and 6 */
{
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await Q.arm(p); await p.goto(ORIGIN + '/components/image-color/image-color.html');
  await p.waitForFunction(() => document.querySelectorAll('[data-pic] .s4-swatch').length >= 3, null, { timeout: 15000 }).catch(() => {});
  await Q.quiet(p);
  const s = await p.evaluate(() => ({ groups: [...document.querySelectorAll('[data-pic] .s4-swatches')].map((g) => [...g.querySelectorAll('.s4-swatch')].map((b) => [b.dataset.seed, b.getAttribute('aria-label')])), accent: S4.theme().seed }));
  console.log('color from a picture');
  expect(s.groups.length === 3 && s.groups.every((g) => g.length >= 1 && g.length <= 3 && g.every(([seed, name]) => /^#[0-9a-f]{6}$/.test(seed) && /^[A-Z][a-z]+( [A-Z][a-z]+)*( \d)?$/.test(name))), 'each picture suggests one to three colors, #rrggbb and named in words', s.groups);
  expect(s.groups.every((g) => new Set(g.map((x) => x[0])).size === g.length), 'the suggestions of a picture differ', s.groups);
  expect(!s.accent, 'nothing is themed until a tap', s.accent);
  await p.click('[data-pic="reef"] .s4-swatch >> nth=0'); await Q.quiet(p);
  const seed = await p.evaluate(() => [S4.theme().seed, document.querySelector('[data-pic="reef"] .s4-swatch').dataset.seed]);
  expect(seed[0] && seed[0].toLowerCase() === seed[1], 'a tap themes the page with that seed', seed);
  const r = await p.evaluate(async ([other, here]) => {
    const got = {};
    const run = async (k, src) => { got[k] = { reason: null }; got[k].list = await S4.theme.fromImage(src, { fail: (why, msg) => { got[k].reason = why; got[k].msg = msg; } }); };
    await run('url', other + '/components/image-color/reef.svg');
    const img = new Image(); img.src = other + '/components/image-color/reef.svg'; await new Promise((ok) => { img.onload = ok; img.onerror = ok; });
    await run('img', img);
    await run('broken', here + '/components/image-color/none.png');
    return got;
  }, [OTHER, ORIGIN]);
  expect(r.url.list.length === 0 && r.url.reason === 'cors' && r.url.msg, 'another site\'s picture by URL resolves to [] and fails cors', r.url);
  expect(r.img.list.length === 0 && r.img.reason === 'cors', 'another site\'s <img> (a tainted canvas) fails cors', r.img);
  expect(r.broken.list.length === 0 && r.broken.reason === 'load', 'a broken URL fails load', r.broken);
  expect(!errs.length, 'no page errors', errs);
}
await browser.close(); server.close();
if (fails) { console.error(`${fails} check(s) failed.`); process.exit(1); }
console.log('Fit to the box and color from a picture: all checks pass.');
