#!/usr/bin/env node
/* Orion comes and goes cleanly (round 148, decision 0138). What a page or a framework wrote stays its own, and what leaves the
   page leaves nothing behind:
     parents   starting Orion moves nothing the page wrote and puts no parent around it, on the pages below
     engine    S4.register(name, selector, init) runs once for each element, now and for what is added later; S4.util.live ends when
               the element leaves and starts again when it is back; S4.destroy and S4.init; data-s4-skip; the older register
     mounts    two screens of controls and forms put in and taken out 50 times: nodes, listeners and memory stay flat (Chromium)
     copies    markup copied after Orion drew into it is drawn once, not twice
     words     what an app writes while Orion animates is what stays; an icon follows data-icon, a tooltip can come late
     values    controls follow el.value, checked, and form.reset()
     dialogs   an open dialog taken out of the page lets go of the scroll and the focus
     react     a real React app (tests/fixtures/react): 22 components changed from state and removed, in StrictMode, with nothing
               thrown and nothing stale; onChange heard once; a server's page taken over with data-s4-start="manual"
   Usage: node tests/lifecycle.mjs [--browser=chromium|firefox|webkit] [--root=dir (another copy of Orion)] [--only=part] */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';

const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').slice(k.length + 3);
const here = join(dirname(fileURLToPath(import.meta.url)), '..'), root = resolve(arg('root') || here), name = arg('browser') || 'chromium', only = arg('only');
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const pages = {};   /* pages made here: path -> html */
const server = createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (pages[p]) { r.writeHead(200, { 'content-type': MIME['.html'] }); return r.end(pages[p]); }
  const base = p.startsWith('/tests/') ? here : root, f = join(base, p);
  if (!f.startsWith(base) || !existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const O = `http://127.0.0.1:${server.address().port}`, browser = await pw[name].launch(), fails = [];
const say = (ok, what) => { console.log(`  ${ok ? '✓' : '✗'} ${what}`); if (!ok) fails.push(what); };
const shell = (body, attr = '', head = '') => `<!doctype html><html lang="en" ${attr}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Lifecycle</title><link rel="stylesheet" href="/components/orion.css">${head}</head><body>${body}
<script src="/components/assets/icons-app.js"></script><script src="/components/orion.js"></script></body></html>`;
let made = 0;
const open = async (path, before) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('pageerror', (e) => fails.push(`${path}: page error: ${e.message}`));
  if (before) await page.addInitScript(before);
  await page.goto(O + path, { waitUntil: 'load' }); return page;
};
const make = async (body, attr) => { const p = `/made-${++made}.html`; pages[p] = shell(body, attr); const page = await open(p); if (!/manual/.test(attr || '')) await page.evaluate(() => S4.ready); await page.waitForTimeout(100); return page; };
const part = async (id, fn) => { if (only && only !== id) return; console.log(id); try { await fn(); } catch (e) { fails.push(`${id}: ${e.message}`); console.log('  ✗ ' + e.message.split('\n')[0]); } };
const manual = () => { new MutationObserver((l, o) => { if (document.documentElement) { document.documentElement.setAttribute('data-s4-start', 'manual'); o.disconnect(); } }).observe(document, { childList: true }); };

