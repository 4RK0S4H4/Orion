#!/usr/bin/env node
/* A page in another language (round 156, decision 0150). Orion's pages are written in English, so each is opened, given a lang and a dir,
   and its words are replaced with real words of that language (or with English half as long again), the way an app in it is.
     de, ar, bn, ja, long   every page of PAGES at 390 wide, then with its text at 200%:
        - no glyph is cut: the ink of each line (as the browser's own canvas measures it) lies inside every box that clips it, and in Arabic
          and Bengali a line is as tall as its ink, so the marks of one line never meet the next;
        - nothing scrolls the page sideways, and no button, chip, tab, menu item or navigation label has words outside its box;
        - in Arabic every icon that points along the text is mirrored, no other is, and a figure or a check inside one is turned back;
     direction              figures, signs, amounts, code, keys, phone numbers, one-time codes and color values keep their order from left to
                            right on an Arabic page, and a side that is one thing in English is the other side in Arabic;
     money                  an amount with its sign and currency reads as one piece in Arabic, Hebrew, Persian and Urdu, by where each character is drawn: in a sentence, a
                            table, a chart, a slider, beside a field, in .s4-amount (which starts at the side the text starts at) and while its digits roll;
                            Intl's own text, torn, is the known-bad case; German has its currency behind the number, English as it was;
     faces                  Japanese, Korean and Chinese are drawn by the face the browser keeps for the language, not by the computer's own; no letter
                            spacing and no slant that is not in the face; a page with its own face keeps it; English is as it was;
     live                   lang (and dir) changed on a page in use: dates, a month and numbers are written anew, words a person typed stay
                            as they are with the focus where it was, and English comes back as it was;
     switch                 the dashboard template, which is in three languages: it opens in English with no language file fetched; German and Arabic
                            are picked in its menu at 390 and 1280, in every view; the choice is there after a reload; English comes back word for word.
   Usage: node tests/language.mjs [--browser=chromium|webkit|firefox] [--only=de,ar,direction,...] [--pages=button,...] [--shots=dir]
   The parts run side by side, each in its own process (tests/pool.mjs). */
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import { pool } from './pool.mjs';
import * as Q from '../skill/orion/scripts/quiet.mjs';

const self = fileURLToPath(import.meta.url), root = join(dirname(self), '..');
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const BROWSER = arg('browser', 'chromium'), SHOTS = arg('shots', '');
const PARTS = ['de', 'ar', 'bn', 'ja', 'long', 'direction', 'money', 'faces', 'live', 'switch'];
const only = arg('only', '').split(',').filter(Boolean);
if (only.some((x) => !PARTS.includes(x)) || !['chromium', 'webkit', 'firefox'].includes(BROWSER)) { console.error(`--only: ${PARTS.join(', ')}; --browser: chromium, webkit or firefox`); process.exit(2); }
if (only.length !== 1) {
  const parts = only.length ? only : PARTS, rest = process.argv.slice(2).filter((a) => !a.startsWith('--only='));
  const done = await pool(parts.map((p) => [process.execPath, [self, `--only=${p}`, ...rest], { timeout: 900000 }]));
  let bad = 0;
  done.forEach((r, i) => { process.stdout.write(r.stdout); if (r.stderr) process.stderr.write(r.stderr); if (r.status !== 0) { bad++; if (r.status === null) console.log(`  FAIL  ${parts[i]}: did not end in 15 minutes`); } });
  console.log(bad ? `\n${bad} of ${parts.length} parts failed in ${BROWSER}` : `\nall ${parts.length} parts passed in ${BROWSER}`);
  process.exit(bad ? 1 : 0);
}
const PART = only[0];

const COMPONENTS = ['accordion', 'amount', 'badge', 'banner', 'breadcrumbs', 'button', 'button-group', 'card', 'checkbox', 'characters', 'chip', 'combobox', 'date-picker', 'description-list', 'dialog', 'empty-state', 'fab', 'filter', 'form', 'list', 'menu', 'message', 'nav-bar', 'nav-rail', 'number-field', 'pagination', 'pane', 'scene', 'search', 'snackbar', 'stat', 'status', 'stepper', 'switch', 'table', 'tabs', 'tag-input', 'text-field', 'timeline', 'toolbar', 'top-app-bar', 'tree'];
const TEMPLATES = ['settings', 'data-table', 'dashboard', 'list-detail', 'checkout', 'landing', 'article', 'sign-in', 'product', 'product-features', 'product-pricing', 'product-sign-in', 'restaurant', 'restaurant-menu', 'restaurant-visit'];
const pick = arg('pages', '').split(',').filter(Boolean);
const PAGES = [...COMPONENTS.map((c) => `components/${c}/${c}.html`), ...TEMPLATES.map((t) => `templates/${t}.html`)].filter((p) => !pick.length || pick.some((x) => p.includes(x)));

/* words of each language: labels of one, two and three words or more, and sentences; the Arabic and Bengali ones carry the tallest and lowest
   marks the scripts have */
const WORDS = {
  de: { dir: 'ltr', one: ['Benachrichtigungen', 'Rechnungen', 'Einstellungen', 'Übersicht', 'Zahlungsempfänger', 'Löschen'], two: ['Änderungen speichern', 'Rechnung hinzufügen', 'Umsatzsteuer-Voranmeldung prüfen', 'Alle löschen'], more: ['Benachrichtigungseinstellungen für Rechnungen ändern', 'Als bezahlt markieren', 'Zahlungsempfänger später hinzufügen'], text: 'Die Geschwindigkeitsbegrenzung der Datenübertragung wird aufgehoben, sobald die Zahlungsbestätigung des Rechnungsempfängers eingegangen ist.' },
  ar: { dir: 'rtl', one: ['الإشعارات', 'الفواتير', 'الإعدادات', 'المُستَخدِمُون', 'حذفٌ', 'نظرةٌ'], two: ['حفظ التغييرات', 'إضافة فاتورة', 'مسح الكلّ', 'لِلْمُحاسِبِين فقط'], more: ['تغيير إعدادات الإشعارات للفواتير', 'وضع علامة «مدفوعة»', 'إضافة المُستَفيد لاحقًا'], text: 'يُرفَع الحدّ الأقصى للتحويل بمجرّد وصول تأكيد الدفع من المُستَفيد، ويُرسَل إليك إشعارٌ بذلك.' },
  bn: { dir: 'ltr', one: ['বিজ্ঞপ্তি', 'হিসাব', 'সেটিংস', 'ব্যবহারকারী', 'মুছুন', 'সংক্ষিপ্তসার'], two: ['পরিবর্তন সংরক্ষণ', 'বিল যোগ করুন', 'সব মুছুন', 'ঊর্ধ্বমুখী হিসাব'], more: ['বিলের বিজ্ঞপ্তির সেটিংস পরিবর্তন করুন', 'পরিশোধিত হিসেবে চিহ্নিত করুন', 'প্রাপক পরে যোগ করুন'], text: 'প্রাপকের অর্থপ্রদানের নিশ্চিতকরণ পৌঁছানো মাত্রই স্থানান্তরের সর্বোচ্চ সীমা তুলে নেওয়া হবে এবং আপনাকে একটি বিজ্ঞপ্তি পাঠানো হবে।' },
  ja: { dir: 'ltr', one: ['通知', '請求書', '設定', 'ユーザー', '削除', '概要'], two: ['変更を保存', '請求書を追加', 'すべて消去', '支払い先'], more: ['請求書の通知設定を変更する', '支払い済みにする', '支払い先をあとで追加'], text: '支払い先からの入金確認が届きしだい、振込の上限は解除され、お知らせをお送りします。直近の取引は次の画面でご確認いただけます。' },
  long: { dir: 'ltr', lang: 'en' },
};

