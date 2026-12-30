#!/usr/bin/env node
/* Words and glass leave together (round 161, issue 226), on the lab explore/motion-3.html. Every option's way out is held and stepped
   through at 60 frames a second. In each frame the page is asked how much of the glass is left, how much of each word, where both are
   and whether a word changed size; and pictures at a few moments are held against that, because a browser can fail to draw what its
   styles say (issue 202: Safari's engine dropped the moving glass and left the words).
     A new option fails when, in any frame, a word is more or less there than its glass, stands outside it or changes size, or when it
     takes as long as opening. "today" must fail the same test, or the test has gone blind; and it must be what Orion's own code does.
   Also: at once with reduced motion, opened again half way, and the scrubber stops a panel half way and lets it go.
     node tests/closing.mjs [--browser=chromium|webkit|firefox] [--shots=tests/out/closing] */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import * as Q from '../skill/orion/scripts/quiet.mjs';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([\w-]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), engine = args.browser || 'chromium', shots = typeof args.shots === 'string' ? resolve(args.shots) : '';
let pw; try { pw = await import('playwright'); } catch { pw = createRequire(join(root, 'x.js'))('playwright'); }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => { const f = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise((r) => server.listen(0, r));
const URL_ = `http://localhost:${server.address().port}/explore/motion-3.html`;
const browser = await pw[engine].launch();
let bad = 0; const fail = (m) => { bad++; console.log('FAIL', m); };
if (shots) mkdirSync(shots, { recursive: true });

/* ---------- in the page ---------- */
const PROBE = () => {
  const P = window.__closing = {};
  const words = (s) => { const out = [], w = document.createTreeWalker(s, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeValue.trim() && n.parentElement.getClientRects().length) out.push(n); return out; };
  P.surface = (id) => document.getElementById(id);
  P.gone = (s) => !s.getClientRects().length;
  P.open = (id) => {   /* how long opening takes: the longest of what starts in the click */
    const s = P.surface(id), opener = document.querySelector(`[data-menu="${id}"], [data-sheet="${id}"], [data-dialog="${id}"]`);
    if (opener) opener.click(); else document.querySelector(`#${id}-list [data-select-toggle]`).click();
    return P.mine(s).reduce((m, a) => Math.max(m, a.effect.getComputedTiming().endTime), 0);
  };
  P.mine = (s) => document.getAnimations().filter((a) => a.effect && a.effect.target && s.contains(a.effect.target) && !a.transitionProperty);
  P.close = (id) => {
    const s = P.surface(id);
    if (s.matches('.s4-menu')) S4.menu.close(s); else if (s.matches('dialog')) S4.dialog.close(s, ''); else s.querySelector('[data-selection-clear]').click();
  };
  P.hold = (id) => { const s = P.surface(id); P.close(id); P.all = document.getAnimations().filter((a) => !a.transitionProperty && a.effect && a.effect.target); P.all.forEach((a) => { a.pause(); a.currentTime = 0; }); return P.mine(s).filter((a) => a.playState !== 'idle').reduce((m, a) => Math.max(m, a.effect.getComputedTiming().endTime), 0); };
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
    return { glass, box, words: list };
  };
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
/* controls and icons inside the surface: with the words, all that is not plain glass */
const SOLID = (id) => [...window.__closing.surface(id).querySelectorAll('.s4-button, .s4-icon-button, .s4-checkbox-box, .s4-icon, .s4-menu-item[aria-checked="true"]')].map((e) => { const r = e.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; });

const QS = { menu: ['slip', 'fold', 'today'], panel: ['sink', 'out', 'today'], ask: ['answer', 'toward', 'today'], bar: ['sink', 'out'] };
const NAMES = { menu: 'A menu', panel: 'A panel', ask: 'A question', bar: 'The bar' };
const strips = [];
async function page(o) { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, ...o }); const pg = await ctx.newPage(); pg.on('pageerror', (e) => fail('page error: ' + e.message)); await Q.arm(pg); await pg.addInitScript(PROBE); await pg.goto(URL_); await Q.ready(pg); return pg; }
const bring = (pg, id) => pg.evaluate((id) => { const p = document.getElementById(id).closest('.rv-preview'); scrollTo(0, p.getBoundingClientRect().top + scrollY - 140); }, id);
const lab = await (await browser.newContext()).newPage();   /* reads the pictures */

/* the pixels are read on one flat color with no dimming, so what is left of the surface is a plain mix of two pictures; the sheets to look
   at come from the page as it is */
