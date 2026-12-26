#!/usr/bin/env node
/* The mid-motion check holds a motion at the press, however slow the page's first frame is (issue 227). The rail of the
   desktop template is folded and unfolded with 200ms of work between the click and the first frame: its tree fades in over
   90ms, and WebKit counts a fade from the click, so unless it is held at once it has run out before it is first drawn, and the
   "0%" picture shows the tree whole (CI 2026-12-26, "rail moving back, 0%: snap").
     held      the check as it is reports nothing
     not held  a copy of the check without its hold at the press reports the snap (in WebKit, and in Chromium, whose fades are
               put where WebKit's would be; Firefox only says what it found), so this test can fail
   Usage: node tests/held.mjs [--browser=chromium|webkit|firefox] */
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, rmSync, existsSync, statSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const name = (process.argv.find((a) => a.startsWith('--browser=')) || '--browser=chromium').split('=')[1];
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), scripts = join(root, 'skill/orion/scripts');
let pw; try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const { ready, arm } = await import(pathToFileURL(join(scripts, 'quiet.mjs')));
const now = await import(pathToFileURL(join(scripts, 'midmotion.mjs')));

/* the copy without the hold, beside the original for its imports, gone again at once */
const source = readFileSync(join(scripts, 'midmotion.mjs'), 'utf8'), bare = source.replace(/new MutationObserver\(\(\) => \{(?:(?!new MutationObserver)[\s\S])*?\/\* hold at the press \*\//, '');
if (bare === source) { console.log('held: the hold at the press is not in midmotion.mjs any more'); process.exit(1); }
const copy = join(scripts, `.midmotion-bare-${process.pid}.mjs`); let without;
try { writeFileSync(copy, bare); without = await import(pathToFileURL(copy)); } finally { rmSync(copy, { force: true }); }

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => { const f = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await pw[name].launch(now.launchOptions(name));

/* where a slow machine can lose the time: once after the click, inside the click before the page's own work, inside it after, or in every frame */
const SLOW = ['after the click', 'before the page hears the click', 'as the page has heard it', 'in every frame'];
async function run(check, slow) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' }), p = await ctx.newPage(); await arm(p);
  await p.goto(`http://127.0.0.1:${server.address().port}/templates/desktop-app.html`); await ready(p);
  await p.evaluate(({ emulate, slow }) => {
    const work = (ms) => { for (const t = performance.now(); performance.now() - t < ms;) { /* a slow machine */ } };
    const c = new MessageChannel(); c.port1.onmessage = () => work(200);
    window.addEventListener('click', () => {
      if (slow === 1) work(200);
      if (slow === 3) { let n = 8; const f = () => { work(120); if (--n) requestAnimationFrame(f); }; requestAnimationFrame(f); }
    }, true);
    window.addEventListener('click', () => {
      /* Chromium starts a fade with the first frame it draws: what nobody holds is put where a late first frame has it by then */
      if (emulate) for (const a of document.getAnimations()) if (a.playState === 'running' && a.pending) a.currentTime = Math.min(200, a.effect.getComputedTiming().endTime);
      if (slow === 0) c.port2.postMessage(0);
      if (slow === 2) { document.getAnimations(); work(200); }
    });
  }, { emulate: name === 'chromium', slow });
  await p.mouse.move(1, 1); const out = await check.midMotion(p, { moves: check.MOVES.filter((m) => m.kind === 'rail') });
  await ctx.close(); return out.map((x) => x.slice(0, 700));
}
const list = (x) => x.map((l) => '\n   ' + l).join('') || ' nothing';
/* --hunt=N: the rail N times as it is and N times without the hold, on a machine kept busy, to see where a real engine loses the fade */
const hunt = +((process.argv.find((a) => a.startsWith('--hunt=')) || '').split('=')[1] || 0);
if (hunt) {
  const { spawn } = await import('node:child_process'), busy = Array.from({ length: 6 }, () => spawn(process.execPath, ['-e', 'for(;;){}']));
  for (const [how, check] of [['as it is', now], ['without the hold', without]]) { let n = 0; for (let i = 0; i < hunt; i++) for (const x of await run(check, 9)) { n++; console.log(`hunt ${how} ${i}: ${x}`); } console.log(`hunt ${how}: ${n} of ${hunt} runs said something`); }
  busy.forEach((b) => b.kill()); await browser.close(); server.close(); process.exit(0);
}
const held = [], bareSays = [];
for (let i = 0; i < SLOW.length; i++) { held.push(...(await run(now, i)).map((x) => `${SLOW[i]}: ${x}`)); bareSays.push(...(await run(without, i)).map((x) => `${SLOW[i]}: ${x}`)); }
await browser.close(); server.close();
const snaps = bareSays.some((x) => /rail moving back, 0%.*\(snap\).*s4-tree/.test(x)), bad = held.length || (!snaps && name !== 'firefox');
console.log(`held (${name}): ${bad ? 'FAIL' : 'pass'}\n  held at the press:${list(held)}\n  without it:${list(bareSays)}`);
process.exit(bad ? 1 : 0);
