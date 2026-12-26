#!/usr/bin/env node
/* Orion button group labels test (round 111, decision 0112: labels change under the pill). On
   components/button-group/button-group.html in Chromium at 390 wide:
   1. frame by frame: a slide is frozen at 0, 25, 50, 75 and 100% (each way) in light and dark, on words, icons, a large
      size, glass and a group with a disabled option; at every frame each label's copy in the ink is on its label (within
      1px, the same number of lines), every pixel under the pill is the ink's (the page with the real labels hidden draws
      the same) and every pixel outside it the track's (the page with the ink hidden draws the same): a wipe that follows
      the pill, nothing doubled;
   2. no timed recolor: the selected option's own label is the color of the others, no label waits to change color;
   3. the copies are decoration: the ink is aria-hidden, holds nothing focusable, no id, cannot be selected, and its words
      are the options' own, written again when an option's words change (S4.transition.swap) and measured again when the
      direction, the scale dial or the room changes (right to left, larger text, a group that wraps);
   4. one button group, not two: the keyboard (arrows move focus, Space and Enter press, Home and End, a disabled option
      skipped), clicks and s4-change, S4.buttonGroup.set and value, several at once (fills in place and fuses, no ink),
      glass (the glass is the track), the calm trailing copy (the back pill on calm Ink, the front on Ink, each copy of the
      labels on its own pill's timing), hover and press on the selected option leave its words alone, reduced motion
      (the pill jumps), forced colors (no ink, system colors);
   5. the first move after the page opens, or after a resize, slides (round 123 finding 9): the ink is marked to slide before
      its place is written; the same tap on the old order (written, measured, then marked) is seen to jump.
   Usage: node tests/group-labels.mjs */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import { inflateSync } from 'node:zlib';
import * as Q from '../skill/orion/scripts/quiet.mjs';   /* waits on the page's own state, not fixed sleeps (issue #30) */

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer((req, res) => {
  const file = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const PAGE = 'http://127.0.0.1:' + server.address().port + '/components/button-group/button-group.html';
let fails = 0;
const expect = (ok, what, got) => { console.log(`  ${ok ? 'ok' : 'FAIL'}  ${what}${ok ? '' : '  got: ' + JSON.stringify(got).slice(0, 400)}`); if (!ok) fails++; };

/* a small PNG reader (8-bit RGB or RGBA, as Playwright writes them) */
function png(buf) {
  let p = 8, w = 0, h = 0, type = 6; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), kind = buf.toString('ascii', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (kind === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); type = data[9]; } else if (kind === 'IDAT') idat.push(data); else if (kind === 'IEND') break;
    p += 12 + len;
  }
  const bpp = type === 2 ? 3 : 4, raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, out = new Uint8Array(w * h * bpp);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, row = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[row + x - bpp] : 0, b = y ? out[row - stride + x] : 0, c = x >= bpp && y ? out[row - stride + x - bpp] : 0;
      let v = raw[src + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[row + x] = v & 255;
    }
  }
  return { w, h, bpp, px: out };
}

