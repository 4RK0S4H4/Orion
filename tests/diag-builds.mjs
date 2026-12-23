/* TEMPORARY round 141 diagnostic (removed before publishing): what changes on the bookshop's select pages when the select opens */
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadPlaywright, launchChromium } from '../skill/orion/scripts/browser.mjs';
import { launchOptions } from '../skill/orion/scripts/midmotion.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = await loadPlaywright();
const br = await launchChromium(chromium, launchOptions('chromium', { scrollbars: true }));
const state = () => { const d = document.documentElement, c = getComputedStyle(d); return { cw: d.clientWidth, sh: d.scrollHeight, y: Math.round(scrollY), ov: c.overflowY, gut: c.scrollbarGutter, attrs: [...d.attributes].map((a) => a.name + '=' + a.value).join(' '), body: [...document.body.attributes].map((a) => a.name + '=' + a.value).join(' ') }; };
const strip = (x) => { const s = document.querySelector('main section'); const r = s.getBoundingClientRect(); return document.elementsFromPoint(x, r.top + r.height / 2).slice(0, 5).map((e) => e.tagName + '.' + (e.className && e.className.baseVal === undefined ? e.className : '') + ' ' + JSON.stringify(e.getBoundingClientRect().toJSON())); };
for (const dir of ['site', 'site~other-theme']) for (const page of ['books.html', 'book.html']) for (const v of [{ w: 1280, cs: 'light' }, { w: 390, cs: 'dark' }]) {
  const ctx = await br.newContext({ viewport: { width: v.w, height: 800 }, colorScheme: v.cs });
  const p = await ctx.newPage();
  await p.goto(pathToFileURL(join(root, 'tests/out/builds', dir, page)).href);
  await p.waitForTimeout(800);
  const el = await p.$('.s4-text-field > .s4-text-field-select');
  console.log(`\n## ${dir}/${page} ${v.w} ${v.cs}`);
  console.log(' load    ', JSON.stringify(await p.evaluate(state)));
  await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(400);
  console.log(' inview  ', JSON.stringify(await p.evaluate(state)));
  if (page === 'books.html') console.log(' strip   ', JSON.stringify(await p.evaluate(strip, v.w === 390 ? 373.5 : 1232.5)));
  await el.click(); await p.waitForTimeout(30);
  console.log(' open30  ', JSON.stringify(await p.evaluate(state)));
  await p.waitForTimeout(1200);
  console.log(' open1200', JSON.stringify(await p.evaluate(state)));
  if (page === 'books.html') console.log(' strip   ', JSON.stringify(await p.evaluate(strip, v.w === 390 ? 373.5 : 1232.5)));
  console.log(' menu    ', JSON.stringify(await p.evaluate(() => { const m = document.querySelector('[id^=s4-select-]'); const c = getComputedStyle(m); return { pos: c.position, r: m.getBoundingClientRect().toJSON(), open: m.matches(':popover-open'), modal: m.matches(':modal'), tag: m.tagName, attrs: [...m.attributes].map((a) => a.name + '=' + a.value).join(' ') }; })));
  await p.keyboard.press('Escape'); await p.waitForTimeout(1200);
  console.log(' closed  ', JSON.stringify(await p.evaluate(state)));
  await ctx.close();
}
await br.close();
