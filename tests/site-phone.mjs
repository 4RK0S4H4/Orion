#!/usr/bin/env node
/* The website layouts on a phone (issue #32, round 122). Every site page (every template that is
   body.s4-site, and the hub, index.html) as an iPhone: 390 and 430 wide, a touch screen with the meta viewport honoured
   (isMobile) and Safari's user agent, in both color modes, and with three sets of safe areas:
     tab     Safari in a tab, upright: no inset (the browser's own bars hold the edges)
     home    added to the Home Screen, or any page drawn under the status bar (viewport-fit=cover, which every site
             template asks for): 59px at the top (the Dynamic Island) and 34px at the bottom (the home indicator)
     side    on its side, 812 x 375 (a phone that is still under 840, so the site menu shows): 50px left and right, 21 bottom
   How the safe areas are simulated: a browser outside a real iPhone has no insets and Playwright cannot set them, so this
   test serves each page under /_inset/<top>,<right>,<bottom>,<left>/ and rewrites every env(safe-area-inset-*) in the
   stylesheets and pages it serves to those pixels (the same CSS, with the numbers an iPhone would give it). The rewrite
   count is printed; a profile with insets that rewrote nothing fails.
   On each page and view it measures, and prints as one table in the log:
     sideways   the page is never wider than the screen
     taps       every control you tap (links in running text aside) is at least 44 x 44 (Apple's minimum; Orion's is 48)
     text       the smallest text drawn, and fields whose text is under 16px (Safari zooms the page when one is focused)
     words      headings never split a word to fit
     header     sticky and solid at rest; once content scrolls under it, glass with one line on its content-facing edge only
                (decision 0088); its logo and buttons clear of the safe areas, at rest and stuck
     menu       the menu button opens the menu panel under the header (never over it, never past the bottom inset or the
                sides), glass with its edge all round, every row 44 tall; a second tap, a tap outside, Escape (focus back on
                the button) and choosing a link close it; at the top of the page and scrolled; the docs panel the same
     tables     each table fits the screen or scrolls inside its own box; code blocks scroll inside their box, never cut
     footer     clear of the home indicator, its words clear of the sides
     sides      (side view) no words under the notch
   Usage: node tests/site-phone.mjs [--browser=chromium|webkit] [--only=text] */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import * as Q from '../skill/orion/scripts/quiet.mjs';   /* waits on the page's own state, not fixed sleeps (decision 0119) */

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.split('=')[1] : d; };
const BROWSER = arg('browser', 'chromium'), ONLY = arg('only', '');
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }

/* every template on the site bundle, read from the folder so a new one is never left out, and the hub */
const PAGES = [...readdirSync(join(root, 'templates')).filter((f) => f.endsWith('.html') && /<body class="s4-site"/.test(readFileSync(join(root, 'templates', f), 'utf8'))).map((f) => 'templates/' + f), 'index.html'].filter((p) => p.includes(ONLY));
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const VIEWS = [
  { name: '390 tab', w: 390, h: 844, scheme: 'dark', inset: { top: 0, right: 0, bottom: 0, left: 0 } },
  { name: '390 home', w: 390, h: 844, scheme: 'dark', inset: { top: 59, right: 0, bottom: 34, left: 0 } },
  { name: '430 tab', w: 430, h: 932, scheme: 'light', inset: { top: 0, right: 0, bottom: 0, left: 0 } },
  { name: '430 home', w: 430, h: 932, scheme: 'light', inset: { top: 59, right: 0, bottom: 34, left: 0 } },
  { name: '812 side', w: 812, h: 375, scheme: 'dark', inset: { top: 0, right: 50, bottom: 21, left: 50 } },
];

