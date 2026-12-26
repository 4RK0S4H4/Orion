#!/usr/bin/env node
/* Orion charts test (decisions 0118, 0140). In Chromium, on a local server, prints what it measures:
   1. every chart of components/chart/chart.html is drawn (data-drawn), named and described, focusable, with its numbers as a
      table one tap away, made when it is opened;
   2. color: each series 3:1 or more from the pane it sits on, light and dark, with no seed (the quiet palette) and with a
      seed (the kit's series); a series keeps its color when the legend switches another off; with no seed the colors drawn
      are exactly the quiet palette the color kit finds (tokens --s4-series-quiet-2 … 6 in series.css; round 134), light,
      dark and high contrast;
   3. look: Inter with tabular figures, quiet gridlines (half strength), columns 16 wide with fully round data ends, a line
      that never passes a value (its box inside its points), a donut's parts with round ends;
   4. access: arrow keys move point to point and the glass readout follows (Home, End, Escape); a click shows the readout
      (nothing hover-only); the Table button shows every row; no text is cut by the chart's box or touches another (#46);
   5. motion: a chart on screen while the page first draws is simply there; one below is revealed when scrolled to (its marks
      mid-motion are not at rest, then are), only transform and opacity move, and under reduced motion it is at rest at once;
      new values roll the number; new labels do not;
   6. right-to-left mirrors the chart (time from the right, bars growing to the left, the left arrow moving forward);
   7. the dashboard template draws its money chart in its brand's series colors;
   8. the readout stays on the screen at 320, 390, 500 and 768;
   9. honest data (GitHub #45, #46): missing values draw nothing, read No Data and are in no total; dates stand at their true
      distance, in the page's language, first and last included; past six series nothing goes without a word; what cannot be
      drawn truthfully shows its table;
   10. work (GitHub #52, #53), in counts that are the same on any machine: drawings per call and style passes per drawing, for every
      way a chart comes to be, with known-bad charts that the counters catch; 5,000 points are a few dozen elements; the widths
      worked out on a canvas are the widths drawn;
   11. a spark: gaps, words, nothing measured.
   Usage: node tests/charts.mjs [--only=9,10] */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import * as Q from '../skill/orion/scripts/quiet.mjs';
import { loadKit, quietPalettes } from '../scripts/build-series.mjs';   /* waits on the page's own state, not fixed sleeps (issue #30) */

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
const ORIGIN = 'http://127.0.0.1:' + server.address().port;
let fails = 0;
const expect = (ok, what, got) => { console.log(`  ${ok ? 'ok' : 'FAIL'}  ${what}${ok ? '' : '  got: ' + JSON.stringify(got).slice(0, 400)}`); if (!ok) fails++; };
const note = (what) => console.log(`        ${what}`);
const ONLY = ((process.argv.find((a) => a.startsWith('--only=')) || '').split('=')[1] || '').split(',').filter(Boolean).map(Number), run = (n) => !ONLY.length || ONLY.includes(n);
const browser = await pw.chromium.launch();
const PAGE = ORIGIN + '/components/chart/chart.html';
async function open(opts = {}) {
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 900 }, colorScheme: opts.dark ? 'dark' : 'light', reducedMotion: opts.reduced ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(opts.url || PAGE); await p.waitForLoadState('load'); await Q.ready(p);
  return { ctx, p, errs };
}
/* in the page: contrast and colors */
const LIB = () => {
  window.__c = {
    rgb(s) { const m = String(s).match(/[\d.]+/g); return m ? m.slice(0, 3).map((v) => v * (/^color\(/.test(s) ? 255 : 1)) : [0, 0, 0]; },
    lum(c) { const v = c.map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; },
    ratio(a, b) { const x = this.lum(this.rgb(a)), y = this.lum(this.rgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); },
    ground(el) { while (el && el !== document.documentElement) { const b = getComputedStyle(el).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; el = el.parentElement; } return getComputedStyle(document.body).backgroundColor; },
    paint(m) { const cs = getComputedStyle(m); return m.classList.contains('s4-chart-line') || m.classList.contains('s4-chart-arc') ? cs.stroke : cs.fill; },
  };
};
async function seriesContrast(p, label) {
  await p.evaluate(LIB);
  const r = await p.evaluate(() => {
    let worst = [Infinity], seen = new Set();
    for (const f of document.querySelectorAll('.s4-chart')) for (const m of f.querySelectorAll('.s4-chart-mark, .s4-chart-line, .s4-chart-arc')) {
      const c = __c.paint(m), g = __c.ground(f), x = __c.ratio(c, g); seen.add(c);
      if (x < worst[0]) worst = [x, c, g, f.querySelector('.s4-chart-title') ? f.querySelector('.s4-chart-title').textContent.trim().slice(0, 30) : f.getAttribute('aria-label')];
    }
    return { worst, colors: [...seen] };
  });
  expect(r.worst[0] >= 3, `${label}: every series mark is 3:1 or more from its pane (worst ${r.worst[0].toFixed(2)}:1, ${r.worst[1]} on ${r.worst[2]} in "${r.worst[3]}")`, r);
  note(`${label}: series colors drawn: ${r.colors.join(' · ')}`);
  return r;
}

/* round 134 (GitHub #40): the quiet palette moved into tokens; the colors drawn with no seed must be exactly the kit's */
const QUIET = (() => { const T = JSON.parse(readFileSync(join(root, 'tokens/tokens.json'), 'utf8')).tokens; return quietPalettes(T, loadKit(T).kit); })();
const rgbOf = (h) => `rgb(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ')})`;
async function quietDrawn(p, r, dark, hc) {
  const mode = (dark ? 'dark' : 'light'), pal = QUIET[hc ? (dark ? 'dark-high-contrast' : 'high-contrast') : mode];
  const want = pal.slice(1).map(rgbOf), primary = await p.evaluate(() => { const d = document.createElement('i'); d.style.color = 'var(--md-sys-color-primary)'; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; });
  /* every slot, also those the reference page draws no mark for: a probe inside a chart wears data-s 2 … 6, as a mark does */
  const slots = await p.evaluate(() => { const f = document.querySelector('.s4-chart'); return [2, 3, 4, 5, 6].map((i) => { const d = document.createElement('i'); d.setAttribute('data-s', i); d.style.color = 'var(--_s)'; f.append(d); const c = getComputedStyle(d).color; d.remove(); return c; }); });
  const allowed = new Set([primary, ...want]), stray = r.colors.filter((c) => !allowed.has(c));
  expect(!stray.length && slots.every((c, i) => c === want[i]), `${mode}${hc ? ' high contrast' : ''}, no seed: series 2 to 6 are exactly the quiet palette (${pal.slice(1).join(' ')}) and every mark drawn is the accent or one of them`, { stray, slots, want, drawn: r.colors });
}

if (run(1)) console.log('1. every chart is drawn by the pack, named, described and has its table');
if (run(1)) {
  const { ctx, p, errs } = await open();
  const all = await p.evaluate(() => [...document.querySelectorAll('.s4-chart')].map((f) => {
    const svg = f.querySelector(':scope > .s4-chart-plot > svg'), d = svg && document.getElementById(svg.getAttribute('aria-describedby') || '');
    return { type: f.getAttribute('data-type'), drawn: f.getAttribute('data-drawn'), role: svg && svg.getAttribute('role'), name: svg && svg.getAttribute('aria-label'), desc: d ? d.textContent : '', tab: svg && svg.getAttribute('tabindex'), toggle: !!f.querySelector(':scope > .s4-chart-toggle'), table: !!f.querySelector('table') };
  }));
  const drawn = all.filter((x) => x.drawn !== 'table'), types = [...new Set(drawn.map((x) => x.type))];
  expect(all.length >= 24 && ['line', 'area', 'column', 'bar', 'donut', 'scatter', 'histogram', 'heat'].every((t) => types.includes(t)), `the reference page has every type (${all.length} charts: ${types.join(', ')})`, all.length);
  expect(drawn.every((x) => x.drawn === x.type) && all.length - drawn.length === 1, 'each is drawn (data-drawn), but the one that shows it is refused', all.filter((x) => x.drawn !== x.type));
  expect(drawn.every((x) => x.role === 'img' && x.name && x.desc.length > 7), 'each svg is an image named by its title and described in words', drawn.filter((x) => !(x.role === 'img' && x.name && x.desc.length > 7)));
  expect(drawn.every((x) => x.tab === '0'), 'each takes focus', drawn.map((x) => x.type + ':' + x.tab));
  expect(drawn.every((x) => x.toggle && !x.table), 'each has its Table button, and no table is made before it is asked for', drawn.filter((x) => !x.toggle || x.table));
  const rows = await p.evaluate(() => [...document.querySelectorAll('.s4-chart[data-drawn]:not([data-drawn="table"])')].map((f) => { const b = f.querySelector(':scope > .s4-chart-toggle'); b.click(); const n = f.querySelectorAll('tbody tr').length, cap = (f.querySelector('caption') || {}).textContent; b.click(); return [f.id || f.dataset.type, n, cap]; }));
  expect(rows.every((x) => x[1] > 0 && x[2]), `each opens as rows (${rows.map((x) => x[1]).join(', ')})`, rows);
  note(`e.g. ${all[0].type}: "${all[0].name}": ${all[0].desc}`);
  expect(!errs.length, 'no script or console errors', errs);
  await ctx.close();
}

if (run(2)) console.log('2. color: 3:1 on the pane, light and dark, without and with a seed; a series keeps its color');
if (run(2)) for (const dark of [false, true]) {
  const { ctx, p } = await open({ dark });
  const quiet = await seriesContrast(p, `${dark ? 'dark' : 'light'}, no seed`);
  await quietDrawn(p, quiet, dark, false);
  await p.evaluate(() => document.documentElement.setAttribute('data-contrast', 'high')); await Q.quiet(p);
  await quietDrawn(p, await seriesContrast(p, `${dark ? 'dark' : 'light'} high contrast, no seed`), dark, true);
  await p.evaluate(() => document.documentElement.removeAttribute('data-contrast')); await Q.quiet(p);
  await p.evaluate(() => S4.theme({ seed: '#0b57d0' })); await p.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue('--s4-series-2').trim().length > 0, null, { timeout: 8000 }).catch(() => {});
  await Q.quiet(p);
  const vars = await p.evaluate(() => [2, 3, 4, 5, 6].map((i) => getComputedStyle(document.documentElement).getPropertyValue('--s4-series-' + i).trim()));
  expect(vars.every(Boolean), `${dark ? 'dark' : 'light'}: a seed writes --s4-series-2 … 6 (${vars.join(' ')})`, vars);
  await seriesContrast(p, `${dark ? 'dark' : 'light'}, seed #0b57d0`);
  if (!dark) {
    const r = await p.evaluate(async () => {
      const f = document.querySelector('.s4-chart[data-legend="toggle"]'), lines = () => [...f.querySelectorAll('.s4-chart-line')].sort((a, b) => a.dataset.s - b.dataset.s).map((l) => __c.paint(l));
      const before = lines(); f.querySelector('.s4-chart-series').click(); await window.__s4quiet.idle();
      const after = lines(), pressed = f.querySelector('.s4-chart-series').getAttribute('aria-pressed');
      f.querySelector('.s4-chart-series').click(); await window.__s4quiet.idle();
      return { before, after, pressed };
    });
    expect(r.pressed === 'false' && r.after.length === r.before.length - 1 && r.after[0] === r.before[1] && r.after[1] === r.before[2], 'switching the first series off leaves the others in their own colors (color follows the series)', r);
  }
  await ctx.close();
}