let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const PAGE = (body, { lang = 'en', dir = 'ltr' } = {}) => `<!doctype html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Language</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/components/orion.min.css"></head><body><main style="padding:16px">${body}</main><script src="/components/assets/icons.js"></script><script src="/components/orion.min.js"></script></body></html>`;
let blank = '';
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/blank') { res.writeHead(200, { 'content-type': MIME['.html'] }); return res.end(blank); }
  const file = join(root, path);
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;
let fails = 0;
const expect = (ok, what, got) => { console.log(`  ${ok ? 'ok' : 'FAIL'}  ${what}${ok || got === undefined ? '' : '  got: ' + JSON.stringify(got).slice(0, 2400)}`); if (!ok) fails++; return ok; };
const browser = await pw[BROWSER].launch();
const open = async (url, width = 390) => {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, reducedMotion: 'reduce', locale: 'en-US' }), page = await ctx.newPage(); page.errs = [];
  page.on('pageerror', (e) => page.errs.push(e.message));
  await Q.arm(page); await page.goto(url); await Q.ready(page);
  return page;
};
const own = async (body, opts, width) => { blank = PAGE(body, opts); return open(ORIGIN + '/blank', width); };

/* ---------- in the page ---------- */
/* the words of the page, replaced by as many of the language; code, keys, figures, names in a disc and what is hidden stay. So does a title measured to its own
   words (--s4-fit, decision 0148): other words need another measure, and tests/scene.mjs looks at one in Arabic */
