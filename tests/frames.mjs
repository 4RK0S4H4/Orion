#!/usr/bin/env node
/* Motion frames (round 0070): a contact sheet of the moves the owner checks on the iPhone, each held at 25, 50 and 75% and
   landed, at 390 dark: the extended FAB unfolding (issue 190), the accordion chevron's Bend (191), a Switch in its card
   (192) and a select's list hanging from its field (193). Round 0072 adds the three Safari fixes, with real taps (the
   context has touch): the FAB at rest after folding and unfolding (issue 200), a select opened by a tap and the option it
   focused (201), and the select closing, its words leaving before its glass (202); and prints what it measured (the FAB
   label's width against its words before and after the fonts, the ring on the focused option).
   For review, not a test: it fails only if a move does not run, or if the FAB's label is not measured again once Inter is in (issue 200).
     node tests/frames.mjs [--browser=webkit|chromium|firefox] [--out=tests/out/frames/motion-fixes.png] [--log]
   CI's webkit job writes it into its suite-output artifact, and with --log also prints the sheet (a JPEG, base64, lines
   starting "FRAMES-JPEG ") into the job's log, which can be read where the artifact cannot be downloaded. */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import * as Q from '../skill/orion/scripts/quiet.mjs';   /* waits on the page's own state, not fixed sleeps (issue #30) */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const browserName = arg('browser', 'chromium');
const outFile = resolve(root, arg('out', `tests/out/frames/motion-fixes-${browserName}.png`));
let pw;
try { pw = await import('playwright'); } catch { pw = createRequire(join(root, 'x.js'))('playwright'); }

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
let fontsHeld = null;   /* a promise while the fonts are kept back (issue 200) */
const server = createServer(async (req, res) => {
  const file = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  if (fontsHeld && extname(file) === '.woff2') await fontsHeld;
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
  /* a machine that has Inter installed sets the same words without the file: the stand-in is named, and is another face */
  if (fontsHeld && extname(file) === '.html') return res.end(readFileSync(file, 'utf8').replace('</head>', '<style>:root { --md-ref-typeface-brand: "Inter", monospace !important; --md-ref-typeface-plain: "Inter", monospace !important; }</style></head>'));
  res.end(readFileSync(file));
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
  { name: 'FAB at rest after folding and unfolding (issue 200)', url: 'components/motion/motion.html', box: '#mo-fab', pad: [24, 24], rest: true,
    setup: async (p) => { await p.$eval('#mo-fab', (f) => f.setAttribute('data-collapsed', '')); await Q.quiet(p); await p.$eval('#mo-fab', (f) => f.removeAttribute('data-collapsed')); },
    act: async () => {} },
  { name: 'Select opened by a tap: no ring on its option (issue 201)', url: 'demo/index.html#forms', box: '.s4-text-field:has(> .s4-text-field-select)', pad: [16, 200], rest: true,
    act: (p) => p.tap('.s4-text-field > .s4-text-field-select') },
  { name: 'Select closing: its words leave before its glass (issue 202)', url: 'demo/index.html#forms', box: '.s4-text-field:has(> .s4-text-field-select)', pad: [16, 200], halves: 2, halfWords: ['its words leaving ', 'its glass leaving '],
    setup: async (p) => { await p.tap('.s4-text-field > .s4-text-field-select'); },
    act: (p) => p.tap('.s4-text-field > .s4-text-field-select') },
  /* round 0076: two things seen in a WebKit sheet. A select closed by a tap on an option draws no ring on its field (only
     after a key), and its menu at rest has the glass's blur (the facts print the computed backdrop filter) */
  { name: 'Select open at rest: its glass blur (round 0076)', url: 'demo/index.html#forms', box: '.s4-text-field:has(> .s4-text-field-select)', pad: [16, 200], rest: true,
    act: (p) => p.tap('.s4-text-field > .s4-text-field-select') },
  { name: 'Select closed by a tap on an option: no ring on its field (round 0076)', url: 'demo/index.html#forms', box: '.s4-text-field:has(> .s4-text-field-select)', pad: [16, 200], rest: true,
    setup: async (p) => { await p.tap('.s4-text-field > .s4-text-field-select'); },
    act: (p) => p.locator('.s4-menu-item:visible').nth(1).tap() },
  { name: 'Select closed with keys: its field rings (round 0076)', url: 'demo/index.html#forms', box: '.s4-text-field:has(> .s4-text-field-select)', pad: [16, 200], rest: true,
    setup: async (p) => { await p.tap('.s4-text-field > .s4-text-field-select'); },
    act: async (p) => { await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); } },
];
const FR = [0.25, 0.5, 0.75, 1];
/* in the page: what the round 0072 checks look at */
function facts() {
  const out = [], f = document.querySelector('#mo-fab .s4-fab-label');
  if (f) { const r = document.createRange(); r.selectNodeContents(f); out.push(`FAB label: --_label-w ${f.style.getPropertyValue('--_label-w') || '(none)'}, words ${r.getBoundingClientRect().width.toFixed(2)}px on ${new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size} line(s), box ${f.getBoundingClientRect().width.toFixed(2)}px, white-space ${getComputedStyle(f).whiteSpace}, Inter ${document.fonts.check('16px Inter') ? 'loaded' : 'not loaded'} (${document.fonts.status})`); }
  const a = document.activeElement;
  if (a && a.closest && a.closest('.s4-menu')) { const c = getComputedStyle(a); out.push(`focused option "${a.textContent.trim()}": outline ${c.outlineStyle} ${c.outlineWidth}, :focus-visible ${a.matches(':focus-visible')}, data-s4-input ${document.documentElement.getAttribute('data-s4-input')}`); }
  if (a && a.matches && a.matches('.s4-text-field-select')) { const c = getComputedStyle(a.parentElement, '::before'); out.push(`focused field: ring ${c.outlineStyle} ${c.outlineWidth}, :focus-visible ${a.matches(':focus-visible')}, data-s4-focus ${document.documentElement.getAttribute('data-s4-focus')}, data-s4-input ${document.documentElement.getAttribute('data-s4-input')}`); }
  for (const m of document.querySelectorAll('.s4-menu')) { if (!m.checkVisibility || !m.checkVisibility()) continue; const c = getComputedStyle(m); out.push(`open menu: backdrop-filter ${c.backdropFilter || '(none)'}, -webkit-backdrop-filter ${c.webkitBackdropFilter || '(none)'}, background ${c.backgroundColor}, emerging ${m.hasAttribute('data-s4-emerge')}`); }
  return out;
}

