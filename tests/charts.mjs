#!/usr/bin/env node
/* Orion charts pack test (decision 0118). In Chromium, on a local server, prints what it measures:
   1. every chart of components/charts/charts.html is drawn by the pack (data-drawn), named and described, focusable (but a
      spark), with its numbers as a table;
   2. color: each series 3:1 or more from the pane it sits on, light and dark, with no seed (the quiet palette) and with a
      seed (the kit's series); a series keeps its color when the legend switches another off; with no seed the colors drawn
      are exactly the quiet palette the color kit finds (tokens --s4-series-quiet-2 … 6 in series.css; round 134), light,
      dark and high contrast;
   3. look: Inter with tabular figures, quiet gridlines (half strength), columns 16 wide with fully round data ends, a line
      that never passes a value (its box inside its points), a donut's parts with round ends;
   4. access: arrow keys move point to point and the glass readout follows (Home, End, Escape); a click shows the readout
      (nothing hover-only); the Table button shows every row; no text is cut by the chart's box (every label inside it);
   5. motion: a chart on screen while the page first draws is simply there; one below is revealed when scrolled to (its marks
      mid-motion are not at rest, then are), only transform and opacity move, and under reduced motion it is at rest at once;
      new values roll the number; new labels do not;
   6. right-to-left mirrors the chart (time from the right, bars growing to the left, the left arrow moving forward);
   7. extend, never fork: the chart reference page (no data-chart) is still drawn by the data pack, as before; the dashboard
      template draws its money chart with the pack in its brand's series colors.
   Usage: node tests/charts.mjs */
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
const browser = await pw.chromium.launch();
const PAGE = ORIGIN + '/components/charts/charts.html';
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
    for (const f of document.querySelectorAll('.s4-chart[data-chart]')) for (const m of f.querySelectorAll('.s4-chart-mark, .s4-chart-line, .s4-chart-arc')) {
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
  /* every slot, also those the reference page draws no mark for: a probe inside a chart wears --_c2 … 6 */
  const slots = await p.evaluate(() => { const f = document.querySelector('.s4-chart[data-chart]'); return [2, 3, 4, 5, 6].map((i) => { const d = document.createElement('i'); d.style.color = `var(--_c${i})`; f.append(d); const c = getComputedStyle(d).color; d.remove(); return c; }); });
  const allowed = new Set([primary, ...want]), stray = r.colors.filter((c) => !allowed.has(c));
  expect(!stray.length && slots.every((c, i) => c === want[i]), `${mode}${hc ? ' high contrast' : ''}, no seed: series 2 to 6 are exactly the quiet palette (${pal.slice(1).join(' ')}) and every mark drawn is the accent or one of them`, { stray, slots, want, drawn: r.colors });
}

console.log('1. every chart is drawn by the pack, named, described and has its table');
{
  const { ctx, p, errs } = await open();
  const all = await p.evaluate(() => [...document.querySelectorAll('.s4-chart[data-chart]')].map((f) => {
    const svg = f.querySelector(':scope > .s4-chart-plot > svg'), d = svg && document.getElementById(svg.getAttribute('aria-describedby') || '');
    return { type: f.getAttribute('data-type'), drawn: f.getAttribute('data-drawn'), role: svg && svg.getAttribute('role'), name: svg && svg.getAttribute('aria-label'), desc: d ? d.textContent : '', tab: svg && svg.getAttribute('tabindex'), table: !!f.querySelector('table'), rows: f.querySelectorAll('tbody tr').length };
  }));
  expect(all.length >= 17, `the reference page has every type (${all.length} charts: ${[...new Set(all.map((x) => x.type))].join(', ')})`, all.length);
  expect(all.every((x) => x.drawn === x.type), 'each is drawn by the charts pack (data-drawn)', all.filter((x) => x.drawn !== x.type));
  expect(all.every((x) => x.role === 'img' && x.name && x.desc.length > 10), 'each svg is an image named by its title and described in words', all.filter((x) => !(x.role === 'img' && x.name && x.desc.length > 10)));
  expect(all.every((x) => x.table && x.rows > 0), 'each has its numbers as a table', all.filter((x) => !x.table));
  expect(all.every((x) => (x.type === 'spark') === (x.tab === '-1')), 'each takes focus (a spark, beside its number, does not)', all.map((x) => x.type + ':' + x.tab));
  const hid = await p.evaluate(() => [...document.querySelectorAll('.s4-chart[data-chart] > .s4-chart-table.s4-visually-hidden')].map((t) => [t, ...t.querySelectorAll('.s4-table-wrap')].map((x) => getComputedStyle(x).overflowX).join('/')));
  expect(hid.length >= 4 && hid.every((x) => !/auto|scroll/.test(x)), `the ${hid.length} tables kept for screen readers (sparks, meters) are no scrollers, so no hidden Tab stop (${[...new Set(hid)].join(', ')})`, hid);
  note(`e.g. ${all[0].type}: "${all[0].name}": ${all[0].desc}`);
  expect(!errs.length, 'no script or console errors', errs);
  await ctx.close();
}

