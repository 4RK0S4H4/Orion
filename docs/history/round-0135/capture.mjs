#!/usr/bin/env node
/* The capture behind the Browser Parts lab (round 135, GitHub #36; it ran in CI on a throwaway branch, kept here as the record):
   (explore/native-chrome.html), in Chromium with the classic scrollbars a Windows or Linux desktop draws:
     1. the fade proof: does a scrollbar thumb's color animate? Four ways, each a 2s linear transition, sampled on screen;
     2. question 1's clips: the scene (explore/native-chrome-frame.html) with each option, the pointer driven through it
        (point, scroll, the bar, drag, the glass menu, the code block sideways, leave), a JPEG per moment;
     3. question 2's stills: a selection across the page and a pane, each option, light and dark, an accent and none;
     4. the numbers on the cards: each paint's contrast on what it sits on.
   Everything goes into the log between markers (artifacts cannot be downloaded where the lab is built):
     NC-PROOF <json>, NC-MEASURE <json>, NCF-BEGIN <name> <json meta>, NCF <name> <base64 chunk>, NCF-END <name>
     node docs/history/round-0135/capture.mjs [--only=proof,clips,stills,measure,debug] */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import * as Q from '../../../skill/orion/scripts/quiet.mjs';
import { launchOptions } from '../../../skill/orion/scripts/midmotion.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
let pw; try { pw = await import('playwright'); } catch { pw = createRequire(join(root, 'x.js'))('playwright'); }
const ONLY = ((process.argv.find((a) => a.startsWith('--only=')) || '').slice(7) || 'proof,clips,stills,measure,debug').split(',');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const server = createServer((req, res) => { const f = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise((r) => server.listen(0, r));
const BASE = `http://127.0.0.1:${server.address().port}/explore/native-chrome-frame.html`;
const browser = await pw.chromium.launch(launchOptions('chromium', { scrollbars: true }));
console.log('chromium', browser.version());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function emit(name, meta, buf) {
  const b = buf.toString('base64');
  console.log('NCF-BEGIN ' + name + ' ' + JSON.stringify(meta));
  for (let i = 0; i < b.length; i += 8000) console.log('NCF ' + name + ' ' + b.slice(i, i + 8000));
  console.log('NCF-END ' + name);
}

/* ---------- 1. the fade proof ---------- */
if (ONLY.includes('proof')) {
  const ctx = await browser.newContext({ viewport: { width: 700, height: 1000 }, deviceScaleFactor: 1, colorScheme: 'light' });
  const page = await ctx.newPage(), px = await ctx.newPage();
  await px.setContent('<canvas width="1" height="1"></canvas>');
  const read = async (buf) => px.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.querySelector('canvas').getContext('2d'); c.clearRect(0, 0, 1, 1); c.drawImage(i, 0, 0, 1, 1, 0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); }, buf.toString('base64'));
  await page.setContent(`<!doctype html><style>
    @property --t { syntax: '<color>'; inherits: true; initial-value: transparent; }
    body { margin: 0; display: flex; flex-wrap: wrap; gap: 20px; padding: 20px; background: #fff; }
    .s { inline-size: 140px; block-size: 200px; overflow: auto; background: #fff; }
    .s > div { block-size: 400px; }
    .s::-webkit-scrollbar { width: 20px; } .s::-webkit-scrollbar-track { background: #fff; }
    #p1 { --t: #ffffff; transition: --t 2s linear; } #p1:hover { --t: #000000; } #p1::-webkit-scrollbar-thumb { background: var(--t); }
    #p2::-webkit-scrollbar-thumb { background-color: #ffffff; transition: background-color 2s linear; } #p2:hover::-webkit-scrollbar-thumb { background-color: #000000; }
    #p3 { scrollbar-color: #ffffff #ffffff; transition: scrollbar-color 2s linear; } #p3:hover { scrollbar-color: #000000 #ffffff; }
    #p4 { --t: #ffffff; transition: --t 2s linear; } #p4[data-on] { --t: #000000; } #p4::-webkit-scrollbar-thumb { background: var(--t); }
    #h1::-webkit-scrollbar-thumb { background: #ffffff; } #h1::-webkit-scrollbar-thumb:hover { background: #000000; }
    #h2 { --t: #ffffff; } #h2::-webkit-scrollbar-thumb { background: var(--t); } #h2::-webkit-scrollbar-thumb:hover { background-color: #000000; }
    #h3::-webkit-scrollbar-thumb { background: #ffffff; } #h3::-webkit-scrollbar-thumb:active { background: #000000; }
    :root:is(.x, :root) #h4::-webkit-scrollbar-thumb { background: #ffffff; } :root:is(.x, :root) #h4::-webkit-scrollbar-thumb:hover { background: #000000; }
    :root #h5::-webkit-scrollbar-thumb { background: #ffffff; } :root #h5::-webkit-scrollbar-thumb:hover { background: #000000; }
    :root[data-k="A"] .k6::-webkit-scrollbar-thumb { background: #ffffff; } :root[data-k="A"] .k6::-webkit-scrollbar-thumb:hover { background-color: #000000; }
    :root[data-k="A"] .k7 { --u: #ffffff; transition: --u 90ms; } :root[data-k="A"] .k7:hover { --u: #808080; } :root[data-k="A"] .k7::-webkit-scrollbar-thumb { background: var(--u); } :root[data-k="A"] .k7::-webkit-scrollbar-thumb:hover { background-color: #000000; }
    :root[data-k="A"] .k8 { --u: #ffffff; } :root[data-k="A"] .k8:hover { --u: #808080; } :root[data-k="A"] .k8::-webkit-scrollbar-thumb { background: var(--u); } :root[data-k="A"] .k8::-webkit-scrollbar-thumb:hover { background-color: #000000; }
    body .k9::-webkit-scrollbar-thumb { background: #ffffff; } body .k9::-webkit-scrollbar-thumb:hover { background: #000000; }
    .s.k10::-webkit-scrollbar-thumb { background: #ffffff; } .s.k10::-webkit-scrollbar-thumb:hover { background: #000000; }
    :root:is([data-k="A"], [data-k="B"]) .k11 { --u: #ffffff; } :root:is([data-k="A"], [data-k="B"]) .k11::-webkit-scrollbar { width: 20px; }
    :root:is([data-k="A"], [data-k="B"]) .k11::-webkit-scrollbar-thumb { background: var(--u); }
    .k11.k11.k11.k11::-webkit-scrollbar-thumb:hover { background-color: #000000; }
    @property --u { syntax: '<color>'; inherits: true; initial-value: transparent; }
    </style><div class="s" id="p1"><div></div></div><div class="s" id="p2"><div></div></div><div class="s" id="p3"><div></div></div><div class="s" id="p4"><div></div></div>
    <div class="s" id="h1"><div></div></div><div class="s" id="h2"><div></div></div><div class="s" id="h3"><div></div></div><div class="s" id="h4"><div></div></div>
    <div class="s" id="h5"><div></div></div><div class="s k6" id="h6"><div></div></div><div class="s k7" id="h7"><div></div></div><div class="s k8" id="h8"><div></div></div>
    <div class="s k9" id="h9"><div></div></div><div class="s k10" id="h10"><div></div></div><div class="s k11" id="h11"><div></div></div>`);
  await page.evaluate(() => document.documentElement.setAttribute('data-k', 'A'));
  /* the thumb's own states: the pointer on the thumb (hover), and pressed on it (active), each after a still moment */
  const hov = [];
  for (const [id, what, press] of [['h1', 'thumb :hover, a plain color', false], ['h2', 'thumb :hover over a var() paint', false], ['h3', 'thumb :active (pressed on it)', true], ['h4', 'thumb :hover behind :root:is()', false], ['h5', 'thumb :hover behind :root and a space', false], ['h6', 'thumb :hover behind an attribute on :root and a class', false], ['h7', 'as A: a registered paint the scroller transitions on its own :hover, and the thumb :hover', false], ['h8', 'as h7 with no transition', false], ['h9', 'thumb :hover behind body and a space', false], ['h10', 'thumb :hover on two classes, no combinator', false], ['h11', "the lab's own rules: the pill's rest behind :root:is() and a class, its :hover on the class written four times", false]]) {
    await page.mouse.move(690, 990); await sleep(300);
    const r = await page.evaluate((id) => { const e = document.getElementById(id); e.scrollIntoView({ inline: 'center' }); const b = e.getBoundingClientRect(); return { x: b.right - 7, y: b.top + 50 }; }, id);
    const clip = { x: Math.round(r.x), y: Math.round(r.y), width: 1, height: 1 };
    const before = (await read(await page.screenshot({ clip })))[0];
    await page.mouse.move(r.x - 40, r.y); await page.mouse.move(r.x, r.y, { steps: 3 }); await sleep(150);
    if (press) await page.mouse.down();
    await page.mouse.move(r.x, r.y + 1); await sleep(150);
    const after = (await read(await page.screenshot({ clip })))[0];
    if (press) await page.mouse.up();
    hov.push({ id, what, before, after, applies: after < 128 });
    console.log(`proof ${id}: ${what}: before ${before}, on it ${after}`);
  }
  console.log('NC-HOVER ' + JSON.stringify(hov));
  const ways = [['p1', 'a registered color (@property) on the scroller, transitioned; the thumb paints var()', 'hover'],
    ['p2', 'a transition on ::-webkit-scrollbar-thumb itself (background-color)', 'hover'],
    ['p3', 'the standard scrollbar-color, transitioned', 'hover'],
    ['p4', 'the registered color, turned on by an attribute (as "while it scrolls" would)', 'attr']];
  const proof = [];
  for (const [id, what, how] of ways) {
    await page.mouse.move(690, 990); await page.evaluate(() => document.querySelectorAll('[data-on]').forEach((e) => e.removeAttribute('data-on'))); await sleep(2300);
    const r = await page.evaluate((id) => { const e = document.getElementById(id).getBoundingClientRect(); return { x: e.right - 7, y: e.top + 50 }; }, id);
    const clip = { x: Math.round(r.x), y: Math.round(r.y), width: 1, height: 1 };
    const t0 = Date.now();
    if (how === 'hover') await page.mouse.move(r.x - 60, r.y + 60); else await page.evaluate((id) => document.getElementById(id).setAttribute('data-on', ''), id);
    const samples = [];
    while (Date.now() - t0 < 2600) { const t = Date.now() - t0; samples.push([t, (await read(await page.screenshot({ clip })))[0]]); await sleep(120); }
    /* and back out: does it fade out too? */
    const t1 = Date.now(); const back = [];
    if (how === 'hover') await page.mouse.move(690, 990); else await page.evaluate((id) => document.getElementById(id).removeAttribute('data-on'), id);
    while (Date.now() - t1 < 2600) { const t = Date.now() - t1; back.push([t, (await read(await page.screenshot({ clip })))[0]]); await sleep(120); }
    const mid = (s) => s.filter(([, v]) => v > 8 && v < 247).length;
    proof.push({ id, what, in: samples, out: back, inBetweenIn: mid(samples), inBetweenOut: mid(back), animates: mid(samples) >= 3 && mid(back) >= 3, endIn: samples[samples.length - 1][1], endOut: back[back.length - 1][1] });
    console.log(`proof ${id}: ${what}: in ${samples.map(([t, v]) => t + 'ms=' + v).join(' ')} | out ${back.map(([t, v]) => t + 'ms=' + v).join(' ')}`);
  }
  console.log('NC-PROOF ' + JSON.stringify(proof.map(({ in: a, out: b, ...rest }) => rest)));
  await ctx.close();
}