/* ---------- the server: files from the repo, env(safe-area-inset-*) rewritten for the profile in the path ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const ENV = /env\(\s*safe-area-inset-(top|right|bottom|left)\s*(?:,[^()]*(?:\([^()]*\)[^()]*)*)?\)/g;
const rewrites = new Map();   /* profile -> how many env() were rewritten */
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname), inset = null;
  const m = /^\/_inset\/(\d+),(\d+),(\d+),(\d+)(\/.*)$/.exec(path);
  if (m) { inset = { top: +m[1], right: +m[2], bottom: +m[3], left: +m[4] }; path = m[5]; }
  const file = join(root, path);
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  let body = readFileSync(file);
  const ext = extname(file);
  if (inset && (ext === '.css' || ext === '.html')) {
    const key = m.slice(1, 5).join(',');
    body = body.toString('utf8').replace(ENV, (all, side) => { rewrites.set(key, (rewrites.get(key) || 0) + 1); return inset[side] + 'px'; });
  }
  res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;

/* ---------- in the page ---------- */
function measure(I) {
  const vw = innerWidth, de = document.documentElement;
  const tag = (e) => { let s = e.tagName.toLowerCase(); if (e.id) s += '#' + e.id; else if (typeof e.className === 'string' && e.className.trim()) s += '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.'); const t = (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24); return t ? `${s} "${t}"` : s; };
  const vis = (e) => {
    if (e.closest('[hidden], [inert], [aria-hidden="true"], .s4-visually-hidden, .s4-frame-screen, .s4-skip-link')) return false;
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && +cs.opacity > 0.05;
  };
  const out = { coarse: matchMedia('(pointer: coarse)').matches, hoverNone: matchMedia('(hover: none)').matches };
  /* sideways */
  out.sideways = Math.max(0, de.scrollWidth - de.clientWidth);
  if (out.sideways) out.wide = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > vw + 1 && getComputedStyle(e).position !== 'fixed'; })
    .filter((e, _, all) => !all.some((p) => p !== e && p.contains(e))).slice(0, 4).map(tag);
  /* taps: everything you tap, a link in running text aside (it follows its text) */
  const inText = (a) => { const p = a.parentElement; return getComputedStyle(a).display === 'inline' && p && p.textContent.trim().length > a.textContent.trim().length + 2; };
  out.taps = [];
  for (const e of document.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="tab"], [role="switch"]')) {
    if (!vis(e) || e.disabled || (e.tagName === 'A' && inText(e))) continue;
    const host = e.matches('input, select, textarea') && e.closest('label, .s4-text-field, .s4-switch, .s4-checkbox, .s4-radio, .s4-slider, .s4-search');
    let { width: w, height: h } = (host || e).getBoundingClientRect();
    for (const ps of ['::before', '::after']) { const cs = getComputedStyle(e, ps); if (cs.content !== 'none' && cs.position === 'absolute') { w = Math.max(w, parseFloat(cs.width) || 0); h = Math.max(h, parseFloat(cs.height) || 0); } }
    if (w < 43.5 || h < 43.5) out.taps.push(`${tag(e)} ${Math.round(w)}x${Math.round(h)}`);
  }
  /* text sizes, words under the notch */
  let min = Infinity, minAt = '';
  out.small = []; out.notch = [];
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange();
  while (tw.nextNode()) {
    const t = tw.currentNode, el = t.parentElement;
    if (!t.data.trim() || !el || el.closest('script, style, svg, noscript, template') || !vis(el)) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs < min) { min = fs; minAt = tag(el); }
    if (fs < 12) out.small.push(`${tag(el)} ${fs}px`);
    if (I.left || I.right) {
      range.selectNodeContents(t);
      for (const r of range.getClientRects()) if (r.width > 1 && r.bottom > 0 && r.top < innerHeight * 4 && (r.left < I.left - 0.5 || r.right > vw - I.right + 0.5) && !el.closest('[data-bleed], .s4-site-stage')) { out.notch.push(`${tag(el)} at ${Math.round(r.left)}..${Math.round(r.right)}`); break; }
    }
  }
  out.minText = min === Infinity ? 0 : min; out.minAt = minAt;
  out.fields = [...document.querySelectorAll('input:not([type="checkbox"], [type="radio"], [type="range"], [type="hidden"], [type="color"], [type="file"], [type="button"], [type="submit"]), select, textarea')]
    .filter((e) => (e.closest('label, .s4-text-field, .s4-search') ? vis(e.closest('label, .s4-text-field, .s4-search')) : vis(e)) && parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => `${tag(e)} ${parseFloat(getComputedStyle(e).fontSize)}px`);
  /* headings never split a word */
  out.split = [];
  for (const hd of document.querySelectorAll('h1, h2, h3, .s4-hero-title, .s4-site-title')) {
    if (!vis(hd)) continue;
    const words = document.createTreeWalker(hd, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      const t = words.currentNode, re = /\S+/g; let w;
      while ((w = re.exec(t.data))) {
        range.setStart(t, w.index); range.setEnd(t, w.index + w[0].length);
        const lines = new Set([...range.getClientRects()].filter((r) => r.width > 0.5).map((r) => Math.round(r.top)));
        if (lines.size > 1) out.split.push(`${tag(hd)}: "${w[0]}"`);
      }
    }
    if (hd.scrollWidth > hd.clientWidth + 1) out.split.push(`${tag(hd)} is ${hd.scrollWidth - hd.clientWidth}px wider than its box`);
  }
  const h1 = document.querySelector('h1'); out.h1 = h1 ? Math.round(parseFloat(getComputedStyle(h1).fontSize)) : 0;
  /* tables and code */
  out.tables = []; out.code = [];
  for (const t of document.querySelectorAll('table')) {
    if (!vis(t)) continue;
    const r = t.getBoundingClientRect();
    let sc = t.parentElement; while (sc && sc !== document.body && !/auto|scroll/.test(getComputedStyle(sc).overflowX)) sc = sc.parentElement;
    const box = sc && sc !== document.body ? sc.getBoundingClientRect() : null;
    if (r.left >= I.left - 0.5 && r.right <= vw - I.right + 0.5) out.tables.push('fits');
    else if (box && box.right <= vw + 0.5 && box.left >= -0.5) out.tables.push('scrolls');
    else out.tables.push(`CUT ${tag(t)} ${Math.round(r.left)}..${Math.round(r.right)}`);
  }
  for (const pre of document.querySelectorAll('pre')) {
    if (!vis(pre)) continue;
    const r = pre.getBoundingClientRect(), ox = getComputedStyle(pre).overflowX, over = pre.scrollWidth > pre.clientWidth + 1;
    if (r.right > vw - I.right + 0.5 || r.left < I.left - 0.5) out.code.push(`CUT ${tag(pre)} past the screen ${Math.round(r.left)}..${Math.round(r.right)}`);
    else if (over && !/auto|scroll/.test(ox)) out.code.push(`CUT ${tag(pre)} overflow ${ox}`);
    else out.code.push(over ? 'scrolls' : 'fits');
  }
  /* footer */
  const f = document.querySelector('.s4-site-footer');
  if (f) {
    const fr = f.getBoundingClientRect(); let last = 0;
    for (const e of f.querySelectorAll('*')) if (vis(e) && e.children.length === 0) last = Math.max(last, e.getBoundingClientRect().bottom);
    out.footerPad = Math.round(fr.bottom - last);
  }
  return out;
}

