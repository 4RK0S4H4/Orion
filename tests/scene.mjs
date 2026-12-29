#!/usr/bin/env node
/* Sites with a scene (decision 0148), in a real browser: npm run test:scene [-- --browser=webkit|firefox]
     characters   a set that does not read is refused, with the reason; every proven set gives room for its face's tails
     titles       a title that fills its column never breaks a word or goes sideways, at any width and with text at 200%
     pairs        words and their picture are one above the other in the same order on a phone; the menu button's icon is in its middle
     cover        words and icons on the picture read at every width, at rest and while the header turns to glass over it, light and dark
     header       the cover's own button is the action while it can be seen; the bar's copy comes after it, and can always be reached by key
     phone        at 390 x 664 the words and the button are on the first screen, and the bar's copy of the button comes once
     right to left  the words stay on the calm side of a photo; a screen mirrors
     paper        the picture stands above the words, the words read on white, the story is laid out without the scroll
     comes and goes  a bar copied over the page, a cover taken out and put back: the theme and the waiting button are right (decision 0151)
     scripts      a cover's title in Arabic has the line its marks need (decision 0150)
     no script    the bar has its ground, its name and its button; a password is never in the address; theme-color is the page's ground
     story        the picture holds while the steps pass, the wheel moves the page as far as anywhere else, nothing is left half there
     still        with less motion, and in a browser without scroll timelines, every word shows and the picture fills the story
     pages        from page to page the header stays still and the page changes softly; plain when asked, and with less motion
     before       a site without the pack is byte for byte as it was (the bundles it links name nothing of the scene)
   What an engine lacks is said, not failed. */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { pictureAudit } from '../skill/orion/scripts/sight.mjs';
import { sceneAudit } from '../skill/orion/scripts/scene.mjs';
import { prove, characterCss } from '../scripts/characters.mjs';

const name = (process.argv.find((a) => a.startsWith('--browser=')) || '--browser=chromium').split('=')[1];
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), at = (p) => readFileSync(join(root, p), 'utf8');
let pw; try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const T0 = Date.now(), lap = (m) => process.argv.includes('--laps') && console.log(`    ${((Date.now() - T0) / 1000).toFixed(1)}s ${m}`);
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  x ' + m); } }, said = [];

