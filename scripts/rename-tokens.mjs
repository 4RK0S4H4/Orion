#!/usr/bin/env node
/* One prefix for every token (round 158, decision 0151 part 5; not done yet): --md-sys-* and --md-ref-* become --s4-*.
     node scripts/rename-tokens.mjs            what it would cost: each stylesheet against its budget, renamed, and with the old names as aliases
     node scripts/rename-tokens.mjs --write    does it in the working tree: the token sources, every file that names one, and 191 renames in
                                               migrations/3.0.0.json, which upgrade.mjs applies to apps. Then npm run build (twice) and npm run check
     node scripts/rename-tokens.mjs --compat   prints the aliases as a stylesheet of their own
   It finds the old names itself and leaves the records alone (releases, history, decisions, reviews, older migrations, the CHANGELOG), so after a
   merge it is run again: files that already say --s4- are left as they are. Generated files are the build's: commit them on their own.
   No name meets one that exists (checked on every run). No dependencies. */
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { FULL_BUDGET, APP_BUDGET, SITE_BUDGET, TOKENS_BUDGET } from './budgets.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), read = (f) => readFileSync(join(root, f), 'utf8'), WRITE = process.argv.includes('--write');
const NEW = (n) => n.replace(/^--md-(?:sys|ref)-/, '--s4-');
const css = read('components/orion.css'), old = [...new Set(css.match(/--md-(?:sys|ref)-[a-z0-9-]+(?=\s*:)/g) || [])].sort(), have = new Set(css.match(/--s4-[a-z0-9-]+/g));
const meet = old.filter((n) => have.has(NEW(n))); if (meet.length) { console.error('names that exist already: ' + meet.join(', ')); process.exit(1); }
/* where a mode, a dial or an accent gives tokens other values, the aliases have to be said again, or a dark region would read the page's */
const REGIONS = ':where(:root,[data-theme],[data-gray],[data-accent],[data-surfaces],[data-contrast],[data-scale],[data-energy],[data-headings],[data-density],[data-corners],[data-page],[data-type-display],[data-type-text])';
const aliases = (at) => `@layer s4.tokens{${at}{${old.map((n) => `${n}:var(${NEW(n)})`).join(';')}}}`;
if (process.argv.includes('--compat')) { console.log(aliases(REGIONS)); process.exit(0); }

if (!WRITE) {
  const gz = (t) => gzipSync(t, { level: 9 }).length, to = (t) => t.replace(/--md-(?:sys|ref)-/g, '--s4-');
  if (!old.length) { console.log('Every token is --s4- already.'); process.exit(0); }
  console.log(`${old.length} names. Bytes of room under each budget (gzip):\n`);
  for (const [name, f, kb] of [['full css', 'orion.min.css', FULL_BUDGET.css], ['core css', 'orion.core.min.css', APP_BUDGET.core.css], ['site css', 'orion.site.min.css', SITE_BUDGET.css], ['tokens css', 'orion.tokens.min.css', TOKENS_BUDGET.css], ['full js', 'orion.min.js', FULL_BUDGET.js], ['core js', 'orion.core.min.js', APP_BUDGET.core.js], ['site js', 'orion.site.min.js', SITE_BUDGET.js]]) {
    const t = read('components/' + f), room = (x) => String(Math.floor(kb * 1024) - gz(x)).padStart(6);
    console.log(`  ${name.padEnd(11)} now ${room(t)}   renamed ${room(to(t))}${/css/.test(name) ? `   with aliases on :root ${room(to(t) + aliases(':root'))}   and in every region ${room(to(t) + aliases(REGIONS))}` : ''}`);
  }
  console.log(`\n  the aliases as a file of their own: ${gz(aliases(REGIONS))} bytes`); process.exit(0);
}

const KEEP = /^(releases|docs\/(history|decisions|reviews|issues)|LICENSES)\/|^CHANGELOG\.md$|^migrations\/|^skill\/(orion\/migrations|dist)\/|^scripts\/rename-tokens\.mjs$|\.vendor\.js$|^tests\/fixtures\/(upgrade\/|bad-spring-token\.js)|^skill\/orion\/evals\//;
const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0').filter((f) => /\.(css|html|m?js|ts|json|md|yml)$/.test(f) && !KEEP.test(f));
/* a line about the known-bad spring picker keeps its old name: that is what makes it bad */
const swap = (text) => text.split('\n').map((l) => (/resolves to --md-sys-motion-spring-follow/.test(l) ? l : one(l))).join('\n'), one = (t) => t.replace(/--md-(?:sys|ref)-/g, '--s4-').replace(/\bmd\.(?:sys|ref)\./g, 's4.').replace(/--\(md-sys\|s4\)-/g, '--s4-').replace(/--\(\?:s4\|md\)-/g, '--(?:s4)-');
const isObject = (x) => x && typeof x === 'object' && !Array.isArray(x);
const merge = (a, b, path) => { for (const [k, v] of Object.entries(b)) if (!(k in a)) a[k] = v; else if (isObject(a[k]) && isObject(v)) merge(a[k], v, path + '.' + k); else if (JSON.stringify(a[k]) !== JSON.stringify(v)) throw new Error(`${path}.${k} is there twice`); return a; };
let n = 0;
for (const f of files) {
  const t = read(f); let out = swap(t);
  if (/^tokens\/src\/.*\.json$/.test(f)) {
    const j = JSON.parse(out); if (j.md) { const { md, s4 = {}, ...rest } = j; for (const part of Object.values(md)) merge(s4, part, 's4'); out = JSON.stringify({ ...rest, s4 }, null, 2) + '\n'; }
  }
  if (out !== t) { writeFileSync(join(root, f), out); n++; }
}
const path = 'migrations/3.0.0.json', m = JSON.parse(read(path)), known = new Set(m.renames.map((r) => r.from));
for (const from of old) if (!known.has(from)) m.renames.push({ kind: 'token', from, to: NEW(from), alias: true, decision: '0151' });
writeFileSync(join(root, path), JSON.stringify(m, null, 1) + '\n');
console.log(`${n} files and ${path}. Now: npm run build, npm run build, npm run check.`);