console.log('2. color: 3:1 on the pane, light and dark, without and with a seed; a series keeps its color');
for (const dark of [false, true]) {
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
      const f = document.querySelector('.s4-chart[data-legend="toggle"][data-chart]'), lines = () => [...f.querySelectorAll('.s4-chart-line')].map((l) => __c.paint(l));
      const before = lines(); f.querySelector('.s4-chart-series').click(); await window.__s4quiet.idle();
      const after = lines(), pressed = f.querySelector('.s4-chart-series').getAttribute('aria-pressed');
      f.querySelector('.s4-chart-series').click(); await window.__s4quiet.idle();
      return { before, after, pressed };
    });
    expect(r.pressed === 'false' && r.after.length === r.before.length - 1 && r.after[0] === r.before[1] && r.after[1] === r.before[2], 'switching the first series off leaves the others in their own colors (color follows the series)', r);
  }
  await ctx.close();
}

console.log('3. look: tabular Inter, quiet grid, round ends, a smooth line that never passes a value');
{
  const { ctx, p } = await open();
  const r = await p.evaluate(() => {
    const axis = getComputedStyle(document.querySelector('.s4-chart[data-chart] .s4-chart-axis')), grid = getComputedStyle(document.querySelector('.s4-chart[data-chart] .s4-chart-grid'));
    const col = document.querySelector('.s4-chart[data-chart][data-type="column"]:not([data-stack]) .s4-chart-mark'), cb = col.getBBox(), cd = col.getAttribute('d');
    const line = document.querySelector('.s4-chart[data-chart][data-type="line"] .s4-chart-line'), lb = line.getBBox(), ld = line.getAttribute('d');
    const pts = [...ld.matchAll(/(?:^M|C[^C]*? )([\d.]+) ([\d.]+)(?=C|$)/g)].map((m) => +m[2]);
    const arc = getComputedStyle(document.querySelector('.s4-chart[data-chart][data-type="donut"] .s4-chart-arc'));
    const stackTops = [...document.querySelectorAll('.s4-chart[data-chart][data-type="column"][data-stack] .s4-chart-mark')].filter((m) => /a/.test(m.getAttribute('d'))).length;
    const stackParts = document.querySelectorAll('.s4-chart[data-chart][data-type="column"][data-stack] .s4-chart-mark').length;
    return { font: axis.fontFamily, nums: axis.fontVariantNumeric, gridOpacity: grid.strokeOpacity, gridColor: grid.stroke, colW: cb.width, colRound: /a8 8 /.test(cd), curve: /C/.test(ld), lineTop: lb.y, lineBottom: lb.y + lb.height, ptTop: Math.min(...pts), ptBottom: Math.max(...pts), arcCap: arc.strokeLinecap, stackTops, stackParts };
  });
  expect(/Inter/.test(r.font) && /tabular-nums/.test(r.nums), `axis text is Inter with tabular figures (${r.font.split(',')[0]}, ${r.nums})`, r);
  expect(+r.gridOpacity === 0.5, `gridlines are quiet: ${r.gridColor} at ${r.gridOpacity}`, r);
  expect(r.colW <= 16.01 && r.colRound, `columns are at most 16 wide (${r.colW.toFixed(1)}) with a fully round data end (radius 8)`, r);
  expect(r.stackTops === 5 && r.stackParts > 5, `a stack has its round end only on top (${r.stackTops} round of ${r.stackParts} parts in 5 stacks)`, r);
  expect(r.curve && r.lineTop >= r.ptTop - 0.6 && r.lineBottom <= r.ptBottom + 0.6, `the line is a curve that stays between its highest and lowest point (box ${r.lineTop.toFixed(1)} to ${r.lineBottom.toFixed(1)}, points ${r.ptTop.toFixed(1)} to ${r.ptBottom.toFixed(1)})`, r);
  expect(r.arcCap === 'round', `a donut's parts have round ends (${r.arcCap})`, r);
  await ctx.close();
}

