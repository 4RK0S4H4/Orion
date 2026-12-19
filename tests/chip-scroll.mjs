#!/usr/bin/env node
/* Orion scrolling chip row test (round 0101). On components/chip/chip.html in Chromium:
   1. a row with data-scroll is one line that scrolls sideways with no scrollbar drawn, and the side where chips are out of
      sight fades (a mask: no shadow): at rest only its end, scrolled to the end only its start, a row that fits not at all;
   2. the keyboard reaches every chip: Tab to the last chip scrolls it fully into view, and the fade follows;
   3. right-to-left mirrors it: the row starts at the right, the fade at rest is on the left (the end), the one mask serves both directions through swapped vars;
   4. one chip set, not two kinds: with the opt-in on, single choice (one pressed, a pressed chip stays pressed), a clearable
      set, multi choice, s4-change, a disabled chip, Space and Enter, and removing an input chip (the chip collapses, the focus
      moves to a neighbour) all still work, and the fade is read again after a resize.
   Usage: node tests/chip-scroll.mjs */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import * as Q from '../skill/orion/scripts/quiet.mjs';   /* waits on the page's own state, not fixed sleeps (issue #30) */

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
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
let fails = 0;
const expect = (ok, what, got) => { console.log(`  ${ok ? 'ok' : 'FAIL'}  ${what}${ok ? '' : '  got: ' + JSON.stringify(got).slice(0, 300)}`); if (!ok) fails++; };

const browser = await pw.chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await Q.arm(p); await p.goto(ORIGIN + '/components/chip/chip.html'); await Q.ready(p);
const SET = '.s4-chip-set[data-scroll][data-select="single"]';
const read = () => p.evaluate((sel) => {
  const s = document.querySelector(sel), cs = getComputedStyle(s), r = s.getBoundingClientRect();
  return { sw: s.scrollWidth, cw: s.clientWidth, x: s.scrollLeft, a: +s.style.getPropertyValue('--_a'), z: +s.style.getPropertyValue('--_z'), mask: cs.maskImage || cs.webkitMaskImage, ox: cs.overflowX, sbw: cs.scrollbarWidth, bar: s.offsetHeight - s.clientHeight, rows: new Set([...s.children].map((c) => Math.round(c.getBoundingClientRect().top))).size, left: r.left, right: r.right };
}, SET);

console.log('1. one scrolling line with a fade where chips are out of sight');
let m = await read();
expect(m.ox === 'auto' && m.sw > m.cw + 40 && m.rows === 1, 'one line, wider than its box', m);
expect(m.sbw === 'none' && m.bar === 0, 'no scrollbar is drawn', m);
expect(m.a === 0 && m.z > 1 && /calc\(100% - 16px\)/.test(m.mask) && /\b0px\b/.test(m.mask), 'at rest only the end fades (a mask, a full 16px)', m);
await p.evaluate((sel) => { const s = document.querySelector(sel); s.scrollLeft = 9999; }, SET); await Q.quiet(p);
m = await read();
expect(m.x > 0 && m.a > 1 && m.z < 0.1, 'scrolled to the end only the start fades', m);
await p.evaluate((sel) => { const s = document.querySelector(sel); s.scrollLeft = 6; }, SET); await Q.quiet(p);
m = await read();
expect(m.a > 0 && m.a < 1 && m.z > 1, 'the fade grows with the scroll (6px in, a quarter of the step)', m);
await p.setViewportSize({ width: 1280, height: 900 }); await Q.quiet(p);
m = await read();
expect(m.sw <= m.cw + 1 && m.a <= 0.05 && m.z <= 0, 'a row that fits fades nowhere (read again after a resize)', m);
await p.setViewportSize({ width: 390, height: 844 }); await Q.quiet(p);
const shadow = await p.evaluate((sel) => { const s = document.querySelector(sel); return [getComputedStyle(s).boxShadow, getComputedStyle(s, '::after').content, getComputedStyle(s, '::before').content]; }, SET);
expect(shadow[0] === 'none' && shadow[1] === 'none' && shadow[2] === 'none', 'no shadow and no extra layer: the fade is a mask', shadow);