if (run(3)) console.log('3. look: tabular Inter, quiet grid, round ends, a smooth line that never passes a value');
if (run(3)) {
  const { ctx, p } = await open();
  const r = await p.evaluate(() => {
    const axis = getComputedStyle(document.querySelector('.s4-chart .s4-chart-axis')), grid = getComputedStyle(document.querySelector('.s4-chart .s4-chart-grid'));
    const subs = (m) => m.getAttribute('d').split('Z').filter(Boolean);   /* one path a series: a part for each column */
    const col = subs(document.querySelector('#ch-week .s4-chart-mark')).map((d) => { const a = d.match(/a([\d.]+)/), h = d.match(/h(-?[\d.]+)/); return { r: a ? +a[1] : 0, w: (a ? 2 * a[1] : 0) + (h ? +h[1] : 0) }; });
    const line = document.querySelector('#ch-time .s4-chart-line'), lb = line.getBBox(), ld = line.getAttribute('d');
    const pts = [...ld.matchAll(/(?:^M|C[^C]*? )([\d.]+) ([\d.]+)(?=C|$)/g)].map((m) => +m[2]);
    const arc = getComputedStyle(document.querySelector('.s4-chart[data-type="donut"] .s4-chart-arc'));
    const stack = [...document.querySelectorAll('.s4-chart[data-type="column"][data-stack] .s4-chart-mark')].flatMap(subs);
    return { font: axis.fontFamily, nums: axis.fontVariantNumeric, gridOpacity: grid.strokeOpacity, gridColor: grid.stroke, colW: Math.max(...col.map((c) => c.w)), cols: col.length, colRound: col.every((c) => c.r === 8), curve: /C/.test(ld), lineTop: lb.y, lineBottom: lb.y + lb.height, ptTop: Math.min(...pts), ptBottom: Math.max(...pts), arcCap: arc.strokeLinecap, stackTops: stack.filter((d) => /a/.test(d)).length, stackParts: stack.length };
  });
  expect(/Inter/.test(r.font) && /tabular-nums/.test(r.nums), `axis text is Inter with tabular figures (${r.font.split(',')[0]}, ${r.nums})`, r);
  expect(+r.gridOpacity === 0.5, `gridlines are quiet: ${r.gridColor} at ${r.gridOpacity}`, r);
  expect(r.colW <= 16.01 && r.cols === 7 && r.colRound, `columns are at most 16 wide (${r.colW.toFixed(1)}) with a fully round data end (radius 8)`, r);
  expect(r.stackTops === 5 && r.stackParts === 15, `a stack has its round end only on top (${r.stackTops} round of ${r.stackParts} parts in 5 stacks)`, r);
  expect(r.curve && r.lineTop >= r.ptTop - 0.6 && r.lineBottom <= r.ptBottom + 0.6, `the line is a curve that stays between its highest and lowest point (box ${r.lineTop.toFixed(1)} to ${r.lineBottom.toFixed(1)}, points ${r.ptTop.toFixed(1)} to ${r.ptBottom.toFixed(1)})`, r);
  expect(r.arcCap === 'round', `a donut's parts have round ends (${r.arcCap})`, r);
  await ctx.close();
}

