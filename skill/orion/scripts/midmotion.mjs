/* Mid-motion check (issue 70, decision 0072): a page can be right at rest and broken while it moves (a rail whose labels
   wrap one letter per line as it widens). Shared by the page checker (check.mjs), the production suite and the checker
   proofs (tests/checker.mjs). Runs in Node with a Playwright page:

     const problems = await midMotion(page);

   For each kind of thing that moves (the rail's toggle, a dialog, a floating panel, a menu, an expand, an accordion, a
   page), it takes the first one shown on the page, starts the motion (and then the motion back: collapse, close, Back),
   freezes every animation and transition it started at 25%, 50% and 75% of the longest one (the shorter ones keep their
   place in time, as the scrubber does), and fails a word split across lines, a box one glyph wide or the page scrolling
   sideways in any of those frames. Loops (infinite animations) and motion that was already running are left alone. It
   changes the page (things open and close), so run it last.

   Round 0067 (the owner's rail and tree notes) adds four kinds of motion glitch, each with a known-bad page:
     late       something appears or disappears after the motion has ended: the last frame of the motion (every animation
                held at its end) and the page a moment later differ by a block of pixels (a folder's guide line that
                showed only once the reveal let go of its clip, a tree dropped from a collapsed rail after the edge arrived)
     snap       something changes at once, before the motion has moved at all: the page before and the first frame of
                the motion differ by a block of pixels (an account name dropped the moment the rail starts to collapse)
     shape      a filled thing with round corners is cut sideways by the edge of a box that is changing size, so its
                round end turns square mid-motion (a rail row held at its expanded width and cut by the moving edge)
     affordance a grip, a divider or a focus ring shows mid-motion and neither before nor after (a resize grip lit by a
                pointer that never touched it)
     row jump   (GitHub #20) a rail's rows move up or down at once when it starts to expand or collapse, or after its edge has
                arrived (a section title that opens or closes on its own, not with the edge); measured from the rail's top
   Pixel blocks: a pixel counts when a channel moves by more than 40 of 255 (a hover, focus or press layer, 8 to 12%, does
   not), and a block is at least 80 such pixels joined together. What the click pressed may answer at once (State: an
   underline, a press layer), so a snap inside the pressed control's own box is not counted.
   Steady pictures (issue 143): pixels are compared by lightness, not channel by channel, and Chromium runs with LCD text off
   (launchOptions): with subpixel text on, Chromium draws text in color fringes at rest and in gray while anything animates, so
   every word on the page "changed" on a CI runner. The picture before waits for the page to hold still (two pictures alike),
   and a snap or a late change is only reported when it is still there in a second picture taken a moment later, the
   motion held where it was: a glitch the motion makes is frozen in place and shows twice; a slow runner's lag does not.

   Decision 0091 (one liquid material) adds four rules about how glass appears, checked in the same 25/50/75% frames:
     text scales        something with words in it is scaled while it moves (only the glass layer may grow; text never stretches)
     size animated      a glass surface's width, height, inset, padding or clip-path is animated (Emerge grows by transform)
     not Emerge         a floating glass surface is moved or faded in by itself, not by Emerge's glass layer; leaving, it fades and moves
                        a little way back as a whole (decision 0153)
     leave together     a word of a floating surface is more there, or less, than its glass while they leave
     wrong side         Emerge's glass layer grows from the edge away from what caused it (the button pressed, or the screen
                        edge a bottom card sits at), or from its middle
   Each has a known-bad page in tests/fixtures (bad-emerge-*.html). */
import { inflateSync } from 'node:zlib';
import { silentAudit } from './silent.mjs';
import { quiet, ready, frame } from './quiet.mjs';

/* how the page checker and the suites start each engine: Chromium with LCD text off, so text is drawn the same at rest and
   while something animates (issue 143). Playwright starts Chromium with --hide-scrollbars, so no check ever saw a scrollbar;
   { scrollbars: true } drops that flag (decision 0127): the page checker's and the suite's 1280 light pass run with the
   classic scrollbars a Windows or Linux desktop shows, the 390 dark phone pass without (a phone's scrollbars overlay). */
export function launchOptions(name, { scrollbars = false } = {}) {
  return name === 'chromium' ? { args: ['--disable-lcd-text'], ...(scrollbars ? { ignoreDefaultArgs: ['--hide-scrollbars'] } : {}) } : {};
}

export const MOVES = [
  { kind: 'rail', open: '.s4-nav-rail [data-rail-toggle]', back: 'again' },
  { kind: 'dialog', open: '[data-dialog]', back: 'escape' },
  { kind: 'panel', open: '[data-sheet]', back: 'escape' },
  { kind: 'menu', open: '[data-menu]:not(.s4-menubar-item)', back: 'escape' },
  { kind: 'expand', open: '[data-expand]:not(.s4-nav-rail)', back: 'again' },   /* the rail's own data-expand (auto, off) opens nothing: expand.js names its openers the same way */
  { kind: 'accordion', open: '.s4-accordion summary, details.s4-accordion-item > summary', back: 'again' },
  { kind: 'page', open: '[data-page-open]', back: 'back' },
  { kind: 'tree folder', open: '.s4-tree-item[aria-expanded="true"] > .s4-tree-row > .s4-tree-toggle', back: 'again', words: ['closing', 'opening'] },
  { kind: 'rail section', open: '.s4-nav-rail[data-expanded] .s4-nav-rail-group > button.s4-nav-rail-title[aria-expanded="true"]', back: 'again', words: ['closing', 'opening'] },
  /* round 0070 (issues 190, 192): what changes size or switches without an opener. An extended FAB folds and unfolds
     (data-collapsed, as a page does while it scrolls); a tab switches its panel and back; a chip leaves its set; and a
     button marked data-s4-moves starts a motion of the page's own (a lab's demo, an app's own Next: "again" presses it
     again to go back, anything else does not go back) */
  { kind: 'FAB', open: '.s4-fab:has(> .s4-fab-label):not(.s4-nav-rail .s4-fab)', toggle: 'data-collapsed', back: 'again', words: ['folding or unfolding', 'moving back'] },
  { kind: 'tab', open: '.s4-tabs > .s4-tab[aria-selected="false"][aria-controls]:not(:disabled)', back: 'prev', prev: '.s4-tab[aria-selected="true"]', words: ['switching', 'switching back'] },
  { kind: 'chip', open: '.s4-chip .s4-chip-remove', back: 'none', words: ['leaving', ''] },
  { kind: 'own motion', open: '[data-s4-moves]', back: 'own', words: ['moving', 'moving back'] },
  /* issue 193: a select's glass list, placed against its field when it lands (place) */
  { kind: 'select', open: '.s4-text-field > .s4-text-field-select', back: 'escape', place: true },
];
const FRACTIONS = [0.25, 0.5, 0.75];
/* floating glass (decision 0091): what appears over the page and must appear with Emerge. Docked bars, toolbars and FABs move with
   their views and are not here. */
export const FLOATING = '.s4-menu, .s4-dialog, .s4-bottom-sheet, .s4-side-sheet, .s4-tooltip, .s4-rich-tooltip, .s4-snackbar, .s4-selection-bar, .s4-jump-pill, .s4-site-panel, .s4-glass:not(.s4-toolbar, .s4-fab)';