/* ---------- characters ---------- */
const faint = JSON.parse(at('tests/fixtures/bad-character.json')), why = prove(faint).bad.join('\n');
for (const [re, what] of [[/words on surface-container-highest is [\d.]+:1/, 'pale words'], [/corners: round, soft or firm, not sharp/, 'sharp corners']]) ok(re.test(why), `the known-bad character is not refused for ${what}`);
ok(/dark has no color of its own/.test(prove({ name: 'x', light: { seed: '#224488' }, dark: {} }).bad.join()), 'a dark scheme with no color of its own is not refused');
let written = true; try { characterCss(faint); } catch { written = false; } ok(!written, 'the known-bad character was written');
/* the site bundle is what it was: nothing of the scene in it, or in the full one */
for (const f of ['components/orion.site.min.css', 'components/orion.min.css', 'components/index.css']) ok(!/s4-cover-|s4-story|s4-bleed|data-character|scene/.test(at(f)), `${f} carries the scene`);

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => { const f = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`, browser = await pw[name].launch();
const PAGES = ['templates/restaurant.html', 'templates/product.html', 'components/scene/scene.html', 'components/characters/characters.html'];
async function open(path, o = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light', ...o }), p = await ctx.newPage();
  p.on('pageerror', (e) => ok(false, `${path}: ${e.message}`)); await p.goto(BASE + path); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250); return p;
}
const to = (p, y) => p.evaluate((y) => new Promise((r) => { scrollTo({ top: y, behavior: 'instant' }); requestAnimationFrame(() => requestAnimationFrame(r)); }), y);
const tl = await open('components/scene/scene.html'), T = await tl.evaluate(() => ({ view: CSS.supports('animation-timeline: view()'), change: 'onpagereveal' in window })); await tl.context().close();
if (!T.view) said.push('no scroll timelines here: the still page is what was looked at'); if (!T.change) said.push('no page to page transitions here');

/* tails: how far g, p and y stand below the line box of a title, in each character's own face */
{ const p = await (await browser.newContext()).newPage(); await p.goto(BASE + 'components/scene/scene.html');
  for (const f of readdirSync(join(root, 'components/characters')).filter((x) => x.endsWith('.json'))) {
    const c = JSON.parse(at('components/characters/' + f)), url = BASE + (c.typeface ? 'components/characters/' + c.typeface.file : 'components/assets/inter-site.woff2');
    const need = await p.evaluate(async ({ url, t, stretch }) => {
      const face = new FontFace('T', `url(${url})`, { weight: '100 900', stretch: stretch || 'normal' }); await face.load(); document.fonts.add(face);
      const x = document.createElement('canvas').getContext('2d'); x.font = `${t.weight} 1000px T`; const e = document.createElement('div'); e.style.cssText = `font:${t.weight} 1000px/${t.line} T;position:absolute`; e.innerHTML = 'p<span style="display:inline-block"></span>'; document.body.append(e);
      const under = e.getBoundingClientRect().bottom - e.lastChild.getBoundingClientRect().bottom, d = x.measureText('gjpqy').actualBoundingBoxDescent; e.remove(); return (d - under) / 1000;
    }, { url, t: c.titles, stretch: c.typeface && c.typeface.stretch });
    if (process.argv.includes('--tails')) console.log(`${c.name}: ${need.toFixed(3)}em`);
    ok(c.titles.tail >= need, `${c.name}: the tails of g, p and y stand ${need.toFixed(3)}em below a title, titles.tail gives ${c.titles.tail}`);
  }
  await p.context().close(); }

/* a title that fills its column does so in every engine: no word breaks, nothing goes sideways, also with the browser's text at 200% */
lap('titles');
for (const path of PAGES) { const p = await open(path);
  for (const big of [false, true]) { if (big) await p.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    for (const width of [320, 390, 600, 839, 840, 1024, 1280, 1920]) { await p.setViewportSize({ width, height: 900 }); await p.waitForTimeout(80);
      const tag = `${path} at ${width}${big ? ', text at 200%' : ''}`, r = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, split: [...document.querySelectorAll('h1, h2, .bl-bands li')].flatMap((e) => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), g = document.createRange(), out = []; while (w.nextNode()) for (const m of w.currentNode.nodeValue.matchAll(/\S+/g)) { g.setStart(w.currentNode, m.index); g.setEnd(w.currentNode, m.index + m[0].length); if (new Set([...g.getClientRects()].map((x) => Math.round(x.top))).size > 1) out.push(m[0]); } return out; }) }));
      ok(r.over <= 1, `${tag}: the page scrolls sideways by ${r.over}px`); ok(!r.split.length, `${tag}: a title breaks inside a word (${r.split.join(', ')})`);  } }
  await p.context().close(); }

/* a picture and its words: the sides alternate on a wide screen, and on a phone every pair is the words and then their picture */
{ const p = await open('templates/product-features.html'), pairs = () => p.evaluate(() => [...document.querySelectorAll('.s4-edge-pair')].map((e) => { const w = e.querySelector('.s4-site-section').getBoundingClientRect(), i = e.querySelector('.s4-bleed').getBoundingClientRect(); return { below: i.top - w.bottom, first: w.left < i.left }; }));
  ok(new Set((await pairs()).map((x) => x.first)).size === 2, 'the sides of the feature pairs do not alternate at 1280');
  for (const width of [390, 839]) { await p.setViewportSize({ width, height: 844 }); await p.waitForTimeout(80); (await pairs()).forEach((x, i) => ok(Math.abs(x.below) < 1, `at ${width} pair ${i + 1}: the picture does not follow its words (${x.below}px)`)); }
  /* the menu button's icon stands in its middle, closed and open */
  await p.setViewportSize({ width: 390, height: 844 }); const off = () => p.evaluate(() => { const b = document.querySelector('.s4-site-menu-button'), i = b.querySelector('.s4-icon').getBoundingClientRect(), r = b.getBoundingClientRect(); return Math.max(Math.abs(i.left + i.width / 2 - r.left - r.width / 2), Math.abs(i.top + i.height / 2 - r.top - r.height / 2)); });
  ok(await off() < 1, `the menu button's icon is ${await off()}px off its middle`); await p.click('.s4-site-menu-button'); await p.waitForTimeout(500); ok(await off() < 1, `the open menu button's icon is ${await off()}px off its middle`);
  await p.context().close(); }

/* the cover, at every width the checker looks at, light and dark; and the bar while the page moves under it */
if (name === 'chromium') for (const path of PAGES) for (const colorScheme of ['light', 'dark']) {
  const p = await open(path, { colorScheme });
  for (const [width, height] of [[320, 568], [390, 664], [390, 844], [600, 900], [839, 900], [840, 900], [1024, 768], [1280, 720], [1920, 1080], [2560, 1300]].filter(([w]) => colorScheme === 'light' || w === 390 || w === 1280)) {
    await p.setViewportSize({ width, height }); await to(p, 0); await p.waitForTimeout(120);
    const tag = `${path} ${colorScheme} ${width}x${height}`;
    lap(tag);
    const foot = await p.evaluate(() => { const f = document.querySelector('.s4-cover .s4-cover-foot'); return f ? Math.round(f.getBoundingClientRect().bottom - innerHeight) : 0; });
    ok(foot <= 0, `${tag}: the foot of the cover's words is ${foot}px below the first screen`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tag}: the page scrolls sideways`);
    for (const x of await pictureAudit(p, 3)) ok(false, `${tag}: ${x}`);
    for (const x of (await sceneAudit(p)).filter((x) => x.kind === 'error' || /title/.test(x.text))) ok(false, `${tag}: ${x.text}`);
  }
  /* the picture going by under the bar: from its first pixels to the end of the cover */
  for (const [width, height] of [[390, 844], [1280, 900]]) {
    await p.setViewportSize({ width, height });
    for (const y of [1, 40, 120, 240, 400, 600, 800]) {
      await to(p, y); await p.waitForTimeout(y === 1 ? 450 : 60);
      const r = await p.evaluate(() => { const h = document.querySelector('.s4-site-header'), s = getComputedStyle(h); return { glass: (s.backdropFilter || s.webkitBackdropFilter || 'none') !== 'none', over: h.hasAttribute('data-scrolled'), words: [...h.querySelectorAll('a, button')].filter((e) => e.getClientRects().length && +getComputedStyle(e).opacity > 0.9 && getComputedStyle(e).visibility === 'visible').map((e) => { const b = e.getBoundingClientRect(); return { n: (e.innerText || e.getAttribute('aria-label')).trim(), x: b.x, y: b.y, w: b.width, h: b.height, own: getComputedStyle(e).backgroundColor }; }) }; });
      ok(r.over && r.glass, `${path} ${colorScheme} ${width} at ${y}: the bar over the moving picture is not glass`);
      /* the pixels round each word: its lightest and darkest, the word itself among them */
      for (const w of r.words) { const low = await contrast(p, w); ok(low >= 4.5 || (low >= 3 && w.n === 'Menu'), `${path} ${colorScheme} ${width} at ${y}: "${w.n}" in the bar is ${low.toFixed(2)}:1 on what passes under it`); }
    }
  }
  await p.context().close();
}
/* the word's own color against the pixels under it, the word taken away for the picture */
async function contrast(p, w) {
  const { png } = await import('../skill/orion/scripts/midmotion.mjs');
  const fg = await p.evaluate((w) => { const e = [...document.querySelectorAll('.s4-site-header a, .s4-site-header button')].find((x) => (x.innerText || x.getAttribute('aria-label')).trim() === w.n && x.getClientRects().length); const s = getComputedStyle(e.querySelector('.s4-icon') || e).color; e.setAttribute('data-t', ''); const c = document.createElement('canvas').getContext('2d'); c.fillStyle = s; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); }, w);
  const hide = await p.addStyleTag({ content: '[data-t], [data-t] * { color: transparent !important; transition: none !important; }' });
  const P = png(await p.screenshot({ scale: 'css', clip: { x: Math.max(0, w.x), y: Math.max(0, w.y), width: w.w, height: w.h } })); await hide.evaluate((n) => { n.remove(); document.querySelectorAll('[data-t]').forEach((e) => e.removeAttribute('data-t')); });
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, L = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b), t = L(...fg), all = [];
  for (let y = Math.floor(P.h * 0.25); y < P.h * 0.75; y += 2) for (let x = Math.floor(P.w * 0.2); x < P.w * 0.8; x += 2) { const o = (y * P.w + x) * P.bpp, b = L(P.px[o], P.px[o + 1], P.px[o + 2]); all.push((Math.max(b, t) + 0.05) / (Math.min(b, t) + 0.05)); }
  return all.sort((a, b) => a - b)[Math.floor(all.length / 20)];
}

