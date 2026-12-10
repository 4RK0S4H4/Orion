#!/usr/bin/env node
/* Motion frames (round 0070): a contact sheet of the moves the owner checks on the iPhone, each held at 25, 50 and 75% and
   landed, at 390 dark: the extended FAB unfolding (issue 190), the accordion chevron's Bend (191), a Switch in its card
   (192) and a select's list hanging from its field (193). For review, not a test: it fails only if a move does not run.
     node tests/frames.mjs [--browser=webkit|chromium|firefox] [--out=tests/out/frames/motion-fixes.png]
   CI's webkit job writes it into its suite-output artifact. */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const browserName = arg('browser', 'chromium');
const outFile = resolve(root, arg('out', `tests/out/frames/motion-fixes-${browserName}.png`));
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

/* in the page: hold every motion as soon as it starts, so a frame is the time asked for and not one a frame later */
function arm() {
  window.__fbefore = new Set(document.getAnimations());
  const P = Element.prototype;
  if (!P.__fanimate) {
    const own = P.animate; P.__fanimate = own;
    P.animate = function () { const a = own.apply(this, arguments); if (window.__farm) a.pause(); return a; };
    const grab = (e) => { if (window.__farm && e.target.getAnimations) e.target.getAnimations().forEach((a) => a.pause()); };
    addEventListener('transitionrun', grab, true); addEventListener('animationstart', grab, true);
  }
  window.__farm = true;
}
async function take() {
  let list = [];
  for (let i = 0; i < 20 && !list.length; i++) {
    list = document.getAnimations().filter((a) => !window.__fbefore.has(a) && a.playState !== 'finished' && a.effect && a.effect.getComputedTiming().endTime !== Infinity);
    if (!list.length) await new Promise((r) => requestAnimationFrame(r));
  }
  list.forEach((a) => a.pause());
  await new Promise((r) => requestAnimationFrame(r));
  list = document.getAnimations().filter((a) => !window.__fbefore.has(a) && a.playState !== 'finished' && a.effect && a.effect.getComputedTiming().endTime !== Infinity);
  list.forEach((a) => a.pause());
  window.__farm = false; window.__fmid = list;
  return list.reduce((m, a) => Math.max(m, a.effect.getComputedTiming().endTime || 0), 0);
}
function seek(t) { for (const a of window.__fmid || []) a.currentTime = Math.min(t, a.effect.getComputedTiming().endTime); void document.body.offsetWidth; }

const SCENES = [
  { name: 'FAB unfolding (issue 190)', url: 'components/motion/motion.html', box: '#mo-fab', pad: [24, 24],
    setup: (p) => p.$eval('#mo-fab', (f) => { f.setAttribute('data-collapsed', ''); }),
    act: (p) => p.$eval('#mo-fab', (f) => f.removeAttribute('data-collapsed')) },
  { name: 'Bend: the chevron opening (issue 191)', url: 'components/motion/motion.html', box: '.mo-card:has(.s4-accordion) .s4-accordion-item > summary', pad: [8, 8],
    act: (p) => p.click('.mo-card:has(.s4-accordion) .s4-accordion-item > summary') },
  { name: 'Switch: Next in its card (issue 192)', url: 'components/motion/motion.html', box: '.mo-card:has(#mo-next)', pad: [16, 0],
    act: (p) => p.click('#mo-next'), halves: 2 },
  { name: 'Select: the list from its field (issue 193)', url: 'demo/index.html#forms', box: '.s4-text-field:has(> .s4-text-field-select)', pad: [16, 200],
    act: (p) => p.click('.s4-text-field > .s4-text-field-select') },
];
const FR = [0.25, 0.5, 0.75, 1];

const browser = await pw[browserName].launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'dark' });
const rows = [];
for (const s of SCENES) {
  const page = await ctx.newPage();
  await page.goto(base + s.url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready.then(() => 0));
  if (s.setup) { await s.setup(page); await page.waitForTimeout(800); }
  await page.locator(s.box).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const bb = await page.locator(s.box).first().boundingBox();
  const clip = { x: 0, y: Math.max(0, bb.y - s.pad[0]), width: 390, height: Math.min(844, bb.height + s.pad[0] + s.pad[1] + 16) };
  await page.evaluate(arm);
  await s.act(page);
  const end = await page.evaluate(take);
  if (!end) throw new Error(`${s.name}: nothing moved in ${browserName}`);
  const shots = [];
  let ms = end, len = end;
  /* Switch comes in halves (the old view leaves, then the new one comes in): each half is held in turn */
  for (let half = 0; half < (s.halves || 1); half++) {
    if (half) { await page.evaluate(arm); await page.evaluate(() => (window.__fmid || []).forEach((a) => a.finish())); len = await page.evaluate(take); if (!len) break; ms += len; }
    const last = half === (s.halves || 1) - 1;
    for (const f of last ? FR : [0.5]) {
      await page.evaluate(seek, f * len); await page.evaluate(() => new Promise((r) => requestAnimationFrame(r)));
      shots.push([(await page.screenshot({ clip })).toString('base64'), (s.halves ? (half ? 'coming in ' : 'leaving ') : '') + (f < 1 ? Math.round(f * 100) + '%' : 'landed')]);
    }
  }
  rows.push({ name: s.name, shots, ms: Math.round(ms) });
  await page.close();
}
/* the sheet: a plain page of the frames, captioned */
const page = await ctx.newPage();
const cols = Math.max(...rows.map((r) => r.shots.length));
await page.setViewportSize({ width: cols * 390 + (cols + 1) * 12, height: 400 });
await page.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:12px;background:#000;color:#ddd;font:14px system-ui}
h2{font-size:15px;margin:12px 0 6px}div{display:grid;grid-template-columns:repeat(${cols},390px);gap:12px}figure{margin:0}img{width:390px;display:block;border:1px solid #333}
figcaption{padding:4px 0;color:#aaa}</style><h1 style="font-size:17px;margin:0">Motion fixes, ${browserName}, 390 dark (round 0070)</h1>
${rows.map((r) => `<h2>${r.name} (${r.ms}ms)</h2><div>${r.shots.map(([b, cap]) => `<figure><img src="data:image/png;base64,${b}"><figcaption>${cap}</figcaption></figure>`).join('')}</div>`).join('')}`);
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, await page.screenshot({ fullPage: true }));
console.log(`frames: ${rows.map((r) => `${r.name} ${r.ms}ms`).join('; ')} -> ${outFile}`);
await browser.close(); server.close();
