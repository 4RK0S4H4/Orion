#!/usr/bin/env node
/* Orion copy test (decision 0099). In Chromium, on a local server with the clipboard allowed:
   1. S4.copy.toTSV and S4.copy.toHTML escape as Excel does (tabs, line breaks and quotes quoted, quotes doubled; HTML
      escaped, a line break inside a cell a <br>);
   2. a copy box, a field's Copy, Copy All in each format (and the format menu), a table cell, a drag range, a keyboard range
      and the selected rows reach the clipboard, rows and ranges as text/plain TSV and a text/html table;
   2b. the range is one rounded shape over exactly its cells (no row line across it), a cell's flash and ring are rounded,
      a copied range and copied rows flash as rounded shapes (owner, 2026-12-14);
   3. the table opt-in is off by default: on the table reference page (no data-copy-* anywhere) no cell takes focus, a click
      on a row still selects it, Ctrl+C is the browser's own, and the copy pack wires and draws nothing.
   Usage: node tests/copy.mjs */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = createServer((req, res) => {
  const file = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;
let fails = 0;
const expect = (ok, what, got) => { console.log(`  ${ok ? 'ok' : 'FAIL'}  ${what}${ok ? '' : '  got: ' + JSON.stringify(got).slice(0, 300)}`); if (!ok) fails++; };

const browser = await pw.chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const clip = () => p.evaluate(async () => { const out = {}; for (const it of await navigator.clipboard.read()) for (const t of it.types) out[t] = await (await it.getType(t)).text(); return out; });
const settle = () => p.waitForTimeout(150);

console.log('1. TSV and HTML escaping');
await p.goto(ORIGIN + '/components/copy/copy.html'); await p.waitForTimeout(400);
const esc = await p.evaluate(() => ({
  tsv: S4.copy.toTSV([['a', 'b\tc', 'say "hi"'], ['line\nbreak', '', null], ['=1+1', ' x ', '42']]),
  html: S4.copy.toHTML([['<b>&</b>', 'two\nlines', '"q"']]),
}));
expect(esc.tsv === 'a\t"b\tc"\t"say ""hi"""\n"line\nbreak"\t\t\n=1+1\t x \t42', 'TSV quotes a cell with a tab, a line break or a quote, doubles quotes, keeps the rest as is', esc.tsv);
expect(esc.html === '<table><tbody><tr><td>&lt;b&gt;&amp;&lt;/b&gt;</td><td>two<br>lines</td><td>&quot;q&quot;</td></tr></tbody></table>', 'HTML escapes &, <, >, " and turns a line break into <br>', esc.html);

console.log('2. what reaches the clipboard');
await p.click('#shipment .s4-copy >> nth=0'); await settle();
expect((await clip())['text/plain'] === 'A-20418-77', 'a copy box copies its value');
await p.focus('#shipment .s4-copy >> nth=1'); await p.keyboard.press('Control+c'); await settle();
expect((await clip())['text/plain'] === 'https://track.example.com/1Z4F9W820311842296', 'Ctrl+C on a focused box copies it');
const hiddenAtFirst = await p.evaluate(() => { const b = document.querySelector('#cp-rma').parentNode.querySelector('.s4-copy-field'); return b.hasAttribute('data-s4-empty') && b.tabIndex === -1 && b.getAttribute('aria-hidden') === 'true'; });
const w0 = await p.evaluate(() => document.querySelector('#cp-rma').getBoundingClientRect().width);
await p.fill('#cp-rma', 'RMA-77');
const w1 = await p.evaluate(() => document.querySelector('#cp-rma').getBoundingClientRect().width);
expect(hiddenAtFirst && w0 === w1, 'a field\'s Copy is out of reach while empty and keeps its place (the input does not change width)', { hiddenAtFirst, w0, w1 });
await p.click('#cp-rma ~ .s4-copy-field'); await settle();
expect((await clip())['text/plain'] === 'RMA-77', 'a field\'s Copy copies what was typed');
await p.click('[data-copy-all="#details"][data-copy-format="labels"]'); await settle();
expect((await clip())['text/plain'] === 'Customer: Dana Whitfield\nSKU: WB-1042-BLK-L\nReason: Damaged in transit', 'Copy All, data-copy-format="labels"');
await p.click('[data-copy-all="#batch"]'); await settle();
expect((await clip())['text/plain'].split('\n').length === 4, 'Copy All of a batch: one per line (the default)');
await p.click('[data-copy-formats]'); await p.waitForTimeout(400); await p.click('.s4-menu-item[data-value="row"]'); await p.waitForTimeout(250);
const row = await clip();
expect(row['text/plain'] === 'Dana Whitfield\tWB-1042-BLK-L\tDamaged in transit' && /<td>WB-1042-BLK-L<\/td>/.test(row['text/html'] || ''), 'the format menu (opt-in): One Spreadsheet Row goes as TSV and an HTML table', row);
await p.click('#orders tbody tr:nth-child(2) td:nth-child(3)'); await settle();
const cellFlash = await p.evaluate(() => { const td = document.querySelector('#orders tbody tr:nth-child(2) td:nth-child(3)'), a = getComputedStyle(td, '::after'); return { flash: td.hasAttribute('data-s4-flash'), radius: parseFloat(a.borderTopLeftRadius), inset: parseFloat(a.top) }; });
expect(cellFlash.radius > 0 && cellFlash.inset > 0, 'a copied cell\'s flash is a rounded layer inset in the cell', cellFlash);
const cell = await clip(), picked = await p.evaluate(() => document.querySelectorAll('#orders tbody input:checked').length);
expect(cell['text/plain'] === 'TS-2210-NVY-M' && picked === 0, 'a click on a cell copies it and selects no row', { cell, picked });
const a = await p.locator('#orders tbody tr:nth-child(1) td:nth-child(2)').boundingBox(), z = await p.locator('#orders tbody tr:nth-child(3) td:nth-child(4)').boundingBox();
await p.mouse.move(a.x + 10, a.y + 10); await p.mouse.down(); await p.mouse.move(a.x + 40, a.y + 20, { steps: 3 }); await p.mouse.move(z.x + 10, z.y + 10, { steps: 5 }); await p.mouse.up();
await p.keyboard.press('Control+c'); await settle();
const rng = await clip();
expect(rng['text/plain'] === 'A-20431\tWB-1042-BLK-L\t2\nA-20432\tTS-2210-NVY-M\t1\nA-20433\tCP-0081-GRN\t4' && (rng['text/html'] || '').split('<tr>').length === 4, 'a drag across cells, then Ctrl+C: the rectangle as TSV and an HTML table', rng);
await p.locator('#orders tbody tr:nth-child(4) td:nth-child(2)').click(); await p.keyboard.press('Shift+ArrowRight'); await p.keyboard.press('Shift+ArrowDown'); await p.keyboard.press('Control+c'); await settle();
expect((await clip())['text/plain'] === 'A-20434\tBK-7730-BRN\nA-20435\tWB-1042-RED-S', 'Shift with the arrows, then Ctrl+C: the keyboard range');
await p.mouse.move(1, 1); await p.waitForTimeout(250);   /* off the rows, so no row's hover band is read */
const drawn = await p.evaluate(() => { const bg = (q) => getComputedStyle(document.querySelector(q)).backgroundColor, clear = bg('#orders tbody tr:nth-child(1) td:nth-child(2)');
  return { clear, range: [4, 5].map((r) => bg('#orders tbody tr:nth-child(' + r + ') td:nth-child(3)')) }; });
expect(drawn.range.every((c) => c === drawn.clear), 'a range paints no square fill on its cells (the shape is drawn over them)', drawn);
/* the range is one rounded shape covering exactly the selected cells' rectangle (owner, 2026-12-14) */
await p.keyboard.press('Shift+ArrowRight'); await p.waitForTimeout(250);   /* 2 rows by 3 columns */
const shape = await p.evaluate(() => {
  const on = [...document.querySelectorAll('.s4-copy-shape[data-s4-on]')], cells = [...document.querySelectorAll('#orders td[data-s4-in-range]')];
  const r = cells.map((td) => td.getBoundingClientRect()), b = on[0] && on[0].getBoundingClientRect(), a = on[0] && getComputedStyle(on[0], '::after');
  const want = { l: Math.min(...r.map((x) => x.left)), t: Math.min(...r.map((x) => x.top)), r: Math.max(...r.map((x) => x.right)), b: Math.max(...r.map((x) => x.bottom)) };
  const fill = a && a.backgroundColor;
  return { shapes: on.length, cells: cells.length, near: !!b && Math.abs(b.left - want.l) < 1 && Math.abs(b.top - want.t) < 1 && Math.abs(b.right - want.r) < 1 && Math.abs(b.bottom - want.b) < 1,
    radius: a ? parseFloat(a.borderTopLeftRadius) : 0, fill, inside: a ? parseFloat(a.top) > 0 : false,
    seams: cells.filter((td) => td.parentNode.previousElementSibling && td.parentNode.previousElementSibling.querySelector('[data-s4-in-range]')).map((td) => getComputedStyle(td).borderTopColor) };
});
expect(shape.shapes === 1 && shape.cells === 6 && shape.near && shape.radius > 0 && shape.inside && !/, 0\)$|transparent/.test(shape.fill) && shape.seams.every((c) => /, 0\)$|transparent/.test(c)),
  'a range is one rounded, filled shape over exactly its cells\' rectangle, inside the grid lines, with no row line across it', shape);