/* in the page, at a held frame: the four Emerge rules (decision 0091). cause: the box of what was pressed, or null */
export function emergeFrame([cause, floating]) {
  const out = [];
  const path = (e) => { const bits = []; for (let n = e; n && n !== document.body && bits.length < 3; n = n.parentElement) { let s = n.tagName.toLowerCase(); if (n.id) s += '#' + n.id; else if (n.classList.length) s += '.' + [...n.classList].slice(0, 2).join('.'); bits.unshift(s); } return bits.join(' > '); };
  const SIZE = /^(width|height|inlineSize|blockSize|maxHeight|maxWidth|minHeight|minWidth|maxInlineSize|maxBlockSize|clipPath|inset|top|left|right|bottom|insetInlineStart|insetInlineEnd|insetBlockStart|insetBlockEnd|padding|paddingTop|paddingBottom|paddingLeft|paddingRight|paddingBlock|paddingInline)$/;
  const scaleOf = (cs) => { const m = new DOMMatrix(cs.transform === 'none' ? undefined : cs.transform); let x = Math.hypot(m.a, m.b), y = Math.hypot(m.c, m.d); if (cs.scale && cs.scale !== 'none') { const p = cs.scale.split(' ').map(parseFloat); x *= p[0]; y *= p.length > 1 ? p[1] : p[0]; } return [x, y]; };
  const words = (e) => e.getClientRects().length && (e.innerText || '').trim() && parseFloat(getComputedStyle(e).opacity) > 0.05;
  const fresh = new Set();
  for (const a of window.__s4mid || []) {
    const t = a.effect && a.effect.target; if (!t || !t.closest) continue;
    /* the scrim (WebKit reports its ::backdrop as the dialog itself) and the content of a surface that is emerging (its
       parts fade in behind the glass layer) are not glass moving by itself */
    if (a.id === 's4-scrim') continue;
    const inside = t.parentElement && (t.parentElement.closest('[data-s4-emerge]') || (t.parentElement._s4parts || []).includes(t));
    const ps = a.effect.pseudoElement, kf = a.effect.getKeyframes ? a.effect.getKeyframes() : [];
    /* an opening this step started (it grows from small); a surface going away because of this step (a menu light-dismissed
       by the click) goes back to its own cause, not to what this step pressed */
    if (ps === '::after' && t.hasAttribute('data-s4-emerge') && kf[0] && kf[0].transform && kf[0].transform !== 'none') fresh.add(t);
    const props = new Set(kf.flatMap((k) => Object.keys(k))), end = kf[kf.length - 1];
    if (!a.transitionProperty && end && end.transform && 'opacity' in end && parseFloat(end.opacity) < 0.01) { props.delete('opacity'); props.delete('transform'); }   /* leaving, words and glass, the way it came; leaveFrame looks at its words */
    if (a.transitionProperty) props.add(a.transitionProperty.replace(/-([a-z])/g, (m, c) => c.toUpperCase()));
    const glass = t.matches(floating) && !inside;
    if (!ps && kf.some((k) => 'transform' in k || 'scale' in k) || !ps && (props.has('transform') || props.has('scale'))) {
      const [x, y] = scaleOf(getComputedStyle(t));
      if ((Math.abs(x - 1) > 0.005 || Math.abs(y - 1) > 0.005) && words(t)) out.push(`text scales: ${path(t)} ("${t.innerText.trim().replace(/\s+/g, ' ').slice(0, 24)}") is drawn at ${x.toFixed(3)} x ${y.toFixed(3)}; only the glass layer grows, its words fade in at their size (text scales)`);
    }
    if (glass && !ps && [...props].some((p) => SIZE.test(p))) out.push(`size animated: the glass ${path(t)} animates ${[...props].filter((p) => SIZE.test(p)).join(', ')}; glass grows by transform with Emerge, never by its size (size animated)`);
    else if (glass && !ps && (props.has('opacity') || props.has('transform') || props.has('translate'))) out.push(`not Emerge: the glass ${path(t)} moves or fades by itself; glass appears with S4.transition.emerge, out of its cause (not Emerge)`);
  }
  for (const el of document.querySelectorAll('[data-s4-emerge]')) {
    if (!el.getClientRects().length || !fresh.has(el)) continue;   /* only what this step made emerge: its cause is this step's */
    const ls = getComputedStyle(el, '::after'), r = el.getBoundingClientRect();
    const m = new DOMMatrix(ls.transform === 'none' ? undefined : ls.transform);
    if (Math.abs(m.a - 1) < 0.004 && Math.abs(m.d - 1) < 0.004) continue;   /* landed (or not grown at all) */
    const [ox, oy] = ls.transformOrigin.split(' ').map(parseFloat);
    const L = { top: r.top + oy + (0 - oy) * m.d + m.f, bottom: r.top + oy + (r.height - oy) * m.d + m.f, left: r.left + ox + (0 - ox) * m.a + m.e, right: r.left + ox + (r.width - ox) * m.a + m.e };
    const vertical = Math.abs(1 - m.d) >= Math.abs(1 - m.a);
    const held = (vertical ? ['top', 'bottom'] : ['left', 'right']).filter((k) => Math.abs(L[k] - r[k]) < 0.75);
    let want = [];
    if (cause) {
      const cx = (cause.x + cause.r) / 2, cy = (cause.y + cause.b) / 2;
      const o = { top: r.top - cy, bottom: cy - r.bottom, left: r.left - cx, right: cx - r.right };
      let s = 'bottom'; for (const k in o) if (o[k] > o[s]) s = k;
      if (o[s] > 0) want.push(s);
      else { const n = { top: cy - r.top, bottom: r.bottom - cy, left: cx - r.left, right: r.right - cx }; s = 'bottom'; for (const k in n) if (n[k] < n[s]) s = k; want.push(s); }
    }
    if (r.bottom > innerHeight - 48) want.push('bottom');   /* a bottom card comes up from the screen's bottom edge */
    if (!want.length) continue;
    if (!held.length) out.push(`wrong side: the glass of ${path(el)} grows from its middle, not out of what caused it (wrong side)`);
    else if (!held.some((k) => want.includes(k)) && want.some((k) => (k === 'top' || k === 'bottom') === vertical)) out.push(`wrong side: the glass of ${path(el)} grows from its ${held[0]} edge, away from what caused it (${want.join(' or ')}) (wrong side)`);
  }
  return out;
}

/* in the page, at a held frame of a surface leaving (decision 0153, issues 202 and 226): words and glass leave as one. How much is left of a
   word and how much of the glass behind it is the same at every moment, and neither moves away from the other: no words on the bare page once
   their glass has gone, no empty glass once its words have. Read against where each fade began, so a word that is quiet at rest (a hint, a
   disabled row) is not one that has left. */
export function leaveFrame(floating) {
  const out = [], gone = new Set(), mid = [];
  for (const a of window.__s4mid || []) {
    const t = a.effect && a.effect.target, kf = a.effect && a.effect.getKeyframes ? a.effect.getKeyframes() : [];
    const end = kf[kf.length - 1];
    if (!t || !t.closest || a.transitionProperty || a.animationName) continue;
    mid.push([t, a.effect.pseudoElement || '', kf]);
    if (!end || !('opacity' in end) || parseFloat(end.opacity) > 0.01) continue;
    const s = t.matches(floating) ? t : t.parentElement && t.parentElement.closest(floating);
    if (s && s.isConnected) gone.add(s);
  }
  /* what this element's own animations leave of it, and how far they have taken it */
  const left = (e, ps) => {
    let o = 1, y = 0;
    for (const [t, p, kf] of mid) {
      if (t !== e || p !== ps) continue;
      const cs = getComputedStyle(e, ps || null), from = kf[0] && 'opacity' in kf[0] ? parseFloat(kf[0].opacity) : 0;
      if (from > 0.01) o = Math.min(o, parseFloat(cs.opacity) / from);
      if (cs.transform !== 'none') { const m = new DOMMatrix(cs.transform); y = Math.hypot(m.e, m.f); if (ps) o = Math.min(o, Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)); }
    }
    return [o, y];
  };
  for (const s of gone) {
    const [glass, moved] = s.hasAttribute('data-s4-emerge') ? left(s, '::after') : [1, 0], all = left(s, '')[0];
    const w = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.nodeValue.trim() || !n.parentElement || !n.parentElement.getClientRects().length || getComputedStyle(n.parentElement).visibility === 'hidden') continue;
      let o = 1, y = 0;
      for (let e = n.parentElement; e && e !== s; e = e.parentElement) { const [a, b] = left(e, ''); o *= a; y += b; }
      if (Math.abs(o - glass) * all <= 0.05 && (Math.abs(y - moved) <= 2 || o * all <= 0.05)) continue;
      const tag = s.tagName.toLowerCase() + (s.id ? '#' + s.id : s.classList.length ? '.' + [...s.classList].slice(0, 2).join('.') : ''), pc = (v) => Math.round(v * all * 100) + '%';
      out.push(`words and glass apart: of "${n.nodeValue.trim().replace(/\s+/g, ' ').slice(0, 24)}" in ${tag} ${pc(o)} is left while of its glass ${pc(glass)} is${Math.abs(y - moved) > 2 ? `, and one has moved ${Math.round(Math.abs(y - moved))}px from the other` : ''}; they leave as one, with S4.transition.emerge(el, { open: false }) (leave together)`);
      break;
    }
  }
  return out;
}

/* in the page, at rest (issue 200): an extended FAB is a normal extended FAB, icon, gap and its words on one line. Safari laid
   "New Note" out in a column measured before Inter loaded and wrapped it, centred, with a gap after the icon. Fails a label
   on more than one line that fab.js did not mark data-s4-wrap (a label too long for the room it has). */
export function fabRest() {
  const out = [];
  for (const l of document.querySelectorAll('.s4-fab:not([data-collapsed]) > .s4-fab-label:not([data-s4-wrap])')) {
    if (!l.getClientRects().length || l.closest('.s4-nav-rail') || l.getAnimations().length) continue;
    const r = document.createRange(); r.selectNodeContents(l);
    const lines = new Set([...r.getClientRects()].filter((x) => x.width > 0.5).map((x) => Math.round(x.top + x.height / 2))).size;
    if (lines > 1) out.push(`the extended FAB "${l.textContent.trim().replace(/\s+/g, ' ').slice(0, 24)}" lays its label on ${lines} lines at rest though it fits on one; an extended FAB is its icon, the gap and its words on one line (fab rest)`);
  }
  return out;
}

/* Issue 201: a popup a finger opens (a select's list, a menu, a listbox) puts focus on its first or chosen item from
   script; WebKit counts that focus as :focus-visible, and a thick ring sat round the first option. Taps (a real touch where
   the context has one, else a click) each opener shown, up to limit, and fails a ring on what got focus inside the popup.
   A ring keys off data-s4-input="key" (core.js), never :focus-visible alone. Runs in every engine; CI's WebKit job is the
   one where the browser itself would draw the ring. */
export const TAP_OPENERS = '.s4-text-field > .s4-text-field-select, [data-menu]:not(.s4-menubar-item), [aria-haspopup="menu"]:not(.s4-menubar-item), [aria-haspopup="listbox"]';
export async function tapRing(page, { limit = 6 } = {}) {
  const out = [];
  const list = await page.$$(TAP_OPENERS);
  let n = 0;
  for (const h of list) {
    if (n >= limit) break;
    const ok = await h.evaluate((e) => e.getClientRects().length && e.checkVisibility() && !e.disabled && !e.closest('[hidden], [inert], dialog:not([open]), [popover]:not(:popover-open), .s4-nav-rail:not([data-expanded])')).catch(() => false);
    if (!ok) continue;
    n++;
    try {
      await h.scrollIntoViewIfNeeded({ timeout: 2000 });
      try { await h.tap({ timeout: 2000 }); } catch (e) { await h.click({ timeout: 2000 }); }
      await quiet(page);
      const r = await page.evaluate(() => {
        const a = document.activeElement, pop = a && a.closest && a.closest('.s4-menu, [role="menu"], [role="listbox"], [popover]');
        if (!pop || a === pop) return null;
        const cs = getComputedStyle(a);
        if (cs.outlineStyle === 'none' || parseFloat(cs.outlineWidth) <= 0 || !a.getClientRects().length) return null;
        const bits = []; for (let x = a; x && x !== document.body && bits.length < 2; x = x.parentElement) { let t = x.tagName.toLowerCase(); if (x.id) t += '#' + x.id; else if (x.classList.length) t += '.' + [...x.classList].slice(0, 2).join('.'); bits.unshift(t); }
        return { name: (a.getAttribute('aria-label') || a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24), path: bits.join(' > '), input: document.documentElement.getAttribute('data-s4-input') || 'none' };
      });
      const what = await h.evaluate((e) => (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24));
      if (r) out.push(`ring after a tap: "${r.name}" (${r.path}) draws a focus ring when a tap on "${what}" opened its popup (input ${r.input}); in a popup a ring shows only for the keyboard, data-s4-input="key" (tap ring)`);
      await page.keyboard.press('Escape');
      await quiet(page);
    } catch (e) { /* gone or covered: the next one */ }
  }
  await page.evaluate(() => { if (document.activeElement) document.activeElement.blur(); });
  return out;
}

