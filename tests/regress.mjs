#!/usr/bin/env node
/* Orion regression tests for bugs found by apps (1.2.0, and the from-app reports GitHub #18 to #23, round 116):
     table   S4.table(...).setRows() with a shorter list after a row was current used to throw ("reading 'id'") and
             never finish; the current row is now kept when it still exists and clamped when it does not.
     views   Back asked for a page, then S4.app.go switched view before the popstate arrived: the popstate re-showed the
             old view beside the new one. At most one view is ever visible.
     from-app (round 116) a checkbox's and a radio's input covers the box and takes the click itself (#18); a filled button
             straight in a top app bar keeps its on-color (#19); a pressed neutral tonal toggle is the inverted neutral
             pill, not the accent's secondary (#21); with no orion.js a click on a field's padding or label row focuses its
             control (#22); a card holds a row in its body, its meter filling the rest (#23, the README's recipe).
     round 127 every website template's footer Theme buttons switch the page (Dark makes it dark, kept after a reload; the site
             bundle had no theme controls, so the button was pressed and nothing changed); a square button and a pressed toggle
             have round or square-ish corners, never 0 (button.css's custom-property cycle), and the toggle still squares
             off while pressed; a menu's radio item fills with State; a selected list row is the strong neutral.
     round 131 the minifier's shorter spring easings (linear() without its evenly spaced stops) are the same curves as
             tokens.css writes them, sampled at 161 points (decision 0127).
     round 132 (GitHub #38) the stepper's done dot is a plain whole check on its dot, 4.5:1 or more, in Mono and seeded, light
             and dark; the presence dot is the success color, inside the disc, ringed in the surface it sits on; a heart and a
             bell at 24 are whole and search is a line; the "12" badge stays off the icon beside it; the nav highlight has 10px
             of the bar above and below it at 390.
     round 140 (decision 0133) S4.ready; the split's bar title follows data-detail-title; data-sticky="fill"; S4.states.load
             failures the app never catches; one choice across headed chip sets; picking and disabling days in .s4-month;
             the site bundle's pane.
     round 143 a new speaker keeps its room after an app element between bubbles; a signup that is also a .s4-form is one row;
             a control's shortcut hint is not shown where the pointer is a finger.
     round 150 (GitHub #43, decision 0140) fitting a column, and its first width, measure what cell() draws, not the raw value.
     round 151 (decision 0141, GitHub #44, #47, #48, #49 and the 3.0 reviews) every word in a picked row; a clicked field's line and
             a question's answers with a red accent; window controls; a menu's checkbox item; and the rest of that round's faults.
     round 153 (decision 0143, the look of 3.0) an app's white cards on a soft page and a website's white page, and every surface on
             it a step from what it lies on, light, dark, Mono, seeded and with solid glass.
     round 152 (decision 0144) a resizable split and a chart hold their place before any script; what failed once in CI: Escape out of a menu gives the focus back to its button with no tooltip flashing
             up; a face that arrives late leaves every sliding label's copy on its own label.
     round 159 a panel with a form stays open until the form is right (the three templates that have one); every entry of
             the markup sheet works as it is written, and in its shell Back never lies on the title; on a phone the focus goes with a split's panes; the table beside its detail of patterns.md works as it is written.
   Usage: node tests/regress.mjs [--browser=chromium|webkit] [--from=151|152|153|159 (skips the rounds before it)] [--root=dir (another copy of Orion)] */
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import * as Q from '../skill/orion/scripts/quiet.mjs';   /* waits on the page's own state, not fixed sleeps (issue #30) */

const root = resolve((process.argv.find((a) => a.startsWith('--root=')) || '').slice(7) || join(dirname(fileURLToPath(import.meta.url)), '..'));
const FROM = process.argv.some((a) => /^--from=15[1239]$/.test(a)), LOOK = process.argv.some((a) => /^--from=15[239]$/.test(a)), SKILL = process.argv.includes('--from=159'), STEADY = SKILL || process.argv.includes('--from=152');
const SHOTS = (process.argv.find((a) => a.startsWith('--shots=')) || '').slice(8);
const browserName = (process.argv.find((a) => a.startsWith('--browser=')) || '--browser=chromium').split('=')[1];
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const file = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;
const fails = [];
const say = (ok, what) => { if (!ok) fails.push(what); console.log(`  ${ok ? '✓' : '✗'} ${what}`); };
const browser = await pw[browserName].launch();

/* ---- table: a column is as wide as what its cells show (GitHub #43) ---- */
if (!FROM) {
  console.log('table: fitting measures what cell() draws');
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await Q.arm(page); await page.goto(`${ORIGIN}/components/table/table.html`, { waitUntil: 'load' }); await Q.quiet(page);
  const r = await page.evaluate(async () => {
    await S4.ready;
    const wrap = document.createElement('div'); wrap.className = 's4-table-wrap'; wrap.style.inlineSize = '900px';
    wrap.innerHTML = '<table class="s4-table" id="t43" data-resizable aria-label="Invoices"><thead><tr><th data-field="name" data-primary>Name</th><th data-field="amount" class="s4-num">Amount</th><th data-field="state">State</th></tr></thead><tbody></tbody></table>';
    document.querySelector('main, body').prepend(wrap);
    const el = document.getElementById('t43');
    const t = S4.table(el, { cell: { amount: (v) => '<strong>$' + (1234567 + v).toLocaleString('en') + '.00</strong> of $9,999,999.00', state: (v) => '<span class="s4-status" data-tone="success">' + (v === 'a' ? 'Waiting for Approval' : 'Paid') + '</span>' } });
    t.setRows(Array.from({ length: 60 }, (_, i) => ({ id: i, name: 'Vendor ' + i, amount: i, state: i % 2 ? 'a' : 'b' })));
    await new Promise((r) => setTimeout(r, 200));
    const cut = () => ['amount', 'state'].map((f, k) => [...el.tBodies[0].rows].filter((x) => x.cells.length > 2).reduce((w, x) => { const c = x.cells[k + 1]; return Math.max(w, c.scrollWidth - c.clientWidth); }, 0));
    const out = { first: cut() }, cols = S4.tableColumns(el);
    cols.width('amount', 70); cols.width('state', 70); out.narrow = cut();
    cols.fit('amount'); cols.fit('state'); await new Promise((r) => setTimeout(r, 100));
    out.fitted = cut(); out.widths = [cols.col('amount').width, cols.col('state').width]; out.rows = el.querySelectorAll('td > div[style*="max-content"]').length;
    return out;
  });
  say(r.first.every((x) => x <= 1), `the first widths show every cell whole (cut by ${r.first.join(' and ')}px)`);
  say(r.narrow[0] > 20 && r.fitted.every((x) => x <= 1), `fitting two narrow columns shows them whole (cut by ${r.narrow.join(' and ')}px before, ${r.fitted.join(' and ')}px after, now ${r.widths.join(' and ')} wide)`);
  /* a table filled while its view is hidden has no layout: its first widths are the same as on screen, not the header's */
  const h = await page.evaluate(async () => {
    const view = document.createElement('div'); view.hidden = true;
    view.innerHTML = '<div class="s4-table-wrap" style="inline-size:900px"><table class="s4-table" id="t43h" data-resizable aria-label="Hidden Invoices"><thead><tr><th data-field="name" data-primary>Name</th><th data-field="state">State</th></tr></thead><tbody></tbody></table></div>';
    document.querySelector('main, body').prepend(view);
    const el = document.getElementById('t43h'), t = S4.table(el, { cell: { state: (v) => '<span class="s4-status" data-tone="success">' + (v === 'a' ? 'Waiting for Approval' : 'Paid') + '</span>' } });
    t.setRows(Array.from({ length: 60 }, (_, i) => ({ id: i, name: 'Vendor ' + i, state: i % 2 ? 'a' : 'b' }))).now();
    const left = document.querySelectorAll('body table[data-s4-skip]').length; view.hidden = false; await new Promise((r) => setTimeout(r, 200));
    const w = S4.tableColumns(el).col('state').width; S4.tableColumns(el).fit('state');
    return { w, fitted: S4.tableColumns(el).col('state').width, left };
  });
  say(Math.abs(h.w - h.fitted) <= 8 && h.left === 0, `a table filled in a hidden view gets the same first width as one on screen (${h.w} against ${h.fitted} fitted)`);
  say(r.rows === 0 && !errs.length, 'the measuring row is gone and nothing threw' + (errs[0] ? ': ' + errs[0] : ''));
  await page.context().close();
}

/* ---- table: setRows with a shorter list ---- */
if (!FROM) {
  console.log('table: setRows with a shorter list after a row was current');
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await Q.arm(page); await page.goto(`${ORIGIN}/components/table/table.html`, { waitUntil: 'load' });
  await Q.quiet(page);
  const r = await page.evaluate(() => {
    const out = {}, t = S4.table(document.getElementById('specimens'));
    const mk = (n) => Array.from({ length: n }, (_, i) => ({ id: i + 1, catalogue: 'NH-' + i, taxon: 'T' + i, family: 'F', collector: 'C', year: 1900, status: 'In Store', count: 1, drawer: 'D' }));
    t.setRows(mk(10)); t.go(5); out.before = t.current;
    try { t.setRows(mk(2)); out.threw = null; } catch (e) { out.threw = e.message; }
    out.after = t.current; out.items = t.items.length; out.loaded = t.loaded;
    t.setRows(mk(10)); t.go(1); t.setRows(mk(3));   /* the current row still exists: it stays */
    out.kept = t.current;
    t.setRows(mk(8)); t.go(6); const removed = t.remove([8]);   /* remove() replaces the rows before drawing */
    out.removeOk = removed.length === 1; out.afterRemove = t.current;
    t.setRows([]); out.empty = t.items.length;
    return out;
  });
  say(r.before === 5, 'row 5 is current');
  say(r.threw === null, `setRows with 2 rows does not throw (${r.threw})`);
  say(r.items === 2 && r.after >= 0 && r.after <= 1, `the current row is clamped into the new list (${r.after} of ${r.items})`);
  say(r.kept === 1, `a current row that still exists stays current (${r.kept})`);
  say(r.removeOk && r.afterRemove >= 0, `remove() with the last-but-one row current works (${r.afterRemove})`);
  say(r.empty === 0, 'setRows([]) empties the table');
  say(errs.length === 0, `no page errors ${errs.join('; ')}`);
}

/* ---- table: changes made together draw once (GitHub #56); a scroll never measures the rows it has just written (#55) ---- */
if (!SKILL) {
  console.log('table: one draw for changes made together, no measuring of rows just written');
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  await Q.arm(page); await page.goto(`${ORIGIN}/components/table/table.html`, { waitUntil: 'load' });
  await Q.quiet(page);
  const r = await page.evaluate(async () => {
    const el = document.getElementById('specimens'), t = S4.table(el), out = {}, frame = () => new Promise((f) => requestAnimationFrame(() => setTimeout(f)));
    const mk = (n) => Array.from({ length: n }, (_, i) => ({ id: i + 1, catalogue: 'NH-' + i, taxon: 'T' + i, family: 'F' + i % 3, collector: 'C '.repeat(1 + i % 40), year: 1900, status: 'In Store', count: 1, drawer: 'D' }));
    let views = 0, shown = null; const hear = (e) => { if (e.detail.type === 'view') { views++; shown = e.detail.count; } }; el.addEventListener('s4-change', hear);
    t.group(null); t.sort(null); await frame(); views = 0;
    const rows = mk(400); t.setRows(rows); t.filter((x) => x.id <= 100); t.group(null); t.sort('year', 'ascending');
    out.atOnce = views; await frame(); out.views = views; out.shown = shown;
    views = 0; t.group(null); await frame(); out.again = views;
    views = 0; t.group('family'); await frame(); t.group('family'); await frame(); out.same = views; t.group(null); await frame();
    /* what an app reads right after a call is the new state: the view, the drawn rows, and the page itself after now() */
    t.filter((x) => x.id > 398); out.read = t.view.length; t.filter((x) => x.id === 7); if (t.now) t.now(); out.dom = el.querySelectorAll('tbody tr[data-id]').length;
    t.filter(null); await frame(); await frame(); await frame();
    /* #55: a row read in the same frame that put it in the page makes the browser lay the page out for it */
    let now = 0, bad = 0, on = true; (function tick() { now++; if (on) requestAnimationFrame(tick); })();
    const put = Node.prototype.insertBefore, box = Element.prototype.getBoundingClientRect;
    Node.prototype.insertBefore = function (n) { if (n.tagName === 'TR') n.__at = now; return put.apply(this, arguments); };
    Element.prototype.getBoundingClientRect = function () { if (this.tagName === 'TR' && this.__at === now) bad++; return box.apply(this, arguments); };
    const wrap = el.closest('.s4-table-wrap'), first = el.querySelector('tbody tr[data-id]').dataset.id;
    for (let i = 0; i < 12; i++) { wrap.scrollTop += 200; await frame(); await frame(); }
    out.moved = el.querySelector('tbody tr[data-id]').dataset.id !== first; out.bad = bad;
    on = false; Node.prototype.insertBefore = put; Element.prototype.getBoundingClientRect = box;
    /* and the heights are still learnt: the last row ends where the scroller does */
    wrap.scrollTop = 1e7; for (let i = 0; i < 5; i++) await frame(); wrap.scrollTop = 1e7; for (let i = 0; i < 5; i++) await frame();
    const last = [...el.querySelectorAll('tbody tr[data-id]')].pop(); out.last = +last.dataset.id;
    /* rows that turn out another height after the first picture (words, icons and styles that come later) are learnt again */
    const css = document.createElement('style'); css.textContent = '#specimens tbody tr[data-id] > * { block-size: 61px; white-space: nowrap; }'; document.head.append(css); wrap.scrollTop = 0; t.setRows(rows.slice(0, 200)); for (let i = 0; i < 4; i++) await frame();
    css.textContent = '#specimens tbody tr[data-id] > * { block-size: 44px; white-space: nowrap; }'; t.setRows(rows.slice()); for (let i = 0; i < 5; i++) await frame();
    const one = el.querySelector('tbody tr[data-id]').getBoundingClientRect().height; out.off = Math.round(Math.abs(el.tBodies[0].getBoundingClientRect().height - one * 400) / 4) / 100; css.remove();
    el.removeEventListener('s4-change', hear); return out;
  });
  say(r.views === 1 && r.shown === 100, `setRows, filter, group and sort together draw once (${r.views} draws, ${r.shown} rows)`);
  say(r.again === 0 && r.same === 1, `grouping by what it is grouped by already draws nothing (${r.again}, ${r.same})`);
  say(r.read === 2 && r.dom === 1, `the view is right as soon as it is read (${r.read}), the page after now() (${r.dom})`);
  say(r.moved && r.bad === 0, `scrolling never measures a row in the frame that wrote it (${r.bad} reads)`);
  say(r.last === 400, `the scroller ends on the last row (${r.last})`);
  say(r.off < 0.5, `rows drawn again at another height are learnt again: the scroller is as tall as its rows (${r.off}px off a row)`);
  await page.context().close();
}

/* ---- views: popstate after S4.app.go ---- */
if (!FROM) {
  console.log('views: Back asked for, then S4.app.go before the popstate');
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await Q.arm(page); await page.goto(`${ORIGIN}/demo/index.html`, { waitUntil: 'load' });
  await Q.quiet(page);
  const r = await page.evaluate(async () => {
    const app = document.querySelector('.s4-app'), wait = () => (window.__s4quiet ? window.__s4quiet.idle(3) : new Promise((x) => setTimeout(x, 1200)));   /* until the page holds still (issue #30) */
    const vis = () => [...app.querySelectorAll('.s4-view[data-view]')].filter((v) => !v.hidden).map((v) => v.dataset.view);
    const sub = app.querySelector('.s4-subpage');
    /* a view with no navigation item, so go() shows it without closing pages first */
    const x = document.createElement('section'); x.className = 's4-view'; x.dataset.view = 'extra'; x.dataset.title = 'Extra'; x.hidden = true; x.innerHTML = '<p>Extra</p>';
    app.querySelector('.s4-view').after(x);
    const out = { start: vis() };
    S4.pages.open(app, sub.dataset.page, { id: '1' }); await wait();
    S4.pages.back(app); S4.app.go(app, 'extra');
    await wait();
    out.visible = vis(); out.pageHidden = sub.hidden; out.depth = S4.pages.depth(app);
    out.active = document.activeElement === document.body ? 'body' : 'ok';
    /* and the ordinary Back still returns to the view it came from */
    out.plainView = 'board'; S4.app.go(app, out.plainView); await wait();
    S4.pages.open(app, sub.dataset.page, { id: '2' }); await wait();
    S4.pages.back(app); await wait();
    out.plain = vis(); out.plainPageHidden = sub.hidden;
    return out;
  });
  say(r.visible.length === 1 && r.visible[0] === 'extra', `only the view go() chose shows (${r.visible.join(', ')})`);
  say(r.pageHidden && r.depth === 0, 'the page is closed');
  say(r.active !== 'body', 'focus is not on <body>');
  say(r.plain.length === 1 && r.plain[0] === r.plainView && r.plainPageHidden, `an ordinary Back still returns to ${r.plainView} (${r.plain.join(', ')})`);
  say(errs.length === 0, `no page errors ${errs.join('; ')}`);
}