lap('the bar');
/* the bar's copy of the cover's button */
{ const p = await open('templates/restaurant.html'), copy = () => p.evaluate(() => +getComputedStyle(document.querySelector('.s4-site-header [data-keep]')).opacity);
  ok(await copy() === 0, 'the bar repeats the cover\'s button while it can be seen'); await to(p, 60); await p.waitForTimeout(400); ok(await copy() === 0, 'the bar repeats the cover\'s button after a small scroll');
  await to(p, 900); await p.waitForTimeout(500); ok(await copy() === 1, `the bar's button does not come once the cover's has gone (opacity ${await copy()})`);
  await to(p, 0); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('.s4-site-nav li:last-child a').focus()); if (name !== 'webkit') { await p.keyboard.press('Tab'); await p.waitForTimeout(300); ok(await copy() === 1 && await p.evaluate(() => document.activeElement.hasAttribute('data-keep')), 'the bar\'s button cannot be seen when a key lands on it'); }
  await p.context().close(); }

/* a phone in Safari with its bars showing (390 x 664), and one far too short for the cover: the words and the button stand on the first screen
   where the screen has room for them, the picture is as it was on a tall one, and the bar's copy comes once, after the button has gone up */
async function copyComes(p, end) { const seen = []; for (let y = 0; y <= end; y += 40) { await to(p, y); await p.waitForTimeout(60); seen.push(await p.evaluate(() => !document.querySelector('.s4-site-header').matches('[data-lead], :not([data-scrolled])'))); } return seen; }
const switches = (seen) => seen.filter((x, i) => i && x !== seen[i - 1]).length;
for (const [path, height] of [['templates/restaurant.html', 844], ['templates/restaurant.html', 664], ['templates/product.html', 664], ['templates/restaurant.html', 160]]) {
  const p = await open(path, { viewport: { width: 390, height } }), tag = `${path} at 390x${height}`;
  const r = await p.evaluate(() => { const q = (s) => document.querySelector(s).getBoundingClientRect(), bar = q('.s4-site-header').bottom; return { bar, title: q('.s4-cover h1').top, foot: q('.s4-cover-foot .s4-button').bottom, cover: q('.s4-cover').height, picture: q('.s4-cover-picture').height, low: q('.s4-cover-picture').bottom - q('.s4-cover').bottom }; });
  if (height >= 664) ok(r.foot <= height && r.title >= r.bar, `${tag}: the title or the button is off the first screen (${JSON.stringify(r)})`);
  if (path.includes('restaurant') && height >= 664) ok(Math.abs(r.cover - height) < 1 && Math.abs(r.picture - Math.max(height, 720)) < 1 && Math.abs(r.low) < 1, `${tag}: the cover is not one screen with its picture whole at the foot (${JSON.stringify(r)})`);
  const seen = await copyComes(p, Math.max(900, r.cover + 200));
  ok(!seen[0] && seen[seen.length - 1] && switches(seen) === 1, `${tag}: the bar's copy of the button does not come once and stay (${seen.map(Number).join('')})`);
  await to(p, 0); await p.waitForTimeout(80); await to(p, 1e6); await p.waitForTimeout(120); ok(await p.evaluate(() => !document.querySelector('.s4-site-header').hasAttribute('data-lead')), `${tag}: the bar's button does not come after a jump to the end of the page`);
  await p.context().close(); }

