#!/usr/bin/env node
/* The selection audit (round 123, issue 27). Not part of npm test: it measures and prints, it fails nothing.
   Every selected state on the lab's phone screen (explore/selection-frame.html, real Orion components), at 390 wide, light
   and dark, with a colorful seed (blue) and with none: the painted fill, the label on it, the label's contrast on the
   fill, the fill's contrast with what sits around it (and with an unselected neighbour where there is one), and the motion
   when the selection moves (what animates, how long, which pattern, and whether the fill slides or changes in place).
   Then the same numbers for the lab's drafts (?fam=, ?rows=, ?move=), so the lab's words can quote them.
   It prints Markdown tables between "=== SELECTION AUDIT ===" lines, for docs/reviews/selection-audit.md.
     node tests/selection-audit.mjs [--today-only] */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let pw; try { pw = await import('playwright'); } catch { pw = createRequire(join(root, 'x.js'))('playwright'); }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => { const f = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(f)); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/explore/selection-frame.html`;
const browser = await pw.chromium.launch();
const errors = [];

/* ---------- what is measured, in the page ---------- */
const STATES = {
  pick: ['chip-filter', 'chip-input', 'group', 'tabs', 'nav', 'switch', 'checkbox', 'radio'],
  rows: ['list-segmented', 'list', 'tree', 'menu', 'table', 'nav'],
};
const NAMES = { 'chip-filter': 'Filter chip', 'chip-input': 'Input chip', group: 'Connected button group', tabs: 'Tabs', nav: 'Navigation bar', switch: 'Switch (on)', checkbox: 'Checkbox (checked)', radio: 'Radio (checked)', 'list-segmented': 'Segmented list row', list: 'List row (in a pane)', tree: 'Tree row', menu: 'Menu item (radio)', table: 'Table row (checked)' };

function inPage(ids) {
  const parse = (s) => {
    let m = s.match(/^rgba?\(([^)]+)\)$/);
    if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
    m = s.match(/^color\(srgb ([^)]+)\)$/);
    if (m) { const p = m[1].split(/[\s/]+/).filter(Boolean).map(Number); return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1]; }
    const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.fillStyle = '#000'; cx.fillStyle = s; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255];
  };
  const over = (f, b) => { const a = f[3]; return [f[0] * a + b[0] * (1 - a), f[1] * a + b[1] * (1 - a), f[2] * a + b[2] * (1 - a), 1]; };
  /* the color an element paints: its own background over its ancestors' (a pseudo-element's over its element's) */
  const paint = (el, pseudo) => {
    const chain = []; let n = el; while (n && n.nodeType === 1) { chain.push(getComputedStyle(n).backgroundColor); n = n.parentElement; }
    let c = [255, 255, 255, 1]; for (let i = chain.length - 1; i >= 0; i--) c = over(parse(chain[i]), c);
    if (pseudo) c = over(parse(getComputedStyle(el, pseudo).backgroundColor), c);
    return c;
  };
  const lum = (c) => { const v = c.slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return Math.round(((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)) * 100) / 100; };
  const hex = (c) => '#' + c.slice(0, 3).map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
  const text = (el, bg) => { const c = parse(getComputedStyle(el).color); return c[3] < 1 ? over(c, bg) : c; };
  const q = (sel, r = document) => r.querySelector(sel);
  const glide = (box) => box && q(':scope .sl-glide', box);
  const copyAt = (layer, i) => layer && layer.children[i];
  const idx = (el) => [...el.parentElement.children].indexOf(el);
  const out = {};
  for (const id of ids) {
    const box = q(`[data-sel="${id}"]`); if (!box) continue;
    let fill, fillPseudo = null, label = null, labelColor = null, around = paint(box.parentElement), other = null;
    const g = glide(box);
    if (id.startsWith('chip')) { fill = q('[aria-pressed="true"]', box); label = fill; other = q('[aria-pressed="false"]', box); around = paint(box); }
    else if (id === 'group') {
      const ink = q('.s4-button-group-ink', box), on = q('[aria-pressed="true"]', box), front = ink.lastElementChild;
      /* round 130 (decision 0126): each copy of the pill is a moving window; its third part paints the fill, its fourth holds the labels' copies */
      fill = q('s4-w3', front) || [...ink.querySelectorAll('span')].find((s) => parse(getComputedStyle(s).backgroundColor)[3] > 0) || ink;
      const layer = q('s4-w4', front) || [...ink.querySelectorAll('span')].find((s) => s.children.length >= 3 && s.children[0].textContent.trim());
      label = copyAt(layer, [...box.querySelectorAll('.s4-button')].indexOf(on)) || on; around = paint(box);
    } else if (id === 'tabs') {
      fill = q('.s4-tabs-indicator s4-w3', box) || q('.s4-tabs-indicator', box); const on = q('.s4-tab[aria-selected="true"]', box);
      label = copyAt(q('.sl-copies', box), [...box.querySelectorAll('.s4-tab')].indexOf(on)) || on; around = paint(box);
    } else if (id === 'nav') {
      const pill = q(':scope > .s4-nav-pill', box); fill = q('s4-w3', pill) || pill; const on = q('.s4-nav-item[aria-current="page"]', box);
      const c = copyAt(q('s4-w4', pill) || pill.firstElementChild, [...box.querySelectorAll(':scope > .s4-nav-item')].indexOf(on));
      label = (c && q('.s4-nav-label', c)) || q('.s4-nav-label', on); around = paint(box);
    } else if (id === 'switch') { const sw = box.matches('.s4-switch') ? box : q('.s4-switch', box); fill = q('.s4-switch-track', sw); labelColor = paint(q('.s4-switch-handle', sw)); around = paint(box); }
    else if (id === 'checkbox') { fill = q('.s4-checkbox-box', box); labelColor = parse(getComputedStyle(fill, '::after').backgroundColor); around = paint(box); }
    else if (id === 'radio') { const r = q('.s4-radio:has(input:checked)', box); fill = q('.s4-radio-ring', r); fillPseudo = '::after'; around = paint(r); }
    else if (id === 'list-segmented' || id === 'list') { fill = q('.s4-list-item[aria-selected="true"]', box); label = q('.s4-list-headline', fill); other = q('.s4-list-item[aria-selected="false"]', box); around = paint(box.parentElement); }
    else if (id === 'tree') { fill = q('.s4-tree-item[aria-selected="true"] > .s4-tree-row', box); label = q('.s4-tree-label', fill); other = q('.s4-tree-item:not([aria-selected="true"]) > .s4-tree-row', box); around = paint(box); }
    else if (id === 'menu') { fill = q('.s4-menu-item[aria-checked="true"]', box); label = fill; other = q('.s4-menu-item[aria-checked="false"]', box); around = paint(box); }
    else if (id === 'table') { const tr = q('tbody tr:has(input:checked)', box); fill = tr && tr.children[1]; label = fill; const o = q('tbody tr:not(:has(input:checked))', box); other = o && o.children[1]; around = paint(box); }
    if (!fill) { out[id] = { missing: true }; continue; }
    if (g && !g.hidden) { /* a draft's sliding fill: the fill is the glide, the label its copy */
      const sel = id === 'menu' ? '[aria-checked="true"]' : id === 'tree' ? '.s4-tree-item[aria-selected="true"] > .s4-tree-row' : '[aria-selected="true"]';
      const items = [...box.querySelectorAll(id === 'menu' ? '.s4-menu-item' : id === 'tree' ? '.s4-tree-row' : '.s4-list-item')];
      const c = copyAt(q('.sl-glide-copies', g), items.indexOf(q(sel, box)));
      fill = g; label = c ? (q('.s4-list-headline, .s4-tree-label', c) || c) : label;
    }
    const f = paint(fill, fillPseudo), l = labelColor || (label ? text(label, f) : null), o = other ? paint(other) : null;
    out[id] = { fill: hex(f), label: l ? hex(l) : '', onFill: l ? ratio(l, f) : null, fromAround: ratio(f, around), around: hex(around), fromOther: o ? ratio(f, o) : null, other: o ? hex(o) : '' };
  }
  return out;
}

/* the motion: move each selection and record what animates inside the component */
const TRIGGERS = {
  'chip-filter': '[data-sel="chip-filter"] [aria-pressed="false"]', 'chip-input': '[data-sel="chip-input"] [aria-pressed="false"]',
  group: '[data-sel="group"] .s4-button[value="day"]', tabs: '[data-sel="tabs"] #sf-t1', nav: '[data-sel="nav"] .s4-nav-item:first-of-type',
  switch: '[data-sel="switch"] > input', checkbox: '[data-sel="checkbox"] input', radio: '[data-sel="radio"] input[value="savings"]',
  'list-segmented': '[data-sel="list-segmented"] [data-value="reserve"]', list: '[data-sel="list"] .s4-list-item[aria-selected="false"]',
  tree: '[data-sel="tree"] .s4-tree-item:not([aria-selected="true"]):not([aria-expanded]) > .s4-tree-row', menu: '[data-sel="menu"] .s4-menu-item[aria-checked="false"]',
  table: '[data-sel="table"] tbody tr:nth-child(2) input',
};
/* before the tap: collect every animation that starts inside the component over the next frames (each frame's
   document.getAnimations(), so a transition that starts a frame late is not missed) */
function watch(id) {
  const box = document.querySelector(`[data-sel="${id}"]`), seen = window.__seen = new Set(), until = performance.now() + 400;
  const sig = () => [...box.querySelectorAll('button, input, [role="option"], .s4-tree-item, .s4-chip, .s4-tab')].map((e) => [e.getAttribute('aria-pressed'), e.getAttribute('aria-selected'), e.getAttribute('aria-checked'), e.getAttribute('aria-current'), e.checked].join()).join('|');
  window.__sig = sig; window.__before = sig();
  const tick = () => { box.getAnimations({ subtree: true }).forEach((a) => seen.add(a)); document.getAnimations().forEach((a) => { const t = a.effect && a.effect.target; if (t && box.contains(t)) seen.add(a); }); if (performance.now() < until) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  /* what a moving fill looks like 60ms after the tap (the ink, pill, indicator or glide: is it marked to animate, and where is it) */
  window.__peek = ''; setTimeout(() => { const f = box.querySelector('.s4-button-group-ink, :scope > .s4-nav-pill, .s4-tabs-indicator, .sl-glide'); if (f) window.__peek = (f.className + ' data-animate=' + f.hasAttribute('data-animate') + ' running=' + f.getAnimations({ subtree: true }).length + ' ' + (f.getAttribute('style') || '').slice(0, 90)); }, 60);
}
function motionIn(id) {
  const names = new Set(); for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch { continue; } const walk = (rs) => { for (const r of rs) { if (r.style) for (const p of r.style) if (/^--s4-motion-[a-z-]+$/.test(p) && !/spring|pattern|energy/.test(p)) names.add(p); if (r.cssRules) walk(r.cssRules); } }; walk(rules); }
  const cs = getComputedStyle(document.documentElement), tokens = [...names].map((n) => [n.replace('--s4-motion-', ''), cs.getPropertyValue(n).trim()]).filter((t) => /^\d/.test(t[1]));
  const rows = [...window.__seen].map((a) => {
    const t = a.effect.target, dur = Math.round(a.effect.getComputedTiming().duration);
    const props = a.transitionProperty ? [a.transitionProperty] : a.animationName ? ['@' + a.animationName] : (a.effect.getKeyframes ? [...new Set(a.effect.getKeyframes().flatMap((k) => Object.keys(k).filter((x) => !['offset', 'easing', 'composite', 'computedOffset'].includes(x))))] : []);
    const pat = [];   /* durations are shared by several patterns (250ms is Ink, Bend and Emerge): the report names the pattern from the CSS */
    const cls = ((typeof t.className === 'string' && t.className.split(' ')[0]) || t.tagName.toLowerCase()) + (a.effect.pseudoElement || '');   /* ::before is the press layer */
    return { on: cls, props: props.join(' '), dur, pat: [...new Set(pat)].slice(0, 3).join('/') };
  });
  const uniq = []; rows.forEach((r) => { const k = r.on + r.props + r.dur; if (!uniq.find((u) => u.k === k)) uniq.push({ ...r, k }); });
  const slides = uniq.some((r) => /transform|translate|left|top|inset/.test(r.props) && /pill|ink|indicator|glide|handle|^span$|s4-win|^s4-w\d/.test(r.on));
  return { changed: window.__sig() !== window.__before, slides, peek: window.__peek, list: uniq.map(({ k, ...r }) => r) };
}

async function open(params) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(params + ': ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(params + ': ' + m.text()); });
  await p.goto(BASE + '?' + params); await p.waitForTimeout(900);
  await p.evaluate(() => document.fonts && document.fonts.ready); await p.waitForTimeout(300);
  return { p, ctx };
}
const MODES = [['light', 'none'], ['light', 'blue'], ['dark', 'none'], ['dark', 'blue']];
async function measure(extra = '') {
  const res = {};
  for (const [theme, seed] of MODES) for (const s of ['pick', 'rows']) {
    const { p, ctx } = await open(`s=${s}&theme=${theme}&seed=${seed}${extra}`);
    const r = await p.evaluate(inPage, STATES[s]);
    for (const [id, v] of Object.entries(r)) { res[id] = res[id] || {}; res[id][theme + '-' + seed] = v; }
    await ctx.close();
  }
  return res;
}
async function motion(extra = '') {
  const res = {};
  for (const s of ['pick', 'rows']) for (const id of STATES[s]) {
    if (res[id]) continue;
    const { p, ctx } = await open(`s=${s}&theme=light&seed=blue${extra}`);
    const el = p.locator(TRIGGERS[id]).first();
    try {
      await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(150); await p.evaluate(watch, id);
      await el.click({ force: id === 'switch' || id === 'checkbox' || id === 'radio' || id === 'table' }); await p.waitForTimeout(450);
      res[id] = await p.evaluate(motionIn, id);
      if (!res[id].changed) {   /* a tap does not select it (an input chip): select it from code to see how it changes */
        await p.evaluate(watch, id); await el.evaluate((b) => b.setAttribute('aria-pressed', 'true')); await p.waitForTimeout(450);
        res[id] = { ...(await p.evaluate(motionIn, id)), note: 'a tap does not select it; selected from code' };
      }
    }
    catch (e) { res[id] = { error: String(e.message).split('\n')[0] }; }
    await ctx.close();
  }
  return res;
}

const f = (x) => (x == null ? 'n/a' : x.toFixed(1));
function table(title, res, withOther = true) {
  const lines = [`### ${title}`, '', '| State | Light, no seed | Light, blue seed | Dark, no seed | Dark, blue seed |', '|---|---|---|---|---|'];
  for (const id of Object.keys(NAMES)) {
    const r = res[id]; if (!r) continue;
    const cell = (k) => { const v = r[k]; if (!v || v.missing) return 'missing'; return `${v.fill} label ${v.label || 'n/a'}: label **${f(v.onFill)}**, from around **${f(v.fromAround)}**` + (withOther && v.fromOther != null ? `, from unselected **${f(v.fromOther)}**` : ''); };
    lines.push(`| ${NAMES[id]} | ${MODES.map(([t, s]) => cell(t + '-' + s)).join(' | ')} |`);
  }
  return lines.join('\n');
}
function motionTable(title, res) {
  const lines = [`### ${title}`, '', '| State | Slides? | What animates (element: property, duration) |', '|---|---|---|'];
  for (const id of Object.keys(NAMES)) {
    const r = res[id]; if (!r) continue;
    if (r.error) { lines.push(`| ${NAMES[id]} | ? | could not move it: ${r.error} |`); continue; }
    lines.push(`| ${NAMES[id]} | ${r.slides ? 'slides' : r.list.length ? 'in place' : 'instant'} | ${r.list.length ? r.list.map((x) => `${x.on}: ${x.props}, ${x.dur}ms${x.pat ? ' (' + x.pat + ')' : ''}`).join('; ') : 'nothing animates'}${r.note ? ' (' + r.note + ')' : ''}${r.peek ? ' [at 60ms: ' + r.peek + ']' : ''} |`);
  }
  return lines.join('\n');
}

