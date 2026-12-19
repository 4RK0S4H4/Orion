#!/usr/bin/env node
/* Orion regression tests for two bugs found by an app's end-to-end tests (1.2.0):
     table   S4.table(...).setRows() with a shorter list after a row was current used to throw ("reading 'id'") and
             never finish; the current row is now kept when it still exists and clamped when it does not.
     views   Back asked for a page, then S4.app.go switched view before the popstate arrived: the popstate re-showed the
             old view beside the new one. At most one view is ever visible.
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

await browser.close(); server.close();
if (fails.length) { console.error(`\n${fails.length} failed:\n- ${fails.join('\n- ')}`); process.exit(1); }
console.log('\nregress: ok');