const browser = await pw.chromium.launch({ args: ['--disable-lcd-text'] });
const errs = [];
async function open(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, ...opts });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await Q.arm(p); await p.goto(PAGE); await Q.ready(p);
  await p.addStyleTag({ content: '.__r1 > :is(.s4-button,.s4-icon-button), .__r2 > :is(.s4-button,.s4-icon-button) { transition: none !important } .__r1 > :is(.s4-button,.s4-icon-button) { color: transparent !important } .__r1 > :is(.s4-button,.s4-icon-button) .s4-icon { opacity: 0 !important } .__r2 > .s4-button-group-ink { visibility: hidden !important }' });
  return p;
}
const G = (label) => `.s4-button-group[aria-label="${label}"]`;
const values = (p, sel) => p.evaluate((sel) => [...document.querySelector(sel).children].filter((b) => b.matches('.s4-button, .s4-icon-button')).map((b) => b.value || b.textContent.trim() || b.getAttribute('aria-label')), sel);
const finish = (p, sel) => p.evaluate((sel) => document.querySelector(sel).querySelector(':scope > .s4-button-group-ink').getAnimations({ subtree: true }).forEach((a) => { try { a.finish(); } catch (e) { /* gone */ } }), sel);
/* the copies against their labels: the largest offset of their words, and how many copies are on another number of lines */
const align = (p, sel) => p.evaluate((sel) => {
  const g = document.querySelector(sel), ink = g.querySelector(':scope > .s4-button-group-ink');
  const items = [...g.children].filter((b) => b.matches('.s4-button, .s4-icon-button'));
  const rects = (el) => { const r = document.createRange(); r.selectNodeContents(el); return [...r.getClientRects()].filter((x) => x.width > 0.5); };
  let worst = 0, lines = 0, glyphs = 0;
  [...ink.children].forEach((pill) => items.forEach((b, i) => {
    const a = rects(b), c = rects((pill.querySelector('s4-w4') || pill.firstElementChild).children[i]);
    if (a.length !== c.length) lines++;
    a.forEach((x, k) => { if (c[k]) { glyphs++; worst = Math.max(worst, Math.abs(x.left - c[k].left), Math.abs(x.top - c[k].top), Math.abs(x.width - c[k].width), Math.abs(x.height - c[k].height)); } });
  }));
  return { worst, lines, glyphs };
}, sel);
/* freeze a slide from `from` to `to` at fraction f of its longest animation; returns how many animations it froze */
async function freeze(p, sel, from, to, f) {
  await p.evaluate(({ sel, from }) => S4.buttonGroup.set(document.querySelector(sel), from), { sel, from });
  await finish(p, sel); await Q.quiet(p);
  return p.evaluate(({ sel, to, f }) => new Promise((done) => {
    const g = document.querySelector(sel); S4.buttonGroup.set(g, to);
    requestAnimationFrame(() => requestAnimationFrame(() => {   /* the ink moves in the frame that draws the press, with every other part (decision 0145) */
      const an = g.querySelector(':scope > .s4-button-group-ink').getAnimations({ subtree: true });
      const end = Math.max(0, ...an.map((a) => a.effect.getComputedTiming().endTime));
      an.forEach((a) => { a.pause(); a.currentTime = Math.min(f * end, a.effect.getComputedTiming().endTime); });
      requestAnimationFrame(() => requestAnimationFrame(() => done(an.length)));
    }));
  }), { sel, to, f });
}
/* pixels: under the pill the frame is the ink's alone, outside it the track's alone */
async function pixels(p, sel) {
  const geo = await p.evaluate((sel) => {
    const g = document.querySelector(sel), r = g.getBoundingClientRect();
    return { box: { x: r.left, y: r.top, width: r.width, height: r.height }, pills: [...g.querySelector(':scope > .s4-button-group-ink').children].map((q) => { const b = ((el) => { const r = el.getBoundingClientRect(); if (!el.classList.contains('s4-win')) return r; let l = r.left, t = r.top, R = r.right, B = r.bottom; for (const n of el.querySelectorAll('s4-w1, s4-w2, s4-w3')) { const q = n.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); } return new DOMRect(l, t, R - l, B - t); })(q); return [b.left, b.top, b.right, b.bottom, parseFloat(getComputedStyle(q).borderTopLeftRadius)]; }) };
  }, sel);
  const shot = async () => png(await p.screenshot({ clip: geo.box }));
  const frame = await shot();
  await p.evaluate((sel) => document.querySelector(sel).classList.add('__r1'), sel); const ink = await shot();
  await p.evaluate((sel) => { const g = document.querySelector(sel); g.classList.remove('__r1'); g.classList.add('__r2'); }, sel); const track = await shot();
  await p.evaluate((sel) => document.querySelector(sel).classList.remove('__r2'), sel);
  const inside = (x, y, d) => geo.pills.some(([l, t, r, b, rad]) => {
    const L = l + d, T = t + d, R = r - d, B = b - d; if (x < L || x > R || y < T || y > B) return false;
    const rr = Math.max(0, rad - d), cx = Math.min(Math.max(x, L + rr), R - rr), cy = Math.min(Math.max(y, T + rr), B - rr); return (x - cx) ** 2 + (y - cy) ** 2 <= rr * rr;
  });
  let under = 0, outside = 0, nu = 0, no = 0;
  for (let py = 0; py < frame.h; py++) for (let px = 0; px < frame.w; px++) {
    const x = geo.box.x + px / 2, y = geo.box.y + py / 2, k = (py * frame.w + px) * frame.bpp;
    const diff = (o) => Math.max(Math.abs(frame.px[k] - o.px[k]), Math.abs(frame.px[k + 1] - o.px[k + 1]), Math.abs(frame.px[k + 2] - o.px[k + 2]));
    if (inside(x, y, 2)) { nu++; if (diff(ink) > 24) under++; } else if (!inside(x, y, -2)) { no++; if (diff(track) > 24) outside++; }
  }
  return { under, outside, nu, no };
}

