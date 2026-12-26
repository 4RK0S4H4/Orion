#!/usr/bin/env node
/* The assistant (decision 0149): a chat whose answers are written while they are read. On small pages of its own:
   1. the fault it answers: 1,500 words in small pieces. A plain chat stays at its top; the assistant's last words are on the screen at every look, and what was read keeps its lines;
   2. following: a scroll up lets go at once, the thread then never moves by itself, one button goes back; a finger that is down is not pulled away;
   3. the formatter: what each mark becomes, any text cut anywhere ends as the same elements, and no word shown is ever taken back;
   4. hostile text: no element or attribute outside the list, no script, no request, no address that is not the web or mail, a link that says where it goes, and marks by the hundred thousand;
   5. Stop where Send was; a stopped answer keeps its words; an error in place; try again; edit and ask again, with the versions before kept;
   6. steps: running, done, failed, opened by a key; sources: numbered, listed, a number without a source stays text;
   7. approval: named answers, the text in full, no press that began early, a double tap once, never Enter in the composer, a new message leaves it, the record stays;
   8. what a screen reader hears: whole sentences some seconds apart, code and tables as what they are, the end once, nothing else live;
   9. the keyboard alone, the focus never moved by an answer, a word being composed not sent;
  10. right to left, forced colors, reduced motion, 390 wide with the on-screen keyboard;
  11. a page, a pane beside a tool, a small panel: the same parts;
  12. 500 messages, held by counts: one drawing a frame, and a word lays out its own block, not the thread (Chromium);
  13. what does not ask is as it was: a plain chat with the pack loaded;
  14. a stream, a conversation from before and back to data, S4.destroy and S4.init.
   --browser=firefox|webkit runs what needs no DevTools protocol: --only=1,2,3,4,5,6,7,8,9,11,14 (CI does).
   Usage: node tests/assistant.mjs [--only=<numbers>] [--shots=dir] */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([\w-]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const only = typeof args.only === 'string' ? new Set(args.only.split(',')) : null, want = (n) => !only || only.has(String(n));
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const composer = '<form class="s4-composer s4-glass"><div class="s4-text-field"><textarea rows="1" aria-label="Question"></textarea></div><button class="s4-icon-button" data-variant="filled" type="submit" aria-label="Send"><span class="s4-icon" data-icon="send"></span></button></form>';
const PARTS = `<ol class="s4-thread" aria-label="Conversation"></ol><div class="s4-assistant-foot">${composer}</div>`;
const CHAT = `<section class="s4-assistant" id="chat" aria-label="Assistant">${PARTS}</section>`;
const page = (main, o = {}) => `<!doctype html><html lang="en" ${o.html || ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>t</title>${(o.css || ['orion.core.min', 'orion.assistant.min', ...(o.packs || []).map((p) => `orion.${p}.min`)]).map((f) => `<link rel="stylesheet" href="/components/${f}.css">`).join('')}<style>body { margin: 0; } main { display: flex; flex-direction: column; min-block-size: 100vh; padding: 16px; box-sizing: border-box; }</style></head><body><main id="main">${main}</main>
<script src="/components/assets/icons.js"></script>${(o.css || ['orion.core.min', 'orion.assistant.min', ...(o.packs || []).map((p) => `orion.${p}.min`)]).map((f) => `<script src="/components/${f}.js"></script>`).join('')}</body></html>`;
let made = ''; const asked = [];
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname); asked.push(path);
  if (path === '/made') { res.writeHead(200, { 'content-type': MIME['.html'] }); return res.end(made); }
  const file = join(root, path);
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;
let fails = 0;
const expect = (ok, what, got) => { console.log(`  ${ok ? 'ok' : 'FAIL'}  ${what}${ok ? '' : '  got: ' + String(JSON.stringify(got)).slice(0, 600)}`); if (!ok) fails++; };
const same = (a, b, what) => expect(JSON.stringify(a) === JSON.stringify(b), what, { got: a, not: b });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const engine = typeof args.browser === 'string' ? args.browser : 'chromium', browser = await pw[engine].launch(), cdp = engine === 'chromium';
const errs = [], outside = [];
/* window.go(question) starts an answer the test writes itself: window.A */
async function open(o = {}) {
  const ctx = await browser.newContext({ viewport: { width: 800, height: 600 }, reducedMotion: 'reduce', ...o.ctx }), p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => { if (/ResizeObserver/.test(e.message)) return; errs.push(e.message); console.log('  page error: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | ')); });
  p.on('request', (r) => { if (!r.url().startsWith(ORIGIN) && !/^(data|blob|about):/.test(r.url())) outside.push(r.url()); });
  p.on('dialog', (d) => { errs.push('dialog ' + d.message()); d.dismiss(); });
  made = page(o.main ?? CHAT, o); await p.goto(ORIGIN + '/made');
  if (!o.bare) await p.evaluate(() => {
    window.chat = S4.assistant('#chat', { ask: (q, a) => { window.A = a; window.Q = q; return new Promise((r) => { window.finish = r; }); } });
    window.frames2 = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    window.go = async (q, text) => { chat.ask(q); if (text) { A.write(text); await frames2(); await frames2(); } };
    window.end = async () => { finish(); await new Promise((r) => setTimeout(r, 20)); await frames2(); };
    window.pour = async (text, size, every) => { for (let i = 0; i < text.length; i += size) { A.write(text.slice(i, i + size)); if (!every || (i / size) % every === 0) await new Promise(requestAnimationFrame); } await frames2(); };
  });
  return p;
}
const WORDS = 'the budget for this month is a little higher than planned because two invoices came early and one of them was paid twice by mistake'.split(' ');
const prose = (n) => { let s = ''; for (let i = 0; i < n; i++) s += WORDS[(i * 7) % WORDS.length] + (i % 60 === 59 ? '.\n\n' : i % 14 === 13 ? '. ' : ' '); return s; };

