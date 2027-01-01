#!/usr/bin/env node
/* The working table (decision 0146). In Chromium, on components/cells/cells.html (a made-up log of 5,000 rows) and small pages of its own:
   1. moving: one Tab stop, arrows, Home, End, Page keys, Ctrl with them, up to the header and back in the same column;
   2. editing: typing, Enter, F2 and a double-click start it; Enter, Tab, Shift with them and the arrows save and move; Escape restores;
   3. values: the app's own reader (options.parse), a refusal's words on the cell, what was typed never lost, a server's late no;
   4. undo: S4.undo with Ctrl+Z, Ctrl+Shift+Z and Ctrl+Y, one step per edit, paste or fill, never in a field someone types in;
   5. a block: Shift with the arrows, a drag, Ctrl+C, paste (all of it, part of it after asking, none of it), fill by key and handle;
   6. one table, not two kinds: with data-cells on, sorting, filtering, groups, selecting, copying rows, 5,000 virtual rows, resizing,
      right-to-left, forced colors and the stacked phone layout still work;
   7. held by a count, not a clock: at 5,000 rows a move, an edit and an undo each touch a few cells, read a few rows and lay the page out a few times (the plain table's own move: 3 to 5);
   8. a table without data-cells is as it was;
   9. S4.undo on its own: the app's steps, snackbars with Undo, moved rows and edits in place, promises, a field's own undo left alone,
      dialogs, the app's own mod+Z.
  10. S4.palette.source: results that come late, in any order, never flicker, never show what no longer matches, never move the pick;
  11. a view that fills the window (data-fill-view): the page does not scroll, its parts do; on a phone and in a low window it does;
  12. dense rows for a mouse, tall ones for a finger; columns that fit a narrow window with every word whole and the naming column in view.
  14. copy and paste by the keys alone, as in Firefox and Safari;
  13. the README's list of methods, options and events is what the code has.
  15. what the last review before 3.0 found (round 162): a row with the focus far from the view is drawn alone; and the faults after it.
   --browser=firefox|webkit runs the parts that need no DevTools protocol or touch: --only=1,2,3,4,9,10,14,15 (CI does).
   Usage: node tests/working-table.mjs [--only=<numbers>] [--shots=dir] */
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import * as Q from '../skill/orion/scripts/quiet.mjs';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([\w-]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const only = typeof args.only === 'string' ? new Set(args.only.split(',')) : null, want = (n) => !only || only.has(String(n));
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
let filled = '';
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/fill') { res.writeHead(200, { 'content-type': MIME['.html'] }); return res.end(filled); }
  if (path === '/blank') { res.writeHead(200, { 'content-type': MIME['.html'] }); return res.end('<!doctype html><html lang="en"><head><title>t</title><link rel="stylesheet" href="/components/orion.min.css"></head><body><main></main><script src="/components/assets/icons-app.js"></script><script src="/components/orion.min.js"></script></body></html>'); }
  const file = join(root, path);
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port, REF = ORIGIN + '/components/cells/cells.html';
let fails = 0;
const expect = (ok, what, got) => { console.log(`  ${ok ? 'ok' : 'FAIL'}  ${what}${ok ? '' : '  got: ' + String(JSON.stringify(got)).slice(0, 400)}`); if (!ok) fails++; };
const same = (a, b, what) => expect(JSON.stringify(a) === JSON.stringify(b), what, a);

const engine = typeof args.browser === 'string' ? args.browser : 'chromium', browser = await pw[engine].launch();
const errs = [];
async function open(o = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', ...o.ctx });
  if (engine === 'chromium') await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => { errs.push(e.message); console.log('  page error: ' + e.stack.split('\n').slice(0, 4).join(' | ')); }); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await Q.arm(p); await p.goto(o.url || REF); await Q.ready(p);
  await p.evaluate(() => { window.log = []; document.addEventListener('s4-change', (e) => { const d = e.detail; if (d.type === 'edit') log.push({ why: d.why, n: d.changes.length, id: d.id, field: d.field, value: d.value, previous: d.previous, undo: !!d.undo }); }); });
  return p;
}
const keys = async (p, ...ks) => { for (const k of ks) await p.keyboard.press(k); await Q.quiet(p); };
/* where the keyboard is: [the row's place in what is shown, the column's field, what the cell says] */
const spot = (p) => p.evaluate(() => { const a = document.activeElement, td = a.closest('td, th'), tr = a.closest('tr'), t = a.closest('table'); if (!td) return [a.tagName, a.className]; const th = t.tHead.rows[0].cells[td.cellIndex]; return tr.closest('thead') ? ['head', th.dataset.field] : [+tr.dataset.n, th.dataset.field || 'check', a.tagName === 'INPUT' && a.type !== 'checkbox' ? 'edit:' + a.value : td.textContent]; });
const at = (p, n, field) => p.locator(`#pieces tbody tr[data-n="${n}"] td`).nth(['check', 'piece', 'glaze', 'kiln', 'weight', 'fired', 'price', 'state'].indexOf(field));
const val = (p, i, field) => p.evaluate(([i, f]) => pieces.rows[i][f], [i, field]);
const said = (p) => p.evaluate(() => [...document.querySelectorAll('[aria-live]')].map((e) => e.textContent).join(' '));

if (want(1)) {
  console.log('1. moving');
  const p = await open();
  same(await p.evaluate(() => [...document.querySelectorAll('#pieces tbody [tabindex="0"], #pieces tbody input:not([tabindex="-1"]), #pieces tbody button:not([tabindex="-1"])')].length), 1, 'the body is one Tab stop');
  same(await p.evaluate(() => document.querySelectorAll('#pieces tbody tr[tabindex]').length), 0, 'a row takes no focus');
  await at(p, 0, 'glaze').click();
  same((await spot(p)).slice(0, 2), [0, 'glaze'], 'a click makes the cell the current one');
  await keys(p, 'ArrowDown', 'ArrowRight'); same((await spot(p)).slice(0, 2), [1, 'kiln'], 'arrows move down and across');
  await keys(p, 'End'); same((await spot(p)).slice(0, 2), [1, 'state'], 'End goes to the last cell of the row');
  await keys(p, 'Home'); same((await spot(p)).slice(0, 2), [1, 'check'], 'Home to the first, the checkbox itself');
  await keys(p, 'Space'); same(await p.evaluate(() => pieces.selection().length), 1, 'Space picks the row there');
  await keys(p, 'Space', 'ArrowRight', 'ArrowRight', 'Control+End'); same((await spot(p)).slice(0, 2), [4999, 'state'], 'Ctrl+End the last cell of the last row');
  await keys(p, 'Control+Home', 'ArrowRight', 'ArrowRight', 'Control+ArrowDown'); same((await spot(p)).slice(0, 2), [4999, 'glaze'], 'Ctrl+Down the last row, same column');
  await keys(p, 'Control+ArrowUp', 'PageDown'); const pg = await spot(p); expect(pg[0] > 5 && pg[0] < 20 && pg[1] === 'glaze', 'PageDown moves by a page', pg);
  await keys(p, 'Control+ArrowUp', 'ArrowUp'); same(await spot(p), ['head', 'glaze'], 'Up from the first row reaches this column’s header');
  await keys(p, 'ArrowRight', 'ArrowRight', 'ArrowDown'); same((await spot(p)).slice(0, 2), [0, 'kiln'], 'and Down comes back into the column of the header it was on');
  await keys(p, 'Tab'); expect((await p.evaluate(() => !document.activeElement.closest('tbody'))), 'Tab leaves the table', await spot(p));
  await keys(p, 'Shift+Tab'); same((await spot(p)).slice(0, 2), [0, 'kiln'], 'and Shift+Tab comes back to the cell');
  await p.evaluate(() => { document.querySelector('#pieces').closest('.s4-table-wrap').scrollTop = 90000; }); await Q.quiet(p);
  await keys(p, 'ArrowDown'); same((await spot(p)).slice(0, 2), [1, 'kiln'], 'scrolled far away, a key goes on from the current cell');
  await p.context().close();
}

if (want(2)) {
  console.log('2. editing');
  const p = await open(), g0 = await val(p, 0, 'glaze'), g1 = await val(p, 1, 'glaze');
  await at(p, 0, 'glaze').click();
  await p.keyboard.type('Rutile'); same(await spot(p), [0, 'glaze', 'edit:Rutile'], 'typing starts an edit with what was typed');
  await keys(p, 'Enter'); same([await val(p, 0, 'glaze'), await spot(p)], ['Rutile', [1, 'glaze', g1]], 'Enter saves and moves down');
  same(await p.evaluate(() => log), [{ why: 'type', n: 1, id: 'p1', field: 'glaze', value: 'Rutile', previous: g0, undo: false }], 'one s4-change, with its id, field, value and previous');
  await keys(p, 'Enter'); same(await spot(p), [1, 'glaze', 'edit:' + g1], 'Enter starts an edit with the value');
  same(await p.evaluate(() => { const i = document.activeElement; return [i.selectionStart, i.selectionEnd]; }), [0, g1.length], 'all of it selected');
  await p.keyboard.type('Xy'); await keys(p, 'Escape'); same([await val(p, 1, 'glaze'), await spot(p)], [g1, [1, 'glaze', g1]], 'Escape puts it back');
  await keys(p, 'F2'); same(await p.evaluate(() => { const i = document.activeElement; return [i.selectionStart, i.selectionEnd]; }), [g1.length, g1.length], 'F2 starts at the end');
  await p.keyboard.type('!'); await keys(p, 'Tab'); same([await val(p, 1, 'glaze'), (await spot(p)).slice(0, 2)], [g1 + '!', [1, 'kiln']], 'Tab saves and moves to the next cell that edits');
  await p.keyboard.type('Kiln 9'); await keys(p, 'Tab'); await p.keyboard.type('12.5'); await keys(p, 'Enter');
  same([await val(p, 1, 'weight'), (await spot(p)).slice(0, 2)], [12.5, [2, 'glaze']], 'Enter after a run of Tabs goes down to the column it began in');
  await keys(p, 'ArrowUp'); await p.keyboard.type('A'); await keys(p, 'Shift+Tab'); same((await spot(p)).slice(0, 2), [0, 'price'], 'Shift+Tab goes back, over the cells that do not edit, into the row above');
  await keys(p, 'Home', 'ArrowRight'); const log0 = await p.evaluate(() => log.length); await p.keyboard.type('zz'); same([(await spot(p)).slice(0, 2), await p.evaluate(() => log.length)], [[0, 'piece'], log0], 'typing in a cell that does not edit does nothing');
  await at(p, 3, 'kiln').dblclick(); expect((await spot(p))[2].startsWith('edit:'), 'a double-click starts an edit', await spot(p));
  await keys(p, 'Control+a'); await p.keyboard.type('Kiln 0'); await at(p, 5, 'glaze').click(); same([await val(p, 3, 'kiln'), (await spot(p)).slice(0, 2)], ['Kiln 0', [5, 'glaze']], 'a click elsewhere saves');
  await keys(p, 'Delete'); same(await val(p, 5, 'glaze'), '', 'Delete empties the cell');
  await p.keyboard.type('new'); await p.evaluate(() => pieces.setRows(pieces.rows.slice())); await Q.quiet(p); same(await spot(p), [5, 'glaze', 'edit:new'], 'new rows from the app do not take away what is being typed');
  await p.keyboard.type('er'); await keys(p, 'Enter'); same(await val(p, 5, 'glaze'), 'newer', 'and it goes on');
  await keys(p, 'ArrowUp'); await p.keyboard.type('lost?'); await p.evaluate(() => pieces.setRows(pieces.rows.filter((r) => r.id !== 'p6'))); await Q.quiet(p);
  expect((await p.evaluate(() => document.querySelector('.s4-snackbar')?.textContent || '')).includes('lost?'), 'a row taken away while it is typed in gives the words back in a message', await p.evaluate(() => document.querySelector('.s4-snackbar')?.textContent));
  await p.context().close();
}