console.log('1. frame by frame, each label changes exactly where the pill covers it');
for (const scheme of ['light', 'dark']) {
  const p = await open({ colorScheme: scheme });
  for (const label of ['Period', 'Layout', 'Currency, large', 'Map Style', 'Pay From']) {
    const sel = G(label);
    await p.locator(sel).scrollIntoViewIfNeeded(); await Q.quiet(p);
    const v = await values(p, sel), a = v[0], z = v[v.length - 1], bad = [];
    let moved = 0;
    for (const [from, to, f] of [[a, z, 0], [a, z, 0.25], [a, z, 0.5], [a, z, 0.75], [a, z, 1], [z, a, 0.25], [z, a, 0.5], [z, a, 0.75]]) {
      moved = Math.max(moved, await freeze(p, sel, from, to, f));
      const al = await align(p, sel), px = await pixels(p, sel);
      if (al.worst > 1 || al.lines || !al.glyphs || px.under || px.outside || !px.nu) bad.push({ to, f, ...al, ...px });
      await finish(p, sel);
    }
    expect(moved >= 4 && !bad.length, `${scheme}, "${label}": at 0, 25, 50, 75 and 100% both ways the copies sit on their labels and the pixels are the ink's under the pill, the track's outside it`, { moved, bad });
  }
  await p.context().close();
}

const p = await open();
console.log('2. no timed recolor');
const colors = await p.evaluate((sel) => {
  const g = document.querySelector(sel), on = g.querySelector('[aria-pressed="true"]'), off = g.querySelector('[aria-pressed="false"]'), s = getComputedStyle(on);
  return { on: s.color, off: getComputedStyle(off).color, delay: s.transitionDelay, copy: getComputedStyle(g.querySelector('.s4-button-group-ink > :last-child')).color, ink: getComputedStyle(g.querySelector('.s4-button-group-ink > :last-child s4-w3')).backgroundColor };
}, G('Period'));
expect(colors.on === colors.off && colors.copy !== colors.on && colors.copy !== colors.ink, 'the selected option\'s own label is the color of the others; its words on the pill are the copy\'s color', colors);
expect(colors.delay.split(',').every((d) => parseFloat(d) === 0), 'no label waits to change color (no transition delay)', colors.delay);