// a chip you can see whole is never under a fade (decision 0105): the fade is 16px, a chip's own side padding, so at every
// scroll position each chip whose box is fully in view sits clear of both fades
const readable = await p.evaluate((sel) => {
  const s = document.querySelector(sel), r = s.getBoundingClientRect(), max = s.scrollWidth - s.clientWidth, bad = [];
  for (let x = 0; x <= max; x += 5) {
    s.scrollLeft = x; s.dispatchEvent(new Event('scroll'));
    const a = parseFloat(getComputedStyle(s).getPropertyValue('--_a')) || +s.style.getPropertyValue('--_a') || 0, z = +s.style.getPropertyValue('--_z') || 0;
    const fl = 16 * Math.min(1, Math.max(0, a)), fr = 16 * Math.min(1, Math.max(0, z));
    for (const c of s.children) { const b = c.getBoundingClientRect(); if (b.left >= r.left && b.right <= r.right && (b.left + 16 < r.left + fl - 0.5 || b.right - 16 > r.right - fr + 0.5)) bad.push([x, c.textContent.trim()]); }
  }
  s.scrollLeft = 0; s.dispatchEvent(new Event('scroll'));
  return bad;
}, SET);
expect(readable.length === 0, 'no chip in view whole is under a fade, at any scroll position', readable.slice(0, 3));

console.log('2. the keyboard reaches every chip');
await p.evaluate((sel) => { document.querySelector(sel).scrollLeft = 0; }, SET); await Q.quiet(p);
const chips = await p.evaluate((sel) => document.querySelectorAll(sel + ' > .s4-chip:not(:disabled)').length, SET);
await p.focus(SET + ' > .s4-chip:first-child');
for (let i = 1; i < chips; i++) await p.keyboard.press('Tab');
await Q.quiet(p);
const last = await p.evaluate((sel) => { const s = document.querySelector(sel), c = document.activeElement, cr = c.getBoundingClientRect(), sr = s.getBoundingClientRect(); return { inSet: s.contains(c), label: c.textContent.trim(), inside: cr.left >= sr.left - 1 && cr.right <= sr.right + 1, x: s.scrollLeft }; }, SET);
expect(last.inSet && last.inside && last.x > 0, `Tab to the last chip ("${last.label}") scrolls it fully into view`, last);
m = await read();
expect(m.a > 1 && m.z < 0.1, 'and the fade follows (start only)', m);

console.log('3. right-to-left mirrors it');
await p.evaluate(() => { document.documentElement.dir = 'rtl'; document.querySelector('.s4-chip-set[data-scroll][data-select="single"]').scrollLeft = 0; }); await Q.quiet(p);
m = await read();
const firstChip = await p.evaluate((sel) => { const s = document.querySelector(sel); return Math.round(s.firstElementChild.getBoundingClientRect().right - s.getBoundingClientRect().right); }, SET);
expect(m.a === 0 && m.z > 1 && /rgb\(0, 0, 0\) 16px, rgb\(0, 0, 0\) 100%/.test(m.mask), 'at rest the end (the left) fades and the fade is on the left', m);
expect(firstChip <= 0 && firstChip >= -16, 'the first chip is at the right (the start)', firstChip);
await p.evaluate((sel) => { document.querySelector(sel).scrollLeft = -9999; }, SET); await Q.quiet(p);
m = await read();
expect(m.x < 0 && m.a > 1 && m.z < 0.1, 'scrolled to the end the start (the right) fades', m);
await p.evaluate(() => { document.documentElement.dir = 'ltr'; document.querySelector('.s4-chip-set[data-scroll][data-select="single"]').scrollLeft = 0; }); await Q.quiet(p);

