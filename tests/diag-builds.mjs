/* TEMPORARY round 141 diagnostic (removed before publishing): the bookshop's select pages after a full-page screenshot */
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadPlaywright, launchChromium } from '../skill/orion/scripts/browser.mjs';
import { launchOptions } from '../skill/orion/scripts/midmotion.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = await loadPlaywright();
const bars = await launchChromium(chromium, launchOptions('chromium', { scrollbars: true }));
const plain = await launchChromium(chromium, launchOptions('chromium'));
const cw = () => document.documentElement.clientWidth + ' / bar ' + Math.round(document.querySelector('.s4-site-bar').getBoundingClientRect().width);
const at = ([x, y]) => document.elementsFromPoint(x, y).slice(0, 6).map((e) => { const r = e.getBoundingClientRect(); return e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : '') + ` [${r.left.toFixed(2)},${r.top.toFixed(2)} ${r.width.toFixed(2)}x${r.height.toFixed(2)}]`; });
for (const page of ['books.html', 'book.html']) {
  const ctx = await bars.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' });
  const p = await ctx.newPage();
  await p.goto(pathToFileURL(join(root, 'tests/out/builds/site', page)).href); await p.waitForTimeout(800);
  console.log(`\n## ${page} 1280 bars: load ${await p.evaluate(cw)}`);
  await p.screenshot({ path: '/tmp/x.png', fullPage: true });
  console.log(` after full-page screenshot ${await p.evaluate(cw)}`);
  await p.waitForTimeout(500);
  console.log(` 500ms later ${await p.evaluate(cw)}`);
  const el = await p.$('.s4-text-field > .s4-text-field-select');
  await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
  console.log(` in view ${await p.evaluate(cw)}`);
  await el.click(); await p.waitForTimeout(30);
  console.log(` open +30ms ${await p.evaluate(cw)}`);
  await ctx.close();
}
for (const [dir, cs] of [['site~other-theme', 'dark'], ['site', 'dark']]) {
  const ctx = await plain.newContext({ viewport: { width: 390, height: 844 }, colorScheme: cs, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto(pathToFileURL(join(root, 'tests/out/builds', dir, 'books.html')).href); await p.waitForTimeout(800);
  const el = await p.$('.s4-text-field > .s4-text-field-select');
  await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
  console.log(`\n## ${dir}/books.html 390: scrollY ${await p.evaluate(() => scrollY)}; at 373.5,700 before: ${JSON.stringify(await p.evaluate(at, [373.5, 700]))}`);
  await el.click(); await p.waitForTimeout(1500);
  console.log(` open: scrollY ${await p.evaluate(() => scrollY)}; at 373.5,700: ${JSON.stringify(await p.evaluate(at, [373.5, 700]))}`);
  console.log(` 1px column 372-375 x 636-769, shelf cards: ${JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > 372 && r.right < 376 && r.bottom > 636 && r.top < 769; }).slice(0, 12).map((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return e.tagName.toLowerCase() + '.' + (typeof e.className === 'string' ? e.className.trim().split(/\s+/).join('.') : '') + ` r=${r.right.toFixed(3)} y=${r.top.toFixed(1)}..${r.bottom.toFixed(1)} bg=${c.backgroundColor} outline=${c.outlineStyle} bs=${c.boxShadow} filter=${c.filter} op=${c.opacity}`; })))}`);
  await ctx.close();
}
await bars.close(); await plain.close();