/* ---------- 2. question 1's clips ---------- */
const W = 560, H = 340;
if (ONLY.includes('clips')) {
  for (const opt of ['A', 'B', 'C']) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, colorScheme: 'dark' });
    const page = await ctx.newPage();
    await Q.arm(page); await page.goto(`${BASE}?s=scroll&theme=dark&q1=${opt}&cursor`); await Q.ready(page); await Q.quiet(page);
    const frames = []; let start = Date.now();
    const snap = async (cap, at) => {
      const t = Date.now() - at; const buf = await page.screenshot({ type: 'jpeg', quality: 88 });
      frames.push({ cap: cap.replace('{ms}', t), t: Date.now() - start, buf });
    };
    const box = (sel) => page.evaluate((sel) => { const e = document.querySelector(sel), r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2, bar: e.offsetWidth - e.clientWidth, st: e.scrollTop, sh: e.scrollHeight, ch: e.clientHeight, corner: parseFloat(getComputedStyle(e).getPropertyValue('--nc-corner')) || 0 }; }, sel);
    const timed = async (cap, at, list) => { for (const ms of list) { const w = ms - (Date.now() - at); if (w > 0) await sleep(w); await snap(cap, at); } };
    await page.mouse.move(W / 2, 14); await Q.quiet(page); await sleep(400);
    start = Date.now();
    await snap('At rest: the pointer is on the title', Date.now());
    /* a fade lasts State (90ms), shorter than a screenshot takes: the moments around one are shown ten times slower (the
       page's animation clock at a tenth, DevTools' Animation.setPlaybackRate), captioned with the page's own time */
    const cdp = await ctx.newCDPSession(page); await cdp.send('Animation.enable');
    const slow = async (on) => cdp.send('Animation.setPlaybackRate', { playbackRate: on ? 0.1 : 1 });
    const L = await box('.nc-list');
    await slow(true);
    let at = Date.now(); await page.mouse.move(L.cx, L.cy); at = Date.now();
    for (const ms of [0, 200, 450, 700, 1000, 1500]) { const w = ms - (Date.now() - at); if (w > 0) await sleep(w); const t = Math.round((Date.now() - at) / 10); await snap(opt === 'A' ? `The pointer enters the list (${t} ms; shown 10 times slower)` : `The pointer enters the list (${t} ms)`, at); }
    await slow(false);
    for (let i = 0; i < 3; i++) { at = Date.now(); await page.mouse.wheel(0, 90); await snap('Scrolling the list with the wheel', at); await sleep(90); }
    at = Date.now(); await timed('The list stops; the pointer stays on it ({ms} ms)', at, [400, 900]);
    /* the thumb's middle, from the scroller's own numbers (A and B: no arrows, the track inset half a corner; C: the system's
       arrows, as tall as the bar is wide) */
    const L2 = await box('.nc-list');
    console.log(`clip ${opt}: list ${JSON.stringify(L2)}, menu ${JSON.stringify(await box('.nc-menu'))}, code ${JSON.stringify(await box('.nc-code pre'))}`);
    if (!(L2.sh > L2.ch)) throw new Error('the list does not scroll');
    const inset = opt === 'C' ? L2.bar : L2.corner / 2, track = L2.ch - 2 * inset, thumb = Math.max(32, track * L2.ch / L2.sh);
    const ty = L2.y + inset + (track - thumb) * (L2.st / (L2.sh - L2.ch)) + thumb / 2, tx = L2.x + L2.w - L2.bar / 2;
    /* the firm paint, proven: the bar's room just above the pointer, the drawn pointer hidden, before and on the bar (the
       PNGs go to the log as NC-FIRM; the round's notes read them) */
    const room = { x: Math.round(L2.x + L2.w - L2.bar), y: Math.round(ty - 12), width: Math.max(1, Math.round(L2.bar)), height: 6 };
    const peak = async (k) => { await page.evaluate(() => { document.querySelector('.nc-cursor').style.visibility = 'hidden'; }); const b = await page.screenshot({ clip: room }); await page.evaluate(() => { document.querySelector('.nc-cursor').style.visibility = ''; }); console.log(`NC-FIRM ${opt} ${k} ${b.toString('base64')}`); };
    await peak('off-the-bar');
    at = Date.now(); await page.mouse.move(tx, ty, { steps: 4 }); at = Date.now();
    await timed('The pointer on the bar ({ms} ms)', at, [0, 150]);
    await peak('on-the-bar');
    await page.mouse.down();
    for (let i = 1; i <= 3; i++) { at = Date.now(); await page.mouse.move(tx, ty + i * 14, { steps: 2 }); await snap('Dragging the bar', at); }
    await page.mouse.up(); at = Date.now(); await snap('Let go, still on the bar', at);
    const M = await box('.nc-menu');
    at = Date.now(); await page.mouse.move(M.cx, M.cy, { steps: 6 }); at = Date.now();
    await timed('The pointer moves to the glass menu ({ms} ms)', at, [0, 130]);
    for (let i = 0; i < 2; i++) { at = Date.now(); await page.mouse.wheel(0, 70); await snap('Scrolling the menu', at); await sleep(90); }
    const T = await box('.nc-code pre');
    at = Date.now(); await page.mouse.move(T.cx, T.cy, { steps: 6 }); at = Date.now();
    await timed('The pointer moves to the code block ({ms} ms)', at, [0, 130]);
    for (let i = 0; i < 2; i++) { at = Date.now(); await page.mouse.wheel(90, 0); await snap('Scrolling the code sideways', at); await sleep(90); }
    at = Date.now(); await page.mouse.move(W / 2, 14, { steps: 4 }); at = Date.now();
    await timed('The pointer leaves, back on the title ({ms} ms)', at, [0, 300]);
    /* the code block last scrolled about 0.1s before the pointer left; "while it scrolls" ends 0.7s after the last scroll */
    const w0 = 560 - (Date.now() - at); if (w0 > 0) await sleep(w0);
    await slow(true); const base = Date.now() - at;
    for (const ms of [600, 800, 1100, 1400, 1800, 2400, 3200]) { const w = ms - (Date.now() - at); if (w > 0) await sleep(w); const t = base + Math.round((Date.now() - at - base) / 10); await snap(opt === 'A' ? `After the scroll, the pills fade (${t} ms after leaving; shown 10 times slower)` : `After the scroll (${t} ms after leaving)`, at); }
    await slow(false); await sleep(300); await snap('Back at rest', Date.now());
    console.log('NC-CLIP ' + JSON.stringify({ opt, w: W, h: H, dsf: 2, frames: frames.map(({ cap, t }) => ({ cap, t })) }));
    frames.forEach((f, i) => emit(`q1-${opt}-${String(i).padStart(2, '0')}`, { cap: f.cap, t: f.t }, f.buf));
    await ctx.close();
  }
}

