#!/usr/bin/env node
/* Orion lean-bundle test (round 0060, decision 0069): a page that links orion.core.min.* plus its packs behaves exactly
   like the same page on the full bundle. For every page that links the lean files, at 390 dark and 1280 light, it is
   loaded twice: as written, and with the lean files swapped for orion.min.css/js (requests intercepted, so the page is
   untouched). Compared: page errors and console errors, the S4 runtime (every public name), the element count, and the
   computed style of every element (all properties), every drawn icon (icons-app.js against icons.js, issue 109, and no fetch of the
   full set at load), with motion reduced and random numbers seeded so the two runs can match.
   A difference names the first elements and properties that differ. Usage: node tests/lean.mjs [--browser=chromium] [--only=part-of-a-path] [--jobs=3] */
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import * as Q from '../skill/orion/scripts/quiet.mjs';   /* waits on the page's own state, not fixed sleeps (issue #30) */

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const browserName = (process.argv.find((a) => a.startsWith('--browser=')) || '--browser=chromium').split('=')[1];
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer((req, res) => {
  const file = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;

const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '--only=').split('=')[1];
const pages = ['demo/index.html'].concat(readdirSync(join(root, 'templates')).filter((f) => f.endsWith('.html')).map((f) => 'templates/' + f))
  .filter((p) => /orion\.core\.min\.css/.test(readFileSync(join(root, p), 'utf8')) && p.includes(ONLY));
const VIEWS = [
  { name: '390 dark', viewport: { width: 390, height: 844 }, colorScheme: 'dark', reducedMotion: 'reduce', isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
  { name: '1280 light', viewport: { width: 1280, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' },
];
const fullCss = readFileSync(join(root, 'components/orion.min.css')), fullJs = readFileSync(join(root, 'components/orion.min.js')), allIcons = readFileSync(join(root, 'components/assets/icons.js'));
const index = JSON.parse(readFileSync(join(root, 'components/packs.json'), 'utf8'));
const cssOf = (k) => (cssOf[k] ||= existsSync(join(root, `components/orion.${k}.min.css`)) ? readFileSync(join(root, `components/orion.${k}.min.css`), 'utf8') : '');
const SEED = () => { let a = 123456789; Math.random = () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; }; };

async function snapshot(page, url, full, spoil) {
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/preloaded using link preload/.test(m.text())) errs.push(m.type() + ': ' + m.text().slice(0, 160)); });
  await page.addInitScript(SEED);
  if (spoil) await page.route(/\/orion\.core\.min\.css/, (r) => r.fulfill({ body: cssOf('core') + spoil, contentType: 'text/css' }));
  if (full) {
    await page.route(/\/orion\.core\.min\.css/, (r) => r.fulfill({ body: fullCss, contentType: 'text/css' }));
    await page.route(/\/orion\.core\.min\.js/, (r) => r.fulfill({ body: fullJs, contentType: 'text/javascript' }));
    await page.route(/\/orion\.(?!core|tokens)[a-z]+\.min\.css/, (r) => r.fulfill({ body: '', contentType: 'text/css' }));
    await page.route(/\/orion\.(?!core|input)[a-z]+\.min\.js/, (r) => r.fulfill({ body: '', contentType: 'text/javascript' }));
    await page.route(/\/assets\/icons-app\.js/, (r) => r.fulfill({ body: allIcons, contentType: 'text/javascript' }));   /* the app icon pack (issue 109) against every set */
  }
  const fetched = []; page.on('request', (r) => fetched.push(new URL(r.url()).pathname));
  await Q.arm(page); await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready); await Q.quiet(page);
  /* read a page at rest: its height and widths the same for ten frames, and no scrollbar on its way (quiet() does not wait on
     a scrollbar's fade; a page that scrolls itself as it opens, the chat, shows its pill for --s4-motion-linger after, and
     --_s4-bar is a computed style like any other). Rounds 0060 to 0152 read a differing view a second time instead */
  const still = await Q.until(page, () => {
    const d = document.documentElement, now = [d.scrollHeight, d.clientWidth, ...[...document.querySelectorAll('main, main > *, .s4-app-bar-title')].map((e) => { const r = e.getBoundingClientRect(); return r.left + ',' + r.width + ',' + r.height; })].join();
    const w = window.__lean = window.__lean || {}; w.same = now === w.last ? w.same + 1 : 0; w.last = now;
    const bar = document.querySelector('[data-s4-scrolling]') || document.getAnimations().some((a) => a.transitionProperty === '--_s4-bar');
    return !bar && !(window.__s4quiet && window.__s4quiet.busy()) && w.same >= 10;
  }, undefined, 10000);
  /* one more whole layout first: after its first, Chromium may call a centred box's auto margins 0px though the box stands where it
     should (settings.html at 1280: 0px, then 11px once anything is laid out again), so two equal pages read as different (round 152) */
  await page.evaluate(() => { const b = document.body, had = b.hasAttribute('style'), w = b.style.inlineSize; b.style.inlineSize = 'calc(100% - 40px)'; void b.offsetWidth; b.style.inlineSize = w; if (!had) b.removeAttribute('style'); void b.offsetWidth; });
  const data = await page.evaluate(() => {
    const names = Object.keys(window.S4 || {}).sort();
    const els = [...document.querySelectorAll('body, body *')].filter((e) => !/^(SCRIPT|STYLE|LINK|META)$/.test(e.tagName));
    /* one string per element, the property names once: sent as objects, a page's million values took most of this test's time */
    const css0 = getComputedStyle(document.body), props = []; for (let k = 0; k < css0.length; k++) if (!/^(transition|animation|-webkit-locale)/.test(css0[k])) props.push(css0[k]);
    const rows = els.map((e) => { const cs = getComputedStyle(e); return props.map((p) => cs.getPropertyValue(p)).join('\u0001'); });
    const tags = els.map((e) => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''));
    const icons = [...document.querySelectorAll('.s4-icon[data-icon]')].map((e) => e.getAttribute('data-icon') + ':' + e.innerHTML);
    return JSON.stringify({ names, props, rows, tags, icons });
  }).then(JSON.parse);
  return { errs, fetched, still, ...data };
}