/* ---- from-app reports (GitHub #18 to #23, round 116) ---- */
if (!FROM) {
  console.log('from-app: checkbox and radio inputs, the top app bar, neutral toggles, fields without orion.js, a card holding a row');
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  const doc = (body, js) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>From App</title><link rel="stylesheet" href="${ORIGIN}/components/orion.css"></head><body><main style="padding: 24px; display: grid; gap: 16px; justify-items: start">${body}</main>${js ? `<script src="${ORIGIN}/components/assets/icons.js"></script><script src="${ORIGIN}/components/orion.js"></script>` : ''}</body></html>`;
  /* in the page: a color the browser computes for a CSS color (a token), to compare with what an element paints */
  /* the page draws once before its stylesheet arrives, so every transition starts from the browser's own look: end them */
  const load = async (html) => { await Q.arm(page); await page.setContent(html, { waitUntil: 'load' }); await Q.quiet(page); await page.evaluate(() => document.getAnimations().forEach((a) => a.finish())); };
  const color = (v, painted) => page.evaluate(([v, painted]) => { const t = document.createElement('i'); t.style.color = v; document.body.appendChild(t); const c = getComputedStyle(t).color; t.remove(); if (!painted) return c; const x = document.createElement('canvas').getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return `rgb(${[...x.getImageData(0, 0, 1, 1).data].slice(0, 3).join(', ')})`; }, [v, painted]);

  /* #18: the input is on the box, so a click on the box reaches it (no label in between), and the words still toggle it */
  await load(doc(`<label class="s4-checkbox" id="cb"><input type="checkbox"><span class="s4-checkbox-box"></span>Remind Me</label>
    <label class="s4-radio" id="rb"><input type="radio" name="pay"><span class="s4-radio-ring"></span>Card</label>
    <label class="s4-radio" id="rb2"><input type="radio" name="pay"><span class="s4-radio-ring"></span>Cash</label>`, true));
  await Q.quiet(page);
  const hit = await page.evaluate(() => ['#cb', '#rb'].map((id) => { const l = document.querySelector(id), i = l.querySelector('input'), b = l.querySelector('.s4-checkbox-box, .s4-radio-ring').getBoundingClientRect(), r = i.getBoundingClientRect();
    return { on: document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) === i, covers: r.left <= b.left && r.right >= b.right && r.top <= b.top && r.bottom >= b.bottom, w: r.width, h: r.height }; }));
  say(hit.every((x) => x.on && x.covers), `the input is what is under the middle of the box and covers it (${hit.map((x) => `${x.on}, ${x.w}x${x.h}`).join('; ')})`);
  let took = true;
  try { await page.click('#cb > input', { timeout: 2000 }); await page.click('#rb > input', { timeout: 2000 }); } catch (e) { took = e.message.split('\n')[0]; }
  say(took === true && await page.evaluate(() => document.querySelector('#cb > input').checked && document.querySelector('#rb > input').checked), `a click on the input itself checks it (${took})`);
  const words = await page.evaluate(() => { const l = document.querySelector('#rb2'), r = document.createRange(); r.selectNodeContents(l); const t = [...r.getClientRects()].pop(); return { x: t.right - 4, y: t.top + t.height / 2 }; });
  await page.mouse.click(words.x, words.y);
  say(await page.evaluate(() => document.querySelector('#rb2 > input').checked), 'a click on the words still checks it');

  /* #19: a filled button straight in the bar keeps its on-color; the bar's own words and a plain icon button are as before */
  await load(doc(`<header class="s4-top-app-bar" style="inline-size: 600px"><button class="s4-icon-button" type="button" aria-label="Back" id="back"><span class="s4-icon" data-icon="back"></span></button><div class="s4-app-bar-title-group"><h1 class="s4-app-bar-title" id="title">Bills</h1></div><button class="s4-button" data-variant="filled" type="button" id="barfill">Pay</button></header>
    <button class="s4-button" data-variant="filled" type="button" id="fill">Pay</button><button class="s4-icon-button" type="button" aria-label="Back" id="icon"><span class="s4-icon" data-icon="back"></span></button>`, true));
  const bar = await page.evaluate(() => { const c = (id) => getComputedStyle(document.getElementById(id)).color; return { barfill: c('barfill'), fill: c('fill'), back: c('back'), icon: c('icon'), title: c('title') }; });
  say(bar.barfill === bar.fill, `a filled button in the bar keeps its on-color (${bar.barfill}, elsewhere ${bar.fill})`);
  say(bar.back === bar.icon && bar.title === await color('var(--md-sys-color-on-surface)'), `the bar's icon button and title are as before (${bar.back}, ${bar.title})`);

  /* #21: a neutral tonal toggle stays neutral; the neutral filled one is the inverted pill (0105, 0111); in Mono an
     accent toggle is too since decision 0141 (with a seed it keeps its own colors: round 151's block below) */
  await load(doc(`<button class="s4-button" data-variant="tonal" data-color="neutral" aria-pressed="true" type="button" id="np">JE</button>
    <button class="s4-button" data-variant="tonal" data-color="neutral" aria-pressed="false" type="button" id="nu">Pay</button>
    <button class="s4-button" data-color="neutral" aria-pressed="true" type="button" id="fp">JE</button>
    <button class="s4-button" data-variant="tonal" aria-pressed="true" type="button" id="ap">JE</button>`));
  const bg = await page.evaluate(() => Object.fromEntries(['np', 'nu', 'fp', 'ap'].map((id) => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = getComputedStyle(document.getElementById(id)).backgroundColor; x.fillRect(0, 0, 1, 1); return [id, `rgb(${[...x.getImageData(0, 0, 1, 1).data].slice(0, 3).join(', ')})`]; })));   /* as painted: a mixed color is written color(srgb …) */
  const inv = await color('var(--md-sys-color-inverse-surface)'), hi = await color('var(--md-sys-color-surface-container-highest)', true);
  say(bg.np === inv && bg.nu === hi, `a neutral tonal toggle: pressed the inverted neutral pill, unpressed the neutral fill (${bg.np}, ${bg.nu}; ${hi})`);
  say(bg.fp === inv && bg.ap === inv, `in Mono the neutral filled toggle and the tonal toggle are the inverted pill too (${bg.fp}, ${bg.ap}; decision 0141)`);

  /* #22: no orion.js; a click on the box's padding or the label's row focuses the control, one on the helper text does not */
  await load(doc(`<div class="s4-text-field" id="tf" style="inline-size: 320px"><label for="amt">Amount</label><input id="amt"><div class="s4-text-field-supporting" id="help">Up to 12 digits.</div></div>
    <div class="s4-text-field" id="sf" style="inline-size: 320px"><label for="kind">Kind</label><select id="kind"><option>Card</option><option>Cash</option></select></div>`));
  const at = await page.evaluate(() => { const f = document.getElementById('tf'), i = f.querySelector('input').getBoundingClientRect(), l = f.querySelector('label').getBoundingClientRect(), b = f.getBoundingClientRect(), h = document.getElementById('help').getBoundingClientRect(), s = document.getElementById('sf').querySelector('select').getBoundingClientRect();
    return { pad: [b.left + 4, i.top + i.height / 2], row: [b.right - 8, l.top + l.height / 2], help: [h.left + 4, h.top + h.height / 2], sel: [document.getElementById('sf').getBoundingClientRect().left + 4, s.top + s.height / 2] }; });
  const focusAfter = async ([x, y]) => { await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.mouse.click(x, y); return page.evaluate(() => document.activeElement && document.activeElement.id); };
  const f22 = { pad: await focusAfter(at.pad), row: await focusAfter(at.row), help: await focusAfter(at.help), sel: await focusAfter(at.sel) };
  say(f22.pad === 'amt' && f22.row === 'amt' && f22.sel === 'kind', `without orion.js a click on the padding or the label's row focuses the control (${f22.pad}, ${f22.row}, ${f22.sel})`);
  say(f22.help !== 'amt', `a click on the helper text does not (${f22.help || 'nothing'})`);
  /* with orion.js the select's button opens its list once (the label layer steps aside for it) and a text field still focuses */
  await load(doc(`<div class="s4-text-field" id="tf" style="inline-size: 320px"><label for="amt">Amount</label><input id="amt"></div>
    <div class="s4-text-field" id="sf" style="inline-size: 320px"><label for="kind">Kind</label><select id="kind"><option>Card</option><option>Cash</option></select></div>`, true));
  await Q.quiet(page);
  const at2 = await page.evaluate(() => { const g = (id, sel) => { const f = document.getElementById(id), c = f.querySelector(sel).getBoundingClientRect(); return [f.getBoundingClientRect().left + 4, c.top + c.height / 2]; }; return { tf: g('tf', 'input'), sf: g('sf', '.s4-text-field-select') }; });
  const js = { tf: await focusAfter(at2.tf) };
  await page.mouse.click(...at2.sf); await Q.quiet(page);
  js.open = await page.evaluate(() => document.querySelector('#sf .s4-text-field-select').getAttribute('aria-expanded'));
  say(js.tf === 'amt' && js.open === 'true', `with orion.js a click on the padding focuses the field, and opens a select's list once (${js.tf}, expanded ${js.open})`);
  await page.keyboard.press('Escape');

  /* #23: the README's card that holds a row: a title beside a meter that fills the rest */
  await load(doc(`<div style="inline-size: 480px"><article class="s4-card" id="card"><div class="s4-card-body"><div class="s4-row"><h2 class="s4-card-title">Runway</h2><div class="s4-meter" data-value="7.2" data-max="12" aria-label="Runway" id="meter" style="flex: 1"><div class="s4-meter-track"><i class="s4-meter-fill"></i></div></div></div></div></article></div>
    <div style="display: flex; flex-direction: column; align-items: center; inline-size: 480px"><article class="s4-card" id="loose"><div class="s4-card-body"><h2 class="s4-card-title">Runway</h2></div></article></div>`, true));
  await Q.quiet(page);
  const row = await page.evaluate(() => ({ card: document.getElementById('card').getBoundingClientRect().width, meter: document.getElementById('meter').getBoundingClientRect().width, loose: document.getElementById('loose').getBoundingClientRect().width }));
  say(row.meter > row.card * 0.5, `a card's row in its body: the meter fills the rest (${Math.round(row.meter)} of ${Math.round(row.card)})`);
  say(row.loose < 40, `a card in a parent that sizes it by its content has no width of its own, as its README says (${Math.round(row.loose)}px)`);
  say(errs.length === 0, `no page errors ${errs.join('; ')}`);
}

if (!FROM) {
  console.log('round 127: site theme buttons, button corners, rows');
  const lum = (c) => { const m = String(c).match(/[\d.]+/g).slice(0, 3).map((x) => x * (/^color\(/.test(c) ? 255 : 1)).map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
  for (const t of ['landing', 'blog', 'docs', 'pricing', 'site', 'settings']) {
    const ctx = await browser.newContext({ viewport: { width: 500, height: 900 }, colorScheme: 'light' }), page = await ctx.newPage();
    await Q.arm(page); await page.goto(`${ORIGIN}/templates/${t}.html`); await Q.ready(page);
    const dark = page.locator('[data-theme-mode] [value="dark"]').first();
    if (!(await dark.count())) { say(false, `${t}: has a Dark theme button`); await ctx.close(); continue; }
    await dark.scrollIntoViewIfNeeded(); await dark.click(); await Q.quiet(page);
    const read = () => page.evaluate(() => ({ theme: document.documentElement.getAttribute('data-theme'), bg: getComputedStyle(document.body).backgroundColor, pressed: document.querySelector('[data-theme-mode] [value="dark"]').getAttribute('aria-pressed') }));
    const a = await read();
    await page.reload(); await Q.ready(page); await Q.quiet(page);
    const b = await read();
    say(a.theme === 'dark' && a.pressed === 'true' && lum(a.bg) < 0.1 && b.theme === 'dark' && lum(b.bg) < 0.1 && b.pressed === 'true', `${t}: the footer's Dark button makes the page dark (${a.bg}) and it stays dark after a reload (${b.bg}, pressed ${b.pressed})`);
    await ctx.close();
  }
  const ctx = await browser.newContext({ viewport: { width: 900, height: 900 } }), page = await ctx.newPage();
  await Q.arm(page); await page.goto(`${ORIGIN}/components/button/button.html`); await Q.ready(page);
  const corners = await page.evaluate(() => {
    const host = document.createElement('div'); host.innerHTML = '<button class="s4-button" data-shape="square" type="button">Square</button><button class="s4-button" data-toggle aria-pressed="true" type="button">Autopay</button><button class="s4-button" data-size="m" data-shape="square" type="button">Big</button><button class="s4-button" type="button">Round</button>';
    document.body.appendChild(host); S4.init(host);
    const r = (b) => parseFloat(getComputedStyle(b).borderTopLeftRadius); const [sq, tog, big, round] = host.children;
    return { square: r(sq), toggle: r(tog), big: r(big), round: r(round), h: tog.offsetHeight };
  });
  say(corners.square >= 8 && corners.square < corners.round && corners.big >= 12 && corners.toggle >= corners.h / 2 - 1, `a square button is square-ish (${corners.square}px, m ${corners.big}px), a pressed toggle keeps its round shape (${corners.toggle}px on ${corners.h}px, decision 0023), never 0`);
  const tg = page.locator('button.s4-button:has-text("Autopay")').last();
  await tg.scrollIntoViewIfNeeded(); await Q.quiet(page);
  const box = await tg.boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down();
  const pressed = await tg.evaluate((b) => { b.getAnimations().forEach((a) => a.finish()); return parseFloat(getComputedStyle(b).borderTopLeftRadius); });
  await page.mouse.up();
  say(pressed > 0 && pressed < corners.toggle, `the toggle still squares off while held (${pressed}px from ${corners.toggle}px)`);
  await page.goto(`${ORIGIN}/components/menu/menu.html`); await Q.ready(page);
  const menu = await page.evaluate(() => { const i = document.querySelector('#m-sort .s4-menu-item[role="menuitemradio"]'), c = getComputedStyle(i); return { props: c.transitionProperty, dur: c.transitionDuration }; });
  say(/background-color/.test(menu.props) && parseFloat(menu.dur) > 0, `a menu's radio item fills with State (${menu.props} ${menu.dur}; it changed at once before)`);
  await ctx.close();
}

/* ---- round 131 (decision 0127): the minifier writes a spring's linear() easing without its evenly spaced stops; it is the
   same curve. Every spring token in tokens.css (as written) and in the site and core bundles (minified) is sampled at 161
   points of the same animation; the two must agree (to 1e-6, the precision of a computed opacity). ---- */
if (!FROM) {
  console.log('round 131: minified springs are the same curves');
  const read = (f) => Object.fromEntries([...readFileSync(join(root, f), 'utf8').matchAll(/(--[a-z0-9-]+):\s*(linear\([^)]*\))/g)].map((m) => [m[1], m[2]]));
  const src = read('tokens/tokens.css');
  const ctx = await browser.newContext(), page = await ctx.newPage();
  await page.goto(`${ORIGIN}/components/button/button.html`);
  for (const bundle of ['components/orion.site.min.css', 'components/orion.core.min.css']) {
    const min = read(bundle), names = Object.keys(src).filter((n) => min[n]);
    const shorter = names.filter((n) => min[n].length < src[n].length).length;
    const worst = await page.evaluate((pairs) => {
      let worst = 0, at = '';
      for (const [name, a, b] of pairs) {
        const els = [a, b].map(() => document.body.appendChild(document.createElement('div')));
        const an = els.map((el, i) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1000, easing: [a, b][i], fill: 'both' }));
        an.forEach((x) => x.pause());
        for (let k = 0; k <= 160; k++) {
          an.forEach((x) => { x.currentTime = k * 6.25; });
          const d = Math.abs(parseFloat(getComputedStyle(els[0]).opacity) - parseFloat(getComputedStyle(els[1]).opacity));
          if (d > worst) { worst = d; at = `${name} at ${k * 6.25}ms`; }
        }
        an.forEach((x) => x.cancel()); els.forEach((el) => el.remove());
      }
      return { worst, at };
    }, names.map((n) => [n, src[n], min[n]]));
    say(names.length >= 20 && shorter === names.length && worst.worst <= 1e-6, `${bundle}: ${names.length} springs written shorter (${shorter}) draw the same curve as tokens.css (largest difference ${worst.worst}${worst.at ? ', ' + worst.at : ''})`);
  }
  await ctx.close();
}
if (!FROM) {
  /* round 132 (GitHub #38): the review's visual fixes, measured in the Showcase (demo) and the templates */
  console.log('round 132: stepper dot, presence dot, small icons, badge room, nav highlight room');
  const ratioOf = (a, b) => { const L = (c) => { const m = String(c).match(/[\d.]+/g).slice(0, 3).map((x) => x * (/^color\(/.test(c) ? 255 : 1)).map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; }; const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  for (const [scheme, seed] of [['light', null], ['dark', null], ['light', 'blue'], ['dark', 'blue']]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme }), page = await ctx.newPage();
    await Q.arm(page); await page.goto(`${ORIGIN}/demo/index.html`); await Q.ready(page);
    if (seed) { await page.evaluate((s) => S4.theme({ seed: s }), seed); await Q.quiet(page); }
    await page.evaluate(() => S4.app.go(document.querySelector('.s4-app'), 'controls')); await Q.quiet(page);   /* the Showcase's Controls view holds them all */
    const r = await page.evaluate(() => {
      const out = {}, cs = (e, p) => getComputedStyle(e, p);
      /* the stepper's done dot: a plain check, every part at full strength, on the dot's fill */
      const dot = document.querySelector('.s4-stepper > [data-state="done"] .s4-step-dot'), ic = dot.querySelector('.s4-icon'), parts = [...ic.querySelectorAll('svg path, svg circle')];
      out.step = { icon: ic.dataset.icon, faint: parts.filter((x) => parseFloat(cs(x).opacity) < 0.99 && parseFloat(cs(x.parentElement).opacity) >= 0.99).length, fg: cs(ic).color, bg: cs(dot).backgroundColor, circles: ic.querySelectorAll('circle').length };
      /* the presence dot: its own status color, inside the disc (never cut by it), ringed in the surface the avatar sits on */
      const av = document.querySelector('.s4-avatar[data-status="online"]'), a = av.getBoundingClientRect(), d = cs(av, '::after');
      const w = parseFloat(d.width), right = parseFloat(d.insetInlineEnd || d.right), bottom = parseFloat(d.bottom), R = a.width / 2;
      const cx = R - right - w / 2, cy = R - bottom - w / 2;   /* the dot's centre from the disc's centre */
      const probe = document.createElement('i'); probe.style.cssText = 'position:absolute;background:var(--s4-color-success)'; av.parentElement.appendChild(probe);
      const success = cs(probe).backgroundColor; probe.remove();
      let host = av.parentElement; while (host && cs(host).backgroundColor === 'rgba(0, 0, 0, 0)') host = host.parentElement;
      out.presence = { fill: d.backgroundColor, success, inside: Math.hypot(cx, cy) + w / 2 <= R + 0.5, reach: +(Math.hypot(cx, cy) + w / 2).toFixed(1), R, ring: d.boxShadow, ground: cs(host).backgroundColor };
      /* small icons: a heart and a play at 24 are whole; search is a line */
      const whole = (name) => { const i = document.querySelector(`.s4-icon[data-icon="${name}"]`); return i ? [...i.querySelectorAll('svg *')].every((x) => parseFloat(cs(x).opacity) >= 0.99) : null; };
      out.icons = { favorite: whole('favorite'), notifications: whole('notifications'), searchLine: [...document.querySelectorAll('.s4-icon[data-icon="search"] svg circle')].some((c) => cs(c).fill === 'none') };
      /* the badges row: "12" past the chat icon stays off the envelope beside it */
      const b12 = [...document.querySelectorAll('.s4-badge-host > .s4-badge')].find((b) => b.textContent.trim() === '12'), next = b12.parentElement.nextElementSibling;
      const br = b12.getBoundingClientRect(), nr = next.getBoundingClientRect();
      out.badge = { gap: +(nr.left - br.right).toFixed(1) };
      return out;
    });
    const tag = `${scheme}${seed ? ' ' + seed : ' Mono'}`;
    const stepRatio = ratioOf(r.step.fg, r.step.bg);
    say(r.step.icon === 'tick' && !r.step.circles && !r.step.faint && stepRatio >= 4.5, `${tag}: the done step is a plain check, whole, ${stepRatio.toFixed(2)}:1 on its dot (${r.step.fg} on ${r.step.bg})`);
    say(r.presence.fill === r.presence.success && r.presence.inside && r.presence.ring.includes(r.presence.ground), `${tag}: the presence dot is the success color (${r.presence.fill}), inside the disc (reaches ${r.presence.reach} of ${r.presence.R}px), ringed in the ${r.presence.ground} it sits on`);
    say(r.icons.favorite === true && r.icons.notifications === true && r.icons.searchLine, `${tag}: a heart and a bell at 24 are drawn whole, search is a line magnifier (${JSON.stringify(r.icons)})`);
    say(r.badge.gap >= 0, `${tag}: the "12" badge ends ${r.badge.gap}px before the envelope beside it`);
    await ctx.close();
  }
  /* the nav bar's highlight at 390: room above and below it in the bar (it sat 6px from the bar's edges) */
  for (const t of ['dashboard', 'chat']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), page = await ctx.newPage();
    await Q.arm(page); await page.goto(`${ORIGIN}/templates/${t}.html`); await Q.ready(page); await Q.quiet(page);
    const n = await page.evaluate(() => {
      const bar = document.querySelector('.s4-nav-bar'), pill = bar && bar.querySelector('.s4-nav-pill'); if (!pill) return null;
      const b = bar.getBoundingClientRect(), padB = parseFloat(getComputedStyle(bar).paddingBottom) || 0;
      const cur = bar.querySelector('.s4-nav-item[aria-current]:not([aria-current="false"])'), ic = cur.querySelector('.s4-icon').getBoundingClientRect(), lab = cur.querySelector('.s4-nav-label').getBoundingClientRect();
      /* the highlight's box: the current item inset by its --_hl-iy (the pill is a moving window of nested squares, base.css;
         the item's hover layer draws exactly this box, issue 81) */
      const r = cur.getBoundingClientRect(), iy = parseFloat(getComputedStyle(cur).getPropertyValue('--_hl-iy')) || 0, p = { top: r.top + iy, bottom: r.bottom - iy, height: r.height - 2 * iy };
      return { top: +(p.top - b.top).toFixed(1), bottom: +(b.bottom - padB - p.bottom).toFixed(1), h: +p.height.toFixed(1), bar: +b.height.toFixed(1), iconRoom: +(ic.top - p.top).toFixed(1), labelRoom: +(p.bottom - lab.bottom).toFixed(1), pad: parseFloat(getComputedStyle(cur).paddingTop) };
    });
    /* 10px of the bar each side at the default scale (the item's 12 top padding less 2); a compact page (the dashboard) has 8 */
    const want = n ? n.pad - 2.5 : 99;
    say(n && n.top >= want && n.bottom >= want && n.top >= 7.5 && n.bar <= 81 && n.iconRoom >= 5 && n.labelRoom >= 5, `${t}: the nav highlight sits ${n && n.top}px from the bar's top and ${n && n.bottom}px from its bottom (before the safe area; the item's top padding ${n && n.pad}px), the bar ${n && n.bar}px, with ${n && n.iconRoom}px over the icon and ${n && n.labelRoom}px under the label`);
    await ctx.close();
  }
}

if (!FROM) {
  /* round 136: the round-123 One Selection Language lab is a record of what the owner saw. Its question 1, option B, draws the
     tab indicator inverse with the tab labels' copies inside it; since round 130 the indicator is a moving window, and the
     copies sat at the window's corner, nowhere near the tabs. Each copy must sit on its tab, inside the window's holder, the
     selected one in the inverse words on the inverse fill, before and after a tap moves it. */
  console.log('round 136: the selection lab\'s option B (inverse tabs with their labels\' copies) on the moving window');
  for (const scheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme }), page = await ctx.newPage();
    await Q.arm(page); await page.goto(`${ORIGIN}/explore/selection-frame.html?s=pick&theme=${scheme}&fam=B&lab=1`); await Q.ready(page); await Q.quiet(page);
    const read = () => page.evaluate(() => {
      const list = document.querySelector('[data-sel="tabs"]'), ind = list.querySelector('.s4-tabs-indicator'), layer = list.querySelector('.sl-copies');
      if (!layer) return { missing: true };
      const tabs = [...list.querySelectorAll('.s4-tab')], i = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'), c = layer.children[i], t = tabs[i].getBoundingClientRect(), r = c.getBoundingClientRect();
      const probe = (v) => { const d = document.createElement('i'); d.style.color = `var(${v})`; document.body.append(d); const x = getComputedStyle(d).color; d.remove(); return x; };
      const fill = ind.querySelector('s4-w3');
      return { inHolder: !!layer.closest('s4-w4'), off: +Math.max(Math.abs(r.left - t.left), Math.abs(r.top - t.top), Math.abs(r.width - t.width), Math.abs(r.height - t.height)).toFixed(1), words: getComputedStyle(c).color, wantWords: probe('--md-sys-color-inverse-on-surface'), fill: fill ? getComputedStyle(fill).backgroundColor : '', wantFill: probe('--md-sys-color-inverse-surface'), tab: tabs[i].textContent.trim() };
    });
    const a = await read();
    say(!a.missing && a.inHolder && a.off <= 1 && a.words === a.wantWords && a.fill === a.wantFill, `${scheme}: the selected tab's copy ("${a.tab}") sits on its tab (${a.off}px off) inside the window's holder (${a.inHolder}), in ${a.words} on ${a.fill}`);
    await page.click('[data-sel="tabs"] #sf-t2'); await Q.quiet(page);
    const b = await read();
    say(!b.missing && b.tab === 'Overdue' && b.off <= 1, `${scheme}: after a tap on Overdue its copy sits on it (${b.off}px off)`);
    await ctx.close();
  }
}

