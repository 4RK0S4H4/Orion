#!/usr/bin/env node
/* Orion navigation labels test (round 114, decision 0114: labels in their own accent, changing under the highlight). On
   components/nav-bar/nav-bar.html (390 and 800 wide) and components/nav-rail/nav-rail.html (1280 wide), in Chromium with a
   green seed:
   1. frame by frame: a slide of the highlight is frozen at 0, 25, 50, 75 and 100% (each way) in light and dark, on the bar
      (icon over label), the wide bar (icon beside label) and the rail (expanded and collapsed); at every frame each
      destination's copy in the highlight is on it (within 1px, the same number of lines), every pixel under the highlight is
      the highlight's (the page with the real destinations hidden draws the same) and every pixel outside it the bar's (the
      page with the highlight hidden draws the same): a wipe that follows the highlight, nothing doubled;
   2. no timed recolor: the current destination's own label and icon are the color of the others, nothing waits to change
      color; the copy's label and icon are --s4-color-on-nav-selected on --s4-color-nav-selected, a colored tone of the accent
      at 4.5:1 or more (decision 0143);
   3. the copies are decoration: the highlight is aria-hidden, holds no id, nothing focusable, cannot be selected or pointed
      at, and is written again when a destination's words or badge change; the rail's copies follow it expanding;
   4. one navigation, not two: clicks and s4-change, the keyboard (Tab, Enter), the focus ring drawn over the highlight on the
      current destination, a rail footer row (no sliding highlight) painting its own pill, reduced motion (the highlight and
      its copies jump), forced colors (Highlight and HighlightText).
   Usage: node tests/nav-labels.mjs */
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
const BASE = 'http://127.0.0.1:' + server.address().port + '/components/';
let fails = 0;
const expect = (ok, what, got) => { console.log(`  ${ok ? 'ok' : 'FAIL'}  ${what}${ok ? '' : '  got: ' + JSON.stringify(got).slice(0, 500)}`); if (!ok) fails++; };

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
async function open(page, opts = {}, seed = 'green') {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, ...opts });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await Q.arm(p); await p.goto(BASE + page); await Q.ready(p);
  if (seed) { await p.evaluate((seed) => S4.theme({ seed }), seed); await Q.quiet(p); }
  /* __r1: the real destinations hidden (what the highlight alone draws); __r2: the highlight hidden (what the bar alone draws) */
  await p.addStyleTag({ content: '.__r1 .s4-nav-item > * { visibility: hidden !important } .__r2 > .s4-nav-pill { visibility: hidden !important } .s4-nav-item { transition: none !important }' });
  return p;
}
const PILL = ':scope > .s4-nav-pill';
const finish = (p, sel) => p.evaluate(({ sel, PILL }) => document.querySelector(sel).querySelector(PILL).getAnimations({ subtree: true }).forEach((a) => { try { a.finish(); } catch (e) { /* gone */ } }), { sel, PILL });
const count = (p, sel) => p.evaluate((sel) => [...document.querySelector(sel).querySelectorAll('.s4-nav-item')].filter((b) => b.getClientRects().length).length, sel);
const go = (p, sel, i) => p.evaluate(({ sel, i }) => { const g = document.querySelector(sel), ok = [...g.querySelectorAll('.s4-nav-item')].filter((b) => b.getClientRects().length); g.querySelectorAll('.s4-nav-item[aria-current]').forEach((b) => b.removeAttribute('aria-current')); ok[i].setAttribute('aria-current', 'page'); }, { sel, i });
/* the copies against their destinations: the largest offset of their words and icons, and how many are on another number of lines */
const align = (p, sel) => p.evaluate(({ sel, PILL }) => {
  const g = document.querySelector(sel), layer = ((el) => el.querySelector('s4-w4') || el.firstElementChild)(g.querySelector(PILL)), items = [...g.querySelectorAll('.s4-nav-item')];
  const rects = (el) => { const r = document.createRange(); r.selectNodeContents(el); return [...r.getClientRects()].filter((x) => x.width > 0.5); };
  let worst = 0, lines = 0, glyphs = 0;
  items.forEach((b, i) => {
    if (!b.getClientRects().length) return;
    const a = rects(b), c = rects(layer.children[i]);
    if (a.length !== c.length) lines++;
    a.forEach((x, k) => { if (c[k]) { glyphs++; worst = Math.max(worst, Math.abs(x.left - c[k].left), Math.abs(x.top - c[k].top), Math.abs(x.width - c[k].width), Math.abs(x.height - c[k].height)); } });
  });
  return { worst, lines, glyphs };
}, { sel, PILL });
async function freeze(p, sel, from, to, f) {
  await go(p, sel, from); await Q.quiet(p); await finish(p, sel); await Q.quiet(p);
  await go(p, sel, to);
  return p.evaluate(({ sel, PILL, f }) => new Promise((done) => {
    requestAnimationFrame(() => {
      const an = document.querySelector(sel).querySelector(PILL).getAnimations({ subtree: true });
      const end = Math.max(0, ...an.map((a) => a.effect.getComputedTiming().endTime));
      an.forEach((a) => { a.pause(); a.currentTime = Math.min(f * end, a.effect.getComputedTiming().endTime); });
      requestAnimationFrame(() => requestAnimationFrame(() => done(an.length)));
    });
  }), { sel, PILL, f });
}
/* pixels: under the highlight the frame is the highlight's alone, outside it the bar's alone */
async function pixels(p, sel) {
  const geo = await p.evaluate(({ sel, PILL }) => {
    const g = document.querySelector(sel), r = g.getBoundingClientRect(), q = g.querySelector(PILL), b = ((el) => { const r = el.getBoundingClientRect(); if (!el.classList.contains('s4-win')) return r; let l = r.left, t = r.top, R = r.right, B = r.bottom; for (const n of el.querySelectorAll('s4-w1, s4-w2, s4-w3')) { const q = n.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); } return new DOMRect(l, t, R - l, B - t); })(q);
    return { box: { x: r.left, y: r.top, width: r.width, height: r.height }, pill: [b.left, b.top, b.right, b.bottom, parseFloat(getComputedStyle(q).borderTopLeftRadius)] };
  }, { sel, PILL });
  const shot = async () => png(await p.screenshot({ clip: geo.box }));
  const frame = await shot();
  await p.evaluate((sel) => document.querySelector(sel).classList.add('__r1'), sel); const hl = await shot();
  await p.evaluate((sel) => { const g = document.querySelector(sel); g.classList.remove('__r1'); g.classList.add('__r2'); }, sel); const bar = await shot();
  await p.evaluate((sel) => document.querySelector(sel).classList.remove('__r2'), sel);
  const [l, t, r, b, rad] = geo.pill;
  const inside = (x, y, d) => { const L = l + d, T = t + d, R = r - d, B = b - d; if (x < L || x > R || y < T || y > B) return false; const rr = Math.max(0, rad - d), cx = Math.min(Math.max(x, L + rr), R - rr), cy = Math.min(Math.max(y, T + rr), B - rr); return (x - cx) ** 2 + (y - cy) ** 2 <= rr * rr; };
  let under = 0, outside = 0, nu = 0, no = 0;
  for (let py = 0; py < frame.h; py++) for (let px = 0; px < frame.w; px++) {
    const x = geo.box.x + px / 2, y = geo.box.y + py / 2, k = (py * frame.w + px) * frame.bpp;
    const diff = (o) => Math.max(Math.abs(frame.px[k] - o.px[k]), Math.abs(frame.px[k + 1] - o.px[k + 1]), Math.abs(frame.px[k + 2] - o.px[k + 2]));
    if (inside(x, y, 2)) { nu++; if (diff(hl) > 24) under++; } else if (!inside(x, y, -2)) { no++; if (diff(bar) > 24) outside++; }
  }
  return { under, outside, nu, no };
}