console.log('4. access: keys, a click, the table, no text cut');
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  const { ctx, p } = await open({ viewport: vp });
  if (vp.width === 1280) {
    const svg = p.locator('.s4-chart[data-chart][data-type="column"]:not([data-stack]) svg').first();
    await svg.focus(); await p.keyboard.press('ArrowRight');
    const tip = p.locator('.s4-chart[data-chart][data-type="column"]:not([data-stack]) .s4-chart-tip').first();
    const t1 = await tip.evaluate((t) => ({ hidden: t.hidden, text: t.textContent, h: t.getBoundingClientRect().height, bf: getComputedStyle(t).backdropFilter || getComputedStyle(t).webkitBackdropFilter }));
    await p.keyboard.press('ArrowRight'); const t2 = await tip.textContent();
    await p.keyboard.press('End'); const t3 = await tip.textContent();
    await p.keyboard.press('Escape'); const gone = await tip.evaluate((t) => t.hidden);
    expect(!t1.hidden && /Mon/.test(t1.text) && /Tue/.test(t2) && /Sun/.test(t3) && gone, `arrow keys move point to point: "${t1.text}" → "${t2}" … End "${t3}", Escape hides it`, { t1, t2, t3, gone });
    note(`the readout is ${t1.h.toFixed(0)}px tall, backdrop ${t1.bf}`);
    const box = await svg.boundingBox(); const mark = await p.locator('.s4-chart[data-chart][data-type="column"]:not([data-stack]) .s4-chart-mark').nth(3).boundingBox();
    await p.mouse.click(mark.x + mark.width / 2, mark.y + mark.height / 2);
    const tc = await tip.evaluate((t) => ({ hidden: t.hidden, text: t.textContent }));
    expect(!tc.hidden && /Thu/.test(tc.text), `a click on a column shows its readout ("${tc.text}"): nothing is hover-only`, tc);
    void box;
    const fig = p.locator('.s4-chart[data-chart][data-type="bar"]').first();
    await fig.locator('.s4-chart-toggle').click(); await Q.quiet(p);
    const t = await fig.evaluate((f) => ({ shown: !f.querySelector('.s4-chart-table').hidden, rows: f.querySelectorAll('tbody tr').length, labels: f.getAttribute('data-labels').split(',').length }));
    expect(t.shown && t.rows === t.labels, `the Table button shows every row (${t.rows} of ${t.labels})`, t);
    const ring = await p.evaluate(() => { const f = document.querySelector('.s4-chart[data-chart][data-type="donut"] svg'); f.focus(); return true; });
    await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
    const dt = await p.locator('.s4-chart[data-chart][data-type="donut"] .s4-chart-tip').textContent();
    expect(ring && /Food/.test(dt), `a donut's parts are reached by the keys too ("${dt}")`, dt);
  }
  const cut = await p.evaluate(() => {
    const out = [];
    for (const svg of document.querySelectorAll('.s4-chart[data-chart] .s4-chart-plot > svg')) {
      const r = svg.getBoundingClientRect();
      for (const t of svg.querySelectorAll('text')) { const b = t.getBoundingClientRect(); if (!b.width) continue; const o = Math.max(r.left - b.left, b.right - r.right, r.top - b.top, b.bottom - r.bottom); if (o > 1) out.push([t.textContent, +o.toFixed(1)]); }
      for (const n of svg.parentElement.querySelectorAll('.s4-chart-num')) { const b = n.getBoundingClientRect(); const o = Math.max(r.left - b.left, b.right - r.right); if (o > 1) out.push([n.textContent, +o.toFixed(1)]); }
    }
    return out;
  });
  expect(!cut.length, `${vp.width}: no chart text reaches past its chart's box (axis labels, names, numbers)`, cut);
  /* GitHub #38: a name above its bar is never crossed by the axis or a gridline, and a short bar's round end takes at most
     half its length, and a bar shorter than its thickness a square end with small corners (a quarter of its length): a
     short bar, not a half disc */
  const bars = await p.evaluate(() => {
    const crossed = [], ends = [];
    for (const f of document.querySelectorAll('.s4-chart[data-chart][data-type="bar"]')) {
      const names = [...f.querySelectorAll('svg text')].filter((t) => t.querySelector('tspan') || t.getAttribute('text-anchor') === 'end').map((t) => [t.textContent, t.getBBox()]);
      for (const g of f.querySelectorAll('.s4-chart-grid, .s4-chart-base')) {
        const segs = [...g.getAttribute('d').matchAll(/M([\d.]+) ([\d.]+)V([\d.]+)/g)].map((m) => [+m[1], +m[2], +m[3]]);
        for (const [x, y0, y1] of segs) for (const [n, b] of names) if (x > b.x - 1 && x < b.x + b.width + 1 && y1 > b.y && y0 < b.y + b.height) crossed.push([n, x]);
      }
      if (f.hasAttribute('data-table')) continue;   /* showing its table: the drawing is not laid out */
      for (const m of f.querySelectorAll('.s4-chart-mark')) { const b = m.getBBox(), r = +((m.getAttribute('d').match(/a([\d.]+)/) || [0, 0])[1]); if (r) ends.push({ len: +b.width.toFixed(1), th: +b.height.toFixed(1), r }); }
    }
    return { crossed, ends, worst: Math.max(...ends.map((e) => e.r / e.len)), over: ends.filter((e) => e.r > e.len / (e.len < e.th ? 4 : 2) + 0.15) };   /* the path's numbers are at a tenth of a pixel */
  });
  expect(!bars.crossed.length, `${vp.width}: no axis line or gridline runs through a bar's name`, bars.crossed);
  expect(bars.ends.length > 5 && !bars.over.length, `${vp.width}: a bar's round end is at most half its length, a quarter when the bar is shorter than its thickness (${bars.ends.length} round ends; worst ${bars.worst.toFixed(2)} of its length; shortest bar ${Math.min(...bars.ends.map((e) => e.len))}px)`, bars.over);
  const wrapped = await p.evaluate(() => { const f = document.querySelector('.s4-chart[data-chart][data-type="bar"]'); return { tspans: f.querySelectorAll('tspan').length, w: f.clientWidth }; });
  note(`${vp.width}: the bar chart with long names is ${wrapped.w}px wide; ${wrapped.tspans ? wrapped.tspans + ' name lines above their bars' : 'names beside their bars'}`);
  await ctx.close();
}