const browser = await pw[browserName].launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'dark', hasTouch: browserName !== 'firefox' });
const notes = [];
/* the FAB's label before the fonts have loaded, as Safari met it (issue 200): the server keeps Inter back until the first look is
   taken, so that look is always of the stand-in face; once Inter is in, the label must have been measured again. The page is
   then shown deaf to its fonts (it never hears that one loaded: the old fault) and must fail, or this look sees nothing.
   A wait that is missed throws: nothing here is caught. */
const loaded = [];
for (const deaf of [false, true]) {
  const page = await ctx.newPage();
  let release; fontsHeld = new Promise((r) => { release = r; });
  if (deaf) await page.addInitScript(() => { Object.defineProperty(document.fonts, 'ready', { value: new Promise(() => {}) }); document.fonts.addEventListener = () => {}; });
  try {
    await Q.arm(page); await page.goto(base + 'components/motion/motion.html', { waitUntil: 'domcontentloaded' });
    const width = () => page.evaluate(() => { const f = document.querySelector('#mo-fab .s4-fab-label'), r = document.createRange(); r.selectNodeContents(f); return { set: parseFloat(f.style.getPropertyValue('--_label-w')), words: r.getBoundingClientRect().width, inter: [...document.fonts].some((x) => /Inter/.test(x.family) && x.status === 'loaded') }; });
    await page.waitForFunction(() => { const f = document.querySelector('#mo-fab .s4-fab-label'); return f && parseFloat(f.style.getPropertyValue('--_label-w')) > 0; }, null, { timeout: 10000 });
    const first = await width();
    if (first.inter) throw new Error('issue 200: Inter was in before the first look, so it saw nothing');
    if (!deaf) notes.push(...(await page.evaluate(facts)).map((x) => 'at load: ' + x));
    release();
    await page.waitForFunction(() => [...document.fonts].some((x) => /Inter/.test(x.family) && x.status === 'loaded') && document.fonts.status === 'loaded', null, { timeout: 10000 });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 100)))));
    const then = await width();
    if (!deaf) notes.push(...(await page.evaluate(facts)).map((x) => 'fonts ready: ' + x));
    if (Math.abs(first.words - then.words) < 1.5) throw new Error(`issue 200: the stand-in face sets the label as wide as Inter (${first.words.toFixed(1)}px), so this look cannot see the fault`);
    loaded.push({ deaf, off: Math.abs(then.set - Math.ceil(then.words)) > 1, line: `label ${first.set}px for ${first.words.toFixed(1)}px of words before Inter, ${then.set}px for ${then.words.toFixed(1)}px after` });
  } finally { release(); fontsHeld = null; await page.close(); }
}
if (loaded[0].off) throw new Error(`issue 200: the FAB's label was not measured again once Inter was in: ${loaded[0].line}`);
if (!loaded[1].off) throw new Error(`issue 200: a page that never hears its fonts load was not caught: ${loaded[1].line}`);
notes.push(`issue 200: ${loaded[0].line}; deaf to its fonts it fails as it must: ${loaded[1].line}`);
const rows = [];
for (const s of SCENES) {
  const page = await ctx.newPage();
  await Q.arm(page); await page.goto(base + s.url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready.then(() => 0));
  await page.locator(s.box).first().scrollIntoViewIfNeeded();
  await Q.quiet(page);
  if (s.setup) { await s.setup(page); await Q.quiet(page); }
  const bb = await page.locator(s.box).first().boundingBox();
  const clip = { x: 0, y: Math.max(0, bb.y - s.pad[0]), width: 390, height: Math.min(844, bb.height + s.pad[0] + s.pad[1] + 16) };
  if (s.rest) {
    /* a picture of the page at rest after the act (the FAB landed, a select open on a tap) */
    await s.act(page); await Q.quiet(page);
    notes.push(...(await page.evaluate(facts)).map((x) => `${s.name}: ${x}`));
    rows.push({ name: s.name, shots: [[(await page.screenshot({ clip })).toString('base64'), 'at rest']], ms: 0 });
    await page.close(); continue;
  }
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
      shots.push([(await page.screenshot({ clip })).toString('base64'), (s.halves ? (s.halfWords || ['leaving ', 'coming in '])[half] : '') + (f < 1 ? Math.round(f * 100) + '%' : 'landed')]);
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
for (const n of notes) console.log('  ' + n);
if (process.argv.includes('--log')) {
  const b = (await page.screenshot({ fullPage: true, type: 'jpeg', quality: 60, scale: 'css' })).toString('base64');
  for (let i = 0; i < b.length; i += 8000) console.log('FRAMES-JPEG ' + b.slice(i, i + 8000));
}
await browser.close(); server.close();