console.log('3. the copies are decoration, and follow the labels');
const deco = await p.evaluate((sel) => {
  const g = document.querySelector(sel), ink = g.querySelector(':scope > .s4-button-group-ink'), items = [...g.children].filter((b) => b.matches('.s4-button'));
  return {
    hidden: ink.getAttribute('aria-hidden'), focusable: ink.querySelectorAll('button, a, input, [tabindex]').length, ids: ink.querySelectorAll('[id]').length,
    select: getComputedStyle(ink).userSelect, pointer: getComputedStyle(ink).pointerEvents, pills: ink.children.length,
    words: [...ink.children].every((q) => [...q.querySelector('s4-w4').children].map((c) => c.textContent.trim()).join() === items.map((b) => b.textContent.trim()).join()),
    pressed: g.querySelectorAll('[aria-pressed]').length === items.length,
  };
}, G('Period'));
expect(deco.hidden === 'true' && !deco.focusable && !deco.ids && deco.select === 'none' && deco.pointer === 'none' && deco.pills === 2 && deco.words && deco.pressed, 'the ink is aria-hidden, unfocusable, unselectable, holds no id and no option, and its words are the options\' own', deco);
const swapped = await p.evaluate(async (sel) => {
  const g = document.querySelector(sel), b = g.querySelector('[value="quarter"]');
  S4.transition.swap(b, 'Season');
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const mid = [...g.querySelectorAll('.s4-button-group-ink s4-w4 > :nth-child(3)')].map((c) => c.querySelector('.s4-swap') ? 'swap' : c.textContent);
  await (window.__s4quiet ? window.__s4quiet.idle() : new Promise((r) => setTimeout(r, 700)));
  const end = [...g.querySelectorAll('.s4-button-group-ink s4-w4 > :nth-child(3)')].map((c) => c.textContent.trim());
  S4.transition.swap(b, 'Quarter'); await (window.__s4quiet ? window.__s4quiet.idle() : new Promise((r) => setTimeout(r, 700)));
  return { mid, end };
}, G('Period'));
expect(swapped.mid.every((x) => x === 'swap') && swapped.end.every((x) => x === 'Season'), 'a label swapped with S4.transition.swap cross-fades in its copies too and lands on the new words', swapped);
let al = await align(p, G('Period'));
expect(al.worst <= 1 && !al.lines, 'after the swap the copies sit on their labels', al);
await p.evaluate(() => { document.documentElement.dir = 'rtl'; }); await Q.quiet(p);
al = await align(p, G('Period'));
expect(al.worst <= 1 && !al.lines && al.glyphs, 'right to left: the copies are measured again and sit on their labels', al);
await p.evaluate(() => { document.documentElement.dir = 'ltr'; S4.theme({ scale: 'large' }); }); await Q.quiet(p);
al = await align(p, G('Period'));
const big = await p.evaluate((sel) => { const g = document.querySelector(sel); return [getComputedStyle(g.querySelector('.s4-button')).fontSize, getComputedStyle(g.querySelector('.s4-button-group-ink s4-w4 > *')).fontSize]; }, G('Period'));
expect(al.worst <= 1 && !al.lines && big[0] === big[1], 'the scale dial: the copies take the larger type and sit on their labels', { al, big });
await p.evaluate(() => S4.theme({ scale: 'default' })); await Q.quiet(p);
const wrap = await p.evaluate(async () => {
  const box = document.createElement('div'); box.style.cssText = 'inline-size: 180px';
  box.innerHTML = '<div class="s4-button-group" data-connected data-select="single" aria-label="Wrapped" id="wrapped"><button class="s4-button" type="button" value="a" aria-pressed="true">Everything</button><button class="s4-button" type="button" value="b">Unpaid Bills</button><button class="s4-button" type="button" value="c">Paid</button></div>';
  document.querySelector('main, body').append(box); S4.init(box);
  await (window.__s4quiet ? window.__s4quiet.idle() : new Promise((r) => setTimeout(r, 300)));
  const g = box.firstChild; return new Set([...g.querySelectorAll(':scope > .s4-button')].map((b) => Math.round(b.offsetTop))).size;
});
al = await align(p, '#wrapped');
const wrapMid = await freeze(p, '#wrapped', 'a', 'c', 0.5); const al2 = await align(p, '#wrapped'); await finish(p, '#wrapped');
expect(wrap > 1 && al.worst <= 1 && !al.lines && wrapMid && al2.worst <= 1 && !al2.lines, 'a group that wraps: the copies sit on their labels on every row, at rest and while the pill moves between rows', { rows: wrap, al, al2 });