if (run(4)) console.log('4. access: keys, a click, the table, no text cut');
if (run(4)) for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  const { ctx, p } = await open({ viewport: vp });
  if (vp.width === 1280) {
    const svg = p.locator('#ch-week svg');
    await svg.focus(); await p.keyboard.press('ArrowRight');
    const tip = p.locator('#ch-week .s4-chart-tip');
    /* it comes out of the point it reads and goes back into it (Emerge, 0091), and only moves in between: base.css's [hidden] beat a
       transition of its own, so until round 152 it was there and gone at once (decision 0144) */
    const glass = () => tip.evaluate((t) => ({ hidden: t.hidden, grows: t.getAnimations({ subtree: true }).filter((a) => a.effect.pseudoElement === '::after' && a.effect.getKeyframes().some((k) => k.transform && k.transform !== 'none')).length }));
    const came = await glass(); await Q.quiet(p);
    const t1 = await tip.evaluate((t) => ({ hidden: t.hidden, text: t.textContent, h: t.getBoundingClientRect().height, bf: getComputedStyle(t).backdropFilter || getComputedStyle(t).webkitBackdropFilter }));
    await p.keyboard.press('ArrowRight'); const t2 = await tip.textContent(), moved = await glass();
    await p.keyboard.press('End'); const t3 = await tip.textContent();
    await p.keyboard.press('Escape'); const going = await glass(); await Q.quiet(p); const gone = await tip.evaluate((t) => t.hidden);
    expect(came.grows === 1 && !moved.grows && !going.hidden, `the readout's glass grows out of its point (${came.grows} animation), moves to the next with none (${moved.grows}), and is still there as it starts to leave`, { came, moved, going });
    expect(!t1.hidden && /Mon/.test(t1.text) && /Tue/.test(t2) && /Sun/.test(t3) && gone, `arrow keys move point to point: "${t1.text}" → "${t2}" … End "${t3}", Escape hides it`, { t1, t2, t3, gone });
    note(`the readout is ${t1.h.toFixed(0)}px tall, backdrop ${t1.bf}`);
    const box = await svg.boundingBox(); const mark = await p.locator('#ch-week svg text', { hasText: 'Thu' }).boundingBox();
    await p.mouse.click(mark.x + mark.width / 2, mark.y - 40);
    const tc = await tip.evaluate((t) => ({ hidden: t.hidden, text: t.textContent }));
    expect(!tc.hidden && /Thu/.test(tc.text), `a click on a column shows its readout ("${tc.text}"): nothing is hover-only`, tc);
    void box;
    const fig = p.locator('.s4-chart[data-type="bar"]').first();
    await fig.locator('.s4-chart-toggle').click(); await Q.quiet(p);
    const t = await fig.evaluate((f) => ({ shown: !f.querySelector('.s4-chart-table').hidden, rows: f.querySelectorAll('tbody tr').length, labels: f.getAttribute('data-labels').split(',').length }));
    expect(t.shown && t.rows === t.labels, `the Table button shows every row (${t.rows} of ${t.labels})`, t);
    const ring = await p.evaluate(() => { const f = document.querySelector('.s4-chart[data-type="donut"] svg'); f.focus(); return true; });
    await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
    const dt = await p.locator('.s4-chart[data-type="donut"] .s4-chart-tip').first().textContent();
    expect(ring && /Food/.test(dt), `a donut's parts are reached by the keys too ("${dt}")`, dt);
  }
  const cut = await p.evaluate(() => {
    const out = [];
    for (const svg of document.querySelectorAll('.s4-chart .s4-chart-plot > svg')) {
      const r = svg.getBoundingClientRect();
      for (const t of svg.querySelectorAll('text')) { const b = t.getBoundingClientRect(); if (!b.width) continue; const o = Math.max(r.left - b.left, b.right - r.right, r.top - b.top, b.bottom - r.bottom); if (o > 1) out.push([t.textContent, +o.toFixed(1)]); }
      const T = [...svg.querySelectorAll('text')].map((t) => [t.textContent, t.getBoundingClientRect()]).filter((t) => t[1].width);
      for (let i = 0; i < T.length; i++) for (let j = 0; j < i; j++) { const a = T[i][1], b = T[j][1], x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (x > 0.5 && y > 4) out.push([T[j][0] + ' touches ' + T[i][0], +x.toFixed(1)]); }
      for (const n of svg.parentElement.querySelectorAll('.s4-chart-num')) { const b = n.getBoundingClientRect(); const o = Math.max(r.left - b.left, b.right - r.right); if (o > 1) out.push([n.textContent, +o.toFixed(1)]); }
    }
    return out;
  });
  expect(!cut.length, `${vp.width}: no chart text reaches past its chart's box or touches another (axis labels, names, numbers)`, cut);
  /* GitHub #38: a name above its bar is never crossed by the axis or a gridline, and a short bar's round end takes at most
     half its length, and a bar shorter than its thickness a square end with small corners (a quarter of its length): a
     short bar, not a half disc */
  const bars = await p.evaluate(() => {
    const crossed = [], ends = [];
    for (const f of document.querySelectorAll('.s4-chart[data-type="bar"]')) {
      const names = [...f.querySelectorAll('svg text')].filter((t) => t.querySelector('tspan') || t.getAttribute('text-anchor') === 'end').map((t) => [t.textContent, t.getBBox()]);
      for (const g of f.querySelectorAll('.s4-chart-grid, .s4-chart-base')) {
        const segs = [...g.getAttribute('d').matchAll(/M([\d.]+) ([\d.]+)V([\d.]+)/g)].map((m) => [+m[1], +m[2], +m[3]]);
        for (const [x, y0, y1] of segs) for (const [n, b] of names) if (x > b.x - 1 && x < b.x + b.width + 1 && y1 > b.y && y0 < b.y + b.height) crossed.push([n, x]);
      }
      if (f.hasAttribute('data-table')) continue;   /* showing its table: the drawing is not laid out */
      for (const m of f.querySelectorAll('.s4-chart-mark')) for (const d of m.getAttribute('d').split('Z')) { const q = d.match(/^M([\d.]+) [\d.]+H([\d.]+)a([\d.]+) .*?v(-?[\d.]+)/); if (q) ends.push({ len: +(+q[2] + +q[3] - q[1]).toFixed(1), th: +(+q[4] + 2 * q[3]).toFixed(1), r: +q[3] }); }
    }
    return { crossed, ends, worst: Math.max(...ends.map((e) => e.r / e.len)), over: ends.filter((e) => e.r > e.len / (e.len < e.th ? 4 : 2) + 0.15) };   /* the path's numbers are at a tenth of a pixel */
  });
  expect(!bars.crossed.length, `${vp.width}: no axis line or gridline runs through a bar's name`, bars.crossed);
  expect(bars.ends.length > 5 && !bars.over.length, `${vp.width}: a bar's round end is at most half its length, a quarter when the bar is shorter than its thickness (${bars.ends.length} round ends; worst ${bars.worst.toFixed(2)} of its length; shortest bar ${Math.min(...bars.ends.map((e) => e.len))}px)`, bars.over);
  const wrapped = await p.evaluate(() => { const f = document.querySelector('.s4-chart[data-type="bar"]'); return { tspans: f.querySelectorAll('tspan').length, w: f.clientWidth }; });
  note(`${vp.width}: the bar chart with long names is ${wrapped.w}px wide; ${wrapped.tspans ? wrapped.tspans + ' name lines above their bars' : 'names beside their bars'}`);
  await ctx.close();
}