/* the header, read in the page (at rest, or stuck after a scroll) */
function header(I) {
  const h = document.querySelector('.s4-site-header'); if (!h) return null;
  const r = h.getBoundingClientRect(), cs = getComputedStyle(h);
  const bf = cs.backdropFilter && cs.backdropFilter !== 'none' ? cs.backdropFilter : (cs.webkitBackdropFilter || 'none');
  const parts = [...h.querySelectorAll('.s4-site-logo, a[href], button')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 && getComputedStyle(e).visibility !== 'hidden'; });
  const clear = parts.filter((e) => { const b = e.getBoundingClientRect(); return b.top < I.top - 0.5 || b.left < I.left - 0.5 || b.right > innerWidth - I.right + 0.5; }).map((e) => (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 20));
  const main = document.querySelector('main, .s4-docs'), under = main ? main.getBoundingClientRect().top < r.bottom - 1 : false;
  return { top: Math.round(r.top), h: Math.round(r.height), bottom: r.bottom, scrolled: h.hasAttribute('data-scrolled'), glass: /blur/.test(bf), shadow: cs.boxShadow, under, notClear: clear };
}

/* a panel opened by a button: where it is and what it covers */
function panelState({ sel, I }) {
  const b = document.querySelector(sel); if (!b) return null;
  const m = document.getElementById(b.getAttribute('aria-controls') || '');
  const hd = document.querySelector('.s4-site-header'), hb = hd ? hd.getBoundingClientRect().bottom : 0;
  if (!m) return { missing: true };
  const r = m.getBoundingClientRect(), cs = getComputedStyle(m), br = b.getBoundingClientRect();
  const bf = cs.backdropFilter && cs.backdropFilter !== 'none' ? cs.backdropFilter : (cs.webkitBackdropFilter || 'none');
  const hit = br.width ? document.elementFromPoint(br.left + br.width / 2, br.top + br.height / 2) : null;
  const rows = [...m.querySelectorAll('a[href], button')].filter((e) => e.getBoundingClientRect().height > 1);
  return {
    expanded: b.getAttribute('aria-expanded'), open: m.hasAttribute('data-open'), shown: m.getClientRects().length > 0 && cs.display !== 'none',
    top: r.top, bottom: r.bottom, left: r.left, right: r.right, headerBottom: hb, buttonBottom: br.bottom, buttonCovered: !!hit && !b.contains(hit) && m.contains(hit),
    glass: /blur/.test(bf), edge: cs.boxShadow !== 'none' || (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || parseFloat(cs.borderTopWidth) > 0,
    short: rows.map((e) => { let h = e.getBoundingClientRect().height; const a = getComputedStyle(e, '::after'); if (a.content !== 'none' && a.position === 'absolute') h = Math.max(h, parseFloat(a.height) || 0); return [e, h]; })
      .filter(([, h]) => h < 43.5).map(([e, h]) => `${e.textContent.trim().slice(0, 16)} ${Math.round(h)}`),   /* the hit area, as for every target: a button's ::after is its 48px target */
    focusIn: m.contains(document.activeElement), focusOnButton: document.activeElement === b, vh: innerHeight, vw: innerWidth,
  };
}

/* ---------- run ---------- */
let browser;
try { browser = await pw[BROWSER].launch(BROWSER === 'chromium' ? { args: ['--disable-lcd-text'] } : {}); } catch (e) { console.error(`${BROWSER} is not installed (npx playwright install ${BROWSER})`); process.exit(2); }
const rows = [], problems = [], media = {};
const bad = (page, view, what) => problems.push(`${page} [${view}] ${what}`);
/* the page first ends its own scroll (a link chosen in the menu glides to its heading for up to 0.75 s, longer than the menu takes to go:
   decision 0153): a jump put into it lands somewhere between */
const still = (p) => p.evaluate(async () => { for (let n = 0, last = scrollY, i = 0; n < 6 && i < 300; i++) { await new Promise((r) => requestAnimationFrame(r)); n = scrollY === last ? n + 1 : 0; last = scrollY; } });
const scrollTo = async (p, y) => { await still(p); await p.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y); await Q.quiet(p); };

