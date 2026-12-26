#!/usr/bin/env node
/* Orion scrollbar mark test (round 148, decision 0138): app.js marks what scrolls (data-s4-scroller) when the browser is idle,
   and only that fades its pill. requestIdleCallback is not in every browser (Safari ships it turned off), so the page is
   opened as it is and once more with the call taken away before Orion loads: no page error either way, and the pill fades on
   the scroller alone (in Firefox on <html> as well, where it reads the page's own bar). Safari draws its own scrollbars (base.css), so WebKit is held to the first half.
   Usage: node tests/scroller.mjs [--browser=chromium|webkit|firefox] [--root=dir (another copy of Orion)] */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';

const arg = (n, d) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).split('=')[1];
const root = arg('root', '') ? resolve(arg('root')) : join(dirname(fileURLToPath(import.meta.url)), '..'), name = arg('browser', 'chromium');
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const HTML = `<!doctype html><html lang="en" data-motion="standard"><head><meta charset="utf-8"><title>Scroller</title><link rel="stylesheet" href="/components/orion.css"></head><body>
<main id="main"><div id="a"><section id="b"><div id="box" class="s4-pane" style="block-size: 160px; overflow: auto"><div id="in"><div style="block-size: 900px">Words</div></div></div></section></div></main>
<script src="/components/assets/icons.js"></script><script src="/components/orion.js"></script></body></html>`;
const MIME = { '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://x').pathname, file = join(root, path);
  if (path === '/page.html') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(HTML); }
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const fails = [], say = (ok, t) => { console.log(`  ${ok ? '✓' : '✗'} ${t}`); if (!ok) fails.push(t); };
const browser = await pw[name].launch();
for (const without of [false, true]) {
  const how = without ? 'without requestIdleCallback' : 'as the browser is', errors = [];
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
  page.on('pageerror', (e) => errors.push(e.message));
  if (without) await page.addInitScript(() => { delete window.requestIdleCallback; delete Window.prototype.requestIdleCallback; window.requestIdleCallback = undefined; });
  await page.goto(`http://127.0.0.1:${server.address().port}/page.html`); await page.evaluate(() => S4.ready);
  await page.evaluate(() => { window.F = new Set(); document.addEventListener('transitionrun', (e) => { if (e.propertyName === '--_s4-bar') F.add(e.target.id || e.target.tagName); }, true); });
  const b = await page.locator('#box').boundingBox();
  for (let i = 0; i < 3; i++) for (const y of [b.y + 40, b.y + b.height + 200]) { await page.mouse.move(b.x + 40, y); await page.waitForTimeout(500); }
  const r = await page.evaluate(() => ({ typed: typeof window.requestIdleCallback, fades: [...F].filter((x) => x !== 'HTML' || !/Firefox/.test(navigator.userAgent)).join(' '), marked: [...document.querySelectorAll('[data-s4-scroller]')].map((e) => e.id || e.tagName).join(' '), ours: CSS.supports('-webkit-app-region', 'drag') || !CSS.supports('selector(::-webkit-scrollbar)') }));
  say(!errors.length && !(without && r.typed === 'function'), `${how} (${r.typed}): no page error${errors.length ? ': ' + [...new Set(errors)].join('; ') : ''}`);
  if (r.ours) say(r.fades === 'box' && r.marked === 'box', `${how}: the pill fades on what scrolls, and on nothing around it (fades: ${r.fades || 'none'}; marked: ${r.marked || 'none'})`);
  else say(!r.marked, `${how}: ${name} draws its own scrollbars, and nothing is marked`);
  await page.close();
}
await browser.close(); server.close();
console.log(fails.length ? `\nscroller: ${fails.length} failed` : '\nscroller: ok');
process.exit(fails.length ? 1 : 0);
