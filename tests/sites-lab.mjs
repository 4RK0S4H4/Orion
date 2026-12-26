#!/usr/bin/env node
/* The lab "Sites That Can Be Anything" (round 154, explore/sites-3.html) as an iPhone opens it. Goes with the lab: once it is answered
   and built, this file and its CI step can go. It checks that
     alive     every phone near the screen draws its site, and a phone far away is taken out again (a long page of live sites stays light)
     no trap   a finger on a phone you can scroll belongs to the lab until you tap it; then the phone scrolls; off the screen it lets go
     follow    the ice moves with the scroll in A and only there; with Reduce Motion it never moves
     change    a tapped stool opens its page and All Colors comes back, in all three ways
     way back  the full-size view closes with Close, and with Back, and leaves the lab where it was, still on the lab
     words     every word lying on a picture is measured on the picture's own pixels, in every site, set and stool color (Chromium)
   Usage: node tests/sites-lab.mjs [--browser=chromium|webkit|firefox] [--shots=dir] */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { pictureAudit } from '../skill/orion/scripts/sight.mjs';

const arg = (n, d) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).split('=')[1];
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), name = arg('browser', 'chromium'), shots = arg('shots', '');
let pw; try { pw = await import('playwright'); } catch { pw = createRequire(join(root, 'x.js'))('playwright'); }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => { const f = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise((r) => server.listen(0, r));
const URL_ = `http://localhost:${server.address().port}/explore/sites-3.html`;
if (shots) mkdirSync(shots, { recursive: true });
const browser = await pw[name].launch();
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const TIME = 20000;

async function open(reducedMotion) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, ...(name === 'firefox' ? {} : { isMobile: true }), reducedMotion });
  const p = await ctx.newPage(); p.on('pageerror', (e) => ok(false, `page error: ${e.message}`)); await p.goto(URL_); return p;
}
/* bring something to the top of the screen, and wait until every phone on the screen has drawn its site */
async function at(p, sel, dy = 16) {
  await p.evaluate(([s, d]) => window.scrollBy(0, document.querySelector(s).getBoundingClientRect().top - d), [sel, dy]);
  await p.waitForFunction(() => [...document.querySelectorAll('.lab .sl-phone')].every((e) => { const r = e.getBoundingClientRect(); return r.bottom < 0 || r.top > innerHeight || e.querySelector('.sl-frame[data-ready]'); }), null, { timeout: TIME });
}
const card = (q, n) => `#g-${q} .rv-card:nth-child(${n})`;
const inside = (p, sel, fn, a) => p.evaluate(([s, f, a]) => { const w = document.querySelector(s + ' iframe').contentWindow; return new Function('w', 'a', 'return (' + f + ')(w, a)')(w, a); }, [sel, String(fn), a]);
const shot = (p, n) => (shots ? p.screenshot({ path: join(shots, `${name}-${n}.png`) }) : null);

/* the color just inside each bottom corner's box must be the lab's own, beside the phone */
async function corners(p) {
  const at = await p.evaluate(() => [...document.querySelectorAll('#sl-four .sl-phone')].map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, b: r.bottom }; }).filter((r) => r.b < innerHeight - 8));
  const shot = (await p.screenshot({ scale: 'css' })).toString('base64');
  return p.evaluate(async ([shot, at]) => {
    const i = new Image(); i.src = 'data:image/png;base64,' + shot; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
    const px = (x, y) => [...g.getImageData(Math.round(x), Math.round(y), 1, 1).data].slice(0, 3), far = (a, b) => a.some((v, n) => Math.abs(v - b[n]) > 6);
    return at.length ? at.flatMap((r, n) => [r.l + 2, r.r - 3].filter((x) => far(px(x, r.b - 3), px(r.l - 4, r.b + 4))).map(() => `phone ${n + 1}`)) : ['no phone was whole on the screen'];
  }, [shot, at]);
}
const p = await open('no-preference');
/* alive */
await at(p, '#q-four'); await shot(p, '1-four');
/* the corners: seen once, for a moment, white squares outside the dark site's round corners (round 154) */
await p.waitForTimeout(400);
const square = await corners(p); ok(!square.length, `square corners on the four sites: ${square.join(', ')}`);
for (const q of ['open', 'edge', 'follow', 'change', 'reach']) { await at(p, `#g-${q}`); await shot(p, '2-' + q); }
const frames = await p.evaluate(() => document.querySelectorAll('.lab iframe').length), phones = await p.evaluate(() => document.querySelectorAll('.lab .sl-phone').length);
ok(await p.evaluate(() => !document.querySelector('#sl-four iframe')), 'the four sites are still loaded with the last question on screen');
ok(frames < phones, `every one of the ${phones} phones is loaded at once`);