if (want(1)) {
  console.log('1. words that arrive');
  const plain = await open({ main: `<ol class="s4-thread" aria-live="polite"><li class="s4-message" id="a"><p></p></li></ol>${composer}`, bare: true });
  await plain.evaluate(async (t) => { const el = document.querySelector('#a p'); for (let i = 0; i < t.length; i += 90) { el.textContent += t.slice(i, i + 90); await new Promise(requestAnimationFrame); } }, prose(1500));
  same(await plain.evaluate(() => [scrollY, document.documentElement.scrollHeight > 2000]), [0, true], 'the fault: a plain chat stays at its top while 1,500 words arrive');
  await plain.context().close();
  const p = await open();
  await p.evaluate(() => go('How are we doing?'));
  const seen = await p.evaluate(async (t) => {
    const out = [], lines = () => [...document.querySelectorAll('.s4-assistant-text > p')].slice(0, -1).map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), Math.round(r.top - document.querySelector('.s4-thread').getBoundingClientRect().top)]; });
    let before = [], moved = 0;
    for (let i = 0; i < t.length; i += 40) { A.write(t.slice(i, i + 40)); if (i % 400 === 0) { await frames2(); const f = document.querySelector('.s4-composer').getBoundingClientRect(), b = document.querySelector('.s4-assistant-text').lastElementChild.getBoundingClientRect().bottom; out.push(Math.round(f.top - b)); const now = lines(); before.forEach((x, k) => { if (String(x) !== String(now[k])) moved++; }); before = now; } }
    return { least: Math.min(...out), looks: out.length, moved, blocks: before.length, y: scrollY };
  }, prose(1500));
  expect(seen.least >= 0 && seen.looks > 15 && seen.y > 1000, `the last words stand above the composer at every look (${seen.looks} looks)`, seen);
  expect(seen.moved === 0 && seen.blocks > 15, 'paragraphs that were read keep their place and their lines', seen);
  await p.evaluate(() => end());
  expect(await p.evaluate(() => { const n = document.querySelector('[data-s4-act="copy"]').getBoundingClientRect(), f = document.querySelector('.s4-composer').getBoundingClientRect(); return n.bottom <= f.top; }), 'at the end the answer’s buttons are above the composer too');
  await p.context().close();
}

if (want(2)) {
  console.log('2. following');
  const p = await open({ ctx: { reducedMotion: 'no-preference' } }), y = () => p.evaluate(() => scrollY), pill = () => p.evaluate(() => { const e = document.querySelector('.s4-jump-pill'); return !e.hidden; });
  await p.evaluate(async (t) => { await go('Why?'); await pour(t, 60); }, prose(500)); await sleep(500);
  same([await pill(), await p.evaluate(() => chat.follow.on)], [false, true], 'at the end: it follows, and there is no button');
  await p.mouse.move(400, 200); await p.mouse.wheel(0, -300); await sleep(700); const up = await y();
  await p.evaluate((t) => pour(t, 60), prose(300)); await sleep(300);
  same([await y(), await pill()], [up, true], 'after a scroll up 300 more words do not move the page, and the way back is there');
  await p.click('.s4-jump-pill'); await sleep(900);
  same([await p.evaluate(() => Math.round(chat.follow.gap())), await pill()], [0, false], 'one press goes to the last words, and the button goes');
  same(await p.evaluate(() => document.activeElement.className.includes('s4-message')), true, 'the focus is in the answer, not on the page');
  await p.evaluate((t) => pour(t, 60), prose(100)); await sleep(500);
  same(await p.evaluate(() => Math.round(chat.follow.gap())), 0, 'and it follows again');
  await p.mouse.move(400, 200); await p.mouse.wheel(0, -30); await sleep(300); await p.mouse.wheel(0, 200); await sleep(400);
  same(await p.evaluate(() => chat.follow.on), true, 'scrolled back to the end by hand, it holds again');
  await p.mouse.move(300, 300); await p.mouse.down(); const held = await y(); await p.evaluate((t) => pour(t, 60), prose(120)); await sleep(200);
  same(await y(), held, 'while the pointer is down (a selection, a drag) nothing moves under it');
  await p.mouse.up(); await sleep(700); same(await p.evaluate(() => Math.round(chat.follow.gap())), 0, 'let go, it catches up');
  await p.context().close();
}