/* in the page, at a held frame (issue 192): Switch clips its views to the box they switch in. A view that is sliding
   (an animation S4.transition names "s4-switch"; its box is marked data-s4-switching) may not paint words or pictures past the box's sides:
   what shows of it, after every clip above it, stays inside the box. */
export function switchFrame() {
  const out = [], seen = new Set();
  const path = (e) => { const bits = []; for (let n = e; n && n !== document.body && bits.length < 3; n = n.parentElement) { let s = n.tagName.toLowerCase(); if (n.id) s += '#' + n.id; else if (n.classList.length) s += '.' + [...n.classList].slice(0, 2).join('.'); bits.unshift(s); } return bits.join(' > '); };
  for (const a of window.__s4mid || []) {
    const t = a.effect && a.effect.target;
    /* named by S4.transition, or any script animation that only slides a view sideways (an older Orion, an app's own) */
    const kf = a.effect && a.effect.getKeyframes ? a.effect.getKeyframes() : [];
    const slides = !a.transitionProperty && !a.animationName && kf.length && kf.every((k) => Object.keys(k).every((p) => /^(offset|easing|composite|computedOffset|transform)$/.test(p)) && /^(none|translateX\(.*\))$/.test(k.transform || 'none')) && kf.some((k) => /^translateX/.test(k.transform || ''));
    const box = t && t.parentElement && (t.parentElement.closest('[data-s4-switching]') || (slides && t.parentElement));
    if ((a.id !== 's4-switch' && !slides) || !t || !box || !box.isConnected || seen.has(box)) continue;
    /* what shows: cut by every box above the view that clips sideways, and by the window */
    let L = 0, R = innerWidth;
    for (let n = t.parentElement; n && n !== document.documentElement; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.overflowX === 'visible') continue;
      const q = n.getBoundingClientRect(); L = Math.max(L, q.left + n.clientLeft); R = Math.min(R, q.left + n.clientLeft + n.clientWidth);
    }
    const b = box.getBoundingClientRect();
    let worst = 0, what = '';
    const look = (r, name) => { const l = Math.max(r.left, L), rr = Math.min(r.right, R); if (rr - l < 1 || r.height < 1) return; const o = Math.max(b.left - l, rr - b.right); if (o > worst) { worst = o; what = name; } };
    const w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.nodeValue.trim() || !n.parentElement || !n.parentElement.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      for (const r of rg.getClientRects()) look(r, `"${n.nodeValue.trim().replace(/\s+/g, ' ').slice(0, 24)}"`);
    }
    for (const e of t.querySelectorAll('img, svg, canvas, video')) if (e.checkVisibility({ opacityProperty: true })) look(e.getBoundingClientRect(), path(e));
    if (worst > 1) { seen.add(box); out.push(`switch outside its box: ${what} paints ${Math.round(worst)}px outside ${path(box)}, the box its view switches in; clip the views to it (switch clip)`); }
  }
  return out;
}

/* in the page, at the end of a select opening (issue 193): its list hangs from the whole field: its start edge on the
   field's start edge, at least as wide, below the field's box (or above it when there is no room) and never over it, with
   no transform left on it. A list the window pushed in from an edge (8px) is not counted against its start. */
export function placeFrame() {
  const out = [];
  for (const m of document.querySelectorAll('.s4-menu[data-field-menu]')) {
    if (!m.matches(':popover-open, [data-open]') || !m.getClientRects().length) continue;
    const t = document.querySelector(`[aria-controls="${m.id}"]`) || [...document.querySelectorAll('.s4-text-field-select[aria-expanded="true"]')][0];
    const f = t && t.closest('.s4-text-field'); if (!f) continue;
    const r = m.getBoundingClientRect(), F = f.getBoundingClientRect(), T = t.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    const rtl = getComputedStyle(f).direction === 'rtl', name = (f.querySelector('label') || t).textContent.trim().slice(0, 24);
    const start = rtl ? Math.abs(r.right - F.right) : Math.abs(r.left - F.left), pushed = rtl ? r.right >= vw - 9 : r.left <= 9;
    if (start > 1.5 && !pushed) out.push(`the list of the select "${name}" starts ${Math.round(start)}px from the field's ${rtl ? 'right' : 'left'} (start) edge; it hangs from the field's start edge (place)`);
    if (r.width < F.width - 1.5) out.push(`the list of the select "${name}" is ${Math.round(F.width - r.width)}px narrower than its field (place)`);
    if (r.top < T.bottom - 0.5 && r.bottom > T.top + 0.5) out.push(`the list of the select "${name}" covers its field (place)`);
    const tf = getComputedStyle(m).transform, tr = getComputedStyle(m).translate;
    if ((tf && tf !== 'none') || (tr && tr !== 'none')) out.push(`the list of the select "${name}" keeps a transform (${tf !== 'none' ? tf : tr}) once it has landed (place)`);
  }
  return out;
}

/* in the page (issue 190): words keep the lines they have at rest while their box changes size. lines('before') counts
   the lines of every text on the page; lines('mid') the lines of the text inside what moves, keeping the most each had;
   lines('end') fails a text that took more lines mid-motion than both before and at the end (an extended FAB unfolding
   "New Note" as "Ne / w / No / te"): lay it out at its end size and clip or fade it. */
export function lines(when) {
  const count = (n) => { const rg = document.createRange(); rg.selectNodeContents(n); return new Set([...rg.getClientRects()].filter((r) => r.width > 0.5).map((r) => Math.round(r.top + r.height / 2))).size; };
  const texts = (root) => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), out = []; for (let n = w.nextNode(); n && out.length < 6000; n = w.nextNode()) if (n.nodeValue.trim()) out.push(n); return out; };
  if (when === 'before') { window.__s4lines = new Map(texts(document.body).map((n) => [n, count(n)])); window.__s4most = new Map(); return []; }
  const most = window.__s4most || new Map(), roots = new Set();
  for (const a of window.__s4mid || []) { const t = a.effect && a.effect.target; if (t && t.isConnected) roots.add(t); }
  if (when === 'mid') {
    for (const r of roots) for (const n of texts(r)) { const c = count(n), m = most.get(n); if (!m || c > m.c) most.set(n, { c, at: when }); }
    return [];
  }
  const out = [], was = window.__s4lines || new Map();
  for (const [n, m] of most) {
    if (!n.isConnected) continue;
    const end = count(n), before = was.has(n) ? was.get(n) : 0;
    if (m.c > Math.max(end, before, 1)) out.push(`words re-wrap: "${n.nodeValue.trim().replace(/\s+/g, ' ').slice(0, 24)}" in ${n.parentElement.className || n.parentElement.tagName.toLowerCase()} takes ${m.c} lines while its box changes size and ${Math.max(end, before)} at rest; lay it out at its end size and clip or fade it (re-wrap)`);
  }
  window.__s4most = new Map();
  return out;
}

/* in the page: the first one shown; the motion already running; then, after the step, the motion it started, frozen */
function find(sel) {
  return [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length && e.checkVisibility() && !e.closest('[hidden], [inert], dialog:not([open]), [popover]:not(:popover-open)')) || null;
}
/* armed from the step to the freeze: an animation the page starts with element.animate() (every S4.transition) is held at
   its first frame the moment it is made, so a slow runner never lets the first half of a motion (the old view leaving)
   run out before the freeze and show a blank frame as "0%" (issue 143). CSS transitions are caught by polling, as before. */
/* in the page: a live region (aria-live, role="status" or "alert") that a script writes while the motion runs is the app
   saying what happened (Dismissed, Saved): words it announces, not something the motion drops or snaps (issue 143) */
function listen() {
  if (window.__s4said) window.__s4said.o.disconnect();
  const live = '[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"], [role="log"]', seen = new Set();
  const o = new MutationObserver((list) => { for (const m of list) { const n = m.target.nodeType === 1 ? m.target : m.target.parentElement; const r = n && n.closest(live); if (r) seen.add(r); } });
  o.observe(document.body, { subtree: true, childList: true, characterData: true });
  window.__s4said = { o, seen };
}
function said() {
  const s = window.__s4said; if (!s) return [];
  return [...s.seen].filter((n) => n.isConnected && n.getClientRects().length).map((n) => { const r = n.getBoundingClientRect(); return { x: r.left - 2, y: r.top - 2, r: r.right + 2, b: r.bottom + 2 }; });
}
/* in the page: while on, the end events of transitions and animations wait (the page has not heard the motion end), and so
   do the page's own timers that come due (issue 145: the rail's fallback timer, which looks for a width still on its way,
   found the width held at its end and dropped the tree during the end picture on some runs, so the picture already showed
   the drop and "late" was missed). Off, they go out as they came, in order: the events first, then the timers. The picture
   is then always the motion's last frame as the motion left it, before the page did anything about its end. */