/* a right-to-left page on a wide screen: the photo is not turned round, so the words stay on its calm side, inside the screen */
{ const p = await open('templates/restaurant.html'), at = () => p.evaluate(() => { const b = document.querySelector('.s4-cover-head').getBoundingClientRect(); return { left: b.left, right: b.right, mid: innerWidth / 2 }; }), ltr = await at();
  await p.evaluate(() => { document.documentElement.dir = 'rtl'; }); await p.waitForTimeout(150); const rtl = await at();
  ok(ltr.right <= ltr.mid && rtl.right <= rtl.mid && rtl.left >= 0, `right to left, the words lie on the photo's subject (${JSON.stringify(rtl)})`);
  if (name === 'chromium') for (const x of await pictureAudit(p, 3)) ok(false, `templates/restaurant.html right to left at 1280: ${x}`);
  await p.goto(BASE + 'templates/product.html'); await p.evaluate(() => { document.documentElement.dir = 'rtl'; }); await p.waitForTimeout(150); const r = await p.evaluate(() => [document.querySelector('.s4-cover-words').getBoundingClientRect().left, document.querySelector('.s4-cover-picture').getBoundingClientRect().right]);
  ok(r[0] >= r[1] - 1, `right to left, a cover with a screen does not mirror (words from ${r[0]}, picture to ${r[1]})`); await p.context().close(); }

