#!/usr/bin/env node
/* Diagnostic (round 0082): per-frame thumb state of a fast drag across a slider with stops, to find why a engine lags. */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
let pw; try { pw = await import('playwright'); } catch { pw = createRequire(join(root, 'x.js'))('playwright'); }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = createServer((req, res) => { const f = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise((r) => server.listen(0, r));
const b = await (pw.default || pw)[arg('browser', 'chromium')].launch();
for (const [name, opts] of [['desktop', { viewport: { width: 1280, height: 800 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }]]) {
  const pg = await (await b.newContext(opts)).newPage();
  await pg.goto(`http://localhost:${server.address().port}/components/slider/slider.html`); await pg.waitForTimeout(800);
  const sel = '#s-days'; if (arg('nolabel', '')) await pg.$eval(sel, (x) => x.parentNode.removeAttribute('data-label'));
  await pg.$eval(sel, (x) => { x.scrollIntoView({ block: 'center' }); x.value = 0; x.dispatchEvent(new Event('input', { bubbles: true })); }); await pg.waitForTimeout(600);
  const r = await pg.$eval(sel, (x) => x.getBoundingClientRect().toJSON()), y = r.y + r.height / 2, at = (f) => r.x + 1 + f * (r.width - 2);
  await pg.evaluate(() => {
    const s = document.querySelector('#s-days').parentNode, th = s.querySelector('.s4-slider-thumb'), i = s.querySelector('input'); const L = (window.__L = []);
    const t0 = performance.now(); const T = () => Math.round(performance.now() - t0);
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'mousemove', 'input']) i.addEventListener(ev, (e) => L.push([T(), ev, ev === 'input' ? i.value : Math.round(e.clientX || 0), s.hasAttribute('data-s4-following') ? 'F' : '-']), true);
    setInterval(() => L.push([T(), 'tick']), 25);
    const f = () => { const a = th.getAnimations().map((x) => (x.transitionProperty || '?') + ':' + Math.round(x.currentTime || 0) + '/' + Math.round(x.effect.getComputedTiming().duration) + x.playState[0]).join(','); L.push([T(), 'frame', new DOMMatrix(getComputedStyle(th).transform).m41.toFixed(1), s.hasAttribute('data-s4-following') ? 'F' : '-', i.value, getComputedStyle(th).transitionDuration, a]); window.__raf = requestAnimationFrame(f); }; f();
  });
  await pg.mouse.move(at(0), y); await pg.mouse.down();
  for (let k = 1; k <= 9; k++) { await pg.evaluate(() => new Promise((r) => requestAnimationFrame(r))); await pg.mouse.move(at(k / 9), y); }
  await pg.mouse.up(); await pg.waitForTimeout(500);
  const L = await pg.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__L; });
  console.log(`DIAG ${name} stop=${((r.width - 2) / 10).toFixed(1)}px`);
  for (const l of L) if (l[1] !== 'tick') console.log('DIAG', JSON.stringify(l));
  await pg.close();
}
await b.close(); server.close();
