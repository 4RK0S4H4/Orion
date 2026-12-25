#!/usr/bin/env node
/* Orion copy test (decision 0099). In Chromium, on a local server with the clipboard allowed:
   1. S4.copy.toTSV and S4.copy.toHTML escape as Excel does (tabs, line breaks and quotes quoted, quotes doubled; HTML
      escaped, a line break inside a cell a <br>);
   2. a copy box, a field's Copy, Copy All in each format (and the format menu), a table cell, a drag range, a keyboard range
      and the selected rows reach the clipboard, rows and ranges as text/plain TSV and a text/html table;
   2b. the range is one rounded shape over exactly its cells (no row line across it), a cell's flash and ring are rounded,
      a copied range and copied rows flash as rounded shapes (owner, 2026-12-14);
   2c. in a table that copies cells the row draws no hover (the cell does), nothing hovers mid-drag, and a copy fills what went
      in a stronger neutral (on-surface at 18%, no hue) with a Copied pill (the tooltip) that says "Copied", "Copied 9 Cells" or "Copied 2 Rows", one at
      a time, inside the viewport, gone after about 1.5s (owner, 2026-12-14);
   3. the table opt-in is off by default: on the table reference page (no data-copy-* anywhere) no cell takes focus, a click
      on a row still selects it (and its row still hovers), Ctrl+C is the browser's own, and the copy pack wires and draws nothing.
   4. one table, not two kinds: on the table reference page with data-copy-cells and data-copy-range turned on for every
      table, sorting, filtering, S4.table's 10,000 virtual rows (Ctrl+A then Ctrl+C copies rows that are not drawn), the
      checkbox, Shift and Ctrl selection, the selection bar, cells that edit, the row menu, a density dial and right-to-left
      all still work.
   Usage: node tests/copy.mjs */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import * as Q from '../skill/orion/scripts/quiet.mjs';   /* waits on the page's own state, not fixed sleeps (issue #30) */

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
const settle = () => Q.quiet(p);   /* was a fixed 150ms (issue #30) */

console.log('1. TSV and HTML escaping');
await Q.arm(p); await p.goto(ORIGIN + '/components/copy/copy.html'); await Q.ready(p);
const esc = await p.evaluate(() => ({
  tsv: S4.copy.toTSV([['a', 'b\tc', 'say "hi"'], ['line\nbreak', '', null], ['=1+1', ' x ', '42']]),
  html: S4.copy.toHTML([['<b>&</b>', 'two\nlines', '"q"']]),
}));
expect(esc.tsv === 'a\t"b\tc"\t"say ""hi"""\n"line\nbreak"\t\t\n=1+1\t x \t42', 'TSV quotes a cell with a tab, a line break or a quote, doubles quotes, keeps the rest as is', esc.tsv);
expect(esc.html === '<table><tbody><tr><td>&lt;b&gt;&amp;&lt;/b&gt;</td><td>two<br>lines</td><td>&quot;q&quot;</td></tr></tbody></table>', 'HTML escapes &, <, >, " and turns a line break into <br>', esc.html);

