#!/usr/bin/env node
/* Words and glass leave together (decision 0153, issue 226), on the real components: tests/fixtures/closing.html has one of each thing
   that opens over the page. Five parts (--part=held | live | boxes | detail | sheets; the sheets only with --shots):
   held    each way out is held and stepped through at 60 frames a second. In each frame the page is asked how much of the glass is left,
           how much of each word, where both are and whether a word changed size; on a phone in the dark pictures at a few moments are held
           against that, because a browser can fail to draw what its styles say (issue 202: Safari's engine dropped the moving glass and
           left the words). It fails when a word is more or less there than its glass, stands outside it or changes size, when it takes
           as long as opening, and when it does not go as far, that way and that long as its pick says (a menu 8px in 120 ms, a panel 40 in 180).
   live    on the real clock: reduced motion, closed as it opens, opened again half way, fast presses, another layer opening, Escape and Back,
           S4.destroy and a removed element, the promise an app waits for, a press on the page behind, and no layout and no style read
   sheets  pictures to look at, --shots=<folder>: the menu, the panel, the question and the bar, moment by moment, light and dark
   boxes   the bar for picked rows where a box in the page clips it (tests/fixtures/closing-box.html): nothing around it moves as it steps out of
           the box, and picking a row again half way puts it back in the box with no jump
   detail  a table beside its detail (tests/fixtures/closing-detail.html): the bar, a menu, a panel or a question on its way out while the detail
           opens, closes or the person goes Back: one step at a time, nothing left on the screen, the focus never lost
   --root=<checkout> runs it on another copy of Orion (it must fail on one from before 0153; copy the fixture there first).
     node tests/closing.mjs [--browser=chromium|webkit|firefox] [--part=live] [--only=menu,panel] [--shots=tests/out/closing] */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import * as Q from '../skill/orion/scripts/quiet.mjs';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([\w-]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const here = resolve(dirname(fileURLToPath(import.meta.url)), '..'), root = args.root ? resolve(args.root) : here, engine = args.browser || 'chromium', shots = typeof args.shots === 'string' ? resolve(args.shots) : '';
const part = (p) => (args.part ? args.part === p : p !== 'sheets' || !!shots), only = args.only && String(args.only).split(',');
let pw; try { pw = await import('playwright'); } catch { pw = createRequire(join(here, 'x.js'))('playwright'); }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => { const f = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise((r) => server.listen(0, r));
const DETAIL_ = `http://localhost:${server.address().port}/tests/fixtures/closing-detail.html`, BOX_ = `http://localhost:${server.address().port}/tests/fixtures/closing-box.html`, URL_ = `http://localhost:${server.address().port}/tests/fixtures/closing.html`;
const browser = await pw[engine].launch();
let bad = 0; const fail = (m) => { bad++; console.log('FAIL', m); }, say = (ok, m, more) => (ok ? console.log('ok  ', m) : fail(m + (more === undefined ? '' : ' ' + JSON.stringify(more))));
if (shots) mkdirSync(shots, { recursive: true });

/* ---------- in the page ---------- */
const PROBE = () => {
  const P = window.__closing = {};
  const words = (s) => { const out = [], w = document.createTreeWalker(s, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeValue.trim() && n.parentElement.getClientRects().length && !n.parentElement.closest('.s4-visually-hidden')) out.push(n); return out; };
  const nap = P.nap = (ms) => new Promise((r) => setTimeout(r, ms)), frame = P.frame = () => new Promise((r) => requestAnimationFrame(r));
  P.el = {};
  P.surface = (id) => { const c = CLOSING[id]; return P.el[id] && P.el[id].isConnected ? P.el[id] : (P.el[id] = typeof c.el === 'string' ? document.getElementById(c.el) : c.el()); };
  P.gone = (s) => !s || !s.getClientRects().length;
  P.mine = (s) => document.getAnimations().filter((a) => a.effect && a.effect.target && s.contains(a.effect.target) && !a.transitionProperty && a.effect.getComputedTiming().endTime < 5000);
  P.long = (l) => l.reduce((m, a) => Math.max(m, a.effect.getComputedTiming().endTime), 0);
  P.open = (id) => { CLOSING[id].open(); P.el[id] = 0; return P.long(P.mine(P.surface(id))); };   /* how long opening takes: the longest of what starts in the click */
  P.close = (id) => CLOSING[id].close();
  /* a tooltip goes by a timer, so the first animation is waited for */
  P.hold = async (id) => {
    const s = P.surface(id), was = new Set(document.getAnimations()); P.close(id);
    for (let n = 0; n < 5 && !P.mine(s).some((a) => !was.has(a)); n++) await frame();
    P.all = document.getAnimations().filter((a) => !was.has(a) && !a.transitionProperty && a.effect && a.effect.target); P.all.forEach((a) => { a.pause(); a.currentTime = 0; });
    for (let n = 0; n < 3; n++) await frame();   /* a bar steps out of its box in the second frame; that it is in time for it is looked at on the real clock (boxes) */
    return P.long(P.mine(s).filter((a) => P.all.includes(a)));
  };
  P.at = (t) => { P.all.forEach((a) => { a.currentTime = t; }); };
  P.finish = () => { P.all.forEach((a) => { try { a.finish(); } catch (e) { /* cancelled */ } }); };
  P.look = (id) => {
    const s = P.surface(id), r = s.getBoundingClientRect(), own = +getComputedStyle(s).opacity, box = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    let glass = own;
    if (s.hasAttribute('data-s4-emerge')) {
      const ls = getComputedStyle(s, '::after'), m = new DOMMatrix(ls.transform === 'none' ? undefined : ls.transform), [ox, oy] = ls.transformOrigin.split(' ').map(parseFloat);
      glass *= +ls.opacity; box.left = r.left + ox - ox * m.a + m.e; box.right = r.left + ox + (r.width - ox) * m.a + m.e; box.top = r.top + oy - oy * m.d + m.f; box.bottom = r.top + oy + (r.height - oy) * m.d + m.f;
    }
    const list = words(s).map((n) => {
      let o = 1, size = 1; for (let e = n.parentElement; e; e = e.parentElement) { const cs = getComputedStyle(e); o *= +cs.opacity; if (cs.transform !== 'none') { const m = new DOMMatrix(cs.transform); size *= m.a * m.d; } if (e === s) break; }
      const g = document.createRange(); g.selectNodeContents(n); const b = g.getBoundingClientRect();
      return { text: n.nodeValue.trim().slice(0, 20), o, size, left: b.left, top: b.top, right: b.right, bottom: b.bottom };
    });
    return { glass, box, words: list, dim: s.matches('dialog:modal') && getComputedStyle(s, '::backdrop').backgroundImage + getComputedStyle(s, '::backdrop').backgroundColor !== 'nonergba(0, 0, 0, 0)' ? +getComputedStyle(s, '::backdrop').opacity : null };
  };
  /* how far a box in the page cuts into it (the edge of the screen is no box, and a layer over the page has none) */
  P.cut = (id) => {
    const s = P.surface(id), r = s.getBoundingClientRect(); let far = 0, e = s, pos = getComputedStyle(s).position;
    if (s.matches('dialog:modal, :popover-open')) return 0;
    while (pos !== 'fixed' && (e = e.parentElement) && e !== document.body) {
      const cs = getComputedStyle(e); if (pos === 'absolute' && cs.position === 'static') continue;
      const b = e.getBoundingClientRect(); if (cs.overflowY !== 'visible') far = Math.max(far, r.bottom - b.bottom, b.top - r.top); if (cs.overflowX !== 'visible') far = Math.max(far, r.right - b.right, b.left - r.left);
      pos = cs.position;
    }
    return far;
  };
  /* as at rest: there, whole, on its own glass */
  P.whole = (id) => { const s = P.surface(id), cs = getComputedStyle(s); return P.gone(s) ? 'gone' : cs.opacity === '1' && cs.transform === 'none' && !s.hasAttribute('data-s4-emerge') && !s.inert && P.look(id).words.every((w) => w.o === 1) ? 'whole' : `opacity ${cs.opacity}, ${cs.transform}, ${s.inert ? 'inert, ' : ''}${s.hasAttribute('data-s4-emerge') ? 'on its layer' : ''}`; };
};
/* the pictures: mean color of a cell in the picture at rest, in the last one and in this one. What the styles say is left of the
   surface must be left in the pixels: of the glass between the words, and of each word (its box, wherever it is by now) */
const PIXELS = async ({ pics, rest, now, left, edge }) => {
  const read = async (b64) => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height); };
  const [p0, p, pe] = await Promise.all(pics.map(read)), W = p.width, H = p.height;
  const stat = (d, x0, y0, w, h) => { let n = 0, a = 0, b = 0; for (let y = Math.round(y0); y < Math.round(y0) + h; y++) for (let x = Math.round(x0); x < Math.round(x0) + w; x++) { if (x < 0 || y < 0 || x >= W || y >= H) return null; const i = (y * W + x) * 4, v = (d.data[i] + d.data[i + 1] + d.data[i + 2]) / 3; n++; a += v; b += v * v; } a /= n; return { mean: a, dev: Math.sqrt(Math.max(0, b / n - a * a)) }; };
  const out = { cells: 0, glassErr: 0, words: 0, wordsLeft: 0 };
  const hit = (list, x, y) => list.some((r) => x + 6 > r.left - 3 && x < r.right + 3 && y + 6 > r.top - 3 && y < r.bottom + 3);
  const L = Math.max(rest.box.left, now.box.left) + 14, R = Math.min(rest.box.right, now.box.right) - 20, T = Math.max(rest.box.top, now.box.top) + 6, B = Math.min(rest.box.bottom, now.box.bottom, edge) - 12;
  for (let y = T; y < B; y += 6) for (let x = L; x < R; x += 6) {
    if (hit(rest.solid, x, y) || hit(now.solid, x, y)) continue;
    const a = stat(p0, x, y, 6, 6), b = stat(p, x, y, 6, 6), c = stat(pe, x, y, 6, 6); if (!a || !b || !c || Math.abs(a.mean - c.mean) < 12) continue;
    out.cells++; out.glassErr += (b.mean - c.mean) / (a.mean - c.mean) - left;
  }
  rest.words.forEach((w, i) => {
    const n = now.words[i], ww = Math.floor(w.right - w.left), wh = Math.floor(w.bottom - w.top); if (ww < 8 || wh < 8 || n.bottom > edge) return;
    const a = stat(p0, w.left, w.top, ww, wh), b = stat(p, n.left, n.top, ww, wh), c = stat(pe, n.left, n.top, ww, wh); if (!a || !b || !c || a.dev < 12 || c.dev > a.dev / 4) return;
    out.words++; out.wordsLeft += b.dev / a.dev;
  });
  if (out.cells) out.glassErr /= out.cells;
  if (out.words) out.wordsLeft /= out.words;
  return out;
};
/* icons, what has the focus (its ring goes as the focus goes back) and whatever has a fill of its own: with the words, all that is not plain glass */
const SOLID = (id) => [...window.__closing.surface(id).querySelectorAll('*')].filter((e) => e.matches('.s4-icon, input, :focus, [data-active]') || getComputedStyle(e).backgroundImage !== 'none' || !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(getComputedStyle(e).backgroundColor)).map((e) => { const r = e.getBoundingClientRect(); const m = e.matches(':focus') ? 6 : 0; return { left: r.left - m, top: r.top - m, right: r.right + m, bottom: r.bottom + m }; });