/* ---------- 3. question 2's stills ---------- */
if (ONLY.includes('stills')) {
  const combos = [['A', 'light', 'green'], ['A', 'dark', 'green'], ['A', 'light', 'none'], ['A', 'dark', 'none'], ['B', 'light', 'none'], ['B', 'dark', 'none'], ['C', 'light', 'none'], ['C', 'dark', 'none']];
  for (const [o, theme, seed] of combos) {
    const opt = o;
    const ctx = await browser.newContext({ viewport: { width: W, height: 250 }, deviceScaleFactor: 2, colorScheme: theme });
    const page = await ctx.newPage();
    await Q.arm(page); await page.goto(`${BASE}?s=select&theme=${theme}&seed=${seed}&q2=${opt}`); await Q.ready(page); await Q.quiet(page);
    await page.evaluate(() => {
      const a = document.getElementById('nc-sel-a').firstChild, b = document.getElementById('nc-sel-b').firstChild, r = document.createRange();
      r.setStart(a, a.data.indexOf('estimated')); r.setEnd(b, b.data.indexOf(' and asked'));
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    });
    await sleep(200);
    emit(`q2-${o}-${theme}-${seed}`, { opt: o, theme, seed }, await page.screenshot({ type: 'jpeg', quality: 90 }));
    await ctx.close();
  }
}

