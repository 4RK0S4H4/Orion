/* temporary: issue 229 */
import { createServer } from 'node:http'; import { readFileSync, readdirSync } from 'node:fs'; import { deflateSync } from 'node:zlib'; import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const R = join(dirname(fileURLToPath(import.meta.url)), '../..');
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/x.js')('playwright'); }
const { midMotion, launchOptions, MOVES, blocks, png } = await import(R + '/skill/orion/scripts/' + (process.argv.includes('--old=1') ? 'midold229' : 'midmotion') + '.mjs');
const { quiet, ready, arm } = await import(R + '/skill/orion/scripts/quiet.mjs');
const o = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const T = { html: 'text/html', css: 'text/css', js: 'text/javascript', woff2: 'font/woff2', svg: 'image/svg+xml', json: 'application/json' };
const srv = createServer((q, r) => { try { const p = decodeURIComponent(q.url.split('?')[0]); const b = readFileSync(R + p); r.setHeader('content-type', T[p.split('.').pop()] || 'application/octet-stream'); r.end(b); } catch (e) { r.statusCode = 404; r.end(); } }).listen(0);
await new Promise((r) => setTimeout(r, 100)); const ORIGIN = 'http://localhost:' + srv.address().port;
const name = o.browser || 'firefox', runs = +(o.runs || 10), hogs = +(o.hogs || 0), wait = +(o.wait || 0), at = o.at || 'pointerenter';
const H = Array.from({ length: hogs }, () => spawn('node', ['-e', 'for(;;);']));
const b = await pw[name].launch(launchOptions(name, { scrollbars: true }));
const crc = (buf) => { let c = ~0; for (const x of buf) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
function crop(buf, x, y, w, h) { const P = png(buf), raw = Buffer.alloc(h * (1 + w * 3)); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let k = 0; k < 3; k++) raw[j * (1 + w * 3) + 1 + i * 3 + k] = P.px[((y + j) * P.w + x + i) * P.bpp + k]; const ch = (t, d) => { const q = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(q)); return Buffer.concat([l, q, c]); }; const I = Buffer.alloc(13); I.writeUInt32BE(w, 0); I.writeUInt32BE(h, 4); I[8] = 8; I[9] = 2; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', I), ch('IDAT', deflateSync(raw)), ch('IEND', Buffer.alloc(0))]).toString('base64'); }
const state = () => {
  const n = (e) => e ? e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '') : null, f = (e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10).join(','); };
  const an = (e) => document.getAnimations().filter((a) => a.effect && a.effect.target && (e === a.effect.target || e.contains(a.effect.target))).map((a) => `${n(a.effect.target)}${a.effect.pseudoElement || ''} ${a.transitionProperty || a.animationName || a.id || 'script'} ${a.playState}${a.pending ? ' pending' : ''}@${Math.round(a.currentTime * 10) / 10}/${a.effect.getComputedTiming().endTime}`);
  const h = document.querySelector('.s4-switch-handle'), c = getComputedStyle(h), t = document.getElementById('s4-tooltip'), l = h.closest('label');
  return { ms: Math.round(performance.now()), y: scrollY, track: f(h.parentElement), handle: f(h), css: [c.translate, c.transform, c.backgroundColor, c.width].join(' | '), hoverSwitch: l.matches(':hover'), sw: an(l), moving: l.getAttribute('data-s4-moving'), checked: l.firstChild.checked, active: n(document.activeElement), fv: document.activeElement.matches(':focus-visible'), input: document.documentElement.dataset.s4Input, hover: n([...document.querySelectorAll(':hover')].pop()), arm: window.__s4arm,
    tip: t && { hidden: t.hidden, rect: t.hidden ? '' : f(t), op: getComputedStyle(t).opacity, words: t.textContent, wordsOp: t.firstChild ? getComputedStyle(t.firstChild).opacity : '', after: getComputedStyle(t, '::after').transform + ' ' + getComputedStyle(t, '::after').opacity, emerge: t.hasAttribute('data-s4-emerge'), an: an(t), seen: t.getClientRects().length && t.checkVisibility({ opacityProperty: true }) } };
};
let bad = 0, stop = false;
/* other pages checked by the same process, as the suite's four workers do */
const beside = Array.from({ length: +(o.beside || 0) }, async () => { const p2 = await b.newPage(); await p2.goto(ORIGIN + '/components/divider/divider.html'); while (!stop) await midMotion(p2, { moves: MOVES }); });

