#!/usr/bin/env node
/* Self-test for sharding (round 0084): the shards of tests/suite.mjs (--shard=i/n) together run exactly the whole suite, every unit
   of work once, none missing and none twice, for each browser set CI uses. Runs no browser (--list).
     node tests/shard.mjs [n ...]   (default: the shard counts the workflow uses, 4 for each engine; round 0120) */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const list = (...a) => execFileSync(process.execPath, [fileURLToPath(new URL(a[0] === 'reach' ? './reach.mjs' : './suite.mjs', import.meta.url)), '--list', ...a.slice(a[0] === 'reach' ? 1 : 0)], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(Boolean);
let bad = 0;
const cases = [['--browser=chromium', 4], ['--browser=chromium', 7], ['--browser=webkit', 4], ['--browser=firefox', 4], ['--browser=webkit', 4, '--dials-only'], ['--browser=webkit', 4, 'reach'], ['--browser=firefox', 4, 'reach'], ['--browser=firefox', 2, 'reach']];
for (const [browser, n, extra] of cases) {
  const args = extra === 'reach' ? ['reach', browser] : [browser, ...(extra ? [extra] : [])];
  const all = list(...args);
  const seen = new Map(), sizes = [];
  for (let i = 1; i <= n; i++) { const mine = list(...args, `--shard=${i}/${n}`); sizes.push(mine.length); for (const l of mine) seen.set(l, (seen.get(l) || 0) + 1); }
  const dup = [...seen].filter(([, c]) => c > 1).map(([l]) => l), gap = all.filter((l) => !seen.has(l)), extra2 = [...seen.keys()].filter((l) => !all.includes(l));
  const spread = Math.max(...sizes) - Math.min(...sizes);
  const ok = !dup.length && !gap.length && !extra2.length && all.length === new Set(all).size && all.length > 0 && spread <= 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${browser}${extra ? ' ' + extra : ''} in ${n}: ${all.length} units, shards of ${sizes.join(', ')}`);
  if (!ok) { bad++; for (const [t, l] of [['twice', dup], ['missing', gap], ['not in the full list', extra2]]) if (l.length) console.log(`  ${t}: ${l.slice(0, 5).join(' | ')}`); }
}
process.exit(bad ? 1 : 0);
