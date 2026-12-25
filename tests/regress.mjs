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
   Usage: node tests/regress.mjs [--browser=chromium|webkit] */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import * as Q from '../skill/orion/scripts/quiet.mjs';   /* waits on the page's own state, not fixed sleeps (issue #30) */

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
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
{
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
    t.setRows(Array.from({ length: 60 }, (_, i) => ({ id: i, name: 'Vendor ' + i, state: i % 2 ? 'a' : 'b' })));
    const left = document.querySelectorAll('body table[data-s4-skip]').length; view.hidden = false; await new Promise((r) => setTimeout(r, 200));
    const w = S4.tableColumns(el).col('state').width; S4.tableColumns(el).fit('state');
    return { w, fitted: S4.tableColumns(el).col('state').width, left };
  });
  say(Math.abs(h.w - h.fitted) <= 8 && h.left === 0, `a table filled in a hidden view gets the same first width as one on screen (${h.w} against ${h.fitted} fitted)`);
  say(r.rows === 0 && !errs.length, 'the measuring row is gone and nothing threw' + (errs[0] ? ': ' + errs[0] : ''));
  await page.context().close();
}

/* ---- table: setRows with a shorter list ---- */
{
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

/* ---- views: popstate after S4.app.go ---- */
{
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
{
  console.log('from-app: checkbox and radio inputs, the top app bar, neutral toggles, fields without orion.js, a card holding a row');
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  const doc = (body, js) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>From App</title><link rel="stylesheet" href="${ORIGIN}/components/orion.css"></head><body><main style="padding: 24px; display: grid; gap: 16px; justify-items: start">${body}</main>${js ? `<script src="${ORIGIN}/components/assets/icons.js"></script><script src="${ORIGIN}/components/orion.js"></script>` : ''}</body></html>`;
  /* in the page: a color the browser computes for a CSS color (a token), to compare with what an element paints */
  /* the page draws once before its stylesheet arrives, so every transition starts from the browser's own look: end them */
  const load = async (html) => { await Q.arm(page); await page.setContent(html, { waitUntil: 'load' }); await Q.quiet(page); await page.evaluate(() => document.getAnimations().forEach((a) => a.finish())); };
  const color = (v) => page.evaluate((v) => { const t = document.createElement('i'); t.style.color = v; document.body.appendChild(t); const c = getComputedStyle(t).color; t.remove(); return c; }, v);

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

  /* #21: a neutral tonal toggle stays neutral; the neutral filled one is the inverted pill (0105, 0111); an accent toggle is unchanged */
  await load(doc(`<button class="s4-button" data-variant="tonal" data-color="neutral" aria-pressed="true" type="button" id="np">JE</button>
    <button class="s4-button" data-variant="tonal" data-color="neutral" aria-pressed="false" type="button" id="nu">Pay</button>
    <button class="s4-button" data-color="neutral" aria-pressed="true" type="button" id="fp">JE</button>
    <button class="s4-button" data-variant="tonal" aria-pressed="true" type="button" id="ap">JE</button>`));
  const bg = await page.evaluate(() => Object.fromEntries(['np', 'nu', 'fp', 'ap'].map((id) => [id, getComputedStyle(document.getElementById(id)).backgroundColor])));
  const inv = await color('var(--md-sys-color-inverse-surface)'), hi = await color('var(--md-sys-color-surface-container-highest)'), sec = await color('var(--md-sys-color-secondary)');
  say(bg.np === inv && bg.nu === hi, `a neutral tonal toggle: pressed the inverted neutral pill, unpressed the neutral fill (${bg.np}, ${bg.nu})`);
  say(bg.fp === inv && bg.ap === sec, `the neutral filled toggle (inverted pill) and the accent tonal toggle (secondary) are as before (${bg.fp}, ${bg.ap})`);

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

{
  console.log('round 127: site theme buttons, button corners, rows');
  const lum = (c) => { const m = String(c).match(/[\d.]+/g).slice(0, 3).map(Number).map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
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
{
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
{
  /* round 132 (GitHub #38): the review's visual fixes, measured in the Showcase (demo) and the templates */
  console.log('round 132: stepper dot, presence dot, small icons, badge room, nav highlight room');
  const ratioOf = (a, b) => { const L = (c) => { const m = String(c).match(/[\d.]+/g).slice(0, 3).map(Number).map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; }; const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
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

{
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

{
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
{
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
  const rgb = (s) => s.match(/[\d.]+/g).slice(0, 3).map(Number), lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ratio = (a, b) => { const x = lum(rgb(a)), y = lum(rgb(b)); return ((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme });
    await Q.arm(page); await page.setContent(html, { waitUntil: 'load' }); await Q.quiet(page);
    const m = await read();
    say(m.set && m.pill === m.cur && m.step === m.cur && m.page === m.cur, `${scheme}, Mono: the nav highlight, the current step and the current page are the mid gray ${m.cur} (highlight ${m.pill}, step ${m.step}, page ${m.page})`);
    say(m.group === m.inv && +ratio(m.cur, m.inv) >= 1.5 && +ratio(m.cur, m.primary) >= 1.5, `${scheme}, Mono: a button group's pick stays the inverted pill ${m.group}; where you are stands ${ratio(m.cur, m.inv)}:1 from a pick and ${ratio(m.cur, m.primary)}:1 from the filled button (1.5 needed)`);
    await page.evaluate(() => S4.theme({ seed: 'blue' }));
    await page.waitForFunction(() => !!document.getElementById('s4-dynamic-color')); await Q.quiet(page);
    const s = await read();
    say(!s.set && s.pill === s.nav && s.step === s.primary && s.page === s.inv && s.group === s.inv, `${scheme}, blue: --s4-color-current is unset; the highlight is the accent's (${s.pill}), the step primary (${s.step}), the page and the pick inverse-surface (${s.page}, ${s.group}), as before`);
    await page.evaluate(() => S4.theme({ seed: 'mono' })); await page.waitForFunction(() => !document.getElementById('s4-dynamic-color')); await Q.quiet(page);
    const b = await read();
    say(b.set && b.pill === b.cur && b.step === b.cur && b.page === b.cur, `${scheme}, back to Mono: the mid gray again (${b.pill}, ${b.step}, ${b.page})`);
  }
  say(errs.length === 0, `no page errors ${errs.join('; ')}`);
  await ctx.close();
}

/* ---- round 140 (decision 0133, GitHub #40 item 4): gaps five app builds hit in the runtime ---- */
{
  console.log('round 140: S4.ready, the split\'s title and fill, states.load, one choice across chip sets, picking a day, the site pane');
  const head = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Gaps</title><link rel="stylesheet" href="${ORIGIN}/components/orion.css"></head><body>`;
  const tail = `<script src="${ORIGIN}/components/assets/icons.js"></script><script src="${ORIGIN}/components/orion.js"></script>`;
  const role = (page, v) => page.evaluate((v) => { const t = document.createElement('i'); t.style.color = v; document.body.appendChild(t); const c = getComputedStyle(t).color; t.remove(); return c; }, v);

  /* 1. S4.ready: an end-of-body script runs before Orion sets components up; inside S4.ready.then it reads their values */
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.setContent(head + `<main style="padding:24px">
      <div class="s4-text-field s4-tag-input" id="tags" data-name="labels" data-values="Taxes, Urgent"><label for="labels">Labels</label><input id="labels"></div>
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
    const events = await page.evaluate(() => { window.__sel = []; document.getElementById('pick').addEventListener('s4-select', (e) => window.__sel.push(e.detail.date)); return true; });
    await page.click('#pick [data-date="2026-12-08"]'); await page.click('#pick [data-date="2026-12-08"]'); await page.click('#pick [data-date="2026-12-25"]', { force: true });   /* Playwright waits on aria-disabled; a person can still tap it */
    const p = await page.evaluate(() => { document.getAnimations().forEach((a) => a.finish()); const b = document.querySelector('#pick [data-date="2026-12-08"]'); return { pressed: b.getAttribute('aria-pressed'), sel: window.__sel, xmas: document.querySelector('#pick [data-date="2026-12-25"]').getAttribute('aria-pressed'), disc: getComputedStyle(b, '::after').backgroundColor, fg: getComputedStyle(b).color }; });
    const inv = await role(page, 'var(--md-sys-color-inverse-surface)'), invOn = await role(page, 'var(--md-sys-color-inverse-on-surface)');
    say(p.pressed === 'true' && JSON.stringify(p.sel) === '["2026-12-08"]' && p.xmas === 'false', `a tapped day is picked and stays picked; a disabled day does nothing (${JSON.stringify(p.sel)})`);
    say(p.disc === inv && p.fg === invOn, `the picked day is the inverted neutral (${p.disc} on ${p.fg}; inverse-surface ${inv})`);
    const today = await page.evaluate(() => getComputedStyle(document.querySelector('#pick [data-today]'), '::after').backgroundColor), cur = await role(page, 'var(--s4-color-current)');
    const lum = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const apart = ((Math.max(lum(today), lum(inv)) + 0.05) / (Math.min(lum(today), lum(inv)) + 0.05)).toFixed(2);
    say(today === cur && +apart >= 1.5, `in Mono a picking month's today is the where-you-are gray (${today}, --s4-color-current ${cur}), ${apart}:1 from the pick (1.5 needed, decision 0130)`);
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
{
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

/* ---- round 150: the suite's nested-corner audit sees what is drawn ---- */
{
  console.log('round 150: a cell with no color of its own has no corner to compare');
  const src = readFileSync(new URL('./suite.mjs', import.meta.url), 'utf8'), nestAudit = src.slice(src.indexOf('function nestAudit('), src.indexOf('\n}\n', src.indexOf('function nestAudit(')) + 2);
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  await page.goto(`${ORIGIN}/index.html`);
  const box = (bg) => `<div style="background:#eee;border-radius:16px;padding:11px;width:200px"><p style="margin:0;block-size:40px;background:${bg}"></p></div>`;
  const found = async (html) => { await page.setContent(`<!doctype html><html lang="en"><title>Corners</title><body>${html}</body></html>`); return (await page.evaluate(`(${nestAudit})()`)).length; };
  const solid = [await found(box('#ccc')), await found(box('color(srgb 0 0 0 / 0.5)'))], clear = [await found(box('transparent')), await found(box('color(srgb 0 0 0 / 0)')), await found(box('oklab(0 0 0 / 0)'))];
  say(solid.join() === '1,1', `known bad: a square cell drawn 11px inside a 16px corner is found, faint or not (${solid})`);
  say(clear.join() === '0,0,0', `one with no color is not, however the browser writes "transparent" (${clear}; color-mix gives "color(srgb 0 0 0 / 0)")`);
  await page.close();
}

await browser.close(); server.close();
if (fails.length) { console.error(`\n${fails.length} failed:\n- ${fails.join('\n- ')}`); process.exit(1); }
console.log('\nregress: ok');
