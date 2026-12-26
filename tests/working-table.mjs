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
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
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

const browser = await pw.chromium.launch();
const errs = [];
async function open(o = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', ...o.ctx });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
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

if (errs.length) { expect(false, 'no errors on the pages', errs.slice(0, 4)); }
await browser.close(); server.close();
console.log(fails ? `\n${fails} failed` : '\nThe working table: all good');
process.exit(fails ? 1 : 0);
