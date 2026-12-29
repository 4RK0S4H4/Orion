#!/usr/bin/env node
/* Orion where a page is not only its own (decision 0151), in a real browser:
     csp       a Content-Security-Policy with no unsafe-inline and no unsafe-eval: every component page and template is served with what it
               writes inline moved to files, used a little, and nothing of Orion's is refused; colors, icons, tables, charts and trees look
               as they should; a page that lets scripts in by a nonce alone gets its colors too
     events    every control says s4-change once for each thing a person does, with its value; the names it had until 3.0 still come
     modules   importing touches nothing, S4.start() sets the page up, orion/auto does it by itself, a script tag beside it is no second Orion
     react     examples/react as it stands: drawn in the page and taken over from the server, with nothing refused, thrown or left behind
     copies    markup that comes, goes and comes back as copies: htmx (swaps, its history) and Turbo (visits, its cache)
   react needs npm install --prefix examples/react, copies npm install --prefix tests/frameworks; without them the part fails with
   S4_EXPECT_DEPS=1 (CI) and is skipped by name otherwise.
   Usage: node tests/frameworks.mjs [--browser=chromium|firefox|webkit] [--only=part] [--shots=dir] */
import { readFileSync, existsSync, statSync, readdirSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';

const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').slice(k.length + 3);
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), name = arg('browser') || 'chromium', only = arg('only').split(',').filter(Boolean), shots = arg('shots');
let pw; try { pw = await import('playwright'); } catch { pw = createRequire(resolve('x.js'))('playwright'); }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
/* no unsafe-inline, no unsafe-eval. data: pictures are Orion's check marks and ticks, blob: the previews of files a person picks (docs/frameworks.md) */
const STRICT = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-src 'self'; base-uri 'none'; object-src 'none'";
const made = {};   /* path -> { body, type, csp } made here */
/* a page with nothing inline: its <style>, <script>, style="" and onclick="" are files, as an app under such a policy writes it */
function strict(html, path) {
  const rules = [], css = [], on = [], dir = path.slice(0, path.lastIndexOf('/') + 1), base = path.slice(dir.length).replace(/\W/g, '_'); let n = 0;
  const file = (ext, body) => { const f = `${dir}~${base}-${++n}.${ext}`; made[f] = { body, type: MIME['.' + ext] }; return f; };
  const parts = html.split(/(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<!--[\s\S]*?-->)/gi);
  const out = parts.map((p) => {
    if (/^<!--/.test(p)) return '';
    if (/^<style/i.test(p)) return `<link rel="stylesheet" href="${file('css', p.replace(/^<style\b[^>]*>|<\/style>$/gi, ''))}">`;
    if (/^<script/i.test(p)) { const tag = p.match(/^<script\b[^>]*>/i)[0]; if (/\bsrc=/.test(tag) || /type="(?!module|text\/javascript)/.test(tag)) return p; return tag.replace(/>$/, ` src="${file('js', p.slice(tag.length, -9))}">`) + '</script>'; }
    return p.replace(/<[a-zA-Z](?:"[^"]*"|'[^']*'|[^"'>])*>/g, (tag) => tag.replace(/\sstyle=(?:"([^"]*)"|'([^']*)')/g, (m, a, b) => { rules.push(`[data-t-i="${rules.length}"]{${(a ?? b).replace(/&quot;/g, '"')}}`); return ` data-t-i="${rules.length - 1}"`; })
      .replace(/\son([a-z]+)="([^"]*)"/g, (m, ev, code) => { on.push(`document.querySelector('[data-t-on="${on.length}"]').addEventListener('${ev}', function (event) { ${code.replace(/&quot;/g, '"')} });`); return ` data-t-on="${on.length - 1}"`; }));
  }).join('');
  if (rules.length) css.push(`<link rel="stylesheet" href="${file('css', rules.join('\n'))}">`);
  return out.replace('</head>', css.join('') + '</head>').replace('</body>', (on.length ? `<script src="${file('js', on.join('\n'))}"></script>` : '') + '</body>');
}
const serve = (q, r) => {
  const u = new URL(q.url, 'http://x'), p = decodeURIComponent(u.pathname), it = made[p], f = join(root, p);
  if (it) { r.writeHead(200, { 'content-type': it.type || MIME['.html'], 'cache-control': 'no-store', ...(it.csp ? { 'content-security-policy': it.csp } : {}) }); return r.end(it.body); }
  if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  if (u.searchParams.has('strict')) { r.writeHead(200, { 'content-type': MIME['.html'], 'cache-control': 'no-store', 'content-security-policy': STRICT }); return r.end(strict(readFileSync(f, 'utf8'), p)); }
  r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream', 'cache-control': 'max-age=60' }); r.end(readFileSync(f));
};
const listen = (fn) => new Promise((ok) => { const s = createServer(fn); s.listen(0, '127.0.0.1', () => ok([s, `http://127.0.0.1:${s.address().port}`])); });
const [server, O] = await listen(serve), browser = await pw[name].launch(), fails = [];
const say = (ok, what) => { console.log(`  ${ok ? '✓' : '✗'} ${what}`); if (!ok) fails.push(what); };
const part = async (id, fn) => { if (only.length && !only.includes(id)) return; const t = Date.now(); console.log(id); try { await fn(); } catch (e) { fails.push(`${id}: ${e.message.split('\n')[0]}`); console.log('  ✗ ' + e.stack.split('\n').slice(0, 4).join('\n    ')); } console.log(`  (${((Date.now() - t) / 1000).toFixed(0)} s)`); };
const pause = (n) => new Promise((f) => setTimeout(f, n));
const watch = () => { window.__refused = []; document.addEventListener('securitypolicyviolation', (e) => { window.__refused.push({ what: e.effectiveDirective, blocked: e.blockedURI, from: (e.sourceFile || '').replace(location.origin, ''), line: e.lineNumber, sample: e.sample, at: e.target && e.target.outerHTML ? e.target.outerHTML.slice(0, 160) : '' }); }); };
const open = async (url, { width = 1280, before = [], dark, until = 'load' } = {}) => {
  const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: dark ? 'dark' : 'light' }); page.said = [];
  page.on('pageerror', (e) => page.said.push('error: ' + e.message)); page.on('console', (m) => { if (/^(error|warning)$/.test(m.type())) page.said.push(m.text()); });
  await page.addInitScript(watch); for (const b of before) await page.addInitScript(b);
  await page.goto(url, { waitUntil: until }); return page;
};
/* taking a picture in WebKit puts a <style> of the browser driver's own in the page, which a strict policy refuses: what the picture adds is not counted */
const shot = async (page, id) => {
  if (!shots) return; mkdirSync(shots, { recursive: true });
  const said = page.said.length, n = await page.evaluate(() => window.__refused.length); await page.screenshot({ path: join(shots, `${id}-${name}.png`) }); await pause(50);
  page.said.length = said; await page.evaluate((n) => { window.__refused.length = n; }, n);
};
const shell = (body, { head = '', attr = '', scripts = '<script src="/components/assets/icons.js"></script><script src="/components/orion.js"></script>' } = {}) => `<!doctype html><html lang="en" ${attr}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Frameworks</title><link rel="stylesheet" href="/components/orion.css">${head}</head><body>${body}${scripts}</body></html>`;
const need = (dir) => { const at = join(root, dir, 'node_modules'); if (existsSync(at)) return at; if (process.env.S4_EXPECT_DEPS) throw new Error(`npm install --prefix ${dir} first`); console.log(`  - skipped: npm install --prefix ${dir} first`); return null; };

