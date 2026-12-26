/* The browser's own parts (decision 0127): where the browser's own look or behaviour would show through an Orion page.
   Shared by the page checker (check.mjs) and the suite (tests/suite.mjs, the links). docs/spec.md, "The browser's own parts".
     errors
       unstyled link   a link drawn in the browser's own link color (its blue, lavender in dark mode): base.css gives every
                       link in running text the accent, so a page's CSS reverted it (linkAudit, every view)
       tap flash       at 390, a link or control that still shows the browser's tap highlight (a gray or blue square flash):
                       the root turns it off, and what you tap answers with its own press state
       autofill box    a field the browser fills (its autofill paint, emulated: Orion's own :autofill rules applied to the
                       field) that does not keep its own fill: a square of the browser's color inside the round box
       modal scroll    the page behind a modal dialog or panel scrolls on the wheel (the root locks while a modal is open)
       (check.mjs, scroll shift: the page shifts sideways when a view switch changes its height, with scrollbars showing)
     warnings
       title tooltip   a title="" on an Orion control in an app: the browser's own tooltip box after a second; use
                       data-tooltip (the glass tooltip)
       native bubble   a plain <form> (not .s4-form, no novalidate) with a required field or an Orion input that sets a
                       custom validity: the browser's own message bubble shows; use .s4-form (Orion's field errors)
       native control  a <progress>, a <meter>, a raw date or time input or a raw range: the browser's own control (system
                       blue, its own segments and glyphs) where Orion has one
   Each has a known-bad page in tests/fixtures (bad-link-unstyled, bad-tap-flash, bad-autofill-box, bad-modal-scroll,
   bad-scroll-shift, loud-title-tooltip, loud-native-bubble, loud-native-controls).
   The scrollbar and the text selection (decision 0134), in the 1280 pass with the desktop's classic scrollbars:
     errors
       scrollbar system  a scroller whose scrollbar room is not Orion's (--s4-size-scrollbar): the browser's own bar, which an
                         app's scrollbar-color or scrollbar-width (or a ::-webkit-scrollbar size of its own) brings back
       scrollbar hidden  a scroller that scrolls up and down with no scrollbar at all (Orion's rows that scroll sideways hide
                         theirs behind an edge fade, and the rail's items scroll without one: those are Orion's own)
       scrollbar faint   the pill under the pointer is under 3:1 on what it sits on (something you can drag)
       scrollbar corner  the pill reaches into a rounded scroller's corner (--s4-scrollbar-clear keeps the track short of it)
       selection faint   selected words under 4.5:1 on their fill, or a fill under 1.15:1 from the page or a pane it sits on
     warnings
       selection color   a selection that is not the theme's selection tone (secondary-container), or the browser's own
   (and in check.mjs's lint of the app's own CSS: a track painted, scrollbars hidden for the whole page, a room that grows
   under the pointer are errors; scrollbar-color or scrollbar-width: thin warns, since it turns Orion's pill off in Chromium)
   Known-bad pages: bad-scrollbar-system, -hidden, -faint, -corner, -track, -grow, loud-scrollbar-thin, bad-selection-faint,
   loud-selection-color. */
import { frame } from './quiet.mjs';
import { png } from './midmotion.mjs';

/* in the page: links whose color is the browser's own (the color an <a href> takes with no author CSS, read from a probe in
   a shadow root, in the light and the dark color scheme) */