function hold(on) {
  if (!window.__s4hold) {
    window.__s4hold = { on: false, list: [], timers: [] };
    const take = (e) => { if (window.__s4hold.on && e.isTrusted) { e.stopImmediatePropagation(); window.__s4hold.list.push(e); } };
    for (const t of ['transitionend', 'transitioncancel', 'animationend', 'animationcancel']) window.addEventListener(t, take, true);
    const set = window.setTimeout, clear = window.clearTimeout, waiting = window.__s4hold.timers;
    window.setTimeout = function (fn, ms, ...args) {
      if (typeof fn !== 'function') return set.apply(window, arguments);
      const id = set.call(window, function () { if (window.__s4hold.on) waiting.push({ id, fn, args }); else fn.apply(window, args); }, ms);
      return id;
    };
    window.clearTimeout = function (id) { const i = waiting.findIndex((t) => t.id === id); if (i >= 0) waiting.splice(i, 1); return clear.call(window, id); };
  }
  const h = window.__s4hold; h.on = on;
  if (on) return;
  const due = h.timers.splice(0);
  const list = h.list.splice(0);
  for (const e of list) {
    try {
      const E = e.type.startsWith('transition') ? new TransitionEvent(e.type, { bubbles: true, cancelable: e.cancelable, propertyName: e.propertyName, elapsedTime: e.elapsedTime, pseudoElement: e.pseudoElement })
        : new AnimationEvent(e.type, { bubbles: true, cancelable: e.cancelable, animationName: e.animationName, elapsedTime: e.elapsedTime, pseudoElement: e.pseudoElement });
      if (e.target && e.target.isConnected !== false) e.target.dispatchEvent(E);
    } catch (x) { /* gone */ }
  }
  for (const t of due) { try { t.fn.apply(window, t.args); } catch (x) { setTimeout(() => { throw x; }); } }   /* an error in the page's own timer is still the page's */
}
function before() {
  window.__s4before = new Set(document.getAnimations());
  const P = Element.prototype;
  if (!P.__s4animate) {
    const own = P.animate; P.__s4animate = own;
    P.animate = function () { const a = own.apply(this, arguments); if (window.__s4arm) { try { a.pause(); } catch (e) { /* gone */ } } return a; };
    /* a CSS transition or animation is held as soon as the page hears it start (one frame at most), not when the picture
       taker next asks: a short fade (a label's State) would otherwise run out on a slow runner first (issue 143) */
    const grab = (e) => {
      if (!window.__s4arm || !e.target || !e.target.getAnimations) return;
      for (const a of e.target.getAnimations()) {
        const ps = (a.effect && a.effect.pseudoElement) || '';
        if (ps !== (e.pseudoElement || '')) continue;
        if (e.type === 'transitionrun' ? a.transitionProperty === e.propertyName : a.animationName === e.animationName) { try { a.pause(); } catch (x) { /* gone */ } }
      }
    };
    window.addEventListener('transitionrun', grab, true);
    window.addEventListener('animationstart', grab, true);
    /* words that cross-fade or roll are held as they are put in, like a scripted animation: WebKit's clock runs from the tap, and a first
       frame that takes longer than the fade (the heavy pages, on a slow runner) found it over, a title that seemed to change at once */
    new MutationObserver((l) => { if (window.__s4arm) for (const r of l) for (const n of r.addedNodes) if (n.nodeType === 1 && n.matches('.s4-swap, .s4-roll')) n.getAnimations({ subtree: true }).forEach((x) => { try { x.pause(); } catch (e) { /* gone */ } }); })
      .observe(document.documentElement, { childList: true, subtree: true });
    /* and every transition as soon as the page has asked for it, before any frame (issue 227): a fade the grab above waits
       for has run out when that first frame takes longer than the fade, in an engine that counts it from the press (the rail's
       tree, 90ms, drawn whole in the "0%" picture) */
    new MutationObserver(() => {
      if (!window.__s4arm) return;
      for (const a of document.getAnimations()) if (!window.__s4before.has(a) && a.transitionProperty && a.transitionProperty !== '--_s4-bar' && a.playState === 'running') { try { a.pause(); } catch (e) { /* gone */ } }
    }).observe(document.documentElement, { attributes: true, childList: true, subtree: true });   /* hold at the press */
  }
  window.__s4arm = true;
}
/* a scrollbar's paint fading where the pointer went (--_s4-bar, decision 0134) is no motion of the page's: left out */
async function collect(frames = 20) {
  const old = window.__s4before || new Set();
  let list = [];
  for (let i = 0; i < frames && !list.length; i++) {
    list = document.getAnimations().filter((a) => !old.has(a) && a.playState !== 'finished' && a.effect && a.effect.getComputedTiming().endTime !== Infinity && a.transitionProperty !== '--_s4-bar');
    if (!list.length) await new Promise((r) => requestAnimationFrame(() => r()));
  }
  /* one frame first: an animation paused before it has started on the compositor keeps playing there, and the pictures
     show a time the page does not (round 0067) */
  if (list.length) {
    /* held now, so a short fade that started with the motion (a label's State fade) has not run out by the next frame on
       a slow runner, and is still there to hold (issue 143); a time set by seek reaches the compositor too */
    list.forEach((a) => { try { a.pause(); } catch (e) { /* gone */ } });
    /* on a touch screen the view comes a timer after the frame that drew the press (decision 0145): asked for after it, so later */
    await new Promise((r) => requestAnimationFrame(() => setTimeout(() => requestAnimationFrame(() => r()), 0)));
    /* and what started in that frame belongs to the same motion (a panel's pop a frame after its scrim): held too */
    list = document.getAnimations().filter((a) => !old.has(a) && a.playState !== 'finished' && a.effect && a.effect.getComputedTiming().endTime !== Infinity && a.transitionProperty !== '--_s4-bar');
  }
  list.forEach((a) => { try { a.pause(); } catch (e) { /* gone */ } });
  window.__s4arm = false;
  window.__s4mid = list;
  return { count: list.length, end: list.reduce((m, a) => Math.max(m, a.effect.getComputedTiming().endTime || 0), 0) };
}
/* in the page: every held animation put at time t. In Firefox under load a held CSS transition could report currentTime 0
   while its style was drawn later on (stress, 4 of 128 runs: the rail's width transition "paused at 0ms from 72px to 240px",
   computed 80 to 87px, so the edge had moved in the "0%" picture and was reported as a snap). The time is put again once
   every held animation is ready and once more after a frame, so the picture shows the time the check asked for (issue #30).
   That was not enough (round 145): the compositor runs on until it hears of the pause, and a time put to the value the page
   already had changes nothing for it, so the picture kept showing a moment the page did not (every time read 0, opacity read
   1, the words were drawn half faded). So the first time after a freeze, each animation is put a hair to the side, drawn
   there, and then put where it was asked: a real change, which the picture follows. */
async function seek(t) {
  const mid = window.__s4mid || [];
  /* 0% is where each one begins: a fade that starts two frames in (a delay below zero, decision 0145) begins there, not at 0 */
  const put = () => { for (const a of mid) { try { const T = a.effect.getComputedTiming(); a.currentTime = t ? Math.min(t, T.endTime) : Math.min(0, T.delay || 0); } catch (e) { /* gone */ } } };
  const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  put();
  const pending = mid.filter((a) => a.pending);
  if (pending.length) { await Promise.race([Promise.all(pending.map((a) => a.ready.catch(() => {}))), frames()]); put(); }
  if (!mid.drawn) {
    mid.drawn = true;   /* once per freeze: inside each animation's own span, 16ms at most */
    for (const a of mid) { try { const T = a.effect.getComputedTiming(), s = T.delay || 0, span = T.endTime - s, at = Math.min(t, T.endTime), by = Math.min(16, span / 4); a.currentTime = at - s > span / 2 ? at - by : Math.max(at, s) + by; } catch (e) { /* gone */ } }
    await frames(); put();
  }
  await new Promise((r) => requestAnimationFrame(r)); put();
  void document.body.offsetWidth;
  const de = document.documentElement;
  return de.scrollWidth > de.clientWidth + 1 ? `the page is ${de.scrollWidth}px wide in a ${de.clientWidth}px window` : '';
}
function finish() { for (const a of window.__s4mid || []) { try { a.finish(); } catch (e) { try { a.play(); } catch (e2) { /* gone */ } } } window.__s4mid = []; }

/* ---------- pixels: a small PNG reader (8-bit RGB or RGBA, as Playwright writes them) and joined blocks of change ---------- */
export function png(buf) {
  let p = 8, w = 0, h = 0, type = 6; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), kind = buf.toString('ascii', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (kind === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); type = data[9]; }
    else if (kind === 'IDAT') idat.push(data);
    else if (kind === 'IEND') break;
    p += 12 + len;
  }
  const bpp = type === 2 ? 3 : 4, raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, out = new Uint8Array(w * h * bpp);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, row = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[row + x - bpp] : 0, b = y ? out[row - stride + x] : 0, c = x >= bpp && y ? out[row - stride + x - bpp] : 0;
      let v = raw[src + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[row + x] = v & 255;
    }
  }
  return { w, h, bpp, px: out };
}
/* native scrollbars (decision 0127: the 1280 pass shows the classic scrollbars of a desktop) are the browser's chrome, not the
   page's: a thumb changes at once when a page or a pane grows, or a modal locks the page. shot() records where every scrollbar
   was in its picture (the page's and every pane's), and blocks() leaves those strips out of both pictures it compares. With
   overlay scrollbars (a phone, the 390 pass) there are none. */
