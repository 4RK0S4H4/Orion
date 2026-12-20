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
   bad-scroll-shift, loud-title-tooltip, loud-native-bubble, loud-native-controls). */
import { frame } from './quiet.mjs';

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
export async function nativeAudit(page, { phone = false } = {}) {
  const errors = [...await page.evaluate(linkAudit)], warnings = [];
  if (phone) errors.push(...await page.evaluate(tapAudit));
  else {
    errors.push(...await page.evaluate(autofillAudit));
    warnings.push(...await page.evaluate(staticAudit));
    errors.push(...await modalScroll(page));
  }
  return { errors, warnings };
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