/* ---------- strict security ---------- */
await part('csp', async () => {
  const pages = readdirSync(join(root, 'components')).filter((d) => existsSync(join(root, 'components', d, d + '.html'))).map((d) => `components/${d}/${d}.html`).concat(readdirSync(join(root, 'templates')).filter((f) => f.endsWith('.html') && f !== 'index.html').map((f) => 'templates/' + f));
  const bad = [], todo = pages.slice(); let used = 0;
  await Promise.all([0, 1, 2].map(async () => {
    for (let u; (u = todo.shift());) {
      const page = await open(`${O}/${u}?strict`);
      try {
        const pressed = await page.evaluate(async () => {
          const wait = (n) => new Promise((f) => setTimeout(f, n)); await S4.ready; await wait(120); let n = 0;
          const main = document.body;
          for (const s of ['.s4-tab[aria-selected="false"]', '.s4-button-group[data-select] > [aria-pressed="false"]', '[data-toggle]', 'summary', '[data-expand]', '.s4-text-field-select', '.s4-table-sort', '.s4-chip[data-type="filter"]', '.s4-tree-toggle', '[data-menu]', '[data-dialog]', '[data-sheet]']) {
            const b = [...main.querySelectorAll(s)].find((x) => x.getClientRects().length && !x.disabled); if (!b) continue;
            b.click(); n++; await wait(40);
            document.querySelectorAll('dialog[open]').forEach((d) => S4.dialog.close(d, '')); document.querySelectorAll('.s4-menu').forEach((m) => S4.menu.close(m, false)); await wait(40);
          }
          return n;
        }); used += pressed;
      } catch (e) { bad.push(`${u}: ${e.message.split('\n')[0]}`); }
      /* what a page's own demo script writes as style="" is the page's: Orion's files are what must hold (and a refusal that names no file) */
      const refused = (await page.evaluate(() => window.__refused)).filter((v) => !/~\w+-\d+\.js/.test(v.from));
      if (refused.length) bad.push(`${u}: ${refused.length} refused, the first: ${JSON.stringify(refused[0])}`);
      const said = page.said.filter((t) => !/Content.Security.Policy|Refused to|violates the following|favicon|^S4 chart #ch-/i.test(t)); if (said.length) bad.push(`${u}: ${said[0].slice(0, 200)}`);
      await page.close();
    }
  }));
  say(!bad.length && used > 60, `${pages.length} pages, ${used} things pressed on them, and nothing of Orion's is refused${bad.length ? ':\n    ' + bad.slice(0, 14).join('\n    ') : ''}`);

  made['/csp.html'] = { csp: STRICT, body: shell(`<main><button class="s4-button" id="b" type="button">Save</button><section data-accent="green"><button class="s4-button" id="g" type="button">Go</button></section>
    <button class="s4-icon-button" aria-label="Open" id="i"><span class="s4-icon" data-icon="chevron-down"></span></button>
    <div class="s4-table-wrap"><table class="s4-table" id="t"><caption>Bills</caption><thead><tr><th scope="col" data-field="name" data-pin="start" data-primary>Payee</th>${'abcdefgh'.split('').map((f) => `<th scope="col" data-field="${f}">Column ${f}</th>`).join('')}</tr></thead><tbody></tbody></table></div>
    <figure class="s4-chart" id="c" data-type="column" data-labels="Jun,Jul,Aug" data-values="820,640,910" data-name="Spending"><figcaption class="s4-chart-title">Spending</figcaption></figure>
    <ul class="s4-tree" id="tr" aria-label="Files"><li class="s4-tree-item" data-lazy aria-expanded="false"><div class="s4-tree-row"><span class="s4-tree-label">Notes</span></div></li></ul></main>`) };
  const page = await open(O + '/csp.html');
  const r = await page.evaluate(async () => {
    const wait = (n) => new Promise((f) => setTimeout(f, n)), $ = (i) => document.getElementById(i), color = (e) => getComputedStyle(e).backgroundColor, out = {}; await S4.ready;
    out.was = color($('b')); S4.theme({ seed: '#0b57d0' });
    for (let n = 0; n < 60 && (!window.M3Color || color($('b')) === out.was); n++) await wait(50);
    out.now = color($('b')); out.green = color($('g')); out.styles = document.querySelectorAll('style').length;
    const t = S4.table($('t')); t.setRows(Array.from({ length: 30 }, (x, k) => Object.fromEntries([['id', k], ['name', 'Payee ' + k], ...'abcdefgh'.split('').map((f) => [f, 'words that are long ' + k])]))); const w = $('t').closest('.s4-table-wrap'); w.style.maxInlineSize = '800px'; await wait(300);
    out.cols = [...$('t').querySelectorAll('col')].map((c) => Math.round(parseFloat(c.style.width))); const c = $('t').tBodies[0].querySelector('td[data-pin]'); w.scrollLeft = 200; await wait(100);
    out.pinned = [Math.round(c.getBoundingClientRect().left - w.getBoundingClientRect().left), Math.round(w.scrollLeft)];
    out.arms = getComputedStyle(document.querySelector('#i .s4-arms')).getPropertyValue('--_lift').trim(); out.bars = $('c').querySelectorAll('svg path, svg rect').length;
    S4.tree.load($('tr'), () => new Promise(() => {})); S4.tree.open($('tr').querySelector('.s4-tree-item'), true); await wait(100); const load = $('tr').querySelector('.s4-tree-loading .s4-tree-row'); out.depth = load && load.style.getPropertyValue('--_depth');
    out.mine = window.__refused.length; document.body.insertAdjacentHTML('beforeend', '<i style="color:red">x</i>'); await wait(60); out.caught = window.__refused.length; return out;
  });
  say(r.now !== r.was && r.now !== r.green && !r.styles, `S4.theme colors the page and a region of it, with no <style> element (${r.was}, then ${r.now}, a region ${r.green})`);
  say(r.cols.length === 9 && r.cols.every((n) => n > 40) && Math.abs(r.pinned[0]) < 3 && r.pinned[1] > 100, `a table keeps its column widths and its pinned column (${r.cols}; ${r.pinned})`); say(r.arms === '-6px' && r.bars > 3 && r.depth === '1', `a chevron can bend, a chart is drawn, a loading row stands at its depth (${r.arms}, ${r.bars} shapes, ${r.depth})`);
  say(r.mine === 0 && r.caught > 0, `nothing of it was refused, and this test sees what is (${r.mine}, ${r.caught})`); await shot(page, 'csp'); await page.close();
  /* scripts let in by a nonce alone: what Orion fetches carries it. The head's own line is the one the page on frameworks gives */
  const painted = readFileSync(join(root, 'docs/foundations/frameworks.md'), 'utf8').match(/^\(function \(k\).*\('app-key'\);$/m)[0];
  made['/nonce.html'] = { csp: "default-src 'none'; script-src 'nonce-abc123'; style-src 'self'; img-src 'self' data:; font-src 'self'", body: shell('<main><button class="s4-button" id="b" type="button">Save</button><span class="s4-icon" data-icon="home"></span></main>', { head: `<script nonce="abc123">${painted}</script>`, scripts: '<script nonce="abc123" src="/components/assets/icons-site.js"></script><script nonce="abc123" src="/components/orion.min.js"></script>' }) };
  const p2 = await open(O + '/nonce.html', { before: [() => localStorage.setItem('app-key:color', ':root { --md-sys-color-primary: #010203 }')] }), n = await p2.evaluate(async () => { await S4.ready; const ink = () => getComputedStyle(document.documentElement).getPropertyValue('--md-sys-color-primary').trim(), first = ink(); S4.icon.set(document.querySelector('.s4-icon'), 'calendar'); S4.theme({ seed: '#0b57d0' }); for (let i = 0; i < 60 && !(window.M3Color && document.querySelector('.s4-icon svg')); i++) await new Promise((f) => setTimeout(f, 50)); return { color: !!window.M3Color, icon: !!document.querySelector('.s4-icon svg'), refused: window.__refused.length, first, then: ink() !== first, sheets: document.adoptedStyleSheets.filter((s) => s === window.S4_PAINTED).length }; });
  say(n.color && n.icon && !n.refused && n.first === '#010203' && n.then && n.sheets === 1, `with scripts by nonce alone, a picked color is there before the first paint, the color engine and the full icon set come (${JSON.stringify(n)})`); await p2.close();
  /* Mono picked while the color engine is still on its way: the color painted first goes at once, and stays gone when the engine is there */
  const p3 = await browser.newPage(); const said = []; p3.on('pageerror', (e) => said.push(e.message)); await p3.addInitScript(() => localStorage.setItem('app-key:color', ':root { --md-sys-color-primary: #010203 }'));
  let release; const held = new Promise((f) => { release = f; }); await p3.route('**/m3color.js', async (route) => { await held; await route.continue(); }); await p3.goto(O + '/nonce.html'); const ink3 = () => p3.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--md-sys-color-primary').trim());
  const painted3 = await ink3(); await p3.evaluate(async () => { await S4.ready; S4.theme.restore('app-key', { seed: '#0b57d0' }); S4.theme({ seed: null }); }); const mono = await ink3(); release(); await p3.waitForFunction(() => window.M3Color); await pause(200); const then3 = await ink3();
  say(painted3 === '#010203' && mono !== painted3 && then3 === mono && !said.length, `Mono picked before the color engine is there takes the painted color away (${painted3}, ${mono}, ${then3}${said.length ? '; ' + said[0] : ''})`); await p3.close();
});

/* ---------- one event ---------- */
await part('events', async () => {
  made['/events.html'] = { body: shell(`<main>
    <button class="s4-button" id="toggle" type="button" data-toggle>Mute</button><button class="s4-icon-button" id="icon" type="button" data-toggle aria-label="Favorite"><span class="s4-icon" data-icon="star"></span></button>
    <label class="s4-checkbox" id="check"><input type="checkbox"><span class="s4-checkbox-box"></span>Paid</label><label class="s4-switch" id="switch"><input type="checkbox" role="switch"><span class="s4-switch-track"><span class="s4-switch-handle"></span></span>Autopay</label>
    <label class="s4-radio" id="radio"><input type="radio" name="r" value="weekly"><span class="s4-radio-ring"></span>Weekly</label>
    <div class="s4-button-group" id="group" data-connected data-select="single" aria-label="View"><button class="s4-button" type="button" value="day" aria-pressed="true">Day</button><button class="s4-button" type="button" value="week" aria-pressed="false">Week</button></div>
    <button class="s4-chip" id="chip" type="button" data-type="filter">Overdue</button>
    <div class="s4-text-field" id="text"><label for="text-i">Name</label><input id="text-i"></div>
    <div class="s4-text-field" id="select"><label for="select-i">Kind</label><select id="select-i"><option value="a">Apple</option><option value="b">Pear</option></select></div>
    <div class="s4-text-field s4-number-field" id="number"><label for="number-i">People</label><input id="number-i" value="2"></div>
    <div class="s4-text-field s4-time-field" id="time"><label for="time-i">Time</label><input id="time-i"></div>
    <div class="s4-text-field" id="date"><label for="date-i">Due</label><input id="date-i" type="date" value="2026-11-04"></div>
    <div class="s4-text-field s4-combobox" id="combo"><label for="combo-i">Country</label><input id="combo-i"><template><option value="ie">Ireland</option><option value="is">Iceland</option></template></div>
    <div class="s4-text-field s4-tag-input" id="tags"><label for="tags-i">Topics</label><div class="s4-tag-input-row"><input id="tags-i"></div></div>
    <div class="s4-slider" id="slider"><input type="range" min="0" max="10" value="4" aria-label="Size"></div>
    <div class="s4-month" id="month" data-month="2026-11" aria-label="Schedule"></div>
    <div class="s4-tabs" id="tabs" role="tablist" aria-label="Bill"><button class="s4-tab" type="button" role="tab" aria-selected="true" aria-controls="p1">One</button><button class="s4-tab" type="button" role="tab" aria-selected="false" aria-controls="p2">Two</button></div><div role="tabpanel" id="p1">1</div><div role="tabpanel" id="p2" hidden>2</div>
    <ul class="s4-list" id="list" role="listbox" aria-label="Bills"><li class="s4-list-item" role="option" aria-selected="true" data-value="one">One</li><li class="s4-list-item" role="option" aria-selected="false" data-value="two">Two</li></ul>
    <ul class="s4-tree" id="tree" aria-label="Files"><li class="s4-tree-item" data-id="a"><div class="s4-tree-row"><span class="s4-tree-label">A</span></div></li><li class="s4-tree-item" data-id="b"><div class="s4-tree-row"><span class="s4-tree-label">B</span></div></li></ul>
    <div class="s4-table-wrap"><table class="s4-table" id="table"><thead><tr><th data-check><label class="s4-checkbox"><input type="checkbox" aria-label="Select All"><span class="s4-checkbox-box"></span></label></th><th scope="col">Payee</th></tr></thead><tbody><tr><td data-check><label class="s4-checkbox"><input type="checkbox" aria-label="Select One"><span class="s4-checkbox-box"></span></label></td><td>One</td></tr></tbody></table></div>
    <div class="s4-text-field" id="many"><label for="many-i">Kinds</label><select id="many-i" multiple><option value="a">Apple</option><option value="b">Pear</option><option value="c">Plum</option></select></div>
    <div class="s4-text-field s4-color-field" id="color"><label for="color-i">Color</label><input id="color-i" value="#0B57D0"></div><div class="s4-text-field s4-code-field" id="code"><label for="code-i">Code</label><input id="code-i"></div>
    <div class="s4-slider" id="exact" data-value="heading"><div class="s4-slider-head"><label for="exact-r">Limit</label><input id="exact-i" inputmode="numeric"></div><input type="range" id="exact-r" min="0" max="5000" value="1500"></div>
    <div class="s4-table-wrap"><table class="s4-table" id="cells"><thead><tr><th scope="col" data-field="name">Payee</th><th scope="col" data-field="n" data-edit="number">Amount</th></tr></thead><tbody></tbody></table></div>
    <div class="s4-filter" id="filter" data-for="#cells"><div class="s4-filter-bar"><div class="s4-search" id="find"><input type="search" aria-label="Search"></div><button class="s4-button" type="button" data-filter-panel data-sheet="filter-panel">All Filters</button></div></div>
    <dialog class="s4-side-sheet" data-modeless id="filter-panel" aria-label="Filters"><div class="s4-filter-facets"></div></dialog>
  </main>`) };
  const page = await open(O + '/events.html');
  await page.evaluate(async () => { await S4.ready; window.HEARD = []; for (const n of ['s4-change', 's4-toggle', 's4-select']) document.addEventListener(n, (e) => HEARD.push({ n, on: e.target.id || (e.target.closest('[id]') || {}).id, d: JSON.parse(JSON.stringify(e.detail, (k, v) => (v instanceof Node ? '<node>' : v))) })); });
  await page.evaluate(() => { S4.table(document.getElementById('cells')).setRows([{ id: 1, name: 'A', n: 1500 }, { id: 2, name: 'B', n: 3000 }]); S4.filter(document.getElementById('filter'), { facets: [{ field: 'n', label: 'Amount', type: 'range' }], onChange: () => { window.RAN++; } }); }); await pause(400);
  const take = async () => { await pause(120); return page.evaluate(() => HEARD.splice(0)); };
  const type = async (sel, text) => { await page.locator(sel).fill(''); await page.locator(sel).pressSequentially(text); await page.keyboard.press('Tab'); };
  const does = async (id, act, want, { value = true } = {}) => { await take(); await act(); const all = await take(), mine = all.filter((h) => h.n === 's4-change' && h.on === id), last = mine[mine.length - 1]; say(mine.length === 1 && JSON.stringify(value ? last.d.value : last.d.type) === JSON.stringify(want), `${id}: ${JSON.stringify(mine.map((h) => h.d)).slice(0, 180) || 'nothing'}`); return all; };
  const a = await does('toggle', () => page.click('#toggle'), true); say(a.some((h) => h.n === 's4-toggle' && h.d.pressed === true), 'a toggle still says s4-toggle { pressed }, its name until 4.0');
  await does('icon', () => page.click('#icon'), true); await does('check', () => page.click('#check'), true); await does('switch', () => page.click('#switch'), true); await does('radio', () => page.click('#radio'), 'weekly');
  await does('group', () => page.click('#group [value=week]'), 'week'); await does('chip', () => page.click('#chip'), true);
  await does('text', () => type('#text-i', 'Mara'), 'Mara');
  await does('select', async () => { await page.click('#select .s4-text-field-select'); await pause(400); await page.locator('.s4-menu-item:visible', { hasText: 'Pear' }).first().click(); }, 'b');
  await does('number', () => page.locator('#number button').last().click(), 3); await does('number', () => type('#number-i', '12'), 12);
  await does('time', async () => { await type('#time-i', '8:00 AM'); }, '08:00');
  await does('date', async () => { await page.click('#date .s4-date-picker-field'); await pause(400); await page.locator('.s4-date-picker-day[data-date="2026-11-12"]:visible').first().click(); await pause(300); }, '2026-11-12');
  await does('combo', async () => { await page.click('#combo-i'); await page.locator('#combo-i').pressSequentially('Ire'); await pause(300); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.keyboard.press('Tab'); }, 'ie');
  await does('tags', async () => { await page.click('#tags-i'); await page.locator('#tags-i').pressSequentially('Tax'); await page.keyboard.press('Enter'); await page.keyboard.press('Tab'); }, ['Tax']);
  await does('slider', async () => { await page.locator('#slider input').focus(); await page.keyboard.press('ArrowRight'); }, 5);
  const m = await does('month', () => page.locator('#month [data-date="2026-11-18"]').click(), '2026-11-18'); say(m.some((h) => h.n === 's4-select' && h.d.date === '2026-11-18'), 'a month still says s4-select { date }');
  await does('tabs', () => page.click('#tabs [aria-controls=p2]'), 'p2'); await does('list', () => page.click('#list [data-value=two]'), 'two'); await does('tree', () => page.click('#tree [data-id=b] .s4-tree-row'), ['b']);
  await does('table', () => page.click('#table tbody .s4-checkbox'), 'select', { value: false });
  /* what was typed is written again in the field's own form as it is left, by Tab or by Enter: that is still one thing a person did */
  const once = async (what, id, want, act) => { await take(); await act(); const mine = (await take()).filter((h) => h.n === 's4-change' && h.on === id).map((h) => h.d.type || h.d.value); say(JSON.stringify(mine) === JSON.stringify(want), `${what}: ${JSON.stringify(mine)}`); };
  const enter = async (sel, text) => { await page.locator(sel).fill(''); await page.locator(sel).pressSequentially(text); await page.keyboard.press('Enter'); await page.keyboard.press('Tab'); };
  for (const [typed, value] of [['1200', 1200], ['007', 7], ['2.6', 3]]) await once(`a number typed ${typed}`, 'number', [value], () => type('#number-i', typed));
  await once('1300 and Enter', 'number', [1300], () => enter('#number-i', '1300')); await once('the same number again', 'number', [], () => type('#number-i', '1300'));
  for (const [typed, value] of [['9am', '09:00'], ['930', '09:30'], ['14:30', '14:30']]) await once(`a time typed ${typed}`, 'time', [value], () => type('#time-i', typed));
  await once('1015 and Enter', 'time', ['10:15'], () => enter('#time-i', '1015')); await once('Enter on a time that stands', 'time', [], async () => { await page.click('#time-i'); await page.keyboard.press('Escape'); await page.keyboard.press('Enter'); await page.keyboard.press('Tab'); });
  await once('a label typed in full', 'combo', ['is'], () => type('#combo-i', 'iceland')); await once('a tag that is there already', 'tags', [], async () => { await page.locator('#tags-i').pressSequentially('tax,'); await page.locator('#tags-i').fill(''); await page.keyboard.press('Tab'); });
  await once('a select of several', 'many', [['a', 'c']], () => page.evaluate(() => { const s = document.getElementById('many-i'); s.options[0].selected = s.options[2].selected = true; s.dispatchEvent(new Event('change', { bubbles: true })); }));
  await once('a color typed', 'color', ['#112233'], () => type('#color-i', '#112233')); await once('three figures of one', 'color', ['#4466ee'], () => type('#color-i', '#46e')); await once('a code', 'code', ['123456'], () => type('#code-i', '123456'));
  await once("a slider's exact field", 'exact', [1200], () => type('#exact-i', '1200')); await once('more than it goes to, and Enter', 'exact', [5000], () => enter('#exact-i', '9000')); await once('only passing through it', 'exact', [], async () => { await page.focus('#exact-i'); await page.keyboard.press('Tab'); });
  await once('a table cell, and Enter', 'cells', ['edit'], () => enter('#cells tbody [data-id="1"] .s4-table-input', '1700')); await once('a table cell, left', 'cells', ['edit'], () => type('#cells tbody [data-id="1"] .s4-table-input', '1800'));
  const facet = async (what, act, want) => { await page.evaluate(() => { window.RAN = 0; }); await take(); await act(); const mine = (await take()).filter((h) => h.n === 's4-change' && h.on === 'filter'), ran = await page.evaluate(() => window.RAN); say(mine.length === 1 && ran === 1 && JSON.stringify(mine[0].d.value) === JSON.stringify(want), `${what}: ${mine.length} said, onChange ran ${ran} time(s) (${JSON.stringify(mine.map((h) => h.d.value))})`); };
  await page.evaluate(() => S4.sheet.open(document.getElementById('filter-panel'))); await pause(500);
  await facet('a range facet', () => type('#filter-panel [data-bound=min]', '1900'), { q: '', f: { n: { min: 1900, max: null } }, sort: null }); await facet('a range facet and Enter', () => enter('#filter-panel [data-bound=min]', '2100'), { q: '', f: { n: { min: 2100, max: null } }, sort: null });
  await page.evaluate(() => S4.sheet.close(document.getElementById('filter-panel'))); await pause(500); await facet("the filter's search", () => page.locator('#filter input').pressSequentially('b'), { q: 'b', f: { n: { min: 2100, max: null } }, sort: null });
  say(!page.said.length, `and nothing is said in the console${page.said.length ? ': ' + page.said[0] : ''}`);
  await page.evaluate(() => { document.querySelector('main').insertAdjacentHTML('beforeend', '<button class="s4-button" id="lost-menu" type="button" data-menu="nowhere">Menu</button><button class="s4-button" id="lost-dialog" type="button" data-dialog="gone">Question</button>'); });
  await pause(200); await page.click('#lost-menu'); await page.click('#lost-dialog'); await pause(100);
  say(page.said.length === 2 && /nowhere/.test(page.said[0]) && /gone/.test(page.said[1]), `a button whose menu or dialog is not in the page says which one, once a press (${JSON.stringify(page.said)})`); await page.close();
});

/* ---------- modules ---------- */
await part('modules', async () => {
  const body = '<main id="m"><button class="s4-button" id="b" type="button" data-toggle><span class="s4-icon" data-icon="star"></span>Save</button><div class="s4-table-wrap"><table class="s4-table" id="t"><thead><tr><th scope="col" data-field="name">Name</th></tr></thead><tbody></tbody></table></div></main>';
  const scripts = (js) => `<script type="module">${js}</script>`, lean = "import { S4 } from '/components/orion.core.mjs'; import '/components/orion.data.mjs'; import '/components/orion.words.mjs'; import '/components/orion.words.de.mjs'; import '/components/assets/icons-app.mjs';";
  made['/lazy.html'] = { body: shell(body, { scripts: scripts(lean + "window.mine = S4; window.on0 = window.__on; window.come = 1;") }) };
  let page = await open(O + '/lazy.html', { before: [() => { const on = EventTarget.prototype.addEventListener; window.__on = 0; EventTarget.prototype.addEventListener = function () { if (this === document || this === window) window.__on++; return on.apply(this, arguments); }; }] });
  await page.waitForFunction(() => window.come); await pause(150);
  const was = await page.evaluate(() => ({ on: window.on0, s4: 'S4' in window, attrs: document.documentElement.getAttributeNames().join(' '), drawn: document.querySelectorAll('svg, [data-s4-own]').length, pressed: document.getElementById('b').hasAttribute('aria-pressed') }));
  say(was.on <= 1 && !was.s4 && was.attrs === 'lang' && !was.drawn && !was.pressed, `importing it touches nothing (${JSON.stringify(was)})`);   /* the one listener is this test's own */
  const now = await page.evaluate(async () => {
    const same = await mine.start(); mine.theme({ seed: '#0b57d0' }); for (let i = 0; i < 60 && !window.M3Color; i++) await new Promise((f) => setTimeout(f, 50));
    const t = mine.table(document.getElementById('t')); t.setRows([{ id: 1, name: 'One' }]); t.now(); document.documentElement.lang = 'de'; await new Promise((f) => setTimeout(f, 150));
    return { same: same === window.S4 && mine.version === S4.version, icon: !!document.querySelector('#b svg'), pressed: document.getElementById('b').getAttribute('aria-pressed'), row: document.querySelector('#t tbody [data-id]')?.textContent, de: mine.util.words(document.body)('Clear All'), color: !!window.M3Color };
  });
  say(now.same && now.icon && now.pressed === 'false' && now.row === 'One' && now.color && now.de !== 'Clear All', `S4.start() sets the page up: icons, a table, a language, colors (${JSON.stringify(now)})`); await page.close();
  made['/scene.html'] = { body: shell('<header class="s4-site-header" id="h" data-over data-theme="dark"><div class="s4-site-bar"><a class="s4-site-logo" href="#">Ashpan</a></div></header><main><section class="s4-cover"><div class="s4-cover-words"><div class="s4-cover-foot"><a class="s4-button" href="#">Book</a></div></div></section><div style="block-size:3000px"></div></main>', { head: '<link rel="stylesheet" href="/components/orion.scene.min.css">', scripts: scripts("import { S4 } from '/components/orion.core.mjs'; import '/components/orion.scene.mjs'; await S4.start(); window.come = 1;") }) };
  page = await open(O + '/scene.html'); await page.waitForFunction(() => window.come); await pause(200); const lay = await page.evaluate(() => document.getElementById('h').hasAttribute('data-lead')); await page.evaluate(() => scrollTo(0, 1500)); await pause(300);
  say(lay && await page.evaluate(() => { const h = document.getElementById('h'); return h.hasAttribute('data-scrolled') && !h.hasAttribute('data-theme') && !h.hasAttribute('data-lead'); }) && !page.said.length, `the scene pack as a module brings the website kit it stands on${page.said.length ? ': ' + page.said[0].slice(0, 200) : ''}`); await page.close();
  made['/auto.html'] = { body: shell(body, { scripts: scripts("import '/components/assets/icons-solar.mjs'; import '/components/orion.auto.mjs';") }) };
  page = await open(O + '/auto.html'); await pause(200); await page.click('#b'); say(await page.evaluate(() => !!document.querySelector('#b svg') && document.getElementById('b').getAttribute('aria-pressed') === 'true'), 'orion/auto sets the page up by itself'); await page.close();
  made['/both.html'] = { body: shell(body, { scripts: `<script src="/components/assets/icons.js"></script><script src="/components/orion.min.js"></script>` + scripts("import { S4 } from '/components/orion.mjs'; S4.start(); window.come = S4;") }) };
  page = await open(O + '/both.html'); await page.waitForFunction(() => window.come); await page.evaluate(() => S4.ready); await page.click('#b'); say(await page.evaluate(() => document.getElementById('b').getAttribute('aria-pressed') === 'true' && document.querySelectorAll('#b svg').length === 1), 'beside the script file it is the same Orion, not a second one'); await page.close();
});

/* ---------- the React example ---------- */
await part('react', async () => {
  if (!need('examples/react')) return;
  const { handle } = await import('../examples/react/serve.mjs');
  const CYCLE = `import { createElement as h } from 'react'; import { createRoot } from 'react-dom/client'; import { App } from './app.js';
    window.cycle = async (n) => { for (let i = 0; i < n; i++) { const box = document.createElement('div'); document.body.append(box); const root = createRoot(box); root.render(h(App)); await new Promise((f) => setTimeout(f, 60)); root.unmount(); box.remove(); } await new Promise((f) => setTimeout(f, 1200)); };`;
  const [s, X] = await listen((q, r) => (q.url === '/reminder.js' ? held.then(() => handle(q, r)) : q.url === '/cycle.js' ? (r.writeHead(200, { 'content-type': MIME['.js'] }), r.end(CYCLE)) : handle(q, r).catch((e) => { console.error(e); r.writeHead(500); r.end(); })));
  let held, release;   /* the part that comes later comes when the test says so: after Orion */
  const quiet = (page) => page.said.filter((t) => !/React DevTools|favicon|scroll-linked positioning/.test(t));   /* the last is Firefox's advice about any menu that follows its button while the page scrolls */
  try {
    /* the server's page twice: its first answer streams the part that comes later behind the rest, the second has it in place */
    for (const from of ['/', '/server', '/server']) {
      held = new Promise((f) => { release = f; }); const page = await open(X + from, { until: 'domcontentloaded' }).catch((e) => { release(); throw e; }), $ = (q) => page.locator(q); await page.waitForFunction(() => window.S4 && document.querySelector('#kind + *, .s4-text-field-select') && document.querySelector('#chart svg'));
      if (from === '/server') { const html = await (await fetch(X + from)).text(); say(html.includes('Train to Leeds') && /id="reminder"[^>]* data-s4-skip=""|data-s4-skip=""[^>]* id="reminder"/.test(html) && !/data-s4-(?!skip)|<svg/.test(html.split('<body>')[1]), 'the server writes the page as React has it, nothing of Orion in it'); }
      await pause(300);
      say((await page.locator('.s4-text-field-select').textContent()).trim() === 'Travel' && await page.evaluate(() => !!document.querySelector('#rows svg')), `${from}: Orion has set it up`);
      const early = await page.evaluate(() => { const r = document.getElementById('reminder'); return r ? r.querySelectorAll('svg, [data-s4-own]').length + (r.hasAttribute('data-s4-skip') ? 0 : 10) : -1; });
      release(); await page.waitForFunction(() => document.querySelector('#remind svg')); await page.click('#remind'); await page.waitForSelector('#reminder .s4-text-field-select'); await page.click('#reminder .s4-text-field-select'); await pause(400); await page.locator('.s4-menu-item:visible', { hasText: 'Monday' }).first().click(); await pause(200);
      const kept = await page.evaluate(() => ({ says: document.getElementById('reminds').textContent, icons: document.querySelectorAll('#remind svg').length, skip: document.querySelectorAll('[data-s4-skip]').length, waiting: !!document.getElementById('waiting') }));
      say((from === '/' ? early === -1 : early <= 0) && kept.says === 'Every Monday' && kept.icons === 1 && !kept.skip && !kept.waiting, `${from}: a part that comes later is left alone until React has it, then works (${early}, ${JSON.stringify(kept)})`);
      await $('#what').fill('Taxi'); await page.click('.s4-text-field-select'); await pause(400); await page.locator('.s4-menu-item:visible', { hasText: 'Office' }).first().click(); await $('#amount').fill('45'); await page.locator('.s4-switch').click(); await pause(100);
      const echo = await $('#echo').textContent(); say(echo === 'Taxi, Office, 45, not billable', `${from}: typing, picking and switching reach React's state (${echo})`);
      const bars = await page.evaluate(() => document.querySelector('#chart').innerHTML); await page.getByRole('button', { name: 'Add Expense' }).click(); await pause(500);
      say(await $('#rows tbody tr').count() === 4 && (await $('#count').textContent()) === '4 expenses' && await $('#what').inputValue() === '' && await page.evaluate((b) => document.querySelector('#chart').innerHTML !== b, bars), `${from}: the form adds a row, empties itself, and the chart is drawn again`);
      await page.getByRole('button', { name: 'Remove Lunch with Mara' }).click(); await page.waitForSelector('#ask[open]'); await pause(300); await page.getByRole('button', { name: 'Remove Expense' }).click(); await page.waitForSelector('#ask', { state: 'detached' }); await pause(200);
      const gone = await page.evaluate(() => ({ rows: document.querySelectorAll('#rows tbody tr').length, locked: document.documentElement.hasAttribute('data-s4-modal'), focus: document.activeElement === document.body, icons: document.querySelectorAll('#rows tbody .s4-icon svg').length }));
      say(gone.rows === 3 && !gone.locked && !gone.focus && gone.icons === 3, `${from}: a dialog drawn while it is asked for opens, answers and leaves (${JSON.stringify(gone)})`);
      await page.click('#mode > [value=dark]'); await pause(200); say(await page.evaluate(() => document.documentElement.dataset.theme === 'dark' && document.querySelector('#mode > [value=dark]').getAttribute('aria-pressed') === 'true'), `${from}: the theme switch`); await shot(page, 'react' + from.replace('/', '-'));
      await page.click('#charted'); await pause(200); const off = await $('#chart').count(); await page.click('#charted'); await pause(400); say(off === 0 && await page.locator('#chart svg').count() > 0, `${from}: the chart goes and comes back`);
      const refused = await page.evaluate(() => window.__refused); say(!refused.length && !quiet(page).length, `${from}: under a strict policy nothing is refused and nothing is said${refused.length ? ': ' + JSON.stringify(refused) : ''}${quiet(page).length ? ': ' + quiet(page)[0].slice(0, 300) : ''}`);
      if (from === '/') {
        await page.addScriptTag({ type: 'module', url: X + '/cycle.js' }); await page.waitForFunction(() => window.cycle); await page.evaluate(() => cycle(4));
        const cdp = name === 'chromium' && await page.context().newCDPSession(page); if (cdp) await cdp.send('Performance.enable');
        const count = async () => { if (!cdp) return [await page.evaluate(() => document.querySelectorAll('*').length), 0]; for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])); return [m.Nodes, m.JSEventListeners]; };
        const one = await count(); await page.evaluate(() => cycle(30)); const two = await count(), per = two.map((v, i) => (v - one[i]) / 30);
        say(per[0] < 3 && per[1] < 0.5, `the whole app put in and taken out 30 times leaves ${per[0].toFixed(1)} nodes and ${per[1].toFixed(2)} listeners each time${cdp ? '' : ' in the page'}`);
      }
      await page.close();
    }
    /* before it starts, the server's page is untouched: with scripts held back it is what React wrote */
  } finally { s.close(); }
});

