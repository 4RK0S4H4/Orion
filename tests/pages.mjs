#!/usr/bin/env node
/* npm run test:pages (issue #30): the page checker on every template, the showcase, the hubs and the examples, two pages at a
   time (tests/pool.mjs) instead of one after another. Each page is checked exactly as `check.mjs page.html --out dir` checks it;
   the reports print in the order the pages were given, and the run fails when any page has an error.
     node tests/pages.mjs page.html [more.html ...] [--out dir]   (S4_JOBS sets how many at once; default 2) */
import { fileURLToPath } from 'node:url';
import { pool } from './pool.mjs';

const argv = process.argv.slice(2), o = argv.indexOf('--out'), out = o >= 0 ? argv.splice(o, 2)[1] : 'tests/out/pages';
const pages = argv.filter((a) => !a.startsWith('--'));
if (!pages.length) { console.error('Usage: node tests/pages.mjs page.html [more.html ...] [--out dir]'); process.exit(2); }
const checker = fileURLToPath(new URL('../skill/orion/scripts/check.mjs', import.meta.url));
const t0 = Date.now();
const results = await pool(pages.map((p) => [process.execPath, [checker, p, '--out', out], { timeout: 600000 }]), +process.env.S4_JOBS || 2);
let failed = 0;
results.forEach((r, i) => {
  process.stdout.write(r.stdout); if (r.stderr) process.stderr.write(r.stderr);
  if (r.status !== 0) { failed++; if (r.status == null) console.log(`\n${pages[i]}\n  ✗ the page checker did not finish (${r.signal || (r.error && r.error.message) || 'no exit code'})`); }
});
console.log(`\ntest:pages: ${pages.length} pages, ${failed} with errors (${Math.round((Date.now() - t0) / 1000)}s)`);
process.exitCode = failed ? 1 : 0;   /* not exit(): a long report is still on its way to the log, and the page that failed was cut off */