console.log('1. frame by frame, each label and icon changes exactly where the highlight covers it');
const CASES = [
  ['nav-bar/nav-bar.html', '.s4-nav-bar[aria-label="Main (4 destinations)"]', 390, 'the bar'],
  ['nav-bar/nav-bar.html', '.s4-nav-bar[aria-label="Main (tablet)"]', 800, 'the wide bar'],
  ['nav-rail/nav-rail.html', '.s4-nav-rail[aria-label="Main (expanded)"] .s4-nav-rail-items', 1280, 'the expanded rail'],
  ['nav-rail/nav-rail.html', '.s4-nav-rail[aria-label="Main (collapsed)"] .s4-nav-rail-items', 1280, 'the collapsed rail'],
];
for (const scheme of ['light', 'dark']) for (const [page, sel, width, what] of CASES) {
  const p = await open(page, { colorScheme: scheme, viewport: { width, height: 900 } });
  await p.locator(sel).scrollIntoViewIfNeeded(); await Q.quiet(p);
  const n = await count(p, sel), bad = [];
  let moved = 0;
  for (const [from, to, f] of [[0, n - 1, 0], [0, n - 1, 0.25], [0, n - 1, 0.5], [0, n - 1, 0.75], [0, n - 1, 1], [n - 1, 0, 0.25], [n - 1, 0, 0.5], [n - 1, 0, 0.75]]) {
    moved = Math.max(moved, await freeze(p, sel, from, to, f));
    const al = await align(p, sel), px = await pixels(p, sel);
    if (al.worst > 1 || al.lines || !al.glyphs || px.under || px.outside || !px.nu) bad.push({ to, f, ...al, ...px });
    await finish(p, sel);
  }
  expect(moved >= 2 && !bad.length, `${scheme}, ${what}: at 0, 25, 50, 75 and 100% both ways the copies sit on their destinations and the pixels are the highlight's under it, the bar's outside it`, { moved, bad });
  await p.context().close();
}