for (let i = 0; i < runs; i++) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: +(o.vh || 800) }, colorScheme: 'light', deviceScaleFactor: 1 }), page = await ctx.newPage();
  await arm(page); await page.goto(ORIGIN + '/components/base/themes.html', { waitUntil: 'load' }); await ready(page);
  await page.keyboard.press('Tab'); await page.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); }); await page.mouse.move(1, 1); await quiet(page);
  await page.evaluate(([W, at]) => {
    window.__log = []; const n = performance.now.bind(performance), L = (x) => __log.push(Math.round(n()) + ' ' + x);
    new MutationObserver((l) => { for (const m of l) if (m.target.id === 's4-tooltip' && /hidden|emerge/.test(m.attributeName)) L(`tip ${m.attributeName} ${m.target.getAttribute(m.attributeName)}`); }).observe(document.documentElement, { attributes: true, subtree: true });
    for (const e of ['pointerenter', 'pointerleave', 'pointerdown', 'pointerup', 'click', 'focus', 'blur', 'scroll']) addEventListener(e, (x) => { if (x.target === document) return L(e); if (x.target.matches && x.target.matches('.s4-nav-item, [data-rail-toggle], .s4-switch *, .s4-switch') || e === 'focus' || e === 'pointerdown') L(`${e} ${x.target.className} ${x.target.textContent ? x.target.textContent.trim().slice(0, 8) : ''}`); }, true);
    if (W) document.querySelectorAll('.s4-nav-rail .s4-nav-item')[1].addEventListener(at, () => { const t = n(); while (n() - t < W); });
  }, [wait, at]);
  const rec = [], own = page.screenshot.bind(page);
  page.screenshot = async (x) => { const s = await page.evaluate(state), buf = await own(x), s2 = await page.evaluate(state); rec.push({ s, buf, s2 }); return buf; };
  /* the gap a slow runner leaves between the picture before and the press */
  const ev = page.evaluate.bind(page);
  page.evaluate = async (f, a) => { const r = await ev(f, a), nm = typeof f === 'function' ? f.name : ''; if (nm === (o.after || 'lines') && (nm !== 'lines' || a === 'before') && +o.gap) await new Promise((q) => setTimeout(q, +o.gap)); return r; };
  if (o.nudge) { const own2 = page.evaluate; let done = false; page.evaluate = async (f, a) => { const r = await own2(f, a); if (!done && f && f.name === 'shapes' && await ev(() => scrollY) > 100) { done = true; const q = await ev(() => { const r = document.querySelectorAll('.s4-nav-rail .s4-nav-item')[1].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await page.mouse.move(q[0], q[1] + 9); } return r; }; }
  const moves = (o.kinds ? MOVES.filter((m) => o.kinds.split(',').includes(m.kind)) : MOVES);
  const out = await midMotion(page, { moves }), log = await page.evaluate(() => __log);
  if (out.length || (o.show && i === 0)) {
    if (out.length) bad++;
    console.log(`\n### run ${i}`, out); console.log(log.join('\n'));
    if (bad <= +(o.keep || 2)) { let last = null; rec.forEach((r, k) => { const bl = last ? blocks(last, r.buf, {}) : []; last = r.buf; console.log(`shot ${k + 1}`, JSON.stringify(r.s)); if (JSON.stringify(r.s2) !== JSON.stringify(r.s)) console.log('   after', JSON.stringify(r.s2)); if (bl.length) { console.log('   changed', JSON.stringify(bl)); console.log('PNG', k + 1, crop(r.buf, 40, 200, 420, 500)); } }); }
  }
  await ctx.close();
}
console.log(`RESULT ${process.argv.slice(2).join(' ')}: ${bad} of ${runs} bad`);
stop = true; await Promise.all(beside); H.forEach((h) => h.kill()); await b.close(); srv.close();
