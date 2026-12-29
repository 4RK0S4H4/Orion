#!/usr/bin/env node
/* Words and region (round 156, decision 0150): what Orion writes follows the nearest lang, on a live page too.
     switch    a part of the page in another language: figures, dates, words and a chart change, what is half typed stays, and back again
     own       an app's word in one part of the page is only there
     keys      the names of the keys in menus and beside buttons
     stands    a calendar and a tip that stand elsewhere in the page have the lang and dir of the part they belong to
     panes     the panes of a workspace, their tabs, dividers and commands
   Usage: node tests/region.mjs [--browser=chromium|firefox|webkit] */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), name = (process.argv.find((a) => a.startsWith('--browser=')) || '').slice(10) || 'chromium';
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const page0 = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Region</title><link rel="stylesheet" href="/components/orion.css"></head><body><main>${body}</main><script src="/components/assets/icons-app.js"></script><script src="/components/orion.js"></script></body></html>`;
const MADE = {
  '/keys.html': page0('<button class="s4-button" type="button" data-shortcut="mod+shift+e" id="b">Export <kbd class="s4-kbd"></kbd></button><button class="s4-button" type="button" data-cmd="file.save" id="c">Save <kbd class="s4-kbd"></kbd></button>'),
  '/stands.html': page0('<div id="part" lang="ar" dir="rtl"><div class="s4-text-field"><label for="d">Day</label><input id="d" type="date" value="2026-11-20"></div><button class="s4-button" type="button" data-tooltip="Hello" id="t">Tip</button></div>'),
  '/panes.html': page0('<div class="s4-workspace" id="w" style="block-size:600px"><section class="s4-workspace-pane" data-pane="a" aria-label="Orders">a</section><section class="s4-workspace-pane" data-pane="b" aria-label="Notes">b</section></div>')
};
const server = createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = join(root, p);
  if (MADE[p]) { r.writeHead(200, { 'content-type': MIME['.html'] }); return r.end(MADE[p]); }
  if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const O = `http://127.0.0.1:${server.address().port}`, browser = await pw[name].launch(); let failed = 0;
const say = (ok, what, got) => { console.log(`  ${ok ? '✓' : '✗'} ${what}${ok ? '' : '  got: ' + JSON.stringify(got)}`); if (!ok) failed++; };
const same = (a, b, what) => say(JSON.stringify(a) === JSON.stringify(b), what, a);
const open = async (path) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } }); page.on('pageerror', (e) => say(false, `${path}: ${e.message}`));
  await page.goto(O + path, { waitUntil: 'load' }); await page.evaluate(() => S4.ready); await page.waitForTimeout(150); return page;
};

