#!/usr/bin/env node
/* TEMPORARY (round 0067 triage): measurements from WebKit and Firefox in CI. Removed before the round ends. */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let pw; try { pw = await import('playwright'); } catch { pw = createRequire(resolve('x.js'))('playwright'); }
const BROWSER = (process.argv.find((a) => a.startsWith('--browser=')) || '--browser=chromium').split('=')[1];
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer((q, r) => { let p = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html'); if (!existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(readFileSync(p)); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const O = 'http://127.0.0.1:' + server.address().port;
const b = await pw[BROWSER].launch();
const log = (k, v) => console.log(`DIAG ${BROWSER} ${k}: ${JSON.stringify(v)}`);
async function open(rel, vw, vh, extra = {}) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, ...extra });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => log('pageerror ' + rel, e.message));
  await p.addInitScript(() => {
    window.__err = []; window.addEventListener('error', (e) => window.__err.push(e.message));
    const RO = window.ResizeObserver; window.__roLog = [];
    if (RO) window.ResizeObserver = class extends RO { constructor(cb) { const tag = cb.toString().replace(/\s+/g, ' ').slice(0, 90); super((l, o) => { window.__roLog.push([Math.round(performance.now()), tag, l.map((x) => (x.target.id || x.target.className || x.target.tagName).toString().slice(0, 30) + ' ' + Math.round(x.contentRect.width) + 'x' + Math.round(x.contentRect.height))]); if (window.__roLog.length > 400) window.__roLog.shift(); return cb(l, o); }); } };
  });
  return { ctx, p };
}
const menuState = (id) => { const m = document.getElementById(id); if (!m) return 'missing'; const cs = getComputedStyle(m); return { pop: m.getAttribute('popover'), open: m.matches(':popover-open'), dataOpen: m.hasAttribute('data-open'), display: cs.display, h: m.offsetHeight, kids: m.children.length, rects: m.getClientRects().length, vis: cs.visibility, bf: cs.backdropFilter || cs.webkitBackdropFilter }; };

const words = () => { const out = []; const range = document.createRange(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => /[A-Za-z]{4}/.test(n.nodeValue) ? 1 : 2 }); for (let t; (t = w.nextNode());) { const el = t.parentElement; if (!el || !el.getClientRects().length) continue; for (const m of t.nodeValue.matchAll(/[A-Za-z]{4,14}/g)) { range.setStart(t, m.index); range.setEnd(t, m.index + m[0].length); const rs = [...range.getClientRects()].filter((r) => r.width > 0); if (new Set(rs.map((r) => Math.round(r.top / 3))).size > 1) { const chain = []; for (let n = el; n && n !== document.body && chain.length < 5; n = n.parentElement) { const c = getComputedStyle(n); chain.push(`${n.tagName}.${n.className}`.slice(0, 40) + ` w=${n.getBoundingClientRect().width.toFixed(2)} ff=${c.fontFamily.slice(0, 25)} fs=${c.fontSize} fw=${c.fontWeight} ls=${c.letterSpacing} ow=${c.overflowWrap}`); } out.push({ word: m[0], rects: rs.map((r) => [+r.left.toFixed(2), +r.top.toFixed(2), +r.width.toFixed(2)]), chain, fonts: document.fonts.status }); } } } return out; };
for (const [rel, vw, vh, opts, css, waits] of [
  ['templates/sign-in.html', 320, 640, {}, 'html { font-size: 200% !important; }', [500, 450]],
  ['templates/blog.html', 390, 844, { colorScheme: 'dark', hasTouch: BROWSER !== 'firefox' }, '', [1000, 0]],
  ['components/breadcrumbs/breadcrumbs.html', 1280, 800, { colorScheme: 'light' }, '', [800, 0]],
  ['components/breadcrumbs/breadcrumbs.html', 1280, 800, { colorScheme: 'light' }, '.s4-breadcrumbs li { letter-spacing: -0.1px !important; }', [800, 300]],
  ['components/breadcrumbs/breadcrumbs.html', 1280, 800, { colorScheme: 'light' }, '.s4-breadcrumbs li { overflow-wrap: break-word !important; }', [800, 300]],
  ['templates/docs.html', 1280, 800, { colorScheme: 'light' }, '.s4-breadcrumbs li { overflow-wrap: break-word !important; }', [800, 300]],
  ['components/breadcrumbs/breadcrumbs.html', 1280, 800, { colorScheme: 'light' }, '.s4-breadcrumbs ol { display: block !important; } .s4-breadcrumbs li { display: inline-flex !important; }', [800, 300]],
  ['components/breadcrumbs/breadcrumbs.html', 1280, 800, { colorScheme: 'light' }, '.s4-breadcrumb-link, .s4-breadcrumbs li[aria-current] { display: inline-block !important; line-height: 32px !important; }', [800, 300]],
]) {
  try {
    const { ctx, p } = await open(rel, vw, vh, opts);
    await p.goto(O + '/' + rel, { waitUntil: 'load' }); await p.waitForTimeout(waits[0]);
    if (css) { await p.addStyleTag({ content: css }); await p.evaluate(() => window.dispatchEvent(new Event('resize'))); await p.waitForTimeout(waits[1]); }
    log(`G ${rel} ${waits}`, await p.evaluate(words));
    await ctx.close();
  } catch (e) { log('G failed', e.stack); }
}

try {
  const { ctx, p } = await open('templates/data-table.html', 794, 1123, { colorScheme: 'dark', hasTouch: BROWSER !== 'firefox' });
  await p.emulateMedia({ media: 'print' });
  await p.goto(O + '/templates/data-table.html'); await p.waitForTimeout(1500);
  log('E errors', await p.evaluate(() => window.__err));
  log('E size', await p.evaluate(() => document.documentElement.scrollHeight));
  log('E ro', await p.evaluate(() => window.__roLog.map((x) => [x[0], x[1].slice(0, 70), x[2].slice(0, 3)])));
  await ctx.close();
} catch (e) { log('E failed', e.stack); }

await b.close(); server.close();