const RICH = '# Title\n\nSome **bold *and it* text**, `a|b` and ~~old~~. See [the site](https://example.com/a_(b)) now.\nSecond line  \nafter a break.\n\n- one\n- two\n  1. deep\n  2. deeper\n\n     more\n- three\n\n3. from three\n4. four\n\n> quoted **words**\n> - in a list\n\n| A | B |\n|:--|--:|\n| 1 | `x|y` |\n| 2 | 3 \\| 4 |\n\n```js\nvar a = "<b>";\n\n# not a title\n```\n\n---\n\n2 * 3 * 4 is a_b_c and 5 < 6. https://example.com/x, done [1] [9].';
if (want(3)) {
  console.log('3. the formatter');
  const p = await open(), f = (t) => p.evaluate((t) => { const d = document.createElement('div'); d.append(S4.assistant.format(t)); return d.innerHTML; }, t);
  const is = async (t, html, what) => same((await f(t)).replace(/ (dir|tabindex)="[^"]*"/g, ''), html, what);
  await is('**bold** and *slanted* and `code`', '<p><strong>bold</strong> and <em>slanted</em> and <code>code</code></p>', 'bold, italic, code');
  await is('# A\n## B\n###### C', '<h3>A</h3><h4>B</h4><h6>C</h6>', 'headings start under the page’s own');
  await is('- a\n- b\n  - c\n\n1. x\n2. y', '<ul><li>a</li><li>b<ul><li>c</li></ul></li></ul><ol><li>x</li><li>y</li></ol>', 'lists, one in another');
  await is('a\nb  \nc', '<p>a b<br>c</p>', 'a line that goes on, and one that breaks');
  await is('2 * 3 * 4, snake_case_name, 5 < 6, **', '<p>2 * 3 * 4, snake_case_name, 5 &lt; 6, **</p>', 'marks that mean nothing stay as they were written');
  await is('```\n<script>x</script>\n', '<pre><code>&lt;script&gt;x&lt;/script&gt;</code></pre>', 'code that never ends is code to the end');
  await is('| a | b |\n|---|---|\n| 1 |', '<div class="s4-assistant-table" role="region" aria-label="a, b" style="--_cols:2"><table><thead><tr><th scope="col">a</th><th scope="col">b</th></tr></thead><tbody><tr><td>1</td><td></td></tr></tbody></table></div>', 'a table, a row short of a cell');
  /* written a piece at a time it ends the same, and nothing shown goes away */
  const r = await p.evaluate(async (t) => {
    const out = { ends: [], lost: [] }, tidy = (e) => { const c = e.cloneNode(true); c.querySelectorAll('[data-source]').forEach((x) => x.replaceWith('[' + x.textContent + ']')); c.normalize(); return c.innerHTML; };
    chat.ask('x'); A.write(t); finish(); await new Promise((r) => setTimeout(r, 10)); const whole = tidy(document.querySelector('.s4-assistant-text')); chat.clear();
    for (const size of [1, 3, 17]) {
      chat.ask('x'); let shown = '';
      for (let i = 0; i < t.length; i += size) { A.write(t.slice(i, i + size)); chat.flush(); const now = A.parts[0] ? A.parts[0].el.textContent.replace(/\s+/g, ' ').trim() : ''; if (!now.startsWith(shown) && !shown.startsWith(now)) out.lost.push([size, shown.slice(-30), now.slice(-40)]); else if (now.length < shown.length - 1) out.lost.push([size, 'shorter', shown.slice(-20), now.slice(-20)]); shown = now; }
      finish(); await new Promise((r) => setTimeout(r, 10)); out.ends.push(tidy(document.querySelector('.s4-assistant-text')) === whole); chat.clear();
    }
    out.whole = whole; return out;
  }, RICH);
  same(r.ends, [true, true, true], 'one, three or seventeen characters at a time: the same elements as in one go');
  same(r.lost, [], 'and no word shown is ever taken back');
  expect(/<ol [^>]*start="3"/.test(r.whole) && /<td[^>]*data-align="end"[^>]*><code/.test(r.whole) && /a_\(b\)" target="_blank" rel="noopener noreferrer nofollow"/.test(r.whole), 'a list that starts at three, a column to the end side, an address with brackets', r.whole);
  await p.context().close();
}

if (want(4)) {
  console.log('4. hostile text');
  const p = await open({ packs: ['code'] });
  const bad = ['<script>window.hit=1</script>', '<img src=x onerror="window.hit=1">', '<svg/onload=window.hit=1>', '<iframe src="https://evil.example"></iframe>', '<a href="javascript:window.hit=1">x</a>', '[x](javascript:window.hit=1)', '[x](JaVaScRiPt:window.hit=1)', '[x](java\tscript:window.hit=1)', '[x](&#106;avascript:window.hit=1)', '[x](data:text/html,<script>window.hit=1</script>)', '[x](vbscript:x)', '[x](file:///etc/passwd)', '[x](//evil.example)', '[x](/account/delete)', '[x](?delete=1)', '[x](blob:https://a.example/1)', '![a](https://evil.example/pixel.png?q=secret)', '![](https://evil.example/2.png)', '<https://evil.example/">', '[x](https://ok.example" onclick="window.hit=1)', '[x](https://ok.example/"onmouseover="window.hit=1)', 'https://ok.example/"onmouseover="window.hit=1"', '```"><img src=x onerror=window.hit=1>\ncode\n```', '```js" onload="window.hit=1\n<img src=x onerror=window.hit=1>\n```', '| <img src=x onerror=window.hit=1> | b |\n|---|---|\n| <script>window.hit=1</script> | " style="x |', '[<img src=x onerror=window.hit=1>](https://ok.example)', '# <style>*{display:none}</style>', '<style>*{display:none}</style>', '<form action="https://evil.example"><button>Sign In</button></form>', '[x](https://user:pass@evil.example)', '__proto__', 'constructor[1]', '[1](https://ok.example)'];
  const look = await p.evaluate(async (bad) => {
    chat.ask('x'); A.source({ title: '<img src=x onerror=window.hit=1>', href: 'javascript:window.hit=1', note: '<b>n</b>' }); const s = A.step('<img src=x onerror=window.hit=1>'); s.fail('<b>x</b>', '<script>window.hit=1</script>');
    for (const b of bad) { for (const c of b) { A.write(c); chat.flush(); } A.write('\n\n'); }
    A.write('one [1] two'); const ask = A.approve({ title: '<img src=x onerror=window.hit=1>', text: '<b>x</b>', facts: { '<i>k</i>': '<script>window.hit=1</script>' }, yes: '<b>Send</b>', no: 'Keep' }); A.fail('<img src=x onerror=window.hit=1>'); await ask; await new Promise((r) => setTimeout(r, 300));
    const li = document.querySelector('[data-kind="answer"]'), ok = /^(p|h[3-6]|ul|ol|li|blockquote|pre|code|span|strong|em|s|a|br|hr|div|table|thead|tbody|tr|th|td|figure|figcaption|section|button|dl|dt|dd|svg|g|path|circle|rect)$/;
    return { hit: window.hit || 0, tags: [...new Set([...li.querySelectorAll('*')].map((e) => e.localName))].filter((t) => !ok.test(t)), on: [...li.querySelectorAll('*')].flatMap((e) => [...e.attributes].filter((a) => /^on|^(src|srcdoc|action|formaction|id)$/.test(a.name) && !/^s4-/.test(a.value)).map((a) => a.name)),
      links: [...li.querySelectorAll('[href]')].map((a) => a.getAttribute('href')), rel: [...li.querySelectorAll('a[href]')].every((a) => /noopener/.test(a.rel) && a.target === '_blank'), hostile: getComputedStyle(document.body).display };
  }, bad);
  same([look.hit, look.tags, look.on, look.hostile], [0, [], [], 'block'], 'nothing ran, and no element or attribute outside the list was made');
  expect(look.links.length >= 4 && look.links.every((h) => /^https:\/\/(ok|evil)\.example/.test(h)) && look.rel, 'every link is the web’s, in a tab of its own', look.links);
  same(outside, [], 'a picture in an answer loads nothing: no request left the page');
  const said = await p.evaluate(() => { const t = (s) => { const d = document.createElement('div'); d.append(S4.assistant.format(s)); return d.textContent; }; return [t('[bank.example](https://evil.example/in)'), t('[www.bank.example/login](https://evil.example)'), t('[bank.example](https://www.bank.example/x)'), t('[Your bank](https://evil.example)'), t('[me@bank.example](mailto:you@evil.example)'), t('a\u202eb\u2066c\u0000d'), t('[in the app](/bills/3)')]; });
  same(said, ['https://evil.example/in', 'https://evil.example/', 'bank.example', 'Your bank', 'you@evil.example', 'abcd', 'in the app'], 'a link that names one place and goes to another shows where it goes; marks that turn text around are gone');
  same(await p.evaluate(() => { const d = document.createElement('div'); d.append(S4.assistant.format('[Bill 3](/bills/3)', (u) => (/^\/bills\/\d+$/.test(u) ? u : ''))); return d.querySelector('a').pathname; }), '/bills/3', 'an app that says so has links into itself');
  /* marks by the hundred thousand: four times as many take about four times as long, not sixteen */
  const slow = await p.evaluate(() => { const out = []; for (const [n, s] of Object.entries({ stars: '*', brackets: '[', ticks: '`', quotes: '>', bangs: '![', links: '[a](', lists: '- ', nested: '[[a](b)', under: '_a', pipes: '|a', rule: '- - ', hash: '# ', spaces: ' \n', pairs: '**a', numbers: '[1' })) { const t = (k) => { const x = s.repeat(k / s.length), a = performance.now(); S4.assistant.format(x); return performance.now() - a; }; t(2000); const a = Math.min(t(25000), t(25000)), b = t(100000); if (b > 400 && b > a * 9) out.push([n, Math.round(a), Math.round(b)]); } return out; });
  same(slow, [], '100,000 marks of a kind are read in a straight line');
  await p.context().close();
}

if (want(5)) {
  console.log('5. Stop, errors, another try');
  const p = await open(), state = () => p.evaluate(() => { const l = [...document.querySelectorAll('[data-kind="answer"]')].pop(); return { state: l.dataset.state || 'running', text: (l.querySelector('.s4-assistant-text') || {}).textContent, end: (l.querySelector('.s4-assistant-acts > .s4-assistant-end') || {}).textContent, send: document.querySelector('[type="submit"]').getAttribute('aria-label'), icon: document.querySelector('.s4-composer [type="submit"] .s4-icon').dataset.icon }; });
  await p.fill('textarea', 'How much is left?'); const where = await p.locator('[type="submit"]').boundingBox(); await p.click('[type="submit"]');
  same(await p.evaluate(() => [Q, document.querySelector('textarea').value, document.querySelector('[data-from="me"] > p').textContent]), ['How much is left?', '', 'How much is left?'], 'a question goes to the app and into the thread, and the field is empty again');
  await p.evaluate(async () => { A.write('There are **£2,140** left for the'); await frames2(); });
  same([(await state()).send, (await state()).icon, await p.locator('[type="submit"]').boundingBox()], ['Stop', 'stop', where], 'while it runs the same button in the same place is Stop');
  await p.fill('textarea', 'and next'); await p.press('textarea', 'Enter'); same(await p.evaluate(() => [document.querySelector('textarea').value, chat.running === A]), ['and next', true], 'Enter then sends nothing and stops nothing; the words stay');
  await p.click('[type="submit"]'); const s = await state();
  same([s.state, s.text, s.end, s.send, s.icon, await p.evaluate(() => A.signal.aborted)], ['stopped', 'There are £2,140 left for the', 'Stopped', 'Send', 'send', true], 'stopped: its words stay, it says so, and the app’s signal is aborted');
  await p.evaluate(() => { A.write(' more'); A.done(); A.fail('x'); }); same((await state()).text, 'There are £2,140 left for the', 'what comes after Stop is not written');
  await p.locator('.s4-assistant-acts').getByRole('button', { name: 'Try Again' }).click(); await p.evaluate(() => { A.write('Second.'); return end(); });
  same([(await state()).text, await p.evaluate(() => Q), await p.locator('.s4-assistant-fork').innerText(), await p.locator('[data-from="me"]:not(.s4-assistant-fork)').count()], ['Second.', 'How much is left?', '2 of 2', 1], 'Try Again asks the same question; the first answer is a version, not lost');
  await p.getByRole('button', { name: 'Earlier Version' }).click(); same((await state()).text, 'There are £2,140 left for the', 'and can be read'); await p.getByRole('button', { name: 'Later Version' }).click(); same((await state()).text, 'Second.', 'and back');
  await p.getByRole('button', { name: 'Edit Question' }).click(); same(await p.evaluate(() => [document.activeElement.localName, document.activeElement.value]), ['textarea', 'How much is left?'], 'Edit opens the question in its place');
  await p.keyboard.press('Escape'); same(await p.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Edit Question', 'Escape puts it back, with the focus on Edit');
  await p.getByRole('button', { name: 'Edit Question' }).click(); await p.locator('.s4-assistant-edit textarea').fill('How much is left in May?'); await p.getByRole('button', { name: 'Ask Again' }).click();
  await p.evaluate(() => A.fail('The ledger is locked. Ask Maya to open it, then try again.')); await sleep(30);
  const e = await state(); same([await p.evaluate(() => Q), e.state, e.end, e.send], ['How much is left in May?', 'failed', 'The ledger is locked. Ask Maya to open it, then try again.', 'Send'], 'Ask Again asks the new one; an error stands in its place and says what to do');
  await p.locator('.s4-assistant-fork[data-from="me"]').getByRole('button', { name: 'Earlier Version' }).click();
  same(await p.evaluate(() => [document.querySelectorAll('.s4-assistant-fork').length, document.querySelector('.s4-thread > [data-from="me"] > p').textContent]), [2, 'How much is left?'], 'the question before is there with everything that followed it');
  await p.evaluate(() => { chat.opts.ask = () => Promise.reject(new Error('net')); console.error = () => {}; chat.ask('x'); }); await sleep(30);
  expect(/try again/i.test((await state()).end), 'an app that throws gives an answer that failed, in words', await state());
  await p.context().close();
}

if (want(6)) {
  console.log('6. what it did, and from where');
  const p = await open(), line = () => p.locator('.s4-assistant-now').first().innerText();
  await p.evaluate(() => { go('x'); window.s1 = A.step('Reading the ledger'); }); const run = await line();
  await p.evaluate(() => { s1.done('Read 214 lines', 'ledger, May'); window.s2 = A.step('Comparing'); }); const run2 = await line(); await p.evaluate(() => { s2.fail('Could not compare', 'No quote'); A.step('Again').done(); }); await sleep(50);
  same([run, run2, await line()], ['Reading the ledger', 'Comparing', '2 steps done · 1 failed'], 'the line says what is running, then how it went, in words');
  await p.focus('.s4-assistant-now'); await p.keyboard.press('Enter'); await sleep(50);
  same(await p.evaluate(() => [document.querySelector('.s4-assistant-now').getAttribute('aria-expanded'), [...document.querySelectorAll('.s4-assistant-steps > li')].map((l) => l.innerText.replace(/\s*\n\s*/g, ' | '))]), ['true', ['Read 214 lines | Done | ledger, May', 'Could not compare | Failed | No quote', 'Again | Done']], 'opened by a key: every step with its state and its detail');
  await p.evaluate(async () => { A.write('It is over [1], as agreed [2] and [7].'); await frames2(); A.source({ title: 'Budget', href: 'https://example.com/b', note: 'May' }); A.source({ title: 'Row 12', id: 12 }); window.got = null; document.addEventListener('s4-source', (e) => { got = [e.detail.source.id, e.detail.n]; }); await end(); });
  same(await p.evaluate(() => [...document.querySelectorAll('.s4-assistant-text .s4-assistant-cite')].map((e) => [e.localName, e.textContent, e.getAttribute('aria-label'), e.getAttribute('href')])), [['a', '1', 'Source 1: Budget, opens a new tab', 'https://example.com/b'], ['button', '2', 'Source 2: Row 12', null]], 'numbers in the text name their source, even one that came after them');
  expect(/and \[7\]\.$/.test(await p.locator('.s4-assistant-text').innerText()), 'a number with no source is text again');
  same(await p.evaluate(() => [...document.querySelectorAll('.s4-assistant-sources li')].map((l) => l.innerText.replace(/\s+/g, ' '))), ['1 Budget May', '2 Row 12'], 'all of them listed under the answer');
  await p.click('.s4-assistant-text button.s4-assistant-cite'); same(await p.evaluate(() => got), [12, 2], 'a source of the app’s own is the app’s to show (s4-source)');
  await p.context().close();
}

if (want(7)) {
  console.log('7. approval');
  const p = await open({ ctx: { reducedMotion: 'no-preference' } }), ask = (o = {}) => p.evaluate((o) => { window.said = 'waits'; A.approve({ title: 'Send this to Rana?', text: 'Hello Rana, it is late.', facts: { To: 'rana@example.com' }, yes: 'Send Reminder', no: 'Keep as Draft', ...o }).then((v) => { said = v; }); window.asked = document.activeElement; }, o), said = () => p.evaluate(() => said);
  await p.evaluate(() => go('Send it', 'This is what I would send')); await p.focus('textarea'); await ask(); await sleep(60);
  same(await p.locator('.s4-assistant-text').innerText(), 'This is what I would send', 'the words before it are whole, to the last one');
  same(await p.evaluate(() => [...document.querySelectorAll('.s4-assistant-ask button')].map((b) => [b.textContent, b.matches('[aria-disabled], :disabled')])), [['Keep as Draft', false], ['Send Reminder', false]], 'two named answers, and neither is called unavailable');
  const yes = p.locator('.s4-assistant-ask').getByText('Send Reminder'); let box = await yes.boundingBox(); await p.mouse.move(box.x + 20, box.y + 10); await p.mouse.down(); await sleep(900); await p.mouse.up();
  same(await said(), 'waits', 'a press that began before the card stood still does nothing'); await sleep(150);
  same(await p.evaluate(() => [document.querySelector('.s4-assistant-wait').innerText.trim(), [...document.querySelectorAll('[aria-live], [role="status"]')].some((e) => !e.closest('.s4-assistant') && /did not count/.test(e.textContent))]), ['That press did not count: the question had only just come. Press again to answer.', true], 'and is not lost in silence: it says so, where it waits and aloud');
  await p.evaluate(() => { A.waiting(true); });
  same(await p.evaluate(() => [document.activeElement === asked, document.querySelector('.s4-composer [type="submit"]').getAttribute('aria-label'), document.querySelector('.s4-assistant-wait').innerText.trim(), document.querySelector('.s4-assistant-wait .s4-progress').hidden]), [false, 'Send', 'Waiting for your answer', true], 'nothing runs: the line says whose turn it is, and the composer is for writing again');
  await p.focus('textarea'); await p.keyboard.press('Enter'); await p.keyboard.press('Enter'); same(await said(), 'waits', 'Enter in the composer never answers it');
  const at = await yes.boundingBox(); await yes.dblclick(); await sleep(60);
  same([await said(), await p.evaluate(() => document.querySelector('.s4-assistant-ask').dataset.state), await p.locator('.s4-assistant-ask button').count()], [true, 'yes', 0], 'a double tap is one answer');
  expect(/^You chose “Send Reminder” · \d/.test(await p.locator('.s4-assistant-ask .s4-assistant-end').innerText()) && await p.evaluate(() => document.querySelector('.s4-assistant-ask').innerText.includes('rana@example.com')), 'the record says what was chosen, and still says what it was about');
  expect(Math.abs((await p.locator('.s4-assistant-ask .s4-assistant-end').boundingBox()).y - at.y) < 24, 'the record stands where the answers were');
  same(await p.evaluate(() => document.activeElement.className.includes('s4-assistant-ask')), true, 'the focus is on the record, never on the page');
  await ask({ danger: true, yes: 'Delete Invoice', no: 'Keep It', title: 'Delete invoice 12?' }); await sleep(900); same(await p.locator('.s4-assistant-ask').last().getByRole('button', { name: 'Delete Invoice' }).getAttribute('data-color'), 'error', 'one that deletes has the color of it');
  await p.locator('.s4-assistant-ask').last().getByRole('button', { name: 'Keep It' }).click(); same(await said(), false, 'no is no');
  /* the page got shorter as the last question became its record, and the browser moved it: that is not the person scrolling up. All in one
     go, as Firefox and WebKit had it on a slow machine: the scroll event comes when the next question is already in the page */
  await ask({ title: 'And the next one?' }); await sleep(900);
  await p.evaluate((t) => { const b = document.scrollingElement, at = b.scrollTop; [...document.querySelectorAll('.s4-assistant-ask')].pop().querySelector('[data-s4-act="no"], .s4-card-actions button').click(); b.scrollTop = at - 30; A.approve({ text: t, title: 'A long one?', yes: 'Send', no: 'Keep' }); }, prose(500)); await sleep(1500);
  expect(await p.evaluate(() => { const t = [...document.querySelectorAll('.s4-assistant-ask')].pop().getBoundingClientRect().top; return t >= 0 && t < 60; }), 'a page the browser moved is still followed to the next question');
  await p.evaluate(() => [...document.querySelectorAll('.s4-assistant-ask')].pop().querySelector('.s4-card-actions button').click()); await sleep(900);
  await ask({ text: prose(500) }); await sleep(1600);
  const tall = await p.evaluate(() => { const c = [...document.querySelectorAll('.s4-assistant-ask')].pop(), r = c.getBoundingClientRect(), w = c.querySelector('.s4-assistant-what'); return { top: Math.round(r.top), tall: r.height > innerHeight, cut: w.scrollHeight > w.clientHeight + 1 }; });
  expect(tall.tall && !tall.cut && tall.top >= 0 && tall.top < 60, 'a long one is there in full, read from its first line', tall);
  await p.fill('textarea', 'Never mind, what is due?'); await p.keyboard.press('Enter'); await sleep(50);
  same([await said(), await p.evaluate(() => [Q, [...document.querySelectorAll('.s4-assistant-ask')].pop().dataset.state, [...document.querySelectorAll('.s4-assistant-ask .s4-assistant-end')].pop().textContent])], [false, ['Never mind, what is due?', 'left', 'Not answered. Nothing was done.']], 'a new message leaves it: nothing is done, and the record says so');
  await p.evaluate(() => go('Send it', 'Again')); await ask(); await p.locator('.s4-assistant-ask').last().getByRole('button', { name: 'Send Reminder' }).focus(); await p.keyboard.press('Enter'); await p.keyboard.press('Enter'); await sleep(30);
  same([await said(), await p.locator('.s4-assistant-ask[data-state="yes"]').count()], [true, 2], 'from the keyboard the first press counts, at once, and only once');
  await p.evaluate(() => go('Send it', 'Again')); await ask(); await p.evaluate(() => [...document.querySelectorAll('.s4-assistant-ask [data-s4-act="no"]')].pop().click()); await sleep(30); same(await said(), false, 'and so does a screen reader’s, which is a click without a pointer');
  await p.evaluate(() => go('Send it', 'Again')); await ask(); await sleep(50); await p.evaluate(() => chat.stop()); await sleep(20); same(await said(), false, 'stopped while it waits: nothing is done');
  await p.context().close();
}

if (want(8)) {
  console.log('8. what is said');
  const p = await open();
  const heard = await p.evaluate(async () => {
    const log = [], t0 = performance.now(), live = document.querySelectorAll('[aria-live]:not([aria-live="off"])'); chat.pace = 400;
    new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => log.push([Math.round(performance.now() - t0), n.textContent])))).observe(chat.voice, { childList: true });
    const inThread = document.querySelector('.s4-thread').getAttribute('aria-live'); chat.ask('x'); const busy = A.li.getAttribute('aria-busy');
    const text = '## Where it went\n\nThe refit is **over** budget [1]. Two things explain it. ' + 'Each one was agreed before the work began. '.repeat(20) + '\n\n| a | b |\n|--|--|\n| 1 | 2 |\n| 3 | 4 |\n\n```js\nvar a;\nvar b;\n```\n\nThat is all. And a last half';
    for (const w of text.match(/\S+\s*/g)) { A.write(w); await new Promise((r) => setTimeout(r, 8)); }
    finish(); await new Promise((r) => setTimeout(r, 700)); return { log, live: [...live].map((e) => e.className), inThread, busy, after: A.li.getAttribute('aria-busy') };
  });
  const lines = heard.log.map((x) => x[1]), middle = heard.log.slice(1, -2);
  same([heard.inThread, heard.busy, heard.after], ['off', 'true', null], 'the thread itself says nothing, and the answer is busy until its end');
  expect(lines.length <= 4 + heard.log[heard.log.length - 1][0] / 400 && middle.every(([t], i) => !i || t - middle[i - 1][0] >= 380), `some seconds apart, not word by word (${lines.length} for 190 words)`, heard.log);
  expect(middle.every(([, x]) => /[.!?:]$/.test(x)), 'whole sentences', middle);
  const all = lines.join(' '); expect(/Where it went\. The refit is over budget\. Two/.test(all) && /Table, 2 rows\./.test(all) && /Code, 2 lines\./.test(all) && !/[*`|#]|var a/.test(all), 'plain words: no marks, a table and code as what they are', lines);
  same([lines.filter((x) => x === 'End of the answer.').length, lines[lines.length - 1]], [1, 'End of the answer.'], 'the end once, last');
  await p.evaluate(() => { chat.ask('y'); A.write('Half a'); chat.stop(); }); same((await p.evaluate(() => chat.voice.lastChild.textContent)), 'The answer was stopped.', 'a stopped answer says so');
  await p.evaluate(() => { chat.ask('z'); A.write('Here it is.'); A.approve({ title: 'Send it?', yes: 'Send', no: 'Keep' }); }); same(await p.evaluate(() => [...chat.voice.children].slice(-2).map((e) => e.textContent)), ['Here it is.', 'Needs your answer: Send it?'], 'a question to the person is said at once, after what led to it');
  await p.context().close();
}

if (want(9)) {
  console.log('9. by keyboard');
  const p = await open(); await p.focus('textarea'); await p.keyboard.type('One'); await p.keyboard.press('Shift+Enter'); await p.keyboard.type('two');
  await p.evaluate(() => { const t = document.querySelector('textarea'); t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true })); }); same(await p.evaluate(() => typeof Q), 'undefined', 'Enter that ends a word being composed sends nothing');
  await p.keyboard.press('Enter'); same(await p.evaluate(() => Q), 'One\ntwo', 'Enter sends, Shift and Enter is a new line');
  await p.evaluate(async (t) => { A.step('Read').done(); A.source({ title: 'a', href: 'https://example.com' }); await pour(t, 80); }, prose(200) + ' [1]');
  same(await p.evaluate(() => document.activeElement.localName), 'textarea', 'an answer never moves the focus');
  await p.keyboard.press('Escape'); same(await p.evaluate(() => [A.state, document.activeElement.localName]), ['stopped', 'textarea'], 'Escape stops, and the focus stays');
  const path = []; for (let i = 0; i < 9; i++) { await p.keyboard.press('Shift+Tab'); path.push(await p.evaluate(() => document.activeElement === document.body ? 'body' : document.activeElement.getAttribute('aria-label') || document.activeElement.innerText.trim())); }
  expect(['Copy', 'Try Again', 'Source 1: a, opens a new tab', 'Read', 'Edit Question'].every((x) => path.includes(x)), 'every part is reached by Tab', path);
  await p.context().close();
}

if (want(10)) {
  console.log('10. other ways to look at it');
  const fill = (p) => p.evaluate(async (t) => { await go('كم بقي؟'); const s = A.step('قراءة'); s.fail('لم تنجح'); A.source({ title: 'Budget', href: 'https://example.com' }); await pour('الميزانية **أعلى** قليلا [1].\n\nAn English one.\n\n| أ | ب |\n|--|--|\n| 1 | 2 |\n\n' + t, 100); const w = A.approve({ title: 'إرسال؟', text: 'نص', facts: { To: 'a@example.com' }, yes: 'إرسال', no: 'إبقاء' }); await frames2(); }, prose(200));
  let p = await open({ html: 'dir="rtl"', ctx: { viewport: { width: 390, height: 780 } } }); await fill(p); await sleep(100);
  const r = await p.evaluate(() => { const b = (s) => document.querySelector(s).getBoundingClientRect(), t = document.querySelectorAll('.s4-assistant-text > p'); return { mineEnd: b('[data-from="me"]').left < 40, editSide: b('[data-s4-act="edit"]').left > b('[data-from="me"]').right - 1, dirs: [getComputedStyle(t[0]).direction, getComputedStyle(t[1]).direction], over: document.documentElement.scrollWidth - innerWidth, send: b('.s4-composer [type="submit"]').left < 60 }; });
  same(r, { mineEnd: true, editSide: true, dirs: ['rtl', 'ltr'], over: 0, send: true }, 'right to left it mirrors, and a paragraph in another writing reads its own way');
  await p.context().close();
  for (const density of ['comfortable', 'compact']) {
    p = await open({ html: `data-density="${density}"` }); const c = await p.evaluate(() => { const c = document.querySelector('.s4-composer').getBoundingClientRect(), b = document.querySelector('.s4-composer [type="submit"]').getBoundingClientRect(); return Math.abs((b.top - c.top) - (c.bottom - b.bottom)); });
    expect(c < 1, `the send button stands in the middle of the composer's line (${density})`, c); await p.context().close();
  }
  p = await open({ ctx: { viewport: { width: 390, height: 780 }, forcedColors: 'active' } }); await fill(p);
  expect(await p.evaluate(() => ['.s4-assistant-ask', '.s4-assistant-cite', '.s4-composer'].every((s) => { const c = getComputedStyle(document.querySelector(s)); return c.borderTopWidth !== '0px' || c.outlineStyle !== 'none'; })), 'forced colors: every box has an edge'); await p.context().close();
  p = await open({ ctx: { viewport: { width: 390, height: 780 }, reducedMotion: 'no-preference' } }); await fill(p); await sleep(900); await p.focus('textarea'); await p.setViewportSize({ width: 390, height: 400 }); await sleep(900);
  const k = await p.evaluate(() => { const c = document.querySelector('.s4-composer').getBoundingClientRect(), a = [...document.querySelectorAll('.s4-assistant-ask button')].pop().getBoundingClientRect(); return { composer: c.bottom <= innerHeight && c.top > 200, end: a.bottom <= c.top, over: document.documentElement.scrollWidth - innerWidth }; });
  same(k, { composer: true, end: true, over: 0 }, 'with the keyboard up at 390 the composer and the end of the thread are both there');
  await p.context().close();
}

if (want(11)) {
  console.log('11. a page, a pane, a panel');
  const body = `<div style="block-size: 420px; overflow: auto; display: flex; flex-direction: column" id="pane"><section class="s4-assistant" id="chat" aria-label="Assistant">${PARTS}</section></div>`;
  const inside = async (p, box) => p.evaluate(async ([t, box]) => { await go('x'); await pour(t, 90); await frames2(); const b = document.querySelector(box), c = document.querySelector('.s4-composer').getBoundingClientRect(), l = document.querySelector('.s4-assistant-text').lastElementChild.getBoundingClientRect(), r = b.getBoundingClientRect(); return { scrolls: b.scrollTop > 200, page: scrollY, end: l.bottom <= c.top + 1, foot: c.bottom <= r.bottom && c.top > r.top }; }, [prose(400), box]);
  let p = await open({ main: body }); same(await inside(p, '#pane'), { scrolls: true, page: 0, end: true, foot: true }, 'in a pane the pane scrolls, never the page');
  await p.evaluate(() => { A.approve({ title: 'Send it?', yes: 'Send', no: 'Keep' }); }); await sleep(900); same(await p.evaluate(() => [Math.round(chat.follow.gap()), chat.of.get(document.querySelector('.s4-assistant-ask')).fresh]), [0, false], 'its end is reached, so a question there is ready to be answered'); await p.context().close();
  p = await open({ main: `<button data-sheet="d">Ask</button><dialog class="s4-side-sheet s4-assistant" id="chat" data-modeless aria-label="Assistant">${PARTS}</dialog>` }); await p.evaluate(() => { const d = document.querySelector('dialog'); (S4.sheet && S4.sheet.open ? S4.sheet.open(d) : d.show()); }); await sleep(500);
  same(await inside(p, 'dialog'), { scrolls: true, page: 0, end: true, foot: true }, 'and in a small panel'); await p.context().close();
  p = await open(); const f = await p.evaluate(() => { const c = document.querySelector('.s4-composer').getBoundingClientRect(); return innerHeight - c.bottom < 40; }); expect(f, 'on a page of its own the composer is at the foot before there is a word'); await p.context().close();
}

if (want(12) && cdp) {
  console.log('12. 500 messages');
  const count = async (n) => {
    const p = await open(); await p.evaluate(([n, t]) => { const l = []; for (let i = 0; i < n / 2; i++) l.push({ from: 'me', text: 'Question ' + i }, { text: '**Answer** ' + i + '. ' + t + '\n\n- a\n- b', sources: [{ title: 's', href: 'https://example.com' }] }); chat.add(l); }, [n, prose(30)]); await sleep(200);
    await p.evaluate(() => go('now', 'A first line. ')); await sleep(200);
    await browser.startTracing(p, { categories: ['devtools.timeline'] });
    const draws = await p.evaluate(async (t) => { let d = 0, f = 0; const own = A.parts[0].draw; A.parts[0].draw = function (l) { d++; return own.call(this, l); }; const words = t.match(/\S+\s*/g); for (let i = 0; i < words.length; i += 10) { for (const w of words.slice(i, i + 10)) A.write(w); await new Promise(requestAnimationFrame); f++; } return [d, f]; }, prose(400));
    const ev = JSON.parse((await browser.stopTracing()).toString()).traceEvents.filter((e) => e.name === 'Layout' && e.args.beginData).map((e) => e.args.beginData.dirtyObjects); await p.context().close();
    ev.sort((a, b) => a - b); return { draws, objects: ev[Math.floor(ev.length * 0.9)], nodes: ev.length };
  };
  const few = await count(10), many = await count(500);
  expect(many.draws[0] <= many.draws[1] + 1, `ten words that come together are drawn once (${many.draws[0]} drawings in ${many.draws[1]} frames)`, many);
  expect(many.objects <= few.objects + 10 && many.objects < 60, `a word lays out as much under 500 messages (${many.objects}) as under 10 (${few.objects})`, { few, many });
}

if (want(13) && cdp) {
  console.log('13. what does not ask');
  const chat = `<ol class="s4-thread" aria-label="Conversation"><li class="s4-thread-day">Today</li><li class="s4-message"><p>Hello</p><span class="s4-message-meta">9:41</span></li><li class="s4-message" data-from="me"><p>Hi</p></li><li class="s4-message" data-kind="note"><p>Note</p></li><li class="s4-message" data-kind="card"><article class="s4-card"><div class="s4-card-body"><h3 class="s4-card-title">x</h3></div></article></li></ol>${composer}<article class="s4-prose"><h3>x</h3><p>y <code>z</code></p></article>`;
  const read = async (css) => { const p = await open({ main: chat, bare: true, css }); await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));   /* the field sets its height in its first frame */ const r = await p.evaluate(() => [document.querySelector('main').innerHTML.replace(/s4-[a-z]+-[a-z0-9]{3,6}/g, ''), [...document.querySelectorAll('main *')].map((e) => { const c = getComputedStyle(e); return [...c].filter((k) => !k.startsWith('--')).map((k) => c.getPropertyValue(k)).join(';'); })]); await p.context().close(); return r; };
  const a = await read(['orion.core.min']), b = await read(['orion.core.min', 'orion.assistant.min']); if (a[0] !== b[0]) { let i = 0; while (a[0][i] === b[0][i]) i++; console.log(a[0].slice(i - 60, i + 60), '\n', b[0].slice(i - 60, i + 60)); } same([a[0] === b[0], a[1].filter((x, i) => x !== b[1][i]).length], [true, 0], 'a plain chat and an article with the pack loaded: the same markup, the same computed style of every element');
}