if (want(3)) {
  console.log('3. values and refusals');
  const p = await open(), f0 = await val(p, 0, 'fired'), note = () => p.evaluate(() => document.querySelector('.s4-cell-note')?.textContent || '');
  await at(p, 0, 'fired').click(); await p.keyboard.type('742'); await keys(p, 'Enter'); same([await val(p, 0, 'fired'), await at(p, 0, 'fired').textContent()], [462, '07:42'], 'the app reads 742 as 07:42');
  await keys(p, 'ArrowUp'); await p.keyboard.type('25:00'); await keys(p, 'Enter');
  same([await spot(p), await note(), await val(p, 0, 'fired')], [[0, 'fired', 'edit:25:00'], 'Needs a time, like 07:42', 462], 'a refusal keeps the edit open and says why, by the cell');
  expect((await said(p)).includes('Needs a time'), 'and a screen reader hears it', await said(p));
  same(await p.evaluate(() => { const i = document.activeElement; return [i.getAttribute('aria-invalid'), document.getElementById(i.getAttribute('aria-describedby'))?.textContent]; }), ['true', 'Needs a time, like 07:42'], 'the field is marked and described by the words');
  if (args.shots) { mkdirSync(args.shots, { recursive: true }); await p.screenshot({ path: join(args.shots, 'refused.png') }); }
  await at(p, 2, 'glaze').click(); same([await at(p, 0, 'fired').textContent(), await at(p, 0, 'fired').getAttribute('aria-invalid'), await val(p, 0, 'fired'), await note()], ['25:00', 'true', 462, ''], 'left, the cell keeps what was typed, marked, and the value stays');
  same(await p.evaluate(() => pieces.refused.map((r) => [r.id, r.field, r.text])), [['p1', 'fired', '25:00']], 't.refused lists it');
  await p.evaluate(() => { const w = document.querySelector('#pieces').closest('.s4-table-wrap'); w.scrollTop = 60000; }); await Q.quiet(p); await p.evaluate(() => { const w = document.querySelector('#pieces').closest('.s4-table-wrap'); w.scrollTop = 0; }); await Q.quiet(p);
  same(await at(p, 0, 'fired').textContent(), '25:00', 'also when its row was scrolled away and drawn again');
  await at(p, 0, 'fired').click(); same(await note(), 'Needs a time, like 07:42', 'back on the cell the words are there');
  await keys(p, 'Enter'); same((await spot(p))[2], 'edit:25:00', 'and the edit goes on from what was typed'); await keys(p, 'Escape'); same([await at(p, 0, 'fired').textContent(), await note()], ['07:42', ''], 'Escape gives the value back');
  await keys(p, 'ArrowLeft'); await p.keyboard.type('99'); await keys(p, 'Enter'); same(await note(), 'Weight can’t be more than 40', 'data-max refuses in its own words'); await keys(p, 'Escape');
  await keys(p, 'ArrowRight', 'ArrowRight'); await p.keyboard.type('$1,240.50'); await keys(p, 'Enter'); same(await val(p, 0, 'price'), 1240.5, 'a price as a person writes it');
  await p.evaluate(() => document.querySelector('#pieces').addEventListener('s4-change', (e) => { const d = e.detail; if (d.type === 'edit' && d.value === 'Lead') setTimeout(() => pieces.refuse(d, 'Lead is not food safe'), 60); }));
  const g = await val(p, 0, 'glaze'); await at(p, 0, 'glaze').click(); await p.keyboard.type('Lead'); await keys(p, 'Enter'); await p.waitForFunction(() => pieces.refused.length); await keys(p, 'ArrowUp');
  same([await val(p, 0, 'glaze'), await at(p, 0, 'glaze').textContent(), await note()], [g, 'Lead', 'Lead is not food safe'], 'a server that says no later: the old value back, the words typed and why on the cell');
  await p.context().close();
}

if (want(4)) {
  console.log('4. undo');
  const p = await open(), g = await val(p, 0, 'glaze'), k = await val(p, 0, 'kiln');
  await at(p, 0, 'glaze').click(); await p.keyboard.type('One'); await keys(p, 'Tab'); await p.keyboard.type('Two'); await keys(p, 'Enter');
  await keys(p, 'Control+z'); same([await val(p, 0, 'kiln'), await val(p, 0, 'glaze'), (await spot(p)).slice(0, 2)], [k, 'One', [0, 'kiln']], 'Ctrl+Z takes the last edit back and goes to its cell');
  await keys(p, 'Control+z'); same([await val(p, 0, 'glaze'), (await spot(p)).slice(0, 2)], [g, [0, 'glaze']], 'again, the one before');
  await keys(p, 'Control+Shift+z'); same(await val(p, 0, 'glaze'), 'One', 'Ctrl+Shift+Z does it again'); await keys(p, 'Control+y'); same(await val(p, 0, 'kiln'), 'Two', 'and so does Ctrl+Y');
  same(await p.evaluate(() => log.map((l) => l.why + (l.undo ? '!' : ''))), ['type', 'type', 'undo!', 'undo!', 'redo', 'redo'], 'every one told the app');
  await keys(p, 'ArrowDown'); await p.keyboard.type('abc'); await keys(p, 'Control+z'); same([await val(p, 0, 'kiln'), (await p.evaluate(() => document.activeElement.tagName))], ['Two', 'INPUT'], 'in a field being typed in, Ctrl+Z is the field’s own'); await keys(p, 'Escape');
  await at(p, 3, 'glaze').click(); await p.keyboard.type('Far'); await keys(p, 'Enter', 'Control+End', 'Control+z'); same([(await spot(p)).slice(0, 2)], [[3, 'glaze']], 'the cell is brought into view');
  await p.context().close();
}

if (want(5)) {
  console.log('5. a block of cells: copy, paste, fill');
  const p = await open(), clip = () => p.evaluate(async () => { const out = {}; for (const it of await navigator.clipboard.read()) for (const t of it.types) out[t] = await (await it.getType(t)).text(); return out; });
  const put = (t) => p.evaluate((t) => navigator.clipboard.writeText(t), t), snack = () => p.evaluate(() => document.querySelector('.s4-snackbar')?.textContent || '');
  const inside = () => p.evaluate(() => [...document.querySelectorAll('#pieces td[data-s4-in]')].map((x) => x.parentNode.dataset.n + x.cellIndex).join(' '));
  await at(p, 1, 'glaze').click(); await keys(p, 'Shift+ArrowDown', 'Shift+ArrowRight', 'Shift+ArrowRight'); same(await inside(), '12 13 14 22 23 24', 'Shift with the arrows selects a block');
  expect((await said(p)).includes('6 cells selected, 2 rows by 3 columns'), 'and says how many', await said(p));
  if (args.shots) await p.screenshot({ path: join(args.shots, 'block.png') });
  await keys(p, 'Control+c'); const c1 = await clip(), want1 = await p.evaluate(() => [1, 2].map((n) => pieces.plain(pieces.rows[n]).slice(2, 5)));
  same(c1['text/plain'], want1.map((r) => r.join('\t')).join('\n'), 'Ctrl+C copies it as a spreadsheet reads it');
  await keys(p, 'Escape'); same(await inside(), '', 'Escape lets it go'); same((await spot(p)).slice(0, 2), [2, 'weight'], 'and stays on the cell');
  /* a drag */
  const a = await at(p, 1, 'kiln').boundingBox(), b = await at(p, 4, 'fired').boundingBox(); await p.mouse.move(a.x + 20, a.y + 20); await p.mouse.down(); await p.mouse.move(b.x + 10, b.y + 5, { steps: 4 }); await p.mouse.move(b.x + 20, b.y + 20); await p.mouse.up(); await Q.quiet(p);
  same((await inside()).split(' ').length, 12, 'a drag selects a block');
  await p.mouse.move(5, 5);
  /* paste: all of it */
  await put('Ash\t"Kiln 2"\t3.5\nIron\tKiln 3\t4\n'); await at(p, 0, 'glaze').click(); await keys(p, 'Control+v');
  same(await p.evaluate(() => [0, 1].map((i) => [pieces.rows[i].glaze, pieces.rows[i].kiln, pieces.rows[i].weight])), [['Ash', 'Kiln 2', 3.5], ['Iron', 'Kiln 3', 4]], 'a block that fits is pasted at once'); same([await inside(), await p.evaluate(() => log.pop())], ['02 03 04 12 13 14', { why: 'paste', n: 6, undo: false }], 'selected, in one s4-change'); expect((await snack()).includes('6 cells pasted'), 'with Undo beside it', await snack());
  await keys(p, 'Control+z'); expect((await val(p, 0, 'glaze')) !== 'Ash' && (await val(p, 1, 'weight')) !== 4, 'one Ctrl+Z takes all of it back');
  /* paste one value over a block */
  await put('Opal'); await at(p, 3, 'glaze').click(); await keys(p, 'Shift+ArrowDown', 'Shift+ArrowDown', 'Control+v'); same(await p.evaluate(() => [3, 4, 5].map((i) => pieces.rows[i].glaze)), ['Opal', 'Opal', 'Opal'], 'one value fills the block it is pasted over');
  /* paste: part of it, after asking */
  const w0 = await val(p, 1, 'weight'), s0 = await val(p, 0, 'state');
  await put('9\t09:15\t$42\tNew State\tmore\n88\t10:20\t35.5\tNew State\tmore'); await at(p, 0, 'weight').click(); await keys(p, 'Control+v'); await p.waitForSelector('.s4-cell-paste[open]');
  const ask = await p.evaluate(() => { const d = document.querySelector('.s4-cell-paste'); return [d.querySelector('h2').textContent, [...d.querySelectorAll('dt')].map((x) => x.textContent), [...d.querySelectorAll('dd')].map((x) => x.textContent), [...d.querySelectorAll('button')].map((x) => x.textContent)]; });
  same([ask[0], ask[2], ask[3]], ['5 cells of 10 can’t be pasted', ['“88”: Weight can’t be more than 40', 'past the end of the table', 'can’t be edited here'], ['Cancel', 'Paste the Other 5']], 'what will not fit or was refused is shown before anything is written');
  same([await val(p, 0, 'weight') === 9, await p.evaluate(() => document.querySelectorAll('[data-s4-refused]').length)], [false, 1], 'nothing is written yet, and the refused cell is marked');
  if (args.shots) await p.screenshot({ path: join(args.shots, 'paste-asks.png') });
  await p.click('.s4-cell-paste [data-close="paste"]'); await Q.quiet(p); same([await val(p, 0, 'weight'), await val(p, 1, 'weight'), await val(p, 1, 'price'), await val(p, 0, 'state')], [9, w0, 35.5, s0], 'Paste the Other 5 writes those that fit');
  await keys(p, 'Control+z'); expect(await val(p, 0, 'weight') !== 9, 'and one Ctrl+Z takes them back');
  await keys(p, 'Control+v'); await p.waitForSelector('.s4-cell-paste[open]'); await keys(p, 'Escape'); same([await val(p, 0, 'weight') === 9, (await spot(p)).slice(0, 2)], [false, [0, 'weight']], 'Escape pastes nothing and comes back to the cell');
  await put('88'); await keys(p, 'Control+v'); expect((await snack()).startsWith('Nothing was pasted') && !await p.locator('.s4-cell-paste[open]').count(), 'when nothing of it fits there is nothing to ask', await snack());
  /* fill */
  await at(p, 10, 'glaze').click(); await keys(p, 'Shift+ArrowRight', 'Shift+ArrowDown', 'Shift+ArrowDown', 'Control+d'); same(await p.evaluate(() => [11, 12].map((i) => pieces.rows[i].glaze === pieces.rows[10].glaze && pieces.rows[i].kiln === pieces.rows[10].kiln)), [true, true], 'Ctrl+D fills a block from its first row');
  await at(p, 14, 'price').click(); await keys(p, 'Control+d'); same(await p.evaluate(() => pieces.rows[14].price === pieces.rows[13].price), true, 'and one cell from the one above it');
  await at(p, 1, 'glaze').click(); await p.locator('.s4-cell-handle').hover(); const h = await p.locator('.s4-cell-handle').boundingBox(), to = await at(p, 4, 'glaze').boundingBox(); expect(h.width >= 24 && h.height >= 24, 'the handle takes 24 pixels', h);
  await p.mouse.move(h.x + 14, h.y + 14); await p.mouse.down(); await p.mouse.move(to.x + 30, to.y + 20, { steps: 4 }); if (args.shots) await p.screenshot({ path: join(args.shots, 'fill.png') }); await p.mouse.up(); await Q.quiet(p);
  same(await p.evaluate(() => [2, 3, 4, 5].map((i) => pieces.rows[i].glaze === pieces.rows[1].glaze)), [true, true, true, false], 'the handle fills to where it is dropped'); same(await p.evaluate(() => log.pop().why), 'fill', 'told as a fill');
  await keys(p, 'Control+z'); expect(await val(p, 3, 'glaze') === 'Opal', 'one step');
  await p.context().close();
}