console.log('5. motion: first drawing at rest, Reveal when scrolled to, numbers roll, reduced motion instant');
{
  const { ctx, p } = await open({ viewport: { width: 1280, height: 700 } });
  const r0 = await p.evaluate(() => [...document.querySelectorAll('.s4-chart[data-chart]')].map((f) => ({ top: Math.round(f.getBoundingClientRect().top), pending: !!f.querySelector('svg[data-reveal]') })));
  const onScreen = r0.filter((x) => x.top < 700), below = r0.filter((x) => x.top > 760);
  expect(onScreen.length && onScreen.every((x) => !x.pending), `${onScreen.length} charts on screen at load are simply there (no Reveal on the page's first drawing)`, onScreen);
  expect(below.length && below.every((x) => x.pending), `${below.length} charts below the fold wait to be revealed`, below);
  const trans = await p.evaluate(() => getComputedStyle(document.querySelector('.s4-chart[data-chart] .s4-chart-marks')).transitionProperty);
  expect(trans.split(',').every((x) => /^\s*(transform|opacity)\s*$/.test(x)), `only transform and opacity move (${trans})`, trans);
  const donut = p.locator('.s4-chart[data-chart][data-type="donut"]');
  await donut.scrollIntoViewIfNeeded();
  const frames = [];
  for (let i = 0; i < 12; i++) { frames.push(await donut.evaluate((f) => { const m = f.querySelector('.s4-chart-marks'), svg = f.querySelector('svg'); return { pending: svg.hasAttribute('data-reveal'), t: getComputedStyle(m).transform, o: +getComputedStyle(m).opacity }; })); await p.waitForTimeout(30); }
  await Q.quiet(p);
  const end = await donut.evaluate((f) => getComputedStyle(f.querySelector('.s4-chart-marks')).transform);
  const moving = frames.some((x) => !x.pending && x.t !== 'none' && x.t !== 'matrix(1, 0, 0, 1, 0, 0)');
  expect(moving && (end === 'none' || end === 'matrix(1, 0, 0, 1, 0, 0)'), `scrolled to, the donut turns in (mid-motion ${frames.filter((x) => !x.pending)[1] ? frames.filter((x) => !x.pending)[1].t : '?'}) and comes to rest (${end})`, frames);
  const col = p.locator('#cp-week');
  await col.scrollIntoViewIfNeeded(); await Q.quiet(p);
  const before = await col.locator('.s4-chart-num').textContent();
  await p.click('#cp-next'); await Q.frame(p, 3);   /* mid-way: the roll is the motion being looked at */
  const mid = await col.evaluate((f) => { const n = f.querySelector('.s4-chart-num'); return { rolling: n.hasAttribute('data-s4-rolling') || !!n.querySelector('.s4-roll'), text: n.textContent }; });
  await Q.quiet(p);
  const after = await col.locator('.s4-chart-num').textContent();
  expect(mid.rolling && after === '35' && before === '30', `new values for the same days roll the number (${before} → ${after}, rolling mid-way: ${mid.rolling})`, { before, mid, after });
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
  const rr = await red.p.evaluate(() => { const f = [...document.querySelectorAll('.s4-chart[data-chart]')].find((x) => x.querySelector('svg[data-reveal]')); if (!f) return null; const m = f.querySelector('.s4-chart-marks'), u = f.querySelector('.s4-chart-uncover'); return { t: getComputedStyle(m).transform, o: getComputedStyle(m).opacity, u: u ? getComputedStyle(u).transform : null, type: f.getAttribute('data-type') }; });
  expect(rr && /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/.test(rr.t) && rr.o === '1' && (!rr.u || /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/.test(rr.u)), `under reduced motion a chart waiting for Reveal is already at rest (${rr && rr.type}: ${rr && rr.t}, opacity ${rr && rr.o})`, rr);
  await red.ctx.close();
}

