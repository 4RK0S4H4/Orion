/* What a person sees that styles alone do not say (round 152, decision 0144). Used by check.mjs, in Playwright:

     pictureAudit(page)    words over a picture (an image, a video, a canvas, a background image or gradient), measured on the pixels behind
                           them: the words are hidden for one picture of the screen, and their color is held against the worst twentieth of
                           what is left in their own lines. Every other text is judged by its styles (check.mjs, audit), which cannot see
                           a picture: near-black words on a dark photo passed, and white words on it failed at 1.00:1.
     widthsAudit(...)      the page at more widths than the two that are looked at closely: sideways scroll, words and numbers split
                           across lines, words cut and controls too full, on every view. No motion, one page, resized.
     loadAudit(...)        the page as a first visit has it: its scripts held back until it has drawn itself without them. What moved when they
                           came (layout shift), whether its words had to wait for them, and when the first words could be read.
     mountAudit(...)       the page's content put in again, as an app does when it draws a view: how many times the browser had to lay the
                           page out before the script was done, and which line of the page's asked for it. One for each copy of a part is
                           a slow app; none is right. A count, not a time. */
import { png } from './midmotion.mjs';
import { quiet, frame, until } from './quiet.mjs';

/* in the page: the words with a picture under them that lie on the screen now, or (all) anywhere on the page. Elements found are
   kept in window.__s4over, so check.mjs leaves them to the pixels */
function overPictures(all) {
  const D = document, W = innerWidth, H = innerHeight, sx = scrollX, sy = scrollY;
  const drawn = (v) => v && v !== 'none' && /url\(|gradient\(|image|element\(|paint\(/.test(v);
  const alpha = (c) => { const m = /^rgba\(.*,\s*([\d.]+)\)$|\/\s*([\d.]+)\)$/.exec(c); return c === 'transparent' ? 0 : m ? +(m[1] || m[2]) : 1; };
  const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const meets = (a, b) => a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1;
  const seen = (e) => (e.checkVisibility ? e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : true);
  /* every picture on the page: the elements that are one, and those (or their ::before, ::after) that wear one */
  const pictures = [];
  for (const e of D.body.querySelectorAll('*')) {
    if (e.closest('svg') && !e.matches('image')) continue;
    const own = e.matches('img, video, canvas, image, iframe, object, embed') || drawn(getComputedStyle(e).backgroundImage);
    if (!own && !['::before', '::after'].some((p) => { const s = getComputedStyle(e, p); return s.content !== 'none' && drawn(s.backgroundImage); })) continue;
    const b = box(e); if (b.r - b.l > 4 && b.b - b.t > 4 && seen(e)) pictures.push([e, b]);
  }
  const page = drawn(getComputedStyle(D.body).backgroundImage) || drawn(getComputedStyle(D.documentElement).backgroundImage);
  const over = window.__s4over = window.__s4over || new WeakSet(), out = [];
  if (!pictures.length && !page) return out;
  const isPicture = new Set(pictures.map((p) => p[0]));
  const path = (e) => { const bits = []; for (let n = e; n && n !== D.body && bits.length < 3; n = n.parentElement) { let s = n.tagName.toLowerCase(); if (n.id) s += '#' + n.id; else if (n.classList.length) s += '.' + [...n.classList].slice(0, 2).join('.'); bits.unshift(s); } return bits.join(' > '); };
  const skip = '[hidden], [inert], [aria-hidden="true"], .s4-visually-hidden, [disabled], [aria-disabled="true"], :disabled, [data-s4-skip], svg, iframe, .s4-skip-link';
  /* the parts nothing can point at (a caption over a picture, the picture itself) count too */
  const open = D.createElement('style'); open.textContent = '*, ::before, ::after { pointer-events: auto !important; }'; D.head.append(open);
  const range = D.createRange(), walker = D.createTreeWalker(D.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeValue.trim() ? 1 : 2) }), byEl = new Map();
  for (let t; (t = walker.nextNode());) {
    const el = t.parentElement; if (!el || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|OPTION|TEXTAREA)$/.test(el.tagName) || el.closest(skip)) continue;
    range.selectNodeContents(t); const lines = [...range.getClientRects()].filter((r) => r.width > 2 && r.height > 2).map((r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom }));
    if (lines.length) byEl.set(el, [...(byEl.get(el) || []), ...lines]);
  }
  /* what a person taps by its icon alone: the icon is measured like a large word, 3:1 (decision 0148) */
  const icons = new Map();
  for (const el of D.body.querySelectorAll('.s4-icon, a svg, button svg')) {
    const by = el.closest('a, button, [role="button"], summary'); if (!by || icons.has(el) || el.parentElement.closest('.s4-icon') || by.closest('[hidden], [inert], [disabled], [aria-disabled="true"], [data-s4-skip]') || by.innerText.trim()) continue;
    const b = box(el); if (b.r - b.l > 4 && b.b - b.t > 4) { byEl.set(el, [b]); icons.set(el, by.getAttribute('aria-label') || by.title || 'icon'); }
  }
  for (const [el, lines] of byEl) {
    const near = page || lines.some((a) => pictures.some(([e, b]) => !el.contains(e) && meets(a, b)) || isPicture.has(el));
    if (!near || !seen(el)) continue;
    const cs = getComputedStyle(el);
    if (/text/.test(cs.webkitBackgroundClip || cs.backgroundClip || '') || cs.mixBlendMode !== 'normal') continue;   /* a picture seen through the letters */
    if (all) { out.push({ y: lines[0].t + sy }); continue; }
    /* what lies under the middle of each line, from the top down: a picture before anything that hides it */
    const on = lines.filter((a) => {
      const x = (a.l + a.r) / 2, y = (a.t + a.b) / 2; if (a.l < 0 || a.r > W || a.t < 0 || a.b > H) return false;
      const stack = D.elementsFromPoint(x, y), at = stack.findIndex((e) => e === el || el.contains(e)); if (at < 0 || stack.slice(0, at).some((e) => !el.contains(e) && !e.contains(el) && (isPicture.has(e) || alpha(getComputedStyle(e).backgroundColor) > 0.5))) return false;   /* covered: a bar over it */
      for (const e of [...stack.slice(at), ...(page ? [D.documentElement] : [])]) {
        if (isPicture.has(e) || (page && (e === D.body || e === D.documentElement))) return true;
        const s = getComputedStyle(e); if (alpha(s.backgroundColor) >= 0.99 || (s.backdropFilter || 'none') !== 'none') return false;   /* glass is judged against its worst backdrop (check.mjs) */
      }
      return false;
    });
    if (!on.length) continue;
    let o = 1; for (let n = el; n; n = n.parentElement) o *= +getComputedStyle(n).opacity;
    if (o < 0.99) { over.add(el); continue; }   /* fading in or out: nothing to hold it to */
    over.add(el);
    const size = parseFloat(cs.fontSize), large = size >= 24 || (+cs.fontWeight >= 700 && size >= 18.66);
    const c = D.createElement('canvas').getContext('2d', { willReadFrequently: true }); c.fillStyle = cs.webkitTextFillColor || cs.color; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data;
    el.setAttribute('data-s4-over', '');
    out.push({ lines: on, need: large || icons.has(el) ? 3 : 4.5, fg: [d[0], d[1], d[2], d[3] / 255], words: icons.has(el) ? 'the ' + icons.get(el) + ' icon' : el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40), where: path(el), cover: ((v) => (v && !v.dataset.layout ? { shade: v.dataset.shade || '', page: getComputedStyle(v).backgroundColor } : null))(el.closest('.s4-cover') || (el.closest('.s4-site-header[data-over]') && D.querySelector('.s4-cover'))) });
  }
  open.remove();
  return out;
}
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);