async function page(o, url = URL_) { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, ...o }); const pg = await ctx.newPage(); pg.on('pageerror', (e) => fail('page error: ' + e.message)); await Q.arm(pg); await pg.addInitScript(PROBE); await pg.goto(url); await Q.ready(pg); return pg; }
const lab = await (await browser.newContext()).newPage();   /* reads the pictures */
const ids = async (pg) => (await pg.evaluate(() => Object.entries(CLOSING).filter(([, c]) => !(c.narrow && innerWidth >= 600) && !(c.wide && innerWidth < 600)).map(([k]) => k))).filter((k) => !only || only.includes(k));
/* what the surface hangs from, or the app the bar stands in, in view */
const bring = (pg, id) => pg.evaluate((id) => { const c = CLOSING[id], e = /bar$/.test(id) && id !== 'snackbar' ? document.getElementById(c.el) : document.getElementById(c.from || ''); scrollTo(0, 0); if (id === 'sheet' && !document.getElementById('x-sheet').open) SHEET(); if (c.box) return document.getElementById(c.box).scrollIntoView({ block: 'center' }); if (e) { const p = e.closest('.cl-app') || e, y = p.getBoundingClientRect().top; if (y > innerHeight - 380) scrollTo(0, y - 200); } }, id);
const tidy = async (pg, id) => { await pg.evaluate((id) => { const c = CLOSING[id]; if (c.after) c.after(); }, id); await Q.quiet(pg); };