/* ---------- copied markup ---------- */
await part('copies', async () => {
  const mods = need('tests/frameworks'); if (!mods) return;
  const KIT = (n) => `<div class="s4-tabs" role="tablist" aria-label="Bill" id="tabs${n}"><button class="s4-tab" type="button" role="tab" aria-selected="true" aria-controls="a${n}">Details</button><button class="s4-tab" type="button" role="tab" aria-selected="false" aria-controls="b${n}">History</button></div><div role="tabpanel" id="a${n}">Details ${n}</div><div role="tabpanel" id="b${n}" hidden>History ${n}</div>
    <div class="s4-button-group" id="g${n}" data-connected data-select="single" aria-label="View"><button class="s4-button" type="button" value="day" aria-pressed="true">Day</button><button class="s4-button" type="button" value="week" aria-pressed="false">Week</button></div>
    <div class="s4-text-field"><label for="s${n}">Kind</label><select id="s${n}"><option value="a">Apple</option><option value="b">Pear</option></select></div>
    <div class="s4-slider" id="sl${n}"><input type="range" min="0" max="10" value="4" aria-label="Size"></div><button class="s4-icon-button" type="button" aria-label="More" data-menu="mn${n}"><span class="s4-icon" data-icon="more-vert"></span></button><div class="s4-menu" id="mn${n}"><button class="s4-menu-item">Rename</button></div>`;
  /* every part works, and what Orion draws is there once */
  const works = async (page, n, where) => {
    const drawn = await page.evaluate((n) => ({ ink: document.querySelectorAll(`#tabs${n} .s4-tabs-indicator`).length, pick: document.querySelectorAll(`#s${n}`).length && document.getElementById('s' + n).parentElement.querySelectorAll('.s4-text-field-select').length, icon: document.querySelectorAll(`[data-menu=mn${n}] svg`).length, slider: document.querySelectorAll(`#sl${n} .s4-slider-value`).length }), n);
    const other = await page.evaluate((n) => [...document.querySelectorAll(`#tabs${n} .s4-tab`)].find((t) => t.getAttribute('aria-selected') === 'false').getAttribute('aria-controls'), n); await page.click(`[aria-controls=${other}]`); await pause(250);
    const tab = await page.evaluate((o) => !document.getElementById(o).hidden, other); const v = await page.evaluate((n) => [...document.querySelectorAll(`#g${n} > button`)].find((b) => b.getAttribute('aria-pressed') === 'false').value, n); await page.locator(`#g${n} > [value=${v}]`).click(); await pause(100);
    const group = await page.evaluate(([n, v]) => document.querySelector(`#g${n} > [value=${v}]`).getAttribute('aria-pressed') === 'true', [n, v]);
    await page.click(`[data-menu=mn${n}]`); await pause(350); const menu = await page.locator(`#mn${n}`).isVisible(); await page.keyboard.press('Escape'); await pause(250);
    say(drawn.ink === 1 && drawn.pick === 1 && drawn.icon === 1 && drawn.slider <= 1 && tab && group && menu, `${where}: tabs, group and menu work, everything is drawn once (${JSON.stringify({ ...drawn, tab, group, menu })})`);
  };
  made['/lib/htmx.js'] = { type: MIME['.js'], body: readFileSync(join(mods, 'htmx.org/dist/htmx.min.js'), 'utf8') }; made['/lib/turbo.js'] = { type: MIME['.js'], body: readFileSync(join(mods, '@hotwired/turbo/dist/turbo.es2017-umd.js'), 'utf8') };
  const head = (lib) => `<script defer src="/components/assets/icons.js"></script><script defer src="/components/orion.min.js"></script><script defer src="/lib/${lib}.js"></script>`;
  made['/htmx'] = { body: shell(`<main id="box">${KIT(1)}<button id="go" type="button" hx-get="/part" hx-target="#box" hx-push-url="/htmx2">Go</button><button id="swap" type="button" hx-get="/part" hx-target="#g1" hx-swap="outerHTML">Swap</button></main>`, { head: '<meta name="htmx-config" content=\'{"includeIndicatorStyles":false}\'>' + head('htmx'), scripts: '' }) };
  made['/part'] = { body: KIT(2) };
  let page = await open(O + '/htmx'); await page.evaluate(() => S4.ready); await pause(300); await works(page, 1, 'htmx, first'); await page.click('#go'); await page.waitForSelector('#tabs2'); await pause(250); await works(page, 2, 'htmx, a part swapped in');
  await page.goBack(); await page.waitForSelector('#tabs1'); await pause(400); await works(page, 1, 'htmx, the page its history kept'); await page.click('#swap'); await page.waitForSelector('#tabs2'); await pause(250); await works(page, 2, 'htmx, a part in place of an element');
  say(!page.said.length, `nothing said${page.said.length ? ': ' + page.said[0].slice(0, 200) : ''}`); await page.close();
  for (const [a, b] of [[1, 2], [2, 1]]) made[`/turbo${a}`] = { body: shell(`<main>${KIT(a)}<a id="to" href="/turbo${b}">Other page</a></main>`, { head: head('turbo'), scripts: '' }) };
  page = await open(O + '/turbo1'); await page.evaluate(() => S4.ready); await pause(300); await works(page, 1, 'Turbo, first'); await page.evaluate(() => { window.stays = 1; }); await page.click('#to'); await page.waitForSelector('#tabs2'); await pause(400); await works(page, 2, 'Turbo, a visit');
  await page.goBack(); await page.waitForSelector('#tabs1'); await pause(500); await works(page, 1, 'Turbo, back from its cache'); say(await page.evaluate(() => window.stays === 1), 'all in one page load'); say(!page.said.length, `nothing said${page.said.length ? ': ' + page.said[0].slice(0, 200) : ''}`); await page.close();
  /* a site with the scene pack (decision 0148): its bar lies on a cover, was kept while it stood over the page, and comes back */
  const SITE = (n, cover) => shell(`<header class="s4-site-header" data-over data-theme="dark"><div class="s4-site-bar"><a class="s4-site-logo" href="/site1">Ashpan</a><div class="s4-site-actions"><a class="s4-button" href="#x" data-keep>Book</a></div></div></header><main id="p${n}">${cover ? '<section class="s4-cover" data-theme="dark"><picture class="s4-cover-picture"><img src="/templates/pictures/pot.webp" alt="A pot"></picture><div class="s4-cover-words"><div class="s4-cover-head"><h1 class="s4-hero-title">Ashpan</h1></div><div class="s4-cover-foot"><a class="s4-button" href="#x">Book</a></div></div></section>' : ''}<div style="block-size:3000px"><a id="to" href="/site${3 - n}">Other page</a></div></main>`, { head: '<link rel="stylesheet" href="/components/orion.scene.min.css">' + head('turbo').replace('<script defer src="/lib', '<script defer src="/components/orion.scene.min.js"></script><script defer src="/lib'), scripts: '' });
  made['/site1'] = { body: SITE(1, true) }; made['/site2'] = { body: SITE(2, false) };
  page = await open(O + '/site1'); await page.evaluate(() => S4.ready); await pause(300); const bar = () => page.evaluate(() => { const h = document.querySelector('.s4-site-header'); return { theme: h.getAttribute('data-theme'), over: h.hasAttribute('data-scrolled'), lead: h.hasAttribute('data-lead'), bars: document.querySelectorAll('.s4-site-header').length }; });
  const first = await bar(); await page.evaluate(() => { window.stays = 1; document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, 1500); }); await pause(300); const gone = await bar(); await page.evaluate(() => document.getElementById('to').click()); await page.waitForSelector('#p2'); await pause(400); const other = await bar();
  await page.goBack(); await page.waitForSelector('#p1'); await pause(500); await page.evaluate(() => scrollTo(0, 0)); await pause(400); const back = await bar();
  say(first.theme === 'dark' && first.lead && !gone.theme && gone.over && !gone.lead && !other.lead && back.theme === 'dark' && back.lead && !back.over && back.bars === 1 && await page.evaluate(() => window.stays === 1), `a site's bar on its cover, over the page, on a page with no cover, and back from Turbo's cache (${JSON.stringify([first, gone, other, back])})`); say(!page.said.length, `nothing said${page.said.length ? ': ' + page.said[0].slice(0, 200) : ''}`); await page.close();
});

await browser.close(); server.close();
console.log(fails.length ? `\nframeworks: ${fails.length} failed\n- ${fails.map((f) => f.split('\n')[0]).join('\n- ')}` : '\nframeworks: ok'); process.exit(fails.length ? 1 : 0);
