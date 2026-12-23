/* TEMPORARY round 141 diagnostic (removed before publishing): the select's late edge, with and without device-pixel placement */
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadPlaywright, launchChromium } from '../skill/orion/scripts/browser.mjs';
import { launchOptions, midMotion, MOVES } from '../skill/orion/scripts/midmotion.mjs';
import { arm, quiet } from '../skill/orion/scripts/quiet.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = await loadPlaywright();
const bars = await launchChromium(chromium, launchOptions('chromium', { scrollbars: true }));
const plain = await launchChromium(chromium, launchOptions('chromium'));
const moves = MOVES.filter((m) => m.kind === 'select');
const VIEWS = [
  { name: '390 (light in the copy)', b: plain, o: { viewport: { width: 390, height: 844 }, colorScheme: 'dark', isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
  { name: '1280 (dark in the copy)', b: bars, o: { viewport: { width: 1280, height: 800 }, colorScheme: 'light', deviceScaleFactor: 1 } },
];
for (const dir of ['site~other-theme', 'site']) for (const v of VIEWS) for (const round of [false, true]) {
  const ctx = await v.b.newContext(v.o); const p = await ctx.newPage(); await arm(p);
  await p.goto(pathToFileURL(join(root, 'tests/out/builds', dir, 'books.html')).href, { waitUntil: 'load' }); await quiet(p);
  if (round) await p.evaluate(() => { const pos = S4.position; S4.position = function (popup) { const r = pos.apply(this, arguments), d = devicePixelRatio, q = (x) => Math.round(parseFloat(x) * d) / d + 'px'; popup.style.left = q(popup.style.left); popup.style.top = q(popup.style.top); if (popup.style.minWidth) popup.style.minWidth = Math.ceil(parseFloat(popup.style.minWidth) * d) / d + 'px'; return r; }; });
  const out = await midMotion(p, { moves });
  const where = await p.evaluate(() => { const m = document.querySelector('[id^=s4-select-]'); return m ? m.style.left + ' ' + m.style.top + ' ' + m.style.minWidth : ''; });
  console.log(`${dir} ${v.name} ${round ? 'device-pixel placement' : 'as is'}: ${out.length ? out.join(' || ') : 'clean'} [menu ${where}]`);
  await ctx.close();
}
await bars.close(); await plain.close();