/* ---------- held ---------- */
/* the pixels are read on one flat color with no dimming, so what is left of the surface is a plain mix of two pictures */
const FLAT = `body::after { content: ""; position: fixed; inset: 0; z-index: 1; background: rgb(196, 64, 64); } dialog::backdrop { background: none !important; }
  .cl-app { position: relative; z-index: 2; } .cl-app .s4-app { background: rgb(196, 64, 64); } .cl-app .s4-content > * { visibility: hidden; }`;
const PICK = { menu: [8, 120], panel: [40, 180] };
if (part('held')) for (const [where, o, flat, url] of [['390 dark, pictures', { colorScheme: 'dark' }, true], ['390 light', { colorScheme: 'light' }], ['1280 light', { colorScheme: 'light', viewport: { width: 1280, height: 800 } }], ['390 light, in a box', { colorScheme: 'light' }, false, BOX_], ['1280 light, in a box', { colorScheme: 'light', viewport: { width: 1280, height: 800 } }, false, BOX_]]) {
  const pg = await page(o, url); if (flat) await pg.addStyleTag({ content: FLAT });
  for (const id of await ids(pg)) {
    const name = `${where}, ${id}`, c = await pg.evaluate((id) => { const { from, back, phone, tight } = CLOSING[id]; return { from, back, phone, tight }; }, id);
    await bring(pg, id); await Q.quiet(pg);
    const opening = await pg.evaluate((id) => __closing.open(id), id); await pg.mouse.move(2, 2); await Q.quiet(pg);
    const at = async () => { const l = await pg.evaluate((id) => __closing.look(id), id); l.solid = flat ? (await pg.evaluate(SOLID, id)).concat(l.words) : []; return l; };
    const shot = async () => (await pg.screenshot()).toString('base64');
    const rest = await at(), p0 = flat && await shot();
    if (!rest.words.length) { fail(`${name}: nothing open`); continue; }
    const cause = c.from && await pg.evaluate((f) => { const r = document.getElementById(f).getClientRects()[0] || document.getElementById(f).closest('.s4-text-field').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, c.from);
    const end = await pg.evaluate((id) => __closing.hold(id), id);
    let cut = 0, apart = 0, when = 0, outside = 0, sized = 0, dim = 0, frames = 0; const kept = [], picks = new Set([0.15, 0.3, 0.45, 0.6].map((f) => Math.round(f * end / (1000 / 60))));
    for (let n = 0; n * 1000 / 60 <= end; n++) {
      const t = n * 1000 / 60; await pg.evaluate((t) => __closing.at(t), t);
      const l = await at(); frames++; if (l.glass > 0.02) cut = Math.max(cut, await pg.evaluate((id) => __closing.cut(id), id));
      for (const w of l.words) {
        const d = Math.abs(w.o - l.glass); if (d > apart) { apart = d; when = Math.round(t); }
        if (Math.abs(w.size - 1) > 0.001) sized++;
        if (w.o > 0.02) outside = Math.max(outside, l.box.left - w.left, w.right - l.box.right, l.box.top - w.top, w.bottom - l.box.bottom);
      }
      if (l.dim != null) dim = Math.max(dim, Math.abs(l.dim - l.glass));
      if (flat && picks.has(n)) kept.push({ t: Math.round(t), l, pic: await shot() });
    }
    await pg.evaluate((t) => __closing.at(t), end); const last = await at();
    await pg.evaluate(() => __closing.finish()); await Q.quiet(pg);
    if (!(await pg.evaluate((id) => __closing.gone(__closing.surface(id)), id))) fail(`${name}: still there after it closed`);
    await tidy(pg, id); const pe = flat && await shot();
    let px = '';
    if (flat) {
      const near = [];
      for (const k of kept) near.push({ t: k.t, left: k.l.glass, ...await lab.evaluate(PIXELS, { pics: [p0, k.pic, pe], rest, now: k.l, left: k.l.glass, edge: 844 }) });
      px = '; drawn ' + near.map((r) => `${r.t} ms ${Math.round(r.left * 100)}%: glass ${r.cells ? Math.round((r.left + r.glassErr) * 100) + '%' : '-'}, words ${r.words ? Math.round(r.wordsLeft * 100) + '%' : '-'}`).join(' | ');
      if (near.filter((r) => (r.cells > 5 || c.tight) && r.words).length < 3) fail(`${name}: too little glass and too few words in the pictures to tell`);
      for (const r of near) {
        if (r.cells && Math.abs(r.glassErr) > 0.05) fail(`${name}, ${r.t} ms: the picture shows ${Math.round((r.left + r.glassErr) * 100)}% of the glass, its styles say ${Math.round(r.left * 100)}%`);
        if (r.words && Math.abs(r.wordsLeft - r.left) > 0.08) fail(`${name}, ${r.t} ms: the picture shows ${Math.round(r.wordsLeft * 100)}% of the words, their styles say ${Math.round(r.left * 100)}%`);
      }
    }
    const dx = last.box.left - rest.box.left, dy = last.box.top - rest.box.top, went = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down', far = Math.hypot(dx, dy), [px_, ms] = PICK[c.back[0]], way = (!where.startsWith('1280') && c.phone) || c.back[1];
    console.log(`${name}: opens in ${Math.round(opening)} ms, closes in ${Math.round(end)}, ${far.toFixed(0)}px ${went}, ${frames} frames; words and glass at most ${(apart * 100).toFixed(1)}% apart${apart > 0.02 ? ` (at ${when} ms)` : ''}${px}`);
    if (apart > 0.02) fail(`${name}: at ${when} ms words and glass are ${(apart * 100).toFixed(0)}% apart`);
    if (outside > 0.5) fail(`${name}: a word stands ${outside.toFixed(1)}px outside its glass`);
    if (cut > 0.5) fail(`${name}: a box in the page cuts ${cut.toFixed(0)}px off it on its way`);
    if (sized) fail(`${name}: words change size`);
    if (dim > 0.02) fail(`${name}: the page behind is ${(dim * 100).toFixed(0)}% out of step with it`);
    if (end > opening || (end === opening && !c.tight)) fail(   /* a pill of loose words only fades in, as quick as it leaves */ `${name}: closing (${Math.round(end)} ms) is not quicker than opening (${Math.round(opening)} ms)`);
    if (last.glass > 0.01) fail(`${name}: ${last.glass} of it is left at the end`);
    if (Math.abs(far - px_) > 0.6 || Math.abs(end - ms) > 1) fail(`${name}: it goes ${far.toFixed(1)}px in ${Math.round(end)} ms; its pick is ${px_}px in ${ms}`);
    if (way ? went !== way : cause && dx * (cause[0] - (rest.box.left + rest.box.right) / 2) + dy * (cause[1] - (rest.box.top + rest.box.bottom) / 2) <= 0) fail(`${name}: it goes ${went}, not back to where it came from`);
  }
  await pg.context().close();
}

/* ---------- live ---------- */
if (part('live')) {
  const each = async (what, o, fn) => { const pg = await page(o), wrong = []; let n = 0; for (const id of await ids(pg)) { await bring(pg, id); await Q.quiet(pg); const x = await fn(pg, id); n++; if (x) wrong.push(id + ': ' + x); await pg.evaluate(async (id) => { const s = __closing.surface(id); if (!__closing.gone(s)) CLOSING[id].close(); }, id); await tidy(pg, id); } await pg.context().close(); say(!wrong.length, `${what} (${n} surfaces)`, wrong.length ? wrong : undefined); };
  const WIDE = { viewport: { width: 1280, height: 800 } };
  await Promise.all([   /* side by side: they mostly wait */
  each('less motion: gone in the next frame', { reducedMotion: 'reduce' }, async (pg, id) => { await pg.evaluate((id) => __closing.open(id), id); await Q.quiet(pg); const n = await pg.evaluate(async (id) => { __closing.close(id); let n = 0; if (id === 'tooltip') await __closing.nap(1); while (!__closing.gone(__closing.surface(id)) && n < 60) { await __closing.frame(); n++; } return n; }, id); return n > 1 && `${n} frames`; }),
  /* closed while it was still arriving: its glass never stands without its words, or they without it */
  each('closed as it opens: words and glass still leave as one', {}, async (pg, id) => { const r = await pg.evaluate(async (id) => { __closing.open(id); for (let n = 0; n < 4; n++) await __closing.frame(); const s = __closing.surface(id); __closing.close(id); if (id === 'tooltip') await __closing.nap(1); let worst = 0, n = 0; for (; n < 90 && !__closing.gone(s); n++) { const l = __closing.look(id); worst = Math.max(worst, ...l.words.map((w) => Math.abs(w.o - l.glass))); await __closing.frame(); } return [worst, n]; }, id); await Q.quiet(pg); return (r[0] > 0.02 || r[1] > 80) && `${Math.round(r[0] * 100)}% apart, ${r[1]} frames`; }),
  ...[{}, WIDE].map((o) => each(`opened again half way out, at ${o.viewport ? 1280 : 390}: it is there, whole, and closes again`, o, async (pg, id) => {
    await pg.evaluate((id) => __closing.open(id), id); await Q.quiet(pg);
    await pg.evaluate(async (id) => { __closing.close(id); await __closing.nap(50); if (id === 'submenu') document.getElementById('b-sub').click(); else CLOSING[id].open(); }, id); await Q.quiet(pg);
    const a = await pg.evaluate((id) => __closing.whole(id), id); if (a !== 'whole') return a;
    await pg.evaluate((id) => { __closing.close(id); }, id); await Q.quiet(pg); return !(await pg.evaluate((id) => __closing.gone(__closing.surface(id)), id)) && 'does not close again';
  }))]);
  /* what a button opens and closes: six presses leave it shut, seven leave it open */
  { const pg = await page(WIDE), out = {};
    for (const id of ['menu', 'select', 'date', 'color', 'tool', 'rich']) for (const n of [6, 7]) {
      await pg.evaluate(async ([id, n]) => { __closing.el[id] = 0; for (let i = 0; i < n; i++) { i % 2 && id !== 'tool' && id !== 'menu' ? CLOSING[id].close() : CLOSING[id].open(); if (!i) __closing.surface(id); await __closing.nap(45); } }, [id, n]); await Q.quiet(pg);
      const s = await pg.evaluate((id) => __closing.whole(id), id); if (s !== (n % 2 ? 'whole' : 'gone')) out[`${id}, ${n}`] = s;
      if (s !== 'gone') { await pg.evaluate((id) => { __closing.close(id); }, id); await Q.quiet(pg); }
    }
    say(!Object.keys(out).length, 'six fast presses leave it shut, seven leave it open', out);
    /* one layer closed by another that opens */
    const both = await pg.evaluate(async () => { const P = __closing; P.open('menu'); await P.nap(400); P.surface('menu'); P.open('select'); await P.nap(60); const l = P.look('menu'), w = Math.max(...l.words.map((x) => Math.abs(x.o - l.glass))); await P.nap(500); return [l.glass < 1, w < 0.02, P.gone(P.surface('menu')), P.whole('select')]; });
    say(JSON.stringify(both) === '[true,true,true,"whole"]', 'a menu that another one closes leaves as one, and the other is there', both);
    await pg.keyboard.press('Escape'); await Q.quiet(pg);
    /* the answer, once; focus back; the button lights up and goes out */
    const ask = await pg.evaluate(async () => {
      const P = __closing, b = document.getElementById('b-ask'), d = document.getElementById('c-ask'), said = []; d.addEventListener('s4-close', (e) => said.push(e.detail.value));
      const light = async () => { P.open('question'); await P.nap(400); let top = 0, then; const done = S4.dialog.close(d, 'delete').then(() => { then = [P.gone(d), document.activeElement === b]; }); for (const t = performance.now(); performance.now() - t < 420;) { top = Math.max(top, +getComputedStyle(b, '::before').opacity); await P.frame(); } await done; return [top, then, +getComputedStyle(b, '::before').opacity]; };
      const on = await light(); document.documentElement.dataset.motion = 'reduced'; const off = await light(); delete document.documentElement.dataset.motion; return { on, off, said };
    });
    say(ask.on[0] > 0.2 && ask.on[0] < 0.3 && ask.on[2] < 0.13 && ask.off[0] < 0.13, 'the button that asked lights up for a moment, and not with less motion', ask);
    say(ask.on[1].every(Boolean) && ask.said.join() === 'delete,delete', 'the promise of close() comes when it is gone and the focus is back; s4-close says the answer once', ask);
    await pg.evaluate(() => history.pushState({}, '', '#trips'));
    for (const [how, go] of [['Escape', () => pg.keyboard.press('Escape')], ['Back', () => pg.goBack().catch(() => {})]]) {
      await pg.evaluate(() => { document.getElementById('b-panel').focus(); __closing.open('panel'); }); await Q.quiet(pg); const url = pg.url(); await go(); await Q.quiet(pg);
      say(await pg.evaluate(() => !document.getElementById('c-panel').open && document.activeElement.id === 'b-panel') && pg.url() === url, `${how} puts a panel away, the focus is on its button and the page stays`);
    }
    /* Orion let go of, or the element taken out, half way */
    const mid = await pg.evaluate(async () => {
      const P = __closing, out = {}, locked = () => getComputedStyle(document.documentElement).overflow + getComputedStyle(document.body).overflow, free = locked();
      for (const how of ['destroy', 'remove']) for (const id of Object.keys(CLOSING)) {
        const c = CLOSING[id]; if (c.narrow) continue; if (how === 'remove' && !/^(menu|panel|question|tool)$/.test(id)) continue;
        P.el[id] = 0; c.open(); await P.nap(330); const s = P.surface(id); let done = 'never'; const p = c.close(); if (p && p.then) p.then(() => { done = 'yes'; }); else done = 'none'; await P.nap(50);
        const f = c.from && document.getElementById(c.from).closest('.s4-text-field');
        if (how === 'destroy') { S4.destroy(s); if (f) S4.destroy(f); } else s.remove(); await P.nap(300); if (c.after) c.after(); await P.nap(200);
        if (!P.gone(s) || done === 'never' || document.activeElement === null || locked() !== free) out[how + ' ' + id] = [P.gone(s), done, locked()];
        if (how === 'destroy') { S4.init(s); if (f) S4.init(f); }
      }
      return out;
    });
    say(!Object.keys(mid).length, 'S4.destroy, or the element removed, half way: it is gone, its promise comes, the page scrolls', mid);
    await pg.context().close(); }
  /* a press on the page while a panel is still leaving gets there; the second half of a double tap does not */
  for (const [what, again, want] of [['a press on the page behind a panel that leaves gets there', false, 1], ['the second tap of a double tap beside it does not', true, 0]]) {
    const pg = await page({ hasTouch: false }), b = await pg.locator('#b-count').boundingBox(), x = b.x + 20, y = b.y + 20;
    await pg.evaluate(() => { __closing.open('panel'); }); await Q.quiet(pg);
    if (again) { await pg.mouse.click(x, y); await pg.mouse.click(x, y); } else { await pg.evaluate(() => { CLOSING.panel.close(); }); await pg.mouse.click(x, y); }
    const mid = await pg.evaluate(() => document.getElementById('b-count').textContent); await Q.quiet(pg);
    say(mid === `Pressed ${want}` && await pg.evaluate(() => !document.getElementById('c-panel').open), what, mid); await pg.context().close();
  }
  /* from the press to the last frame: nothing is measured and nothing laid out (Chromium counts both) */
  if (engine === 'chromium') {
    const pg = await page({}), cdp = await pg.context().newCDPSession(pg); await cdp.send('Performance.enable');
    await pg.evaluate(() => { S4.util.say = () => {}; });   /* nor is what a screen reader hears */
    await pg.addStyleTag({ content: '.s4-icon *, .s4-arms { transition: none !important; }' });   /* a field's chevron turning is not the list leaving */
    await pg.evaluate(async () => { for (const id of ['menu', 'panel']) { __closing.open(id); await __closing.nap(400); __closing.close(id); await __closing.nap(300); } });   /* each spring is read once a page */
    const laid = async () => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'LayoutCount').value, out = {};
    await pg.evaluate(() => { window.READS = 0; for (const [o, k] of [[window, 'getComputedStyle'], [Element.prototype, 'getBoundingClientRect'], [Element.prototype, 'getClientRects'], [Element.prototype, 'getAnimations']]) { const f = o[k]; o[k] = function () { READS++; return f.apply(this, arguments); }; } });
    for (const id of await ids(pg)) {
      await bring(pg, id); await pg.evaluate((id) => { __closing.open(id); }, id); await Q.quiet(pg);
      const reads = await pg.evaluate(async (id) => {
        const T = S4.transition, was = { emerge: T.emerge, _show: T._show }; let c = 0, deep = 0;
        for (const k in was) T[k] = function (e, o) { const a = READS, out = k === 'emerge' ? o && o.open === false : !o; deep++; const p = was[k].apply(this, arguments); if (!--deep && out) c += READS - a; return p; };
        __closing.close(id); await __closing.frame(); Object.assign(T, was); await __closing.frame(); return c;
      }, id);
      const a = await laid(); await pg.evaluate(async () => { for (let n = 0; n < 3; n++) await __closing.frame(); }); const b = await laid();
      if (reads || b > a) out[id] = `${reads} reads, ${b - a} layouts`; await Q.quiet(pg); await tidy(pg, id);
    }
    say(!Object.keys(out).length, 'leaving reads no style and no size, and lays nothing out on the way', out); await pg.context().close();
  }
}