async function panelFlow(p, sel, label, I, page, view, y) {
  const r = { label, ok: true, notes: [] };
  const fail = (w) => { r.ok = false; r.notes.push(w); bad(page, view, `${label}${y ? ' (scrolled)' : ''}: ${w}`); };
  const btn = p.locator(sel).first();
  if (!(await btn.isVisible())) return null;
  /* a finger on the button where it is drawn (nothing scrolls first, as nothing does under a finger); when something covers
     it, that is the finding (Escape closes what is open, and the run goes on) */
  const tapButton = async (why, again) => {
    const at = await p.evaluate((sel) => {
      const b = document.querySelector(sel), r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (y < 0 || y > innerHeight) { b.scrollIntoView({ block: 'center', behavior: 'instant' }); return { scroll: true }; }
      const hit = document.elementFromPoint(x, y);
      return { x: Math.round(x), y: Math.round(y), covered: !hit || b.contains(hit) ? null : (hit.closest('[class]') || hit).className.toString().split(/\s+/).slice(0, 2).join('.') };
    }, sel);
    if (at.scroll) { if (again) { fail(`${why}: the button is off the screen`); return; } await Q.quiet(p); return tapButton(why, true); }
    if (at.covered) { fail(`${why}: the button cannot be tapped, .${at.covered} covers it`); await p.keyboard.press('Escape'); }
    else await p.touchscreen.tap(at.x, at.y);
    await Q.quiet(p);
  };
  await scrollTo(p, y);
  await tapButton('to open');
  let s = await p.evaluate(panelState, { sel, I });
  if (!s || s.missing) { fail('no panel'); return r; }
  if (!(s.expanded === 'true' && s.open && s.shown)) fail(`did not open (aria-expanded ${s.expanded}, data-open ${s.open})`);
  else {
    if (s.top < s.headerBottom - 0.5) fail(`covers the header: its top ${Math.round(s.top)} is above the header's bottom ${Math.round(s.headerBottom)}`);
    if (s.top < I.top - 0.5) fail(`under the status bar: top ${Math.round(s.top)} < ${I.top}`);
    if (s.bottom > s.vh - I.bottom + 0.5) fail(`past the bottom inset: bottom ${Math.round(s.bottom)} > ${s.vh - I.bottom}`);
    if (s.left < I.left - 0.5 || s.right > s.vw - I.right + 0.5) fail(`under the sides: ${Math.round(s.left)}..${Math.round(s.right)} in ${I.left}..${s.vw - I.right}`);
    if (s.buttonCovered) fail('covers the button that opened it');
    if (!s.glass) fail('not glass');
    if (!s.edge) fail('no glass edge');
    if (s.short.length) fail(`rows under 44: ${s.short.join(', ')}`);
    r.top = Math.round(s.top); r.headerBottom = Math.round(s.headerBottom);
  }
  /* a second tap on the button closes it (when the button can be tapped) */
  if (!s.buttonCovered) {
    await tapButton('a second tap');
    s = await p.evaluate(panelState, { sel, I });
    if (s.expanded !== 'false' || s.shown) fail('a second tap on the button did not close it');
  } else await p.keyboard.press('Escape').then(() => Q.quiet(p));
  /* a tap outside */
  await scrollTo(p, y);
  await tapButton('to open');
  const at = await p.evaluate(({ sel, I }) => {   /* a spot on the page that is no control and not the panel (a tap there must not follow a link) */
    const b = document.querySelector(sel), m = document.getElementById(b.getAttribute('aria-controls') || '');
    for (let y = innerHeight - I.bottom - 10; y > I.top + 10; y -= 16) for (const x of [I.left + 6, innerWidth / 2, innerWidth - I.right - 6]) {
      const e = document.elementFromPoint(x, y);
      if (e && !(m && m.contains(e)) && !e.closest('a, button, input, select, textarea, label, summary, [tabindex], [role="button"], .s4-site-header')) return [Math.round(x), Math.round(y)];
    }
    return null;
  }, { sel, I });
  /* the tap may land on anything: its click is cancelled, so it follows no link; the panel closes on the touch itself */
  await p.evaluate(() => document.addEventListener('click', (e) => e.preventDefault(), { capture: true, once: true }));
  if (at) await p.touchscreen.tap(at[0], at[1]); else await p.keyboard.press('Escape');
  await Q.quiet(p);
  s = await p.evaluate(panelState, { sel, I });
  if (!s) { fail('a tap outside left the page'); return r; }
  if (s.expanded !== 'false' || s.shown) fail('a tap outside did not close it');
  /* Escape, focus back on the button */
  await scrollTo(p, y);
  await tapButton('to open');
  await p.keyboard.press('Escape'); await Q.quiet(p);
  s = await p.evaluate(panelState, { sel, I });
  if (s.expanded !== 'false' || s.shown) fail('Escape did not close it');
  else if (!s.focusOnButton) fail('Escape did not give focus back to the button');
  /* choosing a link closes it */
  await scrollTo(p, y);
  await tapButton('to open');
  const link = await p.evaluate((sel) => { const b = document.querySelector(sel), m = document.getElementById(b.getAttribute('aria-controls')); const a = m && [...m.querySelectorAll('a[href^="#"]')].find((x) => x.getBoundingClientRect().height > 1); if (!a) return false; a.setAttribute('data-test-link', ''); return true; }, sel);
  if (link) {
    await p.locator('[data-test-link]').first().tap({ timeout: 2500 }).catch(() => fail('its link cannot be tapped')); await Q.quiet(p);
    s = await p.evaluate(panelState, { sel, I });
    if (s.expanded !== 'false' || s.shown) fail('choosing a link did not close it');
    await p.evaluate(() => document.querySelectorAll('[data-test-link]').forEach((x) => x.removeAttribute('data-test-link')));
  } else { await p.keyboard.press('Escape'); await Q.quiet(p); }
  return r;
}

