#!/usr/bin/env node
/* Orion navigation test (round 151, decision 0141, GitHub #50 and #51): the last call wins. An app shell is driven by
   random sequences of real mouse clicks on the navigation, S4.app.go, S4.pages.open (also in the same tick as go), the bar's
   Back, S4.pages.back and the browser's Back, 0 to 300 ms apart (half of them under 60 ms, where a change is still running),
   with and without reduced motion, on a wide window (rail), in a desktop app shell (data-window) and on a phone (bar). Once
   it settles:
     one screen   exactly one view or page shows, at rest (nothing faded, nothing still cut to its box)
     agree        the highlight, the address and the bar's title name that screen, Back shows only on a page
     last call    after a click, go or open that nothing followed, that is the screen on show
     focus        is on something that shows, never on <body>
     repair       a click on the highlighted item shows its view, also when a script had put another one on screen
   The named cases come first (the steps of the two issues), then the random ones; a failure prints its seed and its steps.
   Usage: node tests/navigate.mjs [--browser=chromium|webkit|firefox] [--runs=36] [--base=1510 (the first seed)] [--seed=N (that one only)] [--root=dir] */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';

const arg = (n, d) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).split('=')[1];
const root = arg('root', '') ? resolve(arg('root')) : join(dirname(fileURLToPath(import.meta.url)), '..');   /* --root: the same steps on another copy of Orion */
const browserName = arg('browser', 'chromium'), RUNS = +arg('runs', 36), ONE = arg('seed', '');
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }

const item = (v, on) => `<a class="s4-nav-item" href="#${v}" data-view="${v}"${on ? ' aria-current="page"' : ''}><span class="s4-nav-indicator"><span class="s4-icon" data-icon="home"></span></span><span class="s4-nav-label">${v[0].toUpperCase() + v.slice(1)}</span></a>`;
const view = (v, t, on) => `<section class="s4-view" data-view="${v}" data-title="${t}"${on ? '' : ' hidden'}><p>${t} <button class="s4-button" data-page-open="a" data-page-id="in-${v}">Open</button></p><div style="block-size: 1200px"></div></section>`;
const HTML = (win) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Navigation</title><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/components/orion.css"></head><body>
<div class="s4-app"${win ? ' data-window' : ''}><nav class="s4-nav-rail" aria-label="Main"><div class="s4-nav-rail-items">${['one', 'two', 'three'].map((v, i) => item(v, !i)).join('')}</div></nav>
<div class="s4-app-body"><header class="s4-top-app-bar"><div class="s4-app-bar-title-group"><h1 class="s4-app-bar-title">One</h1></div></header>
<main class="s4-content">${view('one', 'One', true)}${view('two', 'Two')}${view('three', 'Three')}${view('extra', 'Extra')}
<section class="s4-subpage" data-page="a" data-title="Page A" hidden><p>A</p></section><section class="s4-subpage" data-page="b" data-title="Page B" hidden><p>B</p></section></main></div>
<nav class="s4-nav-bar" aria-label="Main">${['one', 'two', 'three'].map((v, i) => item(v, !i)).join('')}</nav></div>
<script src="/components/assets/icons.js"></script><script src="/components/orion.js"></script></body></html>`;
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/app.html' || path === '/window.html') { res.writeHead(200, { 'content-type': MIME['.html'] }); return res.end(HTML(path === '/window.html')); }
  const file = join(root, path);
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;
const fails = [];
const browser = await pw[browserName].launch();

const SHELLS = [
  { name: 'rail', path: '/app.html', viewport: { width: 1280, height: 800 } },
  { name: 'window', path: '/window.html', viewport: { width: 1280, height: 800 } },
  { name: 'phone', path: '/app.html', viewport: { width: 390, height: 844 } },
];

/* what is on screen, and everything about it that does not agree */
const look = (page, want) => page.evaluate((want) => {
  const app = document.querySelector('.s4-app'), bad = [], q = (s) => [...app.querySelectorAll(s)], vis = q('.s4-view, .s4-subpage').filter((e) => !e.hidden);
  const nm = (e) => e.dataset.view || 'page ' + e.dataset.page + '/' + (e.dataset.pageId || '');
  const nav = q('.s4-nav-bar, .s4-nav-rail').map((n) => [...n.querySelectorAll('.s4-nav-item[aria-current="page"]')].map((x) => x.dataset.view).join('+')), title = app.querySelector('.s4-app-bar-title').textContent;
  const hash = decodeURIComponent(location.hash.slice(1)).split('/'), top = S4.pages.current(app), shown = vis.map(nm).join(' + ');
  if (vis.length !== 1) bad.push(`${vis.length} screens show (${shown})`);
  const s = vis[0], isPage = s && s.matches('.s4-subpage'), v = isPage ? hash[0] || 'one' : s && s.dataset.view;
  if (s) {
    if (title !== s.dataset.title) bad.push(`the title says ${title} on ${shown}`);
    if (!isPage && ((hash[0] || 'one') !== v || hash.length > 1)) bad.push(`the address says #${hash.join('/')} on ${shown}`);
    if (isPage && (hash[1] !== s.dataset.page || (hash[2] || '') !== (s.dataset.pageId || ''))) bad.push(`the address says #${hash.join('/')} on ${shown}`);
    if (isPage ? !top || 'page ' + top.name + '/' + top.id !== nm(s) : top) bad.push(`S4.pages.current says ${top ? top.name + '/' + top.id : 'none'} on ${shown}`);
    if (app.dataset.current !== v) bad.push(`the shell says data-current=${app.dataset.current} on ${shown}${isPage ? ' of ' + v : ''}`);
    if (v !== 'extra' && nav.some((x) => x !== v)) bad.push(`the highlight says ${nav.join(', ')} on ${shown}${isPage ? ' of ' + v : ''}`);
    if (+getComputedStyle(s).opacity !== 1 || getComputedStyle(s).transform !== 'none') bad.push('the screen is not at rest');
  }
  const k = app.querySelector('.s4-app-bar-back');
  if (!!isPage !== !!(k && !k.hidden)) bad.push('Back ' + (isPage ? 'is missing' : 'shows on a view'));
  for (const e of q('.s4-app-bar-title, .s4-app-bar-title-group, .s4-nav-bar, .s4-app-bar-back')) if (e.getClientRects().length && +getComputedStyle(e).opacity !== 1) bad.push(e.className + ' is faded');
  if (app.querySelector('[data-s4-switching]')) bad.push('a box is still cut for the change');
  const a = document.activeElement;
  if (!a || a === document.body || a.closest('[hidden]') || !a.getClientRects().length) bad.push('the focus is on ' + (!a || a === document.body ? 'the body' : 'something that does not show'));
  if (want && shown !== want) bad.push(`the last call asked for ${want}, ${shown} shows`);
  return bad;
}, want);