export function linkAudit() {
  const out = [];
  const probe = (scheme) => {
    const host = document.createElement('div'); host.style.colorScheme = scheme; document.body.appendChild(host);
    const sr = host.attachShadow({ mode: 'open' }); sr.innerHTML = '<a href="#s4-probe">x</a>';
    const c = getComputedStyle(sr.firstChild).color; host.remove(); return c;
  };
  const ua = new Set([probe('light'), probe('dark')]);
  const name = (e) => { let s = 'a'; if (e.id) s += '#' + e.id; else if (typeof e.className === 'string' && e.className.trim()) s += '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.'); return `${s} "${(e.textContent || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 30)}"`; };
  for (const a of document.querySelectorAll('a[href]')) {
    if (a.closest('[hidden], [inert], [aria-hidden="true"]')) continue;
    const r = a.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || !(a.textContent || '').trim()) continue;
    if (ua.has(getComputedStyle(a).color)) out.push(`${name(a)} is drawn in the browser's own link color (${getComputedStyle(a).color}): links in running text are the accent, underlined (base.css); a page that sets a link's color uses a --md-sys-color-* role (decision 0127) (unstyled link)`);
    if (out.length >= 5) break;
  }
  return out;
}

/* in the page: what a phone's tap would flash (the computed -webkit-tap-highlight-color of what you tap) */
function tapAudit() {
  const out = [];
  const clear = (c) => !c || c === 'transparent' || /^rgba\([^)]*,\s*0\)$/.test(c) || /\/\s*0\)$/.test(c);
  for (const e of document.querySelectorAll('a[href], button, [role="button"], summary, label')) {
    if (e.closest('[hidden], [inert]')) continue;
    const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    const c = getComputedStyle(e).webkitTapHighlightColor;
    if (!clear(c)) { out.push(`${e.tagName.toLowerCase()}${e.id ? '#' + e.id : typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : ''} "${(e.textContent || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 30)}" flashes the browser's tap highlight (${c}) when tapped: the root turns it off and what you tap answers with its own press state (decision 0127) (tap flash)`); if (out.length >= 3) break; }
  }
  return out;
}

/* in the page: a field the browser filled. The page's own :autofill rules (Orion's and the app's, in their layers and media)
   are applied to the field under a probe attribute; then the field must cover the browser's paint with its own fill (an
   inset box-shadow as large as the field, in the color of the field's box) and keep its words' color */
function autofillAudit() {
  const out = [];
  const f = [...document.querySelectorAll('.s4-text-field > input, .s4-search > input')].find((i) => !/^(checkbox|radio|range|hidden|file|color|button|submit|reset|image)$/.test(i.type) && !i.hasAttribute('data-s4-native') && i.getBoundingClientRect().width > 20 && !i.closest('[hidden], [inert]'));
  if (!f) return out;
  const texts = [];
  const walk = (list, wrap) => {
    for (const r of list) {
      if (r instanceof CSSStyleRule) { if (/autofill/.test(r.selectorText)) texts.push(wrap(`${r.selectorText.replace(/:-webkit-autofill|:autofill/g, '[data-s4-probe-autofill]')}{${r.style.cssText}}`)); if (r.cssRules && r.cssRules.length) walk(r.cssRules, wrap); }
      else if (typeof CSSLayerBlockRule !== 'undefined' && r instanceof CSSLayerBlockRule) walk(r.cssRules, (t) => wrap(`@layer ${r.name}{${t}}`));
      else if (r instanceof CSSImportRule) { try { walk(r.styleSheet.cssRules, (t) => wrap(r.layerName ? `@layer ${r.layerName}{${t}}` : t)); } catch (e) { /* another origin, or not loaded */ } }   /* a page that imports Orion's stylesheet (round 152) */
      else if (r instanceof CSSMediaRule) walk(r.cssRules, (t) => wrap(`@media ${r.conditionText}{${t}}`));
      else if (r instanceof CSSSupportsRule) walk(r.cssRules, (t) => wrap(`@supports ${r.conditionText}{${t}}`));
    }
  };
  for (const sh of document.styleSheets) { try { walk(sh.cssRules, (t) => t); } catch (e) { /* another origin */ } }
  const st = document.createElement('style'); st.textContent = texts.join('\n'); document.head.appendChild(st);
  f.setAttribute('data-s4-probe-autofill', '');
  const cs = getComputedStyle(f), box = f.closest('.s4-text-field, .s4-search'), r = f.getBoundingClientRect();
  const fill = box.matches('.s4-text-field') ? getComputedStyle(box, '::before').backgroundColor : getComputedStyle(box).backgroundColor;
  const shadow = cs.boxShadow, m = /^([a-z-]+\([^)]*\)|[a-z]+)\s+0px\s+0px\s+0px\s+([\d.]+)px\s+inset/.exec(shadow);
  const px = (c) => { const cv = document.createElement('canvas').getContext('2d'); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
  const same = (a, b) => { const x = px(a), y = px(b); return x.every((v, i) => Math.abs(v - y[i]) <= 2); };   /* the same color, however it is written */
  const covers = m && parseFloat(m[2]) >= Math.max(r.width, r.height) / 2 && same(m[1], fill);
  const words = cs.webkitTextFillColor;
  f.removeAttribute('data-s4-probe-autofill'); st.remove();
  if (!covers) out.push(`the field "${(f.labels && f.labels[0] ? f.labels[0].textContent : f.getAttribute('aria-label') || f.name || '').trim().slice(0, 30)}" does not keep its own fill when the browser fills it (box-shadow ${shadow.slice(0, 60)}; the field's fill ${fill}): the browser's autofill color shows as a square inside the round box. Orion lays the fill over it (:autofill, an inset box-shadow, the one 0104 allows); don't reset it (decision 0127) (autofill box)`);
  else if (!words || words === 'rgba(0, 0, 0, 0)') out.push(`the field's words lose their color when the browser fills it (decision 0127) (autofill box)`);
  return out;
}

