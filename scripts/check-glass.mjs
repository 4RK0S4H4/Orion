#!/usr/bin/env node
/* Prove the glass contrast floor: text in on-surface on float glass meets WCAG AA (4.5:1) over ANY backdrop, for every
   seed. Reads the glass values from tokens/tokens.json, generates 97 color schemes (monochrome + 24 hues x 4 variants)
   with Material Color Utilities, and checks the worst case: a pure black and a pure white backdrop, after the glass's
   backdrop filter (contrast, brightness) and tint. Fails (exit 1) if any scheme in light or dark falls below 4.5:1.
   Usage: node scripts/check-glass.mjs */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const T = JSON.parse(readFileSync(join(root, 'tokens/tokens.json'), 'utf8')).tokens;
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(join(root, 'components/assets/m3color.js'), 'utf8'), sandbox);
const M3 = sandbox.window.M3Color;
const ACCENTS = JSON.parse((readFileSync(join(root, 'components/core/core.js'), 'utf8').match(/S4\.theme\.accents = (\{[^}]+\})/) || [, '{}'])[1].replace(/'/g, '"').replace(/(\w+):/g, '"$1":'));

const val = (name, mode) => parseFloat(mode === 'light' ? T[name].value : (T[name].modes?.[mode] ?? T[name].value));
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (c) => { const [r, g, b] = c.map((v) => { v = Math.min(255, Math.max(0, v)) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mix = (a, b, t) => a.map((v, i) => v * t + b[i] * (1 - t));
const hue = (h) => { const s = 0.7, l = 0.45, k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return '#' + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); };
/* the default monochrome scheme is the token values (the base grays are tuned by hand, decision 0045), not the raw generated ones */
const tokenScheme = (mode) => Object.fromEntries(Object.keys(T).filter((n) => n.startsWith('--md-sys-color-')).map((n) => [n.slice(15), mode === 'light' ? T[n].value : (T[n].modes?.[mode] ?? T[n].value)]));
const schemeOf = (seed, v, mode) => (seed === '#000000' ? tokenScheme(mode) : M3.scheme(seed, v, mode === 'dark', 0));
const seeds = [['#000000', ['monochrome']], ...Array.from({ length: 24 }, (_, i) => [hue(i * 15), ['vibrant', 'tonal', 'fidelity', 'expressive']])];

let failures = 0, worstAll = Infinity;
for (const mode of ['light', 'dark']) {
  const t = val('--s4-glass-tint-opacity-float', mode), c = val('--s4-glass-backdrop-contrast-float', mode), b = val('--s4-glass-backdrop-brightness-float', mode);
  const filt = (v) => Math.min(255, Math.max(0, ((v - 127.5) * c + 127.5) * b));   /* CSS contrast() then brightness() on sRGB */
  const lo = filt(0), hi = filt(255);
  let worst = { r: Infinity }, denseWorst = Infinity;
  /* dense glass (GitHub #10): glass an app marks data-glass="dense" (opt-in) takes the dense tint (and a firmer one on a
     phone); the text on it, and on the selected and filled items inside it, is proven at each of them as at the float tint */
  const td = val('--s4-glass-tint-opacity-dense', mode), tdp = val('--s4-glass-tint-opacity-dense-phone', mode);
  if (!(td >= t && tdp >= td)) { failures++; console.error(`  x ${mode}: dense glass (${td}, phone ${tdp}) must be at least the float tint ${t}`); }
  for (const [seed, variants] of seeds) for (const v of variants) {
    const s = schemeOf(seed, v, mode), tint = rgb(s['surface-container']), text = rgb(s['on-surface']);
    const at = (tt) => Math.min(ratio(text, mix(tint, [lo, lo, lo], tt)), ratio(text, mix(tint, [hi, hi, hi], tt)));
    const r = at(t), rd = Math.min(at(td), at(tdp));
    if (r < worst.r) worst = { r, seed, v };
    denseWorst = Math.min(denseWorst, rd);
    if (r < 4.5) { failures++; console.error(`  x ${mode}: ${seed} ${v}: on-surface on glass is ${r.toFixed(2)}:1`); }
    if (rd < 4.5) { failures++; console.error(`  x ${mode}: ${seed} ${v}: on-surface on dense glass is ${rd.toFixed(2)}:1`); }
  }
  worstAll = Math.min(worstAll, worst.r);
  /* items on glass (decision 0043): on-surface text on a filled control (ink tint), on a selected item (accent tint) and on a
     neutral selection (on-surface at the selected opacity, decision 0082),
     with neutral surfaces (the default) and with stock tinted surfaces */
  const fo = val('--s4-glass-fill-opacity', mode), so = val('--s4-glass-fill-selected-opacity', mode);
  const mono = tokenScheme(mode);
  let fillWorst = { r: Infinity };
  for (const [seed, variants] of seeds) for (const v of variants) {
    const s = schemeOf(seed, v, mode);
    for (const surf of [mono, s]) {
      const tint = rgb(surf['surface-container']), text = rgb(surf['on-surface']), accent = rgb(s.primary);
      for (const back of [lo, hi]) for (const gt of [t, td, tdp]) {
        const glass = mix(tint, [back, back, back], gt);
        const r = Math.min(ratio(text, mix(text, glass, fo)), ratio(text, mix(accent, glass, so)), ratio(text, mix(text, glass, so)));   /* the last: a neutral selection on glass (the Ink Track's ink, decision 0082) */
        if (r < fillWorst.r) fillWorst = { r, seed, v, surfaces: surf === mono ? 'neutral' : 'tinted' };
        if (r < 4.5) { failures++; console.error(`  x ${mode}: ${seed} ${v} (${surf === mono ? 'neutral' : 'tinted'} surfaces): on-surface on a fill on glass is ${r.toFixed(2)}:1`); }
      }
    }
  }
  console.log(`Items on glass ${mode} (fill ${fo}, selected ${so}): worst ${fillWorst.r.toFixed(2)}:1 (${fillWorst.seed} ${fillWorst.v}, ${fillWorst.surfaces} surfaces)`);
  /* floating action buttons are glass tinted with their own color (decision 0025): icon and label in the FAB's on-color.
     Monochrome: every FAB color keeps 3:1 for its icon and the default FAB 4.5:1 for its label at the owner's tint.
     With a seed (decision 0060): components/core/core.js gives the default FAB the label that keeps the most glass
     (on-primary-container, white or the accent's tone 10) and raises a FAB's tint, per scheme, only as far as its label
     needs to reach 4.5:1 over a black or white backdrop; this proves that a tint at or below 1 exists for every scheme,
     in neutral mode (the roles the seed writes) and tinted mode (every role), and reports how far it had to rise. */
  const fabPairs = [['primary-container', 'on-primary-container'], ['secondary-container', 'on-secondary-container'], ['tertiary-container', 'on-tertiary-container'], ['primary', 'on-primary'], ['secondary', 'on-secondary'], ['tertiary', 'on-tertiary']];
  const tfDefault = val('--s4-glass-tint-opacity-fab', mode), tfColor = val('--s4-glass-tint-opacity-fab-color', mode);
  const onGlass = (bg, fg, tf) => { const tint = rgb(bg), text = rgb(fg); return Math.min(ratio(text, mix(tint, [lo, lo, lo], tf)), ratio(text, mix(tint, [hi, hi, hi], tf))); };
  const fabTint = (bg, fg, from) => { for (let t = from; t < 1; t = Math.round((t + 0.01) * 100) / 100) if (onGlass(bg, fg, t) >= 4.5) return t; return 1; };   /* the same rule as core.js */
  /* Decision 0063: one label rule. Each colored FAB and the vibrant toolbar has its own tint token
     (--s4-glass-tint-opacity-fab-<color>, -toolbar-vibrant), computed by the build from the owner's 90% with the same
     rule; every monochrome label reads at 4.5:1 at its own tint (the gray dial keeps luminance within 1%, build-gray.mjs) */
  const monoTint = { 'primary-container': ['--s4-glass-tint-opacity-fab', 'default FAB'], 'secondary-container': ['--s4-glass-tint-opacity-fab-secondary-container'], 'tertiary-container': ['--s4-glass-tint-opacity-fab-tertiary-container'],
    primary: ['--s4-glass-tint-opacity-fab-primary'], secondary: ['--s4-glass-tint-opacity-fab-secondary'], tertiary: ['--s4-glass-tint-opacity-fab-tertiary'] };
  let fabMonoDefault = Infinity, monoLabel = { r: Infinity }, monoRaised = [];
  for (const [bg, fg, toolbar] of [...fabPairs, ['primary-container', 'on-primary-container', true]]) {
    const tn = toolbar ? '--s4-glass-tint-opacity-toolbar-vibrant' : monoTint[bg][0], tf = val(tn, mode), r = onGlass(mono[bg], mono[fg], tf);
    const what = toolbar ? 'the vibrant toolbar' : bg === 'primary-container' ? 'the default FAB' : `a ${bg} FAB`;
    if (!toolbar && bg === 'primary-container') fabMonoDefault = r;
    else if (r < monoLabel.r) monoLabel = { r, what };
    if (!toolbar && bg !== 'primary-container' && tf > tfColor) monoRaised.push(`${bg} ${tf}`);
    if (r < 4.5) { failures++; console.error(`  x ${mode}: monochrome label of ${what} is ${r.toFixed(2)}:1 on its glass (tint ${tf})`); }
  }
  const toneOf = (seed, v) => { const pal = M3.palettes(seed, v); return (x) => pal.rows.Primary[pal.tones.indexOf(x)]; };
  const accentRoles = (seed, v, dark) => {   /* neutral mode, as core.js writes it: the accent roles from the seed, the selection from the primary palette */
    const s = M3.scheme(seed, v, dark, 0), tone = toneOf(seed, v);
    const o = { 'primary-container': s['primary-container'], 'on-primary-container': s['on-primary-container'], primary: s.primary, 'on-primary': s['on-primary'] };
    const calm = M3.palettes(seed, 'tonal'), sel = (t, row) => { const a = tone(t), b = calm.rows[row || 'Primary'][calm.tones.indexOf(t)]; return M3.hct(b).chroma < M3.hct(a).chroma ? b : a; };   /* decision 0063 */
    o['secondary-container'] = dark ? sel(25, 'Secondary') : sel(90); o['on-secondary-container'] = sel(dark ? 90 : 10);
    return o;
  };
  let fabSeeded = { t: 0 }, fabSeededColor = { t: 0 }, toolbarWorst = { t: 0 }, seededSchemes = 0; const fabTints = {};
  for (const [seed, variants] of seeds) for (const v of variants) {
    if (seed === '#000000') continue;
    for (const surfaces of ['neutral', 'tinted']) {
      seededSchemes++;
      const s = surfaces === 'tinted' ? M3.scheme(seed, v, mode === 'dark', 0) : accentRoles(seed, v, mode === 'dark');
      const tone = toneOf(seed, v);
      for (const [bg, fg] of fabPairs) {
        if (!s[bg]) continue;   /* neutral mode: secondary and tertiary stay monochrome (above) */
        const isDefault = bg === 'primary-container', from = isDefault ? tfDefault : tfColor;
        const labels = isDefault ? [s[fg], tone(100), tone(10)] : [s[fg]];
        const pick = labels.map((l) => ({ l, t: fabTint(s[bg], l, from) })).reduce((a, b) => (b.t < a.t ? b : a));
        const r = onGlass(s[bg], pick.l, pick.t), worst = isDefault ? fabSeeded : fabSeededColor;
        if (pick.t > worst.t) Object.assign(worst, { t: pick.t, seed, v, surfaces, pair: bg });
        if (isDefault) fabTints[v] = Math.max(fabTints[v] || 0, pick.t);
        if (r < 4.5) { failures++; console.error(`  x ${mode}: ${seed} ${v} (${surfaces}): a ${bg} FAB's label is ${r.toFixed(2)}:1 even solid`); }
      }
      /* the vibrant toolbar (decision 0063 ends its exception): primary-container glass from the 90% floor, its own tint */
      const tt = fabTint(s['primary-container'], s['on-primary-container'], tfColor), tr = onGlass(s['primary-container'], s['on-primary-container'], tt);
      if (tt > toolbarWorst.t) Object.assign(toolbarWorst, { t: tt, seed, v, surfaces });
      if (tr < 4.5) { failures++; console.error(`  x ${mode}: ${seed} ${v} (${surfaces}): the vibrant toolbar's label is ${tr.toFixed(2)}:1 even solid`); }
    }
  }
  console.log(`FAB glass ${mode} (tint ${tfDefault}, other colors ${tfColor}): monochrome default FAB label ${fabMonoDefault.toFixed(2)}:1, every other monochrome label ${monoLabel.r.toFixed(2)}:1 or more at its own tint (worst: ${monoLabel.what}; raised by the build: ${monoRaised.join(', ') || 'none'}). With a seed, over ${seededSchemes} schemes (neutral and tinted) every label reaches 4.5:1: the default FAB's tint rises to at most ${fabSeeded.t.toFixed(2)} (${fabSeeded.seed} ${fabSeeded.v}, ${fabSeeded.surfaces}), a colored FAB's to ${fabSeededColor.t.toFixed(2)} (${fabSeededColor.seed} ${fabSeededColor.v} ${fabSeededColor.pair}, ${fabSeededColor.surfaces}); the vibrant toolbar's to ${toolbarWorst.t.toFixed(2)} (${toolbarWorst.seed} ${toolbarWorst.v}, ${toolbarWorst.surfaces}); default FAB tint at most per variant: ${Object.entries(fabTints).map(([k, t]) => k + ' ' + t.toFixed(2)).join(', ')}`);
  /* the held slider thumb is glass (decision 0093 part 1, accepted 2026-12-11): while a finger or the mouse holds it, the
     bar becomes standard floating glass (this tint, blur and backdrop filter) in its own slot in the track, its sides
     against the fill (primary) on one side and the rest of the track (secondary-container) on the other, the page above
     and below it. Its edge is the one device-pixel line in its own text color (on-surface), at the strength
     --s4-glass-held-line-opacity: the standard 20% line reads only about 1.2:1, so this is the least it takes for the thumb
     to read at 3:1 (WCAG 1.4.11): the line against its own glass, or the line or the glass against what is beside it, for
     every page and container surface, in neutral and tinted surfaces, over these schemes and every named accent. */
  const held = val('--s4-glass-held-line-opacity', mode), named = Object.values(ACCENTS).filter((x) => x && x !== '#000000').map((x) => [x, ['vibrant', 'fidelity', 'tonal', 'expressive']]);
  let heldWorst = { r: Infinity }, heldSchemes = 0, heldLeast = 0;
  for (const [seed, variants] of [...seeds, ...named]) for (const v of variants) {
    const s = schemeOf(seed, v, mode);
    for (const surf of seed === '#000000' ? [mono] : [mono, s]) {
      heldSchemes++;
      const acc = seed === '#000000' ? mono : surf === mono ? accentRoles(seed, v, mode === 'dark') : s, on = rgb(surf['on-surface']);
      const beside = [rgb(acc.primary), rgb(acc['secondary-container'])];
      for (const page of ['surface', 'surface-container-lowest', 'surface-container-low', 'surface-container', 'surface-container-high']) {
        const P = rgb(surf[page]), G = mix(rgb(surf['surface-container']), P.map(filt), t);
        const reads = (p) => { const L = mix(on, G, p); return Math.min(...[P, ...beside].map((A) => Math.max(ratio(L, G), ratio(L, A), ratio(G, A)))); };
        const r = reads(held);
        if (r < heldWorst.r) heldWorst = { r, seed, v, page, surfaces: surf === mono ? 'neutral' : 'tinted' };
        let p = 0; while (p < 1 && reads(p) < 3) p = Math.round((p + 0.01) * 100) / 100; heldLeast = Math.max(heldLeast, p);
        if (r < 3) { failures++; console.error(`  x ${mode}: ${seed} ${v} (${surf === mono ? 'neutral' : 'tinted'}, on ${page}): the held slider thumb reads ${r.toFixed(2)}:1, needs 3:1`); }
      }
    }
  }
  console.log(`Held slider thumb ${mode} (glass, line at ${held}): reads at least ${heldWorst.r.toFixed(2)}:1 against the fill, the track and the page over ${heldSchemes} schemes (${heldWorst.seed} ${heldWorst.v}, ${heldWorst.surfaces}, on ${heldWorst.page}); the least line that reaches 3:1 is ${heldLeast}`);
  console.log(`Glass ${mode}: tint ${t}, backdrop contrast ${c} brightness ${b} -> worst ${worst.r.toFixed(2)}:1 (${worst.seed} ${worst.v}) over 97 schemes; dense glass ${td} (phone ${tdp}) -> worst ${denseWorst.toFixed(2)}:1`);
}
if (failures) { console.error(`${failures} scheme(s) below 4.5:1. Raise the tint or the backdrop compression in tokens/src/glass.tokens.json.`); process.exit(1); }