/* what a person and an app do with any data table, on the table's own reference page (10,000 made-up rows): the same with data-cells on */
async function ops(p, cells) {
  const out = {}, T = '#specimens', st = () => p.evaluate(() => { const t = document.querySelector('#specimens')._s4data; return { shown: t.view.length, first: t.rows[t.view[0]]?.catalogue, picked: t.selected.size, drawn: t.rendered.size < 60 }; });
  const cell = (n, k) => p.locator(`${T} tbody tr[data-n="${n}"] > :is(td, th)`).nth(k), ev = (f) => p.evaluate(f);
  await p.waitForFunction(() => document.querySelector('#specimens')._s4data?.rows.length === 10000 && document.querySelector('#specimens tbody tr[data-n="3"]')); await p.locator(T).scrollIntoViewIfNeeded(); await Q.quiet(p);
  await ev(() => { window.seen = []; const t = document.querySelector('#specimens'); for (const n of ['s4-select', 's4-row-action']) t.addEventListener(n, (e) => seen.push(n + ':' + (e.detail.id ?? e.detail.data?.id) + (e.detail.action ? ':' + e.detail.action : ''))); t.addEventListener('s4-change', (e) => { if (e.detail.type === 'edit') seen.push('edit:' + e.detail.id + ':' + e.detail.field + ':' + e.detail.value); }); });
  await p.locator(`${T} th[data-field="year"] .s4-table-sort`).click(); await Q.quiet(p); out.sorted = await st();
  await p.locator(`${T} th[data-field="year"] .s4-table-sort`).click(); await Q.quiet(p); out.down = await st(); await p.locator(`${T} th[data-field="year"] .s4-table-sort`).click();
  await ev(() => document.querySelector('#specimens')._s4data.search('corvus')); await Q.quiet(p); out.found = await st();
  await ev(() => document.querySelector('#specimens')._s4data.search('').filter((r) => r.year > 1990)); await Q.quiet(p); out.filtered = await st(); await ev(() => document.querySelector('#specimens')._s4data.filter(null)); await Q.quiet(p);
  await cell(0, 0).locator('.s4-checkbox').click(); await cell(3, 0).locator('.s4-checkbox').click({ modifiers: ['Shift'] }); await Q.quiet(p); out.range = [(await st()).picked, await p.locator('#sc-bar [data-selection-count]').textContent()];
  await cell(5, 4).click({ modifiers: ['Control'] }); await Q.quiet(p); out.ctrl = (await st()).picked;
  await p.locator(T + ' thead [data-check] .s4-checkbox').click(); await Q.quiet(p); out.all = (await st()).picked; await p.locator('#sc-bar [data-selection-clear]').click(); await Q.quiet(p); out.none = (await st()).picked;
  await cell(1, 4).click({ button: 'right' }).catch(() => {});
  await p.keyboard.press('Escape'); await cell(1, 9).locator('button').click(); await p.locator('#sc-row-menu [value="open"]').click(); await Q.quiet(p); out.menu = await ev(() => seen.splice(0));
  await cell(2, 1).locator('button').click(); await Q.quiet(p); out.details = await ev(() => document.querySelectorAll('#specimens .s4-table-detail').length); await cell(2, 1).locator('button').click(); await Q.quiet(p);
  /* edit: a plain table types in the cell's own field, this one in the current cell */
  if (cells) { await cell(4, 3).click(); await p.keyboard.type('Pica nova'); } else { await cell(4, 3).locator('input').fill('Pica nova'); }
  await p.keyboard.press('Enter'); await Q.quiet(p); out.edit = [await ev(() => seen.splice(0)), await ev(() => document.querySelector('#specimens')._s4data.rows[4].taxon)];
  await p.locator('.s4-snackbar button').first().click().catch(() => {}); if (cells) await p.keyboard.press('Control+z'); await Q.quiet(p); out.undone = await ev(() => document.querySelector('#specimens')._s4data.rows[4].taxon !== 'Pica nova'); await ev(() => seen.splice(0));
  await p.locator('#sc-group').click(); await Q.quiet(p); out.groups = await ev(() => { const t = document.querySelector('#specimens')._s4data; return [t.items.filter((i) => i.t === 'g').length, document.querySelectorAll('#specimens .s4-table-group').length > 0]; });
  await p.locator(T + ' .s4-table-group-toggle').first().click(); await Q.quiet(p); out.folded = await ev(() => document.querySelector('#specimens')._s4data.items.length); await p.locator('#sc-group').click(); await Q.quiet(p);
  await ev(() => { document.querySelector('#specimens').closest('.s4-table-wrap').scrollTop = 200000; }); await p.waitForFunction(() => +document.querySelector('#specimens tbody tr[data-n]').dataset.n > 1000); await Q.quiet(p); out.far = (await st()).drawn; await ev(() => { document.querySelector('#specimens').closest('.s4-table-wrap').scrollTop = 0; }); await Q.quiet(p);
  await ev(() => { const c = document.querySelector('#specimens')._s4data.c; c.width('family', 222); c.hide('collector', true); c.pin('taxon', 'start'); }); await Q.quiet(p); out.cols = await ev(() => { const c = document.querySelector('#specimens')._s4data.c; return [c.col('family').width, c.visible().map((x) => x.field).join()]; });
  await ev(() => { document.querySelector('#specimens')._s4data.remove(['1']); }); await Q.quiet(p); out.removed = await st();
  out.foot = await ev(() => document.querySelector('#specimens tfoot').textContent.replace(/\s+/g, ' ').trim());
  return out;
}
if (want('5b')) {
  console.log('5b. a block is seen at a glance, and a question about it stands beside it');
  const p = await open();
  /* the block, the current cell and a block in a picked row, from the row they stand on, and their words, as painted, in every scheme */
  await at(p, 4, 'check').locator('.s4-checkbox').click(); await at(p, 6, 'glaze').click(); await p.evaluate(() => pieces.block({ id: 'p2', field: 'glaze' }, { id: 'p5', field: 'state' })); await p.evaluate(() => document.activeElement.blur());
  const worst = await p.evaluate(async () => {
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), px = (list) => { c.clearRect(0, 0, 1, 1); list.forEach((v) => { c.fillStyle = v; c.fillRect(0, 0, 1, 1); }); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); };
    const lum = (v) => v.map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }).reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0), ratio = (a, b) => { a = lum(a); b = lum(b); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
    const at = (e) => { const l = []; for (let n = e; n; n = n.parentElement) l.unshift(getComputedStyle(n).backgroundColor); return l; };
    const out = {}, root = document.documentElement, q = (n, k) => document.querySelector(`#pieces tr[data-n="${n}"] td:nth-child(${k})`);
    for (const theme of ['light', 'dark']) for (const contrast of ['standard', 'medium', 'high']) for (const seed of [null, 'blue', 'red', 'green', 'amber']) for (const surfaces of ['neutral', 'tinted']) {
      if (!seed && surfaces === 'tinted') continue;
      S4.theme({ seed: seed || 'mono', theme, contrast, surfaces }); await new Promise((r) => requestAnimationFrame(r)); await new Promise((r) => setTimeout(r, 0)); document.getAnimations().forEach((a) => a.finish());
      const words = (e) => Math.min(...[e, ...e.querySelectorAll('span')].filter((x) => x.textContent.trim()).map((x) => { const g = px(at(x)); return ratio(px([...at(x), getComputedStyle(x).color]), g); }));
      const n = { [surfaces]: [ratio(px(at(q(2, 4))), px(at(q(2, 4).parentElement))), words(q(2, 4))], chip: [9, words(q(2, 8))], picked: [ratio(px(at(q(4, 4))), px(at(q(4, 4).parentElement))), words(q(4, 4))] };
      for (const k in n) { const o = out[k] = out[k] || { apart: 99, words: 99 }; const key = [theme, contrast, seed, surfaces].join(' '); if (n[k][0] < o.apart) { o.apart = +n[k][0].toFixed(2); o.at = key; } if (n[k][1] < o.words) { o.words = +n[k][1].toFixed(2); o.wat = key; } }
    }
    return out;
  });
  expect(worst.neutral.apart >= 2 && worst.neutral.words >= 7 && worst.tinted.apart >= 1.8 && worst.tinted.words >= 4.5, `a block stands ${worst.neutral.apart}:1 from its row at worst and its words ${worst.neutral.words}:1 (2 and 7); on tinted surfaces ${worst.tinted.apart}:1 and ${worst.tinted.words}:1 (1.8 and 4.5)`, worst);
  expect(worst.picked.apart >= 1.3 && worst.picked.words >= 4.5, `on a picked row ${worst.picked.apart}:1 and ${worst.picked.words}:1`, worst.picked); expect(worst.chip.words >= 4.5, `a status in it ${worst.chip.words}:1`, worst.chip);
  await p.context().close();
  /* the question about a paste: nothing behind it moves, and it does not cover the block while there is room */
  for (const [n, field, h] of [[0, 'weight', 900], [6, 'glaze', 900], [0, 'glaze', 560]]) {
    const p = await open({ ctx: { viewport: { width: 1280, height: h } } }); await p.locator('#pieces').scrollIntoViewIfNeeded(); await p.evaluate((f) => navigator.clipboard.writeText(Array(5).fill(f === 'weight' ? '5\t09:15\tmuch' : 'Ash\tKiln 2\theavy').join('\n')), field); await at(p, n, field).click(); const left0 = await p.evaluate(() => document.querySelector('#pieces').getBoundingClientRect().left);
    await keys(p, 'Control+v'); await p.waitForSelector('.s4-cell-paste[open]'); await Q.quiet(p);
    const r = await p.evaluate(() => { const d = document.querySelector('.s4-cell-paste').getBoundingClientRect(), w = document.querySelector('#pieces').parentNode.getBoundingClientRect(); return { left: document.querySelector('#pieces').getBoundingClientRect().left, over: [...document.querySelectorAll('#pieces td[data-s4-in]')].filter((t) => { const b = t.getBoundingClientRect(); return b.bottom <= w.bottom && b.left < d.right - 1 && b.right > d.left + 1 && b.top < d.bottom - 1 && b.bottom > d.top + 1; }).length, dlg: [d.left, d.top, d.width, d.height].map(Math.round), refused: document.querySelectorAll('[data-s4-refused]').length }; });
    same([r.left, r.over], [left0, 0], `a question about 5 rows from row ${n + 1} (${field}, ${h} tall) covers none of them and moves nothing behind it`); if (args.shots) await p.screenshot({ path: join(args.shots, `paste-asks-${n}-${h}.png`) });
    await p.context().close();
  }
}