if (!FROM) {
  /* round 136: the app shell's bottom inset (what a FAB or a floating toolbar reads to clear the nav bar) is the bar's height
     with no script too: it was set only once nav-bar.js marked the shell (round 130). With and without JavaScript, at 390 the
     inset inside the app body is the bar's own height; at 1280 (the rail, no bar) it is 0. */
  console.log('round 136: the app shell\'s bottom inset needs no script');
  for (const js of [false, true]) for (const width of [390, 1280]) {
    const ctx = await browser.newContext({ viewport: { width, height: 844 }, javaScriptEnabled: js }), page = await ctx.newPage();
    await page.goto(`${ORIGIN}/templates/dashboard.html`, { waitUntil: 'load' });
    if (js) { await Q.arm(page); await Q.ready(page); }
    const r = await page.evaluate(() => {
      const body = document.querySelector('.s4-app > .s4-app-body'), bar = document.querySelector('.s4-app > .s4-nav-bar'), d = document.createElement('div');
      d.style.cssText = 'position:absolute;inline-size:1px;block-size:var(--s4-app-inset-bottom)'; body.append(d);
      const h = d.getBoundingClientRect().height; d.style.blockSize = 'var(--s4-size-nav-bar)'; const t = d.getBoundingClientRect().height; d.remove();
      return { inset: +h.toFixed(1), want: bar && bar.getClientRects().length ? +t.toFixed(1) : 0, shown: !!(bar && bar.getClientRects().length) };
    });
    say(Math.abs(r.inset - r.want) <= 0.5 && r.shown === (width < 840), `${js ? 'with' : 'without'} JavaScript at ${width}: the inset inside the app body is ${r.inset}px (want ${r.want}px: the nav bar ${r.shown ? 'shown' : 'hidden'})`);
    await ctx.close();
  }
}

/* ---- Selection in Mono (decision 0130, GitHub #39) ---- */
if (!FROM) {
  console.log('Selection in Mono: where you are takes the mid gray, what you pick stays black; with a seed each part keeps its role');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Mono</title><link rel="stylesheet" href="${ORIGIN}/components/orion.css"></head><body><main style="padding: 24px; display: grid; gap: 16px">
    <ol class="s4-stepper" aria-label="Steps"><li data-state="done"><span class="s4-step-dot"><span class="s4-icon" data-icon="tick"></span></span><span class="s4-step-label">One</span></li><li data-state="current" aria-current="step"><span class="s4-step-dot">2</span><span class="s4-step-label">Two</span></li><li><span class="s4-step-dot">3</span><span class="s4-step-label">Three</span></li></ol>
    <nav class="s4-pagination" aria-label="Pagination"><a class="s4-page" href="#1">1</a><a class="s4-page" href="#2" aria-current="page">2</a><a class="s4-page" href="#3">3</a></nav>
    <div class="s4-button-group" data-connected data-select="single" aria-label="View"><button class="s4-button" type="button" aria-pressed="true">Day</button><button class="s4-button" type="button" aria-pressed="false">Week</button></div>
    <nav class="s4-nav-bar" aria-label="Main"><a class="s4-nav-item" href="#a"><span class="s4-nav-indicator"><span class="s4-icon" data-icon="home"></span></span><span class="s4-nav-label">Home</span></a><a class="s4-nav-item" href="#b" aria-current="page"><span class="s4-nav-indicator"><span class="s4-icon" data-icon="settings"></span></span><span class="s4-nav-label">Settings</span></a></nav>
    </main><script src="${ORIGIN}/components/assets/icons.js"></script><script src="${ORIGIN}/components/orion.js"></script></body></html>`;
  const read = () => page.evaluate(() => {
    document.getAnimations().forEach((a) => a.finish());
    const role = (v) => { const t = document.createElement('i'); t.style.color = v; document.body.appendChild(t); const c = getComputedStyle(t).color; t.remove(); return c; };
    const bg = (sel) => getComputedStyle(document.querySelector(sel)).backgroundColor, pill = document.querySelector('.s4-nav-pill');
    const gfill = () => { const g = document.querySelector('.s4-button-group'), ink = g.matches('[data-s4-ink]') && g.querySelector(':scope > .s4-button-group-ink:not([hidden])'), front = ink && ink.lastElementChild;
      return getComputedStyle(front ? (front.querySelector(':scope > s4-w1 > s4-w2 > s4-w3') || front) : g.querySelector(':scope > [aria-pressed="true"]')).backgroundColor; };
    return { pill: pill ? getComputedStyle(pill.querySelector(':scope > s4-w1 > s4-w2 > s4-w3') || pill).backgroundColor : null, step: bg('.s4-stepper [data-state="current"] > .s4-step-dot'), page: bg('.s4-page[aria-current]'),
      group: gfill(),
      cur: role('var(--s4-color-current)'), nav: role('var(--s4-color-nav-selected)'), inv: role('var(--md-sys-color-inverse-surface)'), primary: role('var(--md-sys-color-primary)'),
      set: getComputedStyle(document.documentElement).getPropertyValue('--s4-color-current').trim() };
  });
  const rgb = (s) => s.match(/[\d.]+/g).slice(0, 3).map((v) => v * (/^color\(/.test(s) ? 255 : 1)), lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ratio = (a, b) => { const x = lum(rgb(a)), y = lum(rgb(b)); return ((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme });
    await Q.arm(page); await page.setContent(html, { waitUntil: 'load' }); await Q.quiet(page);
    const m = await read();
    say(m.set && m.pill === m.cur && m.step === m.cur && m.page === m.cur, `${scheme}, Mono: the nav highlight, the current step and the current page are the mid gray ${m.cur} (highlight ${m.pill}, step ${m.step}, page ${m.page})`);
    say(m.group === m.inv && +ratio(m.cur, m.inv) >= 1.5 && +ratio(m.cur, m.primary) >= 1.5, `${scheme}, Mono: a button group's pick stays the inverted pill ${m.group}; where you are stands ${ratio(m.cur, m.inv)}:1 from a pick and ${ratio(m.cur, m.primary)}:1 from the filled button (1.5 needed)`);
    await page.evaluate(() => S4.theme({ seed: 'blue' }));
    await page.waitForFunction(() => document.adoptedStyleSheets.some((s) => s.cssRules.length)); await Q.quiet(page);
    const s = await read();
    say(!s.set && s.pill === s.nav && s.step === s.primary && s.page === s.inv && s.group === s.inv, `${scheme}, blue: --s4-color-current is unset; the highlight is the accent's (${s.pill}), the step primary (${s.step}), the page and the pick inverse-surface (${s.page}, ${s.group}), as before`);
    await page.evaluate(() => S4.theme({ seed: 'mono' })); await page.waitForFunction(() => !document.adoptedStyleSheets.some((s) => s.cssRules.length)); await Q.quiet(page);
    const b = await read();
    say(b.set && b.pill === b.cur && b.step === b.cur && b.page === b.cur, `${scheme}, back to Mono: the mid gray again (${b.pill}, ${b.step}, ${b.page})`);
  }
  say(errs.length === 0, `no page errors ${errs.join('; ')}`);
  await ctx.close();
}

/* ---- round 140 (decision 0133, GitHub #40 item 4): gaps five app builds hit in the runtime ---- */
if (!FROM) {
  console.log('round 140: S4.ready, the split\'s title and fill, states.load, one choice across chip sets, picking a day, the site pane');
  const head = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Gaps</title><link rel="stylesheet" href="${ORIGIN}/components/orion.css"></head><body>`;
  const tail = `<script src="${ORIGIN}/components/assets/icons.js"></script><script src="${ORIGIN}/components/orion.js"></script>`;
  const role = (page, v) => page.evaluate((v) => { const t = document.createElement('i'); t.style.color = v; document.body.appendChild(t); const c = getComputedStyle(t).color; t.remove(); return c; }, v);

  /* 1. S4.ready: an end-of-body script runs before Orion sets components up; inside S4.ready.then it reads their values */
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.setContent(head + `<main style="padding:24px">
      <div class="s4-text-field s4-tag-input" id="tags" data-name="labels" data-values="Taxes, Urgent"><label for="labels">Labels</label><div class="s4-tag-input-row"><input id="labels"></div></div>
      <div class="s4-text-field s4-time-field" id="time"><label for="start">Start</label><input id="start" value="09:30"></div>
      <div class="s4-button-group" id="bg" data-select="single" aria-label="View"><button class="s4-button" type="button" value="day">Day</button><button class="s4-button" type="button" value="week" aria-pressed="true">Week</button></div>
      </main>` + tail + `<script>
      var read = function () { return { tags: S4.tagInput.values(document.getElementById('tags')), time: S4.timeField.value(document.getElementById('time')), view: S4.buttonGroup.value(document.getElementById('bg')) }; };
      window.__now = read(); window.__ready = typeof S4.ready.then;
      S4.ready.then(function (s) { window.__later = read(); window.__same = s === S4; });
      </script></body></html>`, { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__later);
    const r = await page.evaluate(() => ({ now: window.__now, later: window.__later, same: window.__same, kind: window.__ready }));
    console.log(`    at the end of <body>: ${JSON.stringify(r.now)}; in S4.ready.then: ${JSON.stringify(r.later)}`);
    say(r.kind === 'function' && r.same, 'S4.ready is a promise that resolves with S4');
    say(JSON.stringify(r.later.tags) === '["Taxes","Urgent"]' && r.later.time != null && r.later.view === 'week', `inside S4.ready.then the tag input, time field and button group give their values (${JSON.stringify(r.later)})`);
    const late = await page.evaluate(() => S4.ready.then(() => 'yes'));
    say(late === 'yes', 'S4.ready.then after Orion is set up runs at once');
    say(errs.length === 0, `no page errors ${errs.join('; ')}`);
    await ctx.close();
  }

  /* 2. the split: the bar's title follows data-detail-title while open; data-sticky="fill" keeps a short conversation's composer at the foot */
  const shell = (fill) => head + `<div class="s4-app"><div class="s4-app-body">
      <header class="s4-top-app-bar"><h1 class="s4-app-bar-title">Chats</h1></header>
      <main class="s4-content"><div class="s4-split" id="split" data-detail-title="Nobody">
        <section class="s4-split-pane" aria-label="Chats"><ul class="s4-list" role="listbox" aria-label="Chats" id="list">
          <li role="none"><div class="s4-list-item" role="option" data-value="Ana" data-split-open><span class="s4-list-item-content"><span class="s4-list-item-headline">Ana</span></span></div></li>
          <li role="none"><div class="s4-list-item" role="option" data-value="Ben" data-split-open><span class="s4-list-item-content"><span class="s4-list-item-headline">Ben</span></span></div></li>
        </ul></section>
        <section class="s4-split-pane" ${fill} aria-label="Conversation">
          <ol class="s4-thread" aria-label="Conversation"><li class="s4-message">Hello there</li></ol>
          <form class="s4-composer s4-glass" id="composer"><div class="s4-text-field"><textarea rows="1" aria-label="Message"></textarea></div><button class="s4-icon-button" data-variant="filled" type="submit" aria-label="Send"><span class="s4-icon" data-icon="send"></span></button></form>
        </section>
      </div></main></div></div>` + tail + `<script>
      /* the app names the conversation after the click that opened it (a fetch, a later handler) */
      document.getElementById('list').addEventListener('s4-change', function (e) { setTimeout(function () { document.getElementById('split').dataset.detailTitle = e.detail.value; }, 50); });
      </script></body></html>`;
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await Q.arm(page); await page.goto(`${ORIGIN}/index.html`); await page.setContent(shell('data-sticky="fill"'), { waitUntil: 'load' }); await Q.ready(page); await Q.quiet(page);
    const title = () => page.evaluate(() => document.querySelector('.s4-app-bar-title').textContent);
    await page.click('[data-value="Ana"]');
    await page.waitForFunction(() => document.querySelector('.s4-app-bar-title').textContent === 'Ana', null, { timeout: 4000 }).catch(() => {});
    say(await title() === 'Ana', `at 390 the bar names the conversation the app named after the click (${await title()}; the split opened when data-detail-title was still "Nobody")`);
    await page.evaluate(() => { document.getElementById('split').dataset.detailTitle = 'Ana Lopez'; });
    await page.waitForFunction(() => document.querySelector('.s4-app-bar-title').textContent === 'Ana Lopez', null, { timeout: 4000 }).catch(() => {});
    say(await title() === 'Ana Lopez', `renamed while open, the bar follows (${await title()})`);
    await Q.quiet(page); await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
    const m = await page.evaluate(() => { const c = document.getElementById('composer').getBoundingClientRect(); return { gap: Math.round(innerHeight - c.bottom), scroll: document.documentElement.scrollHeight - innerHeight }; });
    say(m.gap >= 0 && m.gap <= 48 && m.scroll <= 1, `at 390 data-sticky="fill": a one-message conversation's composer sits ${m.gap}px above the foot of the screen (48 or less), the page scrolls ${m.scroll}px`);
    await page.goBack(); await page.waitForFunction(() => document.querySelector('.s4-app-bar-title').textContent === 'Chats', null, { timeout: 4000 }).catch(() => {});
    say(await title() === 'Chats', `Back: the bar shows the view's title again (${await title()})`);
    await page.click('[data-value="Ben"]');
    await page.waitForFunction(() => document.querySelector('.s4-app-bar-title').textContent === 'Ben', null, { timeout: 4000 }).catch(() => {});
    say(await title() === 'Ben', `the next conversation gets its own name, not the previous one's (${await title()})`);
    say(errs.length === 0, `no page errors ${errs.join('; ')}`);
    await ctx.close();
  }
  for (const fill of ['data-sticky="fill"', 'data-sticky']) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
    await Q.arm(page); await page.setContent(shell(fill), { waitUntil: 'load' }); await Q.ready(page); await Q.quiet(page);
    const m = await page.evaluate(() => { const c = document.getElementById('composer').getBoundingClientRect(), p = c && document.getElementById('composer').parentElement.getBoundingClientRect(); return { gap: Math.round(innerHeight - c.bottom), pane: Math.round(p.height) }; });
    if (fill === 'data-sticky') say(m.gap > 300, `at 1280 a plain data-sticky pane is unchanged: as tall as what it holds (${m.pane}px), its composer ${m.gap}px above the foot`);
    else say(m.gap >= 0 && m.gap <= 48, `at 1280 data-sticky="fill": the pane is ${m.pane}px tall and the composer sits ${m.gap}px above the foot of the window (48 or less)`);
    await ctx.close();
  }

  /* 3. S4.states.load: a failure the app never catches is no unhandled rejection; a caller that catches still gets it; what
     .then() draws is there by the ready part's first frame */
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.setContent(head + `<main style="padding:24px">
      <div class="s4-states" id="a" data-state="ready"><div data-when="loading" data-rows="2"></div><div data-when="error" class="s4-empty"><p class="s4-empty-text">Couldn’t load.</p></div><ul data-when="ready" class="s4-list"></ul></div>
      <div class="s4-states" id="b" data-state="ready"><div data-when="loading" data-rows="2"></div><div data-when="error" class="s4-empty"><p class="s4-empty-text">Couldn’t load.</p></div><ul data-when="ready" class="s4-list"></ul></div>
      <div class="s4-states" id="c" data-state="loading"><div data-when="loading" data-rows="2"></div><ul data-when="ready" class="s4-list" id="c-list"></ul></div>
      </main>` + tail + `<script>window.__unhandled = 0; addEventListener('unhandledrejection', function () { window.__unhandled++; });</script></body></html>`, { waitUntil: 'load' });
    await page.evaluate(() => S4.ready);
    const r = await page.evaluate(async () => {
      const out = {};
      S4.states.load(document.getElementById('a'), Promise.reject(new Error('down')));   /* the app ignores the result */
      out.caught = await S4.states.load(document.getElementById('b'), Promise.reject(new Error('gone'))).then(() => 'resolved', (e) => e.message);
      const c = document.getElementById('c'), list = document.getElementById('c-list');
      c.addEventListener('s4-state', () => requestAnimationFrame(() => { out.firstFrame = list.children.length; }), { once: true });
      await S4.states.load(c, new Promise((res) => setTimeout(() => res([1, 2]), 30))).then((rows) => { list.innerHTML = rows.map((n) => '<li class="s4-list-item">Row ' + n + '</li>').join(''); });
      await new Promise((res) => setTimeout(res, 300));
      out.unhandled = window.__unhandled; out.a = S4.states.get(document.getElementById('a')); out.b = S4.states.get(document.getElementById('b'));
      return out;
    });
    say(r.a === 'error' && r.unhandled === 0 && !errs.length, `a failure the app never catches shows the error part (${r.a}) and is not an unhandled rejection (${r.unhandled}; page errors: ${errs.join('; ') || 'none'})`);
    say(r.caught === 'gone' && r.b === 'error', `a caller that catches still gets the rejection (${r.caught})`);
    say(r.firstFrame === 2, `rows drawn in .then() are there on the ready part's first frame (${r.firstFrame} rows)`);
    await ctx.close();
  }

  /* 4. one choice across several headed chip sets (data-select="single" on the element that holds them) */
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
    await page.setContent(head + `<main style="padding:24px">
      <div id="times" role="group" aria-label="Time" data-select="single">
        <h3>Morning</h3><div class="s4-chip-set" aria-label="Morning"><button class="s4-chip" data-type="filter" type="button" id="t9">9:00</button><button class="s4-chip" data-type="filter" type="button" id="t10">10:00</button></div>
        <h3>Afternoon</h3><div class="s4-chip-set" aria-label="Afternoon"><button class="s4-chip" data-type="filter" type="button" id="t14">14:00</button></div>
        <div class="s4-chip-set" data-select="multi" aria-label="Extras"><button class="s4-chip" data-type="filter" type="button" id="x1">Wash</button><button class="s4-chip" data-type="filter" type="button" id="x2">Dry</button></div>
      </div>
      <div class="s4-chip-set" aria-label="Plain"><button class="s4-chip" data-type="filter" type="button" id="p1">One</button><button class="s4-chip" data-type="filter" type="button" id="p2">Two</button></div>
      <div id="clear" data-select="single" data-clearable aria-label="Clearable"><div class="s4-chip-set"><button class="s4-chip" data-type="filter" type="button" id="c1">A</button></div><div class="s4-chip-set"><button class="s4-chip" data-type="filter" type="button" id="c2">B</button></div></div>
      </main>` + tail + `</body></html>`, { waitUntil: 'load' });
    await page.evaluate(() => S4.ready);
    const pressed = () => page.evaluate(() => [...document.querySelectorAll('.s4-chip[aria-pressed="true"]')].map((c) => c.id).join(' '));
    await page.click('#t9'); await page.click('#t14');
    say(await pressed() === 't14', `pressing 14:00 after 9:00 unpresses 9:00 in the other set (${await pressed()})`);
    await page.click('#t14');
    say(await pressed() === 't14', `pressing the pressed chip keeps it (one choice, not clearable) (${await pressed()})`);
    await page.click('#x1'); await page.click('#x2'); await page.click('#p1'); await page.click('#p2');
    say(await pressed() === 't14 x1 x2 p1 p2', `a set with its own data-select (multi) and a plain set are unchanged (${await pressed()})`);
    await page.click('#c1'); await page.click('#c2'); await page.click('#c2');
    say(!/c1|c2/.test(await pressed()), `data-clearable on the holder: the pressed chip clears (${await pressed()})`);
    await ctx.close();
  }

  /* 5. picking a day in .s4-month (data-pick): it stays picked, in the inverted neutral; days can be disabled */
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.setContent(head + `<main style="padding:24px;max-inline-size:420px">
      <div class="s4-month" id="pick" data-pick data-month="2026-12" data-today="2026-12-01" data-min="2026-12-05" data-max="2027-01-10" data-disabled="2026-12-25" data-disabled-days="0" aria-label="Day"></div>
      <div class="s4-month" id="read" data-month="2026-12" data-today="2026-12-01" aria-label="Plan"></div>
      </main>` + tail + `</body></html>`, { waitUntil: 'load' });
    await page.evaluate(() => S4.ready);
    const st = await page.evaluate(() => { const d = (id, x) => document.querySelector('#' + id + ' [data-date="' + x + '"]'); return { before: d('pick', '2026-12-04').getAttribute('aria-disabled'), xmas: d('pick', '2026-12-25').getAttribute('aria-disabled'), sunday: d('pick', '2026-12-06').getAttribute('aria-disabled'), open: d('pick', '2026-12-08').getAttribute('aria-disabled'), prev: document.querySelector('#pick [data-month-step="-1"]').disabled, next: document.querySelector('#pick [data-month-step="1"]').disabled, plain: [...document.querySelectorAll('#read [aria-disabled]')].length }; });
    say(st.before === 'true' && st.xmas === 'true' && st.sunday === 'true' && st.open === null, `days before data-min, a listed date and Sundays are disabled, others not (${JSON.stringify(st)})`);
    say(st.prev && !st.next && st.plain === 0, 'paging stops at data-min\'s month; a month without these attributes disables nothing');
    const todayBg = () => page.evaluate(() => { document.getAnimations().forEach((a) => a.finish()); return getComputedStyle(document.querySelector('#pick [data-today]'), '::after').backgroundColor; }), today = await todayBg();   /* with nothing picked yet */
    const events = await page.evaluate(() => { window.__sel = []; document.getElementById('pick').addEventListener('s4-select', (e) => window.__sel.push(e.detail.date)); return true; });
    await page.click('#pick [data-date="2026-12-08"]'); await page.click('#pick [data-date="2026-12-08"]'); await page.click('#pick [data-date="2026-12-25"]', { force: true });   /* Playwright waits on aria-disabled; a person can still tap it */
    const p = await page.evaluate(() => { document.getAnimations().forEach((a) => a.finish()); const b = document.querySelector('#pick [data-date="2026-12-08"]'); return { pressed: b.getAttribute('aria-pressed'), sel: window.__sel, xmas: document.querySelector('#pick [data-date="2026-12-25"]').getAttribute('aria-pressed'), disc: getComputedStyle(b, '::after').backgroundColor, fg: getComputedStyle(b).color }; });
    const inv = await role(page, 'var(--md-sys-color-inverse-surface)'), invOn = await role(page, 'var(--md-sys-color-inverse-on-surface)');
    say(p.pressed === 'true' && JSON.stringify(p.sel) === '["2026-12-08"]' && p.xmas === 'false', `a tapped day is picked and stays picked; a disabled day does nothing (${JSON.stringify(p.sel)})`);
    say(p.disc === inv && p.fg === invOn, `the picked day is the inverted neutral (${p.disc} on ${p.fg}; inverse-surface ${inv})`);
    const cur = await role(page, 'var(--s4-color-current)');
    const lum = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map((x) => { if (!/^color\(/.test(c)) x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const apart = ((Math.max(lum(today), lum(inv)) + 0.05) / (Math.min(lum(today), lum(inv)) + 0.05)).toFixed(2);
    say(today === cur && +apart >= 1.5, `in Mono a picking month's today is the where-you-are gray (${today}, --s4-color-current ${cur}), ${apart}:1 from the pick (1.5 needed, decision 0130)`);
    const quiet = +((await todayBg()).match(/([\d.]+)\)$/) || [])[1]; say(quiet > 0.05 && quiet < 0.3, `and once another day is picked it is a pale disc (opacity ${quiet}; decision 0141)`);
    await page.click('#read [data-date="2026-12-08"]'); await page.click('#read [data-date="2026-12-08"]');
    const q = await page.evaluate(() => { document.getAnimations().forEach((a) => a.finish()); return document.querySelector('#read [data-date="2026-12-08"]').getAttribute('aria-pressed'); });
    say(q === 'false', 'a month without data-pick still clears on a second tap, as before');
    await page.click('#read [data-date="2026-12-09"]');
    const r2 = await page.evaluate(() => { document.getAnimations().forEach((a) => a.finish()); return getComputedStyle(document.querySelector('#read [data-date="2026-12-09"]'), '::after').backgroundColor; });
    say(r2 === await role(page, 'var(--md-sys-color-primary-container)'), `and its pressed day keeps its own look (${r2})`);
    say(errs.length === 0, `no page errors ${errs.join('; ')}`);
    await ctx.close();
  }

  /* 6. the site bundle styles a pane and has S4.ready */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), page = await ctx.newPage();
    await page.goto(`${ORIGIN}/index.html`);
    await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Site</title><link rel="stylesheet" href="${ORIGIN}/components/orion.site.min.css"></head><body class="s4-site"><main class="s4-site-section"><section class="s4-pane" id="pane" aria-labelledby="h"><h2 class="s4-pane-title" id="h">Visit</h2><p class="s4-pane-supporting">Open every day.</p></section></main><script src="${ORIGIN}/components/assets/icons-site.js"></script><script src="${ORIGIN}/components/orion.site.min.js"></script></body></html>`, { waitUntil: 'load' });
    const r = await page.evaluate(async () => { await S4.ready; const p = getComputedStyle(document.getElementById('pane')); const t = document.createElement('i'); t.style.color = 'var(--md-sys-color-surface-container-low)'; document.body.append(t); const want = getComputedStyle(t).color; t.remove(); return { bg: p.backgroundColor, want, pad: parseFloat(p.paddingTop), radius: parseFloat(p.borderTopLeftRadius) }; });
    say(r.bg === r.want && r.pad >= 16 && r.radius > 0, `the site bundle draws a pane: ${r.bg} (surface-container-low ${r.want}), ${r.pad}px padding, ${r.radius}px corners; S4.ready resolves there too`);
    await ctx.close();
  }
}

/* ---- round 143: cleanups from the fresh builds ---- */
if (!FROM) {
  console.log('round 143: the speaker-change room past an app element, a signup that is also a form, shortcut hints on a phone');
  /* 1. Messages: a new speaker gets its room after one app element of its own (a reaction row), not after a day */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), page = await ctx.newPage();
    await page.goto(`${ORIGIN}/index.html`);
    await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Thread</title><link rel="stylesheet" href="${ORIGIN}/components/orion.core.min.css"></head><body><ol class="s4-thread" aria-label="Conversation">
      <li class="s4-message" id="a1"><p>Can you send the invoice?</p></li>
      <li class="s4-message" data-from="me" id="b1"><p>Sent it.</p></li>
      <li class="s4-message" data-from="me" id="b2"><p>Just now.</p></li>
      <li class="hc-reactions" id="r1">Liked</li>
      <li class="s4-message" id="a2"><p>Thanks!</p></li>
      <li class="hc-reactions" id="r2">Liked</li>
      <li class="s4-message" id="a3"><p>One more thing.</p></li>
      <li class="s4-thread-day" id="d1">Today</li>
      <li class="s4-message" data-from="me" id="b3"><p>Sure.</p></li>
    </ol></body></html>`, { waitUntil: 'load' });
    const m = await page.evaluate(() => Object.fromEntries(['a1', 'b1', 'b2', 'a2', 'a3', 'b3'].map((id) => [id, parseFloat(getComputedStyle(document.getElementById(id)).marginBlockStart) || 0])));
    say(m.b1 === 8 && m.b2 === 0, `adjacent bubbles: a new speaker gets 8px (${m.b1}), the same speaker none (${m.b2})`);
    say(m.a2 === 8, `a new speaker after an app element of its own (a reaction row) still gets 8px (${m.a2}; it was 0)`);
    say(m.a3 === 0 && m.b3 === 0, `the same speaker after a reaction row gets none (${m.a3}); after a day, which has room of its own, none (${m.b3})`);
    await ctx.close();
  }
  /* 2. a signup band that is also a .s4-form (its messages and timing) stays one row, with the signup's gap */
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
    await page.goto(`${ORIGIN}/index.html`);
    await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Signup</title><link rel="stylesheet" href="${ORIGIN}/components/orion.site.min.css"></head><body class="s4-site"><main class="s4-site-section">
      <form class="s4-site-signup" id="plain"><div class="s4-text-field"><label for="e1">Email</label><input id="e1" type="email"></div><button class="s4-button" type="submit">Subscribe</button></form>
      <form class="s4-form s4-site-signup" id="both" novalidate><div class="s4-text-field"><label for="e2">Email</label><input id="e2" type="email"></div><button class="s4-button" type="submit">Subscribe</button></form>
    </main><script src="${ORIGIN}/components/assets/icons-site.js"></script><script src="${ORIGIN}/components/orion.site.min.js"></script></body></html>`, { waitUntil: 'load' });
    const r = await page.evaluate(() => ['plain', 'both'].map((id) => { const f = document.getElementById(id), cs = getComputedStyle(f), a = f.querySelector('.s4-text-field').getBoundingClientRect(), b = f.querySelector('.s4-button').getBoundingClientRect(); return { dir: cs.flexDirection, gap: parseFloat(cs.columnGap), row: b.left >= a.right - 1 && b.top < a.bottom }; }));
    say(r.every((x) => x.dir === 'row' && x.row && x.gap === 8), `a signup and a signup that is also a .s4-form both lay out as one row, the button beside the field, 8px apart (${JSON.stringify(r)}; the form was a column)`);
    await ctx.close();
  }
  /* 3. a shortcut hint on a control shows with a mouse and is not shown where the pointer is a finger; keys in text still show */
  for (const touch of [false, true]) {
    const ctx = await browser.newContext({ viewport: { width: touch ? 390 : 1280, height: 800 }, hasTouch: touch, isMobile: touch && browserName === 'chromium' }), page = await ctx.newPage();
    await page.goto(`${ORIGIN}/index.html`);
    await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Keys</title><link rel="stylesheet" href="${ORIGIN}/components/orion.css"></head><body>
      <button class="s4-button" type="button" data-shortcut="mod+shift+p" id="btn">Pause<kbd class="s4-kbd" id="hint">Ctrl+Shift+P</kbd></button>
      <p>Search with <span class="s4-keys"><kbd class="s4-kbd" id="inline">Ctrl</kbd><kbd class="s4-kbd">K</kbd></span>.</p>
    </body></html>`, { waitUntil: 'load' });
    const r = await page.evaluate(() => ({ coarse: matchMedia('(hover: none) and (pointer: coarse)').matches, hint: getComputedStyle(document.getElementById('hint')).display, inline: getComputedStyle(document.getElementById('inline')).display }));
    if (!touch) say(r.hint !== 'none' && r.inline !== 'none', `with a mouse the button's hint shows (${r.hint}) and keys in text show (${r.inline})`);
    else if (r.coarse) say(r.hint === 'none' && r.inline !== 'none', `on a phone (no hover, a coarse pointer) the button's hint is not shown (${r.hint}); keys in text still show (${r.inline})`);
    else console.log(`  - ${browserName} does not report a coarse pointer here; the phone case is proved in chromium`);
    await ctx.close();
  }
}