console.log('1b. a long value breaks between its parts, never inside a sign that HTML escapes (GitHub #58)');
{
  const vals = ['Halden & Son Inv. HF-12345678', 'a<b>c-12345678&copy=1234567890', "\"Q&A\"-1234567890#it's-12345678901", 'tag#1234567890&&next=<1234567890>', '\u{1F9FE}-1234567890\u{1F469}\u200D\u{1F4BB}/1234567890', 'https://x.example/a_b?c=d&e=f#1234567890'];
  const got = await p.evaluate(async (vals) => {
    const host = document.body.appendChild(document.createElement('div')); host.id = 'esc58';
    host.innerHTML = vals.map(() => '<button class="s4-copy" type="button"><span class="s4-copy-label">Value</span><span class="s4-copy-value"></span></button>').join('');
    const vs = [...host.querySelectorAll('.s4-copy-value')]; vals.forEach((v, i) => { vs[i].textContent = v; }); S4.init(host);
    const read = () => vs.map((v) => ({ text: v.textContent, breaks: v.querySelectorAll('wbr').length, other: v.querySelectorAll(':not(wbr)').length }));
    const wired = read(); vals.forEach((v, i) => { vs[i].textContent = 'x'; vs[i].textContent = v; }); await new Promise((r) => setTimeout(r, 50));   /* and when the app writes it later */
    return { wired, later: read() };
  }, vals);
  for (const k of ['wired', 'later']) vals.forEach((v, i) => expect(got[k][i].text === v && got[k][i].breaks > 0 && !got[k][i].other, `${k}: ${v} is shown as written, with places to break`, got[k][i]));
  for (let i = 0; i < vals.length; i++) { await p.click(`#esc58 .s4-copy >> nth=${i}`); await settle(); expect((await clip())['text/plain'] === vals[i], `and copied as written: ${vals[i]}`, await clip()); }
  await p.evaluate(() => document.getElementById('esc58').remove());
}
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
await p.click('[data-copy-formats]'); await Q.quiet(p); await p.click('.s4-menu-item[data-value="row"]'); await Q.quiet(p);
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
await p.mouse.move(1, 1); await Q.quiet(p);   /* off the rows, so no row's hover band is read */
const drawn = await p.evaluate(() => { const bg = (q) => getComputedStyle(document.querySelector(q)).backgroundColor, clear = bg('#orders tbody tr:nth-child(1) td:nth-child(2)');
  return { clear, range: [4, 5].map((r) => bg('#orders tbody tr:nth-child(' + r + ') td:nth-child(3)')) }; });
expect(drawn.range.every((c) => c === drawn.clear), 'a range paints no square fill on its cells (the shape is drawn over them)', drawn);
/* the range is one rounded shape covering exactly the selected cells' rectangle (owner, 2026-12-14) */
await p.keyboard.press('Shift+ArrowRight');   /* 2 rows by 3 columns */
await Q.until(p, () => !document.querySelector('[data-s4-copied]')); await Q.quiet(p);   /* while Copied shows, its fill stands for the range's own */
/* a color with nothing in it, however the browser writes it; rgb(0, 0, 0) is black, not nothing (decision 0144) */
const none = (c) => /^transparent$|^rgba\(.*, 0\)$|\/ 0\)$/.test(c);
const shape = await p.evaluate(() => {
  const on = [...document.querySelectorAll('.s4-copy-shape:not(.s4-copy-flash)[data-s4-on]')], cells = [...document.querySelectorAll('#orders td[data-s4-in-range]')];
  const r = cells.map((td) => td.getBoundingClientRect()), b = on[0] && on[0].getBoundingClientRect(), a = on[0] && getComputedStyle(on[0], '::after');
  const want = { l: Math.min(...r.map((x) => x.left)), t: Math.min(...r.map((x) => x.top)), r: Math.max(...r.map((x) => x.right)), b: Math.max(...r.map((x) => x.bottom)) };
  const fill = a && a.backgroundColor;
  return { shapes: on.length, cells: cells.length, near: !!b && Math.abs(b.left - want.l) < 1 && Math.abs(b.top - want.t) < 1 && Math.abs(b.right - want.r) < 1 && Math.abs(b.bottom - want.b) < 1,
    radius: a ? parseFloat(a.borderTopLeftRadius) : 0, fill, inside: a ? parseFloat(a.top) > 0 : false,
    seams: cells.filter((td) => td.parentNode.previousElementSibling && td.parentNode.previousElementSibling.querySelector('[data-s4-in-range]')).map((td) => getComputedStyle(td).borderTopColor) };
});
expect(shape.shapes === 1 && shape.cells === 6 && shape.near && shape.radius > 0 && shape.inside && !none(shape.fill) && shape.seams.every(none),
  'a range is one rounded, filled shape over exactly its cells\' rectangle, inside the grid lines, with no row line across it', shape);
