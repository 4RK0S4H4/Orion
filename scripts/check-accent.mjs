#!/usr/bin/env node
/* Prove that Orion works with any accent color (decision 0045): monochrome is one choice among many, so every accent
   has to keep contrast on the neutral base. For 24 hues x 4 variants plus the named accents, in light and dark, this
   builds the accent roles exactly as S4.theme does (components/core/core.js: primary roles from the seed, selection
   from the primary palette) and checks them against the neutral surfaces in tokens/tokens.json:
     on-primary on primary, on-primary-container on primary-container, selection text on selection   4.5:1
     primary (buttons, switches, focus ring, links) on every neutral surface                          3:1
   Usage: node scripts/check-accent.mjs */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { memoColor } from './color-memo.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const T = JSON.parse(readFileSync(join(root, 'tokens/tokens.json'), 'utf8')).tokens;
const sandbox = { window: {} };
/* the engine's quantizer (seedsFromPixels, behind the picture suggestions at the end) starts its clusters from Math.random;
   here that is a fixed sequence, so this check gives the same answer on every run (round 126: before, the worst accent on a
   neutral surface moved between 4.27 and 4.30 from run to run with the night picture's suggestions) */
const SEEDED = 'Math.random = ((a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(126);\n';
const ENGINE = SEEDED + readFileSync(join(root, 'components/assets/m3color.js'), 'utf8');
vm.runInNewContext(ENGINE, sandbox);
const M3 = memoColor(sandbox.window.M3Color);   /* the same answers, each scheme worked out once (round 126) */
const core = readFileSync(join(root, 'components/core/core.js'), 'utf8');
const ACCENTS = JSON.parse((core.match(/S4\.theme\.accents = (\{[^}]+\})/) || [, '{}'])[1].replace(/'/g, '"').replace(/(\w+):/g, '"$1":'));

const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const hue = (h) => { const s = 0.7, l = 0.45, k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return '#' + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); };
/* decision 0060: a seed with no variant gets 'fidelity' when muted or deep, else 'vibrant' (core.js AUTO_VARIANT); the named
   accents are proven in vibrant and in the variant they get by default */
const AUTO = JSON.parse((readFileSync(join(root, 'components/core/color-kit.js'), 'utf8').match(/AUTO_VARIANT = (\{[^}]+\})/) || [, '{"chroma":60,"tone":35}'])[1].replace(/(\w+):/g, '"$1":'));
const auto = (seed) => { const h = M3.hct(seed); return h.chroma < AUTO.chroma || h.tone < AUTO.tone ? 'fidelity' : 'vibrant'; };
const seeds = [...Array.from({ length: 24 }, (_, i) => [hue(i * 15), ['vibrant', 'tonal', 'fidelity', 'expressive']]),
  ...Object.entries(ACCENTS).filter(([, v]) => v && v !== '#000000').map(([, v]) => [v, [...new Set(['vibrant', auto(v)])]])];
const SURFACES = ['surface', 'surface-container-lowest', 'surface-container-low', 'surface-container', 'surface-container-high', 'surface-container-highest', 'surface-dim', 'surface-bright'];
const neutral = (role, dark) => { const t = T['--md-sys-color-' + role]; return dark ? (t.modes?.dark ?? t.value) : t.value; };

/* the soft page (decision 0143, components/base/brand.css): the roles an app's surfaces take, worked out from the scheme's own
   (get(role) gives one). The two shares are read from the stylesheet, so this proves what ships */
const BRAND = readFileSync(join(root, 'components/base/brand.css'), 'utf8'), ON = String.raw`var\(--md-sys-color-on-surface\)`;
const lift = (BRAND.match(new RegExp(`--_s4-lift: color-mix\\(in srgb, ${ON} calc\\(([\\d.]+)% - var\\(--_s4-firm, ([\\d.]+)%\\) / ([\\d.]+)\\), var\\(--md-sys-color-surface-dim\\)`)) || []).slice(1).map(Number), LIFT = (lift[0] - lift[1] / lift[2]) / 100, LIFT_HC = (lift[0] - 62 / lift[2]) / 100;   /* the card in the dark, and with high contrast (--_s4-firm: 62%, base.css) */
const HIGH = +(BRAND.match(new RegExp(`surface-container-high: color-mix\\(in srgb, ${ON} ([\\d.]+)%, var\\(--_up\\)`)) || [])[1] / 100;
const TOP = (BRAND.match(new RegExp(`surface-container-highest: light-dark\\(color-mix\\(in srgb, ${ON} calc\\(var\\(--_s4-top, ([\\d.]+)\\) \\* 100%\\), var\\(--_up\\)\\), color-mix\\(in srgb, ${ON} ([\\d.]+)%, var\\(--_up\\)`)) || []).slice(1).map((v, i) => i ? v / 100 : +v);
const TOP_TINT = +(readFileSync(join(root, 'components/core/color-kit.js'), 'utf8').match(/'--_s4-top'\] = ([\d.]+)/) || [])[1];   /* on tinted surfaces, in light */
const UP = /--_up: light-dark\(var\(--md-sys-color-surface-container\), var\(--md-sys-color-surface-container-low\)\)/.test(BRAND);   /* the grays step up from the page's gray in light, from the card in the dark */
const blend = (fg, bg, a) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(fg.slice(i, i + 2), 16) * a + parseInt(bg.slice(i, i + 2), 16) * (1 - a)).toString(16).padStart(2, '0')).join('');
const soft = (get, dark, hc, tint) => { const low = dark ? blend(get('on-surface'), get('surface-dim'), hc ? LIFT_HC : LIFT) : get('surface-container-lowest'), up = dark ? low : get('surface-container');
  return (role) => role === 'surface' ? get(dark ? 'surface-dim' : 'surface-container') : role === 'surface-container-low' ? low : role === 'surface-container-high' ? blend(get('on-surface'), up, HIGH) : role === 'surface-container-highest' ? blend(get('on-surface'), up, tint && !dark ? TOP_TINT : TOP[+dark]) : get(role); };