/* ---------- boxes ---------- */
if (part('boxes')) for (const [w, h] of [[390, 844], [1280, 900]]) {
  const pg = await page({ viewport: { width: w, height: h } }, BOX_), moved = {}, jumped = {}, all = await ids(pg);
  for (const id of all) for (const end of [false, true]) {
    await bring(pg, id); await Q.quiet(pg); await pg.evaluate((id) => { __closing.open(id); }, id); await Q.quiet(pg);
    const r = await pg.evaluate(async ([id, end]) => {
      const P = __closing, c = CLOSING[id], s = P.surface(id); let x = s.parentElement; while (x !== document.body && x.scrollHeight <= x.clientHeight + 1) x = x.parentElement;
      if (x === document.body) x = document.scrollingElement; if (c.box && x !== document.scrollingElement) x.scrollTop = end ? 1e6 : Math.min(20, x.scrollTop + 20);
      await P.frame(); await P.frame();
      const near = [...document.querySelectorAll('main *, #x-sheet *')].filter((e) => !s.contains(e) && e.getClientRects().length), look = () => near.map((e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width]; });
      const inside = near.map((e) => x.contains(e) && e !== x), was = look(), top = x.scrollTop, worst = [0, 0];   /* outside its scroller, and in it */
      const cmp = () => { const given = top - x.scrollTop; look().forEach((b, i) => { const d = Math.max(Math.abs(b[0] - was[i][0]), Math.abs(b[1] - was[i][1] - (inside[i] ? given : 0)), Math.abs(b[2] - was[i][2])); worst[+inside[i]] = Math.max(worst[+inside[i]], d); }); };
      let cut = 0; c.close();
      for (let n = 0; n < 60 && !P.gone(s); n++) { await P.frame(); await new Promise((r) => { const m = new MessageChannel(); m.port1.onmessage = r; m.port2.postMessage(0); }); cmp(); if (!P.gone(s) && +getComputedStyle(s).opacity > 0.02) cut = Math.max(cut, P.cut(id)); }   /* after each frame is drawn */
      await P.nap(60); cmp();
      return { worst, cut, given: top - x.scrollTop, room: Math.max(0, top - (x.scrollHeight - x.clientHeight)) };
    }, [id, end]);
    /* what is around it stands still; only a list read to its very end gives back the room the bar had, as it always has */
    if (r.cut > 0.5 || r.worst.some((d) => d > 0.5) || r.given < -0.5 || (!end && r.given > 0.5)) moved[`${id}${end ? ', at its end' : ''}`] = r;
    await Q.quiet(pg);
    /* half way out, a row is picked again */
    await pg.evaluate((id) => { __closing.open(id); }, id); await Q.quiet(pg);
    const j = await pg.evaluate(async (id) => {
      const P = __closing, s = P.surface(id), at = () => { const b = s.getBoundingClientRect(); return [b.left, b.top, b.width, b.height, +getComputedStyle(s).opacity]; }, css = s.style.cssText, far = (a, b) => Math.max(...a.slice(0, 4).map((v, i) => Math.abs(v - b[i])));
      const rest = at(); P.close(id); await P.nap(50);
      document.getAnimations().forEach((a) => { if (a.effect.target === s) { a.currentTime = 40; } }); const before = at(); CLOSING[id].open();
      document.getAnimations().forEach((a) => { if (a.effect.target === s) { a.pause(); a.currentTime = 0; } }); const after = at();
      document.getAnimations().forEach((a) => { if (a.effect.target === s) a.play(); }); await P.nap(500); const back = at();
      return { half: before[4], jump: far(before, after), light: Math.abs(before[4] - after[4]), rest: far(rest, back), whole: P.whole(id), left: s.style.cssText === css ? '' : s.style.cssText };
    }, id);
    if (!(j.half > 0.05 && j.half < 0.95) || j.jump > 0.6 || j.light > 0.02 || j.rest > 0.6 || j.whole !== 'whole' || j.left) jumped[`${id}${end ? ', at its end' : ''}`] = j;
    await pg.evaluate((id) => { __closing.close(id); }, id); await Q.quiet(pg);
  }
  say(!Object.keys(moved).length, `${w}: as a bar leaves, its box cuts nothing off it and nothing around it moves (${all.join(', ')})`, moved);
  say(!Object.keys(jumped).length, `${w}: a row picked again half way: the bar is back in its box, from where it was`, jumped);
  await pg.context().close();
}