/* ---- round 151 (3.0), decision 0141: small faults a person meets ---- */
if (!LOOK) {
  console.log('round 151: small faults');
  const px = async (page, clip) => { const shot = (await page.screenshot({ clip })).toString('base64'); return page.evaluate(async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return { w: i.width, h: i.height, d: [...x.getImageData(0, 0, i.width, i.height).data] }; }, shot); };
  /* a page of Orion with this body; opts go to the browser context */
  const make = async (body, opts = {}, bundle = 'orion', bodyAttr = '') => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, ...opts }), page = await ctx.newPage();
    page.on('pageerror', (e) => fails.push('round 151 page error: ' + e.message));
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Faults</title><link rel="stylesheet" href="${ORIGIN}/components/${bundle}.css"></head><body ${bodyAttr}>${body}<script src="${ORIGIN}/components/assets/${bundle === 'orion' ? 'icons' : 'icons-site'}.js"></script><script src="${ORIGIN}/components/${bundle}.js"></script></body></html>`;
    await page.route('**/faults.html', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: html }));   /* a page of its own: setContent keeps the old window, and Orion's focus listeners with it */
    await page.goto(`${ORIGIN}/faults.html`, { waitUntil: 'load' });
    await page.evaluate(() => S4.ready); await page.waitForTimeout(120);
    return { page, close: () => ctx.close() };
  };
  /* helpers inside the page: a color as the browser paints it, contrast, and how colorful it is */
  const IN = () => {
    const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const F = window.__f = {};
    F.c = (v) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = v; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
    F.over = (t, b) => [0, 1, 2].map((i) => t[i] * t[3] + b[i] * (1 - t[3])).concat(1);
    F.lum = (c) => { const v = c.slice(0, 3).map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    F.ratio = (a, b) => { const x = F.lum(a), y = F.lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    F.hue = (v) => { const c = F.c(v); return Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]); };   /* 0 is a gray */
    F.on = (e) => { const ls = []; for (let n = e; n; n = n.parentElement) { const b = F.c(getComputedStyle(n).backgroundColor); if (b[3] > 0) ls.push(b); if (b[3] >= 0.999) break; } return ls.reverse().reduce((base, l) => F.over(l, base), [255, 255, 255, 1]); };
    F.words = (e) => { const on = F.on(e); return F.ratio(F.over(F.c(getComputedStyle(e).color), on), on); };
  };

  /* 1. everything in a picked row can be read, in the palette and in every kind of row, on glass and off (GitHub #44) */
  for (const colorScheme of ['light', 'dark']) {
    const kids = '<kbd class="s4-kbd">Ctrl K</kbd><span class="s4-status">Draft</span>' + ['primary', 'success', 'error'].map((t) => `<span class="s4-status" data-tone="${t}" data-dot>Late</span>`).join('') + '<a href="#x">Link</a><button class="s4-button" data-variant="text" type="button">Text</button><button class="s4-button" data-variant="elevated" type="button">Raised</button><span class="s4-badge">3</span>';
    const rows = `<ul class="s4-list" role="listbox" aria-label="L"><li role="none"><div class="s4-list-item" role="option" aria-selected="true"><span class="s4-list-content"><span class="s4-list-headline">Row</span><span class="s4-list-supporting">Under</span></span><span class="s4-list-trailing">${kids}</span></div></li></ul><div class="s4-menu-item" role="menuitemradio" aria-checked="true">Item${kids}</div><ul class="s4-tree" role="tree" aria-label="T"><li class="s4-tree-item" role="treeitem" aria-selected="true"><div class="s4-tree-row"><span class="s4-tree-label">Leaf</span>${kids}</div></li></ul><table class="s4-table"><tbody><tr data-picked><td>Cell ${kids}</td></tr></tbody></table>`;
    const { page, close } = await make(`<main>${rows}</main><div class="s4-menu" data-open role="menu" aria-label="M" style="position:static;max-inline-size:none;max-block-size:none">${rows}</div><button data-command="Archive Message" data-shortcut="mod+e" type="button">Archive</button>`, { colorScheme, viewport: { width: 900, height: 900 } });
    await page.evaluate(IN);
    for (const seed of [null, '#e11d2e', '#ffd400']) {
      if (seed) await page.evaluate((s) => S4.theme({ seed: s }), seed);
      await page.waitForTimeout(400);
      const low = await page.evaluate(() => { const out = {}; for (const row of document.querySelectorAll('[aria-selected="true"], [aria-checked="true"], tr[data-picked]')) for (const e of row.querySelectorAll('*')) if ([...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())) { const r = __f.words(e); if (r < 4.5) out[`${e.closest('.s4-menu') ? 'glass' : 'page'} ${row.className || 'tr'} ${e.className || e.tagName}`] = +r.toFixed(2); } return out; });
      say(Object.keys(low).length === 0, `${colorScheme}, ${seed || 'Mono'}: every word in a picked row is 4.5:1 or more (${JSON.stringify(low).slice(0, 300)})`);
    }
    await page.evaluate(() => S4.palette.open()); await Q.quiet(page);
    const pal = await page.evaluate(() => { const k = [...document.querySelectorAll('.s4-palette [data-i]')].find((o) => o.querySelector('.s4-kbd')); k.dispatchEvent(new PointerEvent('pointermove', { bubbles: true })); return new Promise((r) => setTimeout(() => r({ picked: k.getAttribute('aria-selected'), key: __f.words(k.querySelector('.s4-kbd')), hint: document.querySelector('.s4-palette input').placeholder }), 400)); });
    say(pal.picked === 'true' && pal.key >= 4.5, `${colorScheme}: the palette's shortcut key on the picked row is ${pal.key.toFixed(2)}:1`);
    say(pal.hint === 'Search or Run a Command', `the palette's hint is Title Case ("${pal.hint}")`);
    await close();
  }

  /* 2. a clicked field's line is neutral, an invalid one's is not; a question's safe answer is neutral, its destructive one filled (GitHub #47) */
  for (const colorScheme of ['light', 'dark']) {
    const { page, close } = await make(`<main style="padding:16px"><div class="s4-text-field"><label for="a">Name</label><input id="a"></div><div class="s4-text-field" id="bad"><label for="b">Name</label><input id="b" aria-invalid="true"></div><div class="s4-search" role="search"><input class="s4-search-input" id="c" type="search" aria-label="Search"></div></main>
      <dialog class="s4-dialog" id="q" aria-labelledby="qh"><h2 class="s4-dialog-headline" id="qh">Delete all notes?</h2><div class="s4-dialog-actions"><button class="s4-button" data-variant="tonal" data-close="cancel" id="no" type="button">Cancel</button><button class="s4-button" data-variant="tonal" data-color="error" data-close="delete" id="yes" type="button">Delete</button></div></dialog>
      <dialog class="s4-dialog" id="q3" aria-labelledby="q3h"><h2 class="s4-dialog-headline" id="q3h">Save your changes?</h2><div class="s4-dialog-actions"><button class="s4-button" data-variant="text" data-close="cancel" id="keep" type="button">Keep Editing</button><button class="s4-button" data-variant="tonal" data-color="error" data-close="discard" id="drop" type="button">Discard</button><button class="s4-button" data-close="save" id="save" type="button">Save</button></div></dialog>`, { colorScheme });
    await page.evaluate(IN); await page.evaluate(() => S4.theme({ seed: '#e11d2e' }));
    const line = async (sel, box) => { await page.click(sel); await page.waitForTimeout(300); return page.evaluate((b) => { const e = document.querySelector(b); const s = [getComputedStyle(e).boxShadow, getComputedStyle(e, '::before').boxShadow, getComputedStyle(e).getPropertyValue('--_outline')].find((x) => x && x !== 'none'); return __f.hue((/(?:rgba?|color|oklab|lab|oklch)\([^()]*\)/.exec(s) || [s])[0]); }, box); };
    const a = await line('#a', '.s4-text-field'), b = await line('#b', '#bad'), c = await line('#c', '.s4-search');
    say(a < 14 && c < 14, `${colorScheme}, a red accent: the clicked field's line is a gray (spread ${a}; the search field's ${c})`);
    say(b > 40, `${colorScheme}: an invalid field's line is still the error color when clicked (spread ${b})`);
    const read = (ids) => page.evaluate((l) => l.map((i) => { const s = getComputedStyle(document.getElementById(i)); return { bg: __f.c(s.backgroundColor), hue: __f.c(s.backgroundColor)[3] < 0.02 ? 0 : __f.hue(s.backgroundColor), ink: __f.hue(s.color) }; }), ids);
    await page.evaluate(() => S4.dialog.open(document.getElementById('q'))); await Q.quiet(page);
    const [no, yes] = await read(['no', 'yes']);
    say(no.hue < 14 && no.ink < 14, `${colorScheme}, a red accent: Cancel is neutral (fill spread ${no.hue}, words ${no.ink})`);
    say(yes.hue > 100 && yes.bg[3] === 1, `${colorScheme}: Delete is the filled error color (spread ${yes.hue})`);
    await page.keyboard.press('Escape'); await Q.quiet(page);
    await page.evaluate(() => S4.dialog.open(document.getElementById('q3'))); await Q.quiet(page);
    const [keep, drop, save] = await read(['keep', 'drop', 'save']);
    say(keep.ink < 14 && save.bg.join() !== drop.bg.join() && drop.hue < save.hue, `${colorScheme}: beside a filled Save, Discard stays the quiet tonal and Keep Editing neutral (${keep.ink}, ${drop.hue}, ${save.hue})`);
    await close();
  }

  /* 3. window controls: wider than tall in both bars, the cell the bar's whole height, marks on whole pixels at 100% (GitHub #48) */
  {
    const ctl = ['minimize', 'maximize', 'close'].map((x) => `<button class="s4-window-control" type="button" data-window-action="${x}" aria-label="${x}"></button>`).join('');
    const { page, close } = await make(`<header class="s4-titlebar"><span class="s4-titlebar-title">A</span><div class="s4-window-controls">${ctl}</div></header><header class="s4-titlebar" data-variant="unified"><span class="s4-titlebar-title">A</span><div class="s4-window-controls">${ctl}</div></header>`, { viewport: { width: 800, height: 300 }, colorScheme: 'light' });
    const r = await page.evaluate(() => [...document.querySelectorAll('.s4-titlebar')].map((b) => { const c = b.querySelector('[data-window-action="maximize"]'), l = getComputedStyle(c, '::before'); return { bar: b.getBoundingClientRect().height, cell: c.getBoundingClientRect().height, w: parseFloat(l.width), h: parseFloat(l.height) }; }));
    say(r.every((x) => x.cell === x.bar && x.w > x.h), `the hover fill is wider than tall and the cell the bar's whole height, in the plain and the unified bar (${JSON.stringify(r)})`);
    if (browserName === 'chromium') for (const [state, inks] of [['', 36], ['maximized', 30]]) {
      await page.evaluate((s) => { document.documentElement.dataset.windowState = s; }, state); await page.waitForTimeout(300);
      const box = await page.evaluate(() => { const i = document.querySelector('[data-window-action="maximize"] > [data-window-icon]').getBoundingClientRect(); return { x: Math.round(i.x), y: Math.round(i.y), width: 10, height: 10 }; });
      const g = await px(page, box), lum = Array.from({ length: g.w * g.h }, (_, i) => g.d[i * 4]), bg = 240, dark = lum.filter((v) => v < 60).length, mid = lum.filter((v) => v >= 60 && v < bg - 12).length;
      say(dark >= inks - 12 && mid <= 14, `the ${state || 'maximize'} mark is drawn on whole pixels at 100% (${dark} dark, ${mid} blurred)`);
    }
    await close();
  }

  /* 4. a checkbox item tells the app and the menu stays open; a radio item chooses and closes (GitHub #49) */
  {
    const { page, close } = await make(`<main><button class="s4-button" type="button" data-menu="m" id="o">View</button><div class="s4-menu" id="m" aria-label="View"><button class="s4-menu-item" role="menuitemcheckbox" aria-checked="false" value="paid" type="button">Show Paid</button><button class="s4-menu-item" role="menuitemradio" aria-checked="false" data-value="due" type="button">By Date</button></div></main>`);
    await page.evaluate(() => { window.__ev = []; for (const n of ['s4-change', 's4-select']) document.getElementById('m').addEventListener(n, (e) => __ev.push([n, e.detail.value, e.detail.checked, !!e.detail.item, e.detail.item.getAttribute('aria-checked')])); });
    await page.click('#o'); await Q.quiet(page);
    await page.click('[value="paid"]'); await page.focus('[value="paid"]'); await page.keyboard.press('Enter'); await Q.quiet(page);
    const mid = await page.evaluate(() => ({ ev: JSON.stringify(__ev), open: document.getElementById('m').matches(':popover-open') }));
    say(mid.ev === '[["s4-change","paid",true,true,"true"],["s4-change","paid",false,true,"false"]]', `a checkbox item fires s4-change { value, checked, item }, by mouse and by keyboard (${mid.ev})`);
    say(mid.open, 'the menu stays open after a checkbox item');
    await page.click('[data-value="due"]'); await Q.quiet(page);
    const end = await page.evaluate(() => ({ ev: JSON.stringify(__ev.at(-1)), open: document.getElementById('m').matches(':popover-open') }));
    say(end.ev === '["s4-select","due",null,true,"true"]' && !end.open, `a radio item fires s4-select and closes the menu (${end.ev})`);
    await close();
  }
  /* 8. the FAB is one shape at every size */
  /* 9. a pressed toggle is a pick: in Mono the inverted neutral in every variant, with a seed the variant's own colors */
  /* 11, 12. a short wordmark is a whole target, a figure keeps its width, and Mono's three states are three colors */
  for (const mode of ['light', 'dark']) {
    const V = ['', 'filled', 'tonal', 'elevated', 'outlined', 'text'], I = ['', 'filled', 'tonal', 'outlined'], at = (v) => (v ? ` data-variant="${v}"` : '');
    const { page, close } = await make(`<main id="r" style="display:grid;gap:8px;justify-items:start">
      ${['', 'm', 'l'].map((s) => `<button class="s4-fab" type="button" aria-label="Add"${s ? ` data-size="${s}"` : ''}><span class="s4-icon" data-icon="add"></span></button>`).join('')}
      <div class="t">${V.map((v) => `<button class="s4-button" type="button" aria-pressed="true"${at(v)}>Follow</button>`).join('')}${I.map((v) => `<button class="s4-icon-button" type="button" aria-label="Save" aria-pressed="true"${at(v)}><span class="s4-icon" data-icon="tick"></span></button>`).join('')}</div>
      <button class="s4-button" type="button" aria-pressed="true" disabled id="off">Follow</button>
      <div id="g"><button class="s4-chip" data-type="filter" type="button" aria-pressed="true">Paid</button></div>
      <div id="st"><span class="s4-status" data-tone="primary">Active</span><span class="s4-status" data-tone="success">Paid</span><span class="s4-status" data-tone="tertiary">Draft</span></div>
      <figure id="fig"><img alt="" width="40" height="40"></figure><figure class="s4-chart" id="own" style="margin:3px"></figure>
      <span id="pick" style="background:var(--md-sys-color-inverse-surface);color:var(--md-sys-color-inverse-on-surface)"></span></main>`, { colorScheme: mode });
    const read = () => page.evaluate(() => {
      const rgb = (v) => { const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); x.fillStyle = v; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].join(','); };
      const c = (e) => { const s = getComputedStyle(e); return rgb(s.backgroundColor) + ' ' + rgb(s.color); }, q = (s) => [...document.querySelectorAll(s)];
      const hue = (e) => { const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); x.fillStyle = getComputedStyle(e).backgroundColor; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return Math.max(d[0], d[1], d[2]) - Math.min(d[0], d[1], d[2]); };
      return { fab: q('.s4-fab').map((e) => { const r = parseFloat(getComputedStyle(e).borderTopLeftRadius); return r >= e.offsetHeight / 2 - 0.5 ? 'round' : r + 'px'; }), tog: q('.t > *').map(c), off: c(document.getElementById('off')), g: c(document.querySelector('#g > [aria-pressed="true"]')), pick: c(document.getElementById('pick')), hue: q('#st > *').map(hue), fig: getComputedStyle(document.getElementById('fig')).margin, own: getComputedStyle(document.getElementById('own')).marginLeft };
    });
    await page.waitForTimeout(400);
    const m = await read();
    say(new Set(m.fab).size === 1, `${mode}: the FAB is the same shape at 56, 80 and 96 (${m.fab.join(', ')})`);
    const bad = [...V.map((v) => 'button ' + (v || 'default')), ...I.map((v) => 'icon button ' + (v || 'standard'))].filter((_, i) => m.tog[i] !== m.pick);
    say(!bad.length && m.g === m.pick, `${mode}: in Mono a pressed toggle is the inverted neutral in every variant, as a picked chip is (${bad.join(', ') || 'all ten'}; the chip ${m.g}, a pick ${m.pick})`);
    say(m.off !== m.pick, `${mode}: a disabled pressed toggle still reads disabled`);
    say(m.hue[0] >= 12 && m.hue[1] >= 12 && m.hue[2] < 6, `${mode}: in Mono, in progress and done wear the fixed tints and a draft is gray (chroma ${m.hue.join(', ')})`);
    say(m.fig === '0px' && m.own === '3px', `${mode}: a figure starts with no margin, and one an app sets stays (${m.fig}; ${m.own})`);
    await page.evaluate(() => S4.theme({ seed: '#3b5bdb' })); await page.waitForTimeout(500);
    const s = await read(), P = await page.evaluate(() => { const o = {}, d = document.createElement('i'); document.body.append(d); for (const k of ['primary', 'on-primary', 'secondary', 'on-secondary', 'inverse-surface', 'inverse-on-surface']) { d.style.color = `var(--md-sys-color-${k})`; const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); x.fillStyle = getComputedStyle(d).color; x.fillRect(0, 0, 1, 1); o[k] = [...x.getImageData(0, 0, 1, 1).data].join(','); } d.remove(); return o; });
    const want = [[0, 'primary'], [1, 'primary'], [2, 'secondary'], [4, 'inverse'], [7, 'primary'], [8, 'secondary'], [9, 'inverse']].filter(([i, k]) => s.tog[i] !== (k === 'inverse' ? P['inverse-surface'] + ' ' + P['inverse-on-surface'] : P[k] + ' ' + P['on-' + k]));
    say(!want.length && s.tog[6].startsWith('0,0,0,0 '), `${mode}: with a seed a pressed toggle keeps its variant's colors (${want.map((x) => x.join(' ')).join(', ') || 'all'})`);
    await close();
  }
  {
    const { page, close } = await make('<header class="s4-site-header"><div class="s4-site-bar"><a class="s4-site-logo" href="#x">Io</a></div></header><main></main>', {}, 'orion.site.min', 'class="s4-site"');
    const w = await page.evaluate(() => { const r = document.querySelector('.s4-site-logo').getBoundingClientRect(); return [r.width, r.height]; });
    say(w[0] >= 44 && w[1] >= 44, `a two-letter wordmark is a 44px target (${w.map(Math.round).join(' x ')})`);
    await close();
  }

  /* 10. one solid disc a month: today is quiet while another day is picked, and solid again when nothing or today is */
  for (const seed of [null, '#3b5bdb']) {
    const { page, close } = await make('<main style="inline-size:350px"><div class="s4-month" data-pick data-month="2026-11" data-today="2026-11-18" id="mo"></div></main>'); if (seed) { await page.evaluate((s) => S4.theme({ seed: s }), seed); await page.waitForTimeout(500); }
    const disc = () => page.evaluate(() => { const a = (e) => { if (!e) return null; const x = document.createElement('canvas').getContext('2d'); x.fillStyle = getComputedStyle(e, '::after').backgroundColor; x.fillRect(0, 0, 1, 1); return x.getImageData(0, 0, 1, 1).data[3] / 255; }; return { today: a(document.querySelector('.s4-month-day[data-today]')), pick: a(document.querySelector('.s4-month-day[aria-pressed="true"]')) }; });
    const rest = await disc();
    await page.click('[data-date="2026-11-12"]'); await page.mouse.move(0, 0); await page.waitForTimeout(500); const other = await disc();
    say(rest.today === 1 && other.pick === 1 && other.today > 0.05 && other.today < 0.3, `${seed ? 'with a seed' : 'in Mono'}: today is a pale disc while another day is picked (today ${rest.today}, then ${other.today?.toFixed(2)}, the pick ${other.pick})`);
    await close();
  }

  /* 10. a landing page's header repeats the hero's action: one of the two is filled at a time */
  for (const [t, sel] of [['landing', '#order'], ['site', '#contact']]) {
    const c = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await c.newPage();
    await page.goto(`${ORIGIN}/templates/${t}.html`, { waitUntil: 'load' }); await page.waitForTimeout(600);
    const looks = () => page.evaluate((s) => { const h = document.querySelector('.s4-site-header [data-keep]'), own = document.querySelector(`main a.s4-button[href="${s}"]`), b = own.getBoundingClientRect(); const rgb = (e) => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = getComputedStyle(e).backgroundColor; x.fillRect(0, 0, 1, 1); return x.getImageData(0, 0, 1, 1).data.join(); }; return { header: rgb(h), own: rgb(own), seen: b.bottom > h.closest('header').getBoundingClientRect().bottom && b.top < innerHeight }; }, sel);
    const top = await looks(); await page.mouse.wheel(0, 2200); await page.waitForTimeout(1200); const down = await looks(); await page.mouse.wheel(0, -4000); await page.waitForTimeout(1200); const back = await looks();
    say(top.seen && top.header !== top.own && !down.seen && down.header === down.own && back.header === top.header, `${t}: the header's button is tonal while the hero's own is on screen, filled once it is gone, and tonal again on the way back`);
    await c.close();
  }

  /* 13. a site panel opened by a button low on a phone's screen opens above it (WebKit's suite, 2026-12-25: it lay under the screen's edge) */
  {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 } }), page = await c.newPage();
    await page.goto(`${ORIGIN}/components/site/site.html`, { waitUntil: 'load' }); await page.waitForTimeout(500);
    const out = [];
    for (const at of [300, 780]) {
      await page.evaluate((at) => { const b = document.querySelector('.s4-site-menu-button'); scrollBy({ top: b.getBoundingClientRect().top - at, behavior: 'instant' }); }, at); await page.waitForTimeout(200);
      await page.click('.s4-site-menu-button'); await page.waitForTimeout(700);
      out.push(await page.evaluate(() => { const b = document.querySelector('.s4-site-menu-button'), r = document.getElementById(b.getAttribute('aria-controls')).getBoundingClientRect(), k = b.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), fits: r.top >= 0 && r.bottom <= innerHeight && r.height > 100, clear: r.bottom <= k.top || r.top >= k.bottom }; }));
      await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    }
    say(out.every((o) => o.fits && o.clear), `a site panel fits the screen and leaves its button free, opened high or low (${JSON.stringify(out)})`);
    await c.close();
  }

  /* round 148 (decision 0138): the mark for the ring's fade is written once, when a task that moves the focus is done, on the control
     and what it is in. Written at each move and read by a :has(), it restyled a whole app twice on every mouse press */
  for (const own of [false, true]) {
    const { page, close } = await make('<main id="m"><button class="s4-button" id="b">Go</button><label class="s4-checkbox"><input type="checkbox" id="c"><span class="s4-checkbox-box"></span>One</label></main>');
    if (own) await page.goto('about:blank').then(() => page.setContent(`<style>${readFileSync(join(root, 'components/orion.min.css'), 'utf8')}</style><script>${readFileSync(join(root, 'components/orion.input.min.js'), 'utf8')}<\/script><button id="b">Go</button><label class="s4-checkbox"><input type="checkbox" id="c"><span class="s4-checkbox-box"></span>One</label>`));
    const marks = () => page.evaluate(() => [...document.querySelectorAll('[data-s4-focused]')].map((e) => (e.id || e.className.split(' ')[0] || e.tagName) + '=' + e.dataset.s4Focused).join(' '));
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); if ((await page.evaluate(() => document.activeElement.id)) !== 'c') await page.keyboard.press('Tab');
    const key = await marks(), fade = await page.evaluate(() => getComputedStyle(document.querySelector('.s4-checkbox-box')).animationName);
    let writes = 0, end = '';
    if (!own) {
      await page.evaluate(() => { window.w = 0; new MutationObserver((l) => { w += l.length; }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-s4-focused'] }); });
      await page.keyboard.press('Control+k'); if (!await page.evaluate(() => document.querySelector('.s4-palette')?.open)) await page.evaluate(() => S4.palette.open({ keyboard: true }));
      await page.waitForTimeout(300); writes = await page.evaluate(() => w); end = await marks();
    }
    const read = await page.evaluate(() => [...document.styleSheets].some((x) => { const t = (r) => [...r].some((y) => y.cssRules && t(y.cssRules) || /:has\([^{]*data-s4-focused/.test(y.selectorText || '')); return t(x.cssRules); }));
    say(/(^| )c=key/.test(key) && /s4-checkbox=key/.test(key) && fade === 's4-focus-in' && !read && (own || (writes <= 9 && /s4-search-input=key/.test(end) && /s4-search=key/.test(end) && !/c=key/.test(end))), `${own ? 'orion.input.min.js alone' : 'orion.js'}: the focus is marked on the control and what it is in, once a task, and no :has() reads it (${key}; ${fade}; ${own ? '' : `the palette: ${writes} writes, ${end}`})`);
    await close();
  }
  /* round 148: only what scrolls fades the scrollbar's paint. Every element used to carry the transition, so a palette's opening (the
     pointer leaves every layer under it at once) faded a dozen paints nobody sees, each a restyle on every frame */
  {
    const { page, close } = await make(`<main id="main"><div id="a"><section id="b"><div id="box" class="s4-pane" style="block-size:160px;overflow:auto"><div id="in"><div style="block-size:900px">Words</div></div></div></section></div></main>`);
    await page.evaluate(() => { document.documentElement.setAttribute('data-motion', 'standard'); window.F = new Set(); document.addEventListener('transitionrun', (e) => { if (e.propertyName === '--_s4-bar') F.add(e.target.id || e.target.tagName); }, true); });
    const b = await page.locator('#box').boundingBox(), clear = () => page.evaluate(() => getComputedStyle(document.getElementById('box')).getPropertyValue('--_s4-bar'));
    const inside = async () => { await page.mouse.move(b.x + 40, b.y + 40); await page.waitForTimeout(500); }, out = async () => { await page.mouse.move(b.x + 40, b.y + b.height + 200); await page.waitForTimeout(500); };
    await out(); await inside(); const on = await clear(); await out(); const off = await clear(); await inside();
    const r = await page.evaluate(() => ({ fades: [...F].sort().join(' '), marked: [...document.querySelectorAll('[data-s4-scroller]')].map((e) => e.id || e.tagName).join(' ') }));
    say(r.fades === 'box' && r.marked === 'box' && on !== off, `the scrollbar's pill fades on what scrolls, and on nothing around it (fades: ${r.fades}; marked: ${r.marked}; ${on} / ${off})`);
    await close();
  }

  /* round 148: a click on a row's own checkbox in a static table is a selection like any other (it sent no event, left aria-selected
     behind and never showed the header as mixed: the model read a box the browser had already turned) */
  {
    const row = (n) => `<tr><td data-check><label class="s4-checkbox"><input type="checkbox" aria-label="Select ${n}"><span class="s4-checkbox-box"></span></label></td><td>${n}</td></tr>`;
    const { page, close } = await make(`<main><table class="s4-table" id="t"><thead><tr><th data-check><label class="s4-checkbox"><input type="checkbox" aria-label="Select All"><span class="s4-checkbox-box"></span></label></th><th>Name</th></tr></thead><tbody>${['One', 'Two', 'Three', 'Four'].map(row).join('')}</tbody></table></main>`);
    await page.evaluate(() => { window.L = []; document.getElementById('t').addEventListener('s4-change', (e) => { if (e.detail.type === 'select') L.push(e.detail.rows.length + ' ' + e.detail.why); }); });
    const now = () => page.evaluate(() => { const t = document.getElementById('t'), h = t.querySelector('thead input'); return [...t.tBodies[0].rows].map((r) => (r.getAttribute('aria-selected') === 'true' ? 1 : 0) + '' + (r.querySelector('input').checked ? 1 : 0)).join(' ') + (h.checked ? ' all' : h.indeterminate ? ' mixed' : ' none') + ' (' + L.splice(0).join(', ') + ')'; });
    const box = page.locator('#t tbody input'), out = [];
    /* a framework that watches el.checked (React) takes a write by a script for its own, and never tells the app of the click */
    await page.evaluate(() => { const x = document.querySelectorAll('#t tbody input')[1], d = Object.getOwnPropertyDescriptor(x, 'checked') || Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'checked'); window.W = 0; Object.defineProperty(x, 'checked', { configurable: true, get() { return d.get.call(x); }, set(v) { W++; d.set.call(x, v); } }); });
    await box.nth(1).click({ force: true }); await page.waitForTimeout(60); out.push(await now());
    say(await page.evaluate(() => W) === 0, 'and leaves the clicked box as the browser turned it, so a framework hears the click');
    await page.mouse.move(2, 700); await page.waitForTimeout(500);
    const big = await page.evaluate(() => [...document.querySelectorAll('#t .s4-checkbox-box')].map((b) => +new DOMMatrix(getComputedStyle(b).transform).a.toFixed(2)).join(' '));
    await box.nth(3).click({ force: true, modifiers: ['Shift'] }); await page.waitForTimeout(60); out.push(await now());
    await box.nth(2).click({ force: true }); await page.waitForTimeout(60); out.push(await now());
    await box.nth(1).click({ force: true }); await box.nth(3).click({ force: true }); await page.waitForTimeout(60); out.push(await now());
    await box.nth(0).click({ force: true }); await box.nth(2).click({ force: true, modifiers: ['Shift'] }); await now(); await box.nth(1).click({ force: true, modifiers: ['Shift'] }); await page.waitForTimeout(60); const again = await now();
    say(/^11 11 00 00 mixed /.test(again), `Shift on a box already in the range keeps it picked, box and row alike (${again})`);
    say(out.join(' | ') === '00 11 00 00 mixed (1 toggle) | 00 11 11 11 mixed (3 range) | 00 11 00 11 mixed (2 toggle) | 00 00 00 00 none (1 toggle, 0 toggle)', `a static table's row checkbox selects its row (${out.join(' | ')})`);
    say(big === '1 1 1 1 1', `while a row is picked every box shows in full, not as a dot (${big})`);
    await close();
  }
}

/* ---- round 150: the pinned FAB steps aside for a table's selection bar, with either pack that ships the bar ---- */
if (!SKILL) {
  console.log('round 150: the selection bar and the pinned FAB with the data pack alone, the direct pack alone and both');
  for (const packs of [['data'], ['direct'], ['data', 'direct']]) {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
    await page.goto(`${ORIGIN}/index.html`);
    const tag = (p) => `<link rel="stylesheet" href="${ORIGIN}/components/orion.${p}.min.css">`, src = (p) => `<script src="${ORIGIN}/components/orion.${p}.min.js"></script>`;
    await page.setContent(`<!doctype html><html lang="en"><head><title>Bar</title>${['core', ...packs].map(tag).join('')}</head><body><div class="s4-app"><div class="s4-app-body"><main class="s4-content"><p>Rows</p></main><button class="s4-fab" data-fixed type="button">New</button><div class="s4-selection-bar" id="bar" hidden><span class="s4-selection-count">1 Selected</span></div></div></div><script src="${ORIGIN}/components/assets/icons-app.js"></script>${['core', ...packs].map(src).join('')}</body></html>`, { waitUntil: 'load' });
    const r = await page.evaluate(async () => { await S4.ready; const b = document.getElementById('bar'), f = document.querySelector('.s4-fab'), out = [], see = async () => { await new Promise((k) => setTimeout(k, 50)); out.push(getComputedStyle(f).visibility); }; await see(); b.hidden = false; await see(); b.hidden = true; await see(); return out; });
    say(r.join() === 'visible,hidden,visible', `core and ${packs.join(' and ')}: the FAB is there, steps aside while the bar shows, and is back (${r.join(', ')})`);
    await page.context().close();
  }
}

/* ---- round 150: the suite's nested-corner audit sees what is drawn ---- */
if (!SKILL) {
  console.log('round 150: a cell with no color of its own has no corner to compare');
  const src = readFileSync(new URL('./suite.mjs', import.meta.url), 'utf8'), nestAudit = src.slice(src.indexOf('function nestAudit('), src.indexOf('\n}\n', src.indexOf('function nestAudit(')) + 2);
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  await page.goto(`${ORIGIN}/index.html`);
  const box = (bg) => `<div style="background:#eee;border-radius:16px;padding:11px;width:200px"><p style="margin:0;block-size:40px;background:${bg}"></p></div>`;
  const found = async (html) => { await page.setContent(`<!doctype html><html lang="en"><title>Corners</title><body>${html}</body></html>`); return (await page.evaluate(`(${nestAudit})()`)).length; };
  const solid = [await found(box('#ccc')), await found(box('color(srgb 0 0 0 / 0.5)')), await found(box('#000')), await found(box('rgb(200, 80, 0)'))], clear = [await found(box('transparent')), await found(box('color(srgb 0 0 0 / 0)')), await found(box('oklab(0 0 0 / 0)'))];
  say(solid.join() === '1,1,1,1', `known bad: a square cell drawn 11px inside a 16px corner is found, faint or not, opaque black or any color with no blue too (${solid}; those two read as transparent until round 152)`);
  say(clear.join() === '0,0,0', `one with no color is not, however the browser writes "transparent" (${clear}; color-mix gives "color(srgb 0 0 0 / 0)")`);
  await page.close();
}

/* ---- round 153 (3.0), decision 0143: the look ---- */
if (!STEADY) {
  console.log('round 153: the look');
  const MODES = [['light', null], ['dark', null], ['light', '#0b57d0'], ['dark', '#ffd400']];
  const open = async (path, [mode, seed], opts = {}) => {
    const c = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', ...opts }), page = await c.newPage();
    page.on('pageerror', (e) => fails.push('round 153: ' + e.message));
    await page.goto(`${ORIGIN}/${path}`, { waitUntil: 'load' }); await page.waitForTimeout(300);
    await page.evaluate(([mode, seed]) => {
      S4.theme({ mode, seed, save: false });
      /* the color really painted at an element: its own fill over everything behind it */
      window.__rgba = (v) => { const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); x.fillStyle = v; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
      window.__on = (e, pseudo) => { const stack = pseudo ? [getComputedStyle(e, pseudo).backgroundColor] : []; for (let n = e; n; n = n.parentElement) stack.push(getComputedStyle(n).backgroundColor); let o = [255, 255, 255]; stack.reverse().forEach((v) => { const c = __rgba(v); o = o.map((x, i) => c[i] * c[3] + x * (1 - c[3])); }); return o; };
      window.__lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      window.__cr = (a, b) => { const x = __lum(a), y = __lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(3); };
    }, [mode, seed]);
    await page.waitForTimeout(500);
    return { page, close: () => c.close() };
  };

  /* 1. an app's page is soft and its cards white (in the dark a step up); a website's page is white */
  for (const m of MODES) {
    const { page, close } = await open('demo/index.html', m);
    const r = await page.evaluate(() => { const card = document.querySelector('.s4-content .s4-card'), row = document.querySelector('.s4-content .s4-list-item'), find = document.querySelector('.s4-content .s4-search'); return { page: __on(document.body), card: __on(card), row: __on(row), search: __on(find), theme: __rgba(document.querySelector('meta[name=theme-color]').content).slice(0, 3), dial: S4.theme().page }; });
    const cr = (a, b) => page.evaluate(([a, b]) => __cr(a, b), [a, b]), name = `${m[0]}${m[1] ? ' ' + m[1] : ' Mono'}`;
    const got = [await cr(r.card, r.page), await cr(r.row, r.page), await cr(r.search, r.page)];
    say(got.every((v) => v >= 1.1) && (m[0] === 'light' || (got[0] >= 1.3 && got[1] >= 1.3)) && (m[0] === 'dark' || r.card.every((v) => v === 255)) && r.dial === 'soft', `${name}: an app's cards, rows and search stand off its page (${got.join(', ')})${m[0] === 'light' ? ', and are white' : ''}`);
    say(r.theme.every((v, i) => Math.abs(v - r.page[i]) < 1.5), `${name}: the status bar takes the page's color (${r.theme} on ${r.page})`);
    await close();
  }
  {
    const { page, close } = await open('templates/docs.html', ['light', null]);
    const r = await page.evaluate(() => { S4.theme({ surfaces: 'neutral', gray: 'pure', save: false }); return new Promise((ok) => setTimeout(() => ok({ page: __on(document.body), dial: S4.theme().page }), 400)); });
    say(r.page.every((v) => v === 255) && r.dial === 'plain', `a website's page stays white (${r.page}, ${r.dial})`);
    await close();
  }
  /* 2. the dial: plain on <html> is the page before 3.0; a plain region inside a soft page is white with gray cards again */
  {
    const { page, close } = await open('demo/index.html', ['light', null]);
    const r = await page.evaluate(async () => {
      const wait = () => new Promise((r) => setTimeout(r, 400)), look = (root) => ({ page: __on(root), pane: __on(root.querySelector('.s4-pane')) }), out = {};
      const box = document.createElement('div'); box.setAttribute('data-page', 'plain'); box.innerHTML = '<section class="s4-pane">A</section>'; document.querySelector('.s4-content').append(box); await wait(); out.region = look(box);
      box.remove(); S4.theme({ page: 'plain', save: false }); await wait(); out.plain = look(document.body); out.attr = document.documentElement.getAttribute('data-page');
      S4.theme({ page: null, save: false }); await wait(); out.back = look(document.body); return out;
    });
    const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 2);
    say(near(r.region.page, [255, 255, 255]) && near(r.region.pane, r.plain.pane) && r.attr === 'plain' && near(r.plain.page, [255, 255, 255]) && r.back.pane[0] === 255, `page: 'plain' is written and gives the white page back, whole or for one region (${JSON.stringify(r)})`);
    await close();
  }
  /* 3. everything that lies on the page or on a card is told apart from what is under it */
  for (const m of MODES) {
    const { page, close } = await open('demo/index.html', m);
    const low = await page.evaluate(async () => {
      const t = document.createElement('div'); t.className = 's4-stack';
      const bits = `<div class="s4-search"><input class="s4-search-input" aria-label="a"></div><div class="s4-text-field"><label for="z1">B</label><input id="z1"></div>
        <button class="s4-chip" type="button">C</button><button class="s4-button" data-variant="tonal" data-color="neutral" type="button">D</button><button class="s4-button" data-variant="elevated" type="button">E</button><button class="s4-button" data-variant="tonal" data-color="error" type="button">E</button>
        <div class="s4-skeleton" style="inline-size:9rem;block-size:2rem"></div><span class="s4-status">F</span>${['primary', 'error', 'success', 'warning', 'info'].map((c) => `<span class="s4-status" data-tone="${c}">F</span>`).join('')}${['success', 'warning', 'info', 'error'].map((c) => `<div class="s4-banner" data-tone="${c}"><span class="s4-banner-text">F</span></div>`).join('')}<p class="s4-callout">F</p><div class="s4-code"><pre><code>G</code></pre></div>
        <div class="s4-accordion"><details class="s4-accordion-item" open><summary>H</summary><div class="s4-accordion-body">I</div></details></div>
        <section class="s4-lane"><header class="s4-lane-head"><h3 class="s4-lane-title">J</h3><span class="s4-lane-count">2</span></header></section>`;
      const rows = `<ul class="s4-list" data-style="segmented"><li><div class="s4-list-item" data-at="row"><span class="s4-avatar">K</span><span class="s4-status">L</span><button class="s4-chip" type="button">M</button><button class="s4-button" data-variant="tonal" data-color="neutral" type="button">N</button></div></li></ul>`;
      t.innerHTML = `${rows}<section class="s4-pane">${rows}</section><div class="s4-card"><div class="s4-card-body">${rows}<section class="s4-pane" data-at="nested pane">${bits}</section></div></div><div data-at="page">${bits}<button class="s4-card" type="button" disabled><span class="s4-card-body">F</span></button></div><section class="s4-pane" data-at="pane">${bits}</section><div class="s4-card"><div class="s4-card-body" data-at="card">${bits}</div></div>`;
      document.querySelector('main, .s4-content').append(t); S4.init && S4.init(t); await new Promise((r) => setTimeout(r, 500));
      const out = [];
      t.querySelectorAll('[data-at] :is(.s4-avatar, .s4-search, .s4-text-field, .s4-chip, .s4-button, .s4-skeleton, .s4-status, .s4-banner, .s4-callout, .s4-card:disabled, .s4-code, .s4-accordion-item, .s4-lane, .s4-lane-count)').forEach((e) => {
        const own = __on(e, e.matches('.s4-text-field') ? '::before' : null), under = __on(e.parentElement), r = __cr(own, under), at = e.closest('[data-at]').dataset.at;
        if (r < (e.matches('.s4-accordion-item, .s4-lane') ? (at === 'page' ? 1.05 : 1.02) : e.matches('.s4-chip') ? 1.25 : at === 'row' && __lum(under) < 0.2 ? 1.15 : 1.09)) out.push(`${e.className.split(' ').pop()} on the ${at} ${r}`);   /* an open section and a lane are quiet on purpose: what is in them stands out */
      });
      return out;
    });
    say(!low.length, `${m[0]}${m[1] ? ' ' + m[1] : ' Mono'}: fields, chips, buttons, skeletons, statuses, code, sections and lanes stand off the page, a pane and a card${low.length ? ': ' + low.join('; ') : ''}`);
    await close();
  }
  /* 4. solid glass has no line, so its gray is a step from the page */
  for (const m of [['light', null], ['dark', null]]) {
    const { page, close } = await open('demo/index.html', m, { viewport: { width: 390, height: 844 } });
    await page.evaluate(() => S4.theme({ contrast: 1, save: false })); await page.waitForTimeout(500);
    const r = await page.evaluate(() => __cr(__on(document.querySelector('.s4-nav-bar')), __on(document.body)));
    say(r >= 1.1, `${m[0]}, high contrast: the solid navigation bar stands off the page (${r})`);
    await close();
  }
  /* 5. the row open beside its details is inverted, everything in it reads, and a row only picked stays quieter */
  for (const m of [...MODES, ['light', '#ffd400'], ['dark', '#0b57d0']]) {
    const { page, close } = await open('templates/list-detail.html', m, { viewport: { width: 1100, height: 800 } });
    const r = await page.evaluate(async () => {
      const row = document.querySelector('.s4-list-item[data-split-open][aria-selected="true"]'), other = document.querySelector('.s4-list-item[data-split-open][aria-selected="false"]'), out = {};
      const text = getComputedStyle(row);
      other.removeAttribute('data-split-open'); other.setAttribute('aria-selected', 'true'); await new Promise((r) => setTimeout(r, 400));
      const under = __on(row.parentElement); out.open = __cr(__on(row), under); out.picked = __cr(__on(other), under);
      const tag = document.createElement('span'); tag.className = 's4-status'; tag.dataset.tone = 'secondary'; tag.textContent = 'Draft'; row.querySelector('.s4-list-content').append(tag); out.tag = __cr(__on(tag), __on(row));
      const span = document.createElement('span'); span.textContent = 'Failed'; span.style.color = 'var(--md-sys-color-error)'; row.querySelector('.s4-list-content').append(span);
      out.low = [...row.querySelectorAll('.s4-avatar, .s4-status, .s4-list-headline, .s4-list-supporting, .s4-list-overline')].concat(span).map((e) => [e.className || 'error words', __cr(__rgba(getComputedStyle(e).color).slice(0, 3), __on(e))]).filter((x) => x[1] < 4.5);
      out.words = __cr(__rgba(text.color).slice(0, 3), __on(row)); out.high = __cr(__on(row.querySelector('.s4-avatar')), __on(row)); return out;
    });
    say(r.open >= 10 && r.words >= 10 && !r.low.length && r.high >= 1.2 && r.tag >= 1.2 && r.picked < 4 && r.picked >= 1.8, `${m[0]}${m[1] ? ' ' + m[1] : ' Mono'}: the open row is inverted (${r.open}:1 from the page, its words ${r.words}:1), its parts read${r.low.length ? ' not: ' + JSON.stringify(r.low) : ''}, its tag shows (${r.tag}:1), a picked row is quieter (${r.picked}:1)`);
    await close();
  }
  {
    const { page, close } = await open('templates/list-detail.html', ['light', null], { viewport: { width: 390, height: 800 } });
    const r = await page.evaluate(() => { const row = document.querySelector('.s4-list-item[data-split-open][aria-selected="true"]'); return [__on(row), __on(row.parentElement)]; });
    say(String(r[0]) === String(r[1]), `on a phone, where the details are not beside it, no row is marked (${r[0]})`);
    await close();
  }
  /* 6. an empty checkbox and radio are pale patches you can still see, firm for whoever asks for more contrast; a chosen radio has a dot */
  for (const [m, how] of [...MODES.map((m) => [m, '']), [['light', null], 'high'], [['dark', null], 'high'], [['light', null], 'more'], [['dark', null], 'more']]) {
    const { page, close } = await open('demo/index.html', m, how === 'more' ? { contrast: 'more' } : {});
    const r = await page.evaluate(async (how) => {
      if (how === 'high') S4.theme({ contrast: 1, save: false });
      const both = (n) => `<label class="s4-checkbox"><input type="checkbox"><span class="s4-checkbox-box"></span>A</label><label class="s4-radio"><input type="radio" name="${n}"><span class="s4-radio-ring"></span>B</label>`, t = document.createElement('div');
      t.innerHTML = `<div data-at="page">${both(1)}</div><section class="s4-pane" data-at="pane">${both(2)}</section><div class="s4-card"><div class="s4-card-body" data-at="card">${both(3)}</div></div><fieldset data-at="group"><legend>C</legend>${both(4)}</fieldset><div class="s4-table-wrap"><table class="s4-table" data-at="table"><tbody><tr><td data-check>${both(5)}</td></tr></tbody></table></div><label class="s4-radio" id="on"><input type="radio" checked><span class="s4-radio-ring"></span>D</label>`;
      document.querySelector('.s4-content').append(t); await new Promise((r) => setTimeout(r, 700));
      const empty = [...t.querySelectorAll('[data-at] :is(.s4-checkbox-box, .s4-radio-ring)')].map((e) => [e.closest('[data-at]').dataset.at, __cr(__on(e), __on(e.parentElement)), Math.round(e.getBoundingClientRect().width)]);
      const ink = getComputedStyle(t.querySelector('#on .s4-radio-ring'), '::after'), dot = (ink.backgroundImage.match(/^radial-gradient\((.*?\)) [\d.]+px/) || [])[1];
      return { empty, dot: dot ? __cr(__rgba(dot).slice(0, 3), __rgba(ink.backgroundColor).slice(0, 3)) : 0 };
    }, how);
    const v = r.empty.map((x) => x[1]), lo = Math.min(...v), hi = Math.max(...v), name = `${m[0]}${m[1] ? ' ' + m[1] : ' Mono'}${how ? ', high contrast (' + how + ')' : ''}`;
    say((how ? lo >= 3 : lo >= 1.2 && hi <= 1.8) && r.empty.every((x) => x[2] === 20) && r.dot >= 3, `${name}: an empty checkbox and radio are ${lo} to ${hi}:1 from the page, a pane, a card, a group and a table, one size; a chosen radio's dot is ${r.dot}:1 on it${how ? '' : ' '}`.trim());
    await close();
  }
  /* 7. in the dark a picked row on a card has white words, 7:1, and stands 2:1 from the card; with high contrast too */
  for (const [m, hc] of [[['dark', null], 0], [['dark', '#ffd400'], 0], [['dark', null], 1]]) {
    const { page, close } = await open('demo/index.html', m);
    const r = await page.evaluate(async (hc) => {
      if (hc) S4.theme({ contrast: 1, save: false });
      const t = document.createElement('div'); t.innerHTML = '<section class="s4-pane"><ul class="s4-list" role="listbox" aria-label="a"><li class="s4-list-item" role="option" aria-selected="true"><span class="s4-list-content"><span class="s4-list-headline">A</span><span class="s4-list-supporting">B</span></span></li></ul></section>';
      document.querySelector('.s4-content').append(t); await new Promise((r) => setTimeout(r, 600)); const row = t.querySelector('.s4-list-item'), fill = __on(row);
      return [__cr(fill, __on(row.parentElement)), ...[...row.querySelectorAll('.s4-list-headline, .s4-list-supporting')].map((e) => __cr(__rgba(getComputedStyle(e).color).slice(0, 3), fill))];
    }, hc);
    say(r[0] >= 2 && r[1] >= 7 && r[2] >= 7, `dark${m[1] ? ' ' + m[1] : ' Mono'}${hc ? ', high contrast' : ''}: a picked row in a pane is ${r[0]}:1 from it and its words ${r.slice(1).join(' and ')}:1`);
    await close();
  }
  /* 8. a desktop window: one frame around a rounded sheet; the document tabs lie on the frame and nothing overlaps */
  for (const [m, old] of [...MODES.map((m) => [m, false]), [['light', null], true], [['dark', null], true]]) {
    const { page, close } = await open('templates/desktop-app.html', m, { viewport: { width: 1440, height: 900 } });
    const r = await page.evaluate((old) => {
      const q = (s) => document.querySelector('.s4-app[data-window] > ' + s), body = q('.s4-app-body'), b = body.getBoundingClientRect(), frame = __on(q('.s4-nav-rail'));
      /* markup from before 3.0: the document tabs inside the body, its first child */
      if (old) { body.prepend(q('.s4-doc-tabs')); const row = body.querySelector('.s4-doc-tabs'), bar = body.querySelector('.s4-top-app-bar'), a = row.getBoundingClientRect(), c = getComputedStyle(bar); return { old: true, on: String(__on(row)) === String(frame), round: parseFloat(c.borderStartStartRadius), corner: c.boxShadow.includes(getComputedStyle(row).backgroundColor), gap: Math.round(bar.getBoundingClientRect().top - a.bottom), step: __cr(__on(bar), frame) }; }
      const parts = ['.s4-titlebar', '.s4-nav-rail', '.s4-doc-tabs', '.s4-inspector', '.s4-statusbar'].map((s) => [s, q(s)]);
      return {
        off: parts.filter(([, e]) => !e || !e.getClientRects().length || String(__on(e)) !== String(frame)).map(([s]) => s),
        over: parts.filter(([, e]) => { if (!e) return false; const a = e.getBoundingClientRect(); return a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1; }).map(([s]) => s),
        step: __cr(__on(body), frame), round: parseFloat(getComputedStyle(body).borderStartStartRadius), end: Math.round(q('.s4-inspector').getBoundingClientRect().left - b.right), white: __on(body), tab: __on(document.querySelector('.s4-doc-tab:has([aria-selected="true"])')),
      };
    }, old);
    if (old) { say(r.on && r.round >= 12 && r.corner && r.gap === 0 && r.step >= 1.1, `${m[0]}: tabs still inside the body (markup from before 3.0) lie on the frame, and the bar under them rounds the sheet's top corners (${JSON.stringify(r)})`); await close(); continue; }
    say(!r.off.length && !r.over.length && r.step >= 1.1 && r.round >= 12 && r.end >= 8 && String(r.tab) === String(r.white) && (m[0] === 'dark' || r.white.every((v) => v === 255)), `${m[0]}${m[1] ? ' ' + m[1] : ' Mono'}: a window's bars are one frame${r.off.length ? ' (not ' + r.off + ')' : ''} and its content a rounded sheet in it (${r.step}:1, corners ${r.round}, ${r.end} of frame)${r.over.length ? ', under ' + r.over : ''}, the current tab the sheet's color`);
    await close();
  }
  /* the inspector opened by hand takes its room from the sidebar, never from the line being worked on (round 149: 104px were left at 1024; and for a while it
     never showed under 1440, its marker gone from the component) */
  for (const w of [960, 1024, 1180, 1280]) {
    const { page, close } = await open('templates/desktop-app.html', MODES[0], { viewport: { width: w, height: 800 } });
    const at = () => page.evaluate(() => ({ detail: Math.round(document.querySelector('.s4-split > .s4-split-pane:last-child').getBoundingClientRect().width), list: Math.round(document.querySelector('.s4-split > .s4-split-pane').getBoundingClientRect().width), rail: document.getElementById('rail').hasAttribute('data-expanded'), shown: document.getElementById('inspector').getBoundingClientRect().width > 0 }));
    const flip = async () => { await page.evaluate(() => S4.commands.run('view.inspector')); await page.waitForTimeout(700); };
    const a = await at(); await flip(); const b = await at(); await flip(); const c = await at();
    say(!a.shown && b.shown && b.detail >= 220 && b.list >= 220 && !c.shown && c.rail === a.rail, `${w} wide: with the inspector open the detail keeps ${b.detail}px and the list ${b.list}px, and closing it gives the sidebar back`);
    await close();
  }
  /* 9. a section's heading outranks the rows under it: larger and heavier than their names, no quieter, and still under the page's title */
  for (const m of MODES.slice(0, 2)) {
    const { page, close } = await open('demo/index.html', m, { viewport: { width: 390, height: 844 } });
    const r = await page.evaluate(() => { const at = (e) => { const c = getComputedStyle(e); return { size: parseFloat(c.fontSize), weight: +c.fontWeight, color: c.color }; }, old = document.createElement('div'); old.className = 's4-section-head'; old.innerHTML = '<h2>Old</h2><button class="s4-button" type="button">A</button>'; document.querySelector('.s4-content').append(old); return { head: at(document.getElementById('week-h')), old: at(old.firstChild), row: at(document.querySelector('#note-list .s4-list-headline')), title: at(document.querySelector('.s4-app-bar-title')) }; });
    say([r.head, r.old].every((h) => h.size > r.row.size && h.size < r.title.size && h.weight >= 600 && h.weight > r.row.weight && h.color === r.row.color), `${m[0]}: a section's heading is ${r.head.size} at ${r.head.weight} over rows ${r.row.size} at ${r.row.weight}, in the same color, a plain h2 in a section head too (${r.old.size} at ${r.old.weight})`);
    await close();
  }
  /* 10. the .min.css files shorten private names; one a script or a template uses, whole or put together ('--_w' + n), must stay */
  { const read = (p) => readFileSync(join(root, p), 'utf8'), names = (s) => new Set(s.match(/--_[a-zA-Z][\w-]*/g) || []), src = names(read('components/orion.css')), min = names(read('components/orion.min.css'));
    const js = read('components/orion.js'), used = names(js + readdirSync(join(root, 'templates')).filter((f) => /\.html$/.test(f)).map((f) => read(join('templates', f))).join('\n'));
    const starts = [...js.matchAll(/(--_[\w-]*)['"`]\s*\+/g)].map((m) => m[1]), lost = [...src].filter((n) => !min.has(n) && (used.has(n) || starts.some((s) => n.startsWith(s))));
    say(!lost.length && min.size < src.size && starts.length > 0, `private names are short in orion.min.css (${src.size} to ${min.size} written out), and none a script or a template uses is lost${lost.length ? ': ' + lost.join(', ') : ''}`); }
}

/* ---- round 152 (3.0), decision 0144: failures that came and went, explained and held ---- */
if (!SKILL) {
  console.log('round 152: a menu closed with Escape shows no tooltip; copies follow a face that arrives late');
  /* the menu's way out is held to its frames in the suite; on a slow runner the tip's words were in one of them (CI, 2026-12-24 and 25:
     "something changes at once" at 273,383 and 273,517 on the desktop page). Here every showing of the tip is counted, so no runner is too fast to see it */
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' })).newPage();
  await Q.arm(page); await page.goto(`${ORIGIN}/components/desktop/desktop.html`, { waitUntil: 'load' }); await Q.ready(page);
  const button = page.locator('.s4-doc-tabs-all:visible').first();
  await page.evaluate(() => { window.__tips = []; new MutationObserver((list) => { for (const m of list) if (m.target.matches('.s4-tooltip') && !m.target.hidden) window.__tips.push(m.target.textContent); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] }); });
  await button.click(); await Q.quiet(page);
  const open = await button.getAttribute('aria-expanded');
  await page.keyboard.press('Escape'); await Q.quiet(page);
  const shut = await page.evaluate(() => ({ expanded: document.activeElement.getAttribute('aria-expanded'), back: document.activeElement.matches('.s4-doc-tabs-all'), tips: window.__tips.slice() }));
  say(open === 'true' && shut.back && shut.expanded === 'false' && !shut.tips.length, `Escape closes All Tabs, the focus is on its button again and its tooltip never shows (shown ${shut.tips.length} times${shut.tips.length ? ': ' + shut.tips.join(', ') : ''})`);
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await Q.quiet(page);
  const again = await page.evaluate(() => ({ back: document.activeElement.matches('.s4-doc-tabs-all'), tips: window.__tips.length }));
  say(again.back && again.tips > 0, `the next key that lands on the button shows its tooltip as before (${again.tips})`);
  await page.context().close();

  /* the face held back until the page has drawn itself in another one, much wider: a copy placed then must move when it comes */
  for (const [name, url] of [['the selection lab\'s tabs', '/explore/selection-frame.html?s=pick&theme=dark&fam=B&lab=1'], ['button groups', '/components/button-group/button-group.html'], ['the navigation bar', '/components/nav-bar/nav-bar.html']]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), page = await ctx.newPage();
    let let_go; const held = new Promise((r) => { let_go = r; });
    await page.route(/\.woff2/, async (r) => { await held; await r.continue().catch(() => {}); });
    await page.route(/\.css/, async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace(/--md-ref-typeface-(plain|brand):\s*"Inter"[^;}]*/g, '--md-ref-typeface-$1: "Inter", monospace') }); });
    await Q.arm(page); await page.goto(ORIGIN + url, { waitUntil: 'domcontentloaded' });
    const copies = () => page.evaluate(() => {
      const off = (a, b) => { const x = a.getBoundingClientRect(), y = b.getBoundingClientRect(); return Math.max(Math.abs(x.left - y.left), Math.abs(x.top - y.top), Math.abs(x.width - y.width)); };
      const sets = [...document.querySelectorAll('.sl-copies')].map((l) => [l, [...l.closest('.s4-tabs').querySelectorAll('.s4-tab')]])
        .concat([...document.querySelectorAll('.s4-button-group-ink:not([hidden]) > * s4-w4')].map((l) => [l, [...l.closest('.s4-button-group').querySelectorAll(':scope > .s4-button, :scope > .s4-icon-button')]]))
        .concat([...document.querySelectorAll('.s4-nav-bar .s4-nav-pill s4-w4')].map((l) => [l, [...l.closest('.s4-nav-bar').querySelectorAll('.s4-nav-item')]])).filter(([, items]) => items.length && items[0].getClientRects().length);
      return { n: sets.length, off: +Math.max(0, ...sets.map(([l, items]) => Math.max(...items.map((t, i) => (l.children[i] ? off(l.children[i], t) : 999))))).toFixed(1), wide: sets.reduce((a, [, items]) => a + items.reduce((b, t) => b + t.getBoundingClientRect().width, 0), 0) };
    });
    await Q.until(page, () => document.querySelector('.sl-copies > *, .s4-button-group-ink s4-w4 > *, .s4-nav-pill s4-w4 > *'));
    const before = await copies(); let_go(); await page.waitForLoadState('load'); await Q.ready(page); const after = await copies();
    say(before.n > 0 && Math.abs(before.wide - after.wide) > 1 && after.off <= 1, `${name}: ${after.n} sets of copies, the labels ${Math.round(before.wide)}px wide in the first face and ${Math.round(after.wide)}px in Inter, the furthest copy ${after.off}px off its label`);
    await ctx.close();
  }
}

