/* TEMPORARY round 141 diagnostic (removed before publishing): scrollbars after a full-page screenshot; the bookshop's late strip */
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { inflateSync } from 'node:zlib';
import { loadPlaywright, launchChromium } from '../skill/orion/scripts/browser.mjs';
import { launchOptions } from '../skill/orion/scripts/midmotion.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = await loadPlaywright();
const bars = await launchChromium(chromium, launchOptions('chromium', { scrollbars: true }));
const plain = await launchChromium(chromium, launchOptions('chromium'));
const cw = () => document.documentElement.clientWidth;
const url = (d, p) => pathToFileURL(join(root, 'tests/out/builds', d, p)).href;
for (const fix of ['none', 'setViewportSize', 'overflow toggle', 'resize +1']) {
  const ctx = await bars.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' });
  const p = await ctx.newPage();
  await p.goto(url('site', 'books.html')); await p.waitForTimeout(600);
  await p.screenshot({ path: '/tmp/x.png', fullPage: true });
  const a = await p.evaluate(cw);
  if (fix === 'setViewportSize') await p.setViewportSize({ width: 1280, height: 800 });
  if (fix === 'overflow toggle') await p.evaluate(() => { const s = document.documentElement.style, o = s.overflow; s.overflow = 'hidden'; void document.documentElement.offsetWidth; s.overflow = o; void document.documentElement.offsetWidth; });
  if (fix === 'resize +1') { await p.setViewportSize({ width: 1281, height: 800 }); await p.setViewportSize({ width: 1280, height: 800 }); }
  await p.waitForTimeout(100);
  console.log(`fix ${fix}: after screenshot ${a}, after fix ${await p.evaluate(cw)}`);
  await ctx.close();
}
/* PNG (8-bit RGB or RGBA, no interlace) to luminance */
function lum(buf) {
  let o = 8, w, h, ct, idat = [];
  while (o < buf.length) { const n = buf.readUInt32BE(o), t = buf.toString('ascii', o + 4, o + 8); if (t === 'IHDR') { w = buf.readUInt32BE(o + 8); h = buf.readUInt32BE(o + 12); ct = buf[o + 17]; } if (t === 'IDAT') idat.push(buf.subarray(o + 8, o + 8 + n)); o += 12 + n; }
  const bpp = ct === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat)), px = Buffer.alloc(w * h * bpp), st = w * bpp;
  for (let y = 0; y < h; y++) { const f = raw[y * (st + 1)]; for (let x = 0; x < st; x++) { const r = raw[y * (st + 1) + 1 + x], a = x >= bpp ? px[y * st + x - bpp] : 0, b = y ? px[(y - 1) * st + x] : 0, c = x >= bpp && y ? px[(y - 1) * st + x - bpp] : 0; let v = r; if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1; else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; } px[y * st + x] = v & 255; } }
  return (x, y) => { const i = (y * w + x) * bpp; return (px[i] * 54 + px[i + 1] * 183 + px[i + 2] * 19) >> 8; };
}
for (const [d, cs] of [['site~other-theme', 'dark'], ['site', 'dark']]) {
  const ctx = await plain.newContext({ viewport: { width: 390, height: 844 }, colorScheme: cs, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto(url(d, 'books.html')); await p.waitForTimeout(800);
  const el = await p.$('.s4-text-field > .s4-text-field-select');
  await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
  const col = async (tag) => { const L = lum(await p.screenshot({ scale: 'css' })); const rows = [640, 700, 760, 800].map((y) => `y${y}: ` + [369, 370, 371, 372, 373, 374, 375, 376].map((x) => L(x, y)).join(' ')); console.log(`  ${d} ${tag}: ${rows.join(' | ')}`); };
  await col('rest');
  await el.click();
  for (const t of [16, 100, 250, 500, 900, 1500, 2500]) { await p.waitForTimeout(t === 16 ? 16 : t - [16, 100, 250, 500, 900, 1500, 2500][[16, 100, 250, 500, 900, 1500, 2500].indexOf(t) - 1]); await col(`open +${t}ms`); }
  await p.keyboard.press('Escape');
  for (const t of [100, 500, 1500]) { await p.waitForTimeout(t === 100 ? 100 : t === 500 ? 400 : 1000); await col(`closed +${t}ms`); }
  console.log(`  layers: ${JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.s4-text-field, .s4-chip-set, .bk-shelf, .s4-states')].map((e) => e.className + ' wc=' + getComputedStyle(e).willChange + ' tf=' + getComputedStyle(e).transform + ' op=' + getComputedStyle(e).opacity)))}`);
  await ctx.close();
}
await bars.close(); await plain.close();