if (!(LIFT > 0 && HIGH > 0 && TOP.length === 2 && TOP_TINT > 0 && UP)) { console.error('  x brand.css no longer writes the soft page\'s grays the way this check reads them'); process.exit(1); }

/* every scheme the sweeps below ask for (each seed in its variants and tonal, light and dark), worked out on worker threads
   first with the same engine; the sweeps then read them from memory, in their own order */
await M3.prefill(ENGINE, [false, true].flatMap((dark) => seeds.flatMap(([seed, variants]) => [...new Set(['tonal', ...variants])].map((v) => [seed, v, dark, 0]))));

let failures = 0, n = 0; const worst = { text: Infinity, shape: Infinity };
/* decision 0134 (the owner's lab answer, GitHub #36): selected text (::selection, and ::target-text) wears the accent's
   selection tone, secondary-container with its own words (decision 0063's pair): the words 4.5:1 on it (the selection text
   row above), and the fill stands off the page and a pane by SEL_FLOOR, so a selection is seen; in every seed and variant,
   tinted, and Mono in the four modes (below). The known-bad: a container tone as the fill (surface-container-high, a card's): it must fall under the floor somewhere. */
const SEL_GROUNDS = ['surface', 'surface-container-low'], SEL_FLOOR = 1.15;
/* the fill is the selection tone 12% toward its own words (--_s4-sel, base.css), and the words on it the text's color (--_s4-sel-on), since 0143's soft page sits close to the tone itself */
const selSoft = (fill, words) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(fill.slice(i, i + 2), 16) * 0.88 + parseInt(words.slice(i, i + 2), 16) * 0.12).toString(16).padStart(2, '0')).join('');
worst.sel = Infinity; worst.selText = Infinity; let selBad = Infinity;
const selOld = (bad, grounds) => { for (const g of grounds) selBad = Math.min(selBad, ratio(bad, g)); };
const selCheck = (label, fill, words, grounds) => {
  for (const g of grounds) { const r = ratio(fill, g); worst.sel = Math.min(worst.sel, r); if (r < SEL_FLOOR) { failures++; console.error(`  x ${label}: selected text's fill (secondary-container) is ${r.toFixed(2)}:1 from its ground, needs ${SEL_FLOOR}:1 (decision 0134)`); } }
  const t = ratio(words, fill); worst.selText = Math.min(worst.selText, t); if (t < 4.5) { failures++; console.error(`  x ${label}: selected words are ${t.toFixed(2)}:1 on their fill, need 4.5:1 (decision 0134)`); }
};
for (const dark of [false, true]) for (const [seed, variants] of seeds) for (const v of variants) {
  n++;
  const s = M3.scheme(seed, v, dark, 0), pal = M3.palettes(seed, v), tone = (t) => pal.rows.Primary[pal.tones.indexOf(t)];
  /* the selection, as core.js writes it (decision 0063): never more colorful than the tonal palette's primary at that tone */
  const calm = M3.palettes(seed, 'tonal'), sel = (t, row) => { const a = tone(t), b = calm.rows[row || 'Primary'][calm.tones.indexOf(t)]; return M3.hct(b).chroma < M3.hct(a).chroma ? b : a; };
  const text = [['on-primary', s['on-primary'], s.primary], ['on-primary-container', s['on-primary-container'], s['primary-container']], ['selection text', sel(dark ? 90 : 10), dark ? sel(25, 'Secondary') : sel(90)]];
  for (const [name, fg, bg] of text) { const r = ratio(fg, bg); worst.text = Math.min(worst.text, r); if (r < 4.5) { failures++; console.error(`  x ${dark ? 'dark' : 'light'} ${seed} ${v}: ${name} is ${r.toFixed(2)}:1, needs 4.5:1`); } }
  selCheck(`${dark ? 'dark' : 'light'} ${seed} ${v}`, selSoft(text[2][2], text[2][1]), neutral('on-surface', dark), SEL_GROUNDS.map((g) => neutral(g, dark)));
  const app = soft((r) => neutral(r, dark), dark);
  selCheck(`${dark ? 'dark' : 'light'} ${seed} ${v} soft page`, selSoft(text[2][2], text[2][1]), app('on-surface'), SEL_GROUNDS.map(app));
  for (const surf of [...SURFACES, 'soft high', 'soft highest']) { const r = ratio(s.primary, surf.startsWith('soft ') ? app('surface-container-' + surf.slice(5)) : neutral(surf, dark)); worst.shape = Math.min(worst.shape, r); if (r < 3) { failures++; console.error(`  x ${dark ? 'dark' : 'light'} ${seed} ${v}: primary on ${surf} is ${r.toFixed(2)}:1, needs 3:1`); } }
}
/* syntax colors (code blocks) keep 4.5:1 on the tinted surfaces of every accent (S4.theme({ surfaces: 'tinted' }) uses
   M3's tonal scheme unless a variant is named), so a code block reads the same in both color modes */
