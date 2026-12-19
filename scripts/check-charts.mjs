#!/usr/bin/env node
/* Chart series colors are proven (decision 0118). Part of npm run check; no browser, no dependencies.
   The charts pack colors its series --s4-series-1 … 6: 1 is the accent (primary), 2 to 6 come from the color kit's
   series() (components/core/color-kit.js), from the seed at run time or, with no seed, from monochrome primary
   (components/charts/series.css, written by scripts/build-series.mjs). For every scheme check:accent sweeps (24 hues x 4
   variants and the named accents in vibrant and their own variant), on neutral and tinted surfaces, light and dark, standard
   and high contrast, and for the quiet palettes of all four modes, this proves:
     contrast   every series stands 3:1 or more from every surface a chart may sit on (the eight surface roles of that
                scheme; on the neutral base also the warm and cool gray dials of components/base/gray.css)
     apart      every two series are told apart under normal vision and under protan, deutan and tritan simulation
                (Machado, Oliveira and Fernandes 2009, full severity): the OKLab distance x100 of each pair, the smallest of
                the four, is at least FLOOR.all, and of neighbours in the order (they touch in a stack) at least FLOOR.adj
   Known-bad, so the check proves something: the seed's hue turned in even steps at one lightness (a naive wheel) must fail
   "apart" for most seeds, and Orion's fixed category colors (--s4-chart-1 … 6) must fail "contrast" on white.
   Usage: node scripts/check-charts.mjs */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadKit, quietPalettes, neutralSurfaces, ROLES } from './build-series.mjs';