/* paper: the words stand under the picture in the light colors, nothing holds and nothing waits */
for (const path of ['templates/restaurant.html', 'templates/product.html', 'components/scene/scene.html']) for (const width of [794, 1123]) {
  const p = await open(path, { viewport: { width, height: 1000 }, colorScheme: 'dark' }), tag = `${path} on paper ${width} wide`; await p.emulateMedia({ media: 'print' }); await p.waitForTimeout(150);
  const r = await p.evaluate(() => {
    const box = (s) => document.querySelector(s).getBoundingClientRect(), c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), rgb = (v) => { c.clearRect(0, 0, 1, 1); c.fillStyle = v; c.fillRect(0, 0, 1, 1); return c.getImageData(0, 0, 1, 1).data; };
    const L = (v) => { const [r, g, b] = [...rgb(v)].map((x) => (x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const words = [...document.querySelectorAll('.s4-cover h1, .s4-cover .s4-site-lead')].map((e) => 1.05 / (L(getComputedStyle(e).color) + 0.05)), steps = getComputedStyle(document.querySelector('.s4-story-steps')), hold = getComputedStyle(document.querySelector('.s4-story-picture'));
    return { picture: box('.s4-cover-picture').height, gap: box('.s4-cover-head').top - box('.s4-cover-picture').bottom, foot: box('.s4-cover-foot').top - box('.s4-cover-head').bottom, over: box('.s4-site-header').bottom - box('.s4-cover').top, words: Math.min(...words), hold: hold.position, steps: Math.max(parseFloat(steps.paddingTop), parseFloat(steps.rowGap) || 0), moving: document.getAnimations().filter((a) => /^s4-(scene|story)/.test(a.animationName || '')).length, wait: [...document.querySelectorAll('[data-arrive]')].filter((e) => getComputedStyle(e).opacity !== '1').length };
  });
  ok(r.picture > 100 && r.gap >= 0 && r.foot > 0 && r.over < 1, `${tag}: the picture does not stand above the words, below the bar (${JSON.stringify(r)})`); ok(r.words >= 4.5, `${tag}: the cover's words are ${r.words.toFixed(2)}:1 on white paper`);
  ok(r.hold !== 'sticky' && r.steps < 200 && !r.moving && !r.wait, `${tag}: the story is still laid out for the scroll (${JSON.stringify(r)})`); await p.context().close(); }

/* no script: the bar is the page's own, with its name and its button, on the cover too */
{ const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, javaScriptEnabled: false }), p = await ctx.newPage(); await p.goto(BASE + 'templates/restaurant.html'); await p.waitForTimeout(300);
  const r = await p.evaluate(() => { const h = document.querySelector('.s4-site-header'), k = getComputedStyle(h.querySelector('[data-keep]')); return { none: matchMedia('(scripting: none)').matches, logo: getComputedStyle(h.querySelector('.s4-site-logo')).visibility, keep: k.opacity, tap: k.pointerEvents, back: getComputedStyle(h).backgroundColor }; });
  if (!r.none && name !== 'chromium') said.push('this engine does not say when scripts are off'); else ok(r.none && r.logo === 'visible' && r.keep === '1' && r.tap !== 'none' && !/, 0\)$|transparent/.test(r.back), `with no script the bar has no ground, name or button (${JSON.stringify(r)})`); await ctx.close(); }

/* what comes and goes (decision 0151): a bar copied while it lies over the page (what Turbo and htmx keep) has its picture's theme again on the picture;
   the bar that stays while its page is changed follows the new cover's button, and shows its own when there is no cover */
