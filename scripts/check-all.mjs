#!/usr/bin/env node
/* npm run check (round 126): every check:* script of package.json, side by side. None of them writes a file (each reads the
   sources and the committed output and compares), so none waits on another; one after another they took about 3.2 minutes,
   most of it three CPU-heavy contrast sweeps. A pool as wide as the machine runs them, the slow ones first; each check's
   output is printed whole under its name as it finishes, then a summary. Exits 1 if any check failed, naming each.
   Every check still runs on its own: npm run check:accent and the others are unchanged.
     node scripts/check-all.mjs [name ...]   (only those checks, e.g. accent charts; S4_JOBS sets how many at once) */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import os from 'node:os';
import { run } from '../tests/pool.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const scripts = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts;
const all = Object.keys(scripts).filter((k) => k.startsWith('check:')).map((k) => k.slice(6));
const asked = process.argv.slice(2);
for (const a of asked) if (!all.includes(a)) { console.error(`check-all: no script check:${a} in package.json`); process.exit(2); }
const names = asked.length ? all.filter((n) => asked.includes(n)) : all;
/* the long ones start first, so the short ones fill in around them (seconds on a four-core machine, round 126) */
const SLOW = ['accent', 'charts', 'glass', 'bundle'];
const order = [...SLOW.filter((n) => names.includes(n)), ...names.filter((n) => !SLOW.includes(n))];
const jobs = Math.max(1, +process.env.S4_JOBS || (os.availableParallelism ? os.availableParallelism() : os.cpus().length));

/* a check:* script is "node <file> [args]": run it with this node, no npm in between; anything else goes through a shell */
const command = (n) => {
  const m = scripts['check:' + n].match(/^node ([^\s&|;<>]+)((?: [^\s&|;<>'"]+)*)$/);
  return m ? [process.execPath, [m[1], ...m[2].split(' ').filter(Boolean)]] : ['sh', ['-c', scripts['check:' + n]]];
};

const start = Date.now(), results = {};
let next = 0;
await Promise.all(Array.from({ length: Math.min(jobs, order.length) }, async () => {
  while (next < order.length) {
    const n = order[next++], t = Date.now(), [cmd, args] = command(n);
    const r = await run(cmd, args, { cwd: root, timeout: 15 * 60000 });
    results[n] = { ok: r.status === 0, s: (Date.now() - t) / 1000 };
    const body = (r.stdout + r.stderr + (r.error ? String(r.error) + '\n' : '') + (r.signal ? `killed by ${r.signal}\n` : '')).trimEnd();
    process.stdout.write(`\n== check:${n} ${results[n].ok ? 'ok' : 'FAILED'} (${results[n].s.toFixed(1)}s)\n${body ? body + '\n' : ''}`);
  }
}));
const failed = names.filter((n) => !results[n].ok);
console.log(`\n${names.length - failed.length} of ${names.length} checks passed in ${((Date.now() - start) / 1000).toFixed(1)}s (${Math.min(jobs, order.length)} at once): ${names.map((n) => `${n} ${results[n].s.toFixed(1)}s${results[n].ok ? '' : ' FAILED'}`).join(', ')}`);
if (failed.length) { console.error(`Failed: ${failed.map((n) => 'check:' + n).join(', ')} (run one alone with npm run check:<name>)`); process.exit(1); }
