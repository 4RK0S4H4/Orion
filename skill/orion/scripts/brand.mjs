#!/usr/bin/env node
/* Orion brand file (decision 0063): a fixed brand color painted on the first frame.
   A seed's scheme is normally generated in the browser (core.js loads m3color.js, about 100 KB), so a branded page
   paints monochrome for a moment, then turns its color. This writes the same scheme, for light and dark, standard and
   high contrast, as a small CSS file the app links in its <head>, right after Orion's stylesheet (orion.css, orion.core.min.css or orion.site.min.css):

     <link rel="stylesheet" href="orion.css">
     <link rel="stylesheet" href="brand.css">

   core.js reads the names the file answers to (--s4-brand) and, when the page's S4.theme seed, variant and surfaces
   match, generates nothing, loads nothing and repaints nothing. It runs the color engine the browser runs (Orion's color kit,
   inside m3color.js since round 0071), so the file is exactly what the browser would have written.
   Regenerate it when the brand color changes or after updating Orion.

   Usage: node brand.mjs --seed '#4c7a2a' [--variant auto|tonal|vibrant|fidelity|expressive|content|neutral|monochrome|rainbow|fruit-salad] [--surfaces neutral|tinted] --out brand.css
          (--seed also takes a named accent: blue, indigo, violet, pink, red, orange, amber, green, teal)
   In the repo it reads components/; as the skill's copy it reads ../assets/. No dependencies. */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { started, words, quit, room } from './cli.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const first = (...c) => c.map((p) => join(here, p)).find((p) => existsSync(p));
const SRC = {
  core: first('../components/core/core.js', '../assets/orion.js'),
  m3: first('../components/assets/m3color.js', '../assets/m3color.js'),
  css: first('../tokens/tokens.css', '../assets/orion.css'),
};

/* what S4.theme takes for them (S4.theme.dials, core.js); tests/static.mjs holds the two lists together */
export const VARIANTS = ['auto', 'tonal', 'vibrant', 'fidelity', 'expressive', 'content', 'neutral', 'monochrome', 'rainbow', 'fruit-salad'], SURFACES = ['neutral', 'tinted'];
let engine = null, m3Text = null;
/* the build hands over the m3color.js it is about to write, so a brand always follows the kit being built */
export function useM3(text) { m3Text = text; engine = null; }
export function colorEngine() {
  if (engine) return engine;
  for (const [k, v] of Object.entries(SRC)) if (!v && !(k === 'm3' && m3Text)) throw new Error(`brand.mjs: cannot find ${k} next to ${here}`);
  const core = readFileSync(SRC.core, 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(m3Text || readFileSync(SRC.m3, 'utf8'), sandbox);   /* the color utilities and Orion's color kit after them (window.S4ColorKit) */
  if (!sandbox.window.S4ColorKit) throw new Error('brand.mjs: no color kit in ' + SRC.m3 + ' (rebuild Orion, or use the m3color.js of the same version)');
  const css = readFileSync(SRC.css, 'utf8');
  const num = (name, d) => { const m = css.match(new RegExp(name + ':\\s*([\\d.]+)')); return m ? +m[1] : d; };   /* the first match is the base (light, standard contrast) value */
  const k = num('--s4-glass-backdrop-contrast-float', 1), br = num('--s4-glass-backdrop-brightness-float', 1);
  const filt = (v) => Math.min(255, Math.max(0, ((v - 127.5) * k + 127.5) * br));
  const glass = { fab: num('--s4-glass-tint-opacity-fab', 0.75), color: num('--s4-glass-tint-opacity-fab-color', 0.9), lo: filt(0), hi: filt(255) };
  const accents = JSON.parse((core.match(/S4\.theme\.accents = (\{[^}]+\})/) || [, '{}'])[1].replace(/'/g, '"').replace(/(\w+):/g, '"$1":'));
  engine = { kit: sandbox.window.S4ColorKit(sandbox.window.M3Color, glass), glass, accents };
  return engine;
}

/* the CSS for one brand: { seed, variant = 'auto', surfaces = 'neutral' } */
export function brandCss({ seed, variant = 'auto', surfaces = 'neutral' } = {}) {
  const { kit, glass, accents } = colorEngine();
  const hex = accents[String(seed).toLowerCase()] || seed;
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) throw new Error(`brand.mjs: --seed must be a #rrggbb color or a named accent, got ${seed}`);
  if (!VARIANTS.includes(variant)) throw new Error(`brand.mjs: --variant is one of ${VARIANTS.join(', ')}, not ${variant}`);   /* another word was written into the file and never matched the page's theme (round 159) */
  if (!SURFACES.includes(surfaces)) throw new Error(`brand.mjs: --surfaces is one of ${SURFACES.join(', ')}, not ${surfaces}`);
  if (hex.toLowerCase() === '#000000') throw new Error('brand.mjs: black is the monochrome default; it needs no brand file');
  const cfg = { seed: hex.toLowerCase(), variant, variantSet: variant !== 'auto', surfaces: surfaces === 'tinted' ? 'tinted' : 'neutral' };
  const names = kit.brandKeys(cfg).join(' ');
  return `/* Orion brand: ${cfg.seed}, variant ${variant}, ${cfg.surfaces} surfaces. GENERATED by brand.mjs (decision 0063); do not edit.
   Link it right after Orion's stylesheet (orion.css, orion.min.css, orion.core.min.css or orion.site.min.css). core.js sees --s4-brand and does not repaint. Regenerate after changing the brand or updating Orion. */
@layer s4.tokens{:where(:root){--s4-brand:"${names}";--s4-brand-floors:"${glass.fab} ${glass.color}"}}
${kit.pageCss(cfg, 0)}
`;
}

if (started(import.meta.url)) {
  const usage = "Usage: node brand.mjs --seed '#4c7a2a' [--variant auto] [--surfaces neutral|tinted] --out brand.css", { get, rest } = words(usage, { values: ['--seed', '--variant', '--surfaces', '--out'] });
  const seed = get('--seed'), out = get('--out');
  if (!seed || !out || rest.length) quit(usage);
  const at = room(out); let css;
  try { css = brandCss({ seed, variant: get('--variant') || 'auto', surfaces: get('--surfaces') || 'neutral' }); } catch (e) { quit(e.message); }
  writeFileSync(at, css);
  console.log(`Wrote ${out} (${(Buffer.byteLength(css) / 1024).toFixed(1)} KB). Link it right after Orion's stylesheet (orion.css, orion.core.min.css or orion.site.min.css).`);
}