const copied = async (p) => { await p.evaluate(() => { const h = document.querySelector('.s4-site-header'); if (!h.hasAttribute('data-theme')) h.setAttribute('data-theme', 'light'); }); await to(p, 700); await p.waitForTimeout(200);
  const over = await p.evaluate(() => { const h = document.querySelector('.s4-site-header'), was = h.hasAttribute('data-theme'); h.replaceWith(h.cloneNode(true)); return was; }); await p.waitForTimeout(200); await to(p, 0); await p.waitForTimeout(250);
  return p.evaluate((over) => ({ over, theme: document.querySelector('.s4-site-header').getAttribute('data-theme'), left: document.querySelector('.s4-site-header').hasAttribute('data-over-theme'), bars: document.querySelectorAll('.s4-site-header, .s4-site-menu').length }), over); };
{ const p = await open('components/scene/scene.html'), r = await copied(p); ok(!r.over && r.theme === 'light' && !r.left, `a copy of the bar made over the page has lost the picture's theme (${JSON.stringify(r)})`); await p.context().close(); }
{ const p = await open('templates/restaurant.html'), lead = () => p.evaluate(() => document.querySelector('.s4-site-header').hasAttribute('data-lead')), a = await lead();
  await p.evaluate(() => { window.cover = document.querySelector('.s4-cover'); window.after = cover.nextElementSibling; cover.remove(); }); await p.waitForTimeout(250); const b = await lead();
  await p.evaluate(() => after.before(cover.cloneNode(true))); await p.waitForTimeout(250); const c = await lead(); await to(p, 1200); await p.waitForTimeout(250); ok(a && !b && c && !await lead(), `the bar's button does not follow the cover that comes and goes (${[a, b, c]})`); await p.context().close(); }

/* a cover's title in a script with marks above and below (decision 0150): its line holds them; in English it is as tight as it was */
{ const p = await open('templates/restaurant.html'), read = () => p.evaluate(() => { const t = document.querySelector('.s4-cover-title'), s = getComputedStyle(t); return { line: parseFloat(s.lineHeight) / parseFloat(s.fontSize), space: parseFloat(s.letterSpacing) || 0 }; }), en = await read();
  await p.evaluate(() => { document.documentElement.lang = 'ar'; document.documentElement.dir = 'rtl'; document.querySelector('.s4-cover-title').textContent = 'المُستَخدِمُون'; }); await p.waitForTimeout(150); const ar = await read();
  ok(en.line < 1 && ar.line > 1.45 && ar.space === 0, `a cover's title has no room for the marks of Arabic (${JSON.stringify([en, ar])})`); await p.context().close(); }

/* and these tests notice: the same page with each fault put back (the first five: review of round 154) fails its measurement */
for (const [what, o, file, from, back, wrong] of [
  ['a cover taller than a short phone', { viewport: { width: 390, height: 664 } }, 'orion.scene.min.css', 'min-block-size:100svh;', 'min-block-size:max(100svh,208vi);', async (p) => p.evaluate(() => document.querySelector('.s4-cover-foot .s4-button').getBoundingClientRect().bottom > innerHeight)],
  ['a button below the screen that counts as gone', { viewport: { width: 390, height: 160 } }, 'orion.scene.min.js', '999999px', '0px', async (p) => switches(await copyComes(p, 900)) > 1],
  ['words that change sides with the page', {}, 'orion.scene.min.css', '.s4-cover-words:dir(rtl)', '.s4-cover-words:not(*)', async (p) => { await p.evaluate(() => { document.documentElement.dir = 'rtl'; }); return p.evaluate(() => document.querySelector('.s4-cover-head').getBoundingClientRect().right > innerWidth / 2); }],
  ['no styles for paper', {}, 'orion.scene.min.css', '@media print', '@media not all', async (p) => { await p.emulateMedia({ media: 'print' }); return p.evaluate(() => document.querySelector('.s4-cover-head').getBoundingClientRect().top < document.querySelector('.s4-cover-picture').getBoundingClientRect().bottom); }],
  ['a bar that waits for a script', { javaScriptEnabled: false }, 'orion.scene.min.css', '@media(scripting:none)', '@media not all', async (p) => p.evaluate(() => getComputedStyle(document.querySelector('.s4-site-header .s4-site-logo')).visibility === 'hidden')],
  ['a bar whose theme only the script remembers', {}, 'orion.scene.min.js', "[data-over]:is([data-theme],[data-over-theme])", '[data-over][data-theme]', async (p) => (await copied(p)).theme !== 'light'],
]) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...o }), p = await ctx.newPage();
  await p.route(`**/${file}*`, (r) => { const good = at('components/' + file), faulty = good.replace(from, back); ok(faulty !== good, `the proof "${what}" changes nothing in ${file}`); return r.fulfill({ contentType: MIME[extname(file)], body: faulty }); });
  await p.goto(BASE + 'templates/restaurant.html'); await p.waitForTimeout(400); ok(await wrong(p), `the test does not notice ${what}`); await ctx.close();
}