const FLAT = `body::after { content: ""; position: fixed; inset: 0; background: rgb(196, 64, 64); } dialog::backdrop { background: none !important; }
  .mo-app { position: relative; z-index: 2; } .mo-app .s4-app { background: rgb(196, 64, 64); } .mo-app .s4-content > * { visibility: hidden; }`;
const RUNS = [['390 light', { colorScheme: 'light' }], ['390 dark', { colorScheme: 'dark' }], ['1280 light', { colorScheme: 'light', viewport: { width: 1280, height: 800 } }]]
  .flatMap((r) => [[...r, false], [r[0] + ', flat', r[1], true]]);
for (const [where, o, flat] of RUNS) {
  const pg = await page(o), wide = where.startsWith('1280');
  if (flat) await pg.addStyleTag({ content: FLAT });
  if (shots && !flat) await pg.screenshot({ path: join(shots, `${engine}-lab-${where.replace(' ', '-')}.png`), fullPage: true });
  for (const [q, kinds] of Object.entries(QS)) for (const [i, kind] of kinds.entries()) {
    const id = `mo-${q}-${'abc'[i]}`, name = `${where}, ${NAMES[q]}, ${'ABC'[i]} (${kind})`;
    await bring(pg, id); await Q.quiet(pg);
    const opening = await pg.evaluate((id) => __closing.open(id), id); await Q.quiet(pg);
    await pg.mouse.move(2, 2); await Q.quiet(pg);
    const at = async () => { const l = await pg.evaluate((id) => __closing.look(id), id); l.solid = (await pg.evaluate(SOLID, id)).concat(l.words); return l; };
    const shot = async () => (await pg.screenshot()).toString('base64');
    const rest = await at(), p0 = await shot();
    if (!rest.words.length) { fail(`${name}: nothing open`); continue; }
    const end = await pg.evaluate((id) => __closing.hold(id), id);
    let apart = 0, when = 0, outside = 0, sized = 0, frames = 0; const kept = [];
    const picks = new Set([0.15, 0.3, 0.45, 0.6, 0.8].map((f) => Math.round(f * end / (1000 / 60))));
    for (let n = 0; n * 1000 / 60 <= end; n++) {
      const t = n * 1000 / 60; await pg.evaluate((t) => __closing.at(t), t);
      const l = await at(); frames++;
      for (const w of l.words) {
        const d = Math.abs(w.o - l.glass); if (d > apart) { apart = d; when = Math.round(t); }
        if (Math.abs(w.size - 1) > 0.001) sized++;
        if (w.o > 0.02) outside = Math.max(outside, l.box.left - w.left, w.right - l.box.right, l.box.top - w.top, w.bottom - l.box.bottom);
      }
      if (picks.has(n)) kept.push({ t: Math.round(t), l, pic: await shot() });
    }
    await pg.evaluate((t) => __closing.at(t), end); const last = await at();
    await pg.evaluate(() => __closing.finish()); await Q.quiet(pg); const pe = await shot();
    if (!(await pg.evaluate((id) => __closing.gone(__closing.surface(id)), id))) fail(`${name}: still there after it closed`);
    /* the pixels: only for what leaves whole */
    let px = '';
    if (flat && kind !== 'today') {
      /* a word past the edge it leaves through is cut there */
      const edge = await pg.evaluate((id) => { const a = document.getElementById(id).closest('.s4-app, dialog, .s4-menu'); if (!a.matches('.s4-app')) return innerHeight; return a.getBoundingClientRect().bottom; }, id);
      const near = []; for (const k of kept) { const r = await lab.evaluate(PIXELS, { pics: [p0, k.pic, pe], rest, now: k.l, left: k.l.glass, edge }); near.push({ t: k.t, left: k.l.glass, ...r }); }
      px = '; in the pictures ' + near.map((r) => `${r.t} ms ${Math.round(r.left * 100)}%: glass ${r.cells ? Math.round((r.left + r.glassErr) * 100) + '%' : '-'}, words ${r.words ? Math.round(r.wordsLeft * 100) + '%' : '-'}`).join(' | ');
      if (near.filter((r) => r.cells > 5 && r.words).length < (kind === 'out' ? 1 : 3)) fail(`${name}: too little glass and too few words in the pictures to tell`);
      for (const r of near) {
        if (Math.abs(r.glassErr) > 0.05) fail(`${name}, ${r.t} ms: the picture shows ${Math.round((r.left + r.glassErr) * 100)}% of the glass, its styles say ${Math.round(r.left * 100)}%`);
        if (r.words && Math.abs(r.wordsLeft - r.left) > 0.08) fail(`${name}, ${r.t} ms: the picture shows ${Math.round(r.wordsLeft * 100)}% of the words, their styles say ${Math.round(r.left * 100)}%`);
      }
    }
    console.log(`${name}: opens in ${Math.round(opening)} ms, closes in ${Math.round(end)}, ${frames} frames; words and glass at most ${(apart * 100).toFixed(1)}% apart${apart > 0.02 ? ` (at ${when} ms)` : ''}, words ${outside > 0 ? outside.toFixed(1) + 'px outside' : 'inside'} their glass${px}`);
    if (kind === 'today') { if (apart < 0.9) fail(`${name}: today's two steps were not seen; the test is blind`); }
    else {
      if (apart > 0.02) fail(`${name}: at ${when} ms words and glass are ${(apart * 100).toFixed(0)}% apart`);
      if (outside > 0.5) fail(`${name}: a word stands ${outside.toFixed(1)}px outside its glass`);
      if (sized) fail(`${name}: words change size`);
      if (end >= opening) fail(`${name}: closing (${Math.round(end)} ms) is not quicker than opening (${Math.round(opening)} ms)`);
      if (kind === 'out') { const edge = await pg.evaluate(([id, dlg]) => { if (dlg) return { b: innerHeight, r: innerWidth }; const a = document.getElementById(id).closest('.s4-app').getBoundingClientRect(); return { b: a.bottom, r: a.right }; }, [id, q === 'panel']); if (last.box.top < edge.b - 1 && last.box.left < edge.r - 1) fail(`${name}: it ends before the edge (${JSON.stringify(last.box)})`); }
      else if (last.glass > 0.01) fail(`${name}: ${last.glass} of it is left at the end`);
    }
    if (shots && !wide && !flat) strips.push({ where, q, label: `${NAMES[q]}, ${'ABC'[i]} (${kind})`, pics: [{ t: 0, pic: p0 }, ...kept, { t: Math.round(end), pic: pe }] });
  }
  await pg.context().close();
}

