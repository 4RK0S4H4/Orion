#!/usr/bin/env node
/* The mid-motion check holds a motion at the press, before the page draws anything (issue 227). The rail of the desktop template
   is folded and unfolded on a machine that loses time in five places.
     held      the check as it is reports nothing, in every engine
     not held  a copy of the check without its hold at the press reports a snap in Chromium with each fade's clock put forward,
               so this test can fail. That clock is imitated: no real engine has shown it here. Firefox and WebKit only say what they found
   And two pages checked side by side, as the suite's workers do, keep what they saw apart (issue 229):
     tooltip   a tooltip that rose under a resting pointer just before the press is no snap, whatever another page's check does meanwhile
     covered   a switch that does go at once is still a snap when the other page shows a tooltip in the same place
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
const SLOW = ['after the click', 'before the page hears the click', 'as the page has heard it', 'in every frame', 'between the press and the check\'s next question'];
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
  }, { emulate: name === 'chromium' && slow < 4, slow });
  if (slow === 4) { const ask = p.evaluate.bind(p); p.evaluate = async (f, x) => { if (typeof f === 'function' && f.name === 'collect') await new Promise((r) => setTimeout(r, 200)); return ask(f, x); }; }
  await p.mouse.move(1, 1); const out = await check.midMotion(p, { moves: check.MOVES.filter((m) => m.kind === 'rail') });
  await ctx.close(); return out.map((x) => x.slice(0, 700));
}
const list = (x) => x.map((l) => '\n   ' + l).join('') || ' nothing';
const held = [], bareSays = [];
for (let i = 0; i < SLOW.length; i++) { held.push(...(await run(now, i)).map((x) => `${SLOW[i]}: ${x}`)); bareSays.push(...(await run(without, i)).map((x) => `${SLOW[i]}: ${x}`)); }

/* a rail item beside a switch, pressed with its tooltip up. Another page's whole check runs between this one's last picture and its report */
async function beside({ snap }) {
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' }), p = await ctx.newPage(); await arm(p); await p.goto(`http://127.0.0.1:${server.address().port}/components/base/themes.html`); await ready(p); await p.mouse.move(1, 1); return p; };
  const p = await open(), q = await open(), item = '.s4-nav-rail .s4-nav-item[href="#bills"]', moves = [{ kind: 'nav item', open: item, back: 'none' }];
  const tipUp = async (page) => { const b = await page.locator(item).boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 9); await page.waitForFunction(() => { const t = document.getElementById('s4-tooltip'); return t && !t.hidden; }); };
  if (snap) { await tipUp(q); await p.evaluate(() => document.querySelector('.s4-nav-item[href="#bills"]').addEventListener('click', () => { document.querySelector('.s4-switch-track').style.visibility = 'hidden'; })); }
  const ask = p.evaluate.bind(p); let up = false, met = 0;
  p.evaluate = async (f, x) => {
    const r = await ask(f, x), n = typeof f === 'function' ? f.name : '';
    if (!snap && n === 'listen') await tipUp(p);   /* after the picture before, ahead of the press */
    if (n === 'said' && !met++) { up = await ask(() => { const t = document.getElementById('s4-tooltip'); return !!t && !t.hidden; }); await now.midMotion(q, { moves }); }
    return r;
  };
  const out = (await now.midMotion(p, { moves })).filter((x) => /nav item opening, 0%/.test(x)); await p.context().close(); await q.context().close();
  return { out, up, met };
}
const tip = await beside({ snap: false }), cover = await beside({ snap: true }), wrong = [];
if (!tip.up || !tip.met) wrong.push('tooltip: it was not up in the picture, so nothing was tested');
wrong.push(...tip.out.map((x) => `tooltip: ${x}`));
if (!cover.out.some((x) => /\(snap\) at .*s4-switch/.test(x))) wrong.push(`covered: a switch that goes at once was not reported (${cover.out.join('; ') || 'nothing'})`);
/* what the expand step presses: a button that opens something, never the rail, whose own option has the same name */
const presses = async (rel) => { const p = await browser.newPage(); await p.goto(`http://127.0.0.1:${server.address().port}/${rel}`); const got = await p.evaluate((sel) => [...document.querySelectorAll(sel)].map((e) => e.className.split(' ')[0]), now.MOVES.find((m) => m.kind === 'expand').open); await p.close(); return got; };
if ((await presses('components/base/themes.html')).length || !(await presses('components/expand/expand.html')).includes('s4-button')) wrong.push('expand: it presses a rail, or no longer presses an expander\'s button');
await browser.close(); server.close();
const snaps = bareSays.some((x) => /rail moving back, 0%.*\(snap\).*s4-tree/.test(x)), bad = held.length || wrong.length || (!snaps && name === 'chromium');
console.log(`held (${name}): ${bad ? 'FAIL' : 'pass'}\n  held at the press:${list(held)}\n  without it:${list(bareSays)}\n  two pages side by side:${wrong.length ? list(wrong) : ' each keeps its own'}`);
process.exit(bad ? 1 : 0);
