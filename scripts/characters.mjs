#!/usr/bin/env node
/* A character (decision 0148): one complete look for a website, chosen by one attribute, <html data-character="name">, and
   one linked file that carries everything it needs: the typeface of its titles, its colors in light and dark, its corners and
   its page. Written from a small source file (components/characters/<name>.json) and PROVEN here before it is written: every
   pair of colors a page can put together, in light and dark, at standard and high contrast. A set that fails is not written.

   Usage: node characters.mjs my-brand.json --out dir     writes dir/my-brand.css (put the typeface file beside it)
          node characters.mjs my-brand.json --check       only proves it
          node characters.mjs --check                     (in the repo) proves every set in components/characters
   In the repo it reads components/; as the skill's copy it reads ../assets/. How a set is made: references/characters.md. */
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve, basename } from 'node:path';
import { colorEngine, VARIANTS } from './brand.mjs';
import { started, words, quit, read, folder } from './cli.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const first = (...c) => c.map((p) => join(here, p)).find((p) => existsSync(p));
const TOKENS = JSON.parse(readFileSync(first('../tokens/tokens.json', '../assets/tokens.json'), 'utf8')).tokens;
const base = (mode) => Object.fromEntries(Object.entries(TOKENS).filter(([n]) => /^--(md-sys|s4)-color-/.test(n)).map(([n, v]) => [n.replace('--md-sys-color-', ''), mode === 'light' ? v.value : v.modes?.[mode] ?? v.value]));
const num = (n, mode) => parseFloat(mode === 'light' ? TOKENS[n].value : TOKENS[n].modes?.[mode] ?? TOKENS[n].value);