{
  console.log('switch');
  const p = await open('/components/words/words.html');
  const read = () => p.evaluate(() => { const q = (s) => document.querySelector(s), f = q('#wd-litres').parentNode; return { n: q('#wd-litres').value, less: f.querySelector('[data-dir="-1"]').getAttribute('aria-label'), table: q('#wd-chart .s4-chart-toggle').textContent, says: q('#wd-chart desc').textContent, iso: q('#wd-day').value }; });
  const en = await read(); same([en.n, en.less, en.table], ['1,234.5', 'Decrease Diesel', 'Table'], 'English, as written'); say(/8,200 \(June 2026\)/.test(en.says), 'the chart says its numbers and months in English', en.says);
  await p.locator('#wd-lang button[value="de"]').click(); await p.waitForTimeout(400);
  const de = await read(); same([de.n, de.less, de.table, de.iso], ['1.234,5', 'Diesel verringern', 'Tabelle', '2026-11-20'], 'German: the same number in its figures, the words, and the value a form sends stays');
  say(/8\.200 \(Juni 2026\)/.test(de.says), 'the chart says its numbers and months in German', de.says);
  await p.locator('#wd-litres').fill('12x'); await p.locator('#wd-lang button[value="en"]').evaluate((b) => b.click()); await p.waitForTimeout(400);
  same((await read()).n, '12x', 'half a word stays as it was typed');
  await p.locator('#wd-litres').fill('1,234.5'); await p.locator('#wd-lang button[value="de"]').click(); await p.waitForTimeout(300); await p.locator('#wd-lang button[value="en"]').click(); await p.waitForTimeout(400);
  same([(await read()).n, (await read()).says], [en.n, en.says], 'and back: as it began');
  console.log('own');
  same(await p.evaluate(() => [...document.querySelectorAll('.s4-chart-toggle')].map((b) => b.textContent)), ['Table', 'Figures'], 'an app\'s word stays in its part of the page');
  await p.close();
}
{
  console.log('keys');
  const p = await open('/keys.html');
  const kbd = () => p.evaluate(() => ['b', 'c'].map((i) => document.querySelector('#' + i + ' kbd').textContent));
  await p.evaluate(() => { S4.commands.add({ id: 'file.save', label: 'Save', shortcut: 'mod+s', run() {} }); S4.words('de', { 'Ctrl^key': 'Strg', 'Shift^key': 'Umschalt' }); }); await p.waitForTimeout(200);
  const en = await kbd(); await p.evaluate(() => { document.documentElement.lang = 'de'; }); await p.waitForTimeout(300); const de = await kbd();
  if (/⌘/.test(en.join())) same(de, en, 'signs are the same in every language'); else same([en, de], [['Ctrl+Shift+E', 'Ctrl+S'], ['Strg+Umschalt+E', 'Strg+S']], 'the names of the keys follow');
  await p.close();
}
{
  console.log('stands');
  const p = await open('/stands.html'), of = (s) => p.evaluate((s) => { const e = [...document.querySelectorAll(s)].pop(); return e && [e.getAttribute('lang'), e.getAttribute('dir')]; }, s);
  await p.locator('#part .s4-date-picker-field').click(); await p.waitForTimeout(400);
  same(await of('.s4-date-picker'), ['ar', 'rtl'], 'the calendar of a field in an Arabic part is Arabic, right to left'); await p.keyboard.press('Escape');
  await p.evaluate(() => S4.tooltip.show(document.getElementById('t'), 'Hello')); same(await of('.s4-tooltip'), ['ar', 'rtl'], 'its tip too');
  await p.evaluate(() => { const e = document.getElementById('part'); e.lang = 'en'; e.removeAttribute('dir'); }); await p.waitForTimeout(300);
  same(await of('.s4-date-picker'), [null, null], 'and once the part is like the page, they need nothing of their own');
  await p.close();
}
{
  console.log('panes');
  const p = await open('/panes.html');
  const read = () => p.evaluate(() => ({ tabs: [...document.querySelectorAll('.s4-doc-tab-text')].map((t) => t.textContent), grip: document.querySelector('.s4-split-grip').getAttribute('aria-label'), close: S4.commands.get('pane.close').label, group: S4.commands.get('pane.close').group }));
  same(await read(), { tabs: ['Orders', 'Notes'], grip: 'Resize Orders and Notes', close: 'Close Pane', group: 'Panes' }, 'English');
  await p.evaluate(() => { S4.words('de', { 'Resize {name} and {other}': 'Größe von {name} und {other} ändern', 'Close Pane': 'Bereich schließen', Panes: 'Bereiche' }); document.querySelector('[data-pane="a"]').setAttribute('aria-label', 'Aufträge'); document.documentElement.lang = 'de'; }); await p.waitForTimeout(400);
  same(await read(), { tabs: ['Aufträge', 'Notes'], grip: 'Größe von Aufträge und Notes ändern', close: 'Bereich schließen', group: 'Bereiche' }, 'German: the name the app gives a pane now, its divider and its commands');
  await p.close();
}
await browser.close(); server.close(); console.log(failed ? `region: ${failed} failed` : 'region: all passed'); process.exit(failed ? 1 : 0);