console.log('4. one button group: every behaviour still works');
const keys = await p.evaluate(async (sel) => {
  const g = document.querySelector(sel), got = []; g.addEventListener('s4-change', (e) => got.push(e.detail.value));
  S4.buttonGroup.set(g, 'Checking'); g.querySelector('[aria-pressed="true"]').focus();
  const key = (k) => g.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
  const name = () => document.activeElement.textContent.trim();
  key('ArrowRight'); const skip = name(); const still = g.querySelector('[aria-pressed="true"]').textContent.trim();
  document.activeElement.click(); await (window.__s4quiet ? window.__s4quiet.idle() : new Promise((r) => setTimeout(r, 500)));
  const r1 = ((el) => { const r = el.getBoundingClientRect(); if (!el.classList.contains('s4-win')) return r; let l = r.left, t = r.top, R = r.right, B = r.bottom; for (const n of el.querySelectorAll('s4-w1, s4-w2, s4-w3')) { const q = n.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); } return new DOMRect(l, t, R - l, B - t); })(g.querySelector(':scope > .s4-button-group-ink > :last-child')), r2 = document.activeElement.getBoundingClientRect();
  key('Home'); const home = name(); key('End'); const end = name();
  return { skip, still, got, home, end, landed: Math.abs(r1.left - r2.left) <= 1.5 && Math.abs(r1.width - r2.width) <= 1.5, tabs: [...g.querySelectorAll(':scope > .s4-button')].map((b) => b.tabIndex).join() };
}, G('Pay From'));
expect(keys.skip === 'Card' && keys.still === 'Checking' && keys.got.join() === 'Card' && keys.landed && keys.home === 'Checking' && keys.end === 'Card', 'the keyboard: an arrow moves the focus past a disabled option without pressing, pressing fires s4-change and the ink lands there, Home and End jump', keys);
const api = await p.evaluate(async (sel) => {
  const g = document.querySelector(sel); let fired = 0; g.addEventListener('s4-change', () => fired++);
  S4.buttonGroup.set(g, 'year'); await (window.__s4quiet ? window.__s4quiet.idle() : new Promise((r) => setTimeout(r, 600)));
  const v = S4.buttonGroup.value(g); S4.buttonGroup.set(g, 'month'); await (window.__s4quiet ? window.__s4quiet.idle() : new Promise((r) => setTimeout(r, 600)));
  return { v, fired, back: S4.buttonGroup.value(g) };
}, G('Period'));
expect(api.v === 'year' && api.back === 'month' && api.fired === 0, 'S4.buttonGroup.set presses and slides with no s4-change, value reads it back', api);
const multi = await p.evaluate(async (sel) => {
  const g = document.querySelector(sel), b = [...g.querySelectorAll(':scope > .s4-button, :scope > .s4-icon-button')], got = [];
  g.addEventListener('s4-change', (e) => got.push(e.detail.value.join('+')));
  b.forEach((x) => { if (x.getAttribute('aria-pressed') !== 'true') x.click(); });
  await (window.__s4quiet ? window.__s4quiet.idle() : new Promise((r) => setTimeout(r, 400)));
  const ink = g.querySelector(':scope > .s4-button-group-ink'), s = getComputedStyle(b[0]);
  return { ink: !ink || ink.hidden, s4ink: g.hasAttribute('data-s4-ink'), all: b.every((x) => x.getAttribute('aria-pressed') === 'true'), seam: s.borderStartEndRadius, fill: s.backgroundColor, fg: s.color, got };
}, G('Notify By'));
expect(multi.ink && !multi.s4ink && multi.all && parseFloat(multi.seam) === 0 && multi.fill !== 'rgba(0, 0, 0, 0)' && multi.got.length >= 1, 'several at once: each option fills in place with its own label, neighbours fuse, no ink and no copies', multi);
const glass = await p.evaluate((sel) => { const g = document.querySelector(sel), s = getComputedStyle(g); return { track: s.backgroundColor, pill: getComputedStyle(g.querySelector('.s4-button-group-ink > :last-child s4-w3')).backgroundColor, rest: getComputedStyle(g.querySelector('[aria-pressed="false"]')).color }; }, G('Map Style'));
expect(glass.track === 'rgba(0, 0, 0, 0)' && glass.pill !== glass.track, 'on glass the glass is the track and the pill is solid', glass);
const trail = await p.evaluate(async (sel) => {
  const g = document.querySelector(sel); S4.buttonGroup.set(g, 'week'); await (window.__s4quiet ? window.__s4quiet.idle() : new Promise((r) => setTimeout(r, 600)));
  S4.buttonGroup.set(g, 'year'); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const ink = g.querySelector(':scope > .s4-button-group-ink'), dur = (el) => el.getAnimations().filter((a) => a.transitionProperty === 'translate').map((a) => Math.round(a.effect.getComputedTiming().endTime));
  const out = { back: dur(ink.firstElementChild), backWords: dur(ink.firstElementChild.querySelector('s4-w4')), front: dur(ink.lastElementChild), frontWords: dur(ink.lastElementChild.querySelector('s4-w4')) };
  ink.getAnimations({ subtree: true }).forEach((a) => a.finish());
  return out;
}, G('Period'));
expect(trail.back.length === 1 && trail.front.length === 1 && trail.back[0] !== trail.front[0] && trail.backWords[0] === trail.back[0] && trail.frontWords[0] === trail.front[0], 'the calm trailing copy: the back pill on calm Ink, the front on Ink, each pill\'s words on that pill\'s own timing', trail);
await p.locator(G('Period')).scrollIntoViewIfNeeded();
const pillShot = async () => { const r = await p.evaluate((sel) => { const b = document.querySelector(sel).querySelector('[aria-pressed="true"]').getBoundingClientRect(); return { x: b.left + 6, y: b.top + 6, width: b.width - 12, height: b.height - 12 }; }, G('Period')); return p.screenshot({ clip: r }); };
const before = await pillShot();
await p.hover(`${G('Period')} [aria-pressed="true"]`); await Q.quiet(p); const hovered = await pillShot();
await p.mouse.down(); await p.waitForTimeout(200); const held = await pillShot(); await p.mouse.up(); await p.mouse.move(0, 0); await Q.quiet(p);   /* held 200ms: the press itself (a gesture), not a wait */
expect(before.equals(hovered) && before.equals(held), 'hovering and pressing the selected option leave its words on the pill unchanged (no flicker)', { hovered: before.equals(hovered), held: before.equals(held) });
expect(!errs.length, 'no console errors', errs);
await p.context().close();