console.log('4. the chip set still does everything it did');
const pressed = () => p.evaluate((sel) => [...document.querySelectorAll(sel + ' > .s4-chip')].filter((c) => c.getAttribute('aria-pressed') === 'true').map((c) => c.textContent.trim()), SET);
expect(JSON.stringify(await pressed()) === '["All Bills"]', 'single choice starts with one pressed', await pressed());
await p.evaluate(() => { window.__ch = []; document.addEventListener('s4-change', (e) => window.__ch.push([e.target.textContent.trim(), e.detail.pressed])); });
await p.click(SET + ' > .s4-chip:nth-child(3)');
expect(JSON.stringify(await pressed()) === '["Overdue"]', 'a click moves the choice', await pressed());
expect(JSON.stringify(await p.evaluate(() => window.__ch)) === '[["All Bills",false],["Overdue",true]]', 's4-change fires for the one that cleared and the one that set', await p.evaluate(() => window.__ch));
await p.click(SET + ' > .s4-chip:nth-child(3)');
expect(JSON.stringify(await pressed()) === '["Overdue"]', 'a single set never clears its pressed chip', await pressed());
await p.focus(SET + ' > .s4-chip:nth-child(4)'); await p.keyboard.press('Space');
expect(JSON.stringify(await pressed()) === '["Paid"]', 'Space chooses', await pressed());
await p.keyboard.press('Enter');
expect(JSON.stringify(await pressed()) === '["Paid"]', 'Enter on the chosen chip keeps it', await pressed());
const multi = await p.evaluate(() => {
  const s = document.createElement('div'); s.className = 's4-chip-set'; s.setAttribute('data-scroll', ''); s.setAttribute('data-select', 'single'); s.setAttribute('data-clearable', '');
  s.innerHTML = '<button class="s4-chip" data-type="filter" type="button" aria-pressed="true">One</button><button class="s4-chip" data-type="filter" type="button" disabled>Two</button><button class="s4-chip" data-type="filter" type="button">Three</button>';
  document.body.append(s); S4.init(s);
  const on = () => [...s.children].map((c) => c.getAttribute('aria-pressed')).join(',');
  s.children[0].click(); const cleared = on(); s.children[1].click(); const disabled = on(); s.children[2].click();
  return { cleared, disabled, then: on() };
});
expect(multi.cleared === 'false,false,false' && multi.disabled === 'false,false,false' && multi.then === 'false,false,true', 'a clearable set clears, a disabled chip does nothing, then another is chosen', multi);
const tags = await p.evaluate(async () => {
  const s = document.createElement('div'); s.className = 's4-chip-set'; s.setAttribute('data-scroll', '');
  s.innerHTML = ['Alpha', 'Beta', 'Gamma'].map((t) => `<span class="s4-chip" data-type="input">${t}<button class="s4-chip-remove" type="button" aria-label="Remove ${t}"></button></span>`).join('');
  document.body.append(s); S4.init(s);
  const removes = []; s.addEventListener('s4-remove', (e) => removes.push(e.detail.chip.textContent.trim()));
  s.querySelector('[aria-label="Remove Beta"]').click();
  await (window.__s4quiet ? window.__s4quiet.idle() : new Promise((r) => setTimeout(r, 900)));
  return { removes, left: [...s.children].map((c) => c.textContent.trim()), focus: document.activeElement && document.activeElement.getAttribute('aria-label') };
});
expect(JSON.stringify(tags.removes) === '["Beta"]' && JSON.stringify(tags.left) === '["Alpha","Gamma"]' && tags.focus === 'Remove Gamma', 'removing an input chip in a scrolling row collapses it and moves the focus to a neighbour', tags);
const twice = await p.evaluate(() => { const s = document.querySelector('.s4-chip-set[data-scroll][data-select="single"]'); const f = s.onscroll; S4.init(document); return f === s.onscroll; });
expect(twice, 'starting the script again does not bind the row twice', twice);
expect(errs.length === 0, 'no console errors', errs);

await browser.close(); server.close();
if (fails) { console.error(`\n${fails} chip scroll check(s) failed`); process.exit(1); }
console.log('\nchip scroll: all checks passed');