/* ---------- 4. the numbers ---------- */
if (ONLY.includes('measure')) {
  const out = [];
  for (const theme of ['light', 'dark']) for (const seed of ['none', 'green']) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, colorScheme: theme });
    const page = await ctx.newPage();
    await Q.arm(page); await page.goto(`${BASE}?s=select&theme=${theme}&seed=${seed}`); await Q.ready(page); await Q.quiet(page);
    out.push(await page.evaluate(({ theme, seed }) => {
      const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d', { willReadFrequently: true });
      const probe = (v, where) => { const p = document.createElement('span'); p.style.color = v; (where || document.body).appendChild(p); const s = getComputedStyle(p).color; p.remove(); return s; };
      const over = (fg, bg) => { x.clearRect(0, 0, 1, 1); x.fillStyle = bg; x.fillRect(0, 0, 1, 1); x.fillStyle = fg; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); };
      const lum = (rgb) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]); };
      const cr = (a, b) => { const l1 = lum(a), l2 = lum(b); return Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100; };
      const hex = (rgb) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
      const page = probe('var(--md-sys-color-surface)'), pane = getComputedStyle(document.querySelector('.s4-pane')).backgroundColor;
      const code = probe('var(--md-sys-color-surface-container)'), on = probe('var(--md-sys-color-on-surface)');
      const glass = getComputedStyle(document.querySelector('.nc-menu')).backgroundColor;
      /* the glass over the two ends every backdrop sits between (its blur changes nothing over a flat color) */
      const grounds = { page, pane, code, glassOverWhite: 'rgb(' + over(glass, '#fff').join(',') + ')', glassOverBlack: 'rgb(' + over(glass, '#000').join(',') + ')' };
      const r = { theme, seed, glass, grounds: {}, q1: {}, q2: {} };
      for (const [k, g] of Object.entries(grounds)) r.grounds[k] = hex(over(g, '#000'));
      for (const name of ['quiet', 'firm', 'tint']) {
        const v = probe(`var(--nc-${name})`); r.q1[name] = {};
        for (const [k, g] of Object.entries(grounds)) { const bg = over(g, '#000'), fg = over(v, g); r.q1[name][k] = { color: hex(fg), contrast: cr(fg, bg) }; }
      }
      const pc = probe('var(--md-sys-color-primary-container)'), opc = probe('var(--md-sys-color-on-primary-container)');
      const sc = probe('var(--md-sys-color-secondary-container)'), osc = probe('var(--md-sys-color-on-secondary-container)');
      const strong = probe(theme === 'light' ? 'color-mix(in srgb, var(--md-sys-color-on-surface) 34%, transparent)' : 'color-mix(in srgb, var(--md-sys-color-on-surface) 25%, transparent)');
      r.q2.A = {}; r.q2.A2 = {}; r.q2.B = {};
      for (const [k, g] of Object.entries({ page, pane })) {
        const bg = over(g, '#000'), a = over(pc, g), b = over(strong, g), onc = over(on, '#000'), opcc = over(opc, '#000');
        r.q2.A[k] = { fill: hex(a), fromGround: cr(a, bg), words: cr(opcc, a), wordsOutside: cr(onc, bg) };
        r.q2.B[k] = { fill: hex(b), fromGround: cr(b, bg), words: cr(onc, b) };
        const a2 = over(sc, g), osc2 = over(osc, '#000'); r.q2.A2[k] = { fill: hex(a2), fromGround: cr(a2, bg), words: cr(osc2, a2) };
      }
      return r;
    }, { theme, seed }));
    await ctx.close();
  }
  console.log('NC-MEASURE ' + JSON.stringify(out));
}
/* ---------- 5. why the page checker saw the lab's page scrollbar come and go (a temporary look) ---------- */
if (ONLY.includes('debug')) {
  for (const lab of ['explore/native-chrome.html', 'explore/review-mono-selection.html']) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light', deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await Q.arm(page); await page.goto(BASE.replace('explore/native-chrome-frame.html', lab)); await Q.ready(page); await Q.quiet(page);
    const state = (k) => page.evaluate((k) => { const d = document.documentElement, cs = getComputedStyle(d), b = getComputedStyle(document.body); return k + ' ' + JSON.stringify({ iw: innerWidth, cw: d.clientWidth, sh: d.scrollHeight, sy: scrollY, ov: cs.overflow + '/' + cs.overflowY, gutter: cs.scrollbarGutter, sw: cs.scrollbarWidth, modal: d.getAttribute('data-s4-modal'), attrs: [...d.attributes].map((a) => a.name + '=' + a.value.slice(0, 30)).join(' '), body: b.overflow + ' ' + b.height + ' ' + b.scrollbarWidth, open: [...document.querySelectorAll('dialog[open],[popover]:popover-open')].map((e) => e.className).join(',') }); }, k);
    console.log('NC-DEBUG', lab, await state('loaded'));
    const fab = await page.$('.s4-fab:has(> .s4-fab-label)');
    if (fab) {
      await fab.scrollIntoViewIfNeeded(); await Q.quiet(page); console.log('NC-DEBUG', lab, await state('fab in view'));
      await fab.evaluate((e) => e.toggleAttribute('data-collapsed')); await sleep(30); console.log('NC-DEBUG', lab, await state('fab toggled +30ms'));
      await sleep(600); console.log('NC-DEBUG', lab, await state('fab toggled +630ms'));
    } else console.log('NC-DEBUG', lab, 'no FAB with a label');
    await ctx.close();
  }
}
await browser.close(); server.close();