export async function pictureAudit(page, screens = 12) {
  const spots = await page.evaluate(overPictures, true);
  if (!spots.length) return [];
  const out = [], done = new Set(), { h, y0 } = await page.evaluate(() => ({ h: innerHeight, y0: scrollY }));
  /* one stop a screen: as many as the words need, no more */
  const stops = []; for (const y of spots.map((s) => s.y).sort((a, b) => a - b)) if (!stops.length || y > stops[stops.length - 1] + h * 0.7) stops.push(Math.max(0, y - h * 0.15));
  for (const y of stops.slice(0, screens)) {
    await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await quiet(page);
    const found = (await page.evaluate(overPictures, false));
    if (found.length) {
      const hide = await page.addStyleTag({ content: '[data-s4-over], [data-s4-over] * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-decoration-color: transparent !important; text-shadow: none !important; transition: none !important; }' });
      await frame(page, 2);
      const P = png(await page.screenshot({ scale: 'css', caret: 'hide' }));
      await hide.evaluate((n) => { n.remove(); document.querySelectorAll('[data-s4-over]').forEach((e) => e.removeAttribute('data-s4-over')); });
      for (const f of found) {
        const key = f.where + '|' + f.words; if (done.has(key)) continue; done.add(key);
        const all = [];
        for (const r of f.lines) for (let py = Math.floor(r.t); py < r.b && py < P.h; py += 2) for (let px = Math.floor(r.l); px < r.r && px < P.w; px += 2) {
          const o = (py * P.w + px) * P.bpp, bg = [P.px[o], P.px[o + 1], P.px[o + 2]], a = f.fg[3], x = lum(...bg), t = lum(...f.fg.slice(0, 3).map((v, i) => v * a + bg[i] * (1 - a)));
          all.push((Math.max(x, t) + 0.05) / (Math.min(x, t) + 0.05));
        }
        if (all.length < 8) continue;
        const worst = all.sort((a, b) => a - b)[Math.floor(all.length / 20)];
        /* on a cover the shade that would do is named: the picture under the page's even tone, worked out from the same pixels */
        let shade = '';
        if (worst < f.need && f.cover) {
          const V = { '': 0, low: 0.25, medium: 0.45, high: 0.65 }, pg = (f.cover.page.match(/[\d.]+/g) || []).slice(0, 3).map(Number), had = V[f.cover.shade] || 0;
          for (const k of ['low', 'medium', 'high']) if (!shade && V[k] > had && pg.length === 3) {
            const by = (V[k] - had) / (1 - had), r = [];
            for (const l of f.lines) for (let py = Math.floor(l.t); py < l.b && py < P.h; py += 2) for (let px = Math.floor(l.l); px < l.r && px < P.w; px += 2) { const o = (py * P.w + px) * P.bpp, bg = [0, 1, 2].map((i) => P.px[o + i] * (1 - by) + pg[i] * by), x = lum(...bg), t = lum(...f.fg.slice(0, 3)); r.push((Math.max(x, t) + 0.05) / (Math.min(x, t) + 0.05)); }
            if (r.sort((a, b) => a - b)[Math.floor(r.length / 20)] >= f.need) shade = `; data-shade="${k}" on .s4-cover is the least that passes here`;
          }
          if (!shade) shade = '; no shade is enough here: move the words (data-place), the picture (--s4-cover-at), or put them beside it (data-layout="beside")';
        }
        if (worst < f.need) out.push(`"${f.words}" in ${f.where} is ${worst.toFixed(2)}:1 (needs ${f.need}) on the picture behind it, measured where the picture is worst for it: words over a picture need a scrim between, their own surface, or a part of the picture that stays plain at every width (picture contrast)${shade}`);
      }
    }
  }
  await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y0); await quiet(page);
  return out;
}