/* in the page: titles on Orion controls in an app, plain forms that leave messages to the browser, native controls */
function staticAudit() {
  const warnings = [];
  const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('[hidden], [inert]'); };
  const label = (e) => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`;
  if (!document.body.classList.contains('s4-site')) {
    const titled = [...document.querySelectorAll('[title][class*="s4-"], [class*="s4-"] [title]:is(button, a, [role], [tabindex])')].filter((e) => !e.matches('iframe, abbr, svg *, title') && shown(e));
    if (titled.length) warnings.push(`${titled.length} Orion control${titled.length > 1 ? 's carry' : ' carries'} a title="" (${titled.slice(0, 3).map((e) => `${label(e)} "${e.getAttribute('title').slice(0, 24)}"`).join(', ')}): the browser draws its own gray tooltip box after a second, never on focus. Use data-tooltip (the glass tooltip, on hover, focus and a long press) and aria-label for the name (decision 0127) (title tooltip)`);
  }
  const validity = '[required], [pattern], [minlength], [maxlength], [min], [max], input[type="email"], input[type="url"], .s4-combobox, .s4-color-field, .s4-time-field, .s4-number-field, .s4-tag-input, .s4-upload';
  for (const form of document.querySelectorAll('form:not(.s4-form):not([novalidate])')) {
    const f = form.querySelector(validity);
    if (f) warnings.push(`${label(form)} is a plain form with ${label(f)}: on submit the browser shows its own message bubble (yellow or gray, at the field). Give the form class="s4-form" (form.js: novalidate and Orion's field errors under each field) or novalidate with your own (decision 0127) (native bubble)`);
  }
  const native = [];
  for (const e of document.querySelectorAll('progress, meter, input:is([type="date"], [type="time"], [type="datetime-local"], [type="month"], [type="week"]):not([data-s4-native]), input[type="range"]')) {
    if (!shown(e) || (e.type === 'range' && e.closest('.s4-slider, .s4-color-field'))) continue;
    native.push(e);
  }
  if (native.length) warnings.push(`${native.length} native control${native.length > 1 ? 's' : ''} (${native.slice(0, 3).map(label).join(', ')}) draw${native.length > 1 ? '' : 's'} the browser's own look (system colors, its own segments and glyphs). Orion has them: .s4-progress and .s4-meter, the date and time fields of the inputs pack, .s4-slider (decision 0127) (native control)`);
  return warnings;
}

