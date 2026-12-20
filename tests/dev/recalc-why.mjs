/* TEMP (round 130, removed before merge): for one tap, each style recalculation over 150 elements and the invalidations
   recorded just before it (what made the browser restyle that much) */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { chromium } from 'playwright';
const root = resolve('.');
const server = createServer((req, res) => { const f = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' }[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise((r) => server.listen(0, r));
const b = await chromium.launch();
const CASES = [
  ['demo/index.html', 'controls', '.s4-view:not([hidden]) .s4-button-group[aria-label="View"] > button[aria-pressed="false"]'],
  ['demo/index.html', 'controls', '.s4-view:not([hidden]) .s4-tabs[aria-label="Sections"] .s4-tab[aria-selected="false"]'],
  ['demo/index.html', 'home', '.s4-view:not([hidden]) button.s4-button[data-menu="more-menu"]'],
];
for (const [page, view, sel] of CASES) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, colorScheme: 'dark' });
  const p = await ctx.newPage();
  await p.goto(`http://127.0.0.1:${server.address().port}/${page}`); await p.waitForTimeout(1200);
  await p.evaluate((v) => S4.app.go(document.querySelector('.s4-app'), v), view); await p.waitForTimeout(1000);
  const at = await p.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  if (!at) { console.log(`\n== ${page} ${view}: no ${sel}`); await ctx.close(); continue; }
  await p.waitForTimeout(500);
  await b.startTracing(p, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.invalidationTracking'] });
  await p.touchscreen.tap(at.x, at.y); await p.waitForTimeout(800);
  const data = JSON.parse((await b.stopTracing()).toString());
  const evs = (data.traceEvents || data).filter((e) => e.ph !== 'M').sort((a, b) => a.ts - b.ts);
  let pending = [];
  console.log(`\n== ${page} ${view}: tap ${sel}`);
  for (const e of evs) {
    if (/InvalidationTracking$/.test(e.name) && e.args && e.args.data) { const d = e.args.data; pending.push(`${e.name.replace('InvalidationTracking', '')}: ${d.reason || ''} ${d.invalidationList ? JSON.stringify(d.invalidationList).slice(0, 160) : ''} @ ${d.nodeName || ''}${d.subtree ? ' (subtree)' : ''}${d.selectors ? ' sel ' + JSON.stringify(d.selectors).slice(0, 200) : ''}${d.extraData ? ' ' + JSON.stringify(d.extraData).slice(0, 120) : ''}`); }
    if (e.name === 'UpdateLayoutTree' && (e.ph === 'X' || e.ph === 'E')) {
      const a = e.args || {}, n = a.elementCount ?? (a.endData && a.endData.elementCount) ?? (a.data && a.data.elementCount);
      if (n > 150) { const c = {}; for (const x of pending) c[x] = (c[x] || 0) + 1; console.log(`  recalc of ${n} elements; just before it:\n` + Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `     ${String(v).padStart(4)}  ${k}`).join('\n')); }
      pending = [];
    }
  }
  await ctx.close();
}
await b.close(); server.close();
