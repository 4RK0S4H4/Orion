#!/usr/bin/env node
/* Stress runs (issue #30): one check, run again and again in one engine, so a race shows as a rate, not a rare red CI run.
   Prints every run's result and what the page heard, and a count at the end. Runs no part of the normal suites; CI runs it
   only when asked (a temporary job, or by hand). Exit code 1 when any run fails.
     node tests/stress.mjs --what=slider --browser=webkit [--runs=20]   the fast drag across a slider's stops (decision 0096)
     node tests/stress.mjs --what=rail --browser=firefox [--runs=20]    the rail's mid-motion pictures on the themes page
     node tests/stress.mjs --what=twice --browser=webkit [--runs=20]    the held slider's value bubble and its row (decision 0093)
     node tests/stress.mjs --what=clicks --browser=firefox --parallel=4 [--own]   30 menu clicks a run, several pages at once; each
       click must reach the page whole (down, up, click) and open its menu. --own: each page in a browser of its own (round 136) */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import { sliderAudit } from '../skill/orion/scripts/slider.mjs';
import { midMotion, MOVES, launchOptions } from '../skill/orion/scripts/midmotion.mjs';
import { ready, arm } from '../skill/orion/scripts/quiet.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.split('=')[1] : d; };
const OWN = process.argv.includes('--own'), WHAT = arg('what', 'slider'), BROWSER = arg('browser', 'chromium'), RUNS = +arg('runs', 20), AT_ONCE = +arg('parallel', 1), JANK = +arg('jank', 0);   /* --parallel=4: four runs side by side, loaded like the suite's four workers */
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer((req, res) => {
  const file = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;

const JOBS = {
  /* the fast drag alone: S4_SLIDER_DEBUG makes slider.mjs print what the page heard on every run, not only on a failure */
  slider: { page: 'components/slider/slider.html', view: { viewport: { width: 390, height: 844 }, colorScheme: 'dark' }, run: async (p) => (await sliderAudit(p)).filter((x) => /lags a fast drag|bubble lags|fill leads/.test(x)) },
  twice: { page: 'components/slider/slider.html', view: { viewport: { width: 390, height: 844 }, colorScheme: 'dark' }, run: async (p) => (await sliderAudit(p)).filter((x) => /\(twice\)|rolls while/.test(x)) },
  /* the rail's motion and back on the page where Firefox once reported a snap at 0% (CI 2026-12-16), as the suite runs it */
  rail: { page: 'components/base/themes.html', view: { viewport: { width: 1280, height: 800 }, colorScheme: 'light' }, run: async (p) => { await p.mouse.move(1, 1); return midMotion(p, { moves: MOVES.filter((m) => m.kind === 'rail') }); } },
  /* round 145: the snaps Chromium reported at 0% on some runs of an unchanged commit (CI 2026-12-23) */
  fab: { page: 'components/fab/fab.html', view: { viewport: { width: 1280, height: 800 }, colorScheme: 'light' }, run: async (p) => { await p.mouse.move(1, 1); return midMotion(p, { moves: MOVES.filter((m) => m.kind === 'FAB') }); } },
  menu: { page: 'components/desktop/desktop.html', view: { viewport: { width: 390, height: 844 }, colorScheme: 'dark' }, run: async (p) => { await p.mouse.move(1, 1); return midMotion(p, { moves: MOVES.filter((m) => m.kind === 'menu') }); } },
  /* round 136: the Firefox suite's "menu not shown" (the page heard pointerdown, mousedown and focus, never the mouseup) */
  clicks: { page: 'components/menu/menu.html', view: { viewport: { width: 1280, height: 800 }, colorScheme: 'light' }, run: async (p) => {
    await p.evaluate(() => {
      window.__ev = [];
      for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'pointercancel', 'dragstart']) document.addEventListener(t, () => window.__ev.push(t), true);
      for (const t of ['blur', 'focus']) window.addEventListener(t, (e) => { if (e.target === window) window.__ev.push('window ' + t); });
    });
    const out = [], ids = ['m-sort', 'm-actions', 'm-more'];
    for (let k = 0; k < 30; k++) {
      const id = ids[k % 3];
      await p.evaluate(() => { window.__ev = []; });
      await p.click(`[data-menu="${id}"]`, { timeout: 10000 });
      const r = await p.evaluate(async (id) => { const m = document.getElementById(id); for (let n = 0; n < 120 && !m.matches(':popover-open'); n++) await new Promise((f) => setTimeout(f, 16)); return { open: m.matches(':popover-open'), ev: window.__ev.join(' '), focused: document.hasFocus() }; }, id);
      if (!r.open) out.push(`click ${k + 1} on "${id}": the menu did not open; the page heard: ${r.ev || 'nothing'}; has focus ${r.focused}`);
      await p.keyboard.press('Escape');
      await p.evaluate(async () => { for (let n = 0; n < 120 && [...document.querySelectorAll('.s4-menu')].some((m) => m.matches(':popover-open') || m._s4closing); n++) await new Promise((f) => setTimeout(f, 16)); });
    }
    return out;
  } },
};
const job = JOBS[WHAT];
if (!job) { console.error(`--what=${WHAT}: use ${Object.keys(JOBS).join(', ')}`); process.exit(2); }
if (WHAT === 'slider') process.env.S4_SLIDER_DEBUG = '1';
if (WHAT === 'rail') process.env.S4_MID_DEBUG = '1';

const shared = OWN ? null : await pw[BROWSER].launch(launchOptions(BROWSER));
let bad = 0;
console.log(`stress: ${WHAT} in ${BROWSER}, ${RUNS} runs of ${job.page}, ${AT_ONCE} at a time${OWN ? ', each in a browser of its own' : ', all in one browser'}`);
let next = 1;
const one = async (i, browser) => {
  const ctx = await browser.newContext({ ...job.view, hasTouch: false, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const t0 = Date.now();
  let res;
  if (JANK) await p.addInitScript((ms) => { const f = () => { if (window.__s4arm) { const n = performance.now() + Math.random() * ms; while (performance.now() < n); } requestAnimationFrame(f); }; requestAnimationFrame(f); }, JANK);
  try { await arm(p); await p.goto(`${ORIGIN}/${job.page}`, { waitUntil: 'load' }); await ready(p); res = await job.run(p); }
  catch (e) { res = ['could not run: ' + String(e.message).split('\n')[0]]; }
  if (res.length) bad++;
  console.log(`run ${i}: ${res.length ? 'FAIL' : 'ok'} (${Date.now() - t0}ms)${res.map((x) => '\n    ' + x).join('')}`);
  await ctx.close();
};
await Promise.all(Array.from({ length: AT_ONCE }, async () => { const b = shared || await pw[BROWSER].launch(launchOptions(BROWSER)); while (next <= RUNS) await one(next++, b); if (!shared) await b.close(); }));
if (shared) await shared.close(); server.close();
console.log(`stress: ${WHAT} in ${BROWSER}: ${bad} of ${RUNS} runs failed`);
process.exit(bad ? 1 : 0);