/* no trap, and follow */
for (const [i, follow] of ['hold', 'arrive', 'still'].entries()) {
  const c = card('follow', i + 1), ph = c + ' .sl-phone'; await at(p, ph, 60);
  const hit = () => p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).tagName; }, ph);
  ok((await hit()) !== 'IFRAME', `${follow}: a finger on the phone is caught by it before it was tapped`);
  await p.locator(c + ' .sl-start').tap(); ok((await hit()) === 'IFRAME', `${follow}: a tap does not hand the phone over`);
  const probe = () => inside(p, ph, (w) => { const i = w.document.querySelector('.fi-core img'); return { y: w.scrollY, t: i.getClientRects().length ? new w.DOMMatrix(w.getComputedStyle(i).transform).m42 : 0 }; });
  await inside(p, ph, (w) => w.scrollTo(0, w.document.getElementById('story').offsetTop + 200)); await p.waitForTimeout(250); const a = await probe();
  await inside(p, ph, (w) => w.scrollBy(0, 900)); await p.waitForTimeout(250); const b = await probe(); await shot(p, '3-' + follow);
  ok(b.y > a.y, `${follow}: the phone does not scroll`);
  ok(follow === 'hold' ? b.t < a.t - 50 : b.t === a.t, `${follow}: the ice moved from ${a.t} to ${b.t}`);
  const v = await p.locator(c + ' input[type="range"]').inputValue(); ok(+v > 0, `${follow}: the slider does not follow the phone`);
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForFunction((s) => !document.querySelector(s + ' .sl-start').hidden, c, { timeout: TIME }).catch(() => ok(false, `${follow}: the phone does not let go once it is off the screen`));
}
/* change */
for (const [i, how] of ['soft', 'travel', 'plain'].entries()) {
  const ph = card('change', i + 1) + ' .sl-phone'; await at(p, ph, 60);
  const f = p.frameLocator(ph + ' iframe'); await f.locator('.sh-tile').nth(2).tap(); await p.waitForTimeout(900);
  ok((await f.locator('#sh-name').textContent()) === 'Sky' && (await f.locator('#sh-one').isVisible()) && !(await f.locator('#sh-list').isVisible()), `${how}: a tapped stool does not open its page`);
  await f.locator('#sh-back').tap(); await p.waitForTimeout(900); ok((await f.locator('#sh-list').isVisible()) && !(await f.locator('#sh-one').isVisible()), `${how}: All Colors does not come back`);
}
/* the way back */
for (const [sel, how] of [[card('open', 1) + ' .sl-big', 'close'], [card('open', 2) + ' .sl-open', 'back'], ['#sl-four .sl-open', 'back']]) {
  await at(p, sel, 200); const y = await p.evaluate(() => scrollY); await p.locator(sel).first().tap();
  await p.waitForSelector('.sl-viewer[open] .sl-frame[data-ready]', { timeout: TIME }); await p.waitForTimeout(400); if (how === 'close') await shot(p, '4-full-size');
  const box = await p.locator('.sl-viewer [data-close]').boundingBox(); ok(box && box.width >= 44 && box.height >= 40 && box.y + box.height <= 844, `${sel}: Back to the Lab is not whole on the screen`);
  const second = p.locator('.sl-viewer .s4-button-group .s4-button').nth(1); await second.tap(); await p.waitForSelector('.sl-viewer[open] .sl-frame[data-ready]', { timeout: TIME });
  if (how === 'close') await p.locator('.sl-viewer [data-close]').tap(); else await p.goBack().catch(() => null);
  await p.waitForFunction(() => !document.querySelector('.sl-viewer[open]'), null, { timeout: TIME }).catch(() => ok(false, `${sel}: ${how} does not close the full-size view`));
  await p.waitForTimeout(300); ok(p.url().includes('sites-3.html'), `${sel}: ${how} left the lab`); const y2 = await p.evaluate(() => scrollY); ok(Math.abs(y2 - y) < 100,   /* the phone it was opened from takes the focus back, and is brought whole onto the screen */
     `${sel}: ${how} came back at ${y2}, not ${y}`);
}
await p.context().close();

/* Reduce Motion: the ice stays where it is and every word shows */
const r = await open('reduce'); const ph = card('follow', 1) + ' .sl-phone'; await at(r, ph, 60);
await inside(r, ph, (w) => w.scrollTo(0, w.document.getElementById('story').offsetTop + 900)); await r.waitForTimeout(300);
const still = await inside(r, ph, (w) => ({ t: w.getComputedStyle(w.document.querySelector('.fi-core img')).transform, o: [...w.document.querySelectorAll('[data-arrive]')].every((e) => w.getComputedStyle(e).opacity === '1') }));
ok(still.t === 'none' && still.o, `with Reduce Motion the ice is at ${still.t}, words all shown: ${still.o}`);
await r.context().close();
/* words on pictures */
if (name === 'chromium') {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }), w = await ctx.newPage();
  const sites = ['site=ash', 'site=ash&reach=voice', 'site=blow', 'site=blow&reach=voice', 'site=firn', ...['tomato', 'butter', 'sky', 'moss'].flatMap((c) => [`site=stool&#${c}`, `site=stool&reach=voice&#${c}`])];
  for (const [width, height] of [[390, 780], [430, 830], [320, 560]]) {   /* the phones in the lab, and the full-size view on a large and on a small phone */
    await w.setViewportSize({ width, height });
    for (const q of sites) {
      const [query, color] = q.split('#'); await w.goto('about:blank'); await w.goto(URL_.replace('sites-3', 'sites-frame') + '?' + query); await w.waitForSelector('html[data-ready]', { timeout: TIME });
      if (color) { await w.locator(`.st-cover [value="${color}"]`).tap(); await w.waitForTimeout(700); }
      ok(await w.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width} wide, ${q}: the page scrolls sideways`);
      for (const x of await pictureAudit(w)) ok(false, `${width} wide, ${q}: ${x}`);
    }
  }
}
await browser.close(); server.close();
console.log(bad ? `sites lab (${name}): ${bad} failed` : `sites lab (${name}): alive, no trap, follow, change, way back${name === 'chromium' ? ', words on pictures' : ''}: all pass`);
process.exit(bad ? 1 : 0);