/* ---- round 152 (3.0), decision 0144: the rail stands where it will stay from the first paint ---- */
if (!SKILL) {
  console.log('round 152: a wide app\'s content does not slide sideways as the page loads');
  /* seen in CI (2026-12-25, templates/gallery.html, main's left edge 234 then 240): the rail opened from 72 to 240 after the first
     paint. The scripts are held back until the page has drawn itself without them, as on a first visit: no runner is too fast to see it */
  for (const [file, want] of [['gallery', 240], ['dashboard', 240], ['data-table', 240], ['kanban', 72]]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), page = await ctx.newPage();
    let let_go; const held = new Promise((r) => { let_go = r; });
    await page.route(/\.js(\?|$)/, async (r) => { await held; await r.continue().catch(() => {}); });
    await page.addInitScript(() => { const seen = window.__edges = []; const look = () => { const m = document.querySelector('.s4-app-body'); if (m) { const x = m.getBoundingClientRect().left; if (seen[seen.length - 1] !== x) seen.push(x); } requestAnimationFrame(look); }; look(); });
    page.goto(`${ORIGIN}/templates/${file}.html`).catch(() => {});
    await Q.until(page, () => window.__edges && window.__edges.length && performance.getEntriesByName('first-contentful-paint').length > 0, null, 20000);
    let_go(); await page.waitForLoadState('load'); await Q.ready(page);
    const edges = await page.evaluate(() => window.__edges);
    say(edges.join() === String(want), `${file}: beside the rail the content stands at ${want} from the first paint on (${edges.map((x) => Math.round(x)).join(' > ')})`);
    if (file === 'gallery') {
      /* an app that is not shown (a closed tab, a hidden frame; Playwright's full-page picture makes the window 1px wide for a moment)
         has no width, which says nothing about room: the rail stays as it was, with nothing to spring back from */
      await page.evaluate(() => { window.__edges.length = 0; window.__flips = 0; const rail = document.querySelector('.s4-nav-rail'); new MutationObserver((l) => { window.__flips += l.length; }).observe(rail, { attributes: true, attributeFilter: ['data-expanded'] }); document.body.style.display = 'none'; });
      await Q.frame(page, 3); await page.evaluate(() => { document.body.style.display = ''; }); await Q.quiet(page);
      const flips = await page.evaluate(() => window.__flips);
      say(flips === 0, `hidden and shown again, the rail never folds (${flips} changes)`);
      /* and its Morph is not gone with the rest: a person's click still moves the edge through the widths between */
      await page.evaluate(() => { window.__edges.length = 0; }); await page.click('[data-rail-toggle]'); await Q.quiet(page);
      const moved = await page.evaluate(() => window.__edges.length);
      say(moved > 3, `the toggle still moves the edge with Morph (${moved} widths on the way)`);
    }
    await ctx.close();
  }
}