import { memoColor, kitSchemes } from './color-memo.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const T = JSON.parse(readFileSync(join(root, 'tokens/tokens.json'), 'utf8')).tokens;
const { M3, kit } = loadKit(T, memoColor);   /* the same answers, each scheme worked out once (round 126) */
export const FLOOR = { all: 6, adj: 8 };
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const VIEW = ['normal', 'protan', 'deutan', 'tritan'];
/* the separation of a palette: the closest pair overall and the closest neighbours, each with the view it is closest in */
export function apartOf(pal) {
  const V = pal.map((h) => kit.views(h)), out = { all: [Infinity], adj: [Infinity] };
  for (let i = 0; i < pal.length; i++) for (let j = i + 1; j < pal.length; j++) for (let k = 0; k < 4; k++) {
    const d = 100 * Math.hypot(...V[i][k].map((x, q) => x - V[j][k][q]));
    if (d < out.all[0]) out.all = [d, VIEW[k], pal[i], pal[j]];
    if (j === i + 1 && d < out.adj[0]) out.adj = [d, VIEW[k], pal[i], pal[j]];
  }
  return out;
}
const hue = (h) => { const s = 0.7, l = 0.45, k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return '#' + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); };
const core = readFileSync(join(root, 'components/core/core.js'), 'utf8');
const ACCENTS = JSON.parse((core.match(/S4\.theme\.accents = (\{[^}]+\})/) || [, '{}'])[1].replace(/'/g, '"').replace(/(\w+):/g, '"$1":'));
const seeds = [...Array.from({ length: 24 }, (_, i) => [hue(i * 15), ['vibrant', 'tonal', 'fidelity', 'expressive']]),
  ...Object.entries(ACCENTS).filter(([, v]) => v && v !== '#000000').map(([, v]) => [v, [...new Set(['vibrant', kit.variantFor(v)])]])];
const N = neutralSurfaces(T);
/* the warm and cool gray dials (light mode only; dark and high contrast keep pure grays): their surfaces from gray.css */
const gray = readFileSync(join(root, 'components/base/gray.css'), 'utf8'), dials = [];
for (const m of gray.matchAll(/:where\(:root\[data-gray="(warm|cool)"\]:not\(\[data-contrast="high"\]\)\)\s*\{([^}]*)\}/g)) {
  const vals = ROLES.map((r) => (m[2].match(new RegExp(`--md-sys-color-${r}:\\s*(#[0-9a-f]{6})`)) || [])[1]).filter(Boolean);
  if (vals.length) dials.push([m[1], vals]);
}
let failures = 0, schemes = 0;
const worst = { contrast: [Infinity], all: [Infinity], adj: [Infinity] };
const fail = (msg) => { failures++; console.error('  x ' + msg); };
function prove(name, pal, surfaces) {
  schemes++;
  if (pal.length !== 6 || pal.some((h) => !/^#[0-9a-f]{6}$/.test(h || ''))) return fail(`${name}: not six #rrggbb colors: ${pal.join(' ')}`);
  for (const [i, h] of pal.entries()) for (const [sn, s] of surfaces) { const r = ratio(h, s); if (r < worst.contrast[0]) worst.contrast = [r, name, i + 1, sn]; if (r < 3) fail(`${name}: series ${i + 1} ${h} is ${r.toFixed(2)}:1 on ${sn} ${s}, needs 3:1`); }
  const a = apartOf(pal);
  for (const k of ['all', 'adj']) { if (a[k][0] < worst[k][0]) worst[k] = [a[k][0], name, a[k][1], a[k][2], a[k][3]]; if (a[k][0] < FLOOR[k]) fail(`${name}: ${k === 'adj' ? 'neighbours' : 'two series'} ${a[k][2]} and ${a[k][3]} are only ${a[k][0].toFixed(1)} apart (${a[k][1]}), needs ${FLOOR[k]}`); }
}
const named = (list, label) => list.map((s, i) => [`${label} ${ROLES[i]}`, s]);
/* 1. every seeded scheme (the kit works them out on worker threads first, a seed to a thread; the proof below reads them in order) */
const jobs = [];
for (const dark of [false, true]) for (const c of [0, 1]) for (const [seed, variants] of seeds) for (const tinted of [false, true]) for (const v of tinted ? ['tonal'] : variants)
  jobs.push([dark, c, { seed, variant: v, variantSet: true, surfaces: tinted ? 'tinted' : 'neutral' }]);
const seeded = await kitSchemes(T, jobs);
for (const [k, [dark, c, cfg]] of jobs.entries()) {
  const { seed, variant: v } = cfg, tinted = cfg.surfaces === 'tinted', s = seeded[k];
  const pal = [s.primary, ...[2, 3, 4, 5, 6].map((i) => s['--s4-series-' + i])], mode = (dark ? 'dark' : 'light') + (c ? '-hc' : '');
  const surfaces = tinted ? ROLES.map((r) => [r, s[r]]) : named(N[mode], 'neutral').concat(!dark && !c ? dials.flatMap(([d, list]) => named(list, d)) : []);
  prove(`${mode} ${seed} ${v}${tinted ? ' tinted' : ''}`, pal, surfaces);
}
/* 2. the quiet palettes (no seed), and series.css holds exactly them */
const quiet = quietPalettes(T, kit), css = readFileSync(join(root, 'components/charts/series.css'), 'utf8');
for (const [mode, pal] of Object.entries(quiet)) {
  const key = { light: 'light', dark: 'dark', 'high-contrast': 'light-hc', 'dark-high-contrast': 'dark-hc' }[mode];
  prove(`no seed, ${mode}`, pal, named(N[key], 'neutral').concat(mode === 'light' ? dials.flatMap(([d, list]) => named(list, d)) : []));
  for (const h of pal.slice(1)) if (!css.includes(h)) fail(`components/charts/series.css does not hold the ${mode} quiet color ${h}: run npm run build`);
}
/* 3. known-bad: a naive wheel from the seed fails "apart" for most seeds; the fixed category colors fail 3:1 on white */
let wheelFails = 0, wheels = 0;
for (const [seed] of seeds) {
  const h0 = kit.views ? null : null, s = kit.schemeFor(false, 0, { seed, variant: 'vibrant', variantSet: true, surfaces: 'neutral' });
  const o = M3.hct(s.primary), pal = [];
  for (let i = 0; i < 6; i++) { const t = M3.palettes(hue(((o.hue + i * 60) % 360)), 'tonal').rows.Primary; pal.push(t[M3.palettes(seed, 'tonal').tones.indexOf(40)]); }
  wheels++; const a = apartOf(pal); if (a.all[0] < FLOOR.all || a.adj[0] < FLOOR.adj) wheelFails++;
}
if (wheelFails < wheels / 2) fail(`the known-bad naive hue wheel passes "apart" for ${wheels - wheelFails} of ${wheels} seeds: the floor proves nothing`);
const cat = [1, 2, 3, 4, 5, 6].map((i) => T['--s4-chart-' + i].value), catWorst = Math.min(...cat.map((h) => ratio(h, '#ffffff')));
if (catWorst >= 3) fail(`the known-bad fixed category colors reach ${catWorst.toFixed(2)}:1 on white: the contrast check proves nothing`);
if (dials.length !== 2) fail(`components/base/gray.css: found ${dials.length} gray dials (warm and cool expected)`);

const f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2);
if (failures) { console.error(`${failures} chart series problem(s) (decision 0118).`); process.exit(1); }
console.log(`Chart series (decision 0118): ${schemes} palettes (${seeds.length} seeds x their variants, neutral and tinted, light and dark, standard and high contrast, and the four quiet palettes): every series 3:1 or more on every surface (worst ${f2(worst.contrast[0])}:1, series ${worst.contrast[2]} of ${worst.contrast[1]} on ${worst.contrast[3]}); every two series apart under normal, protan, deutan and tritan vision by ${FLOOR.all} or more (worst ${f1(worst.all[0])}, ${worst.all[2]} ${worst.all[3]} vs ${worst.all[4]} in ${worst.all[1]}), neighbours by ${FLOOR.adj} or more (worst ${f1(worst.adj[0])}, ${worst.adj[2]} in ${worst.adj[1]}); quiet palettes light ${quiet.light.slice(1).join(' ')}, dark ${quiet.dark.slice(1).join(' ')}; known-bad: a naive hue wheel fails for ${wheelFails} of ${wheels} seeds, the fixed category colors are ${f2(catWorst)}:1 on white.`);