if (run(5)) console.log('5. motion: first drawing at rest, Reveal when scrolled to, numbers roll, reduced motion instant');
if (run(5)) {
  const { ctx, p } = await open({ viewport: { width: 1280, height: 700 } });
  const r0 = await p.evaluate(() => [...document.querySelectorAll('.s4-chart:not([data-drawn="table"])')].map((f) => ({ top: Math.round(f.getBoundingClientRect().top), pending: !!f.querySelector('svg[data-reveal]') })));
  const onScreen = r0.filter((x) => x.top < 700), below = r0.filter((x) => x.top > 760);
  expect(onScreen.length && onScreen.every((x) => !x.pending), `${onScreen.length} charts on screen at load are simply there (no Reveal on the page's first drawing)`, onScreen);
  expect(below.length && below.every((x) => x.pending), `${below.length} charts below the fold wait to be revealed`, below);
  const trans = await p.evaluate(() => getComputedStyle(document.querySelector('.s4-chart .s4-chart-marks')).transitionProperty);
  expect(trans.split(',').every((x) => /^\s*(transform|opacity)\s*$/.test(x)), `only transform and opacity move (${trans})`, trans);
  const donut = p.locator('.s4-chart[data-type="donut"]').first();
  await donut.scrollIntoViewIfNeeded();
  const frames = [];
  for (let i = 0; i < 12; i++) { frames.push(await donut.evaluate((f) => { const m = f.querySelector('.s4-chart-marks'), svg = f.querySelector('svg'); return { pending: svg.hasAttribute('data-reveal'), t: getComputedStyle(m).transform, o: +getComputedStyle(m).opacity }; })); await p.waitForTimeout(30); }
  await Q.quiet(p);
  const end = await donut.evaluate((f) => getComputedStyle(f.querySelector('.s4-chart-marks')).transform);
  const moving = frames.some((x) => !x.pending && x.t !== 'none' && x.t !== 'matrix(1, 0, 0, 1, 0, 0)');
  expect(moving && (end === 'none' || end === 'matrix(1, 0, 0, 1, 0, 0)'), `scrolled to, the donut turns in (mid-motion ${frames.filter((x) => !x.pending)[1] ? frames.filter((x) => !x.pending)[1].t : '?'}) and comes to rest (${end})`, frames);
  const col = p.locator('#ch-week');
  await col.scrollIntoViewIfNeeded(); await Q.quiet(p);
  const before = await col.locator('.s4-chart-num').textContent();
  await p.click('#ch-next'); await Q.frame(p, 3);   /* mid-way: the roll is the motion being looked at */
  const mid = await col.evaluate((f) => { const n = f.querySelector('.s4-chart-num'); return { rolling: n.hasAttribute('data-s4-rolling') || !!n.querySelector('.s4-roll'), text: n.textContent }; });
  await Q.quiet(p);
  const after = await col.locator('.s4-chart-num').textContent();
  expect(mid.rolling && after === '34' && before === '30', `new values for the same days roll the number (${before} → ${after}, rolling mid-way: ${mid.rolling})`, { before, mid, after });
  const relabel = await col.evaluate(async (f) => { S4.chart(f, { labels: ['Jan', 'Feb', 'Mar'], series: [{ name: 'Orders', values: [3, 9, 4] }] }); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const n = f.querySelector('.s4-chart-num'); return { rolling: n.hasAttribute('data-s4-rolling'), text: n.textContent }; });
  expect(!relabel.rolling && relabel.text === '9', `new labels redraw at once, nothing rolls (${relabel.text})`, relabel);
  const hide = await col.evaluate(async (f) => {
    const frames = (n) => new Promise((r) => { const go = () => (n-- > 0 ? requestAnimationFrame(go) : r()); go(); });
    const first = f.querySelector('svg');
    f.style.display = 'none'; await frames(3); f.style.display = ''; await frames(3);
    const kept = f.querySelector('svg') === first;
    f.style.display = 'none'; await frames(2);
    S4.chart(f, { labels: ['Jan', 'Feb', 'Mar'], series: [{ name: 'Orders', values: [3, 9, 6] }] });
    const blind = f.querySelector('svg'); f.style.display = ''; await frames(3);
    return { kept, redrawn: f.querySelector('svg') !== blind, width: +f.querySelector('svg').getAttribute('width') };
  });
  expect(hide.kept && hide.redrawn, `hidden and shown again at the same width it keeps its drawing; drawn while hidden, it redraws when shown (${hide.width} px)`, hide);
  await ctx.close();
  const red = await open({ viewport: { width: 1280, height: 700 }, reduced: true });
  const rr = await red.p.evaluate(() => { const f = [...document.querySelectorAll('.s4-chart')].find((x) => x.querySelector('svg[data-reveal]')); if (!f) return null; const m = f.querySelector('.s4-chart-marks'), u = f.querySelector('.s4-chart-uncover'); return { t: getComputedStyle(m).transform, o: getComputedStyle(m).opacity, u: u ? getComputedStyle(u).transform : null, type: f.getAttribute('data-type') }; });
  expect(rr && /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/.test(rr.t) && rr.o === '1' && (!rr.u || /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/.test(rr.u)), `under reduced motion a chart waiting for Reveal is already at rest (${rr && rr.type}: ${rr && rr.t}, opacity ${rr && rr.o})`, rr);
  await red.ctx.close();
}

if (run(6)) console.log('6. right-to-left mirrors the chart');
if (run(6)) {
  const { ctx, p } = await open();
  await p.locator('[dir="rtl"] .s4-chart[data-type="bar"]').scrollIntoViewIfNeeded(); await Q.quiet(p);   /* revealed */
  const r = await p.evaluate(() => {
    const sec = document.querySelector('[dir="rtl"]'), col = sec.querySelector('.s4-chart[data-type="column"]'), bar = sec.querySelector('.s4-chart[data-type="bar"]');
    const labels = [...col.querySelectorAll('svg text')].filter((t) => /يناير|مايو/.test(t.textContent)).map((t) => [t.textContent, t.getBoundingClientRect().left]);
    const m = bar.querySelector('.s4-chart-mark').getBoundingClientRect(), n = bar.querySelector('.s4-chart-num').getBoundingClientRect(), svg = bar.querySelector('svg').getBoundingClientRect();
    const grid = [...col.querySelectorAll('.s4-chart-grid, .s4-chart-base')].map((g) => g.getBoundingClientRect().right), ticks = [...col.querySelectorAll('svg text')].filter((t) => /^\d+$/.test(t.textContent)).map((t) => t.getBoundingClientRect().left);
    return { labels, barLeft: m.left, barRight: m.right, numRight: n.right, svgRight: svg.right, gridRight: Math.max(...grid), tickLeft: Math.min(...ticks) };
  });
  const jan = r.labels.find((x) => /يناير/.test(x[0])), may = r.labels.find((x) => /مايو/.test(x[0]));
  expect(jan && may && jan[1] > may[1], `time runs from the right: January at x ${jan && jan[1].toFixed(0)}, May at ${may && may[1].toFixed(0)}`, r);
  expect(r.numRight <= r.barLeft + 1 && r.barRight > r.svgRight - 120, `bars grow from the right toward the left, their value beyond the bar's end (bar ${r.barLeft.toFixed(0)} to ${r.barRight.toFixed(0)}, value ends at ${r.numRight.toFixed(0)})`, r);
  expect(r.tickLeft >= r.gridRight - 1, `the value axis is on the right: its numbers start at ${r.tickLeft.toFixed(0)}, right of the gridlines' end ${r.gridRight.toFixed(0)}`, r);
  const svg = p.locator('[dir="rtl"] .s4-chart[data-type="column"] svg');
  await svg.focus(); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft');
  const t = await p.locator('[dir="rtl"] .s4-chart[data-type="column"] .s4-chart-tip').textContent();
  expect(/فبراير/.test(t), `the left arrow moves forward in right-to-left ("${t}")`, t);
  await ctx.close();
}

