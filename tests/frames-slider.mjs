#!/usr/bin/env node
/* Slider frames (round 0077, decision 0093 part 1): a contact sheet of a held slider at 390 dark, for review: press (the
   bar becomes glass in place and its value bubble comes out of it, each held at 25, 50 and 75% and landed), a drag (the
   thumb and its number follow the pointer; the number never rolls while held), and release (the glass settles back into
   the solid bar and the bubble goes), for a continuous slider (the Showcase's Volume) and one with stops.
   For review, not a test: it fails only if press or release moves nothing, or the number rolled while dragging.
     node tests/frames-slider.mjs [--browser=webkit|chromium|firefox] [--out=tests/out/frames/slider-<browser>.png] [--log]
   With --log it also prints the sheet (a JPEG, base64, lines starting "FRAMES-JPEG ") into the log, as tests/frames.mjs
   does, so CI's WebKit job shows it where the artifact cannot be downloaded. */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import * as Q from '../skill/orion/scripts/quiet.mjs';   /* waits on the page's own state, not fixed sleeps (issue #30) */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const browserName = arg('browser', 'chromium');
const outFile = resolve(root, arg('out', `tests/out/frames/slider-${browserName}.png`));
let pw;
try { pw = await import('playwright'); } catch { pw = createRequire(join(root, 'x.js'))('playwright'); }

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  const file = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}/`;

/* hold every motion as it starts, so a frame is the moment asked for */
function arm() {
  window.__fbefore = new Set(document.getAnimations());
  const grab = (e) => { if (window.__farm && e.target.getAnimations) e.target.getAnimations({ subtree: true }).forEach((a) => a.pause()); };
  if (!window.__fgrab) { window.__fgrab = 1; addEventListener('transitionrun', grab, true); addEventListener('animationstart', grab, true); }
  window.__farm = true;
}
async function take() {
  const fresh = () => document.getAnimations().filter((a) => !window.__fbefore.has(a) && a.playState !== 'finished' && a.effect && a.effect.getComputedTiming().endTime !== Infinity);
  let list = [];
  for (let i = 0; i < 20 && !list.length; i++) { list = fresh(); if (!list.length) await new Promise((r) => requestAnimationFrame(r)); }
  list.forEach((a) => a.pause());
  await new Promise((r) => requestAnimationFrame(r));
  list = fresh(); list.forEach((a) => a.pause());
  window.__farm = false; window.__fmid = list;
  return list.reduce((m, a) => Math.max(m, a.effect.getComputedTiming().endTime || 0), 0);
}
function seek(t) { for (const a of window.__fmid || []) a.currentTime = Math.min(t, a.effect.getComputedTiming().endTime); void document.body.offsetWidth; }
function finish() { for (const a of window.__fmid || []) a.finish(); window.__fmid = []; }

const SCENES = [
  { name: 'Continuous (the Showcase\'s Volume)', url: 'demo/index.html#forms', box: '.s4-slider:has(#volume)', from: 0.6, to: 0.3 },
  { name: 'With stops', url: 'components/slider/slider.html', box: '.s4-slider:has(#s-tip)', from: 0.6, to: 0.2 },
];
const FR = [0.25, 0.5, 0.75, 1];
const browser = await pw[browserName].launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'dark' });
const rows = [], notes = [];
for (const s of SCENES) {
  const page = await ctx.newPage();
  await Q.arm(page); await page.goto(base + s.url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready.then(() => 0));
  const box = page.locator(s.box).first();
  await box.scrollIntoViewIfNeeded(); await page.evaluate(() => scrollBy(0, -80)); await Q.quiet(page);
  const bb = await box.boundingBox();
  const clip = { x: 0, y: Math.max(0, bb.y - 72), width: 390, height: bb.height + 72 + 16 };
  const y = bb.y + bb.height / 2, at = (f) => bb.x + 2 + f * (bb.width - 4);
  const shots = [], snap = async (cap) => shots.push([(await page.screenshot({ clip })).toString('base64'), cap]);
  await snap('at rest');
  /* press: the bar becomes glass in place, the bubble comes out of it */
  await page.mouse.move(at(s.from), y);
  await page.evaluate(arm); await page.mouse.down();
  let len = await page.evaluate(take);
  if (!len) throw new Error(`${s.name}: pressing moved nothing in ${browserName}`);
  for (const f of FR) { await page.evaluate(seek, f * len); await page.evaluate(() => new Promise((r) => requestAnimationFrame(r))); await snap(f < 1 ? `press ${Math.round(f * 100)}%` : 'held'); }
  await page.evaluate(finish); await Q.quiet(page);
  /* drag: the number follows the pointer, never rolling */
  for (let i = 1; i <= 6; i++) await page.mouse.move(at(s.from + (s.to - s.from) * i / 6), y);
  const rolled = await page.evaluate((sel) => !!document.querySelector(sel).querySelector('.s4-roll, [data-s4-rolling]'), s.box);
  if (rolled) throw new Error(`${s.name}: the number rolled while dragging (decision 0093: it follows the finger directly)`);
  await Q.quiet(page);
  const value = await page.evaluate((sel) => document.querySelector(sel).querySelector('.s4-slider-value').textContent, s.box);
  await snap(`dragged to ${value}`);
  /* release: the glass settles back into the bar */
  await page.evaluate(arm); await page.mouse.up();
  len = await page.evaluate(take);
  if (!len) throw new Error(`${s.name}: letting go moved nothing in ${browserName}`);
  for (const f of FR) { await page.evaluate(seek, f * len); await page.evaluate(() => new Promise((r) => requestAnimationFrame(r))); await snap(f < 1 ? `release ${Math.round(f * 100)}%` : 'let go'); }
  rows.push({ name: s.name, shots });
  notes.push(`${s.name}: press and release ran, the number followed the pointer (${value}) without rolling`);
  await page.close();
}
const page = await ctx.newPage();
const cols = 5;
await page.setViewportSize({ width: cols * 390 + (cols + 1) * 12, height: 400 });
await page.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:12px;background:#000;color:#ddd;font:14px system-ui}
h2{font-size:15px;margin:12px 0 6px}div{display:grid;grid-template-columns:repeat(${cols},390px);gap:12px}figure{margin:0}img{width:390px;display:block;border:1px solid #333}
figcaption{padding:4px 0;color:#aaa}</style><h1 style="font-size:17px;margin:0">Held slider, ${browserName}, 390 dark (decision 0093 part 1)</h1>
${rows.map((r) => `<h2>${r.name}</h2><div>${r.shots.map(([b, cap]) => `<figure><img src="data:image/png;base64,${b}"><figcaption>${cap}</figcaption></figure>`).join('')}</div>`).join('')}`);
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, await page.screenshot({ fullPage: true }));
if (process.argv.includes('--log')) {
  const b = (await page.screenshot({ fullPage: true, type: 'jpeg', quality: 60, scale: 'css' })).toString('base64');
  for (let i = 0; i < b.length; i += 8000) console.log('FRAMES-JPEG ' + b.slice(i, i + 8000));
}
console.log(`slider frames: ${notes.join('; ')} -> ${outFile}`);
await browser.close(); server.close();