function scrollbars() {
  const out = [], d = document.documentElement, rtl = getComputedStyle(d).direction === 'rtl';
  const vw = innerWidth - d.clientWidth, vh = innerHeight - d.clientHeight;
  if (vw > 0) out.push(rtl ? { x: 0, y: 0, r: vw, b: innerHeight } : { x: innerWidth - vw, y: 0, r: innerWidth, b: innerHeight });
  if (vh > 0) out.push({ x: 0, y: innerHeight - vh, r: innerWidth, b: innerHeight });
  for (const el of document.body ? document.body.querySelectorAll('*') : []) {
    if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) continue;
    const cs = getComputedStyle(el), bl = parseFloat(cs.borderLeftWidth) || 0, br = parseFloat(cs.borderRightWidth) || 0, bt = parseFloat(cs.borderTopWidth) || 0, bb = parseFloat(cs.borderBottomWidth) || 0;
    const sx = el.offsetWidth - el.clientWidth - bl - br, sy = el.offsetHeight - el.clientHeight - bt - bb;
    if (sx < 1 && sy < 1) continue;
    const q = el.getBoundingClientRect(), left = cs.direction === 'rtl';
    /* a pixel more on each side: the track's edge is drawn on a fractional box */
    if (sx >= 1) out.push(left ? { x: q.left + bl - 1, y: q.top + bt - 1, r: q.left + bl + sx + 1, b: q.bottom - bb + 1 } : { x: q.right - br - sx - 1, y: q.top + bt - 1, r: q.right - br + 1, b: q.bottom - bb + 1 });
    if (sy >= 1) out.push({ x: q.left + bl - 1, y: q.bottom - bb - sy - 1, r: q.right - br + 1, b: q.bottom - bb + 1 });
  }
  return out;
}
export function blocks(bufA, bufB, { delta = 40, min = 80, skip = [] } = {}) {
  skip = skip.concat(bufA.bars || [], bufB.bars || []);
  const A = png(bufA), B = png(bufB);
  if (A.w !== B.w || A.h !== B.h) return [];
  const { w, h } = A, on = new Uint8Array(w * h);
  /* lightness only (Rec. 709 weights): a glyph drawn in color fringes and the same glyph in gray are the same picture */
  const lum = (P) => { const L = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { const o = i * P.bpp; L[i] = (P.px[o] * 54 + P.px[o + 1] * 183 + P.px[o + 2] * 19) >> 8; } return L; };
  const LA = lum(A), LB = lum(B);
  /* a pixel counts only when nothing within one pixel of it in the other picture is close: text that lands a fraction of a
     pixel away (a box that ends at 72.0001) is the same picture */
  const near = (P, Q, x, y) => {
    const p = P[y * w + x];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      if (Math.abs(p - Q[yy * w + xx]) <= delta) return true;
    }
    return false;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (Math.abs(LA[i] - LB[i]) <= delta) continue;
    if (!near(LA, LB, x, y) || !near(LB, LA, x, y)) on[i] = 1;
  }
  /* a focus ring that came or went (focus is given back to the opener) is said by the focus box: those pixels are left out,
     so a ring that touches something else is not counted as part of it, and the something else still is (issue 143) */
  for (const f of skip) {
    if (!f) continue;
    for (let y = Math.max(0, Math.floor(f.y)); y < Math.min(h, Math.ceil(f.b)); y++) for (let x = Math.max(0, Math.floor(f.x)); x < Math.min(w, Math.ceil(f.r)); x++) if (!f.thru || Math.abs(LA[y * w + x] - LB[y * w + x]) <= f.thru) on[y * w + x] = 0;
  }
  const out = [], stack = [];
  for (let i = 0; i < w * h; i++) {
    if (on[i] !== 1) continue;
    let n = 0, x0 = w, y0 = h, x1 = 0, y1 = 0; on[i] = 2; stack.push(i);
    while (stack.length) {
      const j = stack.pop(), x = j % w, y = (j - x) / w; n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      /* joined across a gap of one pixel: the strokes of a word are one block */
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const k = yy * w + xx; if (on[k] === 1) { on[k] = 2; stack.push(k); }
      }
    }
    if (n >= min) out.push({ x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, n });
  }
  return out;
}

/* in the page: loops hold still for a picture (a spinner or a skeleton wave is not a glitch) */
function freezeLoops(on) {
  for (const a of document.getAnimations()) {
    if (!a.effect || a.effect.getComputedTiming().endTime !== Infinity) continue;
    try { if (on) { a.pause(); a.currentTime = 0; } else a.play(); } catch (e) { /* gone */ }
  }
}
/* in the page: what sits at the middle of a block */
/* in the page: where everything that scrolls stands (two pictures taken at different scroll positions are not compared:
   a scroll is not a glitch, and every pixel would differ) */
function scrolls() {
  const parts = [scrollX, scrollY];
  for (const el of document.querySelectorAll('main, .s4-app-body, .s4-content, .s4-split-pane, .s4-nav-rail-items, [data-s4-scroll]')) parts.push(el.scrollTop, el.scrollLeft);
  return parts.join(',');
}
/* in the page: the box of what has the focus, with room for its ring (focus moving to an opener is not a glitch) */
function focusBox() {
  const f = document.activeElement;
  if (!f || f === document.body || f === document.documentElement || !f.matches(':focus-visible')) return null;   /* no ring shows for a click */
  const r = (f.closest('.s4-text-field') || f).getBoundingClientRect();   /* a field draws the ring of the control inside it round its whole box */
  return { x: r.left - 6, y: r.top - 6, r: r.right + 6, b: r.bottom + 6 };
}
/* ---------- words at once (decision 0145): what a switch may change in its first frame, and what it owes there ----------
   A view, a page or a tab's panel takes the old one's place in the first frame, so its box may look another way there, and only its
   box. switched(), held at 0%, gives the parts of the picture to leave out: the box (without the bars that lie over it) and what
   stands under it, but only where that moved by exactly what the box grew or shrank by. Everything else is still looked at: a title,
   a bar, the rail, the pressed row, and the rest of the page. Inside the box newWords() and judgeWords() hold the switch to the rule. */
const SWITCHES = /^(tab|page|own motion)$/;
function switched() {
  const b = document.querySelector('[data-s4-switching]'); if (!b) return [];
  const was = new Map((window.__s4boxes || []).map(([e, r]) => [e, r])), now = b.getBoundingClientRect(), old = was.get(b) || now, dy = now.bottom - old.bottom;
  const box = (r, by = 0) => ({ x: r.left - by, y: r.top - by, r: r.right + by, b: r.bottom + by });
  let parts = [{ x: Math.min(now.left, old.left), y: Math.min(now.top, old.top), r: Math.max(now.right, old.right), b: Math.max(now.bottom, old.bottom) }];
  const thru = [];
  /* a bar over the box is not the box */
  for (const e of document.querySelectorAll('.s4-app > *, .s4-app-body > *, .s4-content > *, body > *')) {
    if (e.contains(b) || b.contains(e) || !/^(sticky|fixed)$/.test(getComputedStyle(e).position)) continue;
    const o = e.getBoundingClientRect(), cs = getComputedStyle(e); if (!o.width || !o.height || +cs.opacity < 0.05) continue;   /* a bar about to fade in covers nothing yet */
    /* the new view shows through a glass bar, as faint as its tint lets it (75%): what changes more than that is the bar's own */
    if (/blur/.test(cs.backdropFilter || cs.webkitBackdropFilter)) thru.push({ ...box(o), thru: 70 });
    parts = parts.flatMap((p) => o.left >= p.r || o.right <= p.x || o.top >= p.b || o.bottom <= p.y ? [p] : [{ ...p, b: o.top }, { ...p, y: o.bottom }, { x: p.x, r: o.left, y: Math.max(p.y, o.top), b: Math.min(p.b, o.bottom) }, { x: o.right, r: p.r, y: Math.max(p.y, o.top), b: Math.min(p.b, o.bottom) }].filter((q) => q.r > q.x && q.b > q.y));
  }
  if (Math.abs(dy) > 0.5) for (const [e, r] of was) {
    if (!e.isConnected || b.contains(e) || !r.width) continue;
    const q = e.getBoundingClientRect(), same = Math.abs(q.left - r.left) < 1 && Math.abs(q.width - r.width) < 1;
    /* what holds the box ends lower or higher by as much: its end edge, round corners and all */
    if (e.contains(b)) { if (same && Math.abs(q.bottom - r.bottom - dy) < 1) parts.push({ x: r.left - 1, y: Math.min(q.bottom, r.bottom) - 32, r: r.right + 1, b: Math.max(q.bottom, r.bottom) + 1 }); }
    else if (same && r.top >= old.bottom - 1 && Math.abs(q.height - r.height) < 1 && Math.abs(q.top - r.top - dy) < 1) parts.push(box(r, 1), box(q, 1));
  }
  return parts.concat(thru);
}
/* in the page: the words that show inside root, with how much of them shows, where they stand and on how many lines */
function newWords([key, end]) {
  const w = window.__s4new || (window.__s4new = { at: {} }), b = document.querySelector('[data-s4-switching]'), ops = new Map();
  if (key === 'start') { window.__s4new = { at: {}, old: new Set((window.__s4places || []).map(([e]) => e)) }; return; }
  if (!end && b) { const a = (window.__s4mid || []).find((x) => x.effect && x.effect.target && x.effect.target.parentElement === b); w.box = b; if (a) w.view = a.effect.target; }
  const op = (e) => { if (!e || e.nodeType !== 1) return 1; if (!ops.has(e)) ops.set(e, parseFloat(getComputedStyle(e).opacity) * op(e.parentElement)); return ops.get(e); };
  const list = new Map(), t = document.createTreeWalker(w.box || document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT);
  for (let n = t.nextNode(); n && list.size < 400; n = t.nextNode()) {
    const e = n.parentElement; if (!n.nodeValue.trim() || list.has(e) || !e.checkVisibility || !e.checkVisibility({ visibilityProperty: true })) continue;
    const g = document.createRange(); g.selectNodeContents(n); const rs = [...g.getClientRects()]; if (!rs.length || rs[0].bottom < 0 || rs[0].top > innerHeight) continue;
    list.set(e, { o: op(e), x: rs[0].left, y: rs[0].top, lines: new Set(rs.map((r) => Math.round(r.top))).size, text: n.nodeValue.trim().replace(/\s+/g, ' ').slice(0, 28) });
  }
  w.at[key] = list;
}
/* how far Switch goes on this page: its token, and the energy that scales it */
function switchTravel() { const d = document.documentElement; return (parseFloat(getComputedStyle(d).getPropertyValue('--s4-motion-pattern-shared-axis-distance')) || 30) * ({ calm: 0.6, lively: 1.25 }[d.dataset.energy] || 1); }
/* in the page, once all is at rest: the new view's words against what was seen on the way. at 100: 100 ms into the motion */
function judgeWords(travel) {
  const w = window.__s4new; if (!w || !w.at.end || !w.at['100']) return [];
  const out = [], keys = Object.keys(w.at).filter((k) => k !== 'end').sort((a, b) => a - b), say = (l) => `"${l[0][1].text}"${l.length > 1 ? ` and ${l.length - 1} more` : ''}`;
  const fresh = [...w.at.end].filter(([e, x]) => x.o > 0.5 && !w.old.has(e) && (!w.view || w.view.contains(e)));
  if (!fresh.length) return [];
  const seen = (k, e) => w.at[k].get(e), late = fresh.filter(([e]) => { const x = seen('100', e); return !x || x.o < 0.5; });
  if (late.length * 2 > fresh.length) return [`the new words cannot be read 100 ms into the switch: ${say(late)}; nothing waits for the old view to leave (late words) (decision 0145)`];
  /* at 1: the first frame a person is shown, the lead already run (at 0 the lead has not begun: nobody sees that one) */
  const none = fresh.filter(([e]) => { const x = seen('1', e); return !x || x.o < 0.2; });
  if (none.length * 2 > fresh.length) out.push(`the frame that drops the old words has none of the new: ${say(none)}; start the fade a lead in (--s4-motion-lead) (empty frame) (decision 0145)`);
  if (w.view) {
    const kin = [...w.view.parentElement.children].filter((v) => v !== w.view && v.classList[0] === w.view.classList[0] && v.getAttribute('role') === w.view.getAttribute('role'));
    const stay = [...w.old].filter((e) => kin.some((v) => v.contains(e)) && keys.some((k) => (seen(k, e) || {}).o > 0.05));
    if (stay.length) out.push(`the old view is still there beside the new one: "${stay[0].textContent.trim().slice(0, 28)}" (switch) (decision 0145)`);
  }
  const far = [], back = [], wrap = [], jump = [];
  for (const l of fresh) {
    const [e, z] = l, path = keys.map((k) => seen(k, e)).filter((x) => x && x.text === z.text); if (!path.length) continue;
    const off = path.map((x) => Math.abs(x.x - z.x));
    if (Math.max(...off) > travel + 1) far.push(l);
    else if (off.some((d, i) => i && d > off[i - 1] + 2)) back.push(l);
    if (path.some((x) => x.lines !== z.lines)) wrap.push(l); else if (path.some((x) => Math.abs(x.y - z.y) > 2)) jump.push(l);
  }
  if (far.length) out.push(`the new view starts further from its place than Switch goes (${travel}px): ${say(far)} (far) (decision 0145)`);
  if (back.length) out.push(`the new words move away from their place again: ${say(back)} (moves back) (decision 0145)`);
  if (wrap.length) out.push(`the new words break into lines another way once the switch is under way: ${say(wrap)} (re-wrap) (decision 0145)`);
  if (jump.length) out.push(`the new words jump up or down after the switch: ${say(jump)} (jump) (decision 0145)`);
  return out;
}
/* in the page: tooltips that show (a tooltip rising after its delay under a pointer that stayed put is not a glitch) */
function tips() {
  return [...document.querySelectorAll('[role="tooltip"], .s4-tooltip')].filter((t) => t.getClientRects().length && t.checkVisibility({ opacityProperty: true })).map((t) => { const r = t.getBoundingClientRect(); return { x: r.left - 2, y: r.top - 2, r: r.right + 2, b: r.bottom + 2 }; });
}
/* in the page: the box a pressed control draws its own state in. A field draws the hover, press and focus of the control
   inside it round its whole box (as focusBox reads it), so a date or select field's own hover layer, which Firefox can
   finish before the first held frame, is the opener's state and not a snap (round 0076) */
