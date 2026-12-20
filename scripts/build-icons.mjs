#!/usr/bin/env node
/* Build components/assets/icons.js from the icon vocabulary (components/icons/names.json) and every icon set in it.
   Output: window.S4_ICONS = { set, viewBox, credit, icons, sets: { id: { label, viewBox, credit, icons: { semanticName: svgBody } } } }.
   `set`, `viewBox`, `credit` and `icons` describe the active set (names.json "set"); S4.icon.use(id) switches at run time.
   Apps can also register more at run time with S4.icon.add({ name: body }).
   Usage: node scripts/build-icons.mjs [--check] */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { tones } from './icon-tones.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(readFileSync(join(root, 'components/icons/names.json'), 'utf8'));
/* issue 109: path data at two decimals (a hundredth of a 24-unit box, a fiftieth of a pixel on a 48px icon) and written
   compactly (no leading zero, no space before a minus); the sources in components/icons/*.json stay as drawn */
/* precision by box: a hundredth of a 24-unit box, a tenth of a 256-unit box (round 0075: the writing tools needed the room) */
let PREC = 2;
const num = (v) => { const s = String(+(+v).toFixed(PREC)); return s === '-0' ? '0' : s.replace(/^(-?)0\./, '$1.'); };
function minPath(d) {
  let out = '', last = '';
  for (const t of d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || []) {
    if (/[a-zA-Z]/.test(t)) { out += t; last = ''; continue; }
    const n = num(t);
    if (last && !(n[0] === '-' || (n[0] === '.' && last.includes('.')))) out += ' ';
    out += n; last = n;
  }
  return out;
}
const minSvg = (body) => body.replace(/\sd="([^"]+)"/g, (m, d) => ` d="${minPath(d)}"`);
/* Bend (issue 191): a chevron that turns over is two arms hinged where they meet, so its strokes keep their thickness and
   length all the way. chevron-down and chevron-up are drawn as two strokes from the hinge (the set's own centre line and
   weight); --_o is the hinge, --_lift how far it travels to the other chevron's hinge, --_turn how far the second arm
   swings (the first swings back the same). With --s4-bend: 1 on the icon or any parent, base.css swings the arms in the
   plane, through a straight line at halfway, and the hinge travels, so the end is exactly the other chevron. */
const ARMS = {   /* per set: stroke weight and the centre line of chevron-down (hinge, start-side end, end-side end); up is the mirror */
  solar: { w: 2, down: [[12, 15], [5, 9], [19, 9]], up: [[12, 9], [5, 15], [19, 15]] },
  'phosphor-duotone': { w: 16, down: [[128, 176], [48, 96], [208, 96]], up: [[128, 80], [48, 160], [208, 160]] },
  'phosphor-bold-duotone': { w: 24, down: [[128, 176], [48, 96], [208, 96]], up: [[128, 80], [48, 160], [208, 160]] },
};
function arms(set, name) {
  if (!/^chevron-(down|up)$/.test(name)) return null;
  const a = ARMS[set], from = a && a[name === 'chevron-down' ? 'down' : 'up'], to = a && a[name === 'chevron-down' ? 'up' : 'down'];
  if (!from) return null;
  const ang = (p, h) => Math.atan2(p[1] - h[1], p[0] - h[0]) * 180 / Math.PI;
  const turn = ang(to[2], to[0]) - ang(from[2], from[0]), [h, s, e] = from;
  return `<g class="s4-arms" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="${a.w}" style="--_o:${h[0]}px ${h[1]}px;--_lift:${to[0][1] - h[1]}px;--_turn:${num(turn.toFixed(2))}deg"><path d="M${h[0]} ${h[1]}L${s[0]} ${s[1]}"/><path d="M${h[0]} ${h[1]}L${e[0]} ${e[1]}"/></g>`;
}
const sets = {}, missing = [], wholeNames = [];
for (const [id, set] of Object.entries(cfg.sets)) {
  PREC = /^0 0 256 /.test(set.viewBox) ? 1 : 2;
  const source = JSON.parse(readFileSync(join(root, set.source), 'utf8'));
  if (set.extra) Object.assign(source, JSON.parse(readFileSync(join(root, set.extra), 'utf8')));   /* glyphs the set lacks, drawn in its style (components/icons/README.md) */
  const icons = {};
  for (const [name, iconId] of Object.entries(set.names)) source[iconId] ? (icons[name] = arms(id, name) || minSvg(source[iconId])) : missing.push(`${id}: ${name} -> ${iconId}`);
  /* decision 0128: an icon whose half tone is a piece of its one shape is drawn whole at 24px and under (base.css); its half-tone
     parts carry data-w. A name in wholeWhenSmall.keep keeps both tones, because there the tones are the meaning. */
  const whole = set.wholeWhenSmall;
  if (whole) for (const [name, iconId] of Object.entries(set.names)) {
    if (!icons[name] || whole.keep.includes(name) || !tones(source[iconId], +set.viewBox.split(' ')[2]).split) continue;
    icons[name] = icons[name].replace(/ opacity="[^"]*"/g, '$& data-w');
    wholeNames.push(name);
  }
  sets[id] = { label: set.label, viewBox: set.viewBox, credit: set.credit, icons };
}
if (missing.length) { console.error('Missing icons:\n  ' + missing.join('\n  ')); process.exit(1); }
const active = sets[cfg.set];
const out = `/* Orion icons. GENERATED by scripts/build-icons.mjs from components/icons/names.json. Do not edit.
   Sets: ${Object.keys(sets).join(', ')} (active: ${cfg.set}). Credit the set in use on published pages. */
(function () { var d = ${JSON.stringify({ set: cfg.set, viewBox: active.viewBox, credit: active.credit, sets })}; d.icons = d.sets[d.set].icons; window.S4_ICONS = d; })();
`;   /* the active set's icons once (issue 109: they were written twice, 36 KB of the file's 103) */
const file = join(root, 'components/assets/icons.js');
if (process.argv.includes('--check')) {
  if (!existsSync(file) || readFileSync(file, 'utf8') !== out) { console.error('Stale components/assets/icons.js (run npm run build:icons)'); process.exit(1); }
  console.log(`Icons up to date: ${Object.keys(active.icons).length} names, ${Object.keys(sets).length} sets`);
} else { writeFileSync(file, out); console.log(`Built ${Object.keys(active.icons).length} icons in ${Object.keys(sets).length} sets -> components/assets/icons.js (${(out.length / 1024).toFixed(0)} KB); ${wholeNames.length} drawn whole below 32px (decision 0128)`); }