const ring = await p.evaluate(() => { const a = document.activeElement, s = getComputedStyle(a); const f = getComputedStyle(a, '::after'); return { cell: a.tagName, outline: s.outlineStyle, ring: f.outlineStyle, w: parseFloat(f.outlineWidth), radius: parseFloat(f.borderTopLeftRadius) }; });
expect(ring.cell === 'TD' && ring.outline === 'none' && ring.ring === 'solid' && ring.w > 0 && ring.radius > 0, 'the keyboard\'s ring on a cell is rounded (its layer\'s outline), never the cell\'s square outline', ring);
await p.keyboard.press('Control+c'); await p.waitForTimeout(40);
const blink = await p.evaluate(() => { const f = document.querySelector('.s4-copy-shape[data-s4-flash]'); return f ? { radius: parseFloat(getComputedStyle(f, '::after').borderTopLeftRadius) } : null; });
expect(!!blink && blink.radius > 0, 'a copied range flashes as one rounded shape', blink);
await settle();
await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
const before = await p.evaluate(() => document.querySelector('[data-copy-selection]').hidden);
await p.click('#orders tbody tr:nth-child(1) .s4-checkbox'); await p.click('#orders tbody tr:nth-child(3) .s4-checkbox');
const after = await p.evaluate(() => document.querySelector('[data-copy-selection]').hidden);
await p.click('[data-copy-selection]'); await p.waitForTimeout(40);
const rowFlash = await p.evaluate(() => [...document.querySelectorAll('.s4-copy-shape[data-s4-flash]')].map((f) => ({ h: f.getBoundingClientRect().height, radius: parseFloat(getComputedStyle(f, '::after').borderTopLeftRadius) })));
expect(rowFlash.length === 2 && rowFlash.every((f) => f.radius > 0), 'copied rows flash as rounded shapes, one per run of touching rows (rows 1 and 3: two)', rowFlash);
await settle();
const rows = await clip();
expect(before && !after && rows['text/plain'] === 'A-20431\tWB-1042-BLK-L\t2\tli.mendez@example.com\tAustin, TX\nA-20433\tCP-0081-GRN\t4\tmia.tanaka@example.com\tSeattle, WA', 'Copy Selected shows while rows are ticked and copies them', { before, after, rows });
expect(!errs.length, 'no page errors on the copy reference page', errs);