/* the page checker's pass: { errors, warnings } for one view */
export async function nativeAudit(page, { phone = false, bars = false } = {}) {
  const errors = [...await page.evaluate(linkAudit)], warnings = [];
  if (phone) errors.push(...await page.evaluate(tapAudit));
  else {
    errors.push(...await page.evaluate(autofillAudit));
    warnings.push(...await page.evaluate(staticAudit));
    errors.push(...await modalScroll(page));
    const sel = await page.evaluate(selectionAudit); errors.push(...sel.errors); warnings.push(...sel.warnings);
    if (bars) errors.push(...await scrollbarAudit(page));
  }
  return { errors, warnings };
}

/* in the page: what a selection looks like on a few words you can see (the page, a pane, a list, a table, a heading): its fill
   over what it sits on, its words over the fill, and whether it is the theme's selection tone (decision 0134) */
function selectionAudit() {
  const errors = [], warnings = [];
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const ground = (el) => { const list = []; for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c[3] > 0) { list.push(c); if (c[3] >= 1) break; } } let g = [255, 255, 255, 1]; for (let i = list.length - 1; i >= 0; i--) g = over(list[i], g); return g; };
  const name = (e) => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : ''} "${(e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24)}"`;
  const seen = new Set(), picked = [];
  for (const e of document.querySelectorAll('h1, h2, p, li, td, .s4-list-headline, .s4-pane p, label, dd')) {
    if (picked.length >= 6) break;
    if (e.closest('[hidden], [inert], [aria-hidden="true"], .s4-code-field, [contenteditable="false"]')) continue;
    const r = e.getBoundingClientRect(); if (r.width < 20 || r.height < 8 || r.bottom < 0 || r.top > innerHeight || !(e.textContent || '').trim()) continue;
    const key = e.parentElement && e.parentElement.className; if (seen.has(e.tagName + key)) continue; seen.add(e.tagName + key);
    picked.push(e);
  }
  for (const e of picked) {
    const s = getComputedStyle(e, '::selection'), fill0 = rgba(s.backgroundColor);
    const tone = (role, at) => { const probe = document.createElement('span'); probe.style.cssText = `position:absolute;background:${role === 'secondary-container' ? 'var(--_s4-sel, var(--md-sys-color-secondary-container))' : `var(--md-sys-color-${role})`}`; at.appendChild(probe); const c = rgba(getComputedStyle(probe).backgroundColor); probe.remove(); return c; };
    /* the theme's tone where the words are; the page and a pane as the page itself has them (a band or a raised surface
       is not the page) */
    /* where a selection takes its tone: the nearest part that sets a theme, as ::selection does (base.css). Not the element itself: glass gives its
       own containers to what stands on it, and a selection there keeps the theme's tone (round 152: every open glass panel was warned about) */
    const scope = e.closest('[data-theme], [data-accent], [data-surfaces], [data-contrast]');
    const theme = tone('secondary-container', !scope || scope === document.documentElement ? document.body : scope), grounds = [tone('surface', document.body), tone('surface-container-low', document.body)];
    if (fill0[3] === 0) { warnings.push(`selected words in ${name(e)} take the browser's own highlight (system blue, differing per device): Orion paints ::selection in the theme's selection tone (secondary-container with its words); a page that resets it gives the browser's back (decision 0134) (selection color)`); continue; }
    const g = ground(e), fill = over(fill0, g), words = over(rgba(s.color), fill), w = ratio(words, fill), f = ratio(fill, g);
    if (w < 4.5) errors.push(`selected words in ${name(e)} are ${w.toFixed(2)}:1 on their fill (${s.color} on ${s.backgroundColor}), under 4.5:1: a selection must stay readable; Orion's is secondary-container with its own words (decision 0134) (selection faint)`);
    /* the fill stands off the page and a pane (what check:accent proves for every scheme); on a raised or colored surface (a
       card, a bar, a band) the words carry it */
    else if (f < 1.15 && grounds.some((c) => c.slice(0, 3).every((v, i) => Math.abs(v - g[i]) <= 3))) errors.push(`selected text in ${name(e)} is ${f.toFixed(2)}:1 from what it sits on (${s.backgroundColor}), under 1.15:1: you cannot see what you selected; Orion's is secondary-container (decision 0134) (selection faint)`);
    else if (fill0.slice(0, 3).some((v, i) => Math.abs(v - theme[i]) > 2) || fill0[3] < 0.99) warnings.push(`selected text in ${name(e)} is ${s.backgroundColor}, not the theme's selection tone (secondary-container, ${getComputedStyle(document.documentElement).getPropertyValue('--md-sys-color-secondary-container').trim()} here): selected words wear the accent's selection tone with any seed, a light gray in Mono (decision 0134) (selection color)`);
    if (errors.length + warnings.length >= 3) break;
  }
  return { errors, warnings };
}