/* ---------- color arithmetic (sRGB, the browser's own mixing for flat tones) ---------- */
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
export const ratio = (a, b) => { const [x, y] = [a, b].map((c) => lum(typeof c === 'string' ? rgb(c) : c)).sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mix = (a, b, t) => hex(rgb(a).map((v, i) => v * t + rgb(b)[i] * (1 - t)));   /* t of a over b */
/* a color pushed toward the ink until it reads on every one of the surfaces */
const until = (c, ink, on, need) => { for (let t = 0; t <= 1.0001; t += 0.04) { const x = mix(ink, c, Math.min(1, t)); if (on.every((s) => ratio(x, s) >= need)) return x; } return ink; };

const LEVELS = ['surface', 'surface-dim', 'surface-bright', 'surface-container-lowest', 'surface-container-low', 'surface-container', 'surface-container-high', 'surface-container-highest'];

/* a page in one flat color: ground, ink and one accent (the ink itself when none is named). Every role is worked out from
   these three, once, so words, buttons, chips and status stay pairs that read. */
function flat({ ground, ink, accent }, mode, hc) {
  const dark = mode === 'dark', lift = dark ? ink : '#ffffff', b = base(mode), a = accent || ink, o = {};
  const step = dark ? [0, 0, 0.16, 0, 0.05, 0.08, 0.12, 0.16] : [0, 0, 0.5, 0.6, 0.18, 0.26, 0.34, 0.42];
  LEVELS.forEach((k, i) => { o[k] = mix(lift, ground, step[i]); });
  if (dark) o['surface-container-lowest'] = mix('#000000', ground, 0.2);
  const all = LEVELS.map((k) => o[k]);
  Object.assign(o, { background: ground, 'on-background': ink, 'on-surface': ink, 'surface-variant': o['surface-container-highest'],
    'on-surface-variant': hc ? ink : until(mix(ink, ground, 0.8), ink, all, 5), outline: hc ? ink : until(mix(ink, ground, 0.55), ink, all, 3.2), 'outline-variant': mix(ink, ground, hc ? 0.5 : 0.22), 'surface-tint': a,
    primary: a, 'on-primary': ratio(ground, a) >= 4.5 ? ground : dark ? '#000000' : '#ffffff', 'primary-container': mix(a, ground, dark ? 0.24 : 0.14), 'on-primary-container': ink, 'inverse-primary': dark ? ground : until(ground, '#ffffff', [ink], 4.5),
    secondary: until(mix(ink, ground, 0.8), ink, all, 5), 'on-secondary': ground, 'secondary-container': mix(ink, ground, 0.16), 'on-secondary-container': ink,
    tertiary: a, 'on-tertiary': ratio(ground, a) >= 4.5 ? ground : '#000000', 'tertiary-container': mix(a, ground, 0.18), 'on-tertiary-container': ink,
    'inverse-surface': ink, 'inverse-on-surface': ground });
  o['on-secondary'] = until(ground, dark ? '#000000' : '#ffffff', [o.secondary], 4.5);
  for (const k of ['error', '--s4-color-success', '--s4-color-warning', '--s4-color-info']) o[k] = until(b[k], ink, all, 4.6);
  o['on-error'] = ratio('#ffffff', o.error) >= 4.5 ? '#ffffff' : '#000000';
  o['--s4-color-control'] = o.outline; o['--s4-color-current'] = ink; o['--s4-color-on-current'] = ground;
  o['--s4-color-nav-selected'] = a; o['--s4-color-on-nav-selected'] = o['on-primary']; o['--s4-focus-ring-color'] = ink;
  o['--s4-glass-edge-line'] = `color-mix(in srgb, ${ink} 22%, transparent)`;
  return o;
}
/* a page worked out from a seed, by Orion's own engine: page "tinted" (surfaces carry a little of the color) or "neutral" */
function seeded(m, mode, hc) {
  const { kit } = colorEngine(), dark = mode === 'dark', c = hc ? 1 : 0, seed = m.seed.toLowerCase();
  const cfg = { seed, variant: m.accent || 'auto', variantSet: !!m.accent && m.accent !== 'auto', surfaces: 'neutral' };
  const acc = kit.schemeFor(dark, c, cfg);
  return m.page === 'tinted' ? { ...kit.schemeFor(dark, c, { seed, variant: 'auto', variantSet: false, surfaces: 'tinted' }), ...acc } : acc;
}
const schemeOf = (m, mode, hc) => (!m ? {} : m.ground ? flat(m, mode, hc) : m.seed ? seeded(m, mode, hc) : {});

/* ---------- the proof ---------- */
const PAIRS = ['primary', 'secondary', 'tertiary', 'error', 'primary-container', 'secondary-container', 'tertiary-container', 'error-container'].map((k) => ['on-' + k, k, 4.5])
  .concat([['inverse-on-surface', 'inverse-surface', 4.5], ['--s4-color-on-success-container', '--s4-color-success-container', 4.5], ['--s4-color-on-warning-container', '--s4-color-warning-container', 4.5], ['--s4-color-on-info-container', '--s4-color-info-container', 4.5]]);
export function prove(spec) {
  const bad = [], need = (r, n, what) => { if (!(r + 0.005 >= n)) bad.push(`${what} is ${r.toFixed(2)}:1, needs ${n}`); worst = Math.min(worst, r / n); };
  let worst = Infinity;
  if (!/^[a-z][a-z0-9-]*$/.test(spec.name || '')) bad.push('name: small letters, digits and hyphens');
  for (const mode of ['light', 'dark']) if (!spec[mode]) bad.push(`no ${mode} scheme: a character is a whole set, light and dark ("${mode}": {} keeps Orion's own black and white)`);
  /* a scheme that is no scheme proves nothing: a word for a color gave no number, and no number is not under any (round 159) */
  const color = (c) => /^#[0-9a-f]{6}$/i.test(c || ''), wrong = (at, m) => { if (!m || typeof m !== 'object' || Array.isArray(m)) bad.push(`${at}: an object, { "seed": "#2f6b4f" } or { "ground": "#…", "ink": "#…", "accent": "#…" }`); else { for (const k of ['seed', 'ground', 'ink', 'accent']) if (m[k] != null && !(k === 'accent' && !m.ground ? VARIANTS.includes(m[k]) : color(m[k]))) bad.push(`${at}.${k}: ${k === 'accent' && !m.ground ? `one of ${VARIANTS.join(', ')}` : 'a color as #rrggbb'}, not ${m[k]}`); if (m.ground && !m.ink) bad.push(`${at}.ink: the color of the words on that ground`); } };
  for (const mode of ['light', 'dark']) { if (spec[mode]) wrong(mode, spec[mode]); for (const [n, g] of Object.entries(spec.grounds || {})) if (g?.[mode]) wrong(`grounds.${n}.${mode}`, g[mode]); }
  if (bad.length) return { bad, worst };
  if (spec.light?.seed && spec.dark && !spec.dark.seed && !spec.dark.ground) bad.push('dark has no color of its own: name a seed or a ground for it');
  if (!['round', 'soft', 'firm'].includes(spec.corners || 'round')) bad.push(`corners: round, soft or firm, not ${spec.corners} (nothing is ever sharp)`);
  if (spec.typeface && !(spec.typeface.file && spec.typeface.license && spec.typeface.family)) bad.push('typeface: family, file and license (the license text sits beside the file)');
  const t = spec.titles || {};
  if (t.line != null && (t.line < 0.75 || t.line > 1.2)) bad.push(`titles.line ${t.line}: 0.75 to 1.2`);
  if (spec.typeface && t.tail == null) bad.push('titles.tail: how far the tails of g, p and y stand below a title\'s line, in em (tests/scene.mjs measures it and says the number)');
  if (t.grow != null && (t.grow < 1 || t.grow > 1.3)) bad.push(`titles.grow ${t.grow}: 1 to 1.3`);
  for (const mode of ['light', 'dark']) for (const hc of [false, true]) {
    const parts = [['page', spec[mode]], ...Object.entries(spec.grounds || {}).map(([n, g]) => [n, g[mode]])];
    for (const [part, m] of parts) {
      if (part !== 'page' && !m?.ground) { bad.push(`${part} ground has no ${mode} colors`); continue; }
      if (!m || (!m.seed && !m.ground)) continue;
      const s = { ...base(hc ? (mode === 'dark' ? 'dark-high-contrast' : 'high-contrast') : mode), ...schemeOf(m, mode, hc) }, at = `${spec.name}, ${mode}${hc ? ', high contrast' : ''}, ${part}: `;
      for (const l of LEVELS) {
        need(ratio(s['on-surface'], s[l]), hc ? 7 : 4.5, `${at}words on ${l}`);
        need(ratio(s['on-surface-variant'], s[l]), 4.5, `${at}quiet words on ${l}`);
      }
      for (const l of ['surface', 'surface-container-low', 'surface-container']) {
        need(ratio(s.error, s[l]), 4.5, `${at}error on ${l}`); need(ratio(s.primary, s[l]), 3, `${at}the accent on ${l}`);
        need(ratio(s['--s4-focus-ring-color'] || s.secondary, s[l]), 3, `${at}the focus ring on ${l}`);
        need(ratio(s['--s4-color-control'].startsWith('#') ? s['--s4-color-control'] : s.outline, s[l]), 3, `${at}controls on ${l}`);
      }
      for (const [f, b, n] of PAIRS) if (s[f]?.startsWith('#') && s[b]?.startsWith('#')) need(ratio(s[f], s[b]), n, `${at}${f} on ${b}`);
      /* glass over anything: a black and a white backdrop through the thinnest tint, plain, filled and picked */
      const tint = num('--s4-glass-tint-opacity-float', mode), fill = num('--s4-glass-fill-opacity', mode), pick = num('--s4-glass-fill-selected-opacity', mode);
      if (!hc) for (const back of ['#000000', '#ffffff']) { const g = mix(s['surface-container'], back, tint);
        for (const [w, c] of [['glass', g], ['a filled item on glass', mix(s['on-surface'], g, fill)], ['a picked item on glass', mix(s.primary, g, pick)]]) need(ratio(s['on-surface'], c), 4.5, `${at}words on ${w} over ${back === '#000000' ? 'black' : 'white'}`); }
    }
  }
  return { bad, worst };
}

/* ---------- the file ---------- */
const role = (k) => (k.startsWith('--') || k.startsWith('-') ? k : '--md-sys-color-' + k);
const decl = (s) => Object.entries(s).filter(([k]) => !k.startsWith('--s4-chart')).map(([k, v]) => `${role(k)}:${v}`).join(';');
/* the corner dial's own words (components/base/brand.css), so a character and the dial can never differ */
function corners(name) {
  if (!name || name === 'round') return '';
  const css = readFileSync(first('../components/base/brand.css', '../assets/orion.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const own = css.match(new RegExp(`:where\\(\\[data-corners="${name}"\\]\\)\\s*\\{([^}]*)\\}`))[1], both = css.match(/:where\(\[data-corners="soft"\], \[data-corners="firm"\]\)\s*\{([^}]*)\}/)[1];
  return (own + both).trim().split(/;\s*/).filter(Boolean).map((d) => d.replace(/:\s+/, ':').trim()).join(';');
}
export function characterCss(spec) {
  const { bad } = prove(spec);
  if (bad.length) throw new Error(`The character "${spec.name}" is not proven, so its file is not written:\n  x ${bad.join('\n  x ')}`);
  const R = `:root[data-character="${spec.name}"]`, W = (s) => `:where(${s})`, f = spec.typeface, t = spec.titles || {}, out = [];
  if (f) out.push(`@font-face{font-family:"${f.family}";src:url("${f.file}") format("woff2");font-weight:${f.weights || '400'};${f.stretch ? `font-stretch:${f.stretch};` : ''}font-display:swap}`);
  const face = f && `"${f.family}",${f.fallback || 'sans-serif'}`, title = [`--s4-character:"${spec.name}"`];   /* the page checker reads it */
  if (face) title.push(`--md-ref-typeface-brand:${face}`);
  const roles = ['display-large', 'display-medium', 'display-small', 'headline-large', 'headline-medium', 'headline-small', 'title-large'];
  for (const r of roles) { if (t.weight) title.push(`--md-sys-typescale-${r}-weight:${t.weight}`); if (face) title.push(`--md-sys-typescale-${r}-tracking:0px`); }
  if (face && t.weight) for (const r of roles) title.push(`--md-sys-typescale-emphasized-${r}-weight:${t.weight}`);
  if (t.weight) title.push(`--s4-site-hero-weight:${t.weight}`, `--s4-site-title-weight:${t.weight}`);
  if (t.tracking) title.push(`--s4-site-hero-tracking:${t.tracking}`, `--s4-site-title-tracking:${t.tracking}`);
  if (t.line) title.push(`--s4-cover-title-line:${t.line}`);
  if (t.tail) title.push(`--s4-cover-title-tail:${t.tail}em`);
  if (t.stretch) title.push(`--s4-cover-title-stretch:${t.stretch}`);
  /* a face drawn small on its body (blackletter, some serifs) is set a little larger at the site's two fluid sizes */
  const g = t.grow || 1, k = (n) => TOKENS[n].value.replace(/([\d.]+)(px|vw)/g, (m, v, u) => +(v * g).toFixed(3) + u);
  if (g !== 1) for (const n of ['--s4-site-hero-size', '--s4-site-title-size']) title.push(`${n}:${k(n)}`);
  if (g !== 1) for (const n of ['--s4-site-hero', '--s4-site-title']) title.push(`${n}-line-height:calc(var(${n}-size) * 1.05)`);
  const body = [title.join(';'), corners(spec.corners)].filter(Boolean).join(';');
  if (body) out.push(`${W(R)}{${body}}`);
  const S = (m, mode) => [schemeOf(m, mode, false), schemeOf(m, mode, true)];
  const put = (sub, L, D) => {
    const [l, lh] = S(L, 'light'), [d, dh] = S(D, 'dark'), dl = decl(l), dd = decl(d), hl = decl(lh), hd = decl(dh);
    if (!dl && !dd) return;
    const P = (q) => W(`${R}${q}${sub}`);
    if (sub) out.push(`${P('')}{--s4-glass-tint-float:var(--md-sys-color-surface-container);--s4-glass-tint-fill:var(--md-sys-color-surface-container-highest)}`);
    out.push(`${P('')}{${dl}}`, `@media screen and (prefers-color-scheme: dark){${P(':not([data-theme="light"])')}{${dd}}}`, `@media screen{${P('[data-theme="dark"]')}{${dd}}}`,
      `@media (prefers-contrast: more){${P(':not([data-contrast])')}{${hl}}}`, `${P('[data-contrast="high"]')}{${hl}}`,
      `@media screen and (prefers-color-scheme: dark) and (prefers-contrast: more){${P(':not([data-theme="light"]):not([data-contrast])')}{${hd}}}`,
      `@media screen and (prefers-color-scheme: dark){${P(':not([data-theme="light"])[data-contrast="high"]')}{${hd}}}`,
      `@media screen{${P('[data-theme="dark"][data-contrast="high"]')}{${hd}}}`);
  };
  put('', spec.light, spec.dark);
  /* a light or dark part inside the page (a header on a dark picture, a dark cover on a light page) keeps the character */
  for (const mode of ['light', 'dark']) { const [n, h] = S(spec[mode], mode), at = `${R} [data-theme="${mode}"]`;
    if (decl(n)) out.push(`${mode === 'dark' ? '@media screen{' : ''}${W(at)}{${decl(n)}}${W(at.replace(R, R + '[data-contrast="high"]'))}{${decl(h)}}${mode === 'dark' ? '}' : ''}`,
      `@media ${mode === 'dark' ? 'screen and ' : ''}(prefers-contrast: more){${W(at.replace(R, R + ':not([data-contrast])'))}{${decl(h)}}}`); }
  for (const [n, gr] of Object.entries(spec.grounds || {})) put(` [data-ground="${n}"]`, gr.light, gr.dark);
  const names = spec.grounds ? `\n   Grounds: ${Object.keys(spec.grounds).map((n) => `data-ground="${n}"`).join(', ')} on a section.` : '';
  return `/* Orion character: ${spec.name}. ${spec.says || ''} GENERATED by characters.mjs from ${spec.name}.json (decision 0148); do not edit.
   Link it after Orion's stylesheets and write <html data-character="${spec.name}">.${f ? ` Beside it: ${f.file} and ${f.license} (its license).` : ' It loads no typeface.'}${names} */
@layer s4.tokens{${out.filter((x) => !x.startsWith('@font-face')).join('\n')}}
${out.filter((x) => x.startsWith('@font-face')).join('\n')}
`;
}
export const readCharacters = (dir) => readdirSync(dir).filter((n) => n.endsWith('.json')).sort().map((n) => JSON.parse(readFileSync(join(dir, n), 'utf8')));

if (started(import.meta.url)) {
  const usage = 'Usage: node characters.mjs my-brand.json --out dir   |   node characters.mjs [my-brand.json] --check', { has, get, rest } = words(usage, { flags: ['--check'], values: ['--out'] });
  const check = has('--check'), out = get('--out'), src = rest[0];
  if (rest.length > 1 || (!check && (!out || !src))) quit(usage);
  if (out) folder(out);
  const parsed = (t) => { let j; try { j = JSON.parse(t); } catch (e) { quit(`${src} is not valid JSON (${String(e.message).split('\n')[0]})`); } if (!j || typeof j !== 'object' || Array.isArray(j)) quit(`${src} does not hold an object (references/characters.md)`); return j; };
  const specs = src ? [parsed(read(src))] : readCharacters(first('../components/characters', '../assets/characters'));
  let failed = 0;
  for (const s of specs) {
    const { bad, worst } = prove(s);
    if (bad.length) { failed++; console.error(`${s.name}: not proven\n  x ${bad.join('\n  x ')}`); continue; }
    if (out) writeFileSync(join(resolve(out), s.name + '.css'), characterCss(s));
    console.log(`${s.name}: every pair reads, light and dark, standard and high contrast (the tightest has ${worst === Infinity ? "Orion's own colors" : ((worst - 1) * 100).toFixed(0) + "%"} to spare)${out ? `; wrote ${join(out, s.name + '.css')}${s.typeface ? ` (put ${basename(s.typeface.file)} and ${basename(s.typeface.license)} beside it)` : ''}` : ''}`);
  }
  process.exit(failed ? 1 : 0);
}