function translate({ w, long }) {
  const SKIP = 'script, style, svg, pre, code, kbd, samp, .s4-num, .num, .s4-amount, .s4-avatar, .s4-chip-avatar, .s4-kbd, .s4-code-field, .s4-badge, time, [data-s4-skip], iframe, option, textarea, .ex-bar, .s4-chart, .s4-month, .s4-date-picker, .s4-text-field-affix, [style*="--s4-fit"]';
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), nodes = []; for (let n = tw.nextNode(); n; n = tw.nextNode()) nodes.push(n);
  const count = {};
  for (const n of nodes) {
    const t = n.textContent.trim(), e = n.parentElement; if (!t || !/[A-Za-z]{2}/.test(t) || e.closest(SKIP)) continue;
    const k = t.split(/\s+/).length;
    if (long) { n.textContent = n.textContent.replace(/[A-Za-z]{3,}/g, (x) => x + x.slice(-Math.ceil(x.length / 2)).toLowerCase()); continue; }
    const kind = k === 1 ? 'one' : k === 2 ? 'two' : k < 7 && !/[.?!]$/.test(t) ? 'more' : 'text';
    const from = [].concat(w[kind]); count[kind] = (count[kind] || 0) + 1;
    n.textContent = kind === 'text' ? w.text : from[count[kind] % from.length];
  }
}
function doubled() {   /* the text twice as large, the boxes as they were: tests/reach.mjs's textZoom */
  const els = [...document.querySelectorAll('body, body *')].filter((e) => !(e instanceof SVGElement) && !e.closest('[style*="--s4-fit"]'));   /* a fitted title fills its column already: its size is the column's */
  const was = els.map((e) => { const c = getComputedStyle(e); return [parseFloat(c.fontSize), parseFloat(c.lineHeight)]; });
  els.forEach((e, i) => { e.style.setProperty('font-size', was[i][0] * 2 + 'px', 'important'); if (was[i][1]) e.style.setProperty('line-height', was[i][1] * 2 + 'px', 'important'); });
  document.querySelectorAll('.s4-fab-label').forEach((l) => l.append(''));   /* its width was measured at the size the words had: a changed text is measured again (fab.js) */
  dispatchEvent(new Event('resize'));
}
function audit({ tall }) {
  const out = new Set(), cx = document.createElement('canvas').getContext('2d');
  const tag = (e) => { const t = (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30); return e.tagName.toLowerCase() + (e.id ? '#' + e.id : typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + (t ? ` "${t}"` : ''); };
  /* a picture is not read as text: a cover or a scene drawn with words is hidden from a screen reader or named as an image, and so are the template's own */
  const DRAWN = '[aria-hidden="true"], [role="img"], .s4-avatar, .s4-chip-avatar, .s4-search-avatar, .vl-poster, .sp-hero-stage, .sp-step-art, .s4-bento-cell > :not(.s4-bento-body)';
  const chain = (e) => { const o = []; for (let p = e, i = 0; p && p !== document.body && i < 5; p = p.parentElement, i++) o.push(tag(p).replace(/ ".*/, '') + ' ' + Math.round(p.getBoundingClientRect().width)); return o.join(' < '); };
  const seen = (e) => { const c = getComputedStyle(e); return e.getClientRects().length && c.visibility !== 'hidden' && +c.opacity > 0 && !e.closest('[hidden], [inert], iframe, .s4-visually-hidden, [data-s4-skip], s4-w4, [data-collapsed] > .s4-fab-label, ' + DRAWN); };   /* s4-w4: the words a moving window shows again, laid over the real ones (tests/nav-labels.mjs holds them) */
  const over = document.documentElement.scrollWidth - innerWidth;
  if (over > 1) out.add(`the page scrolls sideways by ${over}px: ` + [...document.querySelectorAll('body *')].filter((e) => { if (!seen(e)) return false; const r = e.getBoundingClientRect(); if (r.right <= innerWidth + 1 && r.left >= -1) return false; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return false; return true; }).slice(-3).map((e) => chain(e) + ' ' + tag(e)).join('; '));
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    const text = n.textContent.trim(), e = n.parentElement; if (!text || !seen(e) || e.closest('svg, script, style')) continue;
    const cs = getComputedStyle(e), rg = document.createRange(); rg.selectNodeContents(n);
    const lines = [...rg.getClientRects()].filter((r) => r.width > 1); if (!lines.length) continue;
    cx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const m = cx.measureText(text), up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent;
    /* the ink of the first and the last line: the baseline is where the face's own box puts it, centred in the line's rectangle */
    const base = (r) => r.top + r.height / 2 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2, a = lines[0], z = lines[lines.length - 1];
    const ink = { top: base(a) - up, bottom: base(z) + down };
    let clamped = false; for (let p = e; p && p !== document.body; p = p.parentElement) if (!/^(none)?$/.test(getComputedStyle(p).webkitLineClamp || '')) clamped = true;   /* cut after so many lines on purpose, with an ellipsis */
    if (clamped) continue;
    /* the highest mark of one line and the lowest of the next almost never stand over each other: a sixth more than the line is still clear */
    if (tall && parseFloat(cs.lineHeight) && up + down > parseFloat(cs.lineHeight) * 1.17 + 1) out.add(`a line of ${cs.lineHeight} is shorter than its ink (${(up + down).toFixed(1)}px): ${tag(e)}`);
    let away = false;
    for (let p = e; p && p !== document.body; p = p.parentElement) {
      const c = getComputedStyle(p), y = /hidden|clip/.test(c.overflowY), x = /hidden|clip/.test(c.overflowX);
      if (/auto|scroll/.test(c.overflowY + c.overflowX)) break;
      if (!x && !y) continue;
      const b = p.getBoundingClientRect(); if (b.width < 3 || b.height < 3 || /inset\(50%/.test(c.clipPath)) { away = true; break; }   /* a name for screen readers */
      if (y && a.bottom > b.top + 1 && a.top < b.bottom - 1 && (ink.top < b.top - 1 || ink.bottom > b.bottom + 1) && !/box/.test(c.display + cs.display) && !p.matches('.s4-expand, .s4-accordion-body, [data-s4-collapsed]')) out.add(`a glyph is cut by ${tag(p)}: its ink runs ${Math.max(b.top - ink.top, ink.bottom - b.bottom).toFixed(1)}px past the box, in ${tag(e)}`);
      if (x && c.textOverflow !== 'ellipsis' && cs.textOverflow !== 'ellipsis' && lines.some((r) => (r.left < b.left - 2 || r.right > b.right + 2) && r.right > b.left && r.left < b.right)) out.add(`words are cut at the side by ${tag(p)}: ${chain(e)} ${tag(e)}`);
      if (c.textOverflow === 'ellipsis') break;
    }
    const host = e.closest('.s4-button, .s4-chip, .s4-tab, .s4-menu-item, .s4-nav-item, .s4-segment, .s4-list-item, .s4-status, .s4-page, .s4-breadcrumb-link');
    if (host && !away) { const b = host.getBoundingClientRect(), r = lines.find((r) => r.left < b.left - 2 || r.right > b.right + 2 || r.top < b.top - 4 || r.bottom > b.bottom + 4); if (r) out.add(`words stand outside ${tag(host)}: ${[r.left - b.left, r.top - b.top, r.right - b.right, r.bottom - b.bottom].map(Math.round).join(', ')}, in ${chain(host)}`); }
  }
  return [...out].slice(0, 12);
}
const POINTS = ['back', 'forward', 'chevron-left', 'chevron-right', 'send', 'undo', 'redo', 'login', 'logout', 'sidebar', 'reply', 'arrow-left', 'arrow-right', 'indent', 'outdent', 'align-start', 'align-end', 'list-bulleted', 'list-numbered', 'checklist'];
function icons(POINTS) {
  const bad = new Set(); let on = 0, off = 0;
  for (const i of document.querySelectorAll('.s4-icon[data-icon]')) {
    const svg = i.querySelector(':scope > svg'); if (!svg || !i.getClientRects().length || !i.matches(':dir(rtl)') || i.closest('.s4-spark')) continue;
    const name = i.dataset.icon, flip = /^matrix\(-1, 0, 0, 1/.test(getComputedStyle(svg).transform), want = i.dataset.mirror === 'off' ? false : POINTS.includes(name) || i.hasAttribute('data-mirror');
    if (flip !== want) bad.add(`${name} is ${flip ? 'mirrored' : 'not mirrored'}`); want ? on++ : off++;
    for (const f of svg.querySelectorAll('[data-f]')) if (/^matrix\(-1/.test(getComputedStyle(f).transform) !== flip) bad.add(`the figures of ${name} are drawn backwards`);
  }
  return { bad: [...bad], on, off };
}

/* ---------- a language on every page ---------- */
if (WORDS[PART]) {
  const w = WORDS[PART], lang = w.lang || PART;
  console.log(`${PART}: ${PAGES.length} pages at 390, then with text at 200% (${BROWSER})`);
  const list = PAGES.slice(); let icon = { on: 0, off: 0 };
  await Promise.all([0, 1].map(async () => {
    for (let path; (path = list.shift());) {
      const page = await open(`${ORIGIN}/${path}`); let found = [], step = '390';
      try {
        await page.addStyleTag({ url: '/components/orion.words.min.css' });
        await page.evaluate(({ lang, dir }) => { document.documentElement.lang = lang; document.documentElement.dir = dir; }, { lang, dir: w.dir });
        await page.evaluate(translate, { w, long: PART === 'long' }); await page.evaluate(() => dispatchEvent(new Event('resize'))); await Q.quiet(page);
        found = (await page.evaluate(audit, { tall: PART === 'ar' || PART === 'bn' })).map((x) => `390: ${x}`);
        if (w.dir === 'rtl') { const i = await page.evaluate(icons, POINTS); icon.on += i.on; icon.off += i.off; found.push(...i.bad); }
        if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${BROWSER}-${PART}-${path.split('/').pop().replace('.html', '')}.png`) }); }
        step = '200%'; await page.evaluate(doubled); await Q.quiet(page);
        found.push(...(await page.evaluate(audit, { tall: false })).filter((x) => !/cut at the side by div\.s4-nav-rail-title/.test(x)).map((x) => `200%: ${x}`));   /* a group's title in the open rail stays on one line while the rail moves (decision 0072): one word of 18 letters at twice its size is wider than the rail */
      } catch (e) { found.push(`${step}: ${String(e.message).split('\n')[0]}`); }
      found.push(...page.errs.map((e) => 'script error: ' + e));
      expect(!found.length, `${path}`, found); await page.context().close();
    }
  }));
  if (w.dir === 'rtl') expect(pick.length || (icon.on > 15 && icon.off > 100), `${icon.on} icons that point along the text are mirrored, ${icon.off} others are not`, icon);
}

/* ---------- what is read left to right in every language ---------- */
if (PART === 'direction') {
  console.log(`direction (${BROWSER})`);
  const body = `
    <pre id="pre">a.b(1);</pre><p>اكتب <code id="code">../a/b.js</code> ثم <kbd class="s4-kbd" id="kbd">⌘K</kbd> <span class="s4-keys" id="keys"><kbd class="s4-kbd">Ctrl</kbd><kbd class="s4-kbd">K</kbd></span></p>
    <p>اتصل بنا: <a id="tel" href="tel:+4411749601">+44 1174 9601</a></p>
    <p>الرصيد <span class="s4-amount" id="amount"><span class="s4-amount-whole">−12</span><span class="s4-amount-dec">.50</span></span></p>
    <table class="s4-table"><thead><tr><th>الاسم</th><th class="s4-num">التغيير</th></tr></thead><tbody><tr><td>أ</td><td class="s4-num" id="num">−4.2%</td></tr></tbody></table>
    <div class="s4-text-field s4-code-field" id="code-field"><label for="otp">الرمز</label><input id="otp"></div>
    <div class="s4-text-field"><label for="phone">الهاتف</label><input id="phone" type="tel" value="+44 1174"></div>
    <div class="s4-text-field s4-color-field"><label for="hex">اللون</label><input id="hex" value="#4F46E5"></div>
    <div class="s4-text-field s4-search"><label for="q">بحث</label><input id="q" value="حساب"></div>
    <div class="s4-row"><button class="s4-chip" id="chip"><span class="s4-icon" data-icon="check"></span>مدفوع</button><span class="s4-icon" id="kept" data-icon="back" data-mirror="off"></span>
    ${['list-numbered', 'checklist', 'back', 'play', 'clock', 'history', 'phone', 'check'].map((n) => `<span class="s4-icon" data-icon="${n}"></span>`).join('')}</div>
    <ul class="s4-list"><li><a class="s4-list-item" id="row" href="#x"><span class="s4-list-content"><span class="s4-list-headline">فاتورة</span></span></a></li></ul>`;
  const read = () => {
    const order = (id) => { const e = document.getElementById(id), tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), xs = []; for (let n = tw.nextNode(); n; n = tw.nextNode()) for (let i = 0; i < n.length; i++) { if (/[\s\p{Cf}]/u.test(n.data[i])) continue; const g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + 1); const r = g.getBoundingClientRect(); xs.push(r.left + r.width / 2); } return xs.length > 1 && xs.every((x, i) => !i || x > xs[i - 1]); };
    const $ = (s) => document.querySelector(s), box = (s) => $(s).getBoundingClientRect(), cs = (s) => getComputedStyle($(s));
    const slots = [...document.querySelectorAll('.s4-code-field-slot')].map((s) => s.getBoundingClientRect().left), field = box('#code-field'), last = [...document.querySelectorAll('.s4-code-field-slot')].pop().getBoundingClientRect(), cell = box('#num'), g = document.createRange(); g.selectNodeContents($('#num'));
    return { order: Object.fromEntries(['pre', 'code', 'kbd', 'keys', 'tel', 'amount', 'num'].map((k) => [k, order(k)])), slots: slots.every((x, i) => !i || x > slots[i - 1]), slotsAt: [Math.round(field.left - slots[0]), Math.round(field.right - last.right)], label: Math.round(field.right - box('#code-field > label').right),
      inputs: Object.fromEntries(['phone', 'hex', 'q'].map((k) => [k, [cs('#' + k).direction, cs('#' + k).textAlign]])), chip: [cs('#chip').paddingLeft, cs('#chip').paddingRight], row: [cs('#row').paddingLeft, cs('#row').paddingRight], num: Math.round(g.getBoundingClientRect().left - cell.left) };
  };
  const en = await own(body, {}), e = await en.evaluate(read), ar = await own(body, { lang: 'ar', dir: 'rtl' }), a = await ar.evaluate(read);
  expect(Object.values(e.order).every(Boolean), 'on an English page every one of them runs from left to right (the measure is right)', e.order);
  for (const [k, name] of [['pre', 'a line of code'], ['code', 'code in a sentence, its leading dots first'], ['kbd', 'a key with its sign (⌘K)'], ['keys', 'a combination of keys'], ['tel', 'a phone number, its + first'], ['amount', 'an amount, its minus first'], ['num', 'a figure in a table, its minus first']]) expect(a.order[k], `${name} is read from left to right on an Arabic page`, a.order);
  expect(e.slots && a.slots, 'the boxes of a one-time code run from left to right on both', a);
  expect(a.slotsAt[1] <= 1 && a.label <= 1, 'and stand at the right, under their label, on the Arabic one', [a.slotsAt, a.label]);
  expect(a.inputs.phone[0] === 'ltr' && a.inputs.hex[0] === 'ltr' && a.inputs.q[0] === 'rtl' && e.inputs.phone[1] === 'start', 'a phone number and a color value are typed from left to right, a search in the direction of the page', a.inputs);
  expect(e.chip[0] === a.chip[1] && e.chip[1] === a.chip[0] && e.chip[0] !== e.chip[1], 'a chip with an icon changes sides, its narrow side with it', [e.chip, a.chip]);
  expect(e.row[0] === a.row[1] && e.row[1] === a.row[0] && e.row[0] !== e.row[1], 'so does a row of a list', [e.row, a.row]);
  expect(a.num < 40, 'a column of figures stands at the end of its cell, the left', a.num);
  const i = await ar.evaluate(icons, POINTS); expect(!i.bad.length && i.on >= 3 && i.off >= 5, 'lists and back are mirrored; play, a clock, a phone, a check and data-mirror="off" are not, nor are the figures inside a list', i);
  expect(!en.errs.length && !ar.errs.length, 'no script errors', en.errs.concat(ar.errs));
}

/* ---------- an amount is one piece, wherever the text runs ---------- */
/* the characters of an element as they are drawn, from left to right: [character, left, right]; spaces and marks of direction are not drawn. Where a run of figures begins
   WebKit gives a character two boxes, one with no width at the other end of the run: the wide one is the character */
function drawn(sel) {
  const e = typeof sel === 'string' ? document.querySelector(sel) : sel, out = [], tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), r = document.createRange();
  for (let n = tw.nextNode(); n; n = tw.nextNode()) for (let i = 0; i < n.length; i++) {
    if (/[\s\p{Cf}]/u.test(n.data[i])) continue;
    r.setStart(n, i); r.setEnd(n, i + 1); const b = [...r.getClientRects()].sort((a, b) => b.width - a.width)[0]; if (b) out.push([n.data[i], b.left, b.right, b.top]);
  }
  return out.sort((a, b) => a[1] + a[2] - b[1] - b[2]);
}
const read = (row) => row.map((x) => x[0]).join('').replace(/[-−]/g, '-');
if (PART === 'money') {
  console.log(`money (${BROWSER})`);
  const VALUES = [[29100, {}], [45000, { signDisplay: 'always' }], [-8600, {}], [-1284.5, { minimumFractionDigits: 2 }], [20000, { notation: 'compact' }]];
  for (const lang of ['ar', 'he', 'fa', 'ur']) {
    const page = await own('<p id="line">الرصيد <b id="fig"></b> الآن · Fieldline</p><div class="s4-stat"><span class="s4-stat-label">x</span><span class="s4-stat-value" id="stat"></span></div><table class="s4-table"><thead><tr><th>x</th><th class="num">y</th></tr></thead><tbody><tr><td>x</td><td class="num" id="cell"></td></tr></tbody></table>', { lang, dir: 'rtl' }, 900);
    await page.evaluate(`window.drawn = ${drawn}`);
    for (const [v, o] of VALUES) {
      const got = await page.evaluate(([v, o]) => {
        const f = S4.util.intl(document.body, 'NumberFormat', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 - 2 * !o.minimumFractionDigits, ...o }), p = f.formatToParts(v), of = (re) => p.filter((x) => re.test(x.type)).map((x) => x.value.replace(/\p{Cf}/gu, '')).join('');
        const put = (id, t) => { document.getElementById(id).textContent = t; }, text = f.format(v), raw = new Intl.NumberFormat(document.documentElement.lang, f.resolvedOptions()).format(v);
        put('fig', text); put('stat', text); put('cell', text); const at = ['#line', '#stat', '#cell'].map((s) => drawn(s)); put('fig', raw); at.push(drawn('#line'));
        return { at, cur: of(/currency/), num: of(/^(integer|group|decimal|fraction)$/), sign: of(/Sign/), word: of(/compact/), first: p.findIndex((x) => x.type === 'currency') < p.findIndex((x) => x.type === 'integer') };
      }, [v, o]);
      const sign = got.sign.replace('−', '-'), word = /[a-z]/i.test(got.word) ? got.num + got.word : [...got.word].reverse().join('') + got.num;   /* a word for thousands stands to the left of the digits */
      const want = got.first ? sign + got.cur + word : got.cur + (/[٠-٩]/.test(got.num) ? word + sign : /[a-z]/i.test(got.word) || !got.word ? sign + word : word.replace(got.num, sign + got.num)), seen = got.at.map(read), what = `${lang}: ${v}${o.notation ? ' in thousands' : ''}`;
      /* the letters of a word are joined, and where one begins inside a joined pair is the engine's own: a word is looked for by its place, not letter by letter */
      const loose = (t) => t.replace(/[\u0590-\u05ff\u0620-\u065f\u066e-\u06ef]+/g, (m) => /[٠-٩۰-۹]/.test(m) ? m : 'w');
      expect(seen.slice(0, 3).every((t) => loose(t).includes(loose(want))), `${what} is one piece in a sentence, a stat and a table: ${want}`, seen);
      if (lang === 'ar' && !got.word) expect(!seen[3].includes(want), `${what} as Intl writes it is torn, and the measure sees it`, seen[3]);
    }
    expect(!page.errs.length, `${lang}: no script errors`, page.errs); await page.context().close();
  }

  const CHIP = '<span class="s4-amount-mark s4-status" data-tone="success" role="img" aria-label="Up"><span class="s4-icon" data-icon="chevron-up"></span></span>';
  const body = `<div id="card" style="display:flex;flex-direction:column;inline-size:560px"><h3>الرصيد</h3>
      <span class="s4-amount" data-size="hero" id="made" data-value="84320" data-currency="USD" data-decimals="0"><span class="s4-amount-cur">$</span><span class="s4-amount-whole">84,320</span> ${CHIP}</span>
      <span class="s4-amount" data-size="hero" id="less" data-value="-1284.5" data-currency="USD"><span class="s4-amount-cur">$</span><span class="s4-amount-whole">−1,284</span><span class="s4-amount-dec">.50</span></span>
      <span class="s4-amount" id="plain"><span class="s4-amount-cur">$</span><span class="s4-amount-whole">6,240</span></span>
      <span class="s4-amount" id="rate"><span class="s4-amount-whole">+11.7</span><span class="s4-amount-unit">%</span></span></div>
    <div class="s4-slider" data-value="heading" data-suffix=" km/h" id="speed"><label for="s1">x</label><input type="range" id="s1" min="0" max="200" value="120"></div>
    <div class="s4-slider" data-value="heading" data-prefix="$" id="price"><label for="s2">x</label><input type="range" id="s2" min="-50" max="50" value="-20"></div>
    <div class="s4-slider" data-value="heading" data-suffix="°C" id="heat"><label for="s3">x</label><input type="range" id="s3" min="0" max="90" value="20"></div>
    <div class="s4-text-field s4-number-field"><label for="n1">x</label><input id="n1" value="40"><span class="s4-text-field-affix" data-suffix id="affix">US$</span></div>
    <div class="s4-text-field"><label for="n2">x</label><input id="n2" value="20"><span class="s4-text-field-affix" data-suffix id="degree">°C</span></div>
    <figure class="s4-chart" id="chart" data-type="column" data-labels="2026-09,2026-10,2026-11" data-values="8000,29000,45000" data-format="currency:USD" style="inline-size:600px"><figcaption class="s4-chart-title">x</figcaption></figure>`;
  const look = async (opts) => {
    const page = await own(body, opts, 900); await page.evaluate(`window.drawn = ${drawn}`); await Q.quiet(page);
    const got = await page.evaluate(() => {
      const box = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return [b.left, b.right]; }, out = { ids: {}, card: box('#card'), chip: box('#made .s4-amount-mark') };
      for (const id of ['made', 'less', 'plain', 'rate', 'affix', 'degree']) out.ids[id] = drawn('#' + id);
      for (const id of ['speed', 'price', 'heat']) out.ids[id] = drawn(`#${id} output`);
      out.axis = [...document.querySelectorAll('#chart svg text')].filter((t) => /[$]/.test(t.textContent)).map((t) => drawn(t)); return out;
    });
    got.text = Object.fromEntries(Object.entries(got.ids).map(([k, r]) => [k, read(r).replace(/[٠-٩]/g, (c) => c.charCodeAt() & 15).replace(/٬/g, ',').replace(/٫/g, '.')]));
    expect(!page.errs.length, `${opts.lang}: no script errors`, page.errs); return { ...got, page };
  };
  const between = (row, a, b) => { const i = row.findIndex((x) => x[0] === a), j = row.findIndex((x) => x[0] === b); return row[j][1] - row[i][2]; };
  const ar = await look({ lang: 'ar', dir: 'rtl' }), num = ar.ids.made.filter((x) => /\p{Nd}/u.test(x[0]));
  expect(ar.text.made === 'US$84,320' && ar.text.less === 'US$-1,284.50' && ar.text.plain === '$6,240', 'ar: a big amount is one piece: the currency, then its sign and digits, with no part between', ar.text);
  expect(ar.text.rate === '+11.7%', 'ar: a figure with a percent sign keeps both on their sides', ar.text.rate);
  expect(ar.card[1] - num[num.length - 1][2] < 8, 'ar: it starts at the right, where its title does', [ar.card, num[num.length - 1]]);
  expect(between(ar.ids.made, '$', num[0][0]) > 2 && ar.chip[1] < ar.ids.made[0][1], 'ar: with a space between currency and number, and the mark of its change after both, at the left', [ar.chip, ar.ids.made]);
  expect(ar.text.speed === 'km/h120' && ar.text.price === '$-20' && ar.text.heat === '20°C', 'ar: a slider\'s value with a unit, a currency and a sign', ar.text);
  expect(ar.text.affix === 'US$' && ar.text.degree === '°C', 'ar: a unit beside a field is whole', ar.text);
  expect(ar.axis.length >= 3 && ar.axis.every((r) => read(r).startsWith('US$')), 'ar: every amount on the axis of a chart has its currency whole, at its left', ar.axis.map(read));
  /* while the digits roll each is a box of its own, and boxes run the way the text does */
  const live = await (await browser.newContext({ viewport: { width: 900, height: 844 }, reducedMotion: 'no-preference' })).newPage(); await live.goto(ORIGIN + '/blank'); await live.evaluate(() => S4.ready); await live.evaluate(`window.drawn = ${drawn}`);
  const rolls = await live.evaluate(() => { const b = document.createElement('p'); b.textContent = '1,284'; document.querySelector('main').append(b); S4.transition.roll(b, '1,297'); const mid = drawn(b), on = b.querySelectorAll('.s4-roll').length; return new Promise((r) => setTimeout(() => r({ mid, on, end: b.innerHTML }), 1500)); });
  expect(rolls.on === 2 && read(rolls.mid) === '1,297' && rolls.end === '1,297', 'ar: digits keep their order while they roll, and land as plain text', [read(rolls.mid), rolls.on, rolls.end]); await live.context().close();
  /* the same page in German, in English again, and in English from the start */
  await ar.page.evaluate(() => { document.documentElement.lang = 'de'; document.documentElement.dir = 'ltr'; }); await Q.quiet(ar.page); await ar.page.waitForTimeout(200);
  const de = await ar.page.evaluate(() => ({ made: drawn('#made'), less: drawn('#less'), plain: drawn('#plain'), text: document.querySelector('#made').textContent, card: document.querySelector('#card').getBoundingClientRect().left, axis: [...document.querySelectorAll('#chart svg text')].map((t) => t.textContent).filter((t) => /[$]/.test(t)) }));
  expect(read(de.made) === '84.320$' && read(de.less) === '-1.284,50$' && read(de.plain) === '6,240$' && /84\.320\u00a0\$/.test(de.text), 'de: the currency stands behind the number, a space between them that does not break', [read(de.made), read(de.less), read(de.plain), de.text]);
  expect(between(de.made, '0', '$') > 2 && de.made[0][1] - de.card < 8, 'de: and the amount starts at the left', [de.made, de.card]);
  expect(de.axis.length >= 3 && de.axis.every((t) => /^-?[\d.]+\u00a0(Tsd\.\u00a0)?\$$/.test(t)), 'de: so do the amounts on the axis of a chart', de.axis);
  await ar.page.evaluate(() => { document.documentElement.lang = 'en'; }); await Q.quiet(ar.page); await ar.page.waitForTimeout(200);
  const parts = (p) => p.evaluate(() => ['made', 'less', 'plain', 'rate'].map((i) => { const e = document.getElementById(i); return [e.textContent.trim(), [...e.children].map((c) => c.className).join(), Math.round(e.getBoundingClientRect().height)]; }));
  const back = await parts(ar.page), en = await look({ lang: 'en' }), first = await parts(en.page);
  expect(JSON.stringify(back) === JSON.stringify(first) && first[0][0] === '$84,320' && first[1][0] === '$−1,284.50' && first[2][0] === '$6,240' && !/s4-own/.test(await en.page.locator('#made').innerHTML()), 'en: as it was written, with nothing added, and back again the same', [back, first]);
  await ar.page.context().close(); await en.page.context().close();
}

/* ---------- faces, spacing and slant ---------- */
if (PART === 'faces') {
  console.log(`faces (${BROWSER})`);
  const body = '<h1 class="s4-headline-large" id="h">Orion</h1><button class="s4-button" id="b">Orion</button><p id="p"><em id="em">Orion</em></p><div class="s4-text-field"><label for="f">A</label><input id="f"></div>';
  const read = () => Object.fromEntries(['h', 'b', 'p', 'em', 'f'].map((id) => { const c = getComputedStyle(document.getElementById(id)); return [id, { family: c.fontFamily, space: c.letterSpacing, line: parseFloat(c.lineHeight) / parseFloat(c.fontSize), synth: c.fontSynthesisStyle || c.fontSynthesis, hyphens: c.hyphens || c.webkitHyphens }]; }));
  const all = {}, page = await own(body, {});
  const put = (l) => page.evaluate((l) => { document.documentElement.lang = l; }, l);
  for (const l of ['en', 'ar', 'bn', 'ja', 'ko', 'zh', 'zh-Hant', 'zh-TW', 'de', 'fr']) { await put(l); all[l] = await page.evaluate(read); }
  await put('en'); expect(JSON.stringify(await page.evaluate(read)) === JSON.stringify(all.en), 'English is as it was after nine other languages');
  expect(JSON.stringify(all.fr) === JSON.stringify(all.en), 'French is set as English is', [all.fr, all.en]);
  const after = (l) => all[l].b.family.replace(/^"?Inter"?,\s*/, '');
  expect(['ja', 'ko', 'zh', 'zh-Hant', 'zh-TW'].every((l) => after(l) === 'sans-serif' && all[l].h.family === all[l].b.family), 'Japanese, Korean and Chinese: Inter, then the face the browser keeps for the language, never the computer\'s own, which draws one with the forms of another', [all.ja.b.family, all.zh.h.family]);
  expect(/^system-ui/.test(after('ar')) && after('ar') === after('en') && after('bn') === after('en'), 'Arabic and Bengali: Inter, then the system\'s face for the script', all.ar.b.family);
  expect(['ar', 'bn', 'ja', 'ko', 'zh'].every((l) => ['h', 'b', 'f'].every((k) => /^(0px|normal)$/.test(all[l][k].space))), 'no letter spacing in Arabic, Bengali, Japanese, Korean or Chinese', ['ar', 'bn', 'ja', 'ko', 'zh'].map((l) => ['h', 'b', 'f'].map((k) => all[l][k].space)));
  expect(['ar', 'bn'].every((l) => all[l].h.line >= 1.45 && all[l].b.line >= 1.4) && all.en.h.line < 1.35, 'a heading\'s line in Arabic and Bengali is one and a half times its size', [all.ar.h, all.en.h]);
  expect(['ar', 'ja'].every((l) => /none/.test(all[l].em.synth)), 'emphasis is not a slant made up for a face that has none', [all.ar.em, all.en.em]);
  expect(all.de.p.hyphens === 'auto' && all.en.p.hyphens !== 'auto' && all.fr.p.hyphens !== 'auto', 'German may end a line with a hyphen, English and French as before', [all.de.p, all.en.p]);
  await page.evaluate(() => { document.documentElement.dataset.typeText = 'serif'; }); await put('ja');
  const serif = await page.evaluate(read); expect(/^ui-serif/.test(serif.b.family), 'a page that chose a serif keeps it in Japanese', serif.b.family);
  /* the measure of the ink sees a cut glyph: the same Arabic heading in a box as tall as an English line */
  const cut = await own('<h1 id="c" style="overflow:hidden;font-size:40px;line-height:20px;height:20px">لِلْمُحاسِبِين</h1>', { lang: 'ar', dir: 'rtl' });
  const said = await cut.evaluate(audit, { tall: true }); expect(said.some((x) => /a glyph is cut by h1#c/.test(x)) && said.some((x) => /shorter than its ink/.test(x)), 'known-bad: a heading in too low a line and box is found by the measure the pages are read with', said);
}

/* ---------- another language on a page in use ---------- */
if (PART === 'live') {
  console.log(`live (${BROWSER})`);
  const page = await own(`
    <div class="s4-text-field"><label for="note">Note</label><input id="note"></div>
    <div class="s4-text-field"><label for="long">Message</label><textarea id="long"></textarea></div>
    <div class="s4-text-field"><label for="due">Due</label><input id="due" type="date" value="2026-03-05"></div>
    <div class="s4-text-field s4-number-field"><label for="sum">Sum</label><input id="sum" value="1234.5" data-decimals="2" data-step="0.5"></div>
    <div class="s4-month" id="month" data-month="2026-03" aria-label="Month"></div>
    <span class="s4-amount" id="amount"><span class="s4-amount-whole">0</span><span class="s4-amount-dec">.00</span></span>`, {}, 1280);
  await page.evaluate(() => S4.amount.set(document.getElementById('amount'), 98765.4)); await Q.quiet(page);
  await page.fill('#long', 'Half a sent'); await page.click('#note'); await page.keyboard.type('Rent for Ma');
  const read = () => page.evaluate(() => ({ note: document.getElementById('note').value, long: document.getElementById('long').value, focus: document.activeElement.id, caret: document.getElementById('note').selectionStart, iso: document.getElementById('due').value, due: (document.querySelector('.s4-date-picker-value') || {}).textContent, sum: document.getElementById('sum').value, month: (document.querySelector('.s4-month-title') || document.querySelector('.s4-month')).textContent.slice(0, 40), amount: document.getElementById('amount').textContent }));
  const to = async (lang, dir) => { await page.evaluate(([l, d]) => { document.documentElement.lang = l; document.documentElement.dir = d; }, [lang, dir]); await page.waitForTimeout(60); await Q.quiet(page); return read(); };
  const en = await read(), de = await to('de', 'ltr'), ar = await to('ar-EG', 'rtl'), bn = await to('bn', 'ltr'), ja = await to('ja', 'ltr'), back = await to('en', 'ltr');
  for (const [l, r] of Object.entries({ de, ar, bn, ja })) {
    expect(r.note === 'Rent for Ma' && r.long === 'Half a sent' && r.focus === 'note' && r.caret === 11, `${l}: what was typed stays, with the focus and the caret`, r);
    expect(r.iso === '2026-03-05' && r.due && r.due !== en.due && r.month !== en.month, `${l}: the date and the month are written in the language (${r.due})`, [r.due, r.month]);
  }
  expect(en.sum === '1,234.50' && de.sum === '1.234,50' && /[٠-٩]/.test(ar.sum) && /[০-৯]/.test(bn.sum), 'a number in a field is written the way each language writes it', [en.sum, de.sum, ar.sum, bn.sum]);
  expect(/98,765\.40/.test(en.amount) && /98\.765,40/.test(de.amount) && ar.amount !== en.amount, 'and so is an amount', [en.amount, de.amount, ar.amount]);
  expect(JSON.stringify(back) === JSON.stringify(en), 'English comes back as it was', [en, back]);
  expect(!page.errs.length, 'no script errors', page.errs);
}

/* ---------- a template in three languages, with its own switch (decision 0150) ---------- */
if (PART === 'switch') {
  console.log(`switch (${BROWSER})`);
  for (const width of [390, 1280]) {
    const page = await open('about:blank', width), files = []; page.on('request', (r) => { const m = /orion\.words\.(\w+)\.min\.js/.exec(r.url()); if (m && m[1] !== 'min') files.push(m[1]); });
    await page.goto(`${ORIGIN}/templates/dashboard.html`); await Q.ready(page);
    /* the words of every view and panel, as the page has them: the language's own name in the menu is the only one that stays */
    const read = () => page.evaluate(() => ({ lang: document.documentElement.lang, dir: getComputedStyle(document.body).direction, title: document.title, words: [...document.querySelectorAll('.s4-app [data-say], .s4-app .s4-nav-label, .s4-app .s4-pane-title, .s4-app th, .s4-side-sheet label, .s4-app [data-say-name]')].map((e) => e.dataset.sayName ? e.getAttribute('aria-valuetext') || e.getAttribute('aria-label') : e.textContent.trim()), cash: document.querySelector('.tl-cash-value').textContent.trim(), row: document.querySelector('.tl-owed .s4-list-supporting').textContent, cell: document.querySelector('.s4-table tbody td[data-value]').textContent, label: document.querySelector('.s4-table tbody td').getAttribute('data-label'), bar: document.querySelector('.s4-app-bar-title').textContent, table: (document.querySelector('.s4-chart button') || {}).textContent, close: document.querySelector('#tl-new .s4-icon-button[data-close]').getAttribute('aria-label') + ' ' + document.querySelector('#tl-new .s4-sheet-actions [data-close]').textContent, over: document.documentElement.scrollWidth - innerWidth }));
    const choose = async (l) => { await page.click('[data-menu="tl-more"]'); await Q.quiet(page); await page.click('[data-submenu="tl-language"]'); await Q.quiet(page); if (SHOTS && l === 'de') await page.screenshot({ path: join(SHOTS, `${BROWSER}-switch-menu-${width}.png`) }); await page.click(`#tl-language [value="${l}"]`); await page.waitForLoadState('networkidle'); await Q.quiet(page); };
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${BROWSER}-switch-en-${width}.png`), fullPage: true }); }
    const en = await read(); expect(en.lang === 'en' && !files.length && en.cash === '$84,320', `${width}: it opens in English, and fetches no language file`, [en.lang, files, en.cash]);
    for (const [l, want] of [['de', { dir: 'ltr', cash: /^84\.320\u00a0\$$/, row: /34 Tage/, cell: '14. Okt.', label: 'Kunde', nav: 'Übersicht' }], ['ar', { dir: 'rtl', cash: /84,320|٨٤٬٣٢٠/, row: /يومًا/, cell: /أكتوبر/, label: 'العميل', nav: 'نظرة عامة' }]]) {
      await choose(l); const r = await read(), is = (a, b) => (b.test ? b.test(a) : a === b);
      expect(r.lang === l && r.dir === want.dir && is(r.cash, want.cash) && is(r.row, want.row) && is(r.cell, want.cell) && r.words.includes(want.nav), `${width} ${l}: words, amounts and dates are written in the language`, r);
      expect(r.label === want.label, `${width} ${l}: a cell is named by its column's new words where rows stack`, r.label);
      const same = r.words.filter((x, i) => x === en.words[i] && /[a-z]{3}/i.test(x) && x !== 'Status'); expect(!same.length, `${width} ${l}: no word is left in English`, same);
      /* the hero number starts where its title starts, its currency on the side the language has it; an amount in a list is one piece */
      const money = await page.evaluate(`(${(drawn) => { const row = (s) => drawn(s), ink = (s) => { const r = document.createRange(); r.selectNodeContents(document.querySelector(s)); return r.getBoundingClientRect(); }, a = row('.tl-cash-value'), t = ink('#cash-h'); return { cash: a.map((x) => x[0]).join(''), start: Math.round(getComputedStyle(document.body).direction === 'rtl' ? t.right - a[a.length - 1][2] : a[0][1] - t.left), rows: [...document.querySelectorAll('.tl-up-amt')].map((e) => row(e).map((x) => x[0]).join('')) }; }})(${drawn})`);
      expect(l === 'de' ? money.cash === '84.320$' && money.rows[0] === '−8.600$' : /^US\$(84,320|٨٤٬٣٢٠)$/.test(money.cash) && /^US\$(−8,600|٨٬٦٠٠−)$/.test(money.rows[0]), `${width} ${l}: amounts are one piece, the currency on its own side`, money);
      expect(Math.abs(money.start) <= 8, `${width} ${l}: the big one starts where its title does`, money.start);
      if (files.filter((x) => x === l).length === 1 && existsSync(join(root, `components/orion.words.${l}.min.js`))) expect(r.table && r.table !== en.table && !/Close|Cancel/.test(r.close), `${width} ${l}: and so are Orion's own (${r.table}, ${r.close})`, [r.table, r.close]);
      expect(files.filter((x) => x === l).length === 1, `${width} ${l}: its language file is fetched once`, files);
      for (const v of ['overview', 'invoices', 'accounts']) {
        await page.evaluate((v) => S4.app.go(document.querySelector('.s4-app'), v), v); await Q.quiet(page);
        const found = await page.evaluate(audit, { tall: l === 'ar' }); if (l === 'ar') found.push(...(await page.evaluate(icons, POINTS)).bad);
        expect(!found.length, `${width} ${l}: ${v} is whole`, found);
        if (SHOTS) await page.screenshot({ path: join(SHOTS, `${BROWSER}-switch-${l}-${v}-${width}.png`), fullPage: true });
      }
      await page.reload(); await Q.ready(page); await Q.quiet(page); const again = await read();
      expect(again.lang === l && again.dir === want.dir && JSON.stringify(again.words) === JSON.stringify(r.words), `${width} ${l}: the choice is there after a reload`, again);
      files.length = 0;
      await page.evaluate(() => S4.app.go(document.querySelector('.s4-app'), 'overview')); await Q.quiet(page);
    }
    await choose('en'); const back = await read(); delete back.over; delete en.over;
    expect(JSON.stringify(back) === JSON.stringify(en), `${width}: English comes back word for word`, [en, back]);
    expect(!page.errs.filter((e) => !/words\.ar/.test(e)).length, `${width}: no script errors`, page.errs); await page.context().close();
  }
}

await browser.close(); server.close();
process.exit(fails ? 1 : 0);