if (run(7)) console.log('7. the dashboard draws its money chart in its brand');
if (run(7)) {
  const d = await open({ url: ORIGIN + '/templates/dashboard.html' });
  const dr = await d.p.evaluate(() => { const f = document.getElementById('tl-flow-chart'), marks = [...f.querySelectorAll('.s4-chart-mark')], css = getComputedStyle(document.documentElement); f.querySelector('.s4-chart-toggle').click(); return { drawn: f.getAttribute('data-drawn'), marks: marks.reduce((a, m) => a + m.getAttribute('d').split('Z').filter(Boolean).length, 0), fills: [...new Set(marks.map((m) => getComputedStyle(m).fill))], primary: css.getPropertyValue('--md-sys-color-primary').trim(), s2: css.getPropertyValue('--s4-series-2').trim(), table: f.querySelectorAll('tbody tr').length }; });
  expect(dr.drawn === 'column' && dr.marks === 24 && dr.fills.length === 2 && dr.table === 12, `the dashboard's money chart: 12 months x 2 series, its table 12 rows (fills ${dr.fills.join(', ')}; brand primary ${dr.primary}, series 2 ${dr.s2})`, dr);
  expect(!d.errs.length, 'no errors on the dashboard', d.errs);
  await d.ctx.close();
}

/* round 136: the glass readout stays inside the screen at every width down to 320 (it ran past the edge at 500 and the page
   scrolled sideways): each chart's first and last point, by the keys and by a tap on its last mark, dark */
if (run(8)) console.log('8. the readout stays on the screen at 320, 390, 500 and 768 (no sideways scroll)');
if (run(8)) for (const width of [320, 390, 500, 768]) {
  const { ctx, p } = await open({ viewport: { width, height: 900 }, dark: true });
  const r = await p.evaluate(async () => {
    const out = [], frame = () => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
    let widest = 0, n = 0;
    for (const f of document.querySelectorAll('.s4-chart:not([data-type="spark"])')) {
      const svg = f.querySelector('.s4-chart-plot > svg, svg'), tip = f.querySelector(':scope > .s4-chart-tip');
      if (!svg || !tip || !svg.getClientRects().length) continue;
      f.scrollIntoView({ block: 'center' });
      const marks = f.querySelectorAll('.s4-chart-mark, .s4-chart-arc'), last = marks[marks.length - 1];
      const tries = [['Home', () => svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))], ['End', () => svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))]];
      if (last) tries.push(['a tap on its last mark', () => { const b = last.getBoundingClientRect(), x = b.left + b.width * 0.9, y = b.top + Math.min(b.height / 2, 8); last.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y })); last.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: x, clientY: y })); }]);
      svg.focus({ preventScroll: true });
      for (const [how, go] of tries) {
        go(); await frame();
        if (tip.hidden) continue;
        const b = tip.getBoundingClientRect(), w = tip.offsetWidth; n++; widest = Math.max(widest, w);
        const over = document.documentElement.scrollWidth - innerWidth;
        if (b.left < -0.5 || b.left + w > innerWidth + 0.5 || over > 1) out.push(`${(f.querySelector('.s4-chart-title') || {}).textContent || f.getAttribute('aria-label') || f.dataset.type} (${how}): the readout spans ${Math.round(b.left)} to ${Math.round(b.left + w)}px in a ${innerWidth}px screen, page ${over}px wider`);
      }
      svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await frame();
    }
    return { out, n, widest, over: document.documentElement.scrollWidth - innerWidth };
  });
  expect(r.n > 5 && !r.out.length && r.over <= 1, `${width}: every readout shown (${r.n}, the widest ${r.widest}px) is inside the screen and the page does not scroll sideways`, r.out.slice(0, 6));
  await ctx.close();
}

/* a bare page with Orion on it, to put charts into */
const BARE = '<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="/components/orion.css"><script src="/components/assets/icons.js"></script><script src="/components/orion.js"></script></head><body><div id="box" style="inline-size:800px"></div></body></html>';
async function bare() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' }), p = await ctx.newPage(), warns = [];
  p.on('console', (m) => { if (m.type() === 'warning') warns.push(m.text()); });
  await p.route(ORIGIN + '/bare', (r) => r.fulfill({ contentType: 'text/html', body: BARE }));
  await p.goto(ORIGIN + '/bare'); await Q.ready(p);
  await p.evaluate(() => {
    window.make = (html) => { const box = document.getElementById('box'); box.innerHTML = html; return box.firstElementChild; };
    window.chart = (attrs, data) => { const f = make(`<figure class="s4-chart" ${attrs}><figcaption class="s4-chart-title">Test</figcaption></figure>`); S4.chart(f, data); return f; };
    window.rows = (f) => { if (f.querySelector('.s4-chart-table').hidden) f.querySelector('.s4-chart-toggle').click(); return [...f.querySelectorAll('tbody tr')].map((r) => [...r.cells].map((c) => c.textContent)); };
    window.key = (f, k) => f.querySelector('svg[role]').dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    window.parts = (f, sel) => [...f.querySelectorAll('.s4-chart-marks ' + sel)].reduce((a, m) => a + (m.getAttribute('d').match(/M/g) || []).length, 0);
    window.axis = (f) => { const base = f.querySelector('.s4-chart-base, .s4-chart-grid').getBoundingClientRect().bottom, top = Math.max(...[...f.querySelectorAll('.s4-chart-grid, .s4-chart-base')].map((g) => g.getBoundingClientRect().bottom)); void base; return [...f.querySelectorAll('svg[role] text')].map((t) => ({ s: t.textContent, b: t.getBoundingClientRect() })).filter((t) => t.b.top > top - 1).map((t) => ({ s: t.s, l: t.b.left, r: t.b.right, y: Math.round(t.b.top) })).sort((a, b) => a.y - b.y || a.l - b.l); };
  });
  return { ctx, p, warns };
}