/* ---------- parents ---------- */
await part('parents', async () => {
  const list = ['accordion', 'app', 'board', 'button-group', 'checkbox', 'chip', 'combobox', 'date-picker', 'dialog', 'form', 'list', 'menu', 'nav-rail', 'number-field', 'password', 'rating', 'search', 'slider', 'table', 'tabs', 'tag-input', 'text-field', 'tree', 'upload'].map((c) => `components/${c}/${c}.html`)
    .concat('demo/index.html', 'templates/tool.html', 'templates/desktop-app.html', 'templates/data-table.html');
  const bad = [], marks = []; let seen = 0;
  for (const u of list) {
    const page = await open('/' + u, manual);
    const r = await page.evaluate(async () => {
      const w = document.createTreeWalker(document.body, 5), was = [], nm = (n) => n.nodeType === 3 ? `"${n.nodeValue.trim().slice(0, 20)}"` : `<${n.tagName.toLowerCase()} class="${n.getAttribute('class') || ''}">`;
      while (w.nextNode()) { const n = w.currentNode; if (n.nodeType === 3 ? n.nodeValue.trim() : n.namespaceURI === 'http://www.w3.org/1999/xhtml') was.push([n, n.parentNode]); }
      await S4.start(); await new Promise((f) => setTimeout(f, 250));
      return { n: was.length, moved: was.filter(([n, p]) => n.isConnected && n.parentNode !== p).map(([n, p]) => `${nm(n)} left ${nm(p)}`),
        marks: [...new Set([...document.querySelectorAll('*')].flatMap((e) => [...e.attributes].map((a) => a.name).filter((a) => /^data-s4[a-z]/.test(a))))] };
    });
    seen += r.n; r.moved.forEach((m) => bad.push(`${u}: ${m}`)); r.marks.forEach((m) => marks.push(`${u}: ${m}`)); await page.close();
  }
  say(seen > 5000 && !bad.length, `${seen} elements and texts on ${list.length} pages keep the parent the page gave them${bad.length ? ': ' + bad.slice(0, 4).join('; ') : ''}`);
  say(!marks.length, `no "already set up" marks are left on them${marks.length ? ': ' + [...new Set(marks)].slice(0, 6).join('; ') : ''}`);
});

/* ---------- engine ---------- */
await part('engine', async () => {
  const page = await make('<main id="m"><div class="x-thing" id="a"></div></main>');
  const r = await page.evaluate(async () => {
    const log = [], tick = () => new Promise((f) => setTimeout(f, 30)), out = {}, m = document.getElementById('m'), take = () => log.splice(0).join(' ');
    let clicks = 0;
    S4.register('thing', '.x-thing', (el) => {
      log.push('init ' + el.id);
      S4.util.live(el, (signal) => { log.push('in ' + el.id); document.addEventListener('ping', () => { clicks++; }, { signal }); return () => log.push('out ' + el.id); });
    });
    S4.register('later', '[data-x-later]', (el) => { log.push('later ' + el.id); });
    out.start = take();
    m.insertAdjacentHTML('beforeend', '<p><span class="x-thing" id="b"></span></p>'); await tick(); out.added = take();
    const b = document.getElementById('b'); m.prepend(b); await tick(); out.moved = take();
    b.remove(); await tick(); out.left = take();
    document.dispatchEvent(new Event('ping')); out.pings = clicks;
    m.append(b); await tick(); out.back = take(); document.dispatchEvent(new Event('ping')); out.pings += ' ' + clicks;
    S4.destroy(m); out.destroyed = take(); document.dispatchEvent(new Event('ping')); out.pings += ' ' + clicks;
    S4.init(m); out.again = take();
    b.setAttribute('data-x-later', ''); await tick(); out.attribute = take();
    m.insertAdjacentHTML('beforeend', '<div data-s4-skip><i class="x-thing" id="c"></i></div>'); await tick(); out.skipped = take();
    S4.register('old', (scope) => { S4.util.all(scope, '.x-old').forEach((el) => { if (S4.util.once(el, 'old')) log.push('old ' + el.id); }); });
    m.insertAdjacentHTML('beforeend', '<b class="x-old" id="d"></b>'); await tick(); S4.init(document); out.old = take();
    S4.register('thing', '.x-thing', () => log.push('twice')); await tick(); out.twice = take();
    return out;
  });
  const want = { start: 'init a in a', added: 'init b in b', moved: '', left: 'out b', back: 'in b', destroyed: 'out a out b', again: 'in a in b', attribute: 'later b', skipped: '', old: 'old d', twice: '', pings: '1 3 3' };
  for (const k of Object.keys(want)) say(r[k] === want[k], `${{ start: 'an element in the page is set up', added: 'so is one added later, once', moved: 'moving it in the page changes nothing', left: 'leaving ends what it held', back: 'coming back starts it again, without a second init', destroyed: 'S4.destroy ends everything inside', again: 'S4.init picks it up', attribute: 'an attribute the selector names counts too', skipped: 'data-s4-skip is left alone', old: 'S4.register(name, init(scope)) still works', twice: 'a pack loaded beside the full bundle sets nothing up twice', pings: 'and its listeners go and come with it' }[k]} (${r[k] || 'nothing'})`);
  /* a body put in place of the old one (pages fetched and swapped), and a document written again with its scripts */
  const swapped = await page.evaluate(async () => { const b = document.createElement('body'); b.innerHTML = '<label class="s4-checkbox"><input type="checkbox"><span class="s4-checkbox-box"></span>A</label><span class="s4-icon" data-icon="search"></span>'; document.body.replaceWith(b); await new Promise((f) => setTimeout(f, 60)); return !!b.querySelector('svg'); });
  say(swapped, 'a new <body> in place of the old one is set up');
  await page.setContent(shell('<div class="s4-text-field" id="sf"><label for="k">Kind</label><select id="k"><option>Card</option></select></div>'), { waitUntil: 'load' }); await page.waitForTimeout(150);
  say(await page.evaluate(() => document.querySelectorAll('#sf .s4-text-field-select').length) === 1, 'a document written again, with its scripts, is set up once');
  await page.close();
});