/* ---------- detail ---------- a table beside its detail (0152): what leaves while the detail opens or closes under it */
if (part('detail')) for (const [w, h] of [[390, 844], [1280, 900]]) {
  const phone = w < 840, fresh = async () => { const pg = await page({ viewport: { width: w, height: h } }, DETAIL_); await pg.evaluate(() => S4.ready); await Q.quiet(pg); return pg; };
  const state = (pg) => pg.evaluate(() => { const $ = (id) => document.getElementById(id), on = (x) => !!x.getClientRects().length && +getComputedStyle(x).opacity > 0, a = document.activeElement;
    return { detail: $('work').hasAttribute('data-open'), focus: a === document.body ? 'body' : a.closest('#detail') ? 'detail' : a.closest('#list') ? 'list' : a.closest('dialog') ? 'dialog' : a.id || a.className || a.tagName, unseen: a !== document.body && !a.getClientRects().length, bar: on($('bar')), menu: on($('more')), ask: $('ask').open, edit: $('edit').open, left: ['bar', 'more', 'ask', 'edit'].filter((id) => ['opacity', 'transform', 'overflow', 'visibility', id === 'bar' ? 'position' : 'filter', id === 'bar' ? 'width' : 'filter'].some((k) => $(id).style[k]) || $(id).getAnimations({ subtree: true }).some((a) => !a.transitionProperty && a.effect.getComputedTiming().endTime < 5000)), inert: !!$('work').closest('[inert]'), wide: document.documentElement.scrollWidth - innerWidth, here: /closing-detail/.test(location.href), expanded: $('b-more').getAttribute('aria-expanded') }; });
  const is = async (pg, what, want) => { await Q.quiet(pg); const st = await state(pg), base = { bar: false, menu: false, ask: false, edit: false, unseen: false, inert: false, here: true, expanded: 'false', ...want }, off = Object.keys(base).filter((k) => (base[k] instanceof RegExp ? !base[k].test(st[k]) : st[k] !== base[k])); say(!off.length && !st.left.length && st.wide < 1, `${w}: ${what}`, st); };
  const open = async (pg) => { await pg.evaluate(() => OPEN(1)); await Q.quiet(pg); };
  { const pg = await fresh();
    await pg.evaluate(() => { PICK(0); PICK(1); }); await Q.quiet(pg);
    await pg.evaluate(async () => { document.getElementById('b-clear').click(); await __closing.nap(50); OPEN(1); });
    await is(pg, 'a detail opened while the bar for picked rows leaves: the bar is gone and the focus is where the person is', { detail: true, focus: phone ? /detail/ : /list/ });
    if (phone) { await pg.goBack().catch(() => {}); await is(pg, 'Back: the list, its row, and no bar', { detail: false, focus: /list/ }); }
    await pg.evaluate(() => { PICK(2); }); await Q.quiet(pg); say(await pg.evaluate(() => __closing.whole('bar')) === 'whole', `${w}: rows picked again: the bar is whole`);
    /* picked, and the detail opened over the list with the bar still there */
    await open(pg); if (phone) { await pg.goBack().catch(() => {}); await Q.quiet(pg); }
    await pg.evaluate(() => document.getElementById('b-clear').click());
    await is(pg, 'cleared after a look at a detail: the bar goes', { detail: !phone, focus: /./ });
    await pg.context().close(); }
  /* something in the detail is on its way out, or still open, and the person goes Back */
  for (const [what, id, shut] of [['a menu', 'b-more', () => S4.menu.close(document.getElementById('more'))], ['a panel', 'b-edit', () => { S4.sheet.close('edit'); }], ['a question', 'b-ask', () => { S4.dialog.close('ask', ''); }]]) {
    const pg = await fresh(); await open(pg);
    await pg.evaluate((id) => { const b = document.getElementById(id); b.focus(); b.click(); }, id); await Q.quiet(pg);
    if (phone) {
      await pg.evaluate(async (f) => { (0, eval)('(' + f + ')')(); await __closing.nap(40); history.back(); }, shut.toString());
      await is(pg, `Back while ${what} in the detail leaves: the detail closes, the focus is on the list`, { detail: false, focus: /list/ });
      await open(pg); await pg.evaluate((id) => { const b = document.getElementById(id); b.focus(); b.click(); }, id); await Q.quiet(pg);
      await pg.goBack().catch(() => {});
      if (id === 'b-more') await is(pg, 'Back with a menu open in the detail: the list, and no menu left over it', { detail: false, focus: /list/ });
      else { await is(pg, `Back with ${what} open in the detail: only that closes`, { detail: true, focus: /detail/ }); await pg.goBack().catch(() => {}); await is(pg, 'and Back again: the list', { detail: false, focus: /list/ }); }
    } else {
      await pg.evaluate(async (f) => { (0, eval)('(' + f + ')')(); await __closing.nap(40); S4.split.open(document.getElementById('work'), false); }, shut.toString());
      await is(pg, `the split closed while ${what} in the detail leaves: it is gone, the focus is on its button`, { detail: false, focus: /detail/ });
    }
    await pg.context().close();
  }
  /* an answer that takes the detail away with it */
  { const pg = await fresh(); await open(pg);
    await pg.evaluate(() => { const b = document.getElementById('b-ask'); b.focus(); b.click(); }); await Q.quiet(pg);
    const mid = await pg.evaluate(async () => { const d = document.getElementById('ask'); document.getElementById('b-yes').click(); await __closing.nap(70); return [d.getClientRects().length > 0, +getComputedStyle(d).opacity]; });
    say(mid[0] && mid[1] > 0 && mid[1] < 1, `${w}: a question in the detail is seen as it leaves`, mid);
    await is(pg, 'the answer closes the detail: the question is gone, the focus is not lost', { detail: false, focus: phone ? /list/ : /detail/ });
    await open(pg); await pg.evaluate(() => { const b = document.getElementById('b-ask'); b.focus(); b.click(); }); await Q.quiet(pg);
    say(await pg.evaluate(() => { const d = document.getElementById('ask'); return d.open && getComputedStyle(d).opacity === '1' && d.contains(document.elementFromPoint(...((r) => [r.left + r.width / 2, r.top + r.height / 2])(d.getBoundingClientRect()))); }), `${w}: and asked again it is there, whole`);
    await pg.context().close(); }
}