/* in the page: every scroller you can see (the page itself and each element that overflows on an axis that scrolls), its
   scrollbar's room on each axis and where its pill is; each element is marked data-s4-probe-bar=<index> for the steps after */
function scrollers() {
  const d = document.documentElement, se = document.scrollingElement || d, tok = Math.round(parseFloat(getComputedStyle(d).getPropertyValue('--s4-size-scrollbar')) || 10);
  const name = (e) => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`;
  const list = [];
  if (se.scrollHeight > se.clientHeight + 1 && getComputedStyle(d).overflowY !== 'hidden' && !d.closest('[data-scrollbar="system"]')) list.push({ i: -1, name: 'the page', oy: true, ox: false, vbar: innerWidth - d.clientWidth, hbar: 0, x0: 0, y0: 0, x1: innerWidth, y1: innerHeight, rtl: getComputedStyle(d).direction === 'rtl', radius: 0, sh: se.scrollHeight, ch: se.clientHeight });
  let i = 0;
  for (const el of document.body ? document.body.querySelectorAll('*') : []) {
    if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) continue;
    const cs = getComputedStyle(el), oy = /auto|scroll/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1, ox = /auto|scroll/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1;
    if ((!oy && !ox) || el.closest('[hidden], [inert], [data-scrollbar="system"]') || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect(); if (r.width < 48 || r.height < 48 || r.bottom < 8 || r.top > innerHeight - 8 || r.right < 8 || r.left > innerWidth - 8) continue;
    const bl = parseFloat(cs.borderLeftWidth) || 0, br = parseFloat(cs.borderRightWidth) || 0, bt = parseFloat(cs.borderTopWidth) || 0, bb = parseFloat(cs.borderBottomWidth) || 0, rtl = cs.direction === 'rtl';
    el.setAttribute('data-s4-probe-bar', i);
    list.push({ i: i++, name: name(el), oy, ox, vbar: Math.round(el.offsetWidth - el.clientWidth - bl - br), hbar: Math.round(el.offsetHeight - el.clientHeight - bt - bb), x0: r.left + bl, y0: r.top + bt, x1: r.right - br, y1: r.bottom - bb, rtl, radius: parseFloat(rtl ? cs.borderTopLeftRadius : cs.borderTopRightRadius) || 0, sh: el.scrollHeight, ch: el.clientHeight, rail: !!el.closest('.s4-nav-rail') });
  }
  return { tok, list, vh: innerHeight };
}

/* the page checker's scrollbar pass (decision 0134), in the 1280 pass with scrollbars: the room of every scroller, then for the
   page and up to three panes the pill itself: the pointer on it (the firm paint), a picture of its column, its contrast on what
   it sits on, the room again (it never grows), and its top end against a rounded corner */
export async function scrollbarAudit(page) {
  const out = [];
  const { tok, list, vh } = await page.evaluate(scrollers);
  for (const s of list) {
    if (s.oy && s.vbar !== tok && s.vbar !== 0) out.push(`${s.name}'s scrollbar is ${s.vbar}px, not Orion's ${tok}px pill: the browser's own scrollbar is back (an app's scrollbar-color or scrollbar-width turns Orion's paint off in Chromium, and a ::-webkit-scrollbar of its own changes its room); leave scrollbars to Orion, or put data-scrollbar="system" on the region on purpose (decision 0134) (scrollbar system)`);
    else if (s.ox && !s.oy && s.hbar !== tok && s.hbar !== 0) out.push(`${s.name}'s sideways scrollbar is ${s.hbar}px, not Orion's ${tok}px pill (decision 0134) (scrollbar system)`);
    else if (s.oy && s.vbar === 0 && !s.rail) out.push(`${s.name} scrolls up and down with no scrollbar at all: nothing shows that it scrolls or how far, and nothing can be dragged. Orion shows a pill where you point or scroll; don't hide scrollbars (only Orion's own rows that scroll sideways hide theirs, behind an edge fade) (decision 0134) (scrollbar hidden)`);
  }
  const paint = list.filter((s) => s.oy && s.vbar === tok && s.ch / s.sh < 0.7 && s.y1 - s.y0 > 120).slice(0, 4);
  const lum = (p) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(p[0]) + 0.7152 * f(p[1]) + 0.0722 * f(p[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  for (const s of paint) {
    const st = await page.evaluate((i) => { const e = i < 0 ? document.scrollingElement : document.querySelector(`[data-s4-probe-bar="${i}"]`); const y = e.scrollTop; e.scrollTo({ top: 0, behavior: 'instant' }); return y; }, s.i);
    await frame(page, 2);
    const clear = await page.evaluate((i) => i < 0 ? 0 : parseFloat(getComputedStyle(document.querySelector(`[data-s4-probe-bar="${i}"]`)).getPropertyValue('--s4-scrollbar-clear')) || 0, s.i);
    const gx = s.rtl ? s.x0 : s.x1 - tok, top = Math.max(0, s.y0), bottom = Math.min(s.y1, vh - 1);
    const track = s.y1 - s.y0 - 2 * clear, thumb = Math.max(32, track * s.ch / s.sh);
    const ty = Math.round(s.y0 + clear + 8), ry = Math.round(s.y0 + clear + thumb + 8);
    if (ry > s.y1 - clear - 4 || ty < 0 || ry > vh - 5) { await page.evaluate(([i, y]) => { const e = i < 0 ? document.scrollingElement : document.querySelector(`[data-s4-probe-bar="${i}"]`); e.scrollTo({ top: y, behavior: 'instant' }); }, [s.i, st]); continue; }
    const cx = Math.round(gx + tok / 2);
    /* only where nothing lies over the bar (a floating bar or button over a pane's edge would be measured instead) */
    const mine = await page.evaluate(([i, x, ys]) => ys.every((y) => { const h = document.elementFromPoint(x, y); return i < 0 || h === document.querySelector(`[data-s4-probe-bar="${i}"]`); }), [s.i, cx, [ty, ry]]);
    if (!mine) { await page.evaluate(([i, y]) => { const e = i < 0 ? document.scrollingElement : document.querySelector(`[data-s4-probe-bar="${i}"]`); e.scrollTo({ top: y, behavior: 'instant' }); }, [s.i, st]); continue; }
    await page.mouse.move(cx - 30, ty); await page.mouse.move(cx, ty, { steps: 3 }); await page.mouse.move(cx, ty + 1);
    await frame(page, 3);
    const room = await page.evaluate((i) => { if (i < 0) return innerWidth - document.documentElement.clientWidth; const e = document.querySelector(`[data-s4-probe-bar="${i}"]`), cs = getComputedStyle(e); return Math.round(e.offsetWidth - e.clientWidth - (parseFloat(cs.borderLeftWidth) || 0) - (parseFloat(cs.borderRightWidth) || 0)); }, s.i);
    const buf = await page.screenshot({ clip: { x: Math.round(gx), y: Math.round(top), width: tok, height: Math.round(bottom - top) } });
    const P = png(buf), at = (x, y) => { const o = (Math.round(y - Math.round(top)) * P.w + Math.round(x - Math.round(gx))) * P.bpp; return [P.px[o], P.px[o + 1], P.px[o + 2]]; };
    const pill = at(cx, ty + 4), ground = at(cx, ry), c = ratio(pill, ground);
    if (room !== s.vbar) out.push(`${s.name}'s scrollbar room changes from ${s.vbar}px to ${room}px when the pointer is on it: what is beside it reflows. Only the pill's paint and width change, inside a room that stays (decision 0134) (scrollbar grow)`);
    if (c < 3) out.push(`${s.name}'s scrollbar pill under the pointer is ${c.toFixed(2)}:1 on what it sits on (rgb ${pill.join(' ')} on ${ground.join(' ')}), under 3:1: something you drag must be seen. Orion's is the text color at 62% there (decision 0134) (scrollbar faint)`);
    if (s.radius >= 8 && s.i >= 0) {
      const kx = s.rtl ? gx + 7 : gx + tok - 7, ky = Math.round(s.y0 + s.radius / 2 - 1);
      if (ky > top + 1 && ratio(at(kx, ky), pill) < 1.5) out.push(`${s.name}'s scrollbar reaches into its rounded corner (${s.radius}px): the pill starts in the curve, a square end in a round shape. Orion's rounded scrollers keep the track short of it with --s4-scrollbar-clear (half the corner); set it on a rounded scroller of your own (decision 0134) (scrollbar corner)`);
    }
    await page.mouse.move(2, vh - 10);
    await page.evaluate(([i, y]) => { const e = i < 0 ? document.scrollingElement : document.querySelector(`[data-s4-probe-bar="${i}"]`); e.scrollTo({ top: y, behavior: 'instant' }); }, [s.i, st]);
  }
  await page.evaluate(() => document.querySelectorAll('[data-s4-probe-bar]').forEach((e) => e.removeAttribute('data-s4-probe-bar')));
  return out;
}

/* the page behind a modal: open the first modal dialog or panel the page has (showModal), turn the wheel over the scrim,
   and the page must not move; then close it and put the page back */
async function modalScroll(page) {
  const at = await page.evaluate(() => {
    const d = document.querySelector('dialog:is(.s4-dialog, .s4-bottom-sheet, .s4-side-sheet):not([open], [data-modeless])');
    const se = document.scrollingElement;
    if (!d || se.scrollHeight < innerHeight + 200) return null;
    window.__s4modal = { d, y: se.scrollTop, focus: document.activeElement };
    try { d.showModal(); } catch (e) { return null; }
    const r = d.getBoundingClientRect(), x = r.left > 40 ? 20 : r.right < innerWidth - 40 ? innerWidth - 20 : null;
    return x == null ? null : { x, y: Math.round(innerHeight / 2), before: se.scrollTop };
  });
  if (!at) return [];
  await page.mouse.move(at.x, at.y);
  await page.mouse.wheel(0, 600);
  await frame(page, 15);   /* the wheel's scroll has landed (smooth or not) */
  const after = await page.evaluate(() => { const s = window.__s4modal, y = document.scrollingElement.scrollTop; s.d.close(); document.scrollingElement.scrollTop = s.y; if (s.focus && s.focus.focus) s.focus.focus({ preventScroll: true }); delete window.__s4modal; return y; });
  return after !== at.before ? [`the page behind a modal dialog scrolls (${at.before} -> ${after}px on the wheel over the scrim): the root locks while a modal is open (core.js writes data-s4-modal on html, base.css); don't set the root's overflow (decision 0127) (modal scroll)`] : [];
}
