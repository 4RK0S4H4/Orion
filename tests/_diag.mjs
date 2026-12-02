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

try {
  /* A: the glow on 16px menus */
  for (const [rel, btn, ids] of [['templates/data-table.html', '[data-menu="ln-views"]', ['ln-views', 'ln-table-column-menu']], ['templates/data-table.html', '[data-menu="ln-table-column-menu"]', ['ln-views', 'ln-table-column-menu']], ['components/doc-tabs/doc-tabs.html', '[data-menu="dt-a-all"]', ['dt-a-all', 'dt-b-all']], ['components/table/table.html', '[data-menu="specimens-column-menu"]', ['specimens-column-menu']]]) {
    const { ctx, p } = await open(rel, 1280, 800, { colorScheme: 'light' });
    await p.goto(O + '/' + rel); await p.waitForTimeout(800);
    log(`A ${rel} before`, await p.evaluate(([src, ids]) => { const f = new Function('return ' + src)(); return ids.map((id) => [id, f(id)]); }, [menuState.toString(), ids]).catch((e) => e.message));
    const l = p.locator(btn).first();
    log(`A ${rel} btn`, await l.evaluate((x) => ({ vis: x.getBoundingClientRect().width, hidden: x.hidden })).catch((e) => e.message));
    try { await l.scrollIntoViewIfNeeded({ timeout: 3000 }); await l.click({ timeout: 3000 }); } catch (e) { log('A click', e.message.split('\n')[0]); }
    await p.waitForTimeout(500);
    log(`A ${rel} after ${btn}`, await p.evaluate(([src, ids]) => { const f = new Function('return ' + src)(); return ids.map((id) => [id, f(id)]); }, [menuState.toString(), ids]).catch((e) => e.message));
    await ctx.close();
  }
} catch (e) { log('A failed', e.stack); }

try {
  /* B: breadcrumbs words */
  for (const rel of ['components/breadcrumbs/breadcrumbs.html', 'templates/docs.html']) {
    const { ctx, p } = await open(rel, 1280, 800);
    await p.goto(O + '/' + rel); await p.waitForTimeout(800);
    log(`B ${rel}`, await p.evaluate(() => [...document.querySelectorAll('.s4-breadcrumbs li')].slice(0, 6).map((li) => { const a = li.querySelector('a') || li; const t = [...a.childNodes].find((n) => n.nodeType === 3 && n.nodeValue.trim()); if (!t) return a.outerHTML.slice(0, 80); const r = document.createRange(); r.selectNodeContents(t); const cs = getComputedStyle(a); return { text: t.nodeValue, rects: [...r.getClientRects()].map((x) => [+x.left.toFixed(1), +x.top.toFixed(1), +x.width.toFixed(1), +x.height.toFixed(1)]), box: a.getBoundingClientRect().toJSON(), disp: cs.display, lh: cs.lineHeight, mh: cs.minHeight, ai: cs.alignItems }; })));
    await ctx.close();
  }
} catch (e) { log('B failed', e.stack); }

try {
  /* C, D: fallback faces */
  const fam = (sel) => (s) => { const e = document.querySelector(s); if (!e) return 'missing'; const r = document.createRange(); r.selectNodeContents(e); const out = { stack: getComputedStyle(e).fontFamily, box: e.getBoundingClientRect().width, parentBox: e.parentElement.clientWidth, text: r.getBoundingClientRect().width, size: getComputedStyle(e).fontSize }; for (const f of ['DejaVu Serif', 'DejaVu Sans', 'Liberation Serif', 'Liberation Sans', 'serif', 'sans-serif', 'Inter']) { e.style.fontFamily = f; out[f] = +r.getBoundingClientRect().width.toFixed(1); } e.style.fontFamily = ''; return out; };
  for (const [rel, vw, sel, css] of [['templates/blog.html', 390, '.tw-back li:nth-child(2) .tw-back-theme > span:first-child', ''], ['templates/sign-in.html', 320, '#oh-name', 'html { font-size: 200% !important; }'], ['templates/tool.html', 320, '#total', ''], ['components/ring/ring.html', 1280, '.s4-ring[data-size="l"] .s4-ring-value', '']]) {
    const { ctx, p } = await open(rel, vw, 800);
    await p.goto(O + '/' + rel); await p.waitForTimeout(800);
    if (css) { await p.addStyleTag({ content: css }); await p.waitForTimeout(300); }
    log(`C ${rel}`, await p.evaluate(fam(), sel).catch((e) => e.message));
    await ctx.close();
  }
} catch (e) { log('C failed', e.stack); }

try {
  /* E: ResizeObserver loop in print */
  const { ctx, p } = await open('templates/data-table.html', 794, 1123, { colorScheme: 'dark', hasTouch: BROWSER !== 'firefox' });
  await p.emulateMedia({ media: 'print' });
  await p.goto(O + '/templates/data-table.html'); await p.waitForTimeout(1500);
  log('E errors', await p.evaluate(() => window.__err));
  log('E ro', await p.evaluate(() => window.__roLog.slice(-25)));
  await ctx.close();
} catch (e) { log('E failed', e.stack); }

try {
  /* F: upload in Firefox */
  const { ctx, p } = await open('components/upload/upload.html', 1280, 800, { colorScheme: 'light' });
  await p.goto(O + '/components/upload/upload.html'); await p.waitForTimeout(800);
  const f = p.locator('.s4-upload:not([data-variant]):not([data-disabled])').first();
  log('F which', await f.evaluate((x) => x.id));
  const zone = f.locator('.s4-upload-zone');
  const [ch] = await Promise.all([p.waitForEvent('filechooser', { timeout: 10000 }), zone.click({ timeout: 10000 })]);
  await ch.setFiles({ name: 'suite-receipt.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 suite') });
  await p.waitForTimeout(400);
  const st = await f.evaluate((x) => { const l = S4.upload.files(x); return l[l.length - 1].id; });
  await f.evaluate((x, id) => S4.upload.fail(x, id, 'nope'), st);
  const row = f.locator(`.s4-upload-item[data-id="${st}"]`);
  log('F row', await row.evaluate((r) => ({ html: r.outerHTML.slice(0, 400), anims: document.getAnimations().length })));
  try { await row.locator('.s4-upload-retry').click({ timeout: 5000 }); log('F retry', 'ok'); } catch (e) { log('F retry', e.message.slice(0, 1500)); }
  await p.waitForTimeout(300);
  try { await row.locator('.s4-upload-remove').click({ timeout: 5000 }); log('F remove', 'ok'); } catch (e) { log('F remove', e.message.slice(0, 1500)); }
  await ctx.close();
} catch (e) { log('F failed', e.stack); }

await b.close(); server.close();
