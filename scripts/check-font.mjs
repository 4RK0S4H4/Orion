#!/usr/bin/env node
/* Glyph coverage for Orion's Inter subsets (decision 0090). A page that loads a subset must not use a character the full
   Inter has and the subset left out, or that character would silently draw in a fallback face.
   - lean app pages (orion.core.min.css, which loads inter-app.woff2) are held to APP_RANGES;
   - site pages (orion.site.min.css, inter-site.woff2) are held to SITE_RANGES;
   - pages on the full bundle load all of Inter and are not checked.
   What is scanned: every non-ASCII character in the page (text, attributes, inline script and style) and in the runtime the
   page links (the lean core and packs, or the site runtime, and their stylesheets: menu glyphs, content strings).
   A character the full Inter lacks is not a subset problem (every face falls back for it) and is not reported.
   Also proves the OpenType features Orion's CSS asks for survive in each subset file (tabular and lining figures, small caps).
   A known-bad page (tests/fixtures/bad-glyph.html) must fail, or the check is not a check.
   Usage: node scripts/check-font.mjs [page.html …]   (no arguments: every template, the hub, the Showcase and the fixture's proof) */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { decodeWoff2, readCmap, SITE_RANGES, APP_RANGES, SITE_FEATURES, APP_FEATURES } from './font-subset.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rd = (p) => readFileSync(join(root, p), 'utf8');
const inRanges = (c, rs) => rs.some(([a, b]) => c >= a && c <= b);
const full = readCmap(decodeWoff2(readFileSync(join(root, 'components/assets/inter-variable.woff2'))).tables.get('cmap'));
const subsets = {
  app: { file: 'components/assets/inter-app.woff2', ranges: APP_RANGES, features: APP_FEATURES, files: ['core', 'data', 'commands', 'desktop', 'direct', 'inputs', 'sitekit'] },
  site: { file: 'components/assets/inter-site.woff2', ranges: SITE_RANGES, features: SITE_FEATURES, files: ['site'] },
};
for (const s of Object.values(subsets)) s.cmap = readCmap(decodeWoff2(readFileSync(join(root, s.file))).tables.get('cmap'));
const runtime = (kind, src) => {
  const out = [];
  for (const m of src.matchAll(/orion\.([a-z]+)\.min\.(?:css|js)/g)) if (subsets[kind].files.includes(m[1])) out.push(`components/orion.${m[1]}.min.${/\.css/.test(m[0]) ? 'css' : 'js'}`);
  return [...new Set(out)];
};
const kindOf = (src) => (/orion\.core\.min\.css/.test(src) ? 'app' : /orion\.site\.min\.css/.test(src) ? 'site' : null);
export function missingIn(page) {
  const src = rd(page), kind = kindOf(src);
  if (!kind) return { kind: null, missing: [] };
  const s = subsets[kind], texts = [[page, src]].concat(runtime(kind, src).filter((f) => existsSync(join(root, f))).map((f) => [f, rd(f)]));
  const miss = new Map();
  for (const [f, t] of texts) for (const ch of t) {
    const c = ch.codePointAt(0);
    if (c < 0x80 || !full.has(c) || s.cmap.has(c)) continue;
    if (!miss.has(c)) miss.set(c, new Set()); miss.get(c).add(f);
  }
  return { kind, missing: [...miss].map(([c, fs]) => `U+${c.toString(16).toUpperCase().padStart(4, '0')} ${String.fromCodePoint(c)} (${[...fs].join(', ')})`) };
}
const problems = [];
/* 1. the ranges and the files agree: every character the ranges name and Inter has is in the file */
for (const [k, s] of Object.entries(subsets)) {
  const lost = [...full.keys()].filter((c) => inRanges(c, s.ranges) && !s.cmap.has(c));
  if (lost.length) problems.push(`${s.file} lacks ${lost.length} characters its ranges name (first U+${lost[0].toString(16)}); run npm run build`);
  const extra = [...s.cmap.keys()].filter((c) => !inRanges(c, s.ranges));
  if (extra.length) problems.push(`${s.file} holds ${extra.length} characters outside its ranges (first U+${extra[0].toString(16)})`);
}
/* 2. features Orion's CSS reaches survive: the tags are still in GSUB with lookups */
const tagsIn = (gsub) => { const fl = gsub.readUInt16BE(6), n = gsub.readUInt16BE(fl), out = new Set(); for (let i = 0; i < n; i++) out.add(gsub.toString('latin1', fl + 2 + i * 6, fl + 6 + i * 6)); return out; };
const fullTags = tagsIn(decodeWoff2(readFileSync(join(root, 'components/assets/inter-variable.woff2'))).tables.get('GSUB'));
for (const s of Object.values(subsets)) {
  const tags = tagsIn(decodeWoff2(readFileSync(join(root, s.file))).tables.get('GSUB'));
  for (const f of s.features) if (fullTags.has(f) && !tags.has(f)) problems.push(`${s.file}: the ${f} feature is gone (Orion's CSS reaches it)`);
}
/* 3. every page */
const pages = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!pages.length) {
  pages.push('index.html', 'demo/index.html');
  for (const d of ['templates', 'explore']) for (const f of readdirSync(join(root, d))) if (f.endsWith('.html')) pages.push(`${d}/${f}`);
}
let checked = 0;
for (const p of pages.filter((p) => existsSync(join(root, p)))) {
  const r = missingIn(p); if (!r.kind) continue; checked++;
  for (const m of r.missing) problems.push(`${p}: ${m} is not in the ${r.kind} font (use the full inter-variable.woff2 for it, or leave it to the system font on purpose by removing it)`);
}
/* 4. the check can fail: its known-bad page has to */
if (!process.argv.slice(2).length) {
  const bad = 'tests/fixtures/bad-glyph.html';
  if (!existsSync(join(root, bad))) problems.push(`${bad} is missing`);
  else if (!missingIn(bad).missing.length) problems.push(`${bad} passes: the glyph check no longer catches a character outside the subset`);
}
if (problems.length) { console.error(problems.map((p) => '  x ' + p).join('\n')); process.exit(1); }
console.log(`Fonts: ${checked} pages use only characters their Inter subset holds; ${[...Object.values(subsets)].map((s) => `${s.file.split('/').pop()} ${(readFileSync(join(root, s.file)).length / 1024).toFixed(1)} KB, ${s.cmap.size} characters`).join('; ')}; features kept; known-bad page fails`);