/* the widths between and beyond the two a page is looked at closely: a small phone, a tablet, a small laptop, a common laptop, a large
   screen. Coverage review F5: a dashboard split its money across two lines at 1440 and at no width that was checked */
export const WIDTHS = [320, 768, 1024, 1440, 1920];
export async function widthsAudit(page, look, views, sizes = WIDTHS.map((w) => [w, w < 500 ? 700 : 900])) {
  const out = [];
  for (const [w, height] of sizes) {
    await page.setViewportSize({ width: w, height });
    /* on a loaded machine the page may draw a frame or two before it has the new width: the wait starts once it has, so what draws itself again a frame after its size (a chart) has done so */
    await until(page, (w) => innerWidth === w, w); await quiet(page);
    for (const v of [null, ...views]) {
      if (v) { await page.evaluate((n) => window.S4.app.go(document.querySelector('.s4-app'), n), v); await quiet(page); }
      for (const x of await look(page)) out.push([w, v, x]);
    }
    if (views.length) { await page.evaluate(() => history.length && window.S4.app.go(document.querySelector('.s4-app'), document.querySelector('.s4-app .s4-view[data-view]').dataset.view)); }
  }
  return out;
}

/* before the page's first script: what moves, and when words are first painted */
export function watchLoad() {
  const w = window.__s4load = { shifts: [], words: null };
  const name = (n) => { if (!n) return 'something'; const e = n.nodeType === 1 ? n : n.parentElement; return e ? e.tagName.toLowerCase() + (e.id ? '#' + e.id : e.classList && e.classList.length ? '.' + [...e.classList].slice(0, 2).join('.') : '') : 'something'; };
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (e.hadRecentInput) return; w.shifts.push({ value: e.value, what: e.sources.map((s) => ({ name: name(s.node), size: s.previousRect.width * s.previousRect.height, x: Math.round(s.currentRect.x - s.previousRect.x), y: Math.round(s.currentRect.y - s.previousRect.y), moved: s.previousRect.width * s.previousRect.height > 0 && s.currentRect.width * s.currentRect.height > 0 })) }); })).observe({ type: 'layout-shift', buffered: true }); } catch (e) { /* no layout-shift here */ }
}