const SYNTAX = ['keyword', 'string', 'number', 'comment', 'function', 'type', 'property'];
const syntax = (r, dark) => { const t = T['--s4-syntax-' + r]; return dark ? t.modes.dark : t.value; };
let tinted = 0; worst.syntax = Infinity;
for (const dark of [false, true]) for (const [seed, variants] of seeds) for (const v of ['tonal', ...variants]) {
  tinted++;
  const s = M3.scheme(seed, v, dark, 0);
  const app = soft((r) => s[r], dark, 0, true);
  /* a resting chip's words (on-surface-variant) on the firmest gray of a tinted soft page: 4.5:1 (round 153) */
  { const x = ratio(s['on-surface-variant'], app('surface-container-highest')); worst.quiet = Math.min(worst.quiet ?? Infinity, x); if (x < 4.5) { failures++; console.error(`  x ${dark ? 'dark' : 'light'} ${seed} ${v}: a chip's words are ${x.toFixed(2)}:1 on a tinted soft page's firmest gray, need 4.5:1`); } }
  for (const surf of [...SURFACES, 'soft high', 'soft highest']) for (const r of SYNTAX) { const x = ratio(syntax(r, dark), surf.startsWith('soft ') ? app('surface-container-' + surf.slice(5)) : s[surf]); worst.syntax = Math.min(worst.syntax, x); if (x < 4.5) { failures++; console.error(`  x ${dark ? 'dark' : 'light'} ${seed} ${v} tinted: syntax ${r} on ${surf} is ${x.toFixed(2)}:1, needs 4.5:1`); } }
}
/* decision 0111 (amending 0082): the Ink Track's selected option is the inverted neutral pill, inverse-surface with an
   inverse-on-surface label, on the track (surface-container-highest); on the neutral base and on every tinted scheme the
   label keeps 4.5:1 on the pill and the pill 3:1 from the track, so what is selected reads at a glance */
worst.neutral = Infinity; worst.pill = Infinity;
for (const dark of [false, true]) {
  const roles = ['inverse-surface', 'inverse-on-surface', 'surface-container-highest'];
  const schemes = [Object.fromEntries(roles.map((r) => [r, neutral(r, dark)]))];
  for (const [seed, variants] of seeds) for (const v of ['tonal', ...variants]) schemes.push(M3.scheme(seed, v, dark, 0));
  for (const s of schemes) {
    const r = ratio(s['inverse-on-surface'], s['inverse-surface']), p = ratio(s['inverse-surface'], s['surface-container-highest']);
    worst.neutral = Math.min(worst.neutral, r); worst.pill = Math.min(worst.pill, p);
    if (r < 4.5) { failures++; console.error(`  x ${dark ? 'dark' : 'light'}: the Ink Track's selected label is ${r.toFixed(2)}:1 on its pill, needs 4.5:1`); }
    if (p < 3) { failures++; console.error(`  x ${dark ? 'dark' : 'light'}: the Ink Track's selected pill is ${p.toFixed(2)}:1 from the track, needs 3:1`); }
  }
}
/* decision 0113 (navigation you can see): the nav bar's and rail's selected destination stands 3:1 from its bar
   (surface-container, the rail's surface-container-low; a tinted scheme's own) and its label and icon 7:1 on it, in
   monochrome (primary-container and its text, the fallback nav-bar.css uses) and every accent and tinted scheme as color-kit
   writes it; the tab indicator (on-surface at 34% light, 25% dark, over the page or a pane) stands 2:1 from what it sits on
   and the on-surface label 7:1 on it. The old pairs (secondary-container on the bar) are the known-bad: they must fail.
   Decision 0143: with a seed the highlight is the accent at full strength (primary), and for this one place the label's rule is the
   one for text, 4.5:1; one step nearer the highlight in its own palette (tone 80 in light, 40 in dark) is the known-bad. In Mono 7:1 stays.
   Decision 0114: with a seed the label and icon carry the accent's hue (HCT chroma at least 10 in light, 20 in dark, where
   white has none and tone 10 reads black); 0113's white and tone-10 labels are the known-bad: the same floor must fail them. */
const kit = sandbox.window.S4ColorKit && sandbox.window.S4ColorKit(M3, { fab: 0.75, color: 0.9, lo: [0, 0, 0], hi: [255, 255, 255] });   /* the glass floors only steer the FAB tints, not checked here */
const mix = (fg, bg, a) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(fg.slice(i, i + 2), 16) * a + parseInt(bg.slice(i, i + 2), 16) * (1 - a)).toString(16).padStart(2, '0')).join('');
worst.navBar = Infinity; worst.navLabel = Infinity; worst.navSeed = Infinity; let navSeedBad = Infinity; let navBad = Infinity, navN = 0;
const HUE_FLOOR = { light: 10, dark: 20 }; worst.navHue = { light: Infinity, dark: Infinity }; const navHueBad = { light: Infinity, dark: Infinity };
/* GitHub #33: the current destination's keyboard focus ring is drawn on its highlight, in the highlight's own label color
   (3:1 needed, WCAG 1.4.11); the accent ring it replaced (secondary in monochrome, primary with a seed) is the known-bad */