const ring = await p.evaluate(() => { const a = document.activeElement, s = getComputedStyle(a); const f = getComputedStyle(a, '::after'); return { cell: a.tagName, outline: s.outlineStyle, ring: f.outlineStyle, w: parseFloat(f.outlineWidth), radius: parseFloat(f.borderTopLeftRadius) }; });
expect(ring.cell === 'TD' && ring.outline === 'none' && ring.ring === 'solid' && ring.w > 0 && ring.radius > 0, 'the keyboard\'s ring on a cell is rounded (its layer\'s outline), never the cell\'s square outline', ring);
await p.keyboard.press('Control+c'); await Q.quiet(p);
const blink = await p.evaluate(() => { const f = [...document.querySelectorAll('.s4-copy-flash[data-s4-on]')]; return f.length === 1 ? { radius: parseFloat(getComputedStyle(f[0], '::after').borderTopLeftRadius) } : f.length; });
expect(!!blink && blink.radius > 0, 'a copied range fills as one rounded shape', blink);
await settle();
await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
const before = await p.evaluate(() => document.querySelector('[data-copy-selection]').hidden);
await p.click('#orders tbody tr:nth-child(1) .s4-checkbox'); await p.click('#orders tbody tr:nth-child(3) .s4-checkbox');
const after = await p.evaluate(() => document.querySelector('[data-copy-selection]').hidden);
await p.click('[data-copy-selection]'); await Q.quiet(p);
const rowFlash = await p.evaluate(() => [...document.querySelectorAll('.s4-copy-flash[data-s4-on]')].map((f) => ({ h: f.getBoundingClientRect().height, radius: parseFloat(getComputedStyle(f, '::after').borderTopLeftRadius) })));
expect(rowFlash.length === 2 && rowFlash.every((f) => f.radius > 0), 'copied rows fill as rounded shapes, one per run of touching rows (rows 1 and 3: two)', rowFlash);
await settle();
const rows = await clip();
expect(before && !after && rows['text/plain'] === 'A-20431\tWB-1042-BLK-L\t2\tli.mendez@example.com\tAustin, TX\nA-20433\tCP-0081-GRN\t4\tmia.tanaka@example.com\tSeattle, WA', 'Copy Selected shows while rows are ticked and copies them', { before, after, rows });
/* 2d. a generated ID wraps between its parts, never inside one: as it is made, while the new one fades in, and once it has
   landed (round 145: only a value that was there from the start had its breaks, so a random ID split where the line ended) */
await p.emulateMedia({ reducedMotion: 'no-preference' });
/* joined with _ : after a hyphen Chromium breaks by itself (Firefox does not before a digit), after _ no browser does */
const split = await p.evaluate(async () => {
  const box = document.querySelector('.s4-copy[data-generate="id"]'), v = box.querySelector('.s4-copy-value'), out = {};
  const lines = () => {   /* the characters of the value, line by line as drawn */
    const w = document.createTreeWalker(v, NodeFilter.SHOW_TEXT), r = document.createRange(), rows = []; let top = null;
    for (let t; (t = w.nextNode());) for (let i = 0; i < t.length; i++) { r.setStart(t, i); r.setEnd(t, i + 1); const y = r.getBoundingClientRect().top; if (top === null || Math.abs(y - top) > 3) { rows.push(''); top = y; } rows[rows.length - 1] += t.data[i]; }
    return rows;
  };
  box.style.flex = 'none';
  const wide = () => [210, 225, 240, 255].map((w) => { box.style.inlineSize = w + 'px'; return lines(); });   /* one width alone could end a line at a break by luck */
  let n = 0; S4.copy.generate(box, () => ['a1bdcffe_9abc_4def_8abc_1dcffabdcffa', 'fedcbabc_1def_4abc_9def_2bcdefabcdef'][n++ % 2]);
  const New = box.parentNode.querySelector('[data-copy-new]'), frame = () => new Promise((r) => requestAnimationFrame(r));
  New.click(); await frame(); await frame(); out.fading = !!v.querySelector('.s4-swap'); out.mid = wide();
  await window.__s4quiet.idle(); out.landed = !v.querySelector('.s4-swap'); out.end = wide(); out.text = v.textContent;
  return out;
});
const parts = (ws) => ws.every((l) => l.length > 1 && l.slice(0, -1).every((x) => x.endsWith('_')));
expect(split.fading && split.landed && parts(split.mid) && parts(split.end) && split.text === 'a1bdcffe_9abc_4def_8abc_1dcffabdcffa', 'a generated ID wraps between its parts, while it fades in and after', split);
await p.emulateMedia({ reducedMotion: 'reduce' });
expect(!errs.length, 'no page errors on the copy reference page', errs);