const rm = await open({ reducedMotion: 'reduce' });
const jumps = await rm.evaluate(async (sel) => { const g = document.querySelector(sel); S4.buttonGroup.set(g, 'year'); await new Promise((r) => requestAnimationFrame(r)); return g.querySelector(':scope > .s4-button-group-ink').getAnimations({ subtree: true }).filter((a) => a.effect.getComputedTiming().endTime > 0).length; }, G('Period'));
al = await align(rm, G('Period'));
expect(jumps === 0 && al.worst <= 1, 'reduced motion: the pill and its words jump, on their labels', { jumps, al });
await rm.context().close();
const fc = await open({ forcedColors: 'active' });
const forced = await fc.evaluate((sel) => { const g = document.querySelector(sel), on = g.querySelector('[aria-pressed="true"]'); return { ink: getComputedStyle(g.querySelector('.s4-button-group-ink')).display, adjust: getComputedStyle(on).forcedColorAdjust }; }, G('Period'));
expect(forced.ink === 'none' && forced.adjust === 'none', 'forced colors: no ink and no copies, the selected option paints itself in system colors', forced);
await fc.context().close();

console.log('5. the first move after the page opens, or after a resize, slides (round 123 finding 9)');
/* the ink is marked to slide before its new place is written. To prove this check sees the jump, the same tap runs on the
   script as shipped and on two older orders of place(), served in its place: round 117's (written, then marked, nothing
   measured between: logged) and round 123's finding (written, measured, then marked: the browser applies the place before
   any transition exists, so the check must fail it) */
const bgSrc = readFileSync(join(root, 'components/button-group/button-group.js'), 'utf8');
const region = bgSrc.match(/( *)write\(\);[\s\S]*?placed = b;/), write = (bgSrc.match(/if \(r\) ink\.style\.cssText = [^\n]*;/) || [''])[0];
const ORDERS = {
  shipped: null,
  'round 117 (written, then marked)': `write(); ${write} b = !!(r && r.width); attr(ink, 'hidden', !b); attr(ink, 'data-animate', !!animate && placed && b); placed = b;`,
  'round 123 finding (written, measured, then marked)': `${write} copies(x, y); b = !!(r && r.width); attr(ink, 'hidden', !b); attr(ink, 'data-animate', !!animate && placed && b); placed = b;`,
};
expect(!!region && !!write, 'place() is found in button-group.js (so the older orders can be served in its place)', { region: !!region, write: !!write });
/* one tap on a group that has not moved since the page opened (or since a resize); in the frame after the click: is a
   transform transition running on the pill, and how far is the pill still from the option it goes to */