function ownBox(e) { const r = (e.closest('.s4-text-field') || e).getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; }
const touches = (b, list) => list.some((t) => b.x < t.r && b.x + b.w > t.x && b.y < t.b && b.y + b.h > t.y);
const inside = (b, f) => !!f && b.x >= f.x && b.y >= f.y && b.x + b.w <= f.r && b.y + b.h <= f.b;
function nameAt(r) {
  const el = document.elementFromPoint(r.x + r.w / 2, r.y + r.h / 2);
  if (!el) return 'nothing';
  const bits = []; for (let n = el; n && n !== document.body && bits.length < 3; n = n.parentElement) { let s = n.tagName.toLowerCase(); if (n.id) s += '#' + n.id; else if (n.classList.length) s += '.' + [...n.classList].slice(0, 2).join('.'); bits.unshift(s); }
  const t = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24);
  return bits.join(' > ') + (t ? ` ("${t}")` : '');
}

/* in the page: round, filled things cut sideways by the edge of a box (shape), and grips, dividers and focus rings that show
   (affordance). Returns { cut: [...], shown: [...] } as keys; the caller compares them with the page at rest. */
function shapes() {
  const path = (e) => { const bits = []; for (let n = e; n && n !== document.body && bits.length < 3; n = n.parentElement) { let s = n.tagName.toLowerCase(); if (n.id) s += '#' + n.id; else if (n.classList.length) s += '.' + [...n.classList].slice(0, 2).join('.'); bits.unshift(s); } return bits.join(' > '); };
  const label = (e) => (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24);
  const seen = (c) => !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(c.backgroundColor);
  const alpha = (e) => { let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= parseFloat(cs.opacity); } return o; };
  const moving = (e, stop) => { for (let n = e; n && n !== stop; n = n.parentElement) if (n.getAnimations().some((a) => a.playState !== 'finished' && (/transform|translate/.test(a.transitionProperty || '') || (a.effect && a.effect.getKeyframes && a.effect.getKeyframes().some((k) => 'transform' in k || 'translate' in k))))) return true; return false; };
  const cut = [], shown = [];
  /* a moving window (decision 0126): one filled thing, where its squares overlap, its fill on s4-w3 */
  const winBox = (e) => { const r = e.getBoundingClientRect(); let l = r.left, t = r.top, R = r.right, B = r.bottom; for (const n of e.querySelectorAll('s4-w1, s4-w2, s4-w3')) { const q = n.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); } return new DOMRect(l, t, R - l, B - t); };
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg, [hidden], [inert], template')) continue;
    const win = el.classList.contains('s4-win'); if (!win && el.parentElement && el.parentElement.closest('.s4-win')) continue;
    const r = win ? winBox(el) : el.getBoundingClientRect(); if (r.width < 8 || r.height < 8) continue;
    const cs = getComputedStyle(el), b = getComputedStyle(el, '::before');
    const round = (c) => (parseFloat(c.borderTopRightRadius) || 0) >= 4 || (parseFloat(c.borderTopLeftRadius) || 0) >= 4;
    const filled = (win ? round(cs) && el.querySelector('s4-w3') && seen(getComputedStyle(el.querySelector('s4-w3'))) : seen(cs) && round(cs)) || (b.content !== 'none' && b.position === 'absolute' && seen(b) && round(b) && parseFloat(b.opacity) > 0.05);
    if (filled && alpha(el) > 0.05) {
      for (let n = el.parentElement; n && n !== document.documentElement; n = n.parentElement) {
        const ns = getComputedStyle(n); if (ns.overflowX === 'visible') continue;
        const q = n.getBoundingClientRect(), left = q.left + n.clientLeft, right = left + n.clientWidth;
        /* a native scrollbar (decision 0127) covers its strip of the box: what goes under it is the scrollbar look's (GitHub
           #37), not a box's edge moving across a round thing; only a cut past the box's own edge counts here */
        const bar = n.offsetWidth - n.clientWidth - n.clientLeft - (parseFloat(ns.borderRightWidth) || 0);
        if (bar >= 1 && r.right > right + 1 && r.right <= right + bar + 1 && r.left >= left - 1) continue;
        /* a row that scrolls sideways (a board's lanes) holds things its edge cuts as they scroll: that is the scroller's,
           with its own edge cue, not a moving edge */
        if (/auto|scroll/.test(ns.overflowX) && n.scrollWidth > n.clientWidth + 1) continue;
        let inRow = false; for (let a = el.parentElement; a && a !== n && !inRow; a = a.parentElement) inRow = a.scrollWidth > a.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(a).overflowX);
        if (inRow) continue;
        if ((r.right > right + 1 || r.left < left - 1) && r.right > left + 4 && r.left < right - 4 && !moving(el, n)) { cut.push(`"${label(el)}" (${path(el)}) loses its round ${r.right > right + 1 ? 'end' : 'start'}: cut by the edge of ${path(n)}`); break; }
      }
    }
  }
  /* where a fade is on its way (a hover under the pointer set off a moment ago, or one leaving), the opacity it is going
     to: what is lit at that frame, and what is lit at rest, does not depend on the runner's speed (issue 143); nothing is
     finished, so no motion ends early */
  const fades = new Map();
  for (const an of document.getAnimations()) { try { if (an.transitionProperty === 'opacity' && an.playState === 'running' && an.effect && an.effect.target) { const k = an.effect.getKeyframes(); fades.set(an.effect.target, Object.assign(fades.get(an.effect.target) || {}, { [an.effect.pseudoElement || '']: parseFloat(k[k.length - 1].opacity) })); } } catch (e) { /* gone */ } }
  const pseudo = (el, ps) => { const c = getComputedStyle(el, ps); if (ps && c.content === 'none') return 0; if (c.display === 'none' || c.visibility === 'hidden') return 0; const to = (fades.get(el) || {})[ps || '']; return to == null || isNaN(to) ? parseFloat(c.opacity) : to; };
  for (const el of document.querySelectorAll('[role="separator"], hr, .s4-divider, [class*="-grip"]')) {
    if (el.closest('[hidden], [inert]') || !el.getClientRects().length) continue;
    const a = alpha(el), name = `${path(el)} ("${el.getAttribute('aria-label') || label(el)}")`;
    for (const ps of [null, '::before', '::after']) if (a * pseudo(el, ps) > 0.05) shown.push(`${name}${ps ? ' ' + ps : ''}`);
    /* a grip under a pointer that stayed still lights as soon as the page notices it is there */
    if (a > 0.05 && el.matches(':hover') && /grip|resize/.test(el.className + ' ' + getComputedStyle(el).cursor)) shown.push(`${name} under the pointer`);
  }
  const f = document.activeElement;
  if (f && f !== document.body && f.getClientRects().length) { const c = getComputedStyle(f); if (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 && alpha(f) > 0.05) shown.push(`the focus ring of ${path(f)} ("${label(f)}")`); }
  return { cut, shown };
}