const BAR = '.s4-nav-bar[aria-label="Main (4 destinations)"]';
for (const [scheme, seed] of [['light', 'green'], ['dark', 'green'], ['light', null], ['dark', null]]) {
  const p = await open('nav-bar/nav-bar.html', { colorScheme: scheme }, seed);
  if (scheme === 'light' && seed) console.log('2. no timed recolor; the label is the accent itself; the icon is the label\'s color in both tones');
  const c = await p.evaluate(({ sel, PILL }) => {
    const g = document.querySelector(sel), items = [...g.querySelectorAll('.s4-nav-item')], cur = items.findIndex((b) => b.getAttribute('aria-current') === 'page'), off = cur ? 0 : 1;
    const pill = g.querySelector(PILL), copy = ((el) => el.querySelector('s4-w4') || el.firstElementChild)(pill).children[cur], cs = (el) => getComputedStyle(el);
    const late = items.flatMap((b) => [b, ...b.querySelectorAll('.s4-nav-indicator, .s4-icon, .s4-nav-label')]).some((b) => cs(b).transitionDelay.split(',').some((d) => parseFloat(d) > 0));
    const probe = document.createElement('i'); g.appendChild(probe); probe.style.cssText = 'position:absolute;color:var(--s4-color-on-nav-selected);background:var(--s4-color-nav-selected)'; const want = [cs(probe).color, cs(probe).backgroundColor]; probe.remove();
    return { on: cs(items[cur].querySelector('.s4-nav-label')).color, onIcon: cs(items[cur].querySelector('.s4-icon')).color, off: cs(items[off].querySelector('.s4-nav-label')).color, offIcon: cs(items[off].querySelector('.s4-icon')).color, late,
      copy: cs(copy.querySelector('.s4-nav-label')).color, copyIcon: cs(copy.querySelector('.s4-icon')).color, pill: cs(((el) => el.querySelector(':scope > s4-w1 > s4-w2 > s4-w3') || el)(pill)).backgroundColor, want,
      duo: parseFloat(cs(copy.querySelector('.s4-icon')).getPropertyValue('--s4-icon-duo-opacity')), duoParts: copy.querySelectorAll('.s4-icon svg [opacity]').length,
      duoPainted: copy.querySelector('.s4-icon svg [opacity]') ? parseFloat(cs(copy.querySelector('.s4-icon svg [opacity]')).opacity) : null };
  }, { sel: BAR, PILL });
  const rgb = (s) => s.match(/[\d.]+/g).slice(0, 3).map((v) => v * (/^color\(/.test(s) ? 255 : 1)), lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ratio = (a, b) => { const x = lum(rgb(a)), y = lum(rgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const spread = (s) => { const v = rgb(s); return Math.max(...v) - Math.min(...v); };
  expect(c.on === c.off && c.onIcon === c.offIcon && !c.late, `${scheme}: the current destination's own label and icon are the others' color, nothing waits to change color`, c);
  const mixC = (fg, bg, a) => `rgb(${rgb(fg).map((v, i) => Math.round(v * a + rgb(bg)[i] * (1 - a))).join(', ')})`;
  if (seed) expect(c.copy === c.want[0] && c.copyIcon === c.want[0] && c.pill === c.want[1] && ratio(c.copy, c.pill) >= 4.5 && spread(c.copy) >= 12, `${scheme}: the copy's label and icon are --s4-color-on-nav-selected on --s4-color-nav-selected, ${ratio(c.copy, c.pill).toFixed(2)}:1, a colored tone (not white, black or gray)`, c);
  else expect(c.on === c.off && c.copy === c.copyIcon && ratio(c.copy, c.pill) >= 7, `${scheme}, no seed: the copy's icon is the label's color (${c.copyIcon}), ${ratio(c.copy, c.pill).toFixed(2)}:1 on the highlight`, c);
  /* round 127: the icon's quiet duotone part, as painted (the drawing's opacity), stands 3:1 on the highlight and 1.5:1 from its strong part */
  const back = c.duoPainted == null ? null : mixC(c.copyIcon, c.pill, c.duoPainted);
  expect(c.duoParts > 0 && back && ratio(back, c.pill) >= 3 && ratio(c.copyIcon, back) >= 1.5, `${scheme}${seed ? '' : ', no seed'}: the icon's quiet part is ${back ? ratio(back, c.pill).toFixed(2) : '?'}:1 on the highlight (3 needed) and ${back ? ratio(c.copyIcon, back).toFixed(2) : '?'}:1 from its strong part (1.5 needed); at the page's duotone opacity it was under 3:1`, c);
  await p.context().close();
}

const p = await open('nav-bar/nav-bar.html');
console.log('3. the copies are decoration');
const deco = await p.evaluate(({ sel, PILL }) => {
  const pill = document.querySelector(sel).querySelector(PILL), s = getComputedStyle(pill);
  return { hidden: pill.getAttribute('aria-hidden'), ids: pill.querySelectorAll('[id]').length, focusable: pill.querySelectorAll('a, button, input, select, textarea, [tabindex]').length, select: s.userSelect, pointer: s.pointerEvents, copies: ((el) => el.querySelector('s4-w4') || el.firstElementChild)(pill).children.length };
}, { sel: BAR, PILL });
expect(deco.hidden === 'true' && !deco.ids && !deco.focusable && deco.select === 'none' && deco.pointer === 'none' && deco.copies === 4, 'the highlight is aria-hidden, holds no id and nothing focusable, cannot be selected or pointed at, one copy per destination', deco);
const rewrite = await p.evaluate(async ({ sel, PILL }) => {
  const g = document.querySelector(sel), items = g.querySelectorAll('.s4-nav-item'), layer = ((el) => el.querySelector('s4-w4') || el.firstElementChild)(g.querySelector(PILL));
  items[1].querySelector('.s4-badge').textContent = '7'; items[2].querySelector('.s4-nav-label').textContent = 'Plan';
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return [layer.children[1].querySelector('.s4-badge').textContent, layer.children[2].querySelector('.s4-nav-label').textContent];
}, { sel: BAR, PILL });
expect(rewrite[0] === '7' && rewrite[1] === 'Plan', 'a destination\'s badge or words change: its copy is written again', rewrite);
const al0 = await align(p, BAR);
expect(al0.worst <= 1 && !al0.lines, 'and the copies sit on the changed destinations', al0);

console.log('4. one navigation, not two');
const changes = await p.evaluate(async (sel) => {
  const g = document.querySelector(sel), got = []; g.addEventListener('s4-change', (e) => got.push([e.detail.index, e.detail.value]));
  g.querySelectorAll('.s4-nav-item')[2].click(); await new Promise((r) => requestAnimationFrame(r));
  return { got, current: [...g.querySelectorAll('.s4-nav-item')].findIndex((b) => b.getAttribute('aria-current') === 'page') };
}, BAR);
expect(changes.got.length === 1 && changes.got[0][0] === 2 && changes.current === 2, 'a click makes the destination current and fires s4-change once', changes);
await Q.quiet(p);
const al1 = await align(p, BAR);
expect(al1.worst <= 1 && !al1.lines, 'after the slide the copies sit on their destinations', al1);
/* the keyboard: Tab onto a destination, Enter; the focus ring on the current destination is drawn over the highlight */
await p.locator(`${BAR} .s4-nav-item`).nth(2).focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
const ring = await p.evaluate((sel) => { const a = document.activeElement, ind = a.querySelector('.s4-nav-indicator'), s = getComputedStyle(ind, '::after'); return { cur: a.getAttribute('aria-current'), fv: a.matches(':focus-visible'), display: s.display, outline: s.outlineStyle, width: s.outlineWidth, z: s.zIndex, own: getComputedStyle(ind).outlineStyle, inBar: !!a.closest(sel) }; }, BAR);
expect(ring.cur === 'page' && ring.fv && ring.display === 'block' && ring.outline === 'solid' && parseFloat(ring.width) >= 2 && ring.z === '2' && ring.own === 'none' && ring.inBar, 'the current destination\'s focus ring is drawn over the highlight (the indicator\'s ::after, above it)', ring);
/* GitHub #33: that ring is drawn inside the highlight in its label color, 3:1 or more on it (the accent ring was 1:1 to 1.5:1) */
const onHl = await p.evaluate((sel) => {
  document.getAnimations().forEach((x) => { if (/^s4-focus-in/.test(x.animationName || '')) x.finish(); });   /* the ring as it lands (decision 0110) */
  const a = document.activeElement, s = getComputedStyle(a.querySelector('.s4-nav-indicator'), '::after'), hl = document.querySelector(sel + ' > .s4-nav-pill');
  const rgb = (c) => { const m = c.match(/[\d.]+/g).map(Number); return /^color\(srgb/.test(c) ? m.slice(0, 3).map((v) => v * 255) : m.slice(0, 3); };
  const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const x = lum(rgb(s.outlineColor)), y = lum(rgb(getComputedStyle(((el) => el.querySelector(':scope > s4-w1 > s4-w2 > s4-w3') || el)(hl)).backgroundColor));
  return { ratio: +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2), offset: parseFloat(s.outlineOffset), ring: s.outlineColor, hl: getComputedStyle(((el) => el.querySelector(':scope > s4-w1 > s4-w2 > s4-w3') || el)(hl)).backgroundColor };
}, BAR);
expect(onHl.ratio >= 3 && onHl.offset < 0, 'the current destination\'s focus ring is inside the highlight, 3:1 or more on it (GitHub #33)', onHl);
/* round 127: the ring as painted. The current destination focused from the keyboard against the same destination unfocused:
   the pixels the ring changes in the item's box, in light and dark, with a seed and without (Mono), on the bar and the rail.
   A ring the highlight covers changes none (the item was a stack of its own, so its ring sat under the highlight): the same
   page with that old isolation put back is the known-bad, and must change (almost) none. */
async function ringPixels(page, sel, bad) {
  if (bad) await page.addStyleTag({ content: `${sel} > .s4-nav-item { isolation: isolate !important }` });
  const box = await page.evaluate((sel) => { const cur = document.querySelector(sel).querySelector(':scope > .s4-nav-item[aria-current]:not([aria-current="false"])'); cur.scrollIntoView({ block: 'center' }); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); const r = cur.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; }, sel);
  await Q.quiet(page);
  const off = png(await page.screenshot({ clip: box }));
  await page.keyboard.press('Shift');
  await page.evaluate((sel) => document.querySelector(sel).querySelector(':scope > .s4-nav-item[aria-current]:not([aria-current="false"])').focus({ preventScroll: true }), sel);
  const fv = await page.evaluate(() => { document.getAnimations().forEach((x) => { try { x.finish(); } catch (e) { /* endless */ } }); return document.activeElement.matches(':focus-visible'); });
  await Q.quiet(page);
  const on = png(await page.screenshot({ clip: box }));
  let n = 0; for (let i = 0; i < on.px.length; i += on.bpp) if (Math.max(Math.abs(on.px[i] - off.px[i]), Math.abs(on.px[i + 1] - off.px[i + 1]), Math.abs(on.px[i + 2] - off.px[i + 2])) > 40) n++;
  await page.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  return { fv, changed: n, of: on.w * on.h };
}
for (const [scheme, seed] of [['light', 'green'], ['dark', 'green'], ['light', null], ['dark', null]]) for (const [page, sel, width, what] of [['nav-bar/nav-bar.html', BAR, 390, 'the bar'], ['nav-rail/nav-rail.html', '.s4-nav-rail[aria-label="Main (expanded)"] .s4-nav-rail-items', 1280, 'the rail']]) {
  const q = await open(page, { colorScheme: scheme, viewport: { width, height: 900 } }, seed);
  const good = await ringPixels(q, sel, false), bad = await ringPixels(q, sel, true);
  console.log(`     ring pixels, ${scheme}${seed ? ' green' : ' mono'}, ${what}: ${good.changed} changed by focus (old isolated item: ${bad.changed}) of ${good.of}`);
  expect(good.fv && good.changed >= 200 && bad.changed < 40, `${scheme}${seed ? '' : ', no seed'}, ${what}: the current destination's keyboard focus ring is painted over the highlight (${good.changed} pixels change; under the highlight, as before round 127, ${bad.changed})`, { good, bad });
  await q.context().close();
}
const keyed = await p.evaluate(async (sel) => { const g = document.querySelector(sel), it = g.querySelectorAll('.s4-nav-item')[3]; it.focus(); return true; }, BAR);
await p.keyboard.press('Enter'); await Q.quiet(p);
const k = await p.evaluate((sel) => [...document.querySelector(sel).querySelectorAll('.s4-nav-item')].findIndex((b) => b.getAttribute('aria-current') === 'page'), BAR);
expect(keyed && k === 3, 'Enter on a focused destination makes it current', k);
await p.context().close();

/* a rail footer row: no sliding highlight, its own indicator paints the pill and recolors its label */
const r = await open('nav-rail/nav-rail.html', { viewport: { width: 1280, height: 900 } });
const foot = await r.evaluate(() => {
  const rail = document.querySelector('.s4-nav-rail[aria-label="Main (expanded)"]'), f = document.createElement('div'); f.className = 's4-nav-rail-footer';
  f.innerHTML = '<button class="s4-nav-item" type="button" aria-current="page"><span class="s4-nav-indicator"><span class="s4-icon" data-icon="settings"></span></span><span class="s4-nav-label">Settings</span></button>';
  rail.querySelectorAll('.s4-nav-item[aria-current]').forEach((b) => b.removeAttribute('aria-current')); rail.appendChild(f); S4.init(f);
  const it = f.firstChild, probe = document.createElement('i'); f.appendChild(probe); probe.style.cssText = 'position:absolute;color:var(--s4-color-on-nav-selected);background:var(--s4-color-nav-selected)';
  const want = [getComputedStyle(probe).color, getComputedStyle(probe).backgroundColor]; probe.remove();
  return { pill: !!f.querySelector('.s4-nav-pill'), label: getComputedStyle(it.querySelector('.s4-nav-label')).color, ind: getComputedStyle(it.querySelector('.s4-nav-indicator'), '::after').backgroundColor, want };
});
expect(!foot.pill && foot.label === foot.want[0] && foot.ind === foot.want[1], 'a rail footer row (no sliding highlight) paints its own pill with its label in the highlight\'s text color', foot);
/* the rail expanding: the copies follow it */
const RAIL = '.s4-nav-rail[aria-label="Main (collapsed)"]';
await r.locator(`${RAIL} [data-rail-toggle]`).click(); await Q.quiet(r);
const al2 = await align(r, `${RAIL} .s4-nav-rail-items`);
expect(al2.worst <= 1 && !al2.lines && al2.glyphs > 0, 'the rail expanded: the copies sit on their rows', al2);
await r.context().close();

const rm = await open('nav-bar/nav-bar.html', { reducedMotion: 'reduce' });
const jumps = await rm.evaluate(async ({ sel, PILL }) => { const g = document.querySelector(sel); g.querySelectorAll('.s4-nav-item')[3].click(); await new Promise((r) => requestAnimationFrame(r)); return g.querySelector(PILL).getAnimations({ subtree: true }).length; }, { sel: BAR, PILL });
const al3 = await align(rm, BAR);
expect(jumps === 0 && al3.worst <= 1, 'reduced motion: the highlight and its copies jump, on their destinations', { jumps, al3 });
await rm.context().close();

/* a bar that scrolls inside itself (large text, issue 78), measured while scrolled, either way round: the highlight and its
   copies land on the destination (the reach suite's dirflip pass once found the highlight a scroll's width off in WebKit) */
for (const dir of ['ltr', 'rtl']) {
  const sp = await open('nav-bar/nav-bar.html', {}, null);
  await sp.evaluate(({ sel, dir }) => { document.documentElement.dir = dir; document.querySelectorAll(`${sel} .s4-nav-item`).forEach((i) => { i.style.minInlineSize = '160px'; }); }, { sel: BAR, dir });
  await Q.quiet(sp);
  const res = [];
  for (const [end, i] of [[1, 3], [0, 0], [1, 2]]) {
    await sp.evaluate(({ sel, end, dir }) => { const g = document.querySelector(sel); g.scrollLeft = end ? (dir === 'rtl' ? -1 : 1) * g.scrollWidth : 0; }, { sel: BAR, end, dir });
    await go(sp, BAR, i); await Q.quiet(sp); await finish(sp, BAR); await Q.quiet(sp);
    const o = await sp.evaluate(({ sel, PILL }) => { const g = document.querySelector(sel), pill = ((el) => { const r = el.getBoundingClientRect(); if (!el.classList.contains('s4-win')) return r; let l = r.left, t = r.top, R = r.right, B = r.bottom; for (const n of el.querySelectorAll('s4-w1, s4-w2, s4-w3')) { const q = n.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); } return new DOMRect(l, t, R - l, B - t); })(g.querySelector(PILL)), r = g.querySelector('.s4-nav-item[aria-current="page"]').getBoundingClientRect(); return { scroll: g.scrollLeft, off: Math.abs(pill.left + pill.width / 2 - (r.left + r.width / 2)) }; }, { sel: BAR, PILL });
    res.push({ ...o, align: (await align(sp, BAR)).worst });
  }
  expect(res.some((x) => Math.abs(x.scroll) > 50) && res.every((x) => x.off <= 1 && x.align <= 1), `${dir}: a bar scrolled inside itself: the highlight and its copies land on the current destination`, res);
  await sp.context().close();
}

const fc = await open('nav-bar/nav-bar.html', { forcedColors: 'active' });
const forced = await fc.evaluate(({ sel, PILL }) => { const pill = document.querySelector(sel).querySelector(PILL), probe = document.createElement('i'); document.body.appendChild(probe); probe.style.cssText = 'color:HighlightText;background:Highlight;forced-color-adjust:none'; const want = [getComputedStyle(probe).color, getComputedStyle(probe).backgroundColor]; probe.remove(); return { bg: getComputedStyle(((el) => el.querySelector(':scope > s4-w1 > s4-w2 > s4-w3') || el)(pill)).backgroundColor, fg: getComputedStyle(((el) => el.querySelector('s4-w4') || el.firstElementChild)(pill).children[0].querySelector('.s4-nav-label')).color, want }; }, { sel: BAR, PILL });
expect(forced.bg === forced.want[1] && forced.fg === forced.want[0], 'forced colors: the highlight is Highlight and its copies HighlightText', forced);
await fc.context().close();

expect(!errs.length, 'no console errors', errs);
await browser.close(); server.close();
console.log(fails ? `\n${fails} navigation label check(s) failed` : '\nnavigation labels: all checks passed');
process.exit(fails ? 1 : 0);