console.log('2c. clearer table feedback (owner, 2026-12-14): the cell hovers, not the row; nothing hovers mid-drag; a fill and a Copied pill');
await Q.arm(p); await p.goto(ORIGIN + '/components/copy/copy.html'); await Q.ready(p);
const T = '#orders tbody tr', bgOf = (q) => p.evaluate((q) => getComputedStyle(document.querySelector(q)).backgroundColor, q);
const layerOf = (q) => p.evaluate((q) => getComputedStyle(document.querySelector(q), '::after').backgroundColor, q);
const clearBg = await bgOf(T + ':nth-child(5) td:nth-child(3)');
await p.locator(T + ':nth-child(2) td:nth-child(3)').hover(); await Q.quiet(p);
const hov = { sibling: await bgOf(T + ':nth-child(2) td:nth-child(4)'), cell: await bgOf(T + ':nth-child(2) td:nth-child(3)'), layer: await layerOf(T + ':nth-child(2) td:nth-child(3)') };
expect(hov.sibling === clearBg && hov.cell === clearBg && !none(hov.layer), 'hovering a cell: the row draws no hover (its cells keep their background), only the cell\'s own rounded layer', { clearBg, ...hov });
const ca = await p.locator(T + ':nth-child(1) td:nth-child(2)').boundingBox(), cz = await p.locator(T + ':nth-child(3) td:nth-child(4)').boundingBox();
await p.mouse.move(ca.x + 10, ca.y + 10); await p.mouse.down(); await p.mouse.move(ca.x + 40, ca.y + 20, { steps: 3 }); await p.mouse.move(cz.x + 10, cz.y + 10, { steps: 5 }); await p.waitForTimeout(150);
const mid = await p.evaluate((T) => ({ ranging: document.querySelector('#orders').hasAttribute('data-s4-ranging'),
  layers: [...document.querySelectorAll(T + ' td[tabindex]')].filter((td) => !/\/ 0\)$|^rgba\(.*, 0\)$|transparent/.test(getComputedStyle(td, '::after').backgroundColor)).length,
  rowBg: getComputedStyle(document.querySelector(T + ':nth-child(3) td:nth-child(5)')).backgroundColor }), T);