if (want(6)) {
  console.log('6. one table, not two kinds');
  const run = async (cells) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' }), p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => { errs.push(e.message); console.log('  page error: ' + e.stack.split('\n').slice(0, 4).join(' | ')); });
    if (cells) await p.route('**/table.html', async (r) => { const x = await r.fetch(); r.fulfill({ response: x, body: (await x.text()).replace('id="specimens"', 'id="specimens" data-cells') }); });
    await Q.arm(p); await p.goto(ORIGIN + '/components/table/table.html'); await Q.ready(p);
    const o = await ops(p, cells); await ctx.close(); return o;
  };
  const plain = await run(false), cells = await run(true);
  for (const k of Object.keys(plain)) expect(JSON.stringify(plain[k]) === JSON.stringify(cells[k]), k + ' is the same with data-cells on', { plain: plain[k], cells: cells[k] });
  /* copying the rows picked, right to left, forced colors, the phone's stacked rows */
  let p = await open(); await at(p, 0, 'check').locator('.s4-checkbox').click(); await at(p, 1, 'check').locator('.s4-checkbox').click(); await keys(p, 'Control+c');
  const text = await p.evaluate(() => navigator.clipboard.readText()); same(text.split('\n').length, 2, 'Ctrl+C with rows picked copies the rows'); same(text.split('\t').length > 10, true, 'whole');
  await at(p, 1, 'glaze').click(); await keys(p, 'Shift+Space'); same(await p.evaluate(() => pieces.selection().length), 1, 'Shift+Space picks and drops the row of the current cell'); await keys(p, 'Control+a'); same(await p.evaluate(() => pieces.selection().length), 5000, 'Ctrl+A picks every row shown');
  await p.evaluate(() => { document.documentElement.dir = 'rtl'; }); await Q.quiet(p); await keys(p, 'Escape'); await at(p, 1, 'glaze').click(); await keys(p, 'ArrowLeft'); same((await spot(p)).slice(0, 2), [1, 'kiln'], 'right to left, Left goes to the next column'); await keys(p, 'Shift+ArrowLeft');
  const ra = await at(p, 3, 'glaze').boundingBox(), rb = await at(p, 4, 'weight').boundingBox(); await p.mouse.move(ra.x + 20, ra.y + 20); await p.mouse.down(); await p.mouse.move(rb.x + 20, rb.y + 20, { steps: 5 }); await p.mouse.up(); await Q.quiet(p); same(await p.evaluate(() => document.querySelectorAll('#pieces td[data-s4-in]').length), 6, 'and a drag takes the cells under it');
  if (args.shots) await p.screenshot({ path: join(args.shots, 'rtl.png') });
  await p.context().close();
  p = await open({ ctx: { forcedColors: 'active' } }); await at(p, 1, 'glaze').click(); await keys(p, 'Shift+ArrowDown'); const f = await p.evaluate(() => { const a = getComputedStyle(document.querySelector('#pieces td[data-s4-in]')).backgroundColor, b = getComputedStyle(document.querySelector('#pieces tr[data-n="5"] td:nth-child(3)')).backgroundColor; return a !== b; }); expect(f, 'forced colors: a block shows', f); await p.context().close();
  p = await open({ ctx: { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true } }); await at(p, 0, 'glaze').tap(); await Q.quiet(p); expect((await spot(p))[2].startsWith('edit:'), 'on a phone a tap on a cell that edits puts the cursor in it', await spot(p));
  const line = await p.evaluate(() => { const i = document.querySelector('.s4-cell-input'), td = i.parentNode, r = i.getBoundingClientRect(), c = td.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(td.firstChild); const w = g.getBoundingClientRect(), next = td.nextElementSibling.getBoundingClientRect(); return { h: c.height, next: next.height, off: Math.abs((r.top + r.bottom) / 2 - (w.top + w.bottom) / 2), inside: r.top >= c.top - 1 && r.bottom <= c.bottom + 1, gap: next.top - r.bottom }; });
  expect(line.off <= 1.5 && line.inside && line.h === line.next && line.h >= 44, 'the field is on the line of its label, inside its row, and the row is as tall as before', line);
  await keys(p, 'Control+a'); await p.keyboard.type('Tapped'); if (args.shots) await p.screenshot({ path: join(args.shots, 'phone.png') }); await keys(p, 'Enter'); same(await val(p, 0, 'glaze'), 'Tapped', 'and Enter saves'); expect(await p.evaluate(() => (document.querySelector('.s4-snackbar')?.textContent || '').includes('Undo')), 'with Undo in reach of a finger');
  await p.evaluate(() => document.querySelector('#pieces').addEventListener('s4-select', (e) => { window.opened = e.detail.data.id; })); await at(p, 2, 'piece').tap(); await Q.quiet(p); same(await p.evaluate(() => window.opened), 'p3', 'a tap on another cell opens the row'); await p.context().close();
}

if (want(7)) {
  console.log('7. a count, not a clock: 5,000 rows');
  const p = await open({ ctx: { reducedMotion: 'no-preference' } }), cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable');
  await p.evaluate(() => {
    window.reads = 0; const rows = pieces.rows.map((r) => { const o = { ...r }, g = r.glaze; let v = g; Object.defineProperty(o, 'glaze', { enumerable: true, get() { reads++; return v; }, set(x) { v = x; } }); return o; }); pieces.setRows(rows); pieces.now();
    window.nodes = 0; new MutationObserver((l) => l.forEach((m) => { nodes += m.addedNodes.length + m.removedNodes.length; })).observe(document.querySelector('#pieces'), { childList: true, subtree: true });
  });
  await at(p, 5, 'glaze').click(); await p.waitForTimeout(400);
  const cost = async (what, act, max) => {
    const m = async () => { const x = (await cdp.send('Performance.getMetrics')).metrics; return x.find((k) => k.name === 'LayoutCount').value; }, l0 = await m(); await p.evaluate(() => { reads = nodes = 0; });
    await act(); await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); const got = { reads: await p.evaluate(() => reads), nodes: await p.evaluate(() => nodes), layouts: await m() - l0 };
    expect(got.reads <= max.reads && got.nodes <= max.nodes && got.layouts <= max.layouts, `${what}: ${JSON.stringify(got)} within ${JSON.stringify(max)}`, got);
  };
  await cost('a move', () => p.keyboard.press('ArrowDown'), { reads: 2, nodes: 4, layouts: 6 });
  await cost('a move across', () => p.keyboard.press('ArrowRight'), { reads: 2, nodes: 4, layouts: 6 }); await p.keyboard.press('ArrowLeft'); await p.keyboard.type('Quick');
  await cost('an edit saved', () => p.keyboard.press('Enter'), { reads: 12, nodes: 12, layouts: 7 });
  await p.waitForTimeout(500);
  await cost('an undo', () => p.keyboard.press('Control+z'), { reads: 12, nodes: 12, layouts: 9 });
  await p.context().close();
}

if (want(8)) {
  console.log('8. a table that does not ask');
  const p = await open({ url: ORIGIN + '/components/table/table.html' });
  same(await p.evaluate(() => { const t = document.querySelector('#specimens'), d = t._s4data; return [Object.prototype.hasOwnProperty.call(d, 'keys'), Object.prototype.hasOwnProperty.call(d, 'make'), t.querySelectorAll('td [class^="s4-cell"], [data-s4-in]').length, S4.undo.on, typeof d.refuse]; }), [false, false, 0, false, 'undefined'], 'has none of it, and no shared undo is on');
  await p.context().close();
}

if (want(9)) {
  console.log('9. one shared undo');
  const page = async (html, attrs = '') => { const p = await open({ url: ORIGIN + '/blank' }); await p.evaluate(([html, attrs]) => { if (attrs) document.documentElement.setAttribute(attrs, ''); document.querySelector('main').innerHTML = html; S4.init(document.body); document.querySelector('main').tabIndex = -1; }, [html, attrs]); return p; };
  let p = await page('<button class="s4-button" id="b" type="button">B</button><input id="f" value="abc" aria-label="F"><textarea id="ta" aria-label="T"></textarea>');
  const has = await p.evaluate(() => !!S4.undo); expect(has, 'S4.undo is there', has);
  if (has) {
    await p.focus('#b'); await keys(p, 'Control+z'); same(await said(p), '', 'a page that keeps no history: the key is not touched');
    await p.evaluate(() => { window.v = 0; window.ev = []; document.addEventListener('s4-undo', (e) => ev.push(e.detail.type)); const set = (n) => { const was = v; v = n; S4.undo.add({ label: 'Set to ' + n, undo: () => { v = was; }, redo: () => { v = n; } }); }; set(1); set(2); set(3); });
    same(await p.evaluate(() => [S4.undo.can, S4.undo.canRedo]), ['Set to 3', ''], 'the words of what it would take back');
    await keys(p, 'Control+z', 'Control+z'); same(await p.evaluate(() => [v, S4.undo.can, S4.undo.canRedo]), [1, 'Set to 1', 'Set to 2'], 'Ctrl+Z twice'); expect((await said(p)).includes('Undone: Set to 2'), 'said', await said(p));
    await keys(p, 'Control+Shift+z', 'Control+y'); same(await p.evaluate(() => v), 3, 'done again with either key');
    await keys(p, 'Control+z'); await p.evaluate(() => S4.undo.add({ label: 'New', undo: () => { v = 'n'; } })); await keys(p, 'Control+y'); same(await p.evaluate(() => v), 2, 'a new step ends what could be done again');
    await keys(p, 'Control+z', 'Control+y'); same(await p.evaluate(() => [v, S4.undo.can]), ['n', 'Set to 2'], 'a step without a redo is not done again');
    /* in a field the key is the field's */
    await p.click('#f'); await p.keyboard.type('def'); await keys(p, 'Control+z'); same(await p.evaluate(() => [v, document.getElementById('f').value !== 'abcdef']), ['n', true], 'in a text field Ctrl+Z is the field’s own');
    /* a promise, and one that fails */
    await p.focus('#b'); await p.evaluate(() => { S4.undo.clear(); window.v = 'x'; S4.undo.add({ label: 'Slow', undo: () => new Promise((r) => setTimeout(() => { v = 'slow'; r(); }, 80)) }); }); await p.keyboard.press('Control+z'); same(await p.evaluate(() => [v, S4.undo.can]), ['x', ''], 'a step that takes a while is waited for'); await p.waitForFunction(() => v === 'slow');
    const e0 = errs.length; await p.evaluate(() => S4.undo.add({ label: 'Sent', undo: () => Promise.reject(new Error('offline')) })); await keys(p, 'Control+z'); await p.waitForSelector('.s4-snackbar'); same([await p.evaluate(() => document.querySelector('.s4-snackbar').textContent.trim()), await p.evaluate(() => S4.undo.can)], ['Couldn’t undo: Sent', 'Sent'], 'one that fails says so and stays'); errs.splice(e0);
    same(await p.evaluate(() => { S4.undo.clear(); return [S4.undo.can, S4.undo()]; }), ['', false], 'clear() forgets');
  }
  /* nothing behind a question moves: a page too short to scroll has no scrollbar whose room is to be kept (round 157) */
  { const l = await p.evaluate(async () => { const m = document.querySelector('main'); m.innerHTML = '<div id="mid" style="inline-size: 300px; margin-inline: auto">Mid</div><dialog class="s4-dialog" id="dd" aria-label="D"><button class="s4-button" type="button" data-close>Done</button></dialog>'; S4.init(m); const x = () => document.getElementById('mid').getBoundingClientRect().left, a = x(); S4.dialog.open(document.getElementById('dd')); await new Promise((r) => setTimeout(r, 100)); return [a, x()]; }); same(l[1], l[0], 'a question on a short page moves nothing behind it'); }
  await p.context().close();
  /* Orion's own parts, only with data-undo */
  const LIST = '<ul class="s4-list" data-reorder id="l" aria-label="Kilns"><li class="s4-list-item" tabindex="0">One</li><li class="s4-list-item" tabindex="0">Two</li><li class="s4-list-item" tabindex="0">Three</li></ul><button id="b" type="button">B</button><dialog class="s4-dialog" id="d" aria-label="D"><button class="s4-button" type="button" data-close>Done</button></dialog>';
  const order = (p) => p.evaluate(() => [...document.querySelectorAll('#l > li')].map((x) => x.textContent.trim()).join());
  p = await page(LIST, 'data-undo');
  await p.evaluate(() => { window.moves = []; document.getElementById('l').addEventListener('s4-reorder', (e) => { moves.push([e.detail.from, e.detail.to, !!e.detail.undo]); if (!e.detail.undo) S4.snackbar({ text: 'Moved', action: 'Undo', onAction: () => S4.reorder.move(e.detail.item, e.detail.from, e.detail.fromList) }); }); S4.reorder.move(document.querySelector('#l > li'), 2); });
  same([await order(p), await p.evaluate(() => S4.undo?.can)], ['Two,Three,One', 'One moved'], 'a moved row is a step'); await p.focus('#b'); await keys(p, 'Control+z'); same([await order(p), await p.evaluate(() => S4.undo?.can)], ['One,Two,Three', ''], 'and one step only, though the app made a snackbar for it');
  same(await p.evaluate(() => moves), [[0, 2, false], [2, 0, true]], 'the app hears both ways'); await p.waitForFunction(() => !document.querySelector('.s4-snackbar[data-open], .s4-snackbar:not([data-closing])'), null, { timeout: 2000 }).catch(() => {}); same(await p.evaluate(() => [...document.querySelectorAll('.s4-snackbar')].filter((x) => x.getClientRects().length && getComputedStyle(x).opacity !== '0').length), 0, 'its snackbar goes with it');
  await keys(p, 'Control+Shift+z'); same(await order(p), 'Two,Three,One', 'and it is moved again');
  await p.evaluate(() => { window.n = 0; S4.snackbar({ text: 'Archived', action: 'Undo', onAction: () => { n++; } }); }); await p.click('.s4-snackbar-action'); await keys(p, 'Control+z'); same([await p.evaluate(() => n), await order(p)], [1, 'One,Two,Three'], 'the button and the key take back the same step, never twice');
  await p.evaluate(() => { S4.undo?.add({ label: 'Behind', undo: () => { n = 'behind'; } }); S4.dialog.open(document.getElementById('d')); }); await Q.quiet(p); await keys(p, 'Control+z'); same(await p.evaluate(() => n), 1, 'with a dialog in front, what is behind it is not taken back'); await keys(p, 'Escape', 'Control+z'); same(await p.evaluate(() => n), 'behind', 'closed, it is');
  /* the app's own mod+Z in a menu */
  await p.evaluate(() => { window.ran = 0; S4.commands.add([{ id: 'edit.undo', label: 'Undo', shortcut: 'mod+z', enabled: () => !!S4.undo?.can, run: () => { ran++; S4.undo?.(); } }]); const i = document.createElement('input'); i.id = 'f'; i.setAttribute('aria-label', 'F'); document.querySelector('main').append(i); S4.undo?.add({ label: 'Mine', undo: () => { n = 'mine'; } }); }); await p.focus('#b'); await keys(p, 'Control+z'); same(await p.evaluate(() => [ran, n]), [1, 'mine'], 'an app with its own Undo command runs that, once');
  await p.evaluate(() => S4.undo?.add({ label: 'Other', undo: () => { n = 'other'; } })); await p.click('#f'); await p.keyboard.type('words'); await keys(p, 'Control+z'); same(await p.evaluate(() => [ran, n]), [1, 'mine'], 'and even that never takes the key from a field someone types in');
  await p.context().close();
  p = await page(LIST); await p.evaluate(() => { S4.reorder.move(document.querySelector('#l > li'), 2); }); await p.focus('#b'); await keys(p, 'Control+z'); same(await order(p), 'Two,Three,One', 'without data-undo nothing is kept'); await p.context().close();
}