/* ---- round 152 (3.0), decision 0144: a split and a chart hold their place before their scripts have run ---- */
if (!SKILL) {
  console.log('round 152: a resizable split and a chart stand where they will stay before any script');
  for (const file of ['calendar', 'list-detail', 'dashboard']) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), page = await ctx.newPage();
    let let_go; const held = new Promise((r) => { let_go = r; });
    await page.route(/\.js(\?|$)/, async (r) => { await held; await r.continue().catch(() => {}); });
    page.goto(`${ORIGIN}/templates/${file}.html`).catch(() => {});
    await Q.until(page, () => performance.getEntriesByName('first-contentful-paint').length > 0, null, 20000);
    const look = () => page.evaluate(() => { const box = (s) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect() : { left: 0, width: 0, height: 0 }; }, p = box('.s4-split > .s4-split-pane ~ .s4-split-pane'), c = box('.s4-chart'); return { left: Math.round(p.left), width: Math.round(p.width), chart: Math.round(c.height) }; });
    const before = await look(); let_go(); await page.waitForLoadState('load'); await Q.ready(page); const after = await look();
    if (file === 'dashboard') say(after.chart - before.chart < 60 && before.chart > 280, `${file}: the chart keeps its room until it is drawn (${before.chart}, then ${after.chart} tall)`);
    else say(before.width > 200 && before.width === after.width && before.left === after.left, `${file}: the second pane stands in its own column from the first paint (${before.width} wide at ${before.left}, then ${after.width} at ${after.left})`);
    await ctx.close();
  }
}