/* signing in never puts the password in the address, with the script and without it */
for (const js of [true, false]) { const ctx = await browser.newContext({ javaScriptEnabled: js }), p = await ctx.newPage(), sent = []; p.on('request', (q) => sent.push(q.method() + ' ' + q.url())); await p.goto(BASE + 'templates/product-sign-in.html'); await p.fill('#em', 'mara@example.com'); await p.fill('#pw', 'not-a-real-one'); await p.click('main [type="submit"]'); await p.waitForTimeout(500);
  ok(!/not-a-real-one|password=/.test(p.url() + sent.join()), `signing in ${js ? '' : 'with no script '}puts the password in the address`); if (js) ok(/product-sign-in\.html$/.test(p.url()), `signing in leaves for ${p.url()}`); await ctx.close(); }

/* the browser's own bar has the page's ground */
for (const path of readdirSync(join(root, 'templates')).filter((f) => /^(product|restaurant).*\.html$/.test(f))) for (const colorScheme of ['light', 'dark']) { const p = await open('templates/' + path, { colorScheme });
  const r = await p.evaluate(() => { const c = document.createElement('canvas').getContext('2d'), rgb = (v) => { c.fillStyle = v; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).join(); }, m = [...document.querySelectorAll('meta[name="theme-color"]')].find((x) => !x.media || matchMedia(x.media).matches); return [m && rgb(m.content), rgb(getComputedStyle(document.body).backgroundColor)]; });
  ok(r[0] === r[1], `templates/${path} ${colorScheme}: theme-color is ${r[0]}, the page is ${r[1]}`); await p.context().close(); }

/* the story */
{ const p = await open('components/scene/scene.html'), S = await p.evaluate(() => { const r = document.querySelector('.s4-story').getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; });
  const pic = () => p.evaluate(() => { const b = document.querySelector('.s4-story-picture'), i = b.firstElementChild.getBoundingClientRect(); return { box: b.getBoundingClientRect().top, img: i.top, end: i.bottom, h: innerHeight }; });
  if (T.view) {
    await to(p, S.top + 300); const a = await pic(); await to(p, S.top + 900); const b = await pic();
    ok(Math.abs(a.box) < 1 && Math.abs(b.box) < 1, `the picture does not hold (${a.box}, ${b.box})`); ok(b.img < a.img - 50, `the tall picture does not travel (${a.img} to ${b.img})`);
    await to(p, S.top + S.h - 900); const z = await pic(); ok(Math.abs(z.end - z.h) < 3, `the tall picture's foot is ${Math.round(z.end - z.h)}px from the screen's at the last step`);
    /* what arrives is whole as soon as all of it is on the screen */
    await to(p, 1e6); ok(await p.evaluate(() => [...document.querySelectorAll('[data-arrive]')].every((e) => getComputedStyle(e).opacity > 0.98)), 'words are left half there at the foot of the page');
  }
  if (name !== 'webkit') { await to(p, S.top + 200); await p.mouse.move(600, 400); const y0 = await p.evaluate(() => scrollY); await p.mouse.wheel(0, 300); await p.waitForTimeout(900); const d = await p.evaluate(() => scrollY) - y0; ok(Math.abs(d - 300) < 4, `the wheel moved the page ${d}px of 300 inside the story`); }
  await p.context().close(); }