if (run(9)) console.log('9. honest data: what is missing is missing, time is to scale, nothing goes without a word');
if (run(9)) {
  const { ctx, p, warns } = await bare();
  const miss = await p.evaluate(() => {
    const D = { labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], series: [{ name: 'A', values: [12, null, 14, undefined, NaN, 'soon'] }] };
    const c = chart('data-type="column"', D), out = { col: parts(c, '.s4-chart-mark') };
    key(c, 'Home'); key(c, 'ArrowRight'); out.tip = c.querySelector('.s4-chart-tip').textContent; out.desc = c.querySelector('desc').textContent; out.rows = rows(c).map((r) => r[1]);
    const l = chart('data-type="line"', { labels: ['a', 'b', 'c', 'd', 'e'], series: [{ name: 'A', values: [5, 6, null, 7, 8] }] }); out.runs = parts(l, '.s4-chart-line'); out.lone = parts(chart('data-type="line"', { labels: ['a', 'b', 'c'], series: [{ name: 'A', values: [null, 4, null] }] }), '.s4-chart-mark');
    const s = chart('data-type="column" data-stack', { labels: ['a', 'b'], series: [{ name: 'A', values: [10, null] }, { name: 'B', values: [5, 5] }] }); key(s, 'End'); out.stackTip = s.querySelector('.s4-chart-tip').textContent;
    const z = chart('data-type="column"', { labels: ['a', 'b', 'c'], series: [{ name: 'A', values: [5, 0, null] }] }); out.zero = parts(z, '.s4-chart-mark'); out.zeroRows = rows(z).map((r) => r[1]);
    const d = chart('data-type="donut"', { labels: ['a', 'b', 'c'], series: [{ values: [3, null, 1] }] }); out.donut = [d.querySelectorAll('.s4-chart-marks .s4-chart-arc').length, d.querySelector('[data-big]').textContent];
    const h = chart('data-type="heat"', { labels: ['a', 'b'], series: [{ name: 'x', values: [1, null] }, { name: 'y', values: [null, 9] }] }); out.heat = parts(h, '.s4-chart-cell');
    /* the place being read keeps its own step of the accent (round 153: it was painted solid black, in the dark too) */
    const hg = chart('data-type="heat"', { labels: ['a', 'b', 'c', 'd', 'e'], series: [{ name: 'x', values: [0, 25, 45, 70, 100] }] }); out.lit = [];
    for (let i = 0; i < 5; i++) { key(hg, i ? 'ArrowRight' : 'Home'); const on = [...hg.querySelectorAll('.s4-chart-cell')].filter((c) => !c.closest('.s4-chart-marks')), step = hg.querySelector(`.s4-chart-marks [data-s="l${i}"]`); out.lit.push(on.length === 2 && getComputedStyle(on[1]).fill === getComputedStyle(step).fill && getComputedStyle(on[0]).fill !== getComputedStyle(on[1]).fill); }
    const hi = chart('data-type="histogram"', { series: [{ values: [1, 2, 2, null, NaN, 3] }] }); out.hist = rows(hi);
    const fit = chart('data-type="line" data-base="fit"', { labels: ['a', 'b', 'c'], series: [{ name: 'A', values: [50, null, 52] }] }); out.low = Math.min(...[...fit.querySelectorAll('svg[role] text')].map((t) => +t.textContent).filter((x) => !isNaN(x)));
    const attr = make('<figure class="s4-chart" data-type="column" data-labels="a,b,c" data-values="3,,4"><figcaption class="s4-chart-title">T</figcaption></figure>'); S4.chart(attr); out.attr = rows(attr).map((r) => r[1]);
    const none = chart('data-type="column"', { labels: ['a'], series: [{ values: [null] }] }); out.none = none.querySelector('.s4-chart-num').textContent;
    return out;
  });
  expect(miss.col === 2 && miss.rows.join() === '12,No Data,14,No Data,No Data,No Data' && /No Data/.test(miss.tip) && /no data for 4 of 6/.test(miss.desc), `null, undefined, NaN and a word: ${miss.col} columns of 6, the table reads ${miss.rows.join(' · ')}, the readout "${miss.tip}"`, miss);
  expect(miss.runs === 2 && miss.lone === 1, `a missing value is a gap in a line (${miss.runs} runs); a value alone between two gaps is a dot`, miss);
  expect(/A No Data/.test(miss.stackTip) && /Total 5$/.test(miss.stackTip), `a stack's readout says which part is missing and adds up the rest ("${miss.stackTip}")`, miss);
  expect(miss.zero === 2 && miss.zeroRows.join() === '5,0,No Data', 'a zero is a zero, drawn and written, and a missing value is neither', miss);
  expect(miss.donut[0] === 2 && miss.donut[1] === '4' && miss.heat === 2 && miss.low >= 45, `no total and no scale counts them (donut ${miss.donut[1]}, ${miss.heat} of 4 cells, axis from ${miss.low})`, miss);
  expect(miss.lit.length === 5 && miss.lit.every(Boolean), 'the place being read in a heat grid keeps its own color inside a frame, at every step', miss.lit);
  expect(miss.hist.at(-1).join() === 'No Data,2' && miss.hist.slice(0, -1).reduce((a, r) => a + +r[1], 0) === 4, 'a histogram counts what is there and says how many are not', miss.hist);
  expect(miss.attr.join() === '3,No Data,4' && miss.none === 'No Data', 'the same from data-values="3,,4"; a chart with nothing says No Data', [miss.attr, miss.none]);

  const time = await p.evaluate(() => {
    const V = (n) => [...Array(n)].map((_, i) => 20 + (i * 7) % 13), D = 864e5, iso = (t) => new Date(t).toISOString().slice(0, 10), out = {};
    const xs = (f) => { const d = f.querySelector('.s4-chart-line').getAttribute('d'); return [...d.matchAll(/(?:^M|L|C[^C]*? )([\d.]+) [\d.]+(?=[CL]|$)/g)].map((m) => +m[1]); };
    const u = chart('data-type="line"', { labels: ['2026-01-01', '2026-01-02', '2026-11-30'], series: [{ name: 'A', values: [1, 2, 3] }] }), ux = xs(u); out.uneven = (ux[1] - ux[0]) / (ux[2] - ux[0]); out.true = 1 / 333;
    const e = chart('data-type="line" data-axis="even"', { labels: ['2026-01-01', '2026-01-02', '2026-11-30'], series: [{ name: 'A', values: [1, 2, 3] }] }), ex = xs(e); out.even = (ex[1] - ex[0]) / (ex[2] - ex[0]);
    const s = chart('data-type="line"', { labels: ['2026-03-01', '2026-01-01', '2026-02-01'], series: [{ name: 'A', values: [3, 1, 2] }] }); out.sorted = rows(s).map((r) => r[1]).join();
    const sets = { 'thirty names': [...Array(30)].map((_, i) => 'November ' + (i + 1)), 'thirty days': [...Array(30)].map((_, i) => iso(Date.UTC(2026, 10, 1) + i * D)), 'two years of days': [...Array(730)].map((_, i) => iso(Date.UTC(2025, 2, 9) + i * D)), 'forty hours': [...Array(40)].map((_, i) => new Date(Date.UTC(2026, 7, 3, 9) + i * 36e5).toISOString().slice(0, 16)), 'a leap to a month': ['2026-08-30', '2026-08-31', '2026-09-01', '2026-09-02'], 'months': [...Array(24)].map((_, i) => new Date(Date.UTC(2025, i, 1)).toISOString().slice(0, 7)) };
    out.sets = []; for (const type of ['area', 'column']) for (const w of [260, 390, 640, 800, 1240]) for (const k in sets) {
      document.getElementById('box').style.inlineSize = w + 'px';
      const f = chart(`data-type="${type}"`, { labels: sets[k], series: [{ name: 'A', values: V(sets[k].length) }] }), a = axis(f), line1 = a.filter((t) => t.y === a[0].y), ends = [f.querySelector('.s4-chart-grid').getBoundingClientRect()];
      let touch = 0; for (let i = 1; i < a.length; i++) if (a[i].y === a[i - 1].y && a[i].l < a[i - 1].r + 4) touch++;
      const c = (t) => (t.l + t.r) / 2; out.sets.push({ k, type, w, touch, n: line1.length, first: line1[0].s, last: line1.at(-1).s, atEnd: c(line1.at(-1)) > ends[0].right - (type === 'column' ? Math.max(60, ends[0].width / sets[k].length) : 40) });
    }
    out.twice = []; for (const w of [260, 390, 640, 800, 1240]) for (const n of [2000, 3500, 5000, 9000]) {
      document.getElementById('box').style.inlineSize = w + 'px';
      const f = chart('data-type="line"', { labels: [...Array(n)].map((_, i) => new Date(Date.UTC(2026, 7, 3) + i * 6e4).toISOString().slice(0, 16)), series: [{ name: 'A', values: V(n) }] }), a = axis(f), l = a.filter((t) => t.y === a[0].y).map((t) => t.s);
      if (l.length < 2 || l.some((t, i) => i && t === l[i - 1])) out.twice.push([w, n, l.join(' ')]);
    }
    document.getElementById('box').style.inlineSize = '800px';
    const lang = (l) => { const f = make(`<figure class="s4-chart" lang="${l}" data-type="line"></figure>`); S4.chart(f, { labels: ['2026-03-01', '2026-05-01', '2026-10-01'], series: [{ name: 'A', values: [1, 2, 3] }] }); return axis(f).map((t) => t.s).join(' ') + ' | ' + rows(f)[0][0]; };
    out.de = lang('de'); out.fr = lang('fr');
    return out;
  });
  expect(Math.abs(time.uneven - time.true) < 0.004 && Math.abs(time.even - 0.5) < 0.01, `January 1, January 2 and November 30: the first gap is ${(time.uneven * 100).toFixed(1)}% of the axis (true: ${(time.true * 100).toFixed(1)}%); data-axis="even" keeps half`, time);
  expect(time.sorted === '1,2,3', 'dates out of order are drawn in order', time.sorted);
  const bad = time.sets.filter((s) => s.touch || !s.atEnd || !/1|Mar 9|9 AM|30|Jan|Aug/.test(s.first));
  expect(!time.twice.length, 'readings that stop in the middle of a day: the last day is written once, not at its start and again at the end', time.twice);
  expect(!bad.length, `${time.sets.length} axes (names, days, hours, months, years; 260 to 1240 wide): no two labels touch, the first and the last are there`, bad.slice(0, 6));
  expect(/Mär|Mai|Okt/.test(time.de) && /mars|mai|oct/.test(time.fr), `dates are written in the page's language (${time.de} · ${time.fr})`, time);

  const many = await p.evaluate(() => {
    const S = (n) => [...Array(n)].map((_, i) => ({ name: 'S' + (i + 1), values: [i + 1, i + 2] })), out = {};
    const l = chart('data-type="line"', { labels: ['a', 'b'], series: S(9) }); out.note = (l.querySelector('.s4-chart-note') || {}).textContent; out.lines = l.querySelectorAll('.s4-chart-line').length; out.heads = (rows(l), l.querySelectorAll('thead th').length);
    const st = chart('data-type="column" data-stack', { labels: ['a', 'b'], series: S(9) }); out.legend = st.querySelector('.s4-chart-legend').textContent; key(st, 'Home'); out.total = st.querySelector('.s4-chart-tip').textContent;
    const d = chart('data-type="donut"', { labels: 'abcdefgh'.split(''), series: [{ values: [8, 7, 6, 5, 4, 3, 2, 1] }] }); out.donut = d.querySelector('[data-big]').textContent + ' ' + d.querySelector('.s4-chart-legend li:last-child').textContent;
    const neg = chart('data-type="donut"', { labels: ['a', 'b'], series: [{ values: [3, -2] }] }); out.neg = [neg.dataset.drawn, neg.querySelector('tbody').textContent, neg.querySelectorAll('.s4-chart-arc').length];
    const gone = chart('data-type="spark"', { labels: ['a', 'b'], series: [{ values: [3, 2] }] }); out.gone = [gone.dataset.drawn, gone.querySelector('tbody').textContent];
    const ref = chart('data-type="column"', { labels: ['a', 'b'], series: [{ name: 'A', values: [3, 2] }], refs: [{ y: 9, name: 'Goal' }] }); out.ref = [ref.querySelectorAll('.s4-chart-ref').length, ref.querySelector('desc').textContent, (rows(ref), ref.querySelector('tfoot').textContent)];
    return out;
  });
  expect(many.lines === 6 && many.note === '6 of 9 series shown. The table has them all.' && many.heads === 10, `nine lines: six drawn, "${many.note}", the table has all`, many);
  expect(/Other \(4\)/.test(many.legend) && /Total 45$/.test(many.total), `nine stacked parts: the smallest are "Other (4)" and the total is whole ("${many.total}")`, many);
  expect(/^36 Other \(3\)6/.test(many.donut), `eight donut parts: the smallest three are one, the total is whole (${many.donut})`, many);
  expect(many.neg[0] === 'table' && many.neg[2] === 0 && /-2/.test(many.neg[1]) && many.gone[0] === 'table', 'a donut with a part below zero, and a type that is gone, show their numbers as rows', many);
  expect(many.ref[0] === 1 && /Goal at 9/.test(many.ref[1]) && /Goal9/.test(many.ref[2]), 'a reference line is drawn, in the description and in the table', many);
  expect(warns.filter((w) => /S4 chart/.test(w)).length >= 5, `each is said in the console too (${warns.length} warnings)`, warns);
  await ctx.close();
}

