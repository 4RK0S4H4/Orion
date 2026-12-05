/* TEMPORARY diagnostic (issue 142): how the glass draws in each engine on an iPhone profile. Removed before merge. */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { inflateSync } from 'node:zlib';
let pw; try { pw = await import('playwright'); } catch { pw = createRequire(resolve('x.js'))('playwright'); }
const root = resolve('.');
const server = createServer((req, res) => { let f = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html'); if (!existsSync(f)) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' }[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const O = 'http://127.0.0.1:' + server.address().port;
function png(buf) { let p = 8, w = 0, h = 0, type = 6; const idat = []; while (p < buf.length) { const len = buf.readUInt32BE(p), k = buf.toString('ascii', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len); if (k === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9]; } else if (k === 'IDAT') idat.push(d); else if (k === 'IEND') break; p += 12 + len; } const bpp = type === 2 ? 3 : 4, raw = inflateSync(Buffer.concat(idat)), st = w * bpp, out = new Uint8Array(w * h * bpp); for (let y = 0; y < h; y++) { const f = raw[y * (st + 1)], s = y * (st + 1) + 1, row = y * st; for (let x = 0; x < st; x++) { const a = x >= bpp ? out[row + x - bpp] : 0, b = y ? out[row - st + x] : 0, c = x >= bpp && y ? out[row - st + x - bpp] : 0; let v = raw[s + x]; if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1; else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; } out[row + x] = v & 255; } } return { w, h, bpp, at: (x, y) => { const i = (Math.round(y) * w + Math.round(x)) * bpp; return out[i]; } }; }
const browsers = (process.argv[2] || 'chromium,webkit').split(',');
for (const bn of browsers) {
  let b; try { b = await pw[bn].launch(); } catch (e) { console.log(bn, 'not installed'); continue; }
  for (const mode of ['default', 'contrast-more']) {
    const dev = { ...pw.devices['iPhone 13'] }; if (bn === 'firefox') { delete dev.isMobile; delete dev.hasTouch; }
    const ctx = await b.newContext({ ...dev, colorScheme: 'dark', ...(mode === 'contrast-more' ? { contrast: 'more' } : {}) });
    const p = await ctx.newPage();
    await p.goto(O + '/demo/index.html#board'); await p.waitForTimeout(1200);
    await p.click('[aria-label="More Options"]'); await p.waitForTimeout(1200);
    const info = await p.evaluate(() => {
      const mq = (q) => matchMedia(q).matches;
      const m = document.querySelector('#more-menu'), nb = document.querySelector('.s4-nav-bar');
      const d = (el) => { const cs = getComputedStyle(el), r = el.getBoundingClientRect(); return { rect: [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10), bg: cs.backgroundColor, color: cs.color, shadow: cs.boxShadow, bf: cs.backdropFilter, wbf: cs.webkitBackdropFilter, line: cs.getPropertyValue('--s4-glass-edge-line').trim(), strength: cs.getPropertyValue('--_line-strength').trim(), tint: cs.getPropertyValue('--_glass-tint').trim() }; };
      return { ua: navigator.userAgent.replace(/.*\) /, ''), dpr: devicePixelRatio, mq: { rtSupported: mq('(prefers-reduced-transparency: no-preference)') || mq('(prefers-reduced-transparency: reduce)'), rt: mq('(prefers-reduced-transparency: reduce)'), contrastMore: mq('(prefers-contrast: more)'), supportsBF: CSS.supports('backdrop-filter', 'blur(1px)'), supportsWBF: CSS.supports('-webkit-backdrop-filter', 'blur(1px)'), cmCurrent: CSS.supports('color', 'color-mix(in srgb, currentColor 24%, transparent)') }, dataContrast: document.documentElement.dataset.contrast || '', menu: d(m), nav: d(nb) };
    });
    console.log(`\n== ${bn} ${mode}\n` + JSON.stringify(info, null, 1));
    /* patches under the glass: white on the left half, black on the right half, so what shows through can be measured */
    const R = info.menu.rect, N = info.nav.rect;
    await p.evaluate(({ R, N }) => {
      const put = (x, y, w, h, c) => { const e = document.createElement('div'); e.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${c};z-index:2147483000;pointer-events:none`; document.body.append(e); };
      put(R[0] - 20, R[1] - 20, R[2] / 2 + 20, R[3] + 40, '#ffffff'); put(R[0] + R[2] / 2, R[1] - 20, R[2] / 2 + 20, R[3] + 40, '#000000');
      put(0, N[1] - 30, innerWidth / 2, N[3] + 30, '#ffffff'); put(innerWidth / 2, N[1] - 30, innerWidth / 2, N[3] + 30, '#000000');
    const nb = document.querySelector('.s4-nav-bar'); nb.style.zIndex = '2147483647'; if (getComputedStyle(nb).position === 'static') nb.style.position = 'relative';
    }, { R, N });
    await p.waitForTimeout(400);
    const buf = await p.screenshot({ scale: 'device' }); const I = png(buf), s = info.dpr;
    const col = (x, y0, n) => Array.from({ length: n }, (_, i) => I.at(x * s, y0 * s + i)).join(',');
    console.log('menu: over white', I.at((R[0] + 20) * s, (R[1] + R[3] / 2) * s), 'over black', I.at((R[0] + R[2] - 20) * s, (R[1] + R[3] / 2) * s), '(transparency = (white - black) / 255)');
    console.log('menu top edge over black, device rows from 2px above:', col(R[0] + R[2] - 30, R[1] - 2, 5 * s + 1));
    console.log('menu top edge over white, device rows from 2px above:', col(R[0] + 30, R[1] - 2, 5 * s + 1));
    console.log('nav: over white', I.at(40 * s, (N[1] + N[3] / 2) * s), 'over black', I.at((info.nav.rect[2] - 40) * s, (N[1] + N[3] / 2) * s));
    console.log('nav top edge over black, device rows from 2px above:', col(380 - 40, N[1] - 2, 5 * s + 1));
    await ctx.close();
  }
  await b.close();
}
server.close();