/* ---------- mounts ---------- */
await part('mounts', async () => {
  if (name !== 'chromium') return console.log('  - counted in Chromium only');
  const page = await open('/demo/index.html'); await page.waitForTimeout(800);
  const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable');
  const count = async () => { for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])); return { nodes: m.Nodes, listeners: m.JSEventListeners, kb: m.JSHeapUsedSize / 1024 }; };
  const html = await page.evaluate(() => { return ['controls', 'forms'].map((n) => { const v = document.querySelector(`.s4-view[data-view="${n}"]`).cloneNode(true); v.querySelectorAll('[data-s4-own]').forEach((e) => e.remove()); return v.innerHTML; }).join(''); });
  const mount = (n) => page.evaluate(async ([h, n]) => {
    const box = document.createElement('div'); document.querySelector('.s4-view[data-view="home"]').append(box); let drawn = 0;
    for (let i = 0; i < n; i++) { box.innerHTML = h; await new Promise((f) => requestAnimationFrame(() => setTimeout(f, 0))); drawn = box.querySelectorAll('[data-s4-own]').length; }
    box.remove(); await new Promise((f) => setTimeout(f, 1200)); return drawn;   /* the longest timer is a password's 900 ms */
  }, [html, n]);
  await mount(5); const a = await count(), drawn = await mount(50), b = await count(), per = (k) => (b[k] - a[k]) / 50;
  say(drawn > 20, `each time Orion draws what it adds (${drawn} elements)`);
  say(per('nodes') < 1 && per('listeners') < 0.5, `50 times in and out: ${per('nodes').toFixed(2)} nodes and ${per('listeners').toFixed(2)} listeners left each time`);
  say(per('kb') < 10, `and ${per('kb').toFixed(1)} KB of memory`);
  await page.close();
  /* a table that draws its rows and its filter, taken out and made again while their menus stay in the page */
  const p2 = await open('/components/filter/filter.html'); await p2.waitForTimeout(1200);
  const cdp2 = await p2.context().newCDPSession(p2); await cdp2.send('Performance.enable');
  const tally = async () => { for (let i = 0; i < 3; i++) await cdp2.send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await cdp2.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])); return [m.Nodes, m.JSEventListeners]; };
  const again = (n) => p2.evaluate(async (n) => {
    const main = document.querySelector('main') || document.body, box = document.createElement('div'); let drawn = 0; window.APPLIED = window.APPLIED || [];
    document.body.append(document.getElementById('fx-add'), document.getElementById('fx-sort'));
    document.querySelectorAll('#fx, .s4-table-wrap').forEach((e) => e.remove()); main.append(box);
    for (let i = 0; i < n; i++) {
      box.innerHTML = '<div class="s4-filter" id="fx" data-for="#fx-table" aria-label="Filter"><div class="s4-filter-bar"><button class="s4-button" type="button" data-filter-add data-menu="fx-add">Add Filter</button><button class="s4-button" type="button" data-filter-sort data-menu="fx-sort"><span class="s4-filter-sort-label">Sort</span></button></div><div class="s4-filter-active" hidden></div><p class="s4-filter-count"></p></div><div class="s4-table-wrap" style="max-block-size:300px"><table class="s4-table" id="fx-table"><caption>Things</caption><thead><tr><th scope="col" data-field="name" data-sort>Name</th><th scope="col" data-field="year" data-sort>Year</th></tr></thead><tbody></tbody></table></div>';
      const t = S4.table(document.getElementById('fx-table'), {}); t.setRows(Array.from({ length: 200 }, (x, k) => ({ id: k, name: 'Thing ' + k, year: 1900 + k % 90 })));
      const f = S4.filter(document.getElementById('fx'), { facets: [{ field: 'year', label: 'Year', type: 'range', min: 1800, max: 2000 }] }), was = f.after, mine = APPLIED.length + i; f.after = function () { APPLIED.push(mine); return was.apply(this, arguments); };
      await new Promise((f) => requestAnimationFrame(() => setTimeout(f, 20))); drawn = box.querySelectorAll('tbody tr').length;
    }
    APPLIED.length = 0; const menu = document.getElementById('fx-sort'); S4.util.emit(menu, 's4-select', { value: 'year' }); const heard = APPLIED.length;
    box.remove(); await new Promise((f) => setTimeout(f, 1200)); return { drawn, heard };
  }, n);
  await again(4); const c = await tally(), t = await again(25), d = await tally();
  say(t.drawn > 5 && (d[0] - c[0]) / 25 < 2 && (d[1] - c[1]) / 25 < 0.5, `a table of data with its filter, 25 times: ${((d[0] - c[0]) / 25).toFixed(1)} nodes and ${((d[1] - c[1]) / 25).toFixed(1)} listeners left each time (${t.drawn} rows drawn)`);
  say(t.heard === 1, `a menu that stays in the page is heard by the filter that is there, once (${t.heard})`);
  await p2.close();
});