console.log('3. off by default (the table reference page has no data-copy-*)');
errs.length = 0;
await p.goto(ORIGIN + '/components/table/table.html'); await p.waitForTimeout(500);
const off = await p.evaluate(() => ({
  attrs: document.querySelectorAll('[data-copy-cells], [data-copy-range], [data-copy-rows]').length,
  wired: [...document.querySelectorAll('table.s4-table')].filter((t) => t._s4copy || t.dataset.s4copy).length,
  cellStops: document.querySelectorAll('table.s4-table tbody td[tabindex]:not([data-edit])').length,
  desc: [...document.querySelectorAll('table.s4-table')].filter((t) => /copies/.test(t.getAttribute('aria-description') || '')).length,
  shapes: document.querySelectorAll('.s4-copy-shape').length,
}));
expect(off.attrs === 0 && off.wired === 0 && off.cellStops === 0 && off.desc === 0 && off.shapes === 0, 'no table is wired, no cell takes focus, no description mentions copying, no copy shape is drawn', off);
await p.evaluate(() => { const t = [...document.querySelectorAll('table.s4-table')].find((x) => !x._s4data && x.querySelector('thead [data-check]') && x.getClientRects().length); if (t) t.setAttribute('data-copy-test', ''); });
const multi = p.locator('table[data-copy-test]');
expect(await multi.count() === 1, 'the table reference page has a static table that selects several');
if (await multi.count()) {
  await p.evaluate(() => navigator.clipboard.writeText('untouched'));
  const cellEl = multi.locator('tbody tr').first().locator('td:not([data-check])').last(); await cellEl.scrollIntoViewIfNeeded();
  await cellEl.click(); await settle();
  const sel = await multi.evaluate((t) => t.querySelectorAll('tbody tr[aria-selected="true"]').length);
  expect(sel === 1 && (await clip())['text/plain'] === 'untouched', 'a click on a row of a static table still selects it and copies nothing', sel);
  const still = await p.evaluate(() => ({ shapes: document.querySelectorAll('.s4-copy-shape').length, after: [...document.querySelectorAll('table.s4-table tbody td')].filter((td) => getComputedStyle(td, '::after').content !== 'none' && !td.parentNode.matches(':focus-visible')).length }));
  expect(still.shapes === 0 && still.after === 0, 'after a click, a default table still has no copy shape and no cell layer', still);
}
expect(!errs.length, 'no page errors on the table reference page', errs);

await browser.close(); server.close();
console.log(fails ? `\n${fails} failed` : '\nCopy: all passed');
process.exit(fails ? 1 : 0);
