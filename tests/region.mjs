#!/usr/bin/env node
/* Words and region (round 156, decision 0150): what Orion writes follows the nearest lang, on a live page too.
     switch    a part of the page in another language: figures, dates, words and a chart change, what is half typed stays, and back again
     own       an app's word in one part of the page is only there
     keys      the names of the keys in menus and beside buttons
     stands    a calendar and a tip that stand elsewhere in the page have the lang and dir of the part they belong to
     panes     the panes of a workspace, their tabs, dividers and commands
     digits    a code, a phone number, a number, a time, an exact value, a color and a range typed in Arabic, Persian, Hindi, Bengali or full-width digits
     drop      the upload zone's one sentence, with its button where the language puts it
     versions  an answer of the assistant that was not on the screen when the language changed speaks it when it comes back
     holds     a time field shows the time it holds after the app, a reset or a return to the page set it; a slider's exact value is read and shown in the
               page's language; a table written in the page sorts Arabic, Persian and Burmese amounts as numbers
     asks      a form whose fields are named lang and dir says its own language; only the changed part is written again and a table there is not
               sorted; what was out of the page, or moved to a part in another language, speaks it; tabs from right to left; one calendar; zh-Hant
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
  '/panes.html': page0('<div class="s4-workspace" id="w" style="block-size:600px"><section class="s4-workspace-pane" data-pane="a" aria-label="Orders">a</section><section class="s4-workspace-pane" data-pane="b" aria-label="Notes">b</section></div>'),
  '/digits.html': page0(`<form class="s4-form" id="form"><div class="s4-text-field s4-code-field" data-length="6"><label for="code">Code</label><input id="code"></div>
    <div class="s4-text-field s4-code-field" data-length="4" data-type="alphanumeric"><label for="mix">Letters and Digits</label><input id="mix"></div>
    <div class="s4-text-field"><input id="tel" type="tel" pattern="[0-9 +]{7,}" data-msg-pattern="No."><label for="tel">Phone</label></div>
    <div class="s4-text-field"><input id="card" inputmode="numeric" pattern="[0-9 ]{8,}" data-msg-pattern="No."><label for="card">Card</label></div>
    <div class="s4-text-field"><input id="note"><label for="note">Note</label></div>
    <div class="s4-text-field s4-number-field" id="num"><label for="n">Litres</label><input id="n"></div>
    <div class="s4-text-field s4-time-field" id="time"><label for="t">Time</label><input id="t"></div></form>
    <div class="s4-text-field s4-color-field" id="color"><label for="c">Color</label><input id="c" value="#0b57d0"></div>
    <div class="s4-slider" data-value="heading" id="slider"><div class="s4-slider-head"><label for="s">Jobs</label><input type="text" id="x" inputmode="numeric"></div><input type="range" id="s" min="0" max="5000" value="10"></div>`),
  '/drop.html': page0('<div class="s4-upload" id="one"><input type="file" name="a"></div><div class="s4-upload" id="many"><input type="file" name="b" multiple></div>'),
  '/holds.html': page0(`<form id="form"><div class="s4-text-field s4-time-field" id="time"><label for="t">Start</label><input id="t" value="09:30"><input type="hidden" name="t"></div></form>
    <div class="s4-slider" data-value="heading"><div class="s4-slider-head"><label for="s">Rent</label><input type="text" id="x" inputmode="decimal"></div><input type="range" id="s" min="0" max="5000" step="0.5" value="1500.5"></div>
    <div class="s4-slider" data-value="heading"><div class="s4-slider-head"><label for="s2">Rent</label><input type="number" id="x2"></div><input type="range" id="s2" min="0" max="5000" step="0.5" value="10"></div>
    <table class="s4-table" id="sorts"><thead><tr><th aria-sort="none"><button class="s4-table-sort" type="button">Amount</button></th></tr></thead><tbody></tbody></table>`),
  '/asks.html': page0(`<form id="form" lang="de" dir="rtl"><select name="lang"><option>fr</option></select><input name="dir" value="ltr"><p id="in"></p></form>
    <section id="a"><div class="s4-table-wrap"><table class="s4-table" id="t1"><thead><tr><th data-field="n">Name</th></tr></thead></table></div></section>
    <section id="b"><div class="s4-table-wrap"><table class="s4-table" id="t2"><thead><tr><th data-field="n">Name</th></tr></thead></table></div></section>
    <section id="c"><figure class="s4-code" id="code"><pre><code>1</code></pre></figure></section><section id="d" lang="fr"></section>
    <div class="s4-upload"><input type="file" multiple></div>
    <div class="s4-doc-tabs" id="tabs"><div class="s4-doc-tabs-list"><div class="s4-doc-tab"><button class="s4-doc-tab-label" type="button">A</button></div></div></div>`),
  '/versions.html': page0('<section class="s4-assistant" id="chat" aria-label="Assistant"><ol class="s4-thread" aria-label="Conversation"></ol><div class="s4-assistant-foot"><form class="s4-composer s4-glass"><div class="s4-text-field"><textarea rows="1" aria-label="Question"></textarea></div><button class="s4-icon-button" type="submit" aria-label="Send"><span class="s4-icon" data-icon="send"></span></button></form></div></section>')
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
{
  console.log('digits');
  const p = await open('/digits.html'), type = async (id, text) => { await p.locator('#' + id).focus(); /* a slider's field shows the plain number first */ await p.locator('#' + id).fill(text); await p.locator('#' + id).blur(); }, value = (id) => p.locator('#' + id).inputValue();
  for (const [what, text, want] of [['Arabic', '٤٢٩١٠٧', '429107'], ['Persian', '۴۲۹۱۰۷', '429107'], ['Hindi', '४२९१०७', '429107'], ['Bengali', '৪২৯১০৭', '429107'], ['full-width', '４２９ １０７', '429107']]) { await type('code', text); same(await value('code'), want, `a code in ${what} digits`); }
  await type('mix', 'a٧-۳b'); same(await value('mix'), 'A73B', 'a code of letters and digits');
  await type('tel', '٠٥٥ ١٢٣ ٤٥٦٧'); await type('card', '１２３４ ５６７８'); await type('note', '٢٠٢٦');
  same([await value('tel'), await value('card'), await value('note'), await p.locator('#form [data-error]').count()], ['055 123 4567', '1234 5678', '٢٠٢٦', 0], 'a phone number and a number with a pattern are 0 to 9 once they are left; words of a person stay as typed');
  await type('card', '١٢'); same([await value('card'), await p.locator('#form [data-error]').count()], ['12', 1], 'one that is still wrong says so');
  await type('n', '١٢٣٤'); await type('t', '٩:٣٠ pm');
  same(await p.evaluate(() => [S4.numberField.value(document.getElementById('num')), S4.timeField.value(document.getElementById('time'))]), [1234, 1290], 'a number and a time');
  await type('c', '#٤f٤٦e٥'); same(await p.evaluate(() => S4.colorField.value(document.getElementById('color'))), '#4f46e5', 'a color code');
  await type('x', '٢٥٠'); same(await value('s'), '250', 'the exact value of a slider');
  await p.evaluate(() => { document.documentElement.lang = 'bn'; }); await p.waitForTimeout(300); await type('x', '৩২০'); same(await value('s'), '320', 'and on a Bengali page, where it is written in those digits');
  await p.close();
  const q = await open('/components/filter/filter.html'); await q.waitForSelector('[data-facet="year"] [data-bound="min"]', { state: 'attached' });
  await q.evaluate(() => { document.documentElement.lang = 'bn'; }); await q.waitForTimeout(300);
  await q.evaluate(() => { const i = document.querySelector('[data-facet="year"] [data-bound="min"]'); i.value = '১৯০০'; i.dispatchEvent(new Event('change', { bubbles: true })); }); await q.waitForTimeout(300);
  say(/1900\.\./.test(decodeURIComponent(q.url())), 'a range in a filter, on a Bengali page', q.url()); await q.close();
}
{
  console.log('drop');
  const p = await open('/drop.html'), read = () => p.evaluate(() => ['one', 'many'].map((i) => document.querySelector('#' + i + ' .s4-upload-zone-title').textContent));
  same(await read(), ['Drop a file here or Choose a File', 'Drop files here or Choose Files'], 'English');
  await p.evaluate(() => { S4.words('de', { 'Drop a file here or {button}': '{button} oder Datei hierher ziehen', 'Choose a File': 'Datei auswählen' }); S4.words('ar', { 'Drop a file here or {button}': 'أفلت ملفًا هنا أو {button} الآن', 'Choose a File': 'اختر ملفًا' }); document.documentElement.lang = 'de'; }); await p.waitForTimeout(300);
  same((await read())[0], 'Datei auswählen oder Datei hierher ziehen', 'the button first, where a language puts it first');
  await p.evaluate(() => { document.documentElement.lang = 'ar'; document.documentElement.dir = 'rtl'; }); await p.waitForTimeout(300);
  same((await read())[0], 'أفلت ملفًا هنا أو اختر ملفًا الآن', 'or in the middle, with no marks of direction left behind');
  await p.evaluate(() => { document.documentElement.lang = 'en'; }); await p.waitForTimeout(300); same((await read())[0], 'Drop a file here or Choose a File', 'and back');
  await p.close();
}
{
  console.log('versions');
  const p = await open('/versions.html'), label = () => p.evaluate(() => { const b = document.querySelector('.s4-message [data-s4-act="again"]'); return [document.querySelector('.s4-assistant-text').textContent.trim(), b.getAttribute('aria-label') || b.textContent]; });
  await p.evaluate(() => { let n = 0; window.chat = S4.assistant('#chat', { ask: (q, a) => { a.write(`Answer ${++n}.`); a.done(); } }); chat.ask('How many?'); chat.again(document.querySelector('.s4-message[data-kind="answer"]')); }); await p.waitForTimeout(200);
  same(await label(), ['Answer 2.', 'Try Again'], 'the second answer, in English');
  await p.evaluate(() => { S4.words('de', { 'Try Again': 'Erneut versuchen' }); document.documentElement.lang = 'de'; }); await p.waitForTimeout(300);
  same(await label(), ['Answer 2.', 'Erneut versuchen'], 'in German');
  await p.evaluate(() => chat.turnTo(document.querySelector('.s4-assistant-fork'), -1)); await p.waitForTimeout(300);
  same(await label(), ['Answer 1.', 'Erneut versuchen'], 'the first one, which was not there when the language changed, is German too');
  await p.close();
}
{
  console.log('holds');
  const q = await open('/holds.html'), at = () => q.evaluate(() => [document.getElementById('t').value.replace(/\s/g, ' '), document.querySelector('#time [type="hidden"]').value]), lang = async (l) => { await q.evaluate((l) => { document.documentElement.lang = l; }, l); await q.waitForTimeout(250); };
  await q.evaluate(() => { document.getElementById('t').value = '14:00'; }); await lang('de'); same(await at(), ['14:00', '14:00'], 'a time the app set is the one that is written in German'); await lang('en');
  await q.evaluate(() => { document.getElementById('t').value = '16:15'; window.field = document.getElementById('time'); field.remove(); }); await q.waitForTimeout(100); await q.evaluate(() => { document.getElementById('form').append(field); }); await q.waitForTimeout(150);
  same(await at(), ['4:15 PM', '16:15'], 'and the one that stands there when the field is back in the page');
  await q.evaluate(() => document.getElementById('form').reset()); await q.waitForTimeout(100); await lang('de'); same((await at())[1], '09:30', 'a reset form'); say(/^0?9:30$/.test((await at())[0]), 'shows what it sends', await at());
  const exact = async (id, t) => { await q.locator('#' + id).focus(); await q.locator('#' + id).fill(t); await q.locator('#' + id).blur(); return q.locator(id === 'x' ? '#s' : '#s2').inputValue(); };
  const rest = await q.locator('#x').inputValue(); await q.locator('#x').focus(); same([rest, await q.locator('#x').inputValue()], ['1.500,5', '1500,5'], 'the exact value of a slider in German, and to be typed over');
  same([await exact('x', '1.500'), await exact('x', '1.234,5'), await exact('x', '12,5'), await exact('x2', '700.5')], ['1500', '1234.5', '12.5', '700.5'], 'typed in German; a number field beside it speaks as computers do');
  for (const l of ['ar-EG', 'fa', 'my', 'de', 'en']) {
    const got = await q.evaluate(async (l) => {
      document.documentElement.lang = l; await new Promise((r) => setTimeout(r, 200)); const t = document.getElementById('sorts'), out = [];
      for (const o of [{ minimumFractionDigits: 2 }, { style: 'currency', currency: 'USD' }, { style: 'percent' }]) { const f = new Intl.NumberFormat(l, o); t.tBodies[0].innerHTML = [1234.5, 99.25, 10000, 5].map((v) => `<tr><td data-v="${v}">${f.format(v)}</td></tr>`).join(''); t.querySelector('th').setAttribute('aria-sort', 'none'); t.querySelector('button').click(); out.push([...t.querySelectorAll('td')].map((c) => c.dataset.v).join()); }
      return out;
    }, l); same(got, Array(3).fill('5,99.25,1234.5,10000'), `a table sorts numbers, amounts and percent in ${l}`);
  }
  same(await q.evaluate(() => { const t = document.getElementById('sorts'), from = performance.now(); t.tBodies[0].innerHTML = ['b' + '\u00a0'.repeat(400) + 'x', '($5)', '3', 'SAR\u00a04', '1.2.3', '-$7'].map((v) => `<tr><td>${v}</td></tr>`).join(''); t.querySelector('th').setAttribute('aria-sort', 'none'); t.querySelector('button').click(); return [[...t.querySelectorAll('td')].map((c) => c.textContent.replace(/\u00a0+/g, ' ')).join('|'), performance.now() - from < 1000]; }), ['-$7|($5)|3|SAR 4|1.2.3|b x', true], 'losses, a currency code, a version that is no number, and a cell of spaces that takes no time');
  await q.close();
}
{
  console.log('asks');
  const p = await open('/asks.html');
  for (const l of ['de', 'fr']) await p.addScriptTag({ url: `/components/words/${l}.js` }); await p.waitForTimeout(300);
  same(await p.evaluate(() => [S4.util.locale(document.getElementById('in')), S4.util.words(document.getElementById('in'))('Table')]), ['de', 'Tabelle'], 'a form with a field named lang');
  const asked = await p.evaluate(async () => {
    const rest = () => new Promise((r) => setTimeout(r, 250)), T = ['t1', 't2'].map((i) => { const t = S4.table(document.getElementById(i)); t.setRows([{ n: 'z' }, { n: 'ä' }, { n: 'b' }]); t.sort('n', 'ascending'); return t; }); await rest();
    const n = { ask: [0, 0], sorts: 0 }, C = Object.getPrototypeOf(T[0]).compute; T.forEach((t, i) => { const ask = t.ask; t.ask = function () { n.ask[i]++; return ask.apply(this, arguments); }; }); Object.getPrototypeOf(T[0]).compute = function () { n.sorts++; return C.apply(this, arguments); };
    const out = [], take = () => { out.push(JSON.stringify(n)); n.ask = [0, 0]; n.sorts = 0; };
    document.getElementById('b').dir = 'rtl'; await rest(); take(); document.getElementById('b').lang = 'de'; await rest(); take(); return out;
  });
  same(asked, ['{"ask":[0,1],"sorts":0}', '{"ask":[0,1],"sorts":1}'], 'dir on one part: only its table is written again, and not sorted; lang: sorted too');
  const wrap = () => p.evaluate(() => code.querySelector('.s4-code-actions .s4-button').textContent); await p.evaluate(() => { window.code = document.getElementById('code'); });
  const en = await wrap(); await p.evaluate(() => code.remove()); await p.waitForTimeout(80); await p.evaluate(() => { document.documentElement.lang = 'de'; }); await p.waitForTimeout(250); await p.evaluate(() => document.getElementById('c').append(code)); await p.waitForTimeout(150); const de = await wrap();
  await p.evaluate(() => document.getElementById('d').append(code)); await p.waitForTimeout(150); const fr = await wrap();
  const want = await p.evaluate(() => ['de', 'fr'].map((l) => S4.util.words(document.getElementById(l === 'de' ? 'c' : 'd'))('Wrap'))); same([en, de, fr], ['Wrap', ...want], 'a part that was out of the page when the language changed, and one moved to a part in French');
  same(await p.evaluate(() => [document.querySelector('.s4-upload-list').getAttribute('aria-label'), document.querySelector('#code pre').getAttribute('aria-label')]), ['Dateien', 'Bloc de code'], 'the list of an upload, and code with no name');
  await p.evaluate(() => { document.documentElement.lang = 'en'; }); await p.waitForTimeout(250); const tab = () => p.evaluate(() => document.querySelector('#tabs-tab-menu [data-value="right"]').textContent.trim()), ltr = await tab();
  await p.evaluate(() => { document.getElementById('tabs').dir = 'rtl'; }); await p.waitForTimeout(250); same([ltr, await tab()], ['Close to the Right', 'Close to the Left'], 'the tabs after one stand on the other side where they run from right to left');
  same(await p.evaluate(() => ['fa', 'th', 'ar-SA', 'fa-u-ca-persian'].map((l) => S4.util.intl(l, 'DateTimeFormat', { year: 'numeric', month: 'short', day: 'numeric' }).resolvedOptions().calendar)), ['gregory', 'gregory', 'gregory', 'persian'], 'dates are Gregorian on the whole page, unless its lang asks for another calendar');
  same(await p.evaluate(() => { S4.words('zh', { Table: 'zh' }); S4.words('zh-Hant', { Table: 'zh-Hant' }); const e = document.getElementById('d'); return ['zh-Hant-TW', 'zh-Hans-CN'].map((l) => { e.lang = l; return S4.util.words(e)('Table'); }); }), ['zh-Hant', 'zh'], 'a language is asked for step by step');
  /* a script's digits stand in a row, 0 to 9 */
  same(await p.evaluate(() => { const bad = []; for (let c = 0, from = -1; c < 0xffff; c++) { const t = String.fromCharCode(c); if (!/\p{Nd}/u.test(t)) { from = -1; continue; } if (from < 0 || c - from > 9) from = c; if (S4.util.digits(t) !== (c >> 4 === 0x194 ? t : String(c - from))) bad.push(c.toString(16)); } return bad; }), [], 'the digits of every script but one (Limbu) are read as 0 to 9');
  await p.close();
}
await browser.close(); server.close(); console.log(failed ? `region: ${failed} failed` : 'region: all passed'); process.exit(failed ? 1 : 0);