/* ---------- copies ---------- */
await part('copies', async () => {
  for (const c of ['button-group', 'tabs', 'slider', 'text-field', 'nav-rail', 'number-field', 'date-picker', 'password', 'combobox', 'tag-input']) {
    const page = await open(`/components/${c}/${c}.html`); await page.evaluate(() => S4.ready); await page.waitForTimeout(250);
    const r = await page.evaluate(async () => {
      const m = document.querySelector('main') || document.body, box = document.createElement('div'), n = (e) => e.querySelectorAll('[data-s4-own]').length; m.normalize();
      const from = m.cloneNode(true); from.querySelectorAll('dialog, [popover]').forEach((e) => e.remove()); const was = n(from); from.querySelectorAll('[id]').forEach((e) => { e.id += '-copy'; });
      box.append(...from.childNodes); document.body.append(box); await new Promise((f) => setTimeout(f, 300)); return [was, n(box)];
    });
    say(r[0] > 0 && Math.abs(r[0] - r[1]) <= 2, `${c}: a copy has what Orion draws once (${r[1]} parts, ${r[0]} in the original)`);
    await page.close();
  }
});

/* ---------- words ---------- */
await part('words', async () => {
  const page = await make('<main><h1 id="t">One</h1><b id="n">10</b><button class="s4-button" id="b" type="button">Save</button><button class="s4-icon-button" aria-label="Go" id="i" type="button"><span class="s4-icon" data-icon="add"></span></button></main>');
  const r = await page.evaluate(async () => {
    const wait = (n) => new Promise((f) => setTimeout(f, n)), $ = (i) => document.getElementById(i), out = {};
    S4.transition.swap($('t'), 'Two'); await wait(40); $('t').textContent = 'Three'; await wait(500); out.swap = $('t').textContent;
    S4.transition.roll($('n'), '20'); await wait(40); $('n').textContent = '30'; await wait(700); out.roll = $('n').textContent;
    const icon = document.querySelector('#i .s4-icon'), was = icon.innerHTML; icon.setAttribute('data-icon', 'close'); await wait(60); out.icon = icon.innerHTML !== was && icon.querySelectorAll('svg').length;
    return out;
  });
  say(r.swap === 'Three', `text written during a cross-fade stays (${r.swap})`); say(r.roll === '30', `and during a roll (${r.roll})`); say(r.icon === 1, 'an icon whose data-icon changes is drawn again');
  await page.evaluate(() => document.getElementById('b').setAttribute('data-tooltip', 'Save the bill')); await page.waitForTimeout(60);
  await page.locator('#b').hover(); await page.waitForTimeout(1200);
  say(await page.evaluate(() => [...document.querySelectorAll('.s4-tooltip')].some((t) => t.textContent.includes('Save the bill') && getComputedStyle(t).visibility !== 'hidden' && t.getClientRects().length)), 'a tooltip added after the start shows');
  await page.close();
  /* a tag input whose row is in the markup is still a field: its error, its name for a screen reader, and one with no row too */
  const f = (id, row) => `<div class="s4-text-field s4-tag-input" id="${id}" data-error="Add a topic."><label for="${id}-i">Topics</label>${row ? '<div class="s4-tag-input-row">' : ''}<input id="${id}-i" required>${row ? '</div>' : ''}<div class="s4-text-field-supporting">What it covers.</div></div>`;
  const p2 = await make(`<main>${f('ta', 1)}${f('tb')}</main>`), t = await p2.evaluate(async () => { const see = () => ['ta', 'tb'].map((i) => { const x = document.getElementById(i), s = x.querySelector('.s4-text-field-supporting'), c = document.getElementById(i + '-i'); return `${s.textContent}${c.getAttribute('aria-invalid')}${(c.getAttribute('aria-describedby') || '').includes(s.id) && !!s.id}`; }).join(' '); const a = see(); document.querySelectorAll('[data-error]').forEach((x) => x.removeAttribute('data-error')); await new Promise((r) => setTimeout(r, 60)); return [a, see()]; });
  say(t[0] === 'Add a topic.truetrue Add a topic.truetrue' && t[1] === 'What it covers.nulltrue What it covers.nulltrue', `a tag input says its error and then its help again, with its row written or not (${t.join(' | ')})`);
  await p2.close();
});