worst.navRing = Infinity; let ringOld = Infinity, ringOldWeak = 0;
const ringCheck = (label, hl, ring, oldRing) => {
  const r = ratio(ring, hl); worst.navRing = Math.min(worst.navRing, r); if (r < 3) { failures++; console.error(`  x ${label}: the current destination's focus ring is ${r.toFixed(2)}:1 on its highlight, needs 3:1`); }
  const o = ratio(oldRing, hl); ringOld = Math.min(ringOld, o); if (o < 3) ringOldWeak++;
};
/* round 127: the destination's icon on the highlight is the label's color in both of its tones; its quiet duotone part (the
   opacity nav-bar.css sets on the highlight, read from it) stands 3:1 from the highlight (WCAG 1.4.11) and 1.5:1 from its strong
   part, so the drawing keeps its detail. The page's own duotone opacity (0.42 light, 0.38 dark), a gray icon on the highlight,
   is the known-bad: it must fall under 3:1 somewhere. */
const NAV_DUO = parseFloat((readFileSync(join(root, 'components/nav-bar/nav-bar.css'), 'utf8').match(/--s4-icon-duo-opacity:\s*([\d.]+)/) || [])[1]);
const PAGE_DUO = (dark) => +(dark ? T['--s4-icon-duo-opacity'].modes.dark : T['--s4-icon-duo-opacity'].value);
worst.navDuo = Infinity; worst.navDuoDetail = Infinity; let navDuoBad = Infinity;
const navCheck = (label, hl, on, bars, oldHl, dark, floor = 7) => {
  navN++;
  { const back = mix(on, hl, NAV_DUO), b = ratio(back, hl), d = ratio(on, back); worst.navDuo = Math.min(worst.navDuo, b); worst.navDuoDetail = Math.min(worst.navDuoDetail, d);
    if (!(b >= 3)) { failures++; console.error(`  x ${label}: the destination icon's quiet part is ${b.toFixed(2)}:1 on the highlight, needs 3:1`); }
    if (!(d >= 1.5)) { failures++; console.error(`  x ${label}: the destination icon's two parts are ${d.toFixed(2)}:1 apart on the highlight, needs 1.5:1 (its detail would vanish)`); }
    navDuoBad = Math.min(navDuoBad, ratio(mix(on, hl, PAGE_DUO(dark)), hl)); }
  for (const b of bars) { const r = ratio(hl, b); worst.navBar = Math.min(worst.navBar, r); if (r < 3) { failures++; console.error(`  x ${label}: the selected destination is ${r.toFixed(2)}:1 from its bar, needs 3:1`); } if (oldHl) navBad = Math.min(navBad, ratio(oldHl, b)); }
  const l = ratio(on, hl), k = floor === 7 ? 'navLabel' : 'navSeed'; worst[k] = Math.min(worst[k], l); if (l < floor) { failures++; console.error(`  x ${label}: the selected label and icon are ${l.toFixed(2)}:1 on the highlight, needs ${floor}:1`); }
};
/* tinted surfaces carry a chromatic, lighter text tone: one share cannot reach both 2:1 and 7:1 there, so tinted tabs are held
   to the readable floors (1.8:1 and 4.5:1) and their worst is reported */