console.log('6. right-to-left mirrors the chart');
{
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

console.log('7. extend, never fork: charts without data-chart are the data pack\'s, as before; the dashboard uses the pack');
{
  const { ctx, p, errs } = await open({ url: ORIGIN + '/components/chart/chart.html' });
  const r = await p.evaluate(() => [...document.querySelectorAll('.s4-chart')].map((f) => ({ drawn: f.getAttribute('data-drawn'), label: (f.querySelector('svg') || { getAttribute() { return ''; } }).getAttribute('aria-label'), marks: f.querySelectorAll('.s4-chart-mark, .s4-chart-line, .s4-chart-arc').length })));
  expect(r.length && r.every((x) => x.drawn === null && x.marks > 0 && /\. /.test(x.label || '. ')), `the ${r.length} charts on the chart page are drawn by the data pack (no data-drawn, the summary in the name, as before)`, r);
  expect(!errs.length, 'no errors on the chart page', errs);
  await ctx.close();
  const d = await open({ url: ORIGIN + '/templates/dashboard.html' });
  const dr = await d.p.evaluate(() => { const f = document.getElementById('tl-flow-chart'), marks = f.querySelectorAll('.s4-chart-mark'); window.__c || 0; const css = getComputedStyle(document.documentElement); return { drawn: f.getAttribute('data-drawn'), marks: marks.length, fills: [...new Set([...marks].map((m) => getComputedStyle(m).fill))], primary: css.getPropertyValue('--md-sys-color-primary').trim(), s2: css.getPropertyValue('--s4-series-2').trim(), table: f.querySelectorAll('tbody tr').length }; });
  expect(dr.drawn === 'column' && dr.marks === 24 && dr.fills.length === 2 && dr.table === 12, `the dashboard's money chart: 12 months x 2 series by the pack, its table 12 rows (fills ${dr.fills.join(', ')}; brand primary ${dr.primary}, series 2 ${dr.s2})`, dr);
  expect(!d.errs.length, 'no errors on the dashboard', d.errs);
  await d.ctx.close();
}

/* round 136: the glass readout stays inside the screen at every width down to 320 (it ran past the edge at 500 and the page
   scrolled sideways): each chart's first and last point, by the keys and by a tap on its last mark, dark */
console.log('8. the readout stays on the screen at 320, 390, 500 and 768 (no sideways scroll)');
for (const width of [320, 390, 500, 768]) {
  const { ctx, p } = await open({ viewport: { width, height: 900 }, dark: true });
  const r = await p.evaluate(async () => {
    const out = [], frame = () => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
    let widest = 0, n = 0;
    for (const f of document.querySelectorAll('.s4-chart[data-chart]:not([data-type="spark"])')) {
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

await browser.close(); server.close();
console.log(fails ? `\n${fails} check(s) failed.` : '\nCharts pack: every check passed.');
process.exit(fails ? 1 : 0);
