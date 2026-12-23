#!/usr/bin/env node
/* Test builds (round 125, GitHub #26; built again by five fresh sessions in round 141, GitHub #40): five apps made from the
   packaged skill alone (each in an empty folder beside the unzipped skill), kept as evals in skill/orion/evals/builds/<app>/
   (the app's own files and the builder's LOG.md; the Orion files it had copied are left out, and the skill folder `evals/`
   is left out of the package).
   Each is put together the way its session had it, the app's files beside today's skill assets (a brand file is written
   again from its own first line, as "regenerate after updating Orion" says), and the page checker runs on every page of
   it, twice (round 141):
     as built          390 dark and 1280 light (the checker's own two views)
     the other theme   390 light and 1280 dark: a copy whose root is held on the theme the device does not ask for
                       (data-theme, the attribute a person's theme choice writes), so every page is checked in both
                       themes at both widths
   Every build must stay checker-clean, so a change to Orion that breaks an app made the documented way fails here.
   Usage: node tests/builds.mjs [app …] [--report]   (--report prints everything and never fails: for grading a new build) */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, rmSync, cpSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { pool } from './pool.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const skill = join(root, 'skill/orion'), src = join(skill, 'evals/builds'), out = join(root, 'tests/out/builds');
const args = process.argv.slice(2), report = args.includes('--report');
const only = args.filter((a) => !a.startsWith('--'));
const apps = readdirSync(src).filter((d) => statSync(join(src, d)).isDirectory() && (!only.length || only.includes(d))).sort();
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });

/* the other theme: held on the root from the first script, and put back whenever the app's own theme code takes it off
   (S4.theme.restore with mode "system" removes the attribute) */
const OTHER = '<script>/* tests/builds.mjs: the theme the device does not ask for */(function (d) { var m = matchMedia("(prefers-color-scheme: dark)").matches ? "light" : "dark"; function hold() { if (d.dataset.theme !== m) d.dataset.theme = m; } hold(); new MutationObserver(hold).observe(d, { attributes: true, attributeFilter: ["data-theme"] }); })(document.documentElement);</script>';

const tasks = [], labels = [];
for (const app of apps) {
  const dir = join(out, app);
  cpSync(join(skill, 'assets'), dir, { recursive: true });
  cpSync(join(src, app), dir, { recursive: true });   /* the app's own files win over an asset of the same name */
  rmSync(join(dir, 'LOG.md'), { force: true });
  const brand = join(dir, 'brand.css');
  if (existsSync(brand)) {
    const m = readFileSync(brand, 'utf8').match(/^\/\* Orion brand: (#[0-9a-f]{6}), variant ([a-z]+), ([a-z]+) surfaces/i);
    if (m) {
      const a = ['--seed', m[1], '--out', brand];
      if (m[2] !== 'auto') a.push('--variant', m[2]);
      if (m[3] !== 'neutral') a.push('--surfaces', m[3]);
      spawnSync(process.execPath, [join(skill, 'scripts/brand.mjs'), ...a], { encoding: 'utf8' });
    }
  }
  const pages = readdirSync(join(src, app)).filter((f) => /\.html$/.test(f)).sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b)));
  const other = dir + '~other-theme';
  cpSync(dir, other, { recursive: true });
  for (const p of pages) {
    const f = join(other, p), html = readFileSync(f, 'utf8');
    if (!/<meta charset[^>]*>/i.test(html)) throw new Error(`${app}/${p}: no <meta charset> to put the theme script after`);
    writeFileSync(f, html.replace(/<meta charset[^>]*>/i, (m) => m + '\n' + OTHER));
  }
  for (const [where, name] of [[dir, 'as built: 390 dark, 1280 light'], [other, 'other theme: 390 light, 1280 dark']]) {
    tasks.push([process.execPath, [join(skill, 'scripts/check.mjs'), ...pages.map((p) => join(where, p)), '--out', join(where, 's4-check')], { timeout: 900000 }]);
    labels.push(`${app} (${pages.length} page${pages.length > 1 ? 's' : ''}, ${name})`);
  }
}

const results = await pool(tasks);
let failed = 0;
results.forEach((r, i) => {
  const ok = r.status === 0;
  if (!ok) failed++;
  console.log(`\n=== ${labels[i]}: ${ok ? 'clean' : 'FAILS'} (exit ${r.status}${r.signal ? ', ' + r.signal : ''})`);
  console.log(((r.stdout || '') + (r.stderr || '')).trim());
});
console.log(`\n${results.length - failed} of ${results.length} runs checker-clean (${apps.length} builds, each in both themes at 390 and 1280)`);
process.exit(report || !failed ? 0 : 1);