/* a phone, a step with its own picture: wherever the page stands inside the story, the words of a step can be read, and its picture is right above them, whole */
{ const p = await open('templates/product.html', { viewport: { width: 390, height: 844 } });
  const { top, end } = await p.evaluate(() => { const r = document.querySelector('.s4-story').getBoundingClientRect(); return { top: r.top + scrollY, end: r.bottom + scrollY }; }), alone = [];
  for (let y = top - 60; y < end - 844; y += 31) { await to(p, y); const n = await p.evaluate(() => { const bar = document.querySelector('.s4-site-header').getBoundingClientRect().bottom; return [...document.querySelectorAll('.s4-story-step h2')].filter((h) => { const b = h.getBoundingClientRect(); return b.top > bar && b.bottom < innerHeight && +getComputedStyle(h.closest('[data-arrive]')).opacity > 0.3; }).length; }); if (!n) alone.push(Math.round(y - top)); }
  ok(end - top > 1200 && !alone.length, `a picture stands with no words at ${alone.join(', ')}px into the story`);
  const apart = await p.evaluate(() => [...document.querySelectorAll('.s4-story-step')].map((s) => { const i = s.querySelector('.s4-story-shot img'), r = i.getBoundingClientRect(); return Math.abs(r.width / r.height - i.width / i.height) > 0.02 || s.lastElementChild.offsetTop - s.firstElementChild.offsetTop - s.firstElementChild.offsetHeight > 1; }).filter(Boolean).length);
  ok(!apart, `${apart} step pictures are cropped or stand apart from their words`); await p.context().close(); }

/* still: less motion, and an engine without timelines (the @supports block taken out of the stylesheet) */
for (const how of ['less motion', 'no scroll timelines']) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: how === 'less motion' ? 'reduce' : 'no-preference' }), p = await ctx.newPage();
  if (how !== 'less motion') await p.route('**/orion.scene.min.css*', async (r) => { const css = at('components/orion.scene.min.css'), without = css.replace(/@supports \(animation-timeline:\s*view\(\)\)/, '@supports (display: nothing)'); ok(without !== css, 'the timelines are not inside @supports'); await r.fulfill({ contentType: 'text/css', body: without }); });
  for (const path of ['components/scene/scene.html', 'templates/restaurant.html']) {
    await p.goto(BASE + path); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
    const r = await p.evaluate(() => { const s = document.querySelector('.s4-story'), b = s.querySelector('.s4-story-picture').getBoundingClientRect(), i = s.querySelector('.s4-story-picture > img').getBoundingClientRect(), t = s.getBoundingClientRect(); return { words: [...document.querySelectorAll('[data-arrive]')].every((e) => getComputedStyle(e).opacity === '1' && getComputedStyle(e).transform === 'none'), fills: Math.abs(b.height - t.height) < 1.5 && Math.abs(i.height - t.height) < 1.5, moving: document.getAnimations().filter((a) => /^s4-(scene|story)/.test(a.animationName || '')).length }; });
    ok(r.words && r.fills && !r.moving, `${path}, ${how}: ${JSON.stringify(r)}`);
  }
  await ctx.close();
}

/* from page to page */
if (T.change) for (const [how, want] of [['', true], ['plain', false], ['less', false]]) {
  const p = await open('templates/product.html', { reducedMotion: how === 'less' ? 'reduce' : 'no-preference' });
  await p.context().addInitScript((plain) => {
    if (plain) new MutationObserver((l, o) => { if (document.documentElement) { document.documentElement.dataset.pageChange = 'plain'; o.disconnect(); } }).observe(document, { childList: true });
    window.addEventListener('pagereveal', (e) => { window.__soft = !!e.viewTransition; if (e.viewTransition) e.viewTransition.ready.then(() => { window.__names = document.getAnimations().map((a) => a.effect && a.effect.pseudoElement).filter(Boolean); }, (x) => { window.__soft = 'skipped: ' + x; }); });
  }, how === 'plain');
  if (how === 'plain') await p.reload();
  await to(p, 0); await p.locator('.s4-site-nav a[href="product-features.html"]').click(); await p.waitForURL('**/product-features.html'); await p.waitForTimeout(700);
  const r = await p.evaluate(() => ({ soft: window.__soft, names: window.__names || [] }));
  if (want) { ok(r.soft === true, `the page did not change softly (${r.soft})`); ok(r.names.some((n) => /new\(root\)/.test(n)) && !r.names.some((n) => /s4-site-header/.test(n)), `the header moves with the page, or the page does not (${r.names.join(', ')})`); }
  else ok(r.soft !== true || !r.names.length, `${how}: the page still moves (${r.names.join(', ')})`);
  await p.context().close();
}
await browser.close(); server.close();
console.log(`scene (${name}): ${bad ? bad + ' failed' : 'characters, cover, header, story, still, pages: all pass'}${said.length ? ' (' + said.join('; ') + ')' : ''}`);
process.exit(bad ? 1 : 0);