/* ---------- sheets ---------- */
if (part('sheets') && shots) for (const mode of ['light', 'dark']) {
  const pg = await page({ colorScheme: mode });
  for (const id of ['menu', 'panel', 'question', 'bar']) {
    await bring(pg, id); await pg.evaluate((id) => { __closing.open(id); }, id); await Q.quiet(pg); await pg.mouse.move(2, 2); await Q.quiet(pg);
    const pics = [[0, await pg.screenshot()]]; await pg.evaluate((id) => __closing.hold(id), id);
    /* two steps on one clock for an older Orion: the second starts when the first is let go */
    const steps = async (list, plus) => { for (const t of list) { await pg.evaluate((t) => __closing.at(t), t); pics.push([Math.round(t + plus), await pg.screenshot()]); } };
    const end = await pg.evaluate(() => __closing.long(__closing.all.filter((a) => a.id !== 's4-scrim'))); await steps([33, 67, 100, 133].filter((t) => t < end), 0); 
    await pg.evaluate((id) => { const was = new Set(__closing.all); __closing.finish(); return new Promise((r) => { let n = 0; const f = () => { const l = __closing.gone(__closing.surface(id)) ? [] : __closing.mine(__closing.surface(id)).filter((a) => !was.has(a) && a.playState === 'running'); if (l.length || ++n > 8) { __closing.all = l; l.forEach((a) => { a.pause(); a.currentTime = 0; }); r(); } else requestAnimationFrame(f); }; f(); }); }, id);
    if (await pg.evaluate(() => __closing.all.length)) { await steps([0, 67, 133], end + 16); await pg.evaluate(() => __closing.finish()); }
    if (id === 'question') pics.push(['240', await pg.evaluate(() => { const a = document.getAnimations().find((a) => a.effect.pseudoElement === '::before'); if (a) { a.pause(); a.currentTime = 240; } }).then(() => pg.screenshot())]);
    await pg.evaluate(() => { document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { /* a loop */ } }); }); await Q.quiet(pg); pics.push(['after', await pg.screenshot()]);
    await lab.setViewportSize({ width: 24 + pics.length * 203, height: 500 });
    await lab.setContent(`<body style="margin:12px;font:14px sans-serif"><div style="display:flex;gap:8px">${pics.map(([t, p]) => `<figure style="margin:0"><img width="195" src="data:image/png;base64,${p.toString('base64')}"><figcaption>${t}${typeof t === 'number' ? ' ms' : ''}</figcaption></figure>`).join('')}</div></body>`);
    writeFileSync(join(shots, `${engine}-${id}-${mode}.png`), await lab.screenshot({ fullPage: true }));
  }
  await pg.context().close();
}
await browser.close(); server.close();
console.log(bad ? `${bad} failed` : 'words and glass leave together');
process.exit(bad ? 1 : 0);