if (want(10)) {
  console.log('10. the palette takes results from the app');
  const p = await open({ url: ORIGIN + '/blank' });
  await p.evaluate(() => {
    window.calls = []; window.pend = {}; window.ran = [];
    S4.palette.theme = false; S4.commands.add([{ id: 'open', label: 'Open Order', group: 'File', run() { ran.push('open'); } }, { id: 'print', label: 'Print', group: 'File', run() {} }]);
    S4.palette.source({ id: 'orders', group: 'Orders', wait: 0, find: (q, signal) => { calls.push(q); return new Promise((ok, no) => { pend[q] = { ok: (l) => ok(l.map((x) => ({ id: x, label: x, detail: 'Lot' }))), no, signal }; }); }, run: (c) => ran.push(c.id) });
    window.rows = () => [...document.querySelectorAll('.s4-palette [role="option"] .s4-list-headline')].map((x) => x.textContent); window.picked = () => document.querySelector('.s4-palette [aria-selected="true"] .s4-list-headline')?.textContent || null;
  });
  const rows = () => p.evaluate(() => rows()), reply = async (q, l) => { await p.evaluate(([q, l]) => pend[q].ok(l), [q, l]); await Q.quiet(p); }, asked = (q) => p.waitForFunction((q) => pend[q], q);
  await p.keyboard.press('Control+k'); await Q.quiet(p); same([await rows(), await p.evaluate(() => calls.length)], [['Open Order', 'Print'], 0], 'nothing is asked before a letter is typed');
  await p.keyboard.type('o'); await asked('o'); same(await rows(), ['Open Order'], 'commands show at once'); await reply('o', ['Oak 12', 'Olive 3', 'Order 77']); same(await rows(), ['Open Order', 'Oak 12', 'Olive 3', 'Order 77'], 'then what the app found, under them');
  expect((await said(p)).includes('4 results'), 'and the count is said', await said(p)); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown');
  await p.evaluate(() => { window.gone = 0; new MutationObserver((l) => l.forEach((m) => m.removedNodes.forEach((n) => { gone += n.nodeType === 1 && n.textContent.includes('Order 77') ? 1 : 0; }))).observe(document.querySelector('.s4-palette-list'), { childList: true, subtree: true }); window.el77 = [...document.querySelectorAll('.s4-palette [role="option"]')].find((x) => x.textContent.includes('Order 77')); });
  await p.keyboard.type('r'); await asked('or'); same(await rows(), ['Open Order', 'Order 77'], 'typing on keeps only what still matches while the answer is on its way'); same(await p.evaluate(() => [gone, el77.isConnected, pend.o.signal.aborted]), [0, true, true], 'in the same element, and the old question is called off');
  await p.keyboard.type('d'); await asked('ord'); await p.keyboard.press('ArrowDown'); same(await p.evaluate(() => picked()), 'Order 77', 'a row is picked');
  await reply('or', ['Orchid 1']); same(await rows(), ['Open Order', 'Order 77'], 'an answer to older words is dropped');
  await reply('ord', ['Order 5', 'Order 77', 'Order 8']); same([await rows(), await p.evaluate(() => [picked(), el77.isConnected, gone])], [['Open Order', 'Order 5', 'Order 77', 'Order 8'], ['Order 77', true, 0]], 'the answer comes, and the picked row stays picked, in its element');
  await p.keyboard.press('Enter'); await Q.quiet(p); same(await p.evaluate(() => ran), ['Order 77'], 'Enter runs it');
  await p.keyboard.press('Control+k'); await p.keyboard.type('zz'); await asked('zz'); same(await p.evaluate(() => document.querySelector('.s4-palette-empty').textContent), 'Looking…', 'with nothing to show yet it says it is looking, not that there is nothing'); await p.keyboard.press('Enter'); expect(await p.evaluate(() => document.querySelector('.s4-palette').open), 'and Enter waits');
  await p.waitForFunction(() => document.querySelector('.s4-palette-list').textContent.includes('Looking…')); await reply('zz', []); same(await p.evaluate(() => [document.querySelector('.s4-palette-empty').hidden, document.querySelector('.s4-palette-empty').textContent]), [false, 'No matches. Try another word.'], 'then that there is nothing');
  const e0 = errs.length; await p.keyboard.type('y'); await asked('zzy'); await p.evaluate(() => pend.zzy.no(new Error('offline'))); await Q.quiet(p); same([await rows(), await p.evaluate(() => calls.length)], [['Try Again'], 6], 'a source that fails says so, with a way to ask again'); await p.evaluate(() => { delete pend.zzy; }); await p.keyboard.press('Enter'); await asked('zzy'); expect(await p.evaluate(() => document.querySelector('.s4-palette').open), 'which keeps the palette open'); errs.splice(e0);
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await Q.quiet(p); await p.evaluate(() => { S4.palette.source({ id: 'orders', find: null }); S4.palette.source({ id: 'near', group: 'Nearby', min: 0, find: (q) => ['Ash', 'Beech', 'Birch'].filter((x) => x.toLowerCase().includes(q)).map((x) => ({ label: x, run() { ran.push(x); } })) }); });
  await p.keyboard.press('Control+k'); same(await rows(), ['Open Order', 'Print', 'Ash', 'Beech', 'Birch'], 'a list at once, before a letter with min: 0'); await p.keyboard.type('b'); await p.waitForFunction(() => rows().join() === 'Beech,Birch'); expect(true, 'narrowed as it is typed'); await p.context().close();
}