for (const page of PAGES) {
  for (const v of VIEWS) {
    const I = v.inset, key = [I.top, I.right, I.bottom, I.left].join(',');
    const ctx = await browser.newContext({ viewport: { width: v.w, height: v.h }, screen: { width: v.w, height: v.h }, deviceScaleFactor: 3, isMobile: BROWSER !== 'firefox', hasTouch: true, userAgent: UA, colorScheme: v.scheme });
    ctx.setDefaultTimeout(8000);
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await Q.arm(p);
    await p.goto(`${ORIGIN}/_inset/${key}/${page}`, { waitUntil: 'load' }); await Q.ready(p);
    for (const e of errs) bad(page, v.name, `script error: ${e}`);
    const m = await p.evaluate(measure, I);
    media.coarse = m.coarse; media.hoverNone = m.hoverNone;
    const rest = await p.evaluate(header, I);
    const docH = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    await scrollTo(p, Math.min(900, docH));
    const stuck = await p.evaluate(header, I);
    await scrollTo(p, 0);
    /* the menu at the top of the page and scrolled; the docs panel at the top (its button scrolls with the page) */
    const url = p.url().split('#')[0], flow = async (sel, label, y) => {
      const r = await panelFlow(p, sel, label, I, page, v.name, y).catch((e) => { bad(page, v.name, `${label}: the test could not go on: ${e.message.split('\n')[0]}`); return { ok: false }; });
      if (p.url().split('#')[0] !== url) { bad(page, v.name, `${label}: the page left for ${p.url()}`); await p.goto(url, { waitUntil: 'load' }); await Q.ready(p); }
      return r;
    };
    const menuTop = await flow('.s4-site-menu-button', 'menu', 0);
    const menuDown = menuTop ? await flow('.s4-site-menu-button', 'menu', Math.min(900, docH)) : null;
    const docs = await flow('[data-site-panel]', 'docs panel', 0);
    await scrollTo(p, docH);
    const end = await p.evaluate(measure, I);   /* the footer, read at the end of the page */
    await ctx.close();

    /* judge */
    if (m.sideways) bad(page, v.name, `${m.sideways}px sideways scroll: ${(m.wide || []).join(', ')}`);
    if (m.taps.length) bad(page, v.name, `${m.taps.length} tap target(s) under 44: ${m.taps.slice(0, 8).join('; ')}`);
    if (m.minText < 12) bad(page, v.name, `text under 12px: ${m.small.slice(0, 5).join('; ')}`);
    if (m.fields.length) bad(page, v.name, `field text under 16px (Safari zooms in on focus): ${m.fields.join('; ')}`);
    if (m.split.length) bad(page, v.name, `a heading splits a word: ${m.split.slice(0, 4).join('; ')}`);
    if (m.notch.length) bad(page, v.name, `words under the notch: ${m.notch.slice(0, 4).join('; ')}`);
    for (const t of m.tables.filter((x) => /^CUT/.test(x))) bad(page, v.name, `table ${t}`);
    for (const c of m.code.filter((x) => /^CUT/.test(x))) bad(page, v.name, `code ${c}`);
    if (rest) {
      if (rest.scrolled || rest.glass || rest.shadow !== 'none') bad(page, v.name, `header at rest is not plain: data-scrolled ${rest.scrolled}, glass ${rest.glass}, edge ${rest.shadow}`);
      if (rest.notClear.length) bad(page, v.name, `header at rest under a safe area: ${rest.notClear.join(', ')}`);
    }
    if (stuck) {
      if (stuck.top !== 0) bad(page, v.name, `header not stuck to the top when scrolled (top ${stuck.top})`);
      /* a page that fits its screen has nothing to pass under the header (the sign-in page at 430 by 932): there it stays plain */
      if (docH < 1) { if (stuck.scrolled || stuck.glass) bad(page, v.name, `the page does not scroll, and its header is glass`); }
      else if (!stuck.scrolled || !stuck.glass) bad(page, v.name, `header with content under it is not glass (data-scrolled ${stuck.scrolled}, glass ${stuck.glass})`);
      if (docH >= 1 && (!/inset/.test(stuck.shadow) || !/-\d/.test(stuck.shadow.replace(/rgba?\([^)]*\)|color\([^)]*\)|oklch\([^)]*\)/g, '')))) bad(page, v.name, `stuck header's edge is not one line at its bottom: ${stuck.shadow}`);
      if (stuck.notClear.length) bad(page, v.name, `stuck header under a safe area: ${stuck.notClear.join(', ')}`);
    }
    if (end.footerPad != null && end.footerPad < I.bottom + 16) bad(page, v.name, `footer ends ${end.footerPad}px from its last line: under the home indicator (needs ${I.bottom + 16})`);
    const tbl = [...new Set([...m.tables, ...end.tables])].map((x) => x.replace(/ .*/, '')), code = [...new Set([...m.code, ...end.code])].map((x) => x.replace(/ .*/, ''));
    const pm = (x) => (x == null ? '-' : x.ok ? `ok ${x.top}/${x.headerBottom}` : 'FAIL');
    rows.push([page.replace('templates/', ''), v.name, m.sideways ? m.sideways + 'px' : 'ok', String(m.taps.length), `${m.minText}px`, String(m.fields.length), m.split.length ? 'FAIL' : 'ok',
      rest ? `${rest.h}/${stuck ? stuck.h : '-'}` : '-', rest ? `${rest.glass ? 'glass' : 'solid'}>${stuck && stuck.glass ? 'glass' : 'solid'}` : '-', rest && stuck ? (rest.notClear.length || stuck.notClear.length ? 'FAIL' : 'ok') : '-',
      pm(menuTop), pm(menuDown), pm(docs), tbl.join(',') || '-', code.join(',') || '-', end.footerPad == null ? '-' : end.footerPad + 'px', I.left || I.right ? (m.notch.length ? String(m.notch.length) : 'ok') : '-']);
  }
}
await browser.close(); server.close();