if (!SKILL) {
  console.log('round 152: a month and a week strip keep their room before their script has drawn them');
  for (const width of [390, 1280]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } }), page = await ctx.newPage();
    let let_go; const held = new Promise((r) => { let_go = r; });
    await page.route(/\.js(\?|$)/, async (r) => { await held; await r.continue().catch(() => {}); });
    page.goto(`${ORIGIN}/components/month/month.html`).catch(() => {});
    await Q.until(page, () => performance.getEntriesByName('first-contentful-paint').length > 0, null, 20000);
    const look = () => page.evaluate(() => ['w1', 'p1'].map((id) => Math.round(document.getElementById(id).getBoundingClientRect().height)));
    const before = await look(); let_go(); await page.waitForLoadState('load'); await Q.ready(page); const after = await look();
    say(before.every((h, i) => h > 100 && Math.abs(h - after[i]) <= 24), `month at ${width}: the week strip ${before[0]}, then ${after[0]} tall; the month ${before[1]}, then ${after[1]}`);
    await ctx.close();
  }
}

{
  console.log('round 159: a panel with a form stays open until the form is right');
  for (const [file, panel, fields] of [['dashboard', 'tl-new', { 'tl-client': 'Contoso', 'tl-amount': '1200' }], ['list-detail', 'rl-new', { 'nt-email': 'ada@example.com', 'nt-subject': 'Late order' }], ['data-table', 'ln-new', { 'nw-taxon': 'Bellis perennis' }]]) for (const width of [390, 1280]) {
    const ctx = await browser.newContext({ viewport: { width, height: 844 } }), page = await ctx.newPage();
    await page.goto(`${ORIGIN}/templates/${file}.html`, { waitUntil: 'load' }); await Q.ready(page);
    await page.evaluate((id) => { window.__said = []; document.getElementById(id).addEventListener('s4-close', (e) => __said.push(e.detail.value)); S4.sheet.open(id); }, panel); await Q.quiet(page);
    const look = () => page.evaluate((id) => { const d = document.getElementById(id), f = d.querySelector('form'), b = d.querySelector('.s4-sheet-actions').getBoundingClientRect(), r = d.getBoundingClientRect(); return { open: d.open, wrong: d.querySelectorAll('.s4-text-field[data-error]').length, said: __said.join(), foot: Math.round(r.bottom - b.bottom), left: [...f.querySelectorAll('[required]')].map((x) => x.value).join('') }; }, panel);
    await page.click(`#${panel} [type="submit"]`); await Q.quiet(page); const first = await look();
    for (const [id, v] of Object.entries(fields)) await page.fill('#' + id, v);
    await page.press('#' + Object.keys(fields)[0], 'Enter'); await Q.until(page, (id) => !document.getElementById(id).open, panel, 5000).catch(() => {}); await Q.quiet(page); const then = await look();
    say(first.open && first.wrong === Object.keys(fields).length && !first.said && first.foot <= 40, `${file} at ${width}: an empty form shows its ${first.wrong} messages and the panel stays, its actions at its foot (${JSON.stringify(first)})`);
    say(!then.open && then.said === (file === 'list-detail' ? 'send' : 'save') && !then.left, `${file} at ${width}: a right one closes it from the keyboard, and the fields are empty for the next (${JSON.stringify(then)})`);
    await ctx.close();
  }
}

{
  console.log('round 159: every entry of the markup sheet works as it is written there');
  const sheet = readFileSync(join(root, 'skill/orion/references/markup.md'), 'utf8'), ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), bad = []; let n = 0;
  for (const [, name, code] of sheet.matchAll(/^### ([\w-]+)\n\n```html\n([\s\S]*?)```/gm)) {
    if (/^<(html|body)/.test(code)) continue;   /* a whole page: the site templates */
    const page = await ctx.newPage(), said = []; n++;
    page.on('pageerror', (e) => said.push(e.message)); page.on('console', (m) => { if (/^(error|warning)$/.test(m.type()) && !/Failed to load resource/.test(m.text())) said.push(m.text()); });
    await page.route('**/sheet-entry.html', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${name}</title><link rel="stylesheet" href="${ORIGIN}/components/orion.css"><link rel="stylesheet" href="${ORIGIN}/components/orion.scene.min.css"></head><body><main>${code}</main>
      <script src="${ORIGIN}/components/assets/icons.js"></script><script src="${ORIGIN}/components/orion.js"></script><script>var rows = [{ id: 1, vendor: 'Iron Mountain', due: '2026-11-02', amount: 1240 }], save = function () {};</script></body></html>` }));   /* its own address, so no script of another page is there first; the entry's own script stands before orion.js, as in a page that links it at the end of the body */
    await page.goto(`${ORIGIN}/sheet-entry.html`, { waitUntil: 'load' });
    await Q.ready(page);
    for (const width of [390, 1280]) { await page.setViewportSize({ width, height: 800 }); await Q.quiet(page); said.push(...await page.evaluate(() => [...document.querySelectorAll('.s4-cover-title')].filter((e) => e.getClientRects().length && (() => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1; })()).map((e) => `the title's word "${e.textContent}" is split`))); }
    const nameless = await page.evaluate(() => [...document.querySelectorAll('button, a[href], select, textarea, input:not([type="hidden"])')].filter((e) => e.getClientRects().length && !e.closest('[aria-hidden="true"]') && !(e.textContent.trim() || e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || (e.labels && e.labels.length))).map((e) => 'no name: ' + e.outerHTML.slice(0, 80)));
    if (said.length || nameless.length) bad.push(`${name}: ${[...said, ...nameless][0].slice(0, 160)}`);
    await page.close();
  }
  say(n > 80 && !bad.length, `${n} entries: no error, no warning, every control named${bad.length ? ' (' + bad.join(' | ') + ')' : ''}`);
  await ctx.close();
}

{
  console.log('round 159: the markup sheet\'s shell with a page or a split\'s detail open: nothing in the bar lies on anything else');
  const sheet = readFileSync(join(root, 'skill/orion/references/markup.md'), 'utf8'), entry = (n) => sheet.match(new RegExp(`^### ${n}\\n\\n\`\`\`html\\n([\\s\\S]*?)\`\`\``, 'm'))[1];
  const app = entry('app'), [opener, subpage] = entry('page').trim().split('\n'), bar = app.match(/<header class="s4-top-app-bar">.*<\/header>/)[0], own = entry('top-app-bar').trim();
  const bare = '<header class="s4-top-app-bar"><h1 class="s4-app-bar-title">Bills</h1></header>', sized = (size) => own.replace('s4-top-app-bar"', `s4-top-app-bar" data-size="${size}"`);
  const wrong = [];
  for (const width of [390, 700]) for (const [name, header] of [['as the app entry has it', bar], ['as its own entry has it', own], ['medium', sized('medium')], ['large', sized('large')], ['a title with no group', bare], ['a title with no group, large', bare.replace('s4-top-app-bar"', 's4-top-app-bar" data-size="large"')]]) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 } }), page = await ctx.newPage(), body = app.replace(bar, header).replace(/(<section class="s4-view"[^>]*>)…<\/section>/, `$1${opener}${entry('layout').replace('data-split-open>…', 'data-split-open>Order 1042').replace('id="inbox"', 'id="inbox" data-detail-title="Order 1042"')}</section>${subpage}`);
    await page.route('**/sheet-shell.html', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Shell</title><link rel="stylesheet" href="${ORIGIN}/components/orion.css"></head><body>${body}<script src="${ORIGIN}/components/assets/icons.js"></script><script src="${ORIGIN}/components/orion.js"></script></body></html>` }));
    await page.goto(`${ORIGIN}/sheet-shell.html`, { waitUntil: 'load' }); await Q.ready(page);
    for (const [what, open, title] of [['a page', () => page.click('[data-page-open]'), 'Iron Mountain'], ['a split\'s detail', () => page.click('[data-split-open]'), 'Order 1042']]) {
      await open(); await Q.until(page, (t) => { const k = document.querySelector('.s4-app-bar-back'), h = document.querySelector('.s4-app-bar-title'); return k && !k.hidden && h.textContent.trim() === t; }, title, 5000).catch(() => {}); await Q.quiet(page);
      const got = await page.evaluate(() => { const bar = document.querySelector('.s4-top-app-bar'), h = bar.querySelector('.s4-app-bar-title'), g = document.createRange(); g.selectNodeContents(h); const box = (r) => [r.left, r.right, r.top, r.bottom].map(Math.round), t = box(g.getBoundingClientRect());
        return { title: h.textContent.trim(), t, over: [...bar.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => [b.getAttribute('aria-label'), box(b.getBoundingClientRect())]), back: !!bar.querySelector('.s4-app-bar-back:not([hidden])') }; });
      const on = got.over.filter(([, b]) => b[0] < got.t[1] && got.t[0] < b[1] && b[2] < got.t[3] && got.t[2] < b[3]).map(([n, b]) => `${n} ${b.slice(0, 2)}`);
      if (!got.back || got.title !== title || on.length) wrong.push(`${name}, ${what} at ${width}: ${on.length ? `${on} on the title ${got.t.slice(0, 2)}` : JSON.stringify(got)}`);
      await page.evaluate(() => S4.pages.back(document.querySelector('.s4-app'))); await Q.until(page, () => !document.querySelector('.s4-app[data-sub]'), null, 5000).catch(() => {}); await Q.quiet(page);
    }
    await ctx.close();
  }
  say(!wrong.length, `Back and the title stand beside each other, small, medium, large and with no group around the title${wrong.length ? ' (' + wrong.join(' | ') + ')' : ''}`);
}

{
  console.log('round 159: on a phone the focus goes with a split\'s panes, never to <body>');
  const wrong = [];
  for (const [shell, list] of [[true, true], [false, true], [true, false], [false, false]]) {   /* in an app, and a split on a page of its own; opened by its attribute, and by a script's click on a table's row */
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } }), page = await ctx.newPage(), at = () => page.evaluate(() => { const a = document.activeElement; return a.id || a.tagName; });
    const split = `<div class="s4-split" id="sp" data-detail-title="Order 1"><section class="s4-split-pane" id="list" aria-label="Orders">${list ? '<ul class="s4-list"><li><button class="s4-list-item" type="button" id="row" data-split-open>Order 1</button></li></ul>' : '<div class="s4-table-wrap"><table class="s4-table" aria-label="Orders"><tbody><tr id="row" tabindex="0"><td>Order 1</td></tr></tbody></table></div>'}</section><section class="s4-split-pane" id="detail" aria-label="Order"><button class="s4-button" type="button" id="back" data-split-back>Orders</button><p>Lines</p></section></div>`;
    await page.route('**/split.html', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Split</title><link rel="stylesheet" href="${ORIGIN}/components/orion.css"></head><body>${shell ? `<div class="s4-app"><div class="s4-app-body"><header class="s4-top-app-bar"><div class="s4-app-bar-title-group"><h1 class="s4-app-bar-title">Orders</h1></div></header><main class="s4-content"><section class="s4-view" data-view="orders" data-title="Orders">${split}</section></main></div></div>` : `<main>${split}</main>`}<script src="${ORIGIN}/components/assets/icons.js"></script><script src="${ORIGIN}/components/orion.js"></script>${list ? '' : '<script>row.onclick = function () { S4.split.open(sp); }; row.onkeydown = function (e) { if (e.key === "Enter") row.click(); };</script>'}</body></html>` }));
    await page.goto(`${ORIGIN}/split.html`, { waitUntil: 'load' }); await Q.ready(page);
    for (const by of ['a key', 'a tap']) {
      if (by === 'a key') { await page.focus('#row'); await page.keyboard.press('Enter'); } else { await page.evaluate(() => document.activeElement.blur()); await page.click('#row'); }
      await Q.quiet(page); const open = await at();
      if (shell) await page.evaluate(() => S4.pages.back(document.querySelector('.s4-app'))); else if (by === 'a key') await page.goBack(); else await page.evaluate(() => S4.split.open(document.getElementById('sp'), false));
      await Q.until(page, () => !document.querySelector('#sp[data-open]'), null, 5000).catch(() => {}); await Q.quiet(page); const back = await at();
      if (open !== 'detail' || !/^(row|list)$/.test(back) || (by === 'a key' && back !== 'row')) wrong.push(`${list ? 'a list' : 'a table'}${shell ? ' in an app' : ''}, ${by}: ${open}, then ${back}`);
    }
    await page.setViewportSize({ width: 1280, height: 800 }); await page.focus('#row'); await page.keyboard.press('Enter'); await Q.quiet(page);
    if (await at() !== 'row') wrong.push(`from 840 the focus left the row for ${await at()}`);
    await ctx.close();
  }
  say(!wrong.length, `it goes to the detail and back to the row; from 840 it stays on the row${wrong.length ? ' (' + wrong.join(' | ') + ')' : ''}`);
}

