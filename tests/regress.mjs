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
  const read = (f) => Object.fromEntries([...readFileSync(join(root, f), 'utf8').matchAll(/(--s4-motion-spring-[a-z-]+):\s*(linear\([^)]*\))/g)].map((m) => [m[1], m[2]]));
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

await browser.close(); server.close();
if (fails.length) { console.error(`\n${fails.length} failed:\n- ${fails.join('\n- ')}`); process.exit(1); }
console.log('\nregress: ok');