const APP = (view) => `<!doctype html><html lang="en"><head><title>t</title><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/components/orion.min.css"></head><body><div class="s4-app"><nav class="s4-nav-rail" aria-label="Main"><a class="s4-nav-item" href="#log"><span class="s4-nav-label">Log</span></a><a class="s4-nav-item" href="#notes"><span class="s4-nav-label">Notes</span></a></nav><div class="s4-app-body"><header class="s4-top-app-bar"><div class="s4-app-bar-title-group"><h1 class="s4-app-bar-title">Log</h1></div></header><main class="s4-content" data-width="full">${view}<section class="s4-view" data-view="notes" data-title="Notes" aria-label="Notes" hidden><div style="block-size: 3000px">Long</div></section></main></div></div><script src="/components/assets/icons-app.js"></script><script src="/components/orion.min.js"></script></body></html>`;
if (want(11)) {
  console.log('11. a view that fills the window');
  const TABLE = '<div class="s4-table-wrap" data-sticky ATTR><table class="s4-table" id="t"><thead><tr><th scope="col" data-field="a" data-primary>Lot</th><th scope="col" data-field="b" class="num">Grams</th></tr></thead></table></div>', VIEW = (inner) => `<section class="s4-view" data-view="log" data-title="Log" aria-label="Log" data-fill-view><div class="s4-row" id="tools"><button class="s4-button" type="button">Add</button></div>${inner}</section>`;
  const page = async (html, ctx, win) => { const p = await open({ url: ORIGIN + '/blank', ctx }); filled = win ? APP(html).replace('class="s4-app"', 'class="s4-app" data-window') : APP(html); await p.goto(ORIGIN + '/fill'); await Q.ready(p); await p.evaluate(() => { const t = document.getElementById('t'); if (t) S4.table(t, {}).setRows(Array.from({ length: 400 }, (x, i) => ({ id: i, a: 'Lot ' + i, b: i }))); }); await Q.quiet(p); return p; };
  const look = (p) => p.evaluate(() => { const R = (e) => e && e.getBoundingClientRect(), w = R(document.querySelector('.s4-table-wrap')), s = [...document.querySelectorAll('.s4-app-body, html')].map((e) => e.scrollHeight - e.clientHeight); return { page: Math.max(...s), under: [...document.querySelector('[data-view=log]').children].map((e) => e.className + ' ' + Math.round(R(e).height)), bottom: innerHeight - w.bottom, high: w.height, inner: document.querySelector('.s4-table-wrap').scrollHeight - document.querySelector('.s4-table-wrap').clientHeight }; });
  for (const win of [false, true]) {
    let p = await page(VIEW(TABLE.replace('ATTR', 'data-fill-view')), {}, win), r = await look(p); const what = win ? 'in a desktop window' : 'in an app';
    expect(r.page <= 0 && r.bottom >= 0 && r.bottom <= 64 && r.high > 500 && r.inner > 1000, `${what} the table takes the rest and scrolls, the page does not`, r);
    await p.setViewportSize({ width: 700, height: 900 }); await Q.quiet(p); r = await look(p); expect(r.page <= 0 && r.bottom >= 0 && r.high > 500, `${what}, 700 wide too`, r);
    await p.evaluate(() => S4.app.go(document.querySelector('.s4-app'), 'notes')); await Q.quiet(p); expect(await p.evaluate(() => Math.max(...[...document.querySelectorAll('.s4-app-body, html')].map((e) => e.scrollHeight - e.clientHeight))) > 1000, `${what}, another view scrolls as ever`);
    await p.evaluate(() => S4.app.go(document.querySelector('.s4-app'), 'log')); await p.setViewportSize({ width: 1280, height: 400 }); await Q.quiet(p); r = await look(p); expect(r.page > 0 && r.high > 250, `${what}, a window 400 tall: the page scrolls`, r); await p.context().close();
    p = await page(VIEW(TABLE.replace('ATTR', 'data-fill-view')), { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, win); r = await look(p); await p.evaluate(() => document.querySelectorAll('[data-fill-view]').forEach((e) => e.removeAttribute('data-fill-view'))); await Q.quiet(p); const u = await look(p); r.inner = u.inner = 0; same(r, u, `${what}, on a phone it lays out as if it had not asked`); await p.context().close();
    p = await page(VIEW(`<div class="s4-split" data-fill-view><div class="s4-split-pane" id="l"><div style="block-size: 2000px">List</div></div><div class="s4-split-pane" id="r">${TABLE.replace('ATTR', '')}<div style="block-size: 1500px">Detail</div></div></div>`), {}, win); const q = await p.evaluate(() => ['l', 'r'].map((i) => { const e = document.getElementById(i); return [e.scrollHeight - e.clientHeight > 900, innerHeight - e.getBoundingClientRect().bottom >= 0]; }).concat([Math.max(...[...document.querySelectorAll('.s4-app-body, html')].map((e) => e.scrollHeight - e.clientHeight)) <= 0])); same(q, [[true, true], [true, true], true], `${what}, a split’s two panes scroll each on their own`); await p.context().close();
  }
}

if (want(12)) {
  console.log('12. dense rows, and columns that fit');
  const T = (attrs) => `<div class="s4-table-wrap" data-sticky><table class="s4-table" id="t" ${attrs}><thead><tr><th scope="col" data-check><label class="s4-checkbox"><input type="checkbox" aria-label="All"><span class="s4-checkbox-box"></span></label></th><th scope="col" data-field="name" data-primary aria-sort="none"><button class="s4-table-sort" type="button">Name</button></th><th scope="col" data-field="note" data-edit>Handling Note</th><th scope="col" data-field="place" data-priority="2">Storage Place</th><th scope="col" data-field="state" data-priority="1">State</th><th scope="col" data-field="grams" class="num" data-edit="number">Grams</th><th scope="col" data-field="price" class="num" data-format="currency:USD" data-total="sum">Price</th></tr></thead></table></div>`;
  const page = async (attrs, width, ctx) => { const p = await open({ url: ORIGIN + '/blank', ctx: { viewport: { width, height: 800 }, ...ctx } }); await p.evaluate((html) => { const m = document.querySelector('main'); m.innerHTML = html; S4.init(m); window.rows = Array.from({ length: 900 }, (x, i) => ({ id: i, name: ['Field Pea', 'Borage', 'Perennial Rye Grass'][i % 3] + ' ' + i, note: i === 733 ? 'Keep in the electromagnetically shielded box' : 'Keep dry and turn the sacks once a month', place: 'North shed, shelf ' + i % 9, state: 'In store', grams: i * 7, price: i * 1.31 })); window.t = S4.table(document.getElementById('t'), { cell: { state: (v) => '<span class="s4-status">' + v + '</span>' } }).setRows(rows); }, T(attrs)); await Q.quiet(p); return p; };
  const look = (p) => p.evaluate(() => { const tr = document.querySelector('#t tbody tr[data-n="1"]'), w = document.querySelector('.s4-table-wrap'), h = (e) => e.getBoundingClientRect().height, box = tr.querySelector('.s4-checkbox').getBoundingClientRect(); return { row: h(tr), head: h(document.querySelector('#t thead tr')), box: [box.width, box.height], over: w.scrollWidth - w.clientWidth, shown: t.c.visible().map((c) => c.field).join(), is: Object.fromEntries(t.c.visible().map((c) => [c.field, c.is])), pin: t.c.col('name').pin }; });
  /* a word split over two lines, or cut: each word of every cell drawn is on one line and inside its cell */
  const split = (p) => p.evaluate(() => { const out = []; document.querySelectorAll('#t :is(tbody tr[data-n], thead tr) > :is(td, th)').forEach((td) => { const w = document.createTreeWalker(td, 4), c = td.getBoundingClientRect(); for (let n; (n = w.nextNode());) for (const m of n.nodeValue.matchAll(/\S+/g)) { const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); const q = [...g.getClientRects()]; if (q.length > 1 && q[0].top !== q[q.length - 1].top || q.length && q[0].right > c.right + 1) out.push(m[0]); } }); return [...new Set(out)]; });
  let p = await page('data-dense-rows data-cells', 1280), r = await look(p); expect(Math.abs(r.row - 28) <= 1 && r.head <= 34, 'dense: a row is 28 tall and the header 32', r); expect(r.box[0] >= 24 && r.box[1] >= 24, 'and its checkbox still takes 24 pixels', r.box); if (args.shots) await p.screenshot({ path: join(args.shots, 'dense.png') });
  await p.locator('#t tbody tr[data-n="2"] td').nth(2).click(); await p.keyboard.type('Dry'); await Q.quiet(p); expect(Math.abs((await p.evaluate(() => document.querySelector('#t tbody tr[data-n="2"]').getBoundingClientRect().height)) - 28) <= 1, 'typing in one does not make it taller'); await p.context().close();
  p = await page('data-dense-rows', 1280, { hasTouch: true, isMobile: true }); r = await look(p); expect(r.row >= 48, 'for a finger the rows stay tall', r); await p.context().close();
  p = await page('', 1280); r = await look(p); same([r.row, r.head], [52, 56], 'without data-dense-rows: 52 and 56'); const plain = r.is; await p.context().close();
  for (const dense of ['', ' data-dense-rows']) for (const width of [1280, 900, 760, 640]) {
    p = await page('data-fit-columns data-cells' + dense, width); r = await look(p); const s = await split(p);
    expect(!s.length && r.shown.includes('name') && r.shown.includes('note') && (r.over <= 1 || r.pin === 'start'), `fit${dense}, ${width} wide: ${r.shown.split(',').length} columns, no word split or cut, the naming column in view${r.over > 1 ? ' and pinned' : ''}`, { s, r });
    if (args.shots) await p.screenshot({ path: join(args.shots, `fit${dense.trim()}-${width}.png`) });
    if (width === 760) { await p.evaluate(() => t.reveal(733)); await Q.quiet(p); same(await split(p), [], '  and the longest word of all, far down, is whole too'); }
    await p.context().close();
  }
  /* what is not on screen is said, reached and copied (the coordinator's fit-640.png: two columns gone with no sign of it) */
  for (const attrs of ['data-fit-columns data-cells', 'data-fit-columns data-copy-rows data-copy-range']) {
    const own = attrs.includes('cells'); p = await page(attrs, 640); const more = p.locator('.s4-table-more'), words = () => p.evaluate(() => { const b = document.querySelector('.s4-table-more'); return b && b.checkVisibility() ? b.textContent : null; });
    same(await words(), '2 Columns Hidden', `${own ? 'cells' : 'a table that copies'}: a button under the table says how many columns are not on screen`); if (args.shots && own) await p.screenshot({ path: join(args.shots, 'fit-640.png') });
    await p.evaluate(() => { window.got = null; navigator.clipboard.writeText = (x) => { got = x; return Promise.resolve(); }; navigator.clipboard.write = async (l) => { got = await (await l[0].getType('text/plain')).text(); }; t.select(['1']); }); await Q.quiet(p);
    if (own) await p.evaluate(() => t.copy(true)); else await p.evaluate(() => S4.copy.rows(document.getElementById('t'))); await Q.quiet(p);
    same(await p.evaluate(() => got.trim().split('\t')), ['Borage 1', 'Keep dry and turn the sacks once a month', 'North shed, shelf 1', 'In store', '7', '$1.31'], '  a copied row has every column, the folded ones too');
    await p.evaluate(() => t.clear()); await p.locator('#t tbody tr[data-n="1"] td').nth(1).click(); await Q.quiet(p); await p.locator('#t tbody tr[data-n="1"] td').nth(4).click({ modifiers: ['Shift'] }); const e0 = errs.length; await p.keyboard.press('Control+c'); await p.waitForTimeout(80); const told = await p.evaluate(() => [...document.querySelectorAll('[aria-live], [role="status"], .s4-tooltip')].map((e) => e.textContent).join(' | '));
    expect(/4 cells(?: copied)?, 2 hidden columns left out/i.test(told), '  a copied block says what is hidden inside it', told);
    await p.evaluate(() => { t.sort('grams', 'descending'); t.sort(null); }); await Q.quiet(p); expect(errs.length === e0, '  a sort while a block is picked draws once, not for ever');
    await more.focus(); expect(await p.evaluate(() => document.activeElement.tabIndex === 0), '  the button is a Tab stop'); await p.keyboard.press('Enter'); await p.waitForFunction(() => document.activeElement.matches('.s4-menu-item')); if (args.shots && own) { await p.waitForTimeout(300); await p.screenshot({ path: join(args.shots, 'fit-640-menu.png') }); }
    same(await p.evaluate(() => [...document.querySelectorAll('.s4-menu[data-table-columns] [aria-checked="false"]')].map((x) => x.textContent)), ['Storage PlaceFolded to Fit', 'StateFolded to Fit'], '  it opens the Columns menu, which says which');
    for (let i = 0; i < 9 && !(await p.evaluate(() => document.activeElement.value === 'state')); i++) await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await Q.quiet(p); r = await look(p);
    expect(r.shown.split(',').includes('state') && (r.over <= 1 || r.pin === 'start'), '  a column ticked there comes back, with the naming column in view', r); await p.keyboard.press('Escape'); await Q.quiet(p); expect(await p.evaluate(() => !!document.activeElement.closest('.s4-table-more, #t')), '  and Escape goes back to the button', await p.evaluate(() => document.activeElement.outerHTML.slice(0, 80)));
    await p.setViewportSize({ width: 1500, height: 800 }); await Q.quiet(p); same(await words(), null, '  with room for all it is gone'); await p.context().close();
  }
  p = await page('data-fit-columns', 640); await p.setViewportSize({ width: 1600, height: 800 }); await p.waitForFunction(() => t.c.visible().length === 7).catch(() => {}); await Q.quiet(p); r = await look(p); same([r.shown.split(',').length, r.pin, r.is.note === plain.note], [7, '', true], 'with room again every column is back at its own width, and nothing is pinned'); await p.context().close();
}