{
  console.log('round 159: the table beside its detail, as patterns.md writes it');
  const text = readFileSync(join(root, 'skill/orion/references/patterns.md'), 'utf8'), code = text.match(/## A table beside its detail[\s\S]*?```html\n([\s\S]*?)```/)[1];
  const rows = Array.from({ length: 400 }, (_, i) => ({ id: i + 1, vendor: ['Iron Mountain', 'Con Edison', 'Staples', 'Verizon', 'Cintas'][i % 5] + ' ' + (i + 1), due: `2026-11-${String(i % 28 + 1).padStart(2, '0')}`, amount: 100 + i }));
  const filter = '<div class="s4-filter" data-for="#bills" data-key="bills" aria-label="Filter bills"><div class="s4-filter-bar"><div class="s4-search" role="search"><span class="s4-icon" data-icon="search"></span><input class="s4-search-input" type="search" aria-label="Search bills"></div></div></div>';
  const pick = '<th scope="col" data-check><label class="s4-checkbox"><input type="checkbox" aria-label="Select All Bills"><span class="s4-checkbox-box"></span></label></th>', wrong = [];
  for (const picks of [false, true]) for (const [width, scheme] of [[1440, 'light'], [1440, 'dark'], [390, 'light']]) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, colorScheme: scheme }), page = await ctx.newPage(), said = [], at = `${picks ? 'with a select column' : 'plain'} at ${width}, ${scheme}`; page.on('pageerror', (e) => said.push(e.message));
    const body = picks ? code.replace(/(<thead><tr>\s*)/, `$1${pick}`) .replace('t.plain(row).forEach', 't.plain(row).filter((x) => x !== null).forEach') : code.replace('<!-- a filter bar goes here -->', filter);
    await page.route('**/work.html', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Bills</title><link rel="stylesheet" href="${ORIGIN}/components/orion.css"></head><body><script>var rows = ${JSON.stringify(rows)};</script><div class="s4-app"><div class="s4-app-body"><header class="s4-top-app-bar"><div class="s4-app-bar-title-group"><h1 class="s4-app-bar-title">Bills</h1></div></header><main class="s4-content"><section class="s4-view" data-view="bills" data-title="Bills">${body}</section></main></div></div><script src="${ORIGIN}/components/assets/icons.js"></script><script src="${ORIGIN}/components/orion.js"></script></body></html>` }));
    await page.goto(`${ORIGIN}/work.html`, { waitUntil: 'load' }); await Q.ready(page); await Q.quiet(page);
    const look = () => page.evaluate(() => { const paint = (c) => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data]; }, l = (c) => { const v = paint(c).slice(0, 3).map((n) => { n /= 255; return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
      const on = [...document.querySelectorAll('tr[aria-current="true"]')], tr = on[0], c = tr && getComputedStyle(tr), cell = tr && getComputedStyle(tr.querySelector('[data-label="Due"]') || tr.cells[1]), a = document.activeElement, box = tr && tr.querySelector('[data-check]');
      const ratio = tr ? (() => { const x = l(cell.color), y = paint(c.backgroundColor)[3] ? l(c.backgroundColor) : l(getComputedStyle(tr.closest('.s4-table-wrap')).backgroundColor); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); })() : 0;
      return { marks: on.length, row: tr && tr.dataset.id, plain: tr && paint(c.backgroundColor)[3] === 0, ratio: Math.round(ratio * 10) / 10, detail: document.getElementById('bill-vendor').textContent, due: document.getElementById('bill-due').textContent, bar: document.querySelector('.s4-app-bar-title').textContent, filter: !!document.querySelector('.s4-filter') && document.querySelector('.s4-filter').getClientRects().length > 0, shown: document.getElementById('work').hasAttribute('data-open'), focus: a.dataset.id || a.getAttribute('aria-label') || a.tagName, list: Math.round(document.querySelector('.s4-table-wrap').getBoundingClientRect().width), box: box && Math.round(box.getBoundingClientRect().top - tr.getBoundingClientRect().top), picked: document.querySelectorAll('td [type="checkbox"]:checked').length,
        line: [...document.querySelectorAll('.s4-dl > div')].every((d) => { const [a, b] = [...d.children].map((e) => e.getBoundingClientRect()); return a.top < b.bottom && b.top < a.bottom; }), backs: [...document.querySelectorAll('.s4-app-bar-back, [data-split-back]')].filter((e) => e.getClientRects().length).length }; });
    const first = await look(), row = page.locator('#bills tbody tr[data-id="3"]'), miss = (what, got) => wrong.push(`${at}: ${what} (${JSON.stringify(got)})`);
    if (first.marks !== 1 || first.row !== '1' || first.detail !== 'Iron Mountain 1' || first.shown || (width > 1000 ? first.list < 600 || first.plain : first.focus !== 'BODY')) miss('opened', first);
    if (picks) { await row.locator('[type="checkbox"]').click(); await Q.quiet(page); const b = await look(); if (b.detail !== first.detail || b.shown || b.picked !== 1) miss('its checkbox opened the row', b); await row.locator('[type="checkbox"]').click(); }
    if (picks && width > 1000) { await row.click(); await Q.quiet(page); const c = await look(); if (c.detail !== first.detail) miss('a click that picks opened the row', c); await row.dblclick(); } else if (width > 1000) await row.click(); else { await row.focus(); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowUp'); await Q.quiet(page); const k = await page.evaluate(() => { const r = document.activeElement, b = r.querySelector('[data-check]'); return { row: r.dataset.id, box: b && Math.round(b.getBoundingClientRect().top - r.getBoundingClientRect().top) }; }); if (k.row !== '3' || k.box > 16) miss('a focused row moved its checkbox', k); await page.keyboard.press('Enter'); }
    await Q.quiet(page); await page.mouse.move(0, 0); await Q.quiet(page); const then = await look();
    if (then.marks !== 1 || then.row !== '3' || then.detail !== 'Staples 3' || !/Nov/.test(then.due) || !then.shown || then.ratio < 4.5 && width > 1000 || then.focus !== (width > 1000 ? '3' : 'Bill') || (width < 1000 && then.bar !== 'Staples 3')) miss('a row opened', then);
    if (!picks && (!first.filter || then.filter !== width > 1000)) miss('a filter bar where the recipe puts it: with the rows, and gone with them on a phone', [first.filter, then.filter]);
    if (!then.line) miss('a label and its value stand on two lines', then); if (then.backs !== (width > 1000 ? 0 : 1)) miss('not one way back', then);
    if (width < 1000) { await page.evaluate(() => S4.pages.back(document.querySelector('.s4-app'))); await Q.until(page, () => !document.querySelector('#work[data-open]'), null, 5000).catch(() => {}); await Q.quiet(page); const back = await look(); if (back.focus !== '3' || back.bar !== 'Bills') miss('back in the table', back); await page.evaluate(() => document.activeElement.blur()); await Q.quiet(page); const rest = await look(); if (!rest.plain) miss('the row is marked with nothing open beside it', rest); }
    else { await page.evaluate(() => { const w = document.querySelector('.s4-table-wrap'); w.scrollTop = 9000; }); await Q.quiet(page); await page.evaluate(() => { document.querySelector('.s4-table-wrap').scrollTop = 0; }); await Q.quiet(page); const s = await look(); if (s.marks !== 1 || s.row !== '3') miss('scrolled away and back, the mark is lost', s); }
    if (said.length) miss('threw', said);
    await ctx.close();
  }
  say(!wrong.length, `one row is marked and it is the one shown, its checkbox does not open it, the table keeps its columns, and a phone goes there and back${wrong.length ? ' (' + wrong.join(' | ') + ')' : ''}`);
}

{
  console.log('round 162: a number in a stat is not cut in two while its row has room (0141)');
  const wrong = [], money = (lang, n, currency) => new Intl.NumberFormat(lang, { style: 'currency', currency, maximumFractionDigits: 0 }).format(n);
  const sets = [['en', ['£616,734', '12', '£48.2K', money('en-IN', 1234567, 'INR')]], ['de', [money('de', 616734, 'EUR'), '12', money('de', 1234567, 'EUR')]], ['fr', [money('fr', 1234567, 'EUR'), '48 %', '7']], ['ar', [money('ar-EG', 616734, 'EGP'), '١٢']], ['bn', [money('bn', 1234567, 'BDT'), '১২']], ['ja', [money('ja', 12345678, 'JPY'), '12件']]];
  const row = (lang, l, size) => `<section class="s4-pane" lang="${lang}"${lang === 'ar' ? ' dir="rtl"' : ''}><div class="s4-stat-row">${l.map((v) => `<div class="s4-stat"${size ? ` data-size="${size}"` : ''}><span class="s4-stat-label">${lang === 'de' ? 'Instandhaltungskostenübersicht' : 'Cost'}</span><span class="s4-stat-value">${v}</span><span class="s4-stat-meta"><span class="s4-status" data-tone="error">+12%</span>vs. September</span></div>`).join('')}</div></section>`;
  for (const width of [320, 375, 390, 600, 1280]) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 } }), page = await ctx.newPage();
    await page.route('**/stats.html', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Stats</title><link rel="stylesheet" href="${ORIGIN}/components/orion.css"></head><body><main style="padding:16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,288px),1fr));gap:16px">${['', 'small', 'hero'].map((s) => sets.map(([lang, l]) => row(lang, l, s)).join('')).join('')}</main></body></html>` }));
    await page.goto(`${ORIGIN}/stats.html`, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready);
    wrong.push(...(await page.evaluate(() => { const out = [], r = document.createRange(); if (document.documentElement.scrollWidth > innerWidth) out.push('the page scrolls sideways');
      document.querySelectorAll('.s4-stat-row').forEach((row) => { const R = row.getBoundingClientRect(), W = R.width; [...row.children].forEach((s) => { const v = s.querySelector('.s4-stat-value'), t = v.firstChild, b = s.getBoundingClientRect(), size = s.dataset.size || 'plain'; if (b.right > R.right + 1 || b.left < R.left - 1) out.push(`${size} ${t.data} runs out of its row`);
        for (const m of t.data.matchAll(/[^ ]+/g)) { r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length); const q = [...r.getClientRects()], tops = new Set(q.map((x) => Math.round(x.top / 8))); if (r.getBoundingClientRect().height > parseFloat(getComputedStyle(v).lineHeight) * 1.5) { v.style.whiteSpace = 'nowrap'; v.style.inlineSize = 'max-content'; const w = v.getBoundingClientRect().width; v.style.whiteSpace = v.style.inlineSize = ''; if (w <= W) out.push(`${size} "${m[0]}" is cut (${Math.round(w)} wide, its row ${Math.round(W)})`); } } });
      }); return out; })).map((x) => `${width}: ${x}`));
    if (SHOTS && (width === 390 || width === 1280)) await page.screenshot({ path: `${SHOTS}/stats-${width}.png`, fullPage: true });
    await ctx.close();
  }
  say(!wrong.length, `at five widths, three sizes, six languages${wrong.length ? ' (' + wrong.join(' | ') + ')' : ''}`);
}

{
  console.log('round 159: a description list\'s rows are rows, with .s4-dl-row and as bare <div>s');
  const wrong = [], list = (row, more = '') => `<dl class="s4-dl" ${more}>${[['Due', 'Nov 3, 2026'], ['Amount', '$114.00'], ['Vendor', 'Iron Mountain']].map(([a, b], i) => `<div${row}${i === 2 && /adapt/.test(more) ? ' data-wide-only' : ''}><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
  for (const width of [390, 1280]) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 } }), page = await ctx.newPage();
    await page.route('**/dl.html', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Lists</title><link rel="stylesheet" href="${ORIGIN}/components/orion.css"></head><body><main>${['', 'data-layout="stacked"', 'data-adapt'].map((more) => `<section class="s4-pane">${list(' class="s4-dl-row"', more)}</section><section class="s4-pane">${list('', more)}</section>`).join('')}</main></body></html>` }));
    await page.goto(`${ORIGIN}/dl.html`, { waitUntil: 'load' });
    const got = await page.evaluate(() => [...document.querySelectorAll('.s4-dl')].map((d) => { const o = d.getBoundingClientRect(); return [...d.children].map((r) => { if (r.matches('[data-wide-only]')) return { extra: r.getClientRects().length > 0 }; const [a, b] = [...r.children].map((e) => e.getBoundingClientRect()), q = r.getBoundingClientRect(); return { line: a.top < b.bottom && b.top < a.bottom, box: [q.left - o.left, q.top - o.top, q.width, q.height, a.left - o.left, a.top - o.top, b.right - o.left, b.top - o.top].map(Math.round).join(), rule: getComputedStyle(r).borderTopWidth }; }); }));
    got.forEach((rows, i) => { if (rows.some((r) => 'extra' in r && r.extra !== (width > 1000))) wrong.push(`${width}: list ${i + 1}, data-wide-only is ${width > 1000 ? 'gone in a wide box' : 'there in a narrow one'}`); if (rows.some((r) => r.line === (i === 2 || i === 3))) wrong.push(`${width}: list ${i + 1}, ${i === 2 || i === 3 ? 'stacked but on one line' : 'a label and its value stand on two lines'}`); if (i % 2 && JSON.stringify(rows) !== JSON.stringify(got[i - 1])) wrong.push(`${width}: list ${i + 1} as bare divs is not the one with .s4-dl-row (${JSON.stringify(rows[1])}, ${JSON.stringify(got[i - 1][1])})`); });
    await ctx.close();
  }
  say(!wrong.length, `a label and its value share a line at 390 and 1280, and both spellings look the same${wrong.length ? ' (' + wrong.join(' | ') + ')' : ''}`);
}

{
  console.log('round 159: an open detail has one Back');
  const wrong = [], button = '<button class="s4-button" type="button" id="back" data-split-back>Orders</button>', shown = () => { const see = (e) => !!e && e.getClientRects().length > 0, d = document.getElementById('detail').getBoundingClientRect(), h = document.getElementById('hold'); return { bar: see(document.querySelector('.s4-app-bar-back')), pane: see(document.getElementById('back')), row: see(h), extra: see(document.getElementById('extra')), gap: Math.round(document.getElementById('words').getBoundingClientRect().top - d.top) }; };
  for (const bar of [true, false]) for (const [hold, first] of [['bare', button], ['a row', `<div class="s4-row" id="hold">${button}</div>`], ['a row with more in it', `<div class="s4-row" id="hold">${button}<button class="s4-button" type="button" id="extra">Print</button></div>`]]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } }), page = await ctx.newPage(), more = /more/.test(hold), miss = (what, got) => wrong.push(`${bar ? 'a top bar' : 'no top bar'}, ${hold}: ${what} (${JSON.stringify(got)})`);
    await page.route('**/one.html', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>One</title><link rel="stylesheet" href="${ORIGIN}/components/orion.css"></head><body><div class="s4-app"><div class="s4-app-body">${bar ? '<header class="s4-top-app-bar"><div class="s4-app-bar-title-group"><h1 class="s4-app-bar-title">Orders</h1></div></header>' : ''}<main class="s4-content"><section class="s4-view" data-view="orders" data-title="Orders"><div class="s4-split" id="sp" data-detail-title="Order 1"><section class="s4-split-pane" id="list" aria-label="Orders"><ul class="s4-list"><li><button class="s4-list-item" type="button" id="row" data-split-open>Order 1</button></li></ul></section><section class="s4-split-pane s4-stack" id="detail" aria-label="Order">${first}<div class="s4-pane" id="words"><button class="s4-button" type="button" id="pay">Pay</button></div></section></div></section></main></div></div><script src="${ORIGIN}/components/assets/icons.js"></script><script src="${ORIGIN}/components/orion.js"></script></body></html>` }));
    await page.goto(`${ORIGIN}/one.html`, { waitUntil: 'load' }); await Q.ready(page);
    const shut = async (how) => { await how(); await Q.until(page, () => !document.querySelector('#sp[data-open]'), null, 5000).catch(() => {}); await Q.quiet(page); if (await page.evaluate(() => document.getElementById('sp').hasAttribute('data-open') || !document.getElementById('row').getClientRects().length)) miss('it does not go back to the list'); };
    for (const time of [1, 2]) {   /* opened again it is the same */
      await page.click('#row'); await Q.quiet(page);
      const a = await page.evaluate(shown); if (a.bar !== bar || a.pane === bar || (a.row !== (hold !== 'bare' && (!bar || more))) || a.extra !== more || (bar && !more && a.gap)) miss('on a phone', a);
      await page.keyboard.press('Tab'); const next = await page.evaluate(() => document.activeElement.id); if (next !== (bar ? more ? 'extra' : 'pay' : 'back')) miss('Tab goes to', next);
      await shut(() => bar ? page.click('.s4-app-bar-back') : page.click('#back'));
    }
    await page.click('#row'); await Q.quiet(page); await page.setViewportSize({ width: 1280, height: 800 }); await Q.quiet(page);
    const w = await page.evaluate(shown); if (w.pane || w.row !== more || (!more && w.gap)) miss('from 840', w);
    await ctx.close();
  }
  say(!wrong.length, `the top bar's, or the pane's own where no bar shows one; none from 840; a button that steps aside leaves no row and takes no focus${wrong.length ? ' (' + wrong.join(' | ') + ')' : ''}`);
}

{
  console.log('round 162: a surface that comes in keeps how it comes to itself');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
  await page.goto(`${ORIGIN}/templates/desktop-app.html`, { waitUntil: 'load' }); await Q.ready(page);
  /* what its glass layer reads is not handed down: 300 parts inside were styled again for it at every opening */
  const s = await page.evaluate(() => { S4.palette.open(); const d = document.querySelector('.s4-palette'), names = [...d.style].filter((n) => n.startsWith('--_')), part = getComputedStyle(d.querySelector('.s4-list-item')), glass = getComputedStyle(d, '::after'); return { names: names.length, down: names.filter((n) => part.getPropertyValue(n).trim()), glass: glass.backgroundColor, line: glass.boxShadow }; });
  say(s.names >= 3 && !s.down.length && !/^rgba\(0, 0, 0, 0\)$|^transparent$/.test(s.glass) && s.line !== 'none', `the palette's glass layer has its color and line, and its rows are given none of it (${JSON.stringify(s)})`);
  await ctx.close();
}

await browser.close(); server.close();
if (fails.length) { console.error(`\n${fails.length} failed:\n- ${fails.join('\n- ')}`); process.exit(1); }
console.log('\nregress: ok');