/* ---------- values ---------- */
await part('values', async () => {
  const page = await make(`<main><form class="s4-form" id="f">
    <div class="s4-slider" id="sl"><input type="range" min="0" max="10" value="4" aria-label="Size"></div>
    <div class="s4-text-field" id="no"><label for="n1">Copies</label><input type="number" id="n1" value="1000"></div>
    <div class="s4-text-field" id="se"><label for="s1">Pick</label><select id="s1"><option value="a" selected>Apple</option><option value="b">Pear</option></select></div>
    <div class="s4-text-field" id="da"><label for="d1">Due</label><input type="date" id="d1" value="2026-03-04"></div>
    <div class="s4-text-field" id="ar"><label for="a1">Note</label><textarea id="a1" maxlength="40" data-counter>Hi</textarea></div>
    <div class="s4-table-wrap"><table class="s4-table" id="tb"><thead><tr><th data-check><label class="s4-checkbox"><input type="checkbox" aria-label="Select All"><span class="s4-checkbox-box"></span></label></th><th scope="col">Payee</th></tr></thead><tbody>${['One', 'Two'].map((x) => `<tr><td data-check><label class="s4-checkbox"><input type="checkbox" aria-label="Select ${x}"><span class="s4-checkbox-box"></span></label></td><td>${x}</td></tr>`).join('')}</tbody></table></div>
  </form></main>`);
  const see = () => page.evaluate(async () => { await new Promise((f) => setTimeout(f, 60)); const $ = (s) => document.querySelector(s), h = $('#tb thead input'); return { slider: $('#sl .s4-slider-value').textContent, number: $('#n1').value.replace(/\D/g, ''), select: $('#se .s4-text-field-select').textContent.trim(), date: $('#d1').value, table: h.checked ? 'all' : h.indeterminate ? 'some' : 'none' }; });
  const was = await see();
  await page.evaluate(() => { const $ = (s) => document.querySelector(s); $('#sl input').value = 9; $('#n1').value = 2000; $('#s1').value = 'b'; $('#d1').value = '2026-05-06'; $('#tb tbody input').checked = true; });
  const now = await see(); await page.evaluate(() => document.getElementById('f').reset()); const back = await see();
  say(JSON.stringify(now) === JSON.stringify({ slider: '9', number: '2000', select: 'Pear', date: '2026-05-06', table: 'some' }), `controls show what the app sets (${Object.values(now).join(', ')})`);
  say(JSON.stringify(back) === JSON.stringify(was) && was.select === 'Apple', `and form.reset() brings the first values back (${Object.values(back).join(', ')})`);
  await page.close();
});

