/* TEMP (round 130, removed before merge): prints a moving window's geometry on a few pages, for debugging in CI */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { chromium } from 'playwright';
const root = resolve('.');
const server = createServer((req, res) => { const f = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' }[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise((r) => server.listen(0, r));
const b = await chromium.launch();
for (const [page, w, sel] of [['templates/desktop-app.html', 1280, '.s4-nav-rail-items'], ['demo/index.html', 1280, '.s4-nav-rail-items'], ['templates/blog.html', 390, '.s4-button-group[aria-label="Theme"] > .s4-button-group-ink']]) {
  const p = await b.newPage({ viewport: { width: w, height: 800 } });
  await p.goto(`http://127.0.0.1:${server.address().port}/${page}`); await p.waitForTimeout(1500);
  console.log(page, JSON.stringify(await p.evaluate((sel) => {
    const box = document.querySelector(sel); if (!box) return 'no box';
    const host = box.matches('.s4-button-group-ink') ? box.lastElementChild : box.querySelector(':scope > .s4-nav-pill');
    const R = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
    const parts = [host, ...host.querySelectorAll('s4-w1, s4-w2, s4-w3, s4-w4')];
    const c0 = host.querySelector('s4-w4').firstElementChild, items = box.matches('.s4-button-group-ink') ? [...box.parentElement.children].filter((x) => x.matches('.s4-button, .s4-icon-button')) : [...box.querySelectorAll('.s4-nav-item')];
    const cs = getComputedStyle(c0);
    return { scroll: [box.scrollTop, box.scrollWidth, box.scrollHeight, box.clientHeight], style: host.getAttribute('style'), parts: parts.map((e) => [e.tagName, R(e), getComputedStyle(e).translate, getComputedStyle(e).overflow]), copy0: [R(c0), c0.getAttribute('style'), cs.display, cs.justifyItems], item0: R(items[0]), item0style: [getComputedStyle(items[0]).display, getComputedStyle(items[0]).justifyItems, getComputedStyle(items[0]).placeItems] };
  }, sel), null, 0));
  await p.close();
}
await b.close(); server.close();
