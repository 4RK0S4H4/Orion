#!/usr/bin/env node
/* Test builds (round 125, GitHub #26): five apps built from the packaged skill alone (each in an empty folder beside the unzipped skill), kept as evals in
   skill/orion/evals/builds/<app>/ (the app's own files only; the skill folder `evals/` is left out of the package).
   Each is put together the way its session had it, the app's files beside today's skill assets (a brand file is written
   again from its own first line, as "regenerate after updating Orion" says), and the page checker runs on it: 390 dark,
   1280 light, every view. Every build must stay checker-clean, so a change to Orion that breaks an app made the
   documented way fails here.
   Usage: node tests/builds.mjs [app …] [--report]   (--report prints everything and never fails: for grading a new build) */
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync, mkdirSync, rmSync, cpSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const skill = join(root, 'skill/orion'), src = join(skill, 'evals/builds'), out = join(root, 'tests/out/builds');
const args = process.argv.slice(2), report = args.includes('--report');
const only = args.filter((a) => !a.startsWith('--'));
const apps = readdirSync(src).filter((d) => statSync(join(src, d)).isDirectory() && (!only.length || only.includes(d))).sort();
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });

let failed = 0;
for (const app of apps) {
  const dir = join(out, app);
  cpSync(join(skill, 'assets'), dir, { recursive: true });
  cpSync(join(src, app), dir, { recursive: true });   /* the app's own files win over an asset of the same name */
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
  const r = spawnSync(process.execPath, [join(skill, 'scripts/check.mjs'), join(dir, 'index.html'), '--out', join(dir, 's4-check')], { encoding: 'utf8', timeout: 900000 });
  const text = (r.stdout || '') + (r.stderr || '');
  const ok = r.status === 0;
  if (!ok) failed++;
  console.log(`\n=== ${app}: ${ok ? 'clean' : 'FAILS'} (exit ${r.status})`);
  console.log(text.trim());
}
console.log(`\n${apps.length - failed} of ${apps.length} builds checker-clean`);
process.exit(report || !failed ? 0 : 1);