const fails = [];
const browser = await pw[browserName].launch();
async function compare(pg, opts, spoil) {
  const a = await browser.newContext(opts), b = await browser.newContext(opts);
  const url = `${ORIGIN}/${pg}`;
  const [lean, full] = await Promise.all([snapshot(await a.newPage(), url, false, spoil), snapshot(await b.newPage(), url, true)]);
  await a.close(); await b.close();
  const probs = [];
  for (const [n, s] of [['lean', lean], ['full', full]]) if (!s.still) probs.push(`on the ${n} bundle the page never came to rest in 10s`);
  const html = readFileSync(join(root, pg), 'utf8'), linked = new Set([...html.matchAll(/orion\.([a-z]+)\.min\.js/g)].map((m) => m[1]));
  const absent = new Set(Object.entries(index.packs).filter(([k]) => !linked.has(k)).flatMap(([, p]) => p.names));   /* names of packs the page does not link are meant to be missing */
  /* the same for the tokens only an unlinked pack declares (the charts pack's --s4-series-quiet-2…6 on the root): nothing the page links reads them */
  const linkedCss = [...linked].map((k) => cssOf(k)).join(''), unread = (k) => k.startsWith('--') && !linkedCss.includes(k) && Object.keys(index.packs).some((p) => !linked.has(p) && cssOf(p).includes(k));
  const missing = full.names.filter((n) => !lean.names.includes(n) && !absent.has(n)), extra = lean.names.filter((n) => !full.names.includes(n));
  if (missing.length || extra.length) probs.push(`S4 differs: missing ${missing.join(',') || '-'}, extra ${extra.join(',') || '-'}`);
  const le = lean.errs.filter((e) => !full.errs.includes(e));
  if (le.length) probs.push(`errors only on the lean bundle: ${le.slice(0, 3).join(' | ')}`);
  /* the app icon pack draws every icon the page shows, the same as the whole registry, without fetching the full set */
  const iconDiff = lean.icons.filter((x, i) => x !== full.icons[i]);
  if (lean.icons.length !== full.icons.length || iconDiff.length) probs.push(`icons differ from icons.js: ${iconDiff.slice(0, 3).map((x) => x.split(':')[0]).join(', ') || lean.icons.length + ' vs ' + full.icons.length}`);
  if (/icons-app\.js/.test(html) && lean.fetched.some((p) => /\/icons-solar\.js$/.test(p))) probs.push('the app icon pack lacked an icon the page draws at load, so icons-solar.js was fetched (add the name where the page or its script names it)');
  if (lean.rows.length !== full.rows.length) probs.push(`element count ${lean.rows.length} vs ${full.rows.length}`);
  else {
    let shown = 0, bad = 0;
    const same = lean.props.join() === full.props.join(), read = (r, i) => { const v = r.rows[i].split('\u0001'), o = {}; r.props.forEach((p, k) => { o[p] = v[k]; }); return o; };
    for (let i = 0; i < lean.rows.length; i++) {
      if (same && lean.rows[i] === full.rows[i]) continue;
      const L = read(lean, i), F = read(full, i), diff = Object.keys(F).filter((k) => L[k] !== F[k] && !unread(k));
      if (diff.length) { bad++; if (shown++ < 3) probs.push(`${full.tags[i]}: ${diff.slice(0, 4).map((k) => `${k} ${L[k]} vs ${F[k]}`).join('; ')}`); }
    }
    if (bad) probs.push(`${bad} of ${lean.rows.length} elements differ in computed style`);
  }
  return { probs, n: lean.rows.length, names: lean.names.length };
}
const JOBS = +(process.argv.find((a) => a.startsWith('--jobs=')) || '--jobs=3').split('=')[1];   /* page views compared side by side */
const work = pages.flatMap((pg) => VIEWS.map((v) => [pg, v]));
await Promise.all(Array.from({ length: JOBS }, async () => { for (let w; (w = work.shift());) await one(...w); }));
async function one(pg, v) {
  const { name, ...opts } = v;
  const r = await compare(pg, opts);
  console.log(`${r.probs.length ? '✗' : '✓'} ${pg} at ${name}: ${r.n} elements, ${r.names} S4 names${r.probs.length ? '\n    ' + r.probs.join('\n    ') : ''}`);
  if (r.probs.length) fails.push(`${pg} at ${name}`);
}
/* and it can fail: the same page with one rule of its core changed must be told apart */
{ const { name, ...opts } = VIEWS[1], r = await compare(pages[pages.length - 1], opts, '.s4-app-bar-title { letter-spacing: 1px }');
  const caught = r.probs.some((x) => /letter-spacing 1px/.test(x));
  console.log(`${caught ? '✓' : '✗'} known bad: a core that spaces the bar's title differently is told apart`); if (!caught) fails.push('the known-bad core'); }
await browser.close(); server.close();
if (fails.length) { console.error(`\nLean bundle differs from the full one on ${fails.length} page view(s).`); process.exit(1); }
console.log(`\nLean bundle: ${pages.length} pages x ${VIEWS.length} views behave like the full bundle.`);