if (run(10)) console.log('10. work: one drawing a call, one style pass a drawing, few elements, true widths');
if (run(10)) {
  /* six charts of 31 long labels, made in each way an app makes them. Drawings: how often a chart's own svg is put in. Style
     passes: how often the browser worked styles out while the script ran (DevTools' count, not time) */
  const count = async (type, how, bad) => {
    const { ctx, p } = await bare(), cdp = await ctx.newCDPSession(p); await cdp.send('Performance.enable');
    const passes = async () => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'RecalcStyleCount').value;
    await p.evaluate(({ type, how }) => {
      window.draws = 0; new MutationObserver((L) => L.forEach((m) => m.addedNodes.forEach((x) => { if (x.tagName === 'svg' && x.getAttribute('role') === 'img') draws++; }))).observe(document.documentElement, { childList: true, subtree: true });
      const L = [...Array(31)].map((_, i) => 'November ' + (i + 1)), box = document.getElementById('box'), at = how === 'in the page' ? `data-labels="${L}" data-values="${L.map((_, i) => i * 3 + 5)}"` : '';
      window.D = { labels: L, series: [{ name: 'A', values: L.map((_, i) => i * 3 + 5) }] };
      box.style.inlineSize = how === 'at a fraction of a pixel' ? '700.4px' : '700px'; box.hidden = how === 'in a hidden screen';
      window.put = () => { box.innerHTML = `<figure class="s4-chart" data-type="${type}" ${at} ${how === 'with padding' ? 'style="padding:16px"' : ''}><figcaption class="s4-chart-title">Test</figcaption></figure>`.repeat(6); };
    }, { type, how });
    if (how === 'added a frame before') { await p.evaluate(() => put()); await Q.frame(p, 3); }
    const s0 = await passes();
    await p.evaluate(({ how, bad }) => {
      if (how !== 'added a frame before') put();
      const go = () => { if (how !== 'in the page') for (const f of document.getElementById('box').children) { S4.chart(f, D); if (bad === 'twice') S4.chart(f, D); if (bad === 'each label') for (const t of f.querySelectorAll('svg[role] text')) { t.textContent += ' '; t.getComputedTextLength(); } } };
      return how === 'after Orion has started them' ? Promise.resolve().then(() => 0).then(go) : go();
    }, { how, bad });
    const s1 = await passes(); await Q.frame(p, 6);
    const hidden = await p.evaluate(() => { const n = draws; document.getElementById('box').hidden = false; return n; }); await Q.frame(p, 6);
    const n = await p.evaluate(() => draws); await ctx.close();
    return { type, how, before: hidden, drawings: n / 6, passes: +((s1 - s0) / 6).toFixed(2) };
  };
  const all = [];
  for (const type of ['area', 'donut']) for (const how of ['added and drawn at once', 'after Orion has started them', 'added a frame before', 'with padding', 'at a fraction of a pixel', 'in a hidden screen', 'in the page']) all.push(await count(type, how));
  const hid = all.filter((x) => x.how === 'in a hidden screen');
  expect(all.every((x) => x.drawings === 1), `one drawing for each chart, however it came to be (${all.map((x) => x.drawings).join(' ')})`, all.filter((x) => x.drawings !== 1));
  expect(hid.every((x) => x.before === 0), 'a chart in a hidden screen is not drawn until the screen is shown, then once', hid);
  expect(all.every((x) => x.passes <= 2), `at most two style passes a drawing, whatever the number of labels (${all.map((x) => x.passes).join(' ')})`, all.filter((x) => x.passes > 2));
  const twice = await count('area', 'added a frame before', 'twice'), each = await count('area', 'added a frame before', 'each label');
  expect(twice.drawings === 2, `known bad: a chart drawn twice is counted twice (${twice.drawings})`, twice);
  expect(each.passes > 5, `known bad: labels measured one by one are ${each.passes} passes a drawing`, each);

  const { ctx, p } = await bare();
  const big = await p.evaluate(() => {
    const n = 5000, L = [...Array(n)].map((_, i) => 'P' + i), V = L.map((_, i) => +(50 + 20 * Math.sin(i / 90) + (i * 7919 % 13) + (i === 3333 ? 60 : 0)).toFixed(2)), out = {};
    for (const type of ['line', 'area', 'column', 'histogram', 'scatter', 'heat']) {
      const f = chart(`data-type="${type}"`, type === 'scatter' ? { series: [{ name: 'A', points: V.map((v, i) => [i, v]) }] } : type === 'heat' ? { labels: L.slice(0, 500), series: [...Array(10)].map((_, k) => ({ name: 'R' + k, values: V.slice(k * 500, k * 500 + 500) })) } : { labels: L, series: [{ name: 'A', values: V }] });
      const T = []; for (let i = 0; i < 5; i++) { const t0 = performance.now(); S4.chart(f, f._s4data); f.offsetHeight; T.push(performance.now() - t0); }
      out[type] = { nodes: f.querySelectorAll('*').length, ms: +T.sort((a, b) => a - b)[2].toFixed(1), path: Math.max(...[...f.querySelectorAll('.s4-chart-marks path')].map((x) => x.getAttribute('d').length)) };
      if (type === 'line') { key(f, 'End'); key(f, 'ArrowLeft'); out.key = f.querySelector('.s4-chart-tip').textContent; const b = f.querySelector('.s4-chart-line').getBBox(); out.peak = b.y; out.rows = rows(f).length; }
    }
    return out;
  });
  const kinds = Object.entries(big).filter(([, v]) => v && v.nodes);
  expect(kinds.every(([, v]) => v.nodes < 150), `5,000 values are a few dozen elements (${kinds.map(([k, v]) => `${k} ${v.nodes}`).join(', ')})`, big);
  expect(big.line.path < 40000 && /P4998/.test(big.key) && big.rows === 5000, `the line is thinned (${big.line.path} characters) and the keys (${big.key}) and the table (${big.rows} rows) still have every point`, big);
  note(`median time of a drawing with its layout, here: ${kinds.map(([k, v]) => `${k} ${v.ms}`).join(', ')} ms`);
  expect(kinds.every(([, v]) => v.ms < 1000), 'and none takes a second even on a slow machine (the aim is under 200 ms at full speed)', big);

  const widths = await p.evaluate(async () => {
    await document.fonts.ready; const words = ['November 11', 'Aug 2026', '$1,234.56', '12.5K', 'Wohnungswesen', 'Übergrößenträger', 'été', 'AVAToWa', '1111', '9:06 AM', '0–5', '一月', 'يناير', '49%'], out = [], real = CanvasRenderingContext2D.prototype.measureText, seen = {};
    CanvasRenderingContext2D.prototype.measureText = function (s) { seen[this.font] = 1; return real.call(this, s); };
    for (const scale of ['', 'compact', 'large']) {
      if (scale) document.documentElement.setAttribute('data-scale', scale); else document.documentElement.removeAttribute('data-scale');
      const f = chart('data-type="bar"', { labels: words, series: [{ name: 'A', values: words.map((_, i) => i + 1) }] });
      /* a name beside its bar ends at the axis less the room worked out for the widest: the room must be the widest name drawn */
      const names = [...f.querySelectorAll('svg[role] .s4-chart-name')].map((t) => t.getComputedTextLength()), base = f.querySelector('.s4-chart-base').getAttribute('d').match(/M([\d.]+)/)[1];
      out.push({ scale, room: base - 12, drawn: Math.max(...names) });
    }
    CanvasRenderingContext2D.prototype.measureText = real; document.documentElement.removeAttribute('data-scale');
    return { out, fonts: Object.keys(seen) };
  });
  expect(widths.out.every((x) => x.room >= x.drawn - 1 && x.room <= x.drawn + 2), `the room worked out for the widest name is its width as drawn (${widths.out.map((x) => `${x.room} for ${x.drawn.toFixed(1)}`).join(', ')})`, widths);
  await ctx.close();
}