/* in the page: where the words on screen stood before a motion, and which of them stand elsewhere now (for a report of many
   places at once) */
function placesBefore() {
  window.__s4boxes = [...document.querySelectorAll('body *')].slice(0, 4000).map((e) => [e, e.getBoundingClientRect(), e.offsetWidth - e.clientWidth, e.offsetHeight - e.clientHeight]);
  window.__s4places = [...document.querySelectorAll('body *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width && r.bottom > 0 && r.top < innerHeight).slice(0, 600);
}
function placesMoved() {
  const d = document.documentElement, moved = [];
  for (const [e, r] of window.__s4places || []) { if (!e.isConnected) continue; const q = e.getBoundingClientRect(), dx = Math.round(q.left - r.left), dy = Math.round(q.top - r.top), dw = Math.round(q.width - r.width); if (dx || dy || dw) moved.push(`${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/)[0] : ''} "${e.textContent.trim().slice(0, 16)}" ${dx},${dy}${dw ? ' w' + dw : ''}`); }
  /* the boxes that changed size, deepest first (none of their own children changed), with their scrollbar room then and now */
  const grew = (window.__s4boxes || []).filter(([e, r]) => { if (!e.isConnected) return false; const q = e.getBoundingClientRect(); return Math.abs(q.width - r.width) > 0.5 || Math.abs(q.height - r.height) > 0.5; });
  const set = new Set(grew.map((g) => g[0])), deep = grew.filter(([e]) => ![...set].some((o) => o !== e && e.contains(o)));
  const sized = deep.slice(0, 3).map(([e, r, sx, sy]) => { const q = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''} ${Math.round(r.width)}x${Math.round(r.height)} -> ${Math.round(q.width)}x${Math.round(q.height)} (bars ${sx},${sy} -> ${e.offsetWidth - e.clientWidth},${e.offsetHeight - e.clientHeight})`; });
  return ` [page ${d.clientWidth}x${d.clientHeight} in a ${innerWidth}x${innerHeight} window, scrolled ${Math.round(scrollY)} of ${d.scrollHeight}; ${moved.length} words moved${moved.length ? ': ' + moved.slice(0, 4).join('; ') : ''}; ${grew.length} boxes changed size${sized.length ? ', deepest: ' + sized.join('; ') : ''}]`;
}

let shots = 0;
/* seen: the tooltips this page showed in the pictures of this step. The caller's own list: when it was one for the whole module, two
   pages checked side by side (the suite's four) emptied and filled each other's, so a tooltip was reported as a snap and another
   page's tooltip could cover a real one (issue 229) */
async function shot(page, seen, tag = '') {
  seen.push(...await page.evaluate(tips));
  await page.evaluate(freezeLoops, true);
  /* a held animation runs on the compositor: two frames let the picture catch up with where it was put */
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const dir = typeof process !== 'undefined' && process.env.S4_MID_SHOTS;
  if (dir) console.log(`    shot ${shots + 1} ${tag}`);
  const b = await page.screenshot({ caret: 'hide', scale: 'css', ...(dir ? { path: `${dir}/mid-${String(++shots).padStart(3, '0')}.png` } : {}) });
  b.bars = await page.evaluate(scrollbars);   /* where the browser drew its scrollbars in this picture (decision 0127) */
  seen.push(...await page.evaluate(tips));   /* and after: a tip that rose between the read above and the picture is in the picture (round 136) */
  await page.evaluate(freezeLoops, false);
  return b;
}

/* a picture of the page once it holds still: pictures 120ms apart until two are alike (a held motion that the compositor has
   not caught up with yet, a font or an image still arriving, a scroll still settling on a slow runner) */
async function steady(page, seen, tag, tries = 5) {
  let a = await shot(page, seen, tag);
  for (let i = 0; i < tries; i++) {
    await page.waitForTimeout(120);
    const b = await shot(page, seen, `${tag} again`);
    if (!blocks(a, b).length) return b;
    a = b;
  }
  return a;
}

/* one line per kind of glitch per motion: how many blocks, and the largest, named by what sits there */
async function report(page, out, what, at, list, text, note = '') {
  if (!list.length) return;
  const big = list.slice().sort((a, b) => b.n - a.n)[0];
  /* many places at once: say how the page stood and what moved (a page that moved or grew, a scrollbar that came) */
  if (list.length > 10) note += await page.evaluate(placesMoved);
  out.push(`mid-motion (${what}, ${at}): ${text} at ${big.x},${big.y} ${big.w}x${big.h} (${await page.evaluate(nameAt, big)})${list.length > 1 ? ` and ${list.length - 1} more place${list.length > 2 ? 's' : ''}` : ''}${note}`);
}
/* the rails' widths: a rail snap names them at rest and held at 0%, so a report says whether the edge had already moved (a
   Firefox-only flake since 2026-12-13, 7 to 34px, never reproduced in Chromium) or something else changed at once */
/* and what its tree is doing, for a report that has to say why it showed at once (issue 227) */
const railTree = () => { const t = document.querySelector('.s4-nav-rail .s4-tree'); if (!t) return ''; const c = getComputedStyle(t), r = t.closest('.s4-nav-rail'); return `; tree ${c.display}, opacity ${c.opacity}, ${t.getAnimations().map((a) => `${a.transitionProperty || a.animationName || 'script'} ${a.playState}${a.pending ? ' pending' : ''} at ${Math.round(a.currentTime)}`).join(' and ') || 'no fade'}, rail ${r.hasAttribute('data-expanded') ? 'expanded' : 'collapsed'}${r.hasAttribute('data-s4-moving') ? ' moving' : ''}, ${(window.__s4mid || []).length} held`; };
const railWidths = () => [...document.querySelectorAll('.s4-nav-rail')].map((r) => { const i = r.querySelector('.s4-nav-rail-items'); return Math.round(r.getBoundingClientRect().width * 10) / 10 + (i && i.scrollHeight > i.clientHeight + 1 ? ` (items scroll ${i.scrollHeight}/${i.clientHeight})` : '') + (r.hasAttribute('data-s4-moving') ? ' moving' : '') + r.getAnimations().filter((a) => a.transitionProperty).map((a) => { const k = a.effect.getKeyframes(), p = a.transitionProperty.replace(/-([a-z])/g, (m, c) => c.toUpperCase()), v = (f) => (f && (f[p] || f.width || f.inlineSize)) || '?'; return ` ${a.transitionProperty} ${a.playState} at ${Math.round(a.currentTime || 0)}ms from ${v(k[0])} to ${v(k[k.length - 1])}`; }).join('') + ` (computed ${getComputedStyle(r).width})`; }).join('/');

/* the rail's rows (GitHub #20): where each shown destination stands in its rail, from the rail's top. A rail that expands or
   collapses moves its edge; a row that moves up or down at once, before the edge has moved (a section title that opens the
   moment the rail starts to expand) or once the edge has arrived (one that closes after a collapse), jumps. What changes
   the rows' places glides with the edge (decision 0072). Rows a label or a fade hides are not counted. */
function railRows() {
  const top = (e) => e.getBoundingClientRect().top - e.closest('.s4-nav-rail').getBoundingClientRect().top;
  window.__s4rows = new Map([...document.querySelectorAll('.s4-nav-rail .s4-nav-item')].filter((e) => e.getClientRects().length && (!e.checkVisibility || e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }))).map((e) => [e, top(e)]));
}
function railJumps() {
  const out = [];
  for (const [e, y] of window.__s4rows || []) {
    if (!e.isConnected || !e.getClientRects().length) continue;
    const d = e.getBoundingClientRect().top - e.closest('.s4-nav-rail').getBoundingClientRect().top - y;
    if (Math.abs(d) >= 2) out.push(`"${(e.getAttribute('aria-label') || e.textContent).trim().replace(/\s+/g, ' ').slice(0, 24)}" ${Math.round(Math.abs(d))}px ${d > 0 ? 'down' : 'up'}`);
  }
  return out;
}

const clock = (page, on) => page.evaluate((on) => { const q = window.__s4quiet; if (q && q.pass) q.pass(on); }, on).catch(() => {});
export async function midMotion(page, { moves = MOVES, glitches = true } = {}) {
  const out = [];
  const startY = await page.evaluate(() => scrollY);
  let pointer = null, opened = null, prevH = null;
  for (const m of moves) {
    opened = null;
    const steps = [['open'], [m.back]];
    let own = null;
    for (let [step] of steps) {
      if (step === 'own') step = own === 'again' ? 'again' : 'none';
      if (step === 'none') break;
      await clock(page, true); await clock(page, false);   /* between two motions what came due runs; during one, a page's log, clock or feed stands still (round 162) */
      let r, rest, A, rest0, fbA = null, sigA = '', pressed = null, railsA = '';
      const tipsSeen = [];
      try {
        /* the motion back presses the same thing again (a folder closed first is the one opened next) */
        const h = step === 'again' && opened ? opened : step === 'prev' ? prevH : await page.evaluateHandle(find, m.open), el = h && h.asElement();
        if (step === 'open') { opened = h; if (el && m.prev) prevH = await el.evaluateHandle((e, sel) => e.parentElement.querySelector(sel), m.prev); if (el && m.back === 'own') own = await el.getAttribute('data-s4-moves'); }
        if (!el && (step === 'open' || step === 'again' || step === 'prev')) break;
        rest = new Set((await page.evaluate(silentAudit)).broken);   /* broken at rest is the rest audit's to report */
        if (glitches) {
          /* the click scrolls what it presses into view: do it first, so the picture before is the page the click sees */
          if (step === 'open' || step === 'again' || step === 'prev') { await el.scrollIntoViewIfNeeded({ timeout: 3000 }); await quiet(page); }
          await page.evaluate(() => (document.fonts ? document.fonts.ready.then(() => 0) : 0));
          rest0 = await page.evaluate(shapes); A = await steady(page, tipsSeen, `${m.kind} ${step} before`); railsA = await page.evaluate(railWidths); fbA = await page.evaluate(focusBox); sigA = await page.evaluate(scrolls); await page.evaluate(placesBefore);
        }
        if (m.kind === 'rail') await page.evaluate(railRows);
        /* going back, the button that opened it says so at once (aria-expanded drops, its open look goes): that is the
           opener's own state, as the press is on the way in, not a snap (issue 143) */
        let opener = null;
        if (step !== 'open' && step !== 'again' && opened && opened.asElement()) { const ob = await opened.asElement().evaluate(ownBox).catch(() => null); if (ob) opener = { x: ob.x - 2, y: ob.y - 2, r: ob.x + ob.width + 2, b: ob.y + ob.height + 2 }; }
        await page.evaluate(listen);
        await page.evaluate(hold, false);   /* in place before the click, so every timer the motion sets can be held at its end */
        await page.evaluate(before);
        await page.evaluate(lines, 'before');
        pressed = opener;
        if (m.toggle && (step === 'open' || step === 'again')) await el.evaluate((e, a) => e.toggleAttribute(a), m.toggle);   /* nothing is pressed: the page does it (a FAB folding as the page scrolls) */
        else if (step === 'open' || step === 'again' || step === 'prev') { const bb = await el.boundingBox(), ob = await el.evaluate(ownBox); if (bb) { pointer = { x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 }; pressed = { x: ob.x - 2, y: ob.y - 2, r: ob.x + ob.width + 2, b: ob.y + ob.height + 2 }; } await el.click({ timeout: 3000 }); }
        else if (step === 'escape') await page.keyboard.press('Escape');
        else if (step === 'back') await page.evaluate(() => history.back());
        r = await page.evaluate(collect);
      } catch (e) { await page.evaluate(() => { window.__s4arm = false; }).catch(() => {}); break; }
      if (typeof process !== "undefined" && process.env.S4_MID_DEBUG) console.log(`    ${m.kind} ${step}: ${r.count} animations, ${Math.round(r.end)}ms`);
      const what = `${m.kind} ${m.words ? m.words[step === 'open' ? 0 : 1] : step === 'open' ? (m.kind === 'rail' ? 'expanding or collapsing' : 'opening') : (m.kind === 'rail' ? 'moving back' : 'closing')}`;
      const mid = [], r0 = r.count;
      let railEnd = false;
      let last = A, E = null, lastSig = sigA, fb0 = A ? fbA : null, Esig = '';
      /* a motion can come in halves (Switch: the old view leaves, then the new one comes in): each half is held and
         looked at in turn, and the next half is whatever starts within a few frames of the last one's end */
      for (let half = 0; r.count && half < 3; half++) {
        if (glitches) {
          await page.evaluate(seek, 0);
          const B = await steady(page, tipsSeen, `${m.kind} ${step} ${half} 0%`, 3), fb = await page.evaluate(focusBox), sig = await page.evaluate(scrolls), spoken = await page.evaluate(said);
          const swap = SWITCHES.test(m.kind) ? await page.evaluate(switched) : [];
          if (m.kind === 'rail' && typeof process !== 'undefined' && process.env.S4_MID_DEBUG) console.log(`    ${what} ${half}: rail widths ${railsA} at rest, ${await page.evaluate(railWidths)} held; ${blocks(last, B, { skip: [fb, fb0] }).map((x) => `${x.x},${x.y} ${x.w}x${x.h}`).join('; ') || 'no change'}${sig === lastSig ? '' : ' (scrolled)'}`);
          if (sig === lastSig) await report(page, out, what, half ? 'between its halves' : '0%', blocks(last, B, { skip: [fb, fb0, ...swap] }).filter((x) => !inside(x, fb) && !inside(x, fb0) && !(half === 0 && inside(x, pressed)) && !touches(x, tipsSeen) && !touches(x, spoken)), 'something changes at once, before the motion moves (snap)', m.kind === 'rail' ? ` [rail widths ${railsA} at rest, ${await page.evaluate(railWidths)} held${await page.evaluate(railTree)}]` : '');
        }
        if (m.kind === 'rail' && !half) { await page.evaluate(seek, 0); const j = await page.evaluate(railJumps); if (j.length) out.push(`mid-motion (${what}, 0%): the rail's rows jump at once, before its edge moves: ${j.join(', ')}; what moves them glides with the edge (row jump)`); }
        const switches = SWITCHES.test(m.kind) && !half;
        if (switches) { await page.evaluate(newWords, ['start']); for (const t of [0, 1, 100]) { await page.evaluate(seek, Math.min(t, r.end)); await page.evaluate(newWords, [String(t)]); } }
        for (const f of FRACTIONS) {
          const wide = await page.evaluate(seek, f * r.end);
          if (wide) out.push(`mid-motion (${what}, ${Math.round(f * 100)}%): ${wide}`);
          const q = await page.evaluate(silentAudit);
          for (const x of q.broken) if (!rest.has(x)) out.push(`mid-motion (${what}, ${Math.round(f * 100)}%): ${x}`);
          for (const x of await page.evaluate(emergeFrame, [pressed, FLOATING])) out.push(`mid-motion (${what}, ${Math.round(f * 100)}%): ${x}`);
          for (const x of await page.evaluate(switchFrame)) out.push(`mid-motion (${what}, ${Math.round(f * 100)}%): ${x}`);
          if (step !== 'open') for (const x of await page.evaluate(leaveFrame, FLOATING)) out.push(`mid-motion (${what}, ${Math.round(f * 100)}%): ${x}`);
          await page.evaluate(lines, 'mid');
          if (switches && f * r.end > 100) await page.evaluate(newWords, [String(f * r.end)]);
          if (glitches) { if (pointer) { await page.mouse.move(pointer.x + 1, pointer.y); await page.mouse.move(pointer.x, pointer.y); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r()))); } mid.push([f, await page.evaluate(shapes)]); }
        }
        /* the pointer is looked at again at the end too, so a hover that the motion brought under it (an opener sliding back
           under the pointer that pressed it) is in the end picture, not counted as late */
        await page.evaluate(hold, true); await page.evaluate(seek, r.end);   /* held first: the end the seek reaches is not heard before the picture */
        if (m.kind === 'rail') { await page.evaluate(railRows); railEnd = true; }
        for (const x of await page.evaluate(lines, 'end')) out.push(`mid-motion (${what}): ${x}`);
        if (m.place && step === 'open') for (const x of await page.evaluate(placeFrame)) out.push(`mid-motion (${what}, landed): ${x}`);
        if (!glitches) await page.evaluate(hold, false);
        if (glitches && pointer) { await page.mouse.move(pointer.x + 1, pointer.y); await page.mouse.move(pointer.x, pointer.y); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r()))); }
        if (glitches) { E = last = await shot(page, tipsSeen, `${m.kind} ${step} ${half} end`); await page.evaluate(hold, false);   /* held at its end: a transition held there has ended for the page and transitionend goes out, so what the page drops then would race this picture; the end events wait until it is taken and then go out as they came. The page's own timers still run, and what they drop is what this looks for (issue 143) */ Esig = lastSig = await page.evaluate(scrolls); fb0 = await page.evaluate(focusBox); }
        await page.evaluate(before);
        await page.evaluate(finish);
        r = await page.evaluate(collect, 4);
      }
      await page.evaluate(() => { window.__s4arm = false; });
      await page.evaluate(finish);
      /* until the page has done what it does at the motion's end (its timers, what they drop): what is late shows in the
         picture after, on any runner (issue #30; was a fixed 350ms) */
      await quiet(page);
      if (railEnd) { const j = await page.evaluate(railJumps); if (j.length) out.push(`mid-motion (${what}, after): the rail's rows jump once its edge has arrived: ${j.join(', ')}; what moves them glides with the edge (row jump)`); }
      if (SWITCHES.test(m.kind) && r0) { await page.evaluate(newWords, ['end', true]); for (const x of await page.evaluate(judgeWords, await page.evaluate(switchTravel))) out.push(`mid-motion (${what}): ${x}`); }
      if (glitches && E) {
        /* the pointer is still where it pressed: moved there again, so what is under it at rest is what is there now, not
           what was there while the motion was held (a browser looks again only when the pointer moves) */
        if (pointer) { await page.mouse.move(pointer.x + 1, pointer.y); await page.mouse.move(pointer.x, pointer.y); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r()))); }
        const rest1 = await page.evaluate(shapes), F = await steady(page, tipsSeen, `${m.kind} ${step} after`), fb = await page.evaluate(focusBox);
        const tp = tipsSeen.concat(await page.evaluate(tips));
        const spoken1 = await page.evaluate(said);
        if (Esig === await page.evaluate(scrolls)) await report(page, out, what, 'after', blocks(E, F, { skip: [fb, fb0] }).filter((x) => !inside(x, fb) && !inside(x, fb0) && !touches(x, tp) && !touches(x, spoken1)), 'something appears or disappears after the motion has ended (late)');
        const cut0 = new Set([...rest0.cut, ...rest1.cut]), shown0 = new Set([...rest0.shown, ...rest1.shown]);
        for (const [f, q] of mid) {
          for (const x of q.cut) if (!cut0.has(x)) out.push(`mid-motion (${what}, ${Math.round(f * 100)}%): ${x}; shrink it with the box so it stays round (shape)`);
          for (const x of q.shown) if (!shown0.has(x)) out.push(`mid-motion (${what}, ${Math.round(f * 100)}%): ${x} shows only while things move (affordance)`);
        }
      }
    }
  }
  await clock(page, true);
  await page.evaluate((y) => scrollTo(0, y), startY);
  return [...new Set(out)];
}