if (want(14)) {
  console.log('14. a block through the system clipboard, by the keys alone (no clipboard permission, as in Firefox and Safari)');
  const p = await open(); await p.evaluate(() => document.querySelector('main').insertAdjacentHTML('beforeend', '<textarea id="ta" aria-label="Notes"></textarea>'));
  await p.fill('#ta', 'Ash\tKiln 2\nIron\tKiln 3'); await p.focus('#ta'); await keys(p, 'Control+a', 'Control+c'); await at(p, 0, 'glaze').click(); await keys(p, 'Control+v');
  same(await p.evaluate(() => [0, 1].map((i) => [pieces.rows[i].glaze, pieces.rows[i].kiln])), [['Ash', 'Kiln 2'], ['Iron', 'Kiln 3']], 'Ctrl+V on a cell pastes the block');
  await at(p, 0, 'glaze').click(); await keys(p, 'Shift+ArrowRight', 'Shift+ArrowDown', 'Control+c'); await p.fill('#ta', ''); await p.focus('#ta'); await keys(p, 'Control+v');
  same((await p.inputValue('#ta')).trim(), 'Ash\tKiln 2\nIron\tKiln 3', 'and Ctrl+C on a block copies it'); await p.context().close();
}
if (want(15)) {
  console.log('15. what the last review found');
  const made = async (head, opts, attrs = '', n = 1200, wrap = '') => { const p = await open({ url: ORIGIN + '/blank' }); await p.evaluate(([head, opts, attrs, n, wrap]) => {
    const m = document.querySelector('main'); m.innerHTML = `<div class="s4-table-wrap" style="--s4-table-max-height: 400px" ${wrap}><table class="s4-table" id="t" aria-label="Lots" ${attrs}><thead><tr>${head}</tr></thead></table></div>`; S4.init(m);
    window.w = m.firstElementChild; window.t = S4.table(document.getElementById('t'), opts).setRows(Array.from({ length: n }, (x, i) => ({ id: 'r' + i, name: 'Lot ' + i, place: 'Shelf ' + i % 7, grams: i * 3 })));
    window.state = () => { const a = document.activeElement, tr = a.closest('tr'), v = w.getBoundingClientRect(); return { rows: document.querySelectorAll('#t tbody tr[data-n]').length, at: tr && +tr.dataset.n, index: tr && +tr.getAttribute('aria-rowindex'), tag: a.tagName, order: [...document.querySelectorAll('#t tbody tr[data-n]')].every((x, i, l) => !i || +l[i - 1].dataset.n < +x.dataset.n), blank: [0.25, 0.5, 0.75].some((k) => !document.elementFromPoint(v.left + 60, v.top + v.height * k)?.closest('tr[data-n]')) }; };
    /* where the drawn rows lie, and how long the whole is */
    window.places = () => [[...document.querySelectorAll('#t tbody tr[data-n]')].filter((x) => Math.abs(x.offsetTop - w.scrollTop) < 600).map((x) => x.dataset.n + ':' + x.offsetTop).join(), w.scrollHeight];
  }, [head, opts, attrs, n, wrap]); await Q.quiet(p); return p; };
  const HEAD = '<th scope="col" data-field="name" data-primary>Lot</th><th scope="col" data-field="place">Place</th><th scope="col" data-field="grams" class="s4-num">Grams</th>', CHECK = '<th scope="col" data-check><label class="s4-checkbox"><input type="checkbox" aria-label="All"><span class="s4-checkbox-box"></span></label></th>';
  const to = async (p, y) => { await p.evaluate((y) => { w.scrollTop = y; }, y); await Q.quiet(p); };
  const cell = (p, n, c) => p.locator(`#t tbody tr[data-n="${n}"] > *`).nth(c);
  for (const [what, attrs, kind] of [['rows that are picked', '', 'rows'], ['cells', 'data-cells', 'cells'], ['groups', 'data-group="place"', 'groups']]) {
    let p = await made((kind === 'rows' ? CHECK : '') + HEAD, {}, attrs); await to(p, 5200); const bare = await p.evaluate(() => places()); await to(p, 0);
    await cell(p, 3, 1).click(); await to(p, 5200); let s = await p.evaluate(() => state());
    expect(s.at === 3 && s.index === 5 && s.rows <= 26 && s.order && !s.blank, `${what}: scrolled 100 rows away, the row with the focus is drawn by itself`, s); same(await p.evaluate(() => places()), bare, '  and nothing in view stands anywhere else for it');
    await to(p, 40000); s = await p.evaluate(() => state()); expect(s.at === 3 && s.rows <= 26 && !s.blank, '  700 rows away too (the focus fell to the page)', s);
    await keys(p, 'ArrowDown'); s = await p.evaluate(() => [state().at, document.activeElement.getBoundingClientRect().top - w.getBoundingClientRect().top]); expect(s[0] === 4 && s[1] >= 0 && s[1] < 400, '  the next Arrow goes on from it, and it is in view', s);
    await p.evaluate(() => t.go(600)); await to(p, 0); s = await p.evaluate(() => state()); expect(s.at === 600 && s.rows <= 26 && s.order && !s.blank, '  below the view as well', s);
    await p.context().close();
  }
  { let p = await made('<th scope="col" data-row-expand></th>' + HEAD, {}, ''); await cell(p, 9, 1).click(); await to(p, 9000); await p.evaluate(() => { t.expand('r2'); }); await Q.quiet(p); let s = await p.evaluate(() => state()); expect(s.at === 10 && s.index === 12 && s.rows <= 26, 'a row that opens above it moves its number, not the focus', s); await p.context().close();
    p = await made(HEAD.replace('data-field="place"', 'data-field="place" data-edit'), {}, 'data-cells'); await cell(p, 2, 1).click(); await p.keyboard.type('Top'); await to(p, 15000); s = await p.evaluate(() => [state().at, document.activeElement.value]); same(s, [2, 'Top'], 'a cell being typed in, far away, keeps what was typed'); await keys(p, 'Enter'); same(await p.evaluate(() => t.rows[2].place), 'Top', '  and saves it');
    const e0 = await p.evaluate(() => { const n = state().at; t.block({ id: 'r' + n, field: 'name' }, { id: 'r' + (n + 300), field: 'grams' }); w.scrollTop = 8000; return n; }); await Q.quiet(p); s = await p.evaluate(() => [...document.querySelectorAll('#t tbody tr[data-n]')].filter((x) => +x.dataset.n !== state().at).every((x) => x.querySelectorAll('[data-s4-in]').length === 3)); expect(s, 'a block over 300 rows is marked where it is drawn', e0); await p.context().close(); }
  for (const how of ['the pointer', 'the keyboard']) { const p = await open({ url: ORIGIN + '/templates/data-table.html' }), chip = p.locator('.s4-filter-views .s4-chip').nth(1), at = () => p.evaluate(() => { const a = document.activeElement, c = [...document.querySelectorAll('.s4-filter-views .s4-chip')]; return [c.indexOf(a), a.getAttribute('aria-pressed')]; });
    const press = async () => { if (how === 'the pointer') await chip.click(); else await p.keyboard.press('Space'); await Q.quiet(p); return at(); }; if (how !== 'the pointer') await chip.focus();
    same([await press(), await press()], [[1, 'true'], [1, 'false']], `a saved view’s chip pressed on and off with ${how} keeps the focus`); await p.context().close(); }
  { const p = await open({ url: ORIGIN + '/components/filter/filter.html' }); await p.locator('[data-filter-panel]').first().click(); await Q.quiet(p);
    const look = () => p.evaluate(() => { const a = document.activeElement, el = [...document.querySelectorAll('.s4-filter')].find((x) => x._s4filter.facetsEl), f = el._s4filter; window.f = f; const at = [...document.querySelectorAll('.s4-filter-facets input[type="checkbox"]')]; const wrong = [...document.querySelectorAll('.s4-filter-options')].some((ul) => { const field = ul.closest('[data-facet]').dataset.facet, rows = f.rows().filter((r) => f.matchesQ(r) && f.test(r, field)); return [...ul.querySelectorAll('input')].some((x) => { const n = rows.filter((r) => String(r[field]) === x.value).length, l = x.closest('label'), on = (f.state.f[field] || []).includes(x.value); return +l.querySelector('.s4-filter-option-count').textContent.replace(/\D/g, '') !== n || l.hasAttribute('data-zero') !== (!n && !on) || x.checked !== on; }); }); return { box: at.indexOf(a), same: a === window.was, tag: a.tagName, wrong, open: !!a.closest('dialog[open]') }; });
    await p.evaluate(() => { const b = document.querySelectorAll('.s4-filter-facets input[type="checkbox"]'); b[0].closest('label').click(); window.was = b[0]; b[0].focus(); }); await Q.quiet(p); await look();
    await p.evaluate(() => { window.n = 0; const c = f.counts; f.counts = function () { n++; return c.call(f); }; }); await p.locator('.s4-filter-facets label').nth(1).click(); await p.evaluate(() => { window.was = document.querySelectorAll('.s4-filter-facets input[type="checkbox"]')[1]; }); await Q.quiet(p); let s = await look();
    expect(s.box === 1 && s.same && !s.wrong, 'a choice ticked in the filter’s panel keeps the focus, and every count is right', s); same(await p.evaluate(() => n), 1, '  the counts are written once, not twice');
    await p.keyboard.press('Space'); await Q.quiet(p); const off = await p.evaluate(() => document.activeElement.checked); await p.keyboard.press('Space'); await Q.quiet(p); s = await look(); expect(s.box === 1 && !s.wrong && off === false && await p.evaluate(() => document.activeElement.checked === true), '  Space twice in a row takes it off and puts it back', [s, off]);
    await p.evaluate(() => { const t = f.target, v = document.activeElement.value, d = document.activeElement.closest('[data-facet]').dataset.facet; window.v = v; t.setRows(t.rows.concat([Object.assign({}, t.rows[0], { [t.idKey]: 'new', [d]: '000 New' })])); }); await Q.quiet(p); s = await look(); expect(s.tag === 'INPUT' && !s.wrong && await p.evaluate(() => document.activeElement.value === v), '  a new choice comes in above it: the focus stays on the same words', s);
    await p.keyboard.press('Escape'); await Q.quiet(p); expect(await p.evaluate(() => !document.querySelector('dialog[open]') && document.activeElement !== document.body), '  and Escape still closes the panel', await look()); await p.context().close(); }
  { const H3 = '<th scope="col" data-field="vendor" data-primary>Vendor</th><th scope="col" data-field="no" class="s4-num">No.</th><th scope="col" data-field="memo">Memo</th><th scope="col" data-field="amount" class="s4-num" data-format="currency:USD" data-priority="2">Amount</th>', got = {};
    for (const when of ['at once', 'once Orion is ready', 'empty first', 'dragged first', 'in markup']) {
      const p = await open({ url: ORIGIN + '/blank' }); got[when] = await p.evaluate(async ([head, when]) => {
        await Promise.all([...document.fonts].map((f) => f.load().catch(() => {}))); const m = document.querySelector('main'), frames = async () => { for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame); }, rows = Array.from({ length: 60 }, (x, i) => ({ id: i, vendor: 'Vendor ' + i, no: i, memo: 'Paid by bank transfer, second reminder', amount: i * 31 }));
        m.innerHTML = `<div class="s4-table-wrap" style="inline-size: 900px; block-size: 400px"><table class="s4-table" id="t" data-resizable aria-label="Bills"><thead><tr>${head}</tr></thead></table></div>`; const el = document.getElementById('t'); S4.init(m);
        if (when !== 'at once') await frames();
        if (when === 'dragged first') S4.tableColumns(el).width('no', 210);
        if (when === 'in markup') { el.insertAdjacentHTML('beforeend', '<tbody>' + rows.map((r) => `<tr><td>${r.vendor}</td><td>${r.no}</td><td>${r.memo}</td><td>$${r.amount}.00</td></tr>`).join('') + '</tbody>'); await frames(); }
        else { const t = S4.table(el, {}); if (when === 'empty first') { t.setRows([]); await frames(); } t.setRows(rows); await frames(); if (when === 'dragged first') { t.setRows(rows.slice(5)); await frames(); } }
        return [...el.tHead.rows[0].cells].map((c) => c.offsetWidth);
      }, [H3, when]); await p.context().close(); }
    const a = got['at once']; expect(a[3] > 80 && a[1] < 140, 'a resizable table’s first widths come from its rows, no column folded away', got); same([got['once Orion is ready'], got['empty first']], [a, a], '  the same when S4.table() is called once Orion is ready, and when the rows come later (they came from the empty header)');
    expect(got['dragged first'][1] === 210 && got['dragged first'][2] === a[2] && got['dragged first'][3] === a[3], '  a width the person dragged before the rows came stays', got); expect(got['in markup'][2] > 300 && got['in markup'][1] < 200, '  and rows written as markup later give theirs', got); }
  { const p = await open({ url: ORIGIN + '/blank' }); await p.evaluate(async () => { const m = document.querySelector('main'); m.innerHTML = '<div class="s4-table-wrap"><table class="s4-table" id="t" data-row-menu="#rm" aria-label="Bills"><thead><tr><th scope="col" data-check><input type="checkbox" aria-label="All"></th><th scope="col" data-field="vendor" data-primary>Vendor</th><th scope="col" data-field="site">Site</th><th scope="col" data-field="memo" data-edit>Memo</th><th scope="col" data-row-actions></th></tr></thead></table></div><div class="s4-menu" id="rm" popover role="menu" aria-label="Bill"><button class="s4-menu-item" type="button" value="pay">Pay</button><button class="s4-menu-item" type="button" value="void">Void</button></div>'; S4.init(m);
      const t = S4.table(document.getElementById('t'), { cell: { site: (v) => '<a href="#x">' + v + '</a>' } }); window.t = t; window.acts = []; window.own = []; t.table.addEventListener('s4-row-action', (e) => acts.push([e.detail.action, e.detail.id])); document.addEventListener('contextmenu', (e) => own.push(!e.defaultPrevented)); t.setRows(Array.from({ length: 30 }, (x, i) => ({ id: 'b' + i, vendor: 'Vendor ' + i, site: 'Site ' + i, memo: 'Memo ' + i }))); });
    await Q.quiet(p); const cell = (n, c) => p.locator(`#t tbody tr[data-n="${n}"] td`).nth(c), menu = () => p.evaluate(() => { const m = document.getElementById('rm'), r = m.getBoundingClientRect(), o = own.pop(); return { open: m.matches(':popover-open') && !m._s4closing, x: r.left, y: r.top, browser: o, picked: t.selection().length, tag: document.activeElement.tagName, n: +(document.activeElement.closest('tr') || { dataset: {} }).dataset.n }; });
    const shut = async () => { await p.keyboard.press('Escape'); await Q.quiet(p); };
    const box = await cell(3, 1).boundingBox(); await p.mouse.click(box.x + 20, box.y + 12, { button: 'right' }); await Q.quiet(p); let s = await menu(); expect(s.open && s.browser === false && Math.abs(s.x - box.x - 20) < 24 && Math.abs(s.y - box.y - 12) < 24 && !s.picked, 'a right-click on a row opens its menu at the pointer, and picks nothing', [s, box]);
    await p.locator('#rm [value="void"]').click(); await Q.quiet(p); same(await p.evaluate(() => acts), [['void', 'b3']], '  what is chosen is about that row');
    await cell(5, 1).click({ button: 'right' }); await Q.quiet(p); await shut(); s = await menu(); expect(!s.open && s.tag === 'TR' && s.n === 5, '  Escape closes it and the focus is on the row', s);
    await p.locator('#t tbody tr[data-n="6"] .s4-table-row-menu').click(); await Q.quiet(p); await p.locator('#rm [value="pay"]').click(); await Q.quiet(p); same(await p.evaluate(() => acts[1]), ['pay', 'b6'], '  the row’s own button still does the same');
    await p.locator('#t tbody tr[data-n="2"] a').click({ button: 'right' }); await Q.quiet(p); s = await menu(); expect(!s.open && s.browser, '  over a link the browser’s own menu stays', s); await shut();
    await p.locator('#t tbody tr[data-n="2"] .s4-table-input').click({ button: 'right' }); await Q.quiet(p); s = await menu(); expect(!s.open && s.browser, '  and in a field', s); await shut();
    await p.evaluate(() => { const c = document.querySelector('#t tbody tr[data-n="4"] td:nth-child(2)'), r = document.createRange(); r.selectNodeContents(c); getSelection().removeAllRanges(); getSelection().addRange(r); }); await p.evaluate(() => { const c = document.querySelector('#t tbody tr[data-n="4"] td:nth-child(2)'), r = c.getBoundingClientRect(), at = { bubbles: true, cancelable: true, clientX: r.left + 24, clientY: r.top + 12, button: 2 }; c.dispatchEvent(new PointerEvent('pointerdown', Object.assign({ pointerType: 'mouse' }, at))); c.dispatchEvent(new MouseEvent('contextmenu', at)); }); await Q.quiet(p); s = await menu(); expect(!s.open && s.browser, '  and over text that was selected', s);
    await p.evaluate(() => { getSelection().removeAllRanges(); const c = document.querySelector('#t tbody tr[data-n="4"] td:nth-child(2)'), r = c.getBoundingClientRect(), at = { bubbles: true, cancelable: true, clientX: r.left + 24, clientY: r.top + 12 }; c.dispatchEvent(new PointerEvent('pointerdown', Object.assign({ pointerType: 'touch' }, at))); c.dispatchEvent(new MouseEvent('contextmenu', at)); }); await Q.quiet(p); s = await menu(); expect(!s.open && s.browser, '  a finger held on a row keeps what it did', s);
    /* the focus outlives new rows */
    await p.evaluate(() => { t.go(9); const r = t.rows.slice(); r.unshift({ id: 'new', vendor: 'New', site: 'x', memo: 'y' }); t.setRows(r); }); await Q.quiet(p); s = await menu(); expect(s.tag === 'TR' && s.n === 10, 'rows set again leave the focus on the same row', s);
    await p.evaluate(() => { t.setRows(t.rows.filter((r) => r.id !== 'b9')); }); await Q.quiet(p); s = await menu(); expect(s.tag === 'TR' && s.n === 10, '  and on the one in its place when it is gone', s); await p.context().close(); }

  { const rows = (tag) => ['', 'aria-selected="true"', 'aria-selected="true" aria-current="true"', 'aria-current="true"'].map(tag).join(''), p = await open({ url: ORIGIN + '/blank', w: 1100 });
    await p.evaluate((h) => { const m = document.querySelector('main'); m.innerHTML = h; S4.init(m); }, `<div class="s4-app"><div class="s4-split"><div class="s4-split-pane"><div class="s4-table-wrap"><table class="s4-table" aria-label="Bills" aria-multiselectable="true"><thead><tr><th data-check>Pick</th><th>Vendor</th></tr></thead><tbody>${rows((a) => `<tr tabindex="0" data-split-open ${a}><td data-check><input type="checkbox" aria-label="Pick" ${/selected/.test(a) ? 'checked' : ''}></td><td>A</td></tr>`)}</tbody></table></div><ul class="s4-list" role="listbox" aria-label="Several" aria-multiselectable="true">${rows((a) => `<li role="none"><div class="s4-list-item" role="option" data-split-open ${a}><span class="s4-list-content"><span class="s4-list-headline">A</span></span></div></li>`)}</ul><ul class="s4-list" role="listbox" aria-label="One" id="one"><li role="none"><div class="s4-list-item" role="option" data-split-open aria-selected="true"><span class="s4-list-content"><span class="s4-list-headline">A</span></span></div></li></ul></div><div class="s4-split-pane"><p>The detail</p></div></div></div>`);
    const look = () => p.evaluate(() => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), lum = (e) => { const own = getComputedStyle(e), up = []; for (let x = e; x; x = x.parentElement) up.unshift(getComputedStyle(x).backgroundColor); up.forEach((f) => { c.fillStyle = f; c.fillRect(0, 0, 1, 1); }); const L = () => { const d = [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2]; }; const bg = L(); c.fillStyle = own.color; c.fillRect(0, 0, 1, 1); return [bg, L()]; }, k = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      const group = (q) => { const l = [...document.querySelectorAll(q)].map(lum); return { pickFromPlain: +k(l[0][0], l[1][0]).toFixed(2), openFromPick: +k(l[1][0], l[2][0]).toFixed(2), both: l[2][0] === l[3][0], words: +Math.min(...l.map((x) => k(x[0], x[1]))).toFixed(2), open: l[2][0] }; }, t = group('tbody tr'), m = group('[aria-label="Several"] .s4-list-item'); return { t, m, one: lum(document.querySelector('#one .s4-list-item'))[0] === m.open }; });
    for (const [name, mode, seed] of [['light', 'light', ''], ['dark', 'dark', ''], ['light, seeded', 'light', '#2f6fde'], ['dark, seeded', 'dark', '#2f6fde']]) { await p.emulateMedia({ colorScheme: mode }); await p.evaluate((c) => c && S4.theme({ seed: c }), seed); await Q.quiet(p); const s = await look(); expect([s.t, s.m].every((g) => g.pickFromPlain >= 1.8 && g.openFromPick >= 1.8 && g.both && g.words >= 4.5) && s.one, `rows picked beside a detail are quieter than the open one, in a table and a list, and one pick alone is the open row (${name})`, s); }
    await p.context().close(); }

  for (const [w, h] of [[1280, 800], [390, 844], [1280, 300]]) { const p = await open({ url: ORIGIN + '/blank' }); await p.setViewportSize({ width: w, height: h }); const s = await p.evaluate(async () => { const m = document.querySelector('main'); m.innerHTML = '<div class="s4-app"><div class="s4-app-body"><div class="s4-content"><div class="s4-workspace" aria-label="Desk"><section class="s4-workspace-pane" data-pane="bills" data-title="Bills" data-fill-view><div class="s4-row"><button class="s4-button" type="button">Import</button></div><div class="s4-table-wrap" data-fill-view><table class="s4-table" aria-label="Bills"><thead><tr><th scope="col" data-field="vendor" data-primary>Vendor</th><th scope="col" data-field="amount" class="s4-num">Amount</th></tr></thead></table></div></section></div></div></div></div>'; S4.init(m); S4.table(m.querySelector('table'), {}).setRows(Array.from({ length: 400 }, (x, i) => ({ id: i, vendor: 'Vendor ' + i, amount: i }))); for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame);
      const P = m.querySelector('.s4-workspace-pane'), W = m.querySelector('.s4-table-wrap'), H = W.nextElementSibling.getBoundingClientRect(), a = P.getBoundingClientRect(), b = W.getBoundingClientRect(); return { left: Math.round(a.bottom - Math.max(b.bottom, H.height ? H.bottom : 0)), table: Math.round(b.height), paneScrolls: P.scrollHeight > P.clientHeight + 1, drawn: W.querySelectorAll('tr[data-n]').length, tableScrolls: W.scrollHeight > W.clientHeight }; });
    if (h < 400) expect(s.table >= 190 && s.paneScrolls, 'in a pane too low for it, the table keeps a few rows and the pane scrolls', s); else expect(s.left >= 0 && s.left <= 24 && !s.paneScrolls && s.tableScrolls && s.drawn < 40, `a table with data-fill-view fills its workspace pane (${w})`, s); await p.context().close(); }

  { const p = await open({ url: ORIGIN + '/blank' }); const s = await p.evaluate(async () => { const m = document.querySelector('main'), out = {}; for (const a of ['', 'data-dense-rows', 'data-dense-rows data-resizable']) { m.innerHTML = `<div class="s4-table-wrap"><table class="s4-table" ${a} aria-label="Goods"><thead><tr><th scope="col" data-field="id" data-primary>Id</th><th scope="col" data-field="g" data-edit>Goods</th><th scope="col" data-field="n" class="s4-num" data-edit="number">Tonnes</th></tr></thead></table></div>`; S4.init(m); const t = m.querySelector('table'); S4.table(t, {}).setRows([{ id: 'A 1', g: 'Clay Slurry, Refined Grade', n: 1200 }]); for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
        const at = (e, end) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return Math.round(end ? r.right - parseFloat(c.paddingRight) : r.left + parseFloat(c.paddingLeft)); }, h = t.tHead.rows[0].cells, f = t.querySelectorAll('tbody input'); out[a || 'plain'] = [at(f[0]) - at(h[1]), at(f[1], 1) - at(h[2], 1), f[0].scrollWidth - f[0].clientWidth]; } return out; });
    expect(Object.values(s).every((x) => x.every((v) => v === 0)), 'what is typed into stands in line with its header, dense rows too, and is not cut', s); await p.context().close(); }
}

if (want(13)) {
  console.log('13. the table’s one list of methods, options and events');
  const { tableProblems, tableDocs, treeReader } = await import('../scripts/api.mjs'), r = treeReader(), README = r.read('components/table/README.md');
  const bent = (from, to) => { expect(README.includes(from), `(the list has ${from})`); return tableProblems({ ...r, read: (p) => (p === 'components/table/README.md' ? README.replace(from, to) : r.read(p)) }); };
  expect(tableDocs(README).length > 40, 'the list is read', tableDocs(README).length); same(tableProblems(r), [], 'and says what the code has, all of it');
  expect(bent('`redraw()`', '`redrawn()`').length === 2, 'a method under another name is found both ways'); expect(bent('| `parse:` |', '| parse |').length === 1, 'so is an option that is left out'); expect(bent('`s4-change` `resize`', '`s4-change` `sized`').length === 2, 'and an event');
}

if (errs.length) { expect(false, 'no errors on the pages', errs.slice(0, 4)); }
await browser.close(); server.close();
console.log(fails ? `\n${fails} failed` : '\nThe working table: all good');
process.exit(fails ? 1 : 0);