/* the button group's ink after a real mouse tap and after element.click(): a timeline of its attribute changes and of the
   transitions that run, start or are cancelled on it (the audit saw no slide after a real tap) */
async function inkTimeline(how, where) {
  let p, ctx;
  if (where) { ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); p = await ctx.newPage(); await p.goto(BASE.replace('explore/selection-frame.html', where)); await p.waitForTimeout(1200); }
  else ({ p, ctx } = await open('s=pick&theme=light&seed=blue'));
  const G = where ? '#period' : '[data-sel="group"]';
  await p.evaluate((G) => {
    const g = document.querySelector(G), ink = g.querySelector('.s4-button-group-ink'), t0 = performance.now(), log = window.__inklog = [];
    const front = () => ink.lastElementChild, cs = () => getComputedStyle(front());   /* a moving window since round 130: it moves by translate */
    log.push('before: style=' + (ink.getAttribute('style') || '').replace(/\s+/g, '').slice(0, 40) + ' translate=' + cs().translate + ' transition=' + cs().transition.slice(0, 80) + ' pressed=' + g.querySelector('[aria-pressed="true"]').textContent.trim());
    const at = () => Math.round(performance.now() - t0);
    new MutationObserver((rs) => rs.forEach((r) => { if (r.target === ink) log.push(at() + 'ms ' + r.attributeName + '=' + (r.attributeName === 'style' ? (ink.getAttribute('style') || '').replace(/\s+/g, '').slice(0, 40) : ink.getAttribute(r.attributeName))); })).observe(ink, { attributes: true });
    ['transitionrun', 'transitionstart', 'transitioncancel', 'transitionend'].forEach((n) => g.addEventListener(n, (e) => { if (ink.contains(e.target)) log.push(at() + 'ms ' + n + ' ' + e.propertyName); }, true));
    new ResizeObserver(() => log.push(at() + 'ms resize seen')).observe(g);
    g.querySelectorAll(':scope > .s4-button').forEach((b) => ['pointerdown', 'pointerup', 'click'].forEach((n) => b.addEventListener(n, () => log.push(at() + 'ms ' + n + ' ' + b.value), true)));
  }, G);
  const day = p.locator(G + ' > .s4-button:not([aria-pressed="true"])').first();
  if (how === 'mouse') await day.click(); else await day.evaluate((b) => b.click());
  await p.evaluate((G) => new Promise((r) => setTimeout(() => { const g = document.querySelector(G + ' > .s4-button-group-ink'); window.__inklog.push('20ms after: translate=' + getComputedStyle(g.lastElementChild).translate + ' transition=' + getComputedStyle(g.lastElementChild).transition.slice(0, 80) + ' running=' + g.getAnimations({ subtree: true }).length); r(); }, 20)), G);
  await p.waitForTimeout(500);
  const log = await p.evaluate(() => window.__inklog.join('; '));
  await ctx.close();
  return `- ${where ? where + ', ' : ''}${how === 'mouse' ? 'a real mouse tap' : 'element.click()'}: ${log}`;
}

const out = [];
out.push('### The button group\'s ink, step by step\n\n' + [await inkTimeline('mouse'), await inkTimeline('script'), await inkTimeline('mouse', 'components/button-group/button-group.html'), await inkTimeline('script', 'components/button-group/button-group.html')].join('\n'));
out.push(table('Today: colors and contrast', await measure()));
out.push(motionTable('Today: motion (light, blue seed; one tap that moves or adds a selection)', await motion()));
if (!process.argv.includes('--today-only')) {
  for (const [q, opts] of [['fam', ['A', 'B', 'C']], ['rows', ['A', 'B', 'C']]]) for (const o of opts) out.push(table(`Draft ${q}=${o}`, await measure(`&${q}=${o}`)));
  out.push(motionTable('Draft move=B: motion', await motion('&move=B')));
}
console.log('=== SELECTION AUDIT ===\n' + out.join('\n\n') + '\n=== SELECTION AUDIT ===');
if (errors.length) console.log('Page errors:\n' + [...new Set(errors)].join('\n'));
await browser.close(); server.close();