/* ---------- dialogs ---------- */
await part('dialogs', async () => {
  const page = await make('<main id="m" style="min-block-size:300vh"><button class="s4-button" id="o" type="button">Open</button><div id="box"><dialog class="s4-dialog" id="d" aria-label="Question"><h2 class="s4-dialog-title">Sure?</h2><div class="s4-dialog-actions"><button class="s4-button" type="button">Yes</button></div></dialog></div></main>');
  const r = await page.evaluate(async () => {
    const wait = (n) => new Promise((f) => setTimeout(f, n)), root = document.documentElement, o = document.getElementById('o'); o.focus();
    S4.dialog.open(document.getElementById('d'), { from: o }); await wait(500); const locked = root.hasAttribute('data-s4-modal');
    document.getElementById('box').replaceChildren(); await wait(200); scrollTo(0, 300); await wait(60);
    return { locked, after: root.hasAttribute('data-s4-modal'), y: Math.round(scrollY), focus: document.activeElement === document.body ? 'body' : document.activeElement.id };
  });
  say(r.locked && !r.after && r.y === 300, `an open dialog taken out lets the page scroll again (${r.y})`); say(r.focus !== 'body', `and the focus is on the page, not lost (${r.focus})`);
  await page.close();
});

/* ---------- react ---------- */
await part('react', async () => {
  const scripts = '<script src="/tests/fixtures/react/react.js"></script><script src="/tests/fixtures/react/app.js"></script>';
  pages['/react.html'] = shell('<main id="root"></main>').replace('</body>', scripts + '</body>');
  let page = await open('/react.html'); await page.evaluate(() => S4.ready);
  const out = await page.evaluate(() => runCases()), names = Object.keys(out);
  for (const n of names) { const c = out[n], ok = !c.log.length && !c.left && (c.want == null || c.shown === c.want); say(ok, n + (ok ? '' : `: shows ${JSON.stringify(c.shown)}, wants ${JSON.stringify(c.want)}; ${c.log.join(' | ')} ${c.left ? 'left ' + c.left : ''}`)); }
  say(/^9(0%)? 9$|^0\.9 9$/.test(out['a slider follows the state'].shown), `the slider's fill and bubble too (${out['a slider follows the state'].shown})`);
  await page.close();
  page = await open('/react.html'); await page.evaluate(async () => { await S4.ready; mountControls(); await new Promise((f) => setTimeout(f, 200)); });
  await page.locator('#n1').fill('12'); await page.locator('#pick tbody input').first().click({ force: true }); await page.waitForTimeout(100);
  await page.locator('#controls .s4-text-field-select').click(); await page.waitForTimeout(400); await page.getByRole('option', { name: 'Pear' }).or(page.locator('.s4-menu-item:visible', { hasText: 'Pear' })).first().click(); await page.waitForTimeout(200);
  const r = await page.evaluate(() => ({ said: SAID.join(' '), box: document.querySelector('#pick tbody input').checked, row: document.querySelector('#pick tbody tr').getAttribute('aria-selected'), n: document.getElementById('n1').value, s: document.getElementById('s1').value }));
  say(r.said === 'n12 xtrue sb' && r.box && r.row === 'true' && r.n === '12' && r.s === 'b', `typing, ticking a row and picking reach React once each (${JSON.stringify(r)})`);
  await page.close();
  const ssr = '<div id="ssr"><div class="s4-app"><header class="s4-top-app-bar"><h1 class="s4-app-bar-title">One</h1></header><nav class="s4-nav-bar" aria-label="Main"><a class="s4-nav-item" href="#a" aria-current="page"><span class="s4-icon" data-icon="home"></span><span class="s4-nav-label">A</span></a></nav><main><div class="s4-text-field"><label for="hq">Name</label><input id="hq"></div><div class="s4-button-group" data-connected="" aria-label="View"><button aria-pressed="true">Day</button></div></main></div></div>';
  pages['/ssr.html'] = shell(ssr, 'data-s4-start="manual"').replace('</body>', scripts + '</body>');
  page = await open('/ssr.html'); const s = await page.evaluate(async () => ({ early: !!document.querySelector('#ssr svg'), said: await hydrate(), icon: !!document.querySelector('#ssr .s4-icon svg'), same: document.querySelectorAll('#ssr .s4-app').length }));
  say(!s.early && !s.said.length && s.icon && s.same === 1, `a server's page is taken over as it was written, then S4.start() sets it up (${s.said.join(' | ') || 'nothing said'})`);
  await page.close();
});

await browser.close(); server.close();
console.log(fails.length ? `\nlifecycle: ${fails.length} failed\n- ${fails.join('\n- ')}` : '\nlifecycle: ok'); process.exit(fails.length ? 1 : 0);