/* the pick's two shares and its words in the dark are read from base.css, and every place that writes the pick out again must agree */
const PICK_RE = /light-dark\(color-mix\(in srgb, var\(--md-sys-color-on-surface\) ([\d.]+)%, .{0,140}?color-mix\(in srgb, var\(--md-sys-color-on-surface\) ([\d.]+)%/g, pickIn = (f) => [...readFileSync(join(root, 'components', f), 'utf8').matchAll(PICK_RE)].map((m) => m[1] + '/' + m[2]);
const PICK = (pickIn('base/base.css')[0] || '').split('/').map((v) => v / 100), WHITE = T['--s4-color-on-pick'].value;
for (const f of ['tabs/tabs.css', 'table/table.css', 'direct/direct.css']) { const all = pickIn(f); if (PICK.length !== 2 || !all.length || all.some((v) => v !== pickIn('base/base.css')[0])) { failures++; console.error(`  x ${f} writes the pick as ${all}, base.css as ${PICK}`); } }
const tabCheck = (label, onSurf, grounds, dark, tinted, kind = 'tab') => { const fb = tinted ? 1.8 : 2, fl = tinted ? 4.5 : 7, what = kind === 'tab' ? ['tab indicator', 'selected tab label'] : ['selected row', 'selected row\'s words'];
  for (const g of grounds) { const pill = mix(onSurf, g, PICK[+dark]), b = ratio(pill, g), l = ratio(dark ? WHITE : onSurf, pill);
    const k = kind + (tinted ? 'Tinted' : ''); worst[k + 'Bar'] = Math.min(worst[k + 'Bar'] ?? Infinity, b); worst[k + 'Label'] = Math.min(worst[k + 'Label'] ?? Infinity, l);
    if (b < fb) { failures++; console.error(`  x ${label}: the ${what[0]} is ${b.toFixed(2)}:1 from ${g}, needs ${fb}:1`); }
    if (l < fl) { failures++; console.error(`  x ${label}: the ${what[1]} is ${l.toFixed(2)}:1 on its fill, needs ${fl}:1`); } }
};
/* decision 0124 (one selection language, rows A): a selected list, tree, menu or combobox row and a checked or picked table row
   wear the tab's strong neutral (on-surface at 34% light, 24.5% dark, there with white words, 0143) on what they sit on (the page, a pane or a table wrap, a
   menu's surface), words in on-surface: 2:1 from the page or a pane and 7:1 on it, as the tab (tinted 1.8 and 4.5); on the
   higher containers (a card, a menu's surface, a rail) 1.8 and 4.5, the readable floors (rowUp). The soft accent tint it
   replaced (secondary-container, as color-kit writes it for each seed) is the known-bad: it must miss the 2:1 floor. */
let rowBad = Infinity;
const rowOld = (oldSel, grounds) => { for (const g of grounds) rowBad = Math.min(rowBad, ratio(oldSel, g)); };
/* decision 0130 (Selection in Mono, the owner's A): in Mono where you are (the navigation's highlight, the current step, the
   current page: --s4-color-current) is a mid gray that stands 1.5:1 or more from what you pick (the inverted pill,
   inverse-surface) and from the filled main button (primary), and 3:1 from the pane under a stepper or pager; an accent's
   hue does that with a seed. Today's dark pill (primary-container, 1.21:1 from a pick in light) is the known-bad: it must fall
   under. Held too (the owner, 2026-12-23, decision 0136): 3:1 or more from the nav bar's glass (75% surface-container) over a
   pure white and a pure black backdrop, the two ends every backdrop lies between, in light and dark (high contrast's glass is
   solid, the bar above). Round 137's dark gray, #a1a1a1, is the known-bad: 2.84:1 over white, it must fail. */
worst.place = Infinity; worst.placePane = Infinity; worst.placeGlass = Infinity; let placeBad = Infinity, placeGlassBad = Infinity; const placeGlass = {};
const placeCheck = (mode, nv, dark) => {
  const cur = nv('--s4-color-current'), refs = [['a pick (inverse-surface)', nv('inverse-surface')], ['the filled button (primary)', nv('primary')]];
  for (const [what, c] of refs) { const r = ratio(cur, c); worst.place = Math.min(worst.place, r); if (r < 1.5) { failures++; console.error(`  x ${mode} monochrome: where you are (--s4-color-current) is ${r.toFixed(2)}:1 from ${what}, needs 1.5:1 (decision 0130)`); } }
  for (const g of ['surface', 'surface-container-low', 'surface-container']) { const r = ratio(cur, nv(g)); worst.placePane = Math.min(worst.placePane, r); if (r < 3) { failures++; console.error(`  x ${mode} monochrome: where you are is ${r.toFixed(2)}:1 from ${g}, needs 3:1`); } }
  placeBad = Math.min(placeBad, ...refs.map(([, c]) => ratio(nv('primary-container'), c)));
  const tint = nv('surface-container'), a = T['--s4-glass-tint-opacity-float'] ? +T['--s4-glass-tint-opacity-float'].value : 0.75;
  const glass = [mix(tint, '#ffffff', a), mix(tint, '#000000', a)];
  placeGlass[mode] = glass.map((g) => ratio(cur, g).toFixed(2)).join(' over white, ') + ' over black';
  if (mode.includes('high-contrast')) return;
  for (const [g, over] of glass.map((g, i) => [g, i ? 'black' : 'white'])) { const r = ratio(cur, g); worst.placeGlass = Math.min(worst.placeGlass, r); if (r < 3) { failures++; console.error(`  x ${mode} monochrome: where you are is ${r.toFixed(2)}:1 from the nav bar's glass over ${over}, needs 3:1 (decision 0136)`); } }
  if (dark) placeGlassBad = Math.min(placeGlassBad, ...glass.map((g) => ratio('#a1a1a1', g)));
};
const NAV_BARS = ['surface-container', 'surface-container-low'], TAB_GROUNDS = ['surface', 'surface-container-low'], ROW_GROUNDS = TAB_GROUNDS, ROW_UP = ['surface-container', 'surface-container-high', 'surface-container-highest'];
for (const [mode, dark, hc] of [['light', false, false], ['dark', true, false], ['high-contrast', false, true], ['dark-high-contrast', true, true]]) {
  const nv = (r) => { const t = T[r.startsWith('--') ? r : '--md-sys-color-' + r]; return mode === 'light' ? t.value : t.modes?.[mode] ?? (mode === 'dark-high-contrast' ? t.modes?.dark : undefined) ?? t.value; };
  navCheck(`${mode} monochrome`, nv('--s4-color-current'), nv('--s4-color-on-current'), NAV_BARS.map(nv), nv('secondary-container'), dark);
  ringCheck(`${mode} monochrome`, nv('--s4-color-current'), nv('--s4-color-on-current'), nv('secondary'));
  placeCheck(mode, nv, dark);
  const app = soft(nv, dark, hc);
  for (const at of [nv, app]) {
    tabCheck(`${mode} monochrome`, nv('on-surface'), TAB_GROUNDS.map(at), dark);
    tabCheck(`${mode} monochrome`, nv('on-surface'), ROW_GROUNDS.map(at), dark, false, 'row');
    tabCheck(`${mode} monochrome`, nv('on-surface'), ROW_UP.map(at), dark, true, 'rowUp');
  }
  if (!hc) rowOld(nv('secondary-container'), [...ROW_GROUNDS, ...ROW_UP].map(nv));
  selCheck(`${mode} monochrome`, selSoft(nv('secondary-container'), nv('on-secondary-container')), hc ? nv('on-secondary-container') : nv('on-surface'), SEL_GROUNDS.map(nv));
  selCheck(`${mode} monochrome soft page`, selSoft(nv('secondary-container'), nv('on-secondary-container')), hc ? nv('on-secondary-container') : app('on-surface'), SEL_GROUNDS.map(app));
  selOld(nv('surface-container-high'), SEL_GROUNDS.map(nv));
  if (!kit || hc) continue;   /* the nav tones do not depend on the contrast level; high contrast is proven above in monochrome */
  for (const [seed, variants] of seeds) for (const tinted of [false, true]) for (const v of tinted ? ['tonal'] : variants) {
    const cfg = { seed, variant: v, variantSet: true, surfaces: tinted ? 'tinted' : 'neutral' }, s = kit.schemeFor(dark, hc ? 1 : 0, cfg);
    const bars = tinted ? NAV_BARS.map((r) => s[r]) : NAV_BARS.map(nv), name = `${mode} ${seed} ${v}${tinted ? ' tinted' : ''}`;
    if (!s['--s4-color-nav-selected']) { failures++; console.error(`  x ${name}: color-kit writes no --s4-color-nav-selected`); continue; }
    navCheck(name, s['--s4-color-nav-selected'], s['--s4-color-on-nav-selected'], bars, tinted ? s['secondary-container'] : null, dark, 4.5);
    ringCheck(name, s['--s4-color-nav-selected'], s['--s4-color-on-nav-selected'], s['--s4-focus-ring-color'] || s.primary);
    const ch = M3.hct(s['--s4-color-on-nav-selected']).chroma, calm = M3.palettes(seed, 'tonal'), old = calm.rows.Primary[calm.tones.indexOf(dark ? 10 : 100)];
    { const own = M3.palettes(seed, v); navSeedBad = Math.min(navSeedBad, ratio(own.rows.Primary[own.tones.indexOf(dark ? 40 : 80)], s['--s4-color-nav-selected'])); }
    worst.navHue[mode] = Math.min(worst.navHue[mode], ch); navHueBad[mode] = Math.min(navHueBad[mode], M3.hct(old).chroma);
    if (ch < HUE_FLOOR[mode]) { failures++; console.error(`  x ${name}: the selected label and icon carry chroma ${ch.toFixed(1)}, under ${HUE_FLOOR[mode]}: white, black or gray, not the accent (decision 0114)`); }
    if (tinted) { selCheck(name, selSoft(s['secondary-container'], s['on-secondary-container']), s['on-surface'], SEL_GROUNDS.map((r) => s[r])); selCheck(name + ' soft page', selSoft(s['secondary-container'], s['on-secondary-container']), s['on-surface'], SEL_GROUNDS.map(soft((r) => s[r], dark, 0, true))); }
    if (tinted) for (const at of [(r) => s[r], soft((r) => s[r], dark, 0, true)]) { tabCheck(name, s['on-surface'], TAB_GROUNDS.map(at), dark, true); tabCheck(name, s['on-surface'], [...ROW_GROUNDS, ...ROW_UP].map(at), dark, true, 'row'); }
    else rowOld(kit.schemeFor(dark, 0, { seed, variant: v, variantSet: true, surfaces: 'neutral' })['secondary-container'] || s['secondary-container'], [...ROW_GROUNDS, ...ROW_UP].map(nv));
  }
}
if (!kit) { failures++; console.error('  x components/assets/m3color.js no longer carries the color kit (window.S4ColorKit)'); }
for (const m of ['light', 'dark']) if (navHueBad[m] >= HUE_FLOOR[m]) { failures++; console.error(`  x the known-bad ${m} nav label (0113's tone ${m === 'dark' ? 10 : 100}) reaches chroma ${navHueBad[m].toFixed(1)}: the hue floor no longer proves anything`); }
if (ringOld >= 3) { failures++; console.error(`  x the known-bad focus ring (the accent on the highlight) reaches ${ringOld.toFixed(2)}:1: the ring check no longer proves anything`); }
if (navDuoBad >= 3) { failures++; console.error(`  x the known-bad destination icon (the page's duotone opacity on the highlight) reaches ${navDuoBad.toFixed(2)}:1: the icon check no longer proves anything`); }
if (selBad >= SEL_FLOOR) { failures++; console.error(`  x the known-bad selection fill (surface-container-high) reaches ${selBad.toFixed(2)}:1 from the page and panes: the selection check no longer proves anything`); }
if (rowBad >= 2) { failures++; console.error(`  x the known-bad row selection (the soft accent tint, secondary-container) reaches ${rowBad.toFixed(2)}:1 from its ground: the row check no longer proves anything`); }
if (placeBad >= 1.5) { failures++; console.error(`  x the known-bad Mono highlight (primary-container) reaches ${placeBad.toFixed(2)}:1 from a pick and the filled button: the where-you-are check no longer proves anything`); }
if (placeGlassBad >= 3) { failures++; console.error(`  x the known-bad dark gray (#a1a1a1) reaches ${placeGlassBad.toFixed(2)}:1 from the nav bar's glass: the glass check no longer proves anything`); }
if (navSeedBad >= 4.5) { failures++; console.error(`  x the known-bad destination label (the accent's tone 80 in light, 40 in dark) reaches ${navSeedBad.toFixed(2)}:1: the label check no longer proves anything`); }
if (navBad >= 3) { failures++; console.error(`  x the known-bad nav highlight (secondary-container) reaches ${navBad.toFixed(2)}:1 from the bar: the nav check no longer proves anything`); }
/* decision 0100 (the accent knob): an off switch that is hovered, pressed or travelling shows its knob in primary on the off track
   (surface-container-highest); that has to read as a shape, 3:1, in monochrome and every accent scheme. on-primary there (the
   first design) is the known-bad: the same sweep must fail it, or the check proves nothing. */
const knobWorst = (role) => { let w = Infinity, at = ''; for (const dark of [false, true]) { const track = neutral('surface-container-highest', dark);
  const all = [[neutral(role, dark), 'monochrome']]; for (const [seed, variants] of seeds) for (const v of variants) all.push([M3.scheme(seed, v, dark, 0)[role], `${seed} ${v}`]);
  for (const [c, name] of all) { const r = ratio(c, track); if (r < w) { w = r; at = `${dark ? 'dark' : 'light'} ${name}`; } } } return [w, at]; };
const [knobAccent, knobAt] = knobWorst('primary'), [knobBad] = knobWorst('on-primary');
if (knobAccent < 3) { failures++; console.error(`  x the switch knob (primary) on the off track is ${knobAccent.toFixed(2)}:1 (${knobAt}), needs 3:1`); }
if (knobBad >= 3) { failures++; console.error(`  x the known-bad knob (on-primary on the off track) reaches ${knobBad.toFixed(2)}:1: the knob check no longer proves anything`); }
worst.knob = knobAccent;
/* decision 0108: color from a picture. The suggestions S4.theme.fromImage makes (components/image-color/image-color.js, run
   here as written) for a set of test pictures go through the same checks as every accent, in the variant auto gives each
   and in vibrant; a picture with no color suggests Mono; every suggestion is #rrggbb with a name in words, and at most three */
const pack = { S4: { theme: {}, register() {}, util: {} }, window: {}, document: {} };
pack.window.S4 = pack.S4;
vm.runInNewContext(readFileSync(join(root, 'components/image-color/image-color.js'), 'utf8'), pack);
const pick = pack.S4.theme.fromImage && pack.S4.theme.fromImage.seeds;
if (!pick) { failures++; console.error('  x components/image-color/image-color.js no longer defines S4.theme.fromImage.seeds'); }
const rnd = ((x) => () => (x = (x * 16807) % 2147483647) / 2147483647)(11);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/* a picture: bands of colors in the given shares, with a little noise like a photo's pixels */
const picture = (parts) => { const px = []; for (const [hexc, share] of parts) for (let i = 0; i < Math.round(share * 4096); i++) { const c = rgb(hexc).map((v) => Math.max(0, Math.min(255, v + Math.round((rnd() - 0.5) * 18)))); px.push(c[0], c[1], c[2], 255); } return px; };
const PICTURES = {
  sunset: [['#2b3a6b', .4], ['#5b4a8f', .15], ['#c4607a', .15], ['#ee8a4e', .15], ['#f7b955', .1], ['#1d1b2c', .05]],
  forest: [['#d4ebe2', .3], ['#7fae8e', .2], ['#3f6b3a', .3], ['#24452b', .1], ['#b5462e', .07], ['#f6d27a', .03]],
  reef: [['#0c4f8c', .3], ['#1688b6', .25], ['#e8d6a0', .2], ['#ff5c8a', .08], ['#ff8a3d', .05], ['#9b5de5', .05], ['#ffd23f', .07]],
  neon: [['#00ff66', .3], ['#ff00cc', .3], ['#00e5ff', .2], ['#ffff00', .2]],
  pastel: [['#fde2e4', .3], ['#e2ece9', .3], ['#cddafd', .2], ['#fff1e6', .2]],
  night: [['#05060a', .6], ['#101522', .25], ['#3b2f5c', .1], ['#c9a227', .05]],
  desert: [['#e3b17a', .4], ['#c2703d', .3], ['#8a4b2a', .2], ['#87ceeb', .1]],
  gray: [['#111111', .3], ['#777777', .4], ['#eeeeee', .3]],
  one: [['#0b57d0', 1]],
};
let pics = 0, picSchemes = 0;
if (pick) for (const [name, parts] of Object.entries(PICTURES)) {
  pics++;
  const list = pick(M3, picture(parts), 3, auto);
  if (!list.length || list.length > 3) { failures++; console.error(`  x picture ${name}: ${list.length} suggestions (1 to 3)`); }
  if (name === 'gray' && !(list.length === 1 && list[0].seed === '#000000')) { failures++; console.error(`  x picture gray: suggests ${list.map((o) => o.seed).join(', ')}, not Mono`); }
  for (const o of list) {
    if (!/^#[0-9a-f]{6}$/.test(o.seed) || !/^[A-Z][a-z]+( [A-Z][a-z]+)*( \d)?$/.test(o.name)) { failures++; console.error(`  x picture ${name}: suggestion ${JSON.stringify(o)} is not #rrggbb with a name in words`); }
    if (o.seed === '#000000') continue;
    for (const dark of [false, true]) for (const v of [...new Set([o.variant, 'vibrant'])]) {
      picSchemes++;
      const s = M3.scheme(o.seed, v, dark, 0);
      const r1 = ratio(s['on-primary'], s.primary), r2 = ratio(s['on-primary-container'], s['primary-container']);
      worst.text = Math.min(worst.text, r1, r2);
      if (r1 < 4.5 || r2 < 4.5) { failures++; console.error(`  x picture ${name} ${o.seed} ${v} ${dark ? 'dark' : 'light'}: text on accent fills ${Math.min(r1, r2).toFixed(2)}:1, needs 4.5:1`); }
      for (const surf of SURFACES) { const r = ratio(s.primary, neutral(surf, dark)); worst.shape = Math.min(worst.shape, r); if (r < 3) { failures++; console.error(`  x picture ${name} ${o.seed} ${v} ${dark ? 'dark' : 'light'}: primary on ${surf} is ${r.toFixed(2)}:1, needs 3:1`); } }
    }
  }
}
if (failures) { console.error(`${failures} accent pair(s) below the bar.`); process.exit(1); }
console.log(`Accents: ${n} accent schemes (24 hues x 4 variants + the named accents in vibrant and their default variant, light and dark) on the neutral base: text on accent fills worst ${worst.text.toFixed(2)}:1 (4.5 needed), accent on neutral surfaces worst ${worst.shape.toFixed(2)}:1 (3 needed); syntax colors on ${tinted} tinted schemes worst ${worst.syntax.toFixed(2)}:1 (4.5 needed); a chip's words on a tinted soft page worst ${worst.quiet.toFixed(2)}:1 (4.5 needed); the Ink Track's selected label worst ${worst.neutral.toFixed(2)}:1 on its pill (4.5 needed) and the pill worst ${worst.pill.toFixed(2)}:1 from the track (3 needed, decision 0111); the accent switch knob on the off track worst ${worst.knob.toFixed(2)}:1 at ${knobAt} (3 needed; the on-primary knob it replaced, ${knobBad.toFixed(2)}:1, fails, decision 0100); the selected destination (nav bar, rail) worst ${worst.navBar.toFixed(2)}:1 from its bar (3 needed) with its label and icon worst ${worst.navSeed.toFixed(2)}:1 with a seed (4.5 needed; a tone nearer, ${navSeedBad.toFixed(2)}:1, fails, decision 0143) and ${worst.navLabel.toFixed(2)}:1 in Mono (7 needed) in ${navN} schemes, the icon's quiet part worst ${worst.navDuo.toFixed(2)}:1 on it and ${worst.navDuoDetail.toFixed(2)}:1 from its strong part (3 and 1.5 needed; the page's duotone opacity, ${navDuoBad.toFixed(2)}:1, fails), the old secondary-container highlight ${navBad.toFixed(2)}:1 fails; in Mono where you are (--s4-color-current) worst ${worst.place.toFixed(2)}:1 from a pick or the filled button (1.5 needed; the old primary-container pill, ${placeBad.toFixed(2)}:1, fails) and ${worst.placePane.toFixed(2)}:1 from a page or pane (3 needed), against the nav bar's glass light ${placeGlass.light}, dark ${placeGlass.dark}, worst ${worst.placeGlass.toFixed(2)}:1 (3 needed; round 137's dark #a1a1a1, ${placeGlassBad.toFixed(2)}:1, fails; decisions 0130, 0136); the current destination's focus ring worst ${worst.navRing.toFixed(2)}:1 on its highlight (3 needed; the accent ring it replaced, worst ${ringOld.toFixed(2)}:1, was under 3:1 in ${ringOldWeak} of ${navN} schemes, GitHub #33); the seeded label's chroma worst ${worst.navHue.light.toFixed(1)} light and ${worst.navHue.dark.toFixed(1)} dark (${HUE_FLOOR.light} and ${HUE_FLOOR.dark} needed; 0113's white and tone-10 labels, ${navHueBad.light.toFixed(1)} and ${navHueBad.dark.toFixed(1)}, fail, decision 0114); the tab indicator worst ${worst.tabBar.toFixed(2)}:1 from its page or pane (2 needed), its label worst ${worst.tabLabel.toFixed(2)}:1 (7 needed), on tinted surfaces ${worst.tabTintedBar.toFixed(2)}:1 and ${worst.tabTintedLabel.toFixed(2)}:1 (1.8 and 4.5 needed, decision 0113); a selected row (list, tree, menu, table) worst ${worst.rowBar.toFixed(2)}:1 from its ground (2 needed), its words worst ${worst.rowLabel.toFixed(2)}:1 (7 needed), on a card, a menu or a rail ${worst.rowUpTintedBar.toFixed(2)}:1 and ${worst.rowUpTintedLabel.toFixed(2)}:1, on tinted surfaces ${worst.rowTintedBar.toFixed(2)}:1 and ${worst.rowTintedLabel.toFixed(2)}:1 (1.8 and 4.5), the soft accent tint it replaced ${rowBad.toFixed(2)}:1 fails (decision 0124); selected text (::selection, the accent's selection tone) worst ${worst.sel.toFixed(2)}:1 from the page or a pane, a soft page's a step firmer (${SEL_FLOOR} needed) with its words worst ${worst.selText.toFixed(2)}:1 (4.5 needed), a container tone as the fill ${selBad.toFixed(2)}:1 fails (decision 0134); colors from ${pics} test pictures in ${picSchemes} schemes, a gray picture suggests Mono (decision 0108).`);