/* open(context) gives a new page on the address; returns { shift, moved, waits, words } */
export async function loadAudit(ctx, url) {
  const page = await ctx.newPage();
  let release; const held = new Promise((r) => { release = r; });
  await page.addInitScript(watchLoad);
  await page.route('**/*', async (r) => { if (r.request().resourceType() === 'script') await held; await r.continue().catch(() => {}); });
  const loaded = page.goto(url, { waitUntil: 'load' }).catch(() => {});
  /* words before any script: the page has drawn itself, or it will not before they come (its body is still empty, or behind one) */
  const words = await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0, null, { timeout: 1500, polling: 50 }).then(() => true, () => false);
  release(); await loaded; await quiet(page);
  const r = await page.evaluate(() => window.__s4load);
  /* a board folds the rail beside it, and only the script knows, unless the markup says so (decision 0063, 0144) */
  const board = await page.evaluate(() => { const rail = document.querySelector('.s4-app:has(.s4-board) .s4-nav-rail'); return !!rail && !rail.dataset.expand && !rail.hasAttribute('data-expanded') && !rail.closest('[data-rail]'); });
  await page.close();
  const shift = r.shifts.reduce((a, s) => a + s.value, 0), worst = r.shifts.sort((a, b) => b.value - a.value)[0];
  const m = worst && (worst.what.filter((x) => x.moved).sort((a, b) => b.size - a.size)[0] || worst.what[0]);
  return { shift: +shift.toFixed(3), moved: m ? `${m.name}${m.moved ? ` moves ${[m.y && `${Math.abs(m.y)}px ${m.y > 0 ? 'down' : 'up'}`, m.x && `${Math.abs(m.x)}px sideways`].filter(Boolean).join(' and ') || 'in place'}` : ' appears or goes'}` : '', words, board };
}

/* the page's content put in again in one go, as an app draws a view: how often the browser had to lay it out before the script was done, and
   which line asked. Orion's own scripts are counted apart: what they cost is Orion's to mend, not the page's. Returns { layouts, orion, worst: { at, name, count } } */
const ORION = /(?:^|\/)orion(?:\.[\w-]+)*\.js|\/components\/[\w-]+\/[\w-]+\.js/;
export async function mountAudit(page, browser) {
  const c = await page.context().newCDPSession(page), frame = (await c.send('Page.getFrameTree')).frameTree.frame.id; await c.detach();
  await quiet(page);
  await browser.startTracing(page, { categories: ['-*', 'devtools.timeline', 'disabled-by-default-devtools.timeline.stack'] });
  const parts = await page.evaluate(async () => {
    /* as it was written, not as its scripts left it: what they marked as done would not be done again */
    const sel = document.querySelector('main') ? 'main' : 'body', x = document.querySelector(sel), n = (e) => e.querySelectorAll('[class*="s4-"]').length;
    const src = new DOMParser().parseFromString(await fetch(location.href).then((r) => r.text()).catch(() => ''), 'text/html').querySelector(sel);
    const from = src && src.children.length && n(src) * 2 >= n(x) ? src : x.cloneNode(true);
    from.querySelectorAll('iframe').forEach((f) => f.remove());   /* a page in a page lays itself out, once each: not this page's doing */
    const html = from.innerHTML; performance.mark('s4-mount'); x.innerHTML = html;
    for (let i = 0; i < 6; i++) await Promise.resolve();
    performance.mark('s4-mounted'); return n(x);
  });
  const events = JSON.parse((await browser.stopTracing()).toString()).traceEvents, lines = (await page.evaluate(() => fetch(location.href).then((r) => r.text()).catch(() => ''))).split('\n');
  const url = page.url().split('#')[0];
  /* a single-file page holds Orion in a script of its own */
  const inlined = (n) => { let i = Math.min(n, lines.length - 1); while (i > 0 && !/<script\b/i.test(lines[i])) i--; let j = i, size = 0, reg = false; for (; j < lines.length; j++) { size += lines[j].length; reg = reg || /S4\.register\(/.test(lines[j]); if (/<\/script>/i.test(lines[j]) && (j > i || size > 100)) break; } return reg && size > 20000; };
  const mark = (n) => events.find((e) => e.name === n && e.args && e.args.data && e.args.data.stackTrace !== undefined || e.name === n), t0 = mark('s4-mount'), t1 = mark('s4-mounted');
  const by = new Map(); let layouts = 0, orion = 0;
  for (const e of events) {
    const d = e.name === 'Layout' && e.args && e.args.beginData; if (!d || d.frame !== frame || !d.stackTrace || !d.stackTrace.length) continue;
    if (t0 && t1 && (e.ts < t0.ts || e.ts > t1.ts)) continue;
    const f = d.stackTrace[0]; layouts++;
    if (ORION.test(f.url.split(/[?#]/)[0]) || (f.url.split('#')[0] === url && inlined(f.lineNumber))) { orion++; continue; }
    const at = `${f.url.split(/[?#]/)[0].split('/').pop()}:${f.lineNumber}`, k = by.get(at) || { at, name: f.functionName || '', count: 0 }; k.count++; by.set(at, k);
  }
  return { parts, layouts, orion, worst: [...by.values()].sort((x, y) => y.count - x.count)[0] || null };
}