/* a profile with insets must have rewritten something, or the simulation proved nothing */
for (const v of VIEWS) { const I = v.inset, key = [I.top, I.right, I.bottom, I.left].join(','); if ((I.top || I.right || I.bottom || I.left) && !rewrites.get(key)) problems.push(`[${v.name}] no env(safe-area-inset-*) was rewritten: the safe areas were not simulated`); }

const HEAD = ['page', 'view', 'sideways', 'taps<44', 'min text', 'fields<16', 'words', 'header h rest/stuck', 'glass rest>stuck', 'header clear', 'menu top', 'menu scrolled', 'docs panel', 'tables', 'code', 'footer pad', 'notch'];
const widths = HEAD.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)));
const line = (r) => '| ' + r.map((c, i) => String(c).padEnd(widths[i])).join(' | ') + ' |';
console.log(`\nThe website layouts on a phone, in ${BROWSER} (issue #32). Safe areas simulated by rewriting env(safe-area-inset-*): ${[...rewrites].map(([k, n]) => `${k} (${n} rewritten)`).join(', ')}.`);
console.log(`media: (pointer: coarse) ${media.coarse}, (hover: none) ${media.hoverNone} (what a phone reports)`);
console.log('menu: "ok <panel top>/<header bottom>"; header h: its height at the top of the page / stuck after a scroll; footer pad: from its last line to the bottom of the page.\n');
console.log(line(HEAD)); console.log('|' + widths.map((w) => '-'.repeat(w + 2)).join('|') + '|');
for (const r of rows) console.log(line(r));
console.log(`\n${problems.length} problem(s)${problems.length ? ':' : '.'}`);
for (const x of problems) console.log('  FAIL ' + x);
process.exit(problems.length ? 1 : 0);