expect(mid.ranging && mid.layers === 0 && mid.rowBg === clearBg, 'mid-drag: no cell layer and no row hover, only the range shape', mid);
await p.mouse.up(); await Q.quiet(p);
const pill = () => p.evaluate(() => { const t = [...document.querySelectorAll('.s4-tooltip')].filter((x) => !x.hidden && x.getClientRects().length); const r = t[0] && t[0].getBoundingClientRect();
  return { n: t.length, words: t[0] ? t[0].textContent.trim() : '', icon: !!(t[0] && t[0].querySelector('.s4-icon[data-icon="check"] svg')), described: !!document.querySelector('[aria-describedby~="s4-tooltip"]'),
    inside: !!r && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
await p.keyboard.press('Control+c'); await Q.quiet(p);
const p3 = await pill(), fill3 = await p.evaluate(() => { const f = document.querySelector('.s4-copy-flash[data-s4-on]'); return f && getComputedStyle(f, '::after').backgroundColor; });
const want = await p.evaluate(() => { const d = document.createElement('i'); d.style.color = 'color-mix(in srgb, var(--md-sys-color-on-surface) calc(var(--s4-selection-neutral-opacity) * 150%), transparent)'; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; });
expect(p3.n === 1 && p3.words === 'Copied 9 Cells' && p3.icon && !p3.described && p3.inside, 'a 3 by 3 range copied: one pill, "Copied 9 Cells", with a check, describing nothing (the live region says it), inside the viewport', p3);
const hex = (c) => { const n = c.match(/[\d.]+/g).slice(0, 3).map(Number); return (/^color\(/.test(c) ? n.map((v) => v * 255) : n).map(Math.round).join(); };
expect(!!fill3 && hex(fill3) === hex(want), 'what was copied fills in the stronger neutral, on-surface at 18% (no hue; more than the 12% range)', { fill3, want });
await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
await p.click(T + ':nth-child(4) td:nth-child(3)'); await Q.quiet(p);
const p1 = await pill(), copied = await p.evaluate(() => ({ table: document.querySelector('#orders').getAttribute('data-s4-copied'), live: [...document.querySelectorAll('[aria-live]')].map((x) => x.textContent).join('|') }));
expect(p1.n === 1 && p1.words === 'Copied' && p1.inside && copied.table === 'cell', 'a cell copied: the one pill says "Copied" (a new copy replaces the last)', { p1, copied });
await p.locator(T + ':nth-child(4) td:nth-child(3)').hover(); await Q.quiet(p);
const over = await layerOf(T + ':nth-child(4) td:nth-child(3)');
expect(none(over), 'over what was just copied, no hover layer stacks on the fill', over);
await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); await Q.quiet(p);
const pk = await pill();
expect(pk.n === 1 && pk.words === 'Copied', 'Enter on a cell shows the same pill (never gesture-only)', pk);
await p.click(T + ':nth-child(1) .s4-checkbox'); await p.click(T + ':nth-child(2) .s4-checkbox'); await p.keyboard.press('Escape');
await p.click('[data-copy-selection]'); await Q.quiet(p);   /* the row's own fill fades on State */
const pr = await pill(), rowFill = await p.evaluate((T) => ({ shapes: document.querySelectorAll('.s4-copy-flash[data-s4-on]').length, rowBg: getComputedStyle(document.querySelector(T + ':nth-child(1)')).backgroundColor }), T);
expect(pr.n === 1 && pr.words === 'Copied 2 Rows' && pr.inside && rowFill.shapes === 1 && none(rowFill.rowBg), 'two touching rows copied: "Copied 2 Rows", one fill shape, the selected rows\' own fill steps aside while it shows', { pr, rowFill });
/* the pill and the fill go after their hold (1.8s, a delay the person waits for): wait for that, up to 5s, then look */
await Q.until(p, () => ![...document.querySelectorAll('.s4-tooltip')].some((x) => !x.hidden) && !document.querySelector('.s4-copy-flash[data-s4-on]') && !document.querySelector('#orders').hasAttribute('data-s4-copied'), null, 5000); await Q.quiet(p);
const gone = await p.evaluate((T) => ({ pill: [...document.querySelectorAll('.s4-tooltip')].filter((x) => !x.hidden).length, fills: document.querySelectorAll('.s4-copy-flash[data-s4-on]').length, mark: document.querySelector('#orders').hasAttribute('data-s4-copied'), rowBg: getComputedStyle(document.querySelector(T + ':nth-child(1)')).backgroundColor }), T);
expect(gone.pill === 0 && gone.fills === 0 && !gone.mark && !none(gone.rowBg), 'after about 1.5s the pill and the fill are gone and the selected rows look selected again', gone);
/* near the top of the window the pill goes below the cell; in a phone-wide window it stays inside the viewport */
await p.setViewportSize({ width: 390, height: 800 });
await p.evaluate(() => { const t = document.querySelector('#orders'); document.body.style.paddingBlockEnd = '2000px'; scrollTo(0, scrollY + t.querySelector('tbody tr').getBoundingClientRect().top - 2); });
await Q.quiet(p);
await p.evaluate((q) => document.querySelector(q).focus({ preventScroll: true }), T + ':nth-child(1) td:nth-child(2)'); await p.keyboard.press('Enter'); await Q.quiet(p);
const top = await p.evaluate((T) => { const t = [...document.querySelectorAll('.s4-tooltip')].find((x) => !x.hidden), r = t.getBoundingClientRect(), c = document.querySelector(T + ':nth-child(1) td:nth-child(2)').getBoundingClientRect(); return { below: r.top >= c.bottom - 1, inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 }; }, T);
expect(top.below && top.inside, 'at the top edge the pill flips below the cell and stays inside a 390-wide viewport', top);
await p.setViewportSize({ width: 1280, height: 900 });
expect(!errs.length, 'no page errors (feedback)', errs);

console.log('3. off by default (the table reference page has no data-copy-*)');
errs.length = 0;
await Q.arm(p); await p.goto(ORIGIN + '/components/table/table.html'); await Q.ready(p);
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
  const rest = await multi.evaluate((t) => getComputedStyle(t.querySelector('tbody tr:nth-child(3) td:last-child')).backgroundColor);
  await multi.locator('tbody tr:nth-child(3) td:last-child').hover(); await Q.quiet(p);
  const hovered = await multi.evaluate((t) => getComputedStyle(t.querySelector('tbody tr:nth-child(3) td:first-child')).backgroundColor);
  expect(hovered !== rest, 'a default table keeps its row hover', { rest, hovered });
}
expect(!errs.length, 'no page errors on the table reference page', errs);

console.log('4. one table: every table behaviour still works with data-copy-cells and data-copy-range on (the table reference page, opted in)');
errs.length = 0;
const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push(e.message)); q.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await q.addInitScript(() => { new MutationObserver(() => document.querySelectorAll('table.s4-table:not([data-copy-cells])').forEach((t) => { t.setAttribute('data-copy-cells', ''); t.setAttribute('data-copy-range', ''); })).observe(document, { childList: true, subtree: true }); });
await Q.arm(q); await q.goto(ORIGIN + '/components/table/table.html'); await Q.ready(q);
const qclip = () => q.evaluate(async () => { const out = {}; for (const it of await navigator.clipboard.read()) for (const t of it.types) out[t] = await (await it.getType(t)).text(); return out; });
const S = '#specimens', D = (fn, arg) => q.evaluate(fn, arg);
expect(await D(() => { const t = document.querySelector('#specimens'); return !!(t._s4copy && t._s4data && t.querySelector('tbody td[tabindex]')); }), 'the data table (S4.table, 10,000 virtual rows) is wired for copying');
/* sorting */
const sort0 = await D(() => document.querySelector('#bills tbody tr td:nth-child(2)').textContent.trim());
await q.click('#bills thead th:nth-child(2) .s4-table-sort'); await Q.quiet(q); await q.click('#bills thead th:nth-child(2) .s4-table-sort'); await Q.quiet(q);
const sort1 = await D(() => ({ first: document.querySelector('#bills tbody tr td:nth-child(2)').textContent.trim(), aria: document.querySelector('#bills thead th:nth-child(2)').getAttribute('aria-sort') }));
await q.click(S + ' thead th[data-field="year"] .s4-table-sort'); await Q.quiet(q);
const dsort = await D(() => document.querySelector('#specimens thead th[data-field="year"]').getAttribute('aria-sort'));
expect(sort1.aria !== 'none' && sort1.first !== sort0 && dsort !== 'none', 'sorting: a static table and the data table still sort from their headers', { sort0, sort1, dsort });
/* filtering, and plain() for rows that are not drawnN */
const filt = await D(() => { const d = document.querySelector('#specimens')._s4data; d.filter((r) => r.id <= 150); return { items: d.items.filter((x) => x.t === 'r').length }; });
await Q.quiet(q);
const drawnN = await D(() => document.querySelectorAll('#specimens tbody tr[data-n]').length);
await q.locator(S + ' tbody tr[data-n]').first().focus(); await q.keyboard.press('Control+a'); await Q.quiet(q);
const bar = await D(() => { const b = document.querySelector('#sc-bar'); return !b.hidden && !!b.getClientRects().length; });
await q.keyboard.press('Control+c'); await Q.quiet(q);
const all150 = (await qclip())['text/plain'] || '';
expect(filt.items === 150 && drawnN < 150 && all150.split('\n').length === 150 && bar, 'filtering, Ctrl+A and the selection bar still work, and Ctrl+C copies all 150 filtered rows though only ' + drawnN + ' are drawn (plain())', { filt, drawn: drawnN, lines: all150.split('\n').length, bar });
await q.keyboard.press('Escape'); await D(() => { const d = document.querySelector('#specimens')._s4data; d.filter(null); });
await Q.quiet(q);
/* row selection: checkbox, Shift+checkbox, Ctrl+click */
await D(() => document.querySelector('#specimens')._s4data.selection().length && document.querySelector('#sc-bar [data-selection-clear]').click());
await q.locator(S + ' tbody tr[data-n="0"] [data-check] .s4-checkbox').click();
await q.locator(S + ' tbody tr[data-n="2"] [data-check] .s4-checkbox').click({ modifiers: ['Shift'] });
await D(() => navigator.clipboard.writeText('kept'));
await q.locator(S + ' tbody tr[data-n="5"] td').nth(4).click({ modifiers: ['Control'] }); await Q.quiet(q);
const sel = await D(() => document.querySelector('#specimens')._s4data.selection().length);
expect(sel === 4 && (await qclip())['text/plain'] === 'kept', 'a checkbox, Shift+click on another checkbox (a run of 3) and Ctrl+click on a cell (one more) still select rows, and copy nothing', sel);
await D(() => document.querySelector('#sc-bar [data-selection-clear]').click()); await Q.quiet(q);
/* a plain click on a cell copies it and selects nothing */
const famCell = q.locator(S + ' tbody tr[data-n="1"] td').nth(4);
const famText = (await famCell.innerText()).trim(); await famCell.click(); await Q.quiet(q);
const after1 = await D(() => document.querySelector('#specimens')._s4data.selection().length);
expect((await qclip())['text/plain'] === famText && after1 === 0, 'in the data table a click on a cell copies it and selects no row', { famText, after1 });
/* inline edit keeps Enter */
const editCell = q.locator(S + ' tbody tr[data-n="1"] td[data-edit]').first();
await editCell.focus(); await q.keyboard.press('Enter'); await Q.quiet(q);
const editing = await D(() => !!document.querySelector('#specimens tbody td[data-edit] input'));
await q.keyboard.press('Escape'); await Q.quiet(q);
expect(editing, 'a cell that edits (data-edit) still edits on Enter', editing);
/* the row menu */
await q.locator(S + ' tbody tr[data-n="1"] [data-row-actions] button').first().click(); await Q.quiet(q);
const menu = await D(() => { const m = document.querySelector('#sc-row-menu'); return m.matches(':popover-open') || (!m.hidden && !!m.getClientRects().length); });
await q.keyboard.press('Escape'); await Q.quiet(q);
expect(menu, 'the row menu still opens from its row', menu);
/* density dial on the region */
const dens = await D(() => { const sec = document.querySelector('#specimens').closest('section') || document.querySelector('#specimens').parentNode, tr = document.querySelector('#specimens tbody tr[data-n]'), h0 = tr.getBoundingClientRect().height;
  S4.theme({ density: 'compact' }, sec); return { h0, set: sec.getAttribute('data-density') }; });
await Q.quiet(q);
const h1 = await D(() => document.querySelector('#specimens tbody tr[data-n]').getBoundingClientRect().height);
const cell2 = q.locator(S + ' tbody tr[data-n="2"] td').nth(4), t2 = (await cell2.innerText()).trim(); await cell2.click(); await Q.quiet(q);
const shapeOk = await D(() => { const f = document.querySelector('.s4-copy-flash[data-s4-on]'), td = document.querySelectorAll('#specimens tbody tr[data-n="2"] td')[4]; if (!f) return false; const a = f.getBoundingClientRect(), b = td.getBoundingClientRect(); return Math.abs(a.top - b.top) < 1 && Math.abs(a.height - b.height) < 1; });
expect(h1 < dens.h0 && (await qclip())['text/plain'] === t2 && shapeOk, 'a density dial on the region still resizes the rows, and the copy fill follows the new cell size', { dens, h1, shapeOk });
/* right-to-left */
await D(() => { document.documentElement.dir = 'rtl'; }); await Q.quiet(q);
const r0 = q.locator(S + ' tbody tr[data-n="3"] td').nth(4); await r0.focus(); await q.keyboard.press('ArrowLeft'); await Q.quiet(q);
const rtl = await D(() => ({ idx: document.activeElement.cellIndex, from: document.querySelectorAll('#specimens tbody tr[data-n="3"] td')[4].cellIndex }));
await q.keyboard.press('Enter'); await Q.quiet(q);
const rtlPill = await D(() => { const t = [...document.querySelectorAll('.s4-tooltip')].find((x) => !x.hidden); if (!t) return null; const r = t.getBoundingClientRect(); return { words: t.textContent.trim(), inside: r.left >= 0 && r.right <= innerWidth }; });
expect(rtl.idx === rtl.from + 1 && rtlPill && rtlPill.words === 'Copied' && rtlPill.inside, 'right-to-left: Left moves to the next cell, Enter copies it and the pill sits inside the window', { rtl, rtlPill });
await D(() => { document.documentElement.dir = 'ltr'; });
expect(!errs.length, 'no page errors on the opted-in table reference page', errs);
await q.close();

console.log('5. Shrink and Pop (decision 0099, amended 2026-12-16): only the icon moves, the box does not flash');
{
  const motion = async (reduced) => {
    const c = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await c.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
    const z = await c.newPage(); await Q.arm(z); await z.goto(ORIGIN + '/components/copy/copy.html'); await Q.ready(z);
    const box = z.locator('#shipment .s4-copy').first(), bg0 = await box.evaluate((e) => getComputedStyle(e).backgroundColor);
    await box.click(); await z.mouse.move(0, 0);
    /* read as soon as the icon has become the check (the copy has gone through), while its motion is under way: a fixed 60ms
       could end before the clipboard answered, or after the motion on a stalled runner */
    await Q.until(z, () => { const i = document.querySelector('#shipment .s4-copy .s4-icon'); return !!i && i.dataset.icon === 'check'; }, null, 3000);
    const early = await box.evaluate((e) => {
      const a = e.querySelector('.s4-icon').querySelectorAll('svg'), anims = [...e.querySelectorAll('.s4-icon svg')].flatMap((s) => s.getAnimations()), moving = anims.filter((x) => x.effect.getComputedTiming().duration > 0 && x.effect.getKeyframes().some((k) => 'transform' in k && k.transform !== 'none' || false)).length;
      const props = new Set(); anims.forEach((x) => { if (x.effect && x.effect.getKeyframes) x.effect.getKeyframes().forEach((k) => Object.keys(k).forEach((n) => { if (!['offset', 'easing', 'composite', 'computedOffset'].includes(n)) props.add(n); })); });
      const cs = getComputedStyle(e, '::after');
      return { svgs: a.length, anims: anims.length, moving, props: [...props].sort().join(), flash: e.hasAttribute('data-s4-flash'), after: cs.content, bg: getComputedStyle(e).backgroundColor, drawn: e.querySelector('.s4-icon').dataset.icon };
    });
    await Q.quiet(z);
    const late = await box.evaluate((e) => ({ svgs: e.querySelectorAll('.s4-icon svg').length, anims: [...e.querySelectorAll('.s4-icon svg')].flatMap((s) => s.getAnimations()).filter((x) => x.playState === 'running').length }));
    /* the code block's Copy */
    await Q.arm(z); await z.goto(ORIGIN + '/components/code/code.html'); await Q.ready(z);
    const cb = z.locator('.s4-code button[aria-label="Copy Code"]').first(); await cb.click(); await z.mouse.move(0, 0);
    await Q.until(z, () => { const b = document.querySelector('.s4-code button[aria-label="Copy Code"]'); return !!b && !!b.firstElementChild && b.firstElementChild.dataset.icon === 'check'; }, null, 3000);
    const code = await cb.evaluate((b) => { const i = b.firstElementChild, an = [...i.querySelectorAll('svg')].flatMap((s) => s.getAnimations()).filter((x) => x.effect.getComputedTiming().duration > 0 && x.effect.getKeyframes().some((k) => k.transform && k.transform !== 'none')); return { icon: i.dataset.icon, moving: an.length }; });
    await c.close(); return { bg0, early, late, code };
  };
  const on = await motion(false), off = await motion(true);
  expect(on.early.drawn === 'check' && on.early.moving > 0, 'with motion the copy icon animates to the check', on.early);
  expect([...on.early.props.split(',')].every((n) => ['transform', 'opacity', ''].includes(n)), 'the icon change animates transform and opacity only', on.early.props);
  expect(!on.early.flash && on.early.after === 'none' && on.early.bg === on.bg0, 'the box does not flash: no layer, same fill after the click', { early: on.early, bg0: on.bg0 });
  expect(on.late.anims === 0 && on.late.svgs === 1, 'the animation ends with one picture left', on.late);
  expect(on.code.icon === 'check' && on.code.moving > 0, 'the code block\'s Copy pops to the check too', on.code);
  expect(off.early.moving === 0 && off.early.drawn === 'check' && off.code.moving === 0, 'reduced motion: the icon changes at once, nothing moves', { box: off.early, code: off.code });
}

await browser.close(); server.close();
console.log(fails ? `\n${fails} failed` : '\nCopy: all passed');
process.exit(fails ? 1 : 0);