const go = { /* each step returns the screen it asks for, or null (Back: wherever it lands, all must agree) */
  async click(page, v) { const p = await page.evaluate((v) => { const e = [...document.querySelectorAll('.s4-nav-item[data-view="' + v + '"]')].find((x) => x.getClientRects().length); const r = e && e.getBoundingClientRect(); return r && r.bottom <= innerHeight + 1 && r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null; }, v); if (!p) return undefined; await page.mouse.click(...p); return v; },
  async go(page, v) { await page.evaluate((v) => S4.app.go(document.querySelector('.s4-app'), v), v); return v; },
  async open(page, n) { await page.evaluate((n) => S4.pages.open(document.querySelector('.s4-app'), n[0], { id: n[1] }), n); return `page ${n[0]}/${n[1]}`; },
  async goOpen(page, n) { await page.evaluate((n) => { const app = document.querySelector('.s4-app'); S4.app.go(app, n[2]); S4.pages.open(app, n[0], { id: n[1] }); }, n); return `page ${n[0]}/${n[1]}`; },
  async openGo(page, n) { await page.evaluate((n) => { const app = document.querySelector('.s4-app'); S4.pages.open(app, n[0], { id: n[1] }); S4.app.go(app, n[2]); }, n); return n[2]; },
  async back(page) { return await page.evaluate(() => { const app = document.querySelector('.s4-app'), on = S4.pages.depth(app); S4.pages.back(app); return on; }) ? null : undefined; },
  async barBack(page) { const p = await page.evaluate(() => { const r = document.querySelector('.s4-app-bar-back:not([hidden])')?.getBoundingClientRect(); return r && r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null; }); if (!p) return undefined; await page.mouse.click(...p); return null; },
  async browserBack(page) { const can = await page.evaluate(() => { const c = history.state !== null || location.hash.length > 1; if (c) history.back(); return c; }); return can ? null : undefined; },
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const at = (page, v) => page.evaluate((v) => [...document.querySelectorAll('.s4-view:not([hidden]), .s4-subpage:not([hidden])')].map((e) => e.dataset.view || e.dataset.page).join('+') === v, v);

async function run(label, shell, reduced, steps, jump) {
  const ctx = await browser.newContext({ viewport: shell.viewport, reducedMotion: reduced ? 'reduce' : 'no-preference' }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('about:blank'); await page.goto(ORIGIN + shell.path); await page.waitForFunction(() => window.S4 && document.querySelector('.s4-app-bar-title')); await wait(120);
  let want = null, done = [];
  for (const [op, a, gap] of steps) {
    const w = await go[op](page, a);
    if (w === undefined) continue;   /* nothing to click here */
    done.push(`${op}${a ? ' ' + [].concat(a).join('/') : ''} +${gap}`);
    want = w; await wait(gap);
  }
  if (!done.length) { want = await go.click(page, 'two'); done.push('click two'); }   /* a lone Back with nowhere to go */
  await wait(1000);
  const bad = page.url().startsWith(ORIGIN) ? await look(page, want) : ['left the app'];
  if (!bad.length) {   /* repair: the highlighted item, with a wrong screen put up by hand */
    await page.evaluate(() => { const app = document.querySelector('.s4-app'); S4.pages.reset(app); });
    const cur = await page.evaluate(() => document.querySelector('.s4-nav-item[aria-current="page"]').dataset.view);
    if (jump) await page.evaluate((cur) => document.querySelectorAll('.s4-view').forEach((v) => { v.hidden = v.dataset.view !== (cur === 'three' ? 'two' : 'three'); }), cur);
    if (await go.click(page, cur) && (await wait(700), true)) (await look(page, cur)).forEach((b) => bad.push(`after a click on the highlighted item, ${b}`));
  }
  errs.forEach((e) => bad.push('page error: ' + e));
  await ctx.close();
  console.log(`  ${bad.length ? '✗' : '✓'} ${label} (${shell.name}${reduced ? ', reduced motion' : ''})${bad.length ? ': ' + bad.join('; ') + '\n      ' + done.join(', ') : ''}`);
  if (bad.length) fails.push(label);
}

/* a small seeded generator, so a failure can be run again */
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function random(seed) {
  const r = rng(seed), pick = (l) => l[Math.floor(r() * l.length)], n = 2 + Math.floor(r() * 7), views = ['one', 'two', 'three', 'extra'], out = [];
  for (let i = 0; i < n; i++) {
    const op = pick(['click', 'click', 'click', 'click', 'go', 'go', 'open', 'open', 'goOpen', 'openGo', 'back', 'barBack', 'browserBack']), pg = [pick(['a', 'b']), pick(['1', '2']), pick(views)];
    const gap = pick([0, 0, 0, Math.floor(r() * 60), Math.floor(r() * 60), Math.floor(r() * 300), Math.floor(r() * 300)]);
    out.push([op, op === 'click' ? pick(views.slice(0, 3)) : op === 'go' ? pick(views) : /open/i.test(op) ? pg : null, gap]);
  }
  return [out, SHELLS[seed % 3], seed % 2 === 1, seed % 5 === 0];
}

const jobs = [];
if (ONE) jobs.push(() => run('seed ' + ONE, random(+ONE)[1], random(+ONE)[2], random(+ONE)[0], random(+ONE)[3]));
else {
  for (const reduced of [false, true]) {
    for (const gap of [0, 40, 80, 120, 200]) jobs.push(() => run(`#51: Two, then One ${gap} ms later`, SHELLS[0], reduced, [['click', 'two', gap], ['click', 'one', 0]]));
    jobs.push(() => run('#51: the last of many returns to the view being left', SHELLS[2], reduced, [['click', 'two', 30], ['click', 'three', 30], ['click', 'two', 30], ['click', 'one', 0]]));
    jobs.push(() => run('#50: go to a view, then open a page in the same tick', SHELLS[0], reduced, [['goOpen', ['a', '1', 'two'], 0]]));
    jobs.push(() => run('#50: the same from a page on another view', SHELLS[1], reduced, [['open', ['b', '9'], 600], ['goOpen', ['a', '1', 'two'], 0]]));
    jobs.push(() => run('#50: the same from a page on the same view', SHELLS[0], reduced, [['click', 'two', 600], ['open', ['b', '9'], 600], ['goOpen', ['a', '1', 'two'], 0]]));
    jobs.push(() => run('a page, then another item of it, then the browser Back', SHELLS[0], reduced, [['open', ['a', '1'], 500], ['open', ['a', '2'], 500], ['browserBack', null, 0]]));
    jobs.push(() => run('Back from a view to a page on another view', SHELLS[2], reduced, [['open', ['a', '1'], 500], ['go', 'two', 500], ['browserBack', null, 0]]));
    jobs.push(() => run('Back asked for, then a view in the same moment', SHELLS[0], reduced, [['open', ['a', '1'], 500], ['back', null, 0], ['go', 'three', 0]]));
  }
  const base = +arg('base', 1510);
  for (let i = 0; i < RUNS; i++) { const [s, sh, rm, j] = random(base + i); jobs.push(() => run('seed ' + (base + i), sh, rm, s, j)); }
}
/* a few at a time: each run is mostly waiting, and the gaps are the test, so not so many that they stretch */
const total = jobs.length;
await Promise.all([1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()(); }));
await browser.close(); server.close();
console.log(fails.length ? `\n${fails.length} of ${total} failed: ${fails.join(', ')}` : `\nNavigation: ${total} sequences, the last call wins and every part agrees.`);
process.exit(fails.length ? 1 : 0);