/* one sheet per question and mode: the phone, moment by moment */
if (shots) for (const where of ['390 light', '390 dark']) for (const q of Object.keys(QS)) {
  const mine = strips.filter((s) => s.where === where && s.q === q);
  await lab.setViewportSize({ width: 1460, height: 900 });
  await lab.setContent(`<body style="margin:12px;font:14px sans-serif">${mine.map((s) => `<p style="margin:8px 0">${s.label}</p><div style="display:flex;gap:8px">${s.pics.map((p) => `<figure style="margin:0"><img width="195" src="data:image/png;base64,${p.pic}"><figcaption>${p.t} ms</figcaption></figure>`).join('')}</div>`).join('')}</body>`);
  writeFileSync(join(shots, `${engine}-${q}-${where.slice(4)}.png`), await lab.screenshot({ fullPage: true }));
}

/* "today" in the lab against Orion's own code, on the real clock */
{
  const pg = await page({}); await bring(pg, 'mo-menu-c');
  const run = (kind) => pg.evaluate(async (kind) => {
    const s = __closing.surface('mo-menu-c'); s.setAttribute('data-leave', kind); __closing.open('mo-menu-c'); await new Promise((r) => setTimeout(r, 500));
    const t0 = performance.now(); __closing.close('mo-menu-c'); let empty = 0;
    while (!__closing.gone(s)) { await new Promise((r) => requestAnimationFrame(r)); if (__closing.gone(s)) break; const l = __closing.look('mo-menu-c'); if (l.glass > 0.9 && l.words.every((w) => w.o < 0.02)) empty++; }
    return { ms: Math.round(performance.now() - t0), empty };
  }, kind);
  const med = async (k) => { const l = []; for (let i = 0; i < 5; i++) l.push(await run(k)); return l.sort((a, b) => a.ms - b.ms)[2]; };
  const live = await med('live'), lab_ = await med('today');
  console.log(`Orion's own closing: ${live.ms} ms, ${live.empty} frames of empty glass; the lab's "today": ${lab_.ms} ms, ${lab_.empty} frames`);
  if (Math.abs(live.ms - lab_.ms) > 80 || !live.empty || !lab_.empty) fail('the lab\'s "today" is not what Orion does');
  await pg.context().close();
}
/* reduced motion: gone in the next frame. Opened again half way: it is there, whole */
{
  const pg = await page({ reducedMotion: 'reduce' });
  for (const [q, kinds] of Object.entries(QS)) for (const [i, kind] of kinds.entries()) if (kind !== 'today') {
    const id = `mo-${q}-${'abc'[i]}`; await bring(pg, id); await pg.evaluate((id) => __closing.open(id), id); await Q.quiet(pg);
    const n = await pg.evaluate(async (id) => { __closing.close(id); let n = 0; while (!__closing.gone(__closing.surface(id)) && n < 60) { await new Promise((r) => requestAnimationFrame(r)); n++; } return n; }, id);
    if (n > 1) fail(`reduced motion, ${id}: ${n} frames until it is gone`);
  }
  await pg.context().close();
  const p2 = await page({});
  for (const id of ['mo-menu-a', 'mo-menu-b', 'mo-bar-a']) {
    await bring(p2, id); await p2.evaluate((id) => __closing.open(id), id); await Q.quiet(p2);
    await p2.evaluate(async (id) => { __closing.close(id); await new Promise((r) => setTimeout(r, 50)); __closing.open(id); }, id); await Q.quiet(p2);
    const s = await p2.evaluate((id) => { const e = __closing.surface(id); return { gone: __closing.gone(e), o: getComputedStyle(e).opacity, t: getComputedStyle(e).transform, held: e.hasAttribute('data-s4-emerge'), inert: e.inert, words: __closing.look(id).words.map((w) => w.o) }; }, id);
    if (s.gone || s.o !== '1' || s.t !== 'none' || s.held || s.inert || s.words.some((o) => o < 1)) fail(`${id} opened again half way: ${JSON.stringify(s)}`);
  }
  await p2.context().close();
}
/* the scrubber: Freeze while a panel is open, close it, stop at half, let it run */
{
  const pg = await page({ colorScheme: 'dark' }); await bring(pg, 'mo-panel-a'); await pg.locator('[data-sheet="mo-panel-a"]').click(); await Q.quiet(pg);
  const b = await pg.locator('.rv-scrub > button').boundingBox(), t = await pg.locator('.rv-scrub .tr').boundingBox();
  await pg.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await pg.locator('#mo-panel-a [data-close="show"]').click();
  await pg.mouse.click(t.x + t.width * 0.25, t.y + t.height / 2); await Q.quiet(pg);
  const s = await pg.evaluate(() => { const e = __closing.surface('mo-panel-a'), bar = document.querySelector('.rv-scrub'); return { o: +getComputedStyle(e).opacity, label: bar.textContent, top: bar.matches(':popover-open'), open: e.open }; });
  if (shots) await pg.screenshot({ path: join(shots, `${engine}-scrubber.png`) });
  if (!s.open || !s.top || s.o < 0.05 || s.o > 0.95) fail('the scrubber did not hold the panel: ' + JSON.stringify(s));
  await pg.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await Q.quiet(pg);
  if (await pg.evaluate(() => __closing.surface('mo-panel-a').open)) fail('the panel stayed after the scrubber let go');
  console.log(`scrubber: ${s.label.trim()}, ${Math.round(s.o * 100)}% of the panel left, then let go`);
  await pg.context().close();
}
/* the page checker on the lab. Two of its rules say what this lab asks about (decision 0091: a surface never fades by itself, and its words
   go before its glass): those two are expected of the drafts, anything else fails */
if (engine === 'chromium') {
  const out = spawnSync(process.execPath, [join(root, 'skill/orion/scripts/check.mjs'), join(root, 'explore/motion-3.html'), '--out', shots || join(root, 'tests/out/closing')], { encoding: 'utf8' });
  const said = (out.stdout + out.stderr).split('\n'), errors = said.filter((l) => l.includes('✗')), known = errors.filter((l) => /mid-motion \((menu|panel|dialog) closing/.test(l) && /\((not Emerge|leave order)\)/.test(l));
  if (!said.some((l) => l.includes('motion-3'))) fail('the page checker did not run: ' + out.stderr.slice(0, 300));
  errors.filter((l) => !known.includes(l)).forEach((l) => fail('page checker: ' + l.trim()));
  console.log(`page checker: ${errors.length - known.length} errors, and ${known.length} from the two rules this lab asks about`);
  said.filter((l) => /^\s*(!|⚠)/.test(l)).forEach((l) => console.log(l));
}
await browser.close(); server.close();
console.log(bad ? `${bad} failed` : 'words and glass leave together');
process.exit(bad ? 1 : 0);