async function firstTap(order, resize) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const q = await ctx.newPage();
  q.on('pageerror', (e) => errs.push(e.message));
  if (ORDERS[order]) await q.route((u) => u.pathname.endsWith('/button-group/button-group.js'), (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: bgSrc.replace(region[0], region[1] + ORDERS[order]) }));
  await Q.arm(q); await q.goto(PAGE); await Q.ready(q);
  if (resize) { await q.setViewportSize({ width: 430, height: 844 }); await Q.quiet(q); }
  const sel = G('Period'), to = `${sel} > .s4-button[value="year"]`;
  await q.locator(sel).scrollIntoViewIfNeeded(); await Q.quiet(q);
  await q.evaluate(({ sel, to }) => {
    const g = document.querySelector(sel);
    window.__first = new Promise((done) => g.addEventListener('click', () => requestAnimationFrame(() => {
      const ink = g.querySelector(':scope > .s4-button-group-ink'), pill = ((el) => { const r = el.getBoundingClientRect(); if (!el.classList.contains('s4-win')) return r; let l = r.left, t = r.top, R = r.right, B = r.bottom; for (const n of el.querySelectorAll('s4-w1, s4-w2, s4-w3')) { const q = n.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); } return new DOMRect(l, t, R - l, B - t); })(ink.lastElementChild), t = document.querySelector(to).getBoundingClientRect();
      const running = ink.getAnimations({ subtree: true }).filter((a) => a.transitionProperty === 'translate' && a.playState === 'running').length;
      done({ running, off: Math.round(Math.abs(pill.left - t.left) * 10) / 10, marked: ink.hasAttribute('data-animate') });
    }), { once: true }));
  }, { sel, to });
  await q.click(to);
  const got = await q.evaluate(() => window.__first);
  await Q.quiet(q);
  const landed = await q.evaluate(({ sel, to }) => { const a = ((el) => { const r = el.getBoundingClientRect(); if (!el.classList.contains('s4-win')) return r; let l = r.left, t = r.top, R = r.right, B = r.bottom; for (const n of el.querySelectorAll('s4-w1, s4-w2, s4-w3')) { const q = n.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); } return new DOMRect(l, t, R - l, B - t); })(document.querySelector(sel).querySelector(':scope > .s4-button-group-ink').lastElementChild), b = document.querySelector(to).getBoundingClientRect(); return Math.abs(a.left - b.left) <= 1.5 && Math.abs(a.width - b.width) <= 1.5; }, { sel, to });
  await ctx.close();
  return { ...got, landed, slides: got.running > 0 && got.off > 2 };
}
if (region && write) {
  const opened = await firstTap('shipped', false), resized = await firstTap('shipped', true);
  expect(opened.slides && opened.landed, 'the first tap after the page opens: the pill slides (a transform transition runs and the pill is still on its way a frame later), then lands on the option', opened);
  expect(resized.slides && resized.landed, 'the first tap after a resize: the pill slides, then lands', resized);
  const r117 = await firstTap('round 117 (written, then marked)', false);
  console.log(`  info  round 117's order (written, then marked, nothing measured between): ${r117.slides ? 'slides' : 'jumps'} ${JSON.stringify(r117)}`);
  const old = await firstTap('round 123 finding (written, measured, then marked)', false);
  expect(!old.slides && old.landed, 'known bad: with the place written and measured before it is marked, the same check sees the jump (no transition, the pill already there)', old);
}

await browser.close(); server.close();
if (fails) { console.error(`\n${fails} button group label check(s) failed`); process.exit(1); }
console.log('\nbutton group labels: all checks passed');