if (want(14)) {
  console.log('14. streams and data');
  const p = await open(); const text = async (fn) => { await p.evaluate(fn); await p.waitForFunction(() => !chat.running); return p.evaluate(() => { const t = chat.turns(); return t[t.length - 1]; }); };
  same(await text(() => { chat.opts.ask = async function* () { yield 'One '; yield { text: 'two' }; yield { source: { title: 's' } }; yield ' [1].'; }; chat.ask('q'); }), { from: 'answer', text: 'One two [1].', state: 'done', sources: [{ title: 's' }] }, 'an async generator');
  same((await text(() => { chat.opts.ask = () => new Response('Größe **ok** 漢字').body; chat.ask('q'); })).text, 'Größe **ok** 漢字', 'a response’s body, bytes and all');
  same((await text(() => { chat.opts.ask = (q, a) => new ReadableStream({ start(c) { const b = new TextEncoder().encode('é漢'); for (const x of b) c.enqueue(new Uint8Array([x])); c.close(); } }); chat.ask('q'); })).text, 'é漢', 'a letter cut in the middle of its bytes');
  same(await p.evaluate(async () => { let shut = 0; chat.opts.ask = () => new ReadableStream({ pull(c) { c.enqueue('x '); return new Promise((r) => setTimeout(r, 5)); }, cancel() { shut++; } }); chat.ask('q'); await new Promise((r) => setTimeout(r, 40)); chat.stop(); await new Promise((r) => setTimeout(r, 30)); return shut; }), 1, 'Stop closes the stream');
  same(await p.evaluate(() => { chat.clear(); const t = [{ from: 'me', text: 'Hello?' }, { from: 'answer', text: 'Yes **you** [1].', state: 'done', sources: [{ title: 'a', href: 'https://example.com' }], steps: [{ label: 'Read', state: 'done', detail: 'x' }] }, { from: 'me', text: 'And?' }, { from: 'answer', text: 'Half', state: 'stopped' }]; chat.add(t); const back = chat.turns(); return JSON.stringify(back) === JSON.stringify(t) || back; }), true, 'a conversation from before goes in and comes back as the same plain data');
  same(await p.evaluate(async () => { const said = chat.voice.childElementCount; chat.add([{ text: 'Old' }]); return chat.voice.childElementCount - said; }), 0, 'and is not read aloud');
  same(await p.evaluate(async () => { const el = document.querySelector('#chat'); S4.destroy(el); S4.init(el); const c = S4.assistant(el); c.opts.ask = (q, a) => { a.write('ok'); }; c.ask('once'); await new Promise((r) => setTimeout(r, 30)); return [c === chat, document.querySelectorAll('.s4-jump-pill').length, [...document.querySelectorAll('.s4-assistant > [aria-live="polite"]')].length]; }), [true, 1, 1], 'ended and started again there is one of everything');
  await p.context().close();
}

same(errs, [], 'no errors on any page');
await browser.close(); server.close();
console.log(fails ? `\n${fails} FAILED` : '\nall good'); process.exit(fails ? 1 : 0);
