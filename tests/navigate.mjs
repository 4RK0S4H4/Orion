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
     no dead step from a page one Back, or one click on the current destination, returns to its view, and Forward to the page,
                  also after two or three of its items in a row and a reload (GitHub #59)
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
  async items(page, n) { for (let i = 1; i <= n[1]; i++) { await page.evaluate((n) => S4.pages.open(document.querySelector('.s4-app'), n[0], { id: n[1] }), [n[0], String(i)]); await wait(n[2]); } return `page ${n[0]}/${n[1]}`; },   /* item after item on one page (GitHub #59) */
  async reload(page) { await page.reload(); await page.waitForFunction(() => window.S4 && document.querySelector('.s4-app-bar-title')); await wait(120); return null; },
  async forward(page) { const from = page.url(); await page.evaluate(() => history.forward()); await wait(60); return page.url() === from ? undefined : null; },
  async goOpen(page, n) { await page.evaluate((n) => { const app = document.querySelector('.s4-app'); S4.app.go(app, n[2]); S4.pages.open(app, n[0], { id: n[1] }); }, n); return `page ${n[0]}/${n[1]}`; },
  async openGo(page, n) { await page.evaluate((n) => { const app = document.querySelector('.s4-app'); S4.pages.open(app, n[0], { id: n[1] }); S4.app.go(app, n[2]); }, n); return n[2]; },
  async back(page) { return await page.evaluate(() => { const app = document.querySelector('.s4-app'), on = S4.pages.depth(app); S4.pages.back(app); return on; }) ? null : undefined; },
  async barBack(page) { const p = await page.evaluate(() => { const r = document.querySelector('.s4-app-bar-back:not([hidden])')?.getBoundingClientRect(); return r && r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null; }); if (!p) return undefined; await page.mouse.click(...p); return null; },
  async browserBack(page) { const can = await page.evaluate(() => { const c = history.state !== null || location.hash.length > 1; if (c) history.back(); return c; }); return can ? null : undefined; },
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/* out of the page it ended on, with no dead step (GitHub #59): one Back leaves one level, to the page's own view from the first;
   Forward comes back to it; one click on the current destination (a phone has none on a page: S4.app.go) goes to the view */
/* depth: how many pages are open; after a reload the history's own count (up), which still holds a page under this one */
const where = (page, reloaded) => page.evaluate((reloaded) => { const app = document.querySelector('.s4-app'), top = S4.pages.current(app); return { page: top && `page ${top.name}/${top.id}`, depth: reloaded ? history.state?.up : S4.pages.depth(app), view: decodeURIComponent(location.hash.slice(1)).split('/')[0] }; }, reloaded);
async function leave(page, bad, reloaded) {
  const on = await where(page, reloaded); if (!on.page) return;
  const see = async (what, want) => { await wait(700); (await look(page, want)).forEach((b) => bad.push(`${what}, ${b}`)); };
  if (on.depth === 1) {
    await page.evaluate(() => history.back()); await see('after one Back', on.view);
    if (bad.length) return;
    await page.evaluate(() => history.forward()); await see('after Forward', on.page);
  }
  if (bad.length) return;
  if (await go.click(page, on.view) === undefined) await go.go(page, on.view);
  await see('after one click on the current destination', on.view);
}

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
  if (/^reload/.test(done[done.length - 1 - [...done].reverse().findIndex((d) => !/^(browserBack|forward)/.test(d))])) bad.splice(0, 9, ...bad.filter((b) => b !== 'the focus is on the body'));   /* a fresh load of a view has the browser's own focus */
  if (!bad.length) await leave(page, bad, done.some((d) => /^reload/.test(d)));
  if (!bad.length) {   /* repair: the highlighted item, with a wrong screen put up by hand */
    await page.evaluate(() => { const app = document.querySelector('.s4-app'); S4.pages.reset(app); });
    const cur = await page.evaluate(() => document.querySelector('.s4-nav-item[aria-current="page"]')?.dataset.view);   /* none after a reload on a view with no item */
    if (cur && jump) await page.evaluate((cur) => document.querySelectorAll('.s4-view').forEach((v) => { v.hidden = v.dataset.view !== (cur === 'three' ? 'two' : 'three'); }), cur);
    if (cur && await go.click(page, cur) && (await wait(700), true)) (await look(page, cur)).forEach((b) => bad.push(`after a click on the highlighted item, ${b}`));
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
    const op = pick(['click', 'click', 'click', 'click', 'go', 'go', 'open', 'open', 'items', 'items', 'reload', 'forward', 'goOpen', 'openGo', 'back', 'barBack', 'browserBack']), pg = [pick(['a', 'b']), pick(['1', '2']), pick(views)];
    const gap = pick([0, 0, 0, Math.floor(r() * 60), Math.floor(r() * 60), Math.floor(r() * 300), Math.floor(r() * 300)]);
    out.push([op, op === 'click' ? pick(views.slice(0, 3)) : op === 'go' ? pick(views) : op === 'items' ? [pg[0], 2 + Math.floor(r() * 2), pick([0, 40, 300])] : /open/i.test(op) ? pg : null, gap]);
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
  for (const shell of SHELLS) for (const n of [2, 3]) {
    jobs.push(() => run(`#59: ${n} items of a page in a row`, shell, false, [['go', 'two', 500], ['items', ['a', n, 400], 300]]));
    jobs.push(() => run(`#59: ${n} items in one go, a Back, a Forward`, shell, false, [['items', ['a', n, 0], 500], ['browserBack', null, 500], ['forward', null, 0]]));
    jobs.push(() => run(`#59: ${n} items, then a reload on the page`, shell, false, [['go', 'two', 500], ['items', ['a', n, 400], 300], ['reload', null, 0]]));
  }
  /* a page whose own detail is open (S4.pages.sub: a split on a phone) goes to another item: the detail closes, and no Back leaves a blank screen */
  jobs.push(async () => {
    const ctx = await browser.newContext({ viewport: SHELLS[2].viewport }), page = await ctx.newPage(), bad = [], label = '#59: another item while the page has a detail open';
    await page.goto(ORIGIN + SHELLS[2].path); await page.waitForFunction(() => window.S4 && document.querySelector('.s4-app-bar-title')); await wait(120);
    await go.open(page, ['a', '1']); await wait(500); await page.evaluate(() => { window.closes = 0; S4.pages.sub(document.querySelector('.s4-app'), { title: 'Detail', close: () => { closes++; } }); }); await wait(300);
    for (const [what, step, want] of [['the item', () => go.open(page, ['a', '2']), 'page a/2'], ['Back', () => page.goBack(), 'page a/1'], ['Back again', () => page.goBack(), 'one']]) { await step(); await wait(700); (await look(page, want)).forEach((b) => bad.push(`${what}: ${b}`)); }
    if (await page.evaluate(() => closes) !== 1) bad.push('the detail was not closed once');
    await ctx.close(); console.log(`  ${bad.length ? '✗' : '✓'} ${label}${bad.length ? ': ' + bad.join('; ') : ''}`); if (bad.length) fails.push(label);
  });
  /* every step of the browser's Back does something: from a page to its view, and from there to the view before */
  for (const reload of [false, true]) jobs.push(async () => {
    const ctx = await browser.newContext({ viewport: SHELLS[0].viewport }), page = await ctx.newPage(), bad = [], label = `#59: three items${reload ? ', a reload' : ''}, then Back and Back`;
    await page.goto(ORIGIN + SHELLS[0].path); await page.waitForFunction(() => window.S4 && document.querySelector('.s4-app-bar-title')); await wait(120);
    await go.go(page, 'three'); await wait(500); await go.go(page, 'two'); await wait(500); await go.items(page, ['a', 3, 400]); if (reload) await go.reload(page);
    for (const v of ['two', 'three']) { await page.goBack(); await wait(700); (await look(page, v)).forEach((b) => bad.push(b)); }
    await ctx.close(); console.log(`  ${bad.length ? '✗' : '✓'} ${label}${bad.length ? ': ' + bad.join('; ') : ''}`); if (bad.length) fails.push(label);
  });
  /* an app started on a deep link: an address without a # is the app's first view, not the one of the link */
  for (const start of ['', '#two']) jobs.push(async () => {
    const ctx = await browser.newContext({ viewport: SHELLS[0].viewport }), page = await ctx.newPage(), bad = [], label = `a ${start ? 'start' : 'reload'} on a page of another view, then Back to the address without a #`;
    await page.goto(ORIGIN + SHELLS[0].path + start); await page.waitForFunction(() => window.S4 && document.querySelector('.s4-app-bar-title')); await wait(120);
    if (start) { await page.evaluate(() => history.pushState(null, '', location.pathname)); await page.evaluate(() => { location.hash = 'three'; }); await wait(700); }
    else { await go.go(page, 'two'); await wait(500); await go.open(page, ['a', '1']); await wait(500); await go.reload(page); await page.goBack(); await wait(700); (await look(page, 'two')).forEach((b) => bad.push(b)); }
    await page.goBack(); await wait(700); (await look(page, 'one')).forEach((b) => bad.push(b));
    await ctx.close(); console.log(`  ${bad.length ? '✗' : '✓'} ${label}${bad.length ? ': ' + bad.join('; ') : ''}`); if (bad.length) fails.push(label);
  });
  /* go, open and Back answer (decision 0145): true once that screen can be used, false when it will not come. On a screen a finger
     uses the view comes a frame later, so both are run */
  for (const touch of [false, true]) jobs.push(async () => {
    const ctx = await browser.newContext({ viewport: SHELLS[touch ? 2 : 0].viewport, hasTouch: touch, ...(touch && browserName !== 'firefox' ? { isMobile: true } : {}) }), page = await ctx.newPage(), label = `go, open and Back answer once the screen can be used${touch ? ' (touch)' : ''}`;
    await page.goto(ORIGIN + SHELLS[0].path); await page.waitForFunction(() => window.S4 && document.querySelector('.s4-app-bar-title')); await wait(120);
    const bad = await page.evaluate(async () => {
      const app = document.querySelector('.s4-app'), out = [], $ = (s) => app.querySelector(s), on = () => [...app.querySelectorAll('.s4-view, .s4-subpage')].filter((e) => !e.hidden).map((e) => e.dataset.view || e.dataset.page).join('+');
      const ask = (p) => Promise.race([Promise.resolve(p).then((v) => [v, on(), $(':focus') && $(':focus').closest('.s4-view, .s4-subpage') ? 'in' : 'out']), new Promise((r) => setTimeout(r, 1500, ['no answer']))]);
      const want = async (what, p, answer, screen, focus) => { const r = await ask(p); if (!p || !p.then) out.push(what + ': not a promise'); else if (r[0] !== answer || r[1] !== screen || (focus && r[2] !== focus)) out.push(`${what}: ${r.join(', ')} for ${answer}, ${screen}`); };
      await want('go', S4.app.go(app, 'two'), true, 'two', 'in');
      await want('go to where you are', S4.app.go(app, 'two'), true, 'two');
      await want('go to no view', S4.app.go(app, 'nowhere'), false, 'two');
      let first = S4.app.go(app, 'one'), last = S4.app.go(app, 'three');
      await want('the last go', last, true, 'three'); await want('the one before it', first, false, 'three');
      await want('open', S4.pages.open(app, 'a', { id: '1' }), true, 'a', 'in');
      await want('Back', S4.pages.back(app), true, 'three', 'in');
      await want('Back with nowhere to go', S4.pages.back(app), false, 'three');
      first = S4.app.go(app, 'one'); last = S4.pages.open(app, 'b', { id: '2' });
      await want('go, then open at once', last, true, 'b'); await want('the go before it', first, false, 'b');
      await want('a go from the page to its view', S4.app.go(app, 'one'), true, 'one');
      await want('open again', S4.pages.open(app, 'a', { id: '3' }), true, 'a');
      first = S4.pages.back(app); last = S4.app.go(app, 'extra');
      await want('Back, then a go', last, true, 'extra'); await want('the Back before it', first, false, 'extra');
      app.addEventListener('s4-open', (e) => e.preventDefault(), { once: true });
      await want('a page that refuses', S4.pages.open(app, 'a', { id: 'none' }), false, 'extra');
      return out;
    });
    await ctx.close(); console.log(`  ${bad.length ? '✗' : '✓'} ${label}${bad.length ? ': ' + bad.join('; ') : ''}`); if (bad.length) fails.push(label);
  });
  const base = +arg('base', 1510);
  for (let i = 0; i < RUNS; i++) { const [s, sh, rm, j] = random(base + i); jobs.push(() => run('seed ' + (base + i), sh, rm, s, j)); }
}
/* a few at a time: each run is mostly waiting, and the gaps are the test, so not so many that they stretch */
const total = jobs.length;
await Promise.all([1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()(); }));
await browser.close(); server.close();
console.log(fails.length ? `\n${fails.length} of ${total} failed: ${fails.join(', ')}` : `\nNavigation: ${total} sequences, the last call wins and every part agrees.`);
process.exit(fails.length ? 1 : 0);