if (run(11)) console.log('11. a spark: gaps, words, nothing measured');
if (run(11)) {
  const { ctx, p } = await bare();
  const r = await p.evaluate(() => {
    const el = make('<span class="s4-spark" data-values="4,5,,7,9" aria-label="Orders"></span>'); S4.init(el.parentElement);
    const a = { runs: el.querySelector('path').getAttribute('d').match(/M/g).length, label: el.getAttribute('aria-label'), role: el.getAttribute('role'), w: el.getBoundingClientRect().width };
    S4.spark(el, [1, 2, 3]); a.again = el.getAttribute('aria-label'); S4.spark(el, [null]); a.none = el.getAttribute('aria-label');
    S4.spark(el, [...Array(5000)].map((_, i) => i % 97 + (i === 3001 ? 500 : 0))); const d = el.querySelector('path').getAttribute('d'); a.long = d.length; a.peak = / 0\.0/.test(d);
    let reads = 0; const w = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth'), g = Element.prototype.getBoundingClientRect; Object.defineProperty(Element.prototype, 'clientWidth', { configurable: true, get() { reads++; return w.get.call(this); } }); Element.prototype.getBoundingClientRect = function () { reads++; return g.call(this); };
    for (let i = 0; i < 100; i++) S4.spark(el, [i, 2, 3]); a.reads = reads; Object.defineProperty(Element.prototype, 'clientWidth', w); Element.prototype.getBoundingClientRect = g;
    return a;
  });
  expect(r.runs === 2 && r.role === 'img' && r.label === 'Orders: from 4 to 9, highest 9, no data for 1 of 5' && r.again === 'Orders: from 1 to 3, highest 3' && r.none === 'Orders: No Data', `a gap where a value is missing, and the words ("${r.label}")`, r);
  expect(r.long < 6000 && r.peak && r.reads === 0, `5,000 values are ${r.long} characters with their peak kept, and 100 drawings read nothing from the page`, r);
  await ctx.close();
}

await browser.close(); server.close();
console.log(fails ? `\n${fails} check(s) failed.` : '\nCharts: every check passed.');
process.exit(fails ? 1 : 0);
