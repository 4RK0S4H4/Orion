#!/usr/bin/env node
/* One clipboard helper (decision 0073, QA pass 1, issue 74): `S4.util.copy(text, opts)` in components/core/core.js is the
   only code that may call `clipboard.writeText`. A bare call is an uncaught rejection when the browser refuses (headless
   Chromium, an insecure origin, an iframe, Safari without a gesture) and usually shows "Copied" anyway; the helper never
   rejects and says what happened. Scans every shipped source: components (not generated bundles), templates, demo, examples,
   the skill's scripts. Labs in explore/ are not part of the system.
   Usage: node scripts/check-clipboard.mjs [file ...]   (without files: the whole repo; part of npm run check; exit 1 on a hit) */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['node_modules', 'out', 'dist', 'explore', 'docs', 'history', '.git', '.claude', 'fixtures']);
const GENERATED = /(^|\/)orion([.-][a-z]+)*(\.min)?\.js$|(^|\/)icons[\w.-]*\.js$|skill\/orion\/(assets|templates)\//;
/* a call on the clipboard itself: navigator.clipboard.writeText(…), clipboard?.writeText, clipboard['writeText'] (GitHub #13:
   any other object's .writeText, such as a spreadsheet library's XML writer, is not the clipboard) */
export const WRITE = /\bclipboard\s*(?:\?\.|\.)\s*write(?:Text)?\s*(?:\?\.\s*)?\(|\bclipboard\s*(?:\?\.)?\[\s*['"]write(?:Text)?['"]\s*\]\s*(?:\?\.\s*)?\(/;   /* decision 0099: clipboard.write (a ClipboardItem) too */

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { if (!SKIP_DIRS.has(name)) walk(p, out); }
    else if (/\.(js|mjs|html)$/.test(name)) out.push(p);
  }
  return out;
}
/* The helper's own call carries this marker and is exempt, once per file, so a second marked call still fails (the page
   checker reads it too). The legal-comment form, /*! s4-clipboard-helper *\/, survives a minifier (GitHub #13); the old
   form still counts. The one call exempt is the call nearest the first marker, so it works on one minified line too. */
export const MARKER = '/* s4-clipboard-helper */';
export const MARKERS = /\/\*!?\s*s4-clipboard-helper\s*\*\//;
export function scan(text, file) {
  /* comments blanked to spaces (lengths and line breaks kept), except whole-line // comments, so a URL in a string never hides code */
  const blank = text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|\n)([ \t]*\/\/[^\n]*)/g, (m, a, b) => a + ' '.repeat(b.length));
  const calls = [...blank.matchAll(new RegExp(WRITE.source, 'g'))].map((m) => m.index);
  const mark = text.search(MARKERS);
  let exempt = -1;
  if (mark >= 0 && calls.length) exempt = calls.reduce((best, c) => (Math.abs(c - mark) < Math.abs(best - mark) ? c : best), calls[0]);
  const lines = text.split('\n');
  return calls.filter((c) => c !== exempt).map((c) => { const n = text.slice(0, c).split('\n').length; return `${file}:${n}: ${lines[n - 1].trim().slice(0, 100)}`; });
}

const given = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const files = given.length ? given.map((f) => resolve(f)) : walk(root);
const bad = [];
for (const f of files) {
  const rel = relative(root, f).split('\\').join('/');
  if (!existsSync(f) || (!given.length && (GENERATED.test(rel) || rel.startsWith('scripts/') || rel.startsWith('tests/')))) continue;
  const hits = scan(readFileSync(f, 'utf8'), rel);
  bad.push(...hits);
}
if (bad.length) {
  console.error('Clipboard: call S4.util.copy(text, { done, fail }) (or S4.copy.write for a table) instead of clipboard.writeText or clipboard.write (decisions 0073, 0099); it never rejects and says what happened:\n  ' + bad.join('\n  '));
  process.exit(1);
}
console.log(`Clipboard: no direct writeText outside S4.util.copy (${files.length} files scanned).`);
