/* Silent failures (decision 0065): mistakes that render without an error and pass every contrast check, but leave a page
   broken. Shared by the page checker (check.mjs) and the production suite (tests/suite.mjs). Each function runs inside
   the page (pass it to page.evaluate); none of them changes the page.
     knownClasses()   async: every s4- name the page's stylesheets and scripts know (Orion's and the app's own), kept on
                      window.__s4known for the audit below
     silentAudit()    { unknown: [...], broken: [...], container: [...], loud: [...], nav: [...], overfull: [...], reach: [...], select: [...], copy: [...], sharp: [...], shape: [...] }
       unknown        an s4- class nothing defines (a misremembered name such as .s4-card-content styles nothing)
       broken         a word split across lines, or a box one glyph wide (a column too narrow for its words: a table
                      that cannot stack, a FAB squeezed into a rail)
       container      a part outside the component it belongs to (a .s4-nav-item outside a nav bar or rail …)
       loud           a status drawn as a fill rather than a tint (more than 2:1 against the surface it sits on): a
                      status is a tint, and only the state that needs action now is warm (error, warning)
       nav            a nav bar highlight (icon over label) that is a circle, or that a corner of its label pokes out of
                      (round 0061), or a hover layer that is not the selected highlight's box (issue 81)
       clipped        a word cut at the edge of a box that clips (overflow hidden or clip), part shown and part gone, that no
                      ellipsis or line clamp truncates on purpose (round 143)
       overfull       a button, link, tab, chip or pagination control whose content is wider than its own box
                      (scrollWidth > clientWidth + 1) and is not clipped or scrolled on purpose: a ring or a forced-colors
                      outline drawn at the edge clips, and a hit area that is smaller than what it holds misleads (decision 0073)
       select         a collection that selects several (aria-multiselectable="true", a .s4-table with a select column, or
                      data-selectable) that Orion's selection model does not drive (no data-s4-multiselect, which only the
                      model writes): Shift+click, Shift with the arrows, Ctrl+A and Escape do nothing there (decision 0078).
                      A combobox's popup listbox is not one: focus stays in its field, typing and Enter pick
       squeezed       a pane of a split under 200 px wide with others beside it: splits inside splits (decision 0147)
       unreached      a view that fills the window with more in it than fits, and no part that scrolls (decision 0146)
     edgeAudit()      glass whose edge is not one even line (decision 0088): floating glass with a rim, a glow, a shade or a
                      line on only some sides; a docked bar with more than its one line on the content-facing edge
       icons          an icon at 24px or under that draws a piece of its one shape in the half tone (decision 0128), and a badge whose
                      number lands on what sits beside its icon (GitHub #38)
     ringAudit()      a focused table row whose ring is missing on a side, under a pinned cell or the scroll-edge cue (issue 113)
   Words that may truncate (decision 0058: the timeline label, top app bar title, title bar title, text field value and date
   value) never count as split: they stay on one line behind an ellipsis. */

export async function knownClasses() {
  const set = new Set();
  const add = (text) => { for (const m of String(text).matchAll(/s4-[a-z0-9]+(?:-[a-z0-9]+)*/g)) set.add(m[0]); };
  const walk = (rules) => { for (const r of rules) { if (r.selectorText) add(r.selectorText); if (r.cssRules) walk(r.cssRules); if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch (e) { /* elsewhere */ } } } };   /* @import rules hold their sheet */
  for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch (e) { /* a stylesheet from another origin */ } }
  for (const s of document.scripts) {
    if (!s.src) { add(s.textContent); continue; }
    try { add(await (await fetch(s.src)).text()); } catch (e) { /* not reachable: its classes count as unknown */ }
  }
  window.__s4known = [...set];
  return set.size;
}

export function silentAudit() {
  const out = { unknown: [], broken: [], clipped: [], container: [], loud: [], nav: [], overfull: [], reach: [], select: [], copy: [], sharp: [], shape: [], chip: [], rows: [], icons: [], unreached: [], squeezed: [] };
  /* a view that fills the window (data-fill-view, decision 0146) does not scroll as a page: what is taller than it cannot be reached */
  document.querySelectorAll('.s4-content > [data-fill-view]').forEach((v) => {
    const body = v.closest('.s4-app-body'); if (!body || !v.getClientRects().length || getComputedStyle(body).overflowY !== 'hidden') return;
    const past = v.scrollHeight - v.clientHeight; if (past > 1) out.unreached.push(`${past}px of ${v.getAttribute('aria-label') ? `"${v.getAttribute('aria-label')}"` : 'the view'} are below the window and nothing scrolls to them`);
  });
  /* panes side by side that squeeze one of them (decision 0147): a split in a split has no room of its own to keep */
  document.querySelectorAll('.s4-split > .s4-split-pane').forEach((v) => {
    const split = v.parentElement, w = v.getBoundingClientRect().width, c = getComputedStyle(v);
    if (w >= 200 || !v.getClientRects().length || c.visibility === 'hidden' || split.hasAttribute('data-collapsed') || !split.getBoundingClientRect().height) return;
    if ([...split.children].some((x) => x !== v && x.matches('.s4-split-pane') && x.getClientRects().length && Math.abs(x.getBoundingClientRect().left - v.getBoundingClientRect().left) > 1)) out.squeezed.push(`the pane "${v.getAttribute('aria-label') || v.textContent.trim().slice(0, 30)}" is ${Math.round(w)} px wide`);
  });
  const TRUNCATES = '.s4-timeline-label, .s4-app-bar-title, .s4-app-bar-collapsed-title, .s4-titlebar-title, .s4-date-picker-value';   /* the five places of decision 0058 (a doc tab's label, the sixth, 0062, ends in an ellipsis on one line and is never split) */
  const known = new Set(window.__s4known || []);
  const skip = (e) => !!e.closest('[data-s4-skip], iframe, template, pre, code, .s4-code, svg, [hidden], [inert], [aria-hidden="true"], .s4-visually-hidden');
  const shown = (e) => { const r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return false; return e.checkVisibility ? e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : getComputedStyle(e).visibility !== 'hidden'; };
  const path = (e) => { const bits = []; for (let n = e; n && n !== document.body && bits.length < 3; n = n.parentElement) { let s = n.tagName.toLowerCase(); if (n.id) s += '#' + n.id; else if (n.classList.length) s += '.' + [...n.classList].slice(0, 2).join('.'); bits.unshift(s); } return bits.join(' > '); };
  /* a moving window (decision 0126: the sliding highlights since 2.3): what shows is where its squares overlap, its fill is
     on s4-w3, its copies in s4-w4; an older highlight is its own box, fill and copies */
  const winBox = (e) => { const r = e.getBoundingClientRect(); if (!e.classList.contains('s4-win')) return r; let l = r.left, t = r.top, R = r.right, B = r.bottom; for (const n of e.querySelectorAll('s4-w1, s4-w2, s4-w3')) { const q = n.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); } return new DOMRect(l, t, R - l, B - t); };
  const winFill = (e) => e.querySelector(':scope > s4-w1 > s4-w2 > s4-w3') || e;
  const winCopies = (e) => e.querySelector(':scope s4-w4') || e.firstElementChild;

  /* a button's hover, focus and press layer with a square corner (issue 118, decisions 0025 and 0043): things you click are
     round, so their state layer (::before) is too, even where the fill is joined to a neighbour (a fused multi-select
     option in the Ink Track). Read at rest: the layer's corners are computed whether or not it shows. */
  for (const el of document.querySelectorAll('.s4-button, .s4-icon-button, .s4-chip, .s4-fab')) {
    if (skip(el) || !shown(el)) continue;
    /* never sharp (decisions 0023, 0024, 0052): a control whose own corners are all 0 (round 127: a custom-property cycle in
       button.css made a square button and a pressed toggle 0px, and the layer check below saw nothing wrong: all four agree) */
    const cs = getComputedStyle(el), own = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'].map((k) => parseFloat(cs[k]) || 0);
    if (Math.max(...own) < 0.5) { out.sharp.push(`${path(el)} ("${(el.getAttribute('aria-label') || el.textContent).trim().replace(/\s+/g, ' ').slice(0, 20)}") has sharp corners (0px): a control is round or square-ish, never sharp (decisions 0023, 0024, 0052)`); continue; }
    const b = getComputedStyle(el, '::before');
    if (b.content === 'none' || b.display === 'none') continue;
    const corners = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'].map((k) => parseFloat(b[k]) || 0);
    if (Math.max(...corners) > 0.5 && Math.min(...corners) < 0.5) out.sharp.push(`the hover and press layer of ${path(el)} ("${(el.getAttribute('aria-label') || el.textContent).trim().replace(/\s+/g, ' ').slice(0, 20)}") has a square corner (${corners.map((c) => Math.round(c)).join(' ')}px)`);
  }

  /* a checkbox is a rounded square and only a radio is round (GitHub #8): a box whose corner reaches 40% of its size reads
     as a radio, and one with a corner under 1px is sharp. Measured on its layout size (a table's quiet dot is scaled). */
  for (const el of document.querySelectorAll('.s4-checkbox-box')) {
    if (skip(el) || !el.offsetWidth) continue;
    const cs = getComputedStyle(el), size = Math.min(el.offsetWidth, el.offsetHeight);
    const r = Math.min(...['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'].map((k) => parseFloat(cs[k]) || 0));
    const at = path(el.closest('.s4-checkbox') || el), name = ((el.closest('.s4-checkbox') || el).textContent || '').trim().replace(/\s+/g, ' ').slice(0, 20) || (el.parentElement.querySelector('input') || el).getAttribute('aria-label') || '';
    if (r >= size * 0.4) out.shape.push(`the checkbox ${at}${name ? ` ("${name}")` : ''} is drawn round (corner ${Math.round(r)}px on a ${Math.round(size)}px box): a checkbox is a rounded square, only a radio is round`);
    else if (r < 1) out.shape.push(`the checkbox ${at}${name ? ` ("${name}")` : ''} has sharp corners (${r}px): a checkbox is a rounded square, never sharp`);
  }

  /* nothing is outlined (decision 0023): a button or link of Orion's showing the browser's own outset, inset, groove or ridge
     border (a <button> with no border reset) draws a thick outline. */
  for (const el of document.querySelectorAll('button[class*="s4-"], a[class*="s4-"]')) {
    if (skip(el) || !shown(el)) continue;
    const cs = getComputedStyle(el);
    const bad = ['Top', 'Right', 'Bottom', 'Left'].find((k) => /^(outset|inset|groove|ridge)$/.test(cs['border' + k + 'Style']) && parseFloat(cs['border' + k + 'Width']) > 0);
    if (bad) out.shape.push(`${path(el)} ("${(el.getAttribute('aria-label') || el.textContent).trim().replace(/\s+/g, ' ').slice(0, 20)}") draws the browser's own ${cs['border' + bad + 'Style']} border (${cs['border' + bad + 'Width']}): nothing is outlined, reset the border`);
  }

  /* no novelty shapes (decision 0101): Orion's shapes are rounded rectangles and circles; a polygon, path() or shape() clip,
     or a mask-image drawing a cookie, flower or blob on an element of Orion's, is a novelty shape; Orion leaves them behind.
     Rectangular inset() clips and the check mark masks are fine. */
  for (const el of document.querySelectorAll('[class*="s4-"]')) {
    if (skip(el) || !shown(el)) continue;
    const cs = getComputedStyle(el), cp = cs.clipPath || '', m = cs.maskImage || cs.webkitMaskImage || '';
    if (/^(polygon|path|shape|circle|ellipse)\(/.test(cp)) out.shape.push(`${path(el)} is clipped to a ${cp.split('(')[0]}(): Orion draws rounded rectangles and circles with border-radius, never a novelty shape (decision 0101)`);
    else if (/url\(/.test(m) && /\/s4-(shape|badge|avatar|card|button|fab|chip)/.test(el.className) && el.getBoundingClientRect().width > 24) out.shape.push(`${path(el)} is masked to a drawn shape: Orion draws rounded rectangles and circles with border-radius, never a novelty shape (decision 0101)`);
  }

  /* unknown s4- classes */
  if (known.size) {
    const seen = new Set();
    for (const el of document.querySelectorAll('[class*="s4-"]')) {
      if (el.closest('[data-s4-skip], iframe, template, pre, code')) continue;
      for (const c of el.classList) {
        if (!c.startsWith('s4-') || known.has(c) || seen.has(c)) continue;
        seen.add(c);
        out.unknown.push(`.${c} on ${path(el)}`);
      }
    }
  }

  /* words and figures split across lines ("+$11,5" over "20", decision 0144), boxes one glyph wide */
  const range = document.createRange(), flagged = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => /[A-Za-z]{4}|\d[\d.,]*\d/.test(n.nodeValue) ? 1 : 2 });
  let words = 0;
  const dropCap = (el, t) => { for (let n = el; n && n !== document.body; n = n.parentElement) {   /* ::first-letter of the block whose first words these are */
    if (getComputedStyle(n).display !== 'inline') { if (!n.textContent.trimStart().startsWith(t.nodeValue.trimStart())) return false; const f = getComputedStyle(n, '::first-letter'); return f.float !== 'none' || (f.initialLetter && f.initialLetter !== 'normal') || parseFloat(f.fontSize) > parseFloat(getComputedStyle(n).fontSize) * 1.5; }
  } return false; };
  for (let t; (t = walker.nextNode()) && words < 6000;) {
    const el = t.parentElement;
    if (!el || flagged.has(el) || skip(el) || !shown(el) || el.closest(TRUNCATES)) continue;
    const cs = getComputedStyle(el);
    if (cs.hyphens === 'auto' || /^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(el.tagName)) continue;
    for (const m of t.nodeValue.matchAll(/(?<![\w.,])[+−-]?[$£€¥]?\d[\d.,]{1,12}\d%?(?![\w])|[A-Za-z]{4,14}/g)) {
      words++;
      /* a drop cap is a box of its own beside its word, not a word split: the rest of the word is judged */
      const drop = !t.nodeValue.slice(0, m.index).trim() && dropCap(el, t) ? 1 : 0;
      range.setStart(t, m.index + drop); range.setEnd(t, m.index + m[0].length);
      const tops = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top / 3)));
      if (tops.size > 1) { flagged.add(el); out.broken.push(`"${m[0]}" breaks across lines in ${path(el)} (${Math.round(el.getBoundingClientRect().width)}px wide)`); break; }
    }
  }

  /* a box one glyph wide (or none): a block that holds real words but is narrower than 1.2 of its own letters, so its text
     stacks one letter or word per line, or is gone (a FAB put straight in a rail instead of the rail's header, a column
     too narrow for its label). A box that is hidden, faded out or clipped away on purpose is not counted. */
  const ownWords = (e) => { for (const n of e.childNodes) if (n.nodeType === 3 && /[A-Za-z]{3}/.test(n.nodeValue)) return true; return false; };
  let narrow = 0;
  for (const el of document.body.querySelectorAll('*')) {
    if (narrow >= 8 || !ownWords(el) || flagged.has(el) || skip(el) || /^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE)$/.test(el.tagName)) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.display === 'inline' || cs.display === 'contents') continue;
    if (!(el.checkVisibility ? el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : cs.visibility !== 'hidden')) continue;
    const r = el.getBoundingClientRect(), fs = parseFloat(cs.fontSize) || 16;
    const lh = parseFloat(cs.lineHeight) || fs * 1.3, cw = Math.max(0, r.width - ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'].reduce((a, k) => a + (parseFloat(cs[k]) || 0), 0));   /* the room the words have */
    if (cw >= fs * 1.2 || (cw < 2 && /hidden|clip/.test(cs.overflow))) continue;   /* clipped away on purpose */
    if (cw >= 2 && r.height < lh * 1.8) continue;   /* one line in a small box (a letter badge) is not a stack of letters */
    if (cs.clipPath !== 'none' || (cs.position === 'absolute' || cs.position === 'fixed') || (r.width <= 1.5 && r.height <= 1.5)) continue;   /* visually hidden on purpose: the name stays for screen readers */
    if (el.closest('[aria-expanded="false"], [data-collapsed], [data-s4-collapsed]') && cs.overflow !== 'visible') continue;
    narrow++; flagged.add(el);
    out.broken.push(`"${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 24)}" is squeezed into a box ${Math.round(cw)}px wide, one glyph, in ${path(el)}`);
  }

  /* the box around what a control holds: its text runs and child boxes, leaving out anything hidden on purpose (visually
     hidden labels, clipped or zero-size parts, out-of-flow decoration such as a drawing hung off the box, the ::after hit area,
     which is not an element) */
  const contentBox = (root) => {
    let L = Infinity, R = -Infinity, T = Infinity, B = -Infinity;
    const take = (r) => { if (r.width > 0 || r.height > 0) { L = Math.min(L, r.left); R = Math.max(R, r.right); T = Math.min(T, r.top); B = Math.max(B, r.bottom); } };
    const rg = document.createRange();
    const walk = (n) => {
      for (const k of n.childNodes) {
        if (k.nodeType === 3) { if (!k.nodeValue.trim()) continue; rg.selectNodeContents(k); for (const r of rg.getClientRects()) take(r); }
        else if (k.nodeType === 1) {
          const cs = getComputedStyle(k), r = k.getBoundingClientRect();
          if (cs.display === 'none' || cs.visibility === 'hidden' || (cs.clipPath !== 'none') || (cs.position === 'absolute' || cs.position === 'fixed') || (r.width <= 1.5 && r.height <= 1.5) || +cs.opacity === 0) continue;
          if (cs.display === 'contents' || k.matches('svg *')) { walk(k); continue; }
          take(r);
        }
      }
    };
    walk(root);
    return L === Infinity ? null : { left: L, right: R, top: T, bottom: B, width: R - L, height: B - T };
  };
  /* a control whose content is wider than its box (decision 0073): the box is what draws the state layer, the ring and the
     forced-colors outline, and what a finger hits, so what it holds must fit inside it. A control that clips or scrolls
     its content on purpose (overflow other than visible) is a different thing and not counted. */
  let wide = 0;
  for (const el of document.body.querySelectorAll('button, a[href], [role="button"], [role="tab"], [role="menuitem"], [role="option"], .s4-button, .s4-icon-button, .s4-chip, .s4-page, .s4-fab, .s4-segment, .s4-month-day, summary')) {
    if (wide >= 8 || skip(el) || !shown(el) || flagged.has(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'inline' || cs.display === 'contents' || cs.overflowX !== 'visible' || cs.position === 'fixed') continue;
    if (el.closest('[aria-expanded="false"], [data-collapsed], [data-s4-collapsed]') && el.matches('.s4-fab, [data-collapsed]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 8) continue;
    /* what the control holds, measured by its content's own boxes and text runs (a Range over its children). Its ::after hit area
       (the 48px touch target) is a pseudo-element and not content, so it is not counted, and scrollWidth would count it. */
    const c = contentBox(el);
    if (!c) continue;
    const tol = 1;
    const side = c.left < r.left - tol ? 'start' : c.right > r.right + tol ? 'end' : '';
    if (side) { wide++; out.overfull.push(`${path(el)} holds ${Math.round(c.width)}px of content in a ${Math.round(r.width)}px box, ${Math.round(Math.max(r.left - c.left, c.right - r.right))}px past its ${side} edge ("${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 20)}")`); }
  }

  /* words cut by a box that clips (round 143): a box with overflow hidden or clip that cuts a word at its edge, part shown and
     part gone (a long word in a small cover whose column grew past it, lines that run out of a box of fixed height). The
     overflow lint above cannot see it: the page does not scroll and the box keeps its size. Words wholly outside the box are
     hidden on purpose (a collapsed part, a rolling number's other digits) and are not counted; so are truncation on purpose
     (an ellipsis, a line clamp, the places of decision 0058), a box two pixels or smaller (a visually hidden name), the
     moving highlights' copies of their labels (decisions 0114, 0126) and anything a scroller holds (it can be scrolled to).
     Words read here are what shows, so text hidden from screen readers (aria-hidden decoration) is read too. */
  const clipSkip = (e) => !!e.closest('[data-s4-skip], iframe, template, pre, code, svg, [hidden], [inert], .s4-visually-hidden, .s4-win, .s4-button-group-ink, .s4-tabs-indicator, .s4-nav-pill, [aria-expanded="false"], [data-collapsed], [data-s4-collapsed]') || /^S4-W\d$/.test(e.tagName) || !!e.closest('s4-w1, s4-w2, s4-w3, s4-w4');
  const clippers = new Map();   /* element -> the boxes that clip it, nearest first, up to the first scroller */
  const clipsOf = (el) => {
    if (clippers.has(el)) return clippers.get(el);
    const list = [];
    for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      const s = getComputedStyle(n), x = /hidden|clip/.test(s.overflowX), y = /hidden|clip/.test(s.overflowY);
      if (/auto|scroll/.test(s.overflowX + s.overflowY)) break;
      if (x || y) list.push({ n, s, x, y });
      if (s.position === 'fixed') break;
    }
    clippers.set(el, list); return list;
  };
  const cutRange = document.createRange(), cutSeen = new Set();
  const cutWalker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => /[\p{L}\p{N}]{2}/u.test(n.nodeValue) ? 1 : 2 });
  let cutWords = 0;
  for (let t; (t = cutWalker.nextNode()) && cutWords < 8000 && out.clipped.length < 8;) {
    const el = t.parentElement;
    if (!el || cutSeen.has(el) || clipSkip(el) || el.closest(TRUNCATES) || /^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE)$/.test(el.tagName)) continue;
    const list = clipsOf(el); if (!list.length) continue;
    if (!(el.checkVisibility ? el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : getComputedStyle(el).visibility !== 'hidden')) continue;
    /* truncation on purpose between the words and the box that clips them: an ellipsis or a line clamp */
    const boxes = [];
    for (const c of list) {
      let onPurpose = false;
      for (let n = el; n; n = n.parentElement) { const s = n === c.n ? c.s : getComputedStyle(n); if (s.textOverflow === 'ellipsis' || (s.webkitLineClamp && s.webkitLineClamp !== 'none') || (s.lineClamp && s.lineClamp !== 'none')) { onPurpose = true; break; } if (n === c.n) break; }
      if (onPurpose) break;   /* what the clamp or ellipsis box shows is what is meant to show */
      const r = c.n.getBoundingClientRect(), s = c.s;
      if (r.width <= 2 || r.height <= 2 || s.clipPath !== 'none') { boxes.length = 0; break; }
      const bl = parseFloat(s.borderLeftWidth) || 0, br = parseFloat(s.borderRightWidth) || 0, bt = parseFloat(s.borderTopWidth) || 0, bb = parseFloat(s.borderBottomWidth) || 0;
      boxes.push({ c, L: r.left + bl, R: r.right - br, T: r.top + bt, B: r.bottom - bb });
    }
    if (!boxes.length) continue;
    for (const m of t.nodeValue.matchAll(/[\p{L}\p{N}][\p{L}\p{N}’'-]*/gu)) {
      if (m[0].length < 2) continue;
      cutWords++;
      cutRange.setStart(t, m.index); cutRange.setEnd(t, m.index + m[0].length);
      let hit = null;
      for (const q of cutRange.getClientRects()) {
        if (q.width < 1 || q.height < 1) continue;
        for (const b of boxes) {
          const inX = Math.min(q.right, b.R) - Math.max(q.left, b.L), inY = Math.min(q.bottom, b.B) - Math.max(q.top, b.T);
          if (inX <= 0 || inY <= 0) continue;   /* wholly outside this box: hidden on purpose */
          if (b.c.x && inX < q.width - 1.5) hit = { b, side: q.left < b.L ? 'start' : 'end', px: Math.round(q.width - inX), w: q };
          else if (b.c.y && (q.height - inY) > q.height * 0.4) hit = { b, side: q.top < b.T ? 'top' : 'bottom', px: Math.round(q.height - inY), w: q };
          if (hit) break;
        }
        if (hit) break;
      }
      if (hit) {
        cutSeen.add(el);
        out.clipped.push(`"${m[0]}" is cut ${hit.px}px at the ${hit.side} edge of ${path(hit.b.c.n)} (overflow: ${hit.b.c.x ? hit.b.c.s.overflowX : hit.b.c.s.overflowY}; ${Math.round(hit.b.R - hit.b.L)}x${Math.round(hit.b.B - hit.b.T)}px)`);
        break;
      }
    }
  }

  /* decision 0076: what the pointer can do, the keyboard can too, and a handle is hit where it is drawn. A swipe row's first action
     must be able to take focus (a hidden or inert strip is no keyboard path); a column grip must be the element under its own
     middle and quarter points (a grip under the next header cannot be grabbed at the border). */
  for (const row of document.querySelectorAll('[data-swipe]')) {
    const b = row.querySelector(':scope > .s4-swipe-actions button, :scope > .s4-swipe-actions a[href]');
    if (!b || skip(row) || !row.getClientRects().length) continue;
    /* asked without moving focus where the browser can say (focusing it would open and close the row, a motion of the
       checker's own that the mid-motion pictures then caught, and would leave focus on <body>) */
    let can;
    if (b.checkVisibility) can = b.checkVisibility({ visibilityProperty: true }) && !b.closest('[inert]') && !b.disabled;
    else { const had = document.activeElement; b.focus({ preventScroll: true }); can = document.activeElement === b; b.blur(); if (had && had.focus) had.focus({ preventScroll: true }); }
    if (!can) out.reach.push(`${path(b)}: a swipe action that cannot take focus (visibility: hidden or display: none until swiped): there is no keyboard path to it`);
  }
  for (const g of document.querySelectorAll('.s4-table-grip')) {
    if (skip(g)) continue;
    /* a wide table scrolls inside its wrap: bring the grip to the middle of the wrap first (a grip scrolled under a pinned column is
       reachable by scrolling, not covered), then put the scroll back */
    const wrap = g.closest('.s4-table-wrap'), was = wrap ? wrap.scrollLeft : 0;
    if (wrap && wrap.scrollWidth > wrap.clientWidth) { const a = g.getBoundingClientRect(), w = wrap.getBoundingClientRect(); wrap.scrollLeft += (a.left + a.width / 2) - (w.left + w.width / 2); }
    const r = g.getBoundingClientRect(); if (!r.width || !r.height) { if (wrap) wrap.scrollLeft = was; continue; }
    for (const f of [0.5, 0.25, 0.75]) {
      const x = r.left + r.width * f, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
      const t = document.elementFromPoint(x, y);
      if (t !== g && !g.contains(t)) { out.reach.push(`${path(g)}: the column grip is covered at ${Math.round(f * 100)}% of its width by ${t ? path(t) : 'nothing'}, so the border cannot be grabbed`); break; }
    }
    if (wrap) wrap.scrollLeft = was;
  }

  /* selecting several (decision 0078): every collection that selects several is driven by the one selection model */
  for (const c of document.querySelectorAll('[aria-multiselectable="true"], table.s4-table, [data-selectable]')) {
    if (c.matches('table.s4-table') && !c.querySelector('thead [data-check]')) continue;
    /* a combobox's popup listbox is the combobox pattern: focus stays in the field, typing and Enter pick (decision 0049) */
    if (c.closest('.s4-combobox-menu') || (c.id && document.querySelector(`[role="combobox"][aria-controls="${c.id}"]`))) continue;
    if (skip(c) || c.hasAttribute('data-s4-multiselect')) continue;
    out.select.push(`${path(c)}: a collection that selects several that Orion's selection model does not drive, so Shift+click, Shift with the arrows, Ctrl+A and Escape do nothing there (build it from S4.table, a .s4-table with a select column, a .s4-list listbox, a .s4-tree or data-selectable, on the app bundle)`);
  }

  /* a copy box (decision 0099) is one real button that names what it copies: a <button> (Enter, Space and a tap copy it),
     with a value to copy and an accessible name; never a div, a link or a box with nothing in it */
  for (const b of document.querySelectorAll('.s4-copy')) {
    if (skip(b)) continue;
    const name = (b.getAttribute('aria-label') || '').trim() || (b.getAttribute('aria-labelledby') ? 'x' : '') || (b.innerText || b.textContent || '').replace(/\bCopy\b/, '').trim();
    const value = b.hasAttribute('data-copy-value') || ((b.querySelector('.s4-copy-value') || {}).textContent || '').trim() || b.hasAttribute('data-generate');
    if (b.tagName !== 'BUTTON') out.copy.push(`${path(b)}: a copy box that is a <${b.tagName.toLowerCase()}>, not a <button>, so the keyboard cannot copy it (the whole box is one button)`);
    else if (!value) out.copy.push(`${path(b)}: a copy box with no value (.s4-copy-value or data-copy-value)`);
    else if (!name) out.copy.push(`${path(b)}: a copy box with no accessible name (a .s4-copy-label, its value, or aria-label)`);
  }

  /* the nav bar's highlight (round 0061): where the icon sits over the label it holds both, so it is a rounded rectangle
     that contains the label's box, corners included; never a circle (a corner of half its height on a box about as wide
     as it is tall) that the label pokes out of */
  for (const pill of document.querySelectorAll('.s4-nav-bar > .s4-nav-pill')) {
    const bar = pill.parentElement, cur = bar.querySelector('.s4-nav-item[aria-current]:not([aria-current="false"])');
    const lab = cur && cur.querySelector('.s4-nav-label');
    if (!lab || skip(bar) || !shown(pill) || !shown(lab) || getComputedStyle(cur).flexDirection !== 'column') continue;
    const p = winBox(pill), l = lab.getBoundingClientRect(), rad = Math.min(parseFloat(getComputedStyle(pill).borderTopLeftRadius) || 0, p.width / 2, p.height / 2);
    const name = `"${lab.textContent.trim().slice(0, 20)}"`;
    if (rad > Math.min(p.width, p.height) * 0.3 + 0.5) out.nav.push(`the nav bar's highlight on ${name} is a circle, not a rounded rectangle (corner ${Math.round(rad)}px on a ${Math.round(p.width)}x${Math.round(p.height)} box) in ${path(bar)}`);
    const t = 0.5, inside = (x, y) => {
      if (x < p.left - t || x > p.right + t || y < p.top - t || y > p.bottom + t) return false;
      const cx = Math.min(Math.max(x, p.left + rad), p.right - rad), cy = Math.min(Math.max(y, p.top + rad), p.bottom - rad);
      return Math.hypot(x - cx, y - cy) <= rad + t;
    };
    if (![[l.left, l.top], [l.right, l.top], [l.left, l.bottom], [l.right, l.bottom]].every(([x, y]) => inside(x, y))) out.nav.push(`the label ${name} sticks out of the nav bar's highlight (label ${Math.round(l.width)}x${Math.round(l.height)}, highlight ${Math.round(p.width)}x${Math.round(p.height)}, corner ${Math.round(rad)}px) in ${path(bar)}`);
  }

  /* the state layer of a tab is the selected highlight's box (issue 81, decision 0073): hover, focus and press fill the same
     rectangle the sliding highlight fills, never the icon alone. Read from the layer's computed box, so no pointer is needed. */
  for (const pill of document.querySelectorAll('.s4-nav-bar > .s4-nav-pill, .s4-nav-rail-items > .s4-nav-pill')) {
    const box = pill.parentElement, cur = box.querySelector('.s4-nav-item[aria-current]:not([aria-current="false"])');
    if (!cur || skip(box) || !shown(pill) || !shown(cur)) continue;
    const name = `"${(cur.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 20)}"`;
    const chip = getComputedStyle(cur.querySelector('.s4-nav-indicator') || cur, '::before');
    if (cur.querySelector('.s4-nav-indicator') && chip.content !== 'none' && chip.display !== 'none' && getComputedStyle(cur.querySelector('.s4-nav-indicator')).display !== 'contents')
      out.nav.push(`the state layer of ${name} is the icon's own chip (${chip.width} by ${chip.height}), not the highlight's box in ${path(box)} (issue 81)`);
    const cs = getComputedStyle(cur, '::before');
    if (cs.content === 'none' || cs.position !== 'absolute') { out.nav.push(`the tab ${name} has no state layer on the highlight's box in ${path(box)} (issue 81)`); continue; }
    const ir = cur.getBoundingClientRect(), p = winBox(pill);
    const L = ir.left + cur.clientLeft + parseFloat(cs.left), T = ir.top + cur.clientTop + parseFloat(cs.top), W = parseFloat(cs.width), H = parseFloat(cs.height);
    const d = Math.max(Math.abs(L - p.left), Math.abs(T - p.top), Math.abs(W - p.width), Math.abs(H - p.height));
    if (!(d <= 1)) out.nav.push(`the hover layer of ${name} is ${Math.round(W)}x${Math.round(H)} at ${Math.round(L - p.left)},${Math.round(T - p.top)} from the selected highlight (${Math.round(p.width)}x${Math.round(p.height)}); it must be the same box within 1px in ${path(box)} (issue 81)`);
  }

  /* parts outside the component they belong to */
  const NEED = [
    ['.s4-nav-item', '.s4-nav-bar, .s4-nav-rail', 'a navigation bar or rail'],
    ['.s4-tab', '.s4-tabs', '.s4-tabs'],
    ['.s4-menu-item', '.s4-menu', 'a .s4-menu'],
    ['.s4-lane', '.s4-board', 'a .s4-board'],
    ['.s4-split-pane', '.s4-split', 'a .s4-split'],
    ['.s4-list-content, .s4-list-headline', '.s4-list-item, .s4-list, .s4-tree, .s4-palette', 'a .s4-list-item'],
    ['.s4-card-title, .s4-card-media, .s4-card-actions, .s4-card-body', '.s4-card', 'a .s4-card'],
    ['.s4-stat-value', '.s4-stat', 'a .s4-stat'],
    ['.s4-meter-track', '.s4-meter', 'a .s4-meter'],
    ['.s4-step', '.s4-stepper', 'a .s4-stepper'],
    ['.s4-accordion-item', '.s4-accordion', 'an .s4-accordion'],
    ['.s4-app-bar-title', '.s4-top-app-bar, .s4-titlebar, .s4-app-bar, .s4-toolbar', 'a .s4-top-app-bar'],
  ];
  for (const [what, inside, name] of NEED) {
    for (const el of document.querySelectorAll(what)) {
      if (el.closest('[data-s4-skip], iframe, template') || el.closest(inside)) continue;
      out.container.push(`${path(el)} is outside ${name}`);
      if (out.container.length > 12) break;
    }
  }
  /* statuses are tints: a status more than 2:1 from the surface under it reads as a filled button, louder than the
     thing it describes (decision 0065) */
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { if (!c || c === 'transparent' || c === 'rgba(0, 0, 0, 0)') return null; cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return d[3] ? [d[0], d[1], d[2], d[3] / 255] : null; };
  const over = (top, bot) => [0, 1, 2].map((i) => top[i] * top[3] + bot[i] * (1 - top[3])).concat(1);
  const lum = (c) => { const v = c.slice(0, 3).map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  /* OKLCH chroma of an sRGB color (0 for white, black and grays; a seeded accent's tones are about 0.04 and up) */
  const okChroma = (c) => { const [r, g, b] = c.slice(0, 3).map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
    const l = Math.cbrt(0.4122214708 * r + 0.5363026654 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), q = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return Math.hypot(1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * q, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * q); };
  const seenText = new Set();
  for (const st of document.querySelectorAll('.s4-status')) {
    if (skip(st) || !shown(st)) continue;
    const own = rgba(getComputedStyle(st).backgroundColor); if (!own) continue;
    const layers = []; let glass = false;
    for (let n = st.parentElement; n; n = n.parentElement) {
      const cs = getComputedStyle(n), bf = cs.backdropFilter || cs.webkitBackdropFilter;
      if (bf && bf !== 'none') { glass = true; break; }
      const bg = rgba(cs.backgroundColor); if (bg) { layers.push(bg); if (bg[3] >= 1) break; }
    }
    if (glass) continue;
    let base = [255, 255, 255, 1]; for (let i = layers.length - 1; i >= 0; i--) base = over(layers[i], base);
    const r = ratio(over(own, base), base), text = st.textContent.trim().slice(0, 30);
    if (r > 2 && !seenText.has(text)) { seenText.add(text); out.loud.push(`status "${text}" is a fill (${r.toFixed(1)}:1 against its surface) in ${path(st)}`); }
  }
  /* a chip is a filled shape: its fill must stand off the surface it sits on (at least 1.1:1, as the plain chip does on a page and
     on a card), or it reads as bare words with no chip (round 0104: an elevated chip was the card's own color, 1.00:1) */
  for (const ch of document.querySelectorAll('.s4-chip')) {
    if (skip(ch) || !shown(ch) || ch.matches(':disabled, [aria-disabled="true"]')) continue;
    const cs = getComputedStyle(ch), own = rgba(cs.backgroundColor); if (!own) continue;
    const layers = []; let glass = false;
    for (let n = ch.parentElement; n; n = n.parentElement) {
      const c2 = getComputedStyle(n), bf = c2.backdropFilter || c2.webkitBackdropFilter;
      if (bf && bf !== 'none') { glass = true; break; }
      const bg = rgba(c2.backgroundColor); if (bg) { layers.push(bg); if (bg[3] >= 1) break; }
    }
    if (glass) continue;
    let base = [255, 255, 255, 1]; for (let i = layers.length - 1; i >= 0; i--) base = over(layers[i], base);
    const r = ratio(over(own, base), base);
    if (r < 1.1) out.chip.push(`chip "${ch.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)}" is the same color as the surface under it (${r.toFixed(2)}:1, at least 1.1:1) in ${path(ch)}`);
  }
  /* in one set, a selected chip's fill must be at least 3:1 from an unselected chip's, so what is selected reads at a glance
     (owner, 2026-12-16: selected and unselected chips looked the same) */
  for (const set of document.querySelectorAll('.s4-chip-set, .s4-filter-views')) {
    const fills = (sel) => [...set.querySelectorAll('.s4-chip' + sel)].filter((c) => shown(c) && !skip(c) && !c.matches(':disabled, [aria-disabled="true"]')).map((c) => ({ c, bg: rgba(getComputedStyle(c).backgroundColor) })).filter((x) => x.bg && x.bg[3] >= 1);
    const on = fills('[aria-pressed="true"]'), off = fills('[aria-pressed="false"]');
    if (on.length && off.length) { const r = ratio(on[0].bg, off[0].bg); if (r < 3) out.chip.push(`the selected chip "${on[0].c.textContent.trim().slice(0, 30)}" is only ${r.toFixed(2)}:1 from an unselected one (at least 3:1, so what is selected reads at a glance) in ${path(set)}`); }
  }
  /* the same for a connected button group (decision 0111): the selected option (the sliding ink, or its own fill when several are
     selected) at least 3:1 from the track the unselected options sit on; on glass the glass is the track (its tint over what
     is under it, the blur aside) */
  for (const g of document.querySelectorAll('.s4-button-group[data-connected]')) {
    const sel = [...g.querySelectorAll(':scope > [aria-pressed="true"]')].find((c) => shown(c) && !c.matches(':disabled, [aria-disabled="true"]'));
    if (skip(g) || !shown(g) || !sel || !g.querySelector(':scope > [aria-pressed="false"]')) continue;
    const layers = []; for (let n = g; n; n = n.parentElement) { const bg = rgba(getComputedStyle(n).backgroundColor); if (bg) { layers.push(bg); if (bg[3] >= 1) break; } }
    let track = [255, 255, 255, 1]; for (let i = layers.length - 1; i >= 0; i--) track = over(layers[i], track);
    const ink = g.matches('[data-s4-ink]') && g.querySelector(':scope > .s4-button-group-ink:not([hidden])');   /* its last child is the front pill (decision 0112) */
    let fill = ink && ink.lastElementChild ? rgba(getComputedStyle(winFill(ink.lastElementChild)).backgroundColor) : rgba(getComputedStyle(sel).backgroundColor);
    if (fill && ink) fill = [fill[0], fill[1], fill[2], fill[3] * +getComputedStyle(ink).opacity];
    const r = fill ? ratio(over(fill, track), track) : 1;
    if (r < 3) out.chip.push(`the selected option "${(sel.getAttribute('aria-label') || sel.textContent).trim().replace(/\s+/g, ' ').slice(0, 30)}" of a connected button group is only ${r.toFixed(2)}:1 from its track, where the unselected options sit (at least 3:1, so what is selected reads at a glance; decision 0111) in ${path(g)}`);
  }
  /* navigation you can see (decision 0113): the nav bar's or rail's sliding highlight at least 3:1 from the bar, the current
     destination's label and icon at least 7:1 on it (4.5:1 on an accent highlight, decision 0143); a tab list's sliding indicator at least 1.8:1 from what the tabs sit on
     (2:1 on the neutral base; tinted surfaces reach 1.9). Measured from what the browser paints, the bar's layers over white. */
  const ground = (el) => { const layers = []; for (let n = el; n; n = n.parentElement) { const bg = rgba(getComputedStyle(n).backgroundColor); if (bg) { layers.push(bg); if (bg[3] >= 1) break; } } let c = [255, 255, 255, 1]; for (let i = layers.length - 1; i >= 0; i--) c = over(layers[i], c); return c; };
  for (const hl of document.querySelectorAll(':is(.s4-nav-bar, .s4-nav-rail-items) > .s4-nav-pill, .s4-tabs > .s4-tabs-indicator')) {
    const box = hl.parentElement, tabs = box.matches('.s4-tabs');
    const cur = box.querySelector(tabs ? ':scope > .s4-tab[aria-selected="true"]' : ':scope > .s4-nav-item[aria-current]:not([aria-current="false"])');
    if (skip(box) || !shown(box) || !cur || !shown(cur) || +getComputedStyle(hl).opacity < 1) continue;
    const fill = rgba(getComputedStyle(winFill(hl)).backgroundColor); if (!fill) continue;
    const bar = ground(box), pill = over(fill, bar), r = ratio(pill, bar), floor = tabs ? 1.8 : 3, name = cur.textContent.trim().replace(/\s+/g, ' ').slice(0, 30);
    if (r < floor) out.chip.push(`the selected ${tabs ? 'tab' : 'destination'} "${name}" is only ${r.toFixed(2)}:1 from its ${tabs ? 'page' : 'bar'} (at least ${floor}:1, so where you are reads at a glance; decision 0113) in ${path(box)}`);
    /* decision 0114: what shows on the highlight is its copy of the current item (the real one is under it); with a seed (a
       colored highlight) the label and icon are the accent itself, very light or very dark, never white, black or gray */
    const copy = !tabs && winCopies(hl) && winCopies(hl).children[[...box.querySelectorAll('.s4-nav-item')].indexOf(cur)], seen = copy || cur;
    if (!tabs) for (const [what, el] of [['label', seen.querySelector('.s4-nav-label')], ['icon', seen.querySelector('.s4-icon')]]) {
      const fg = el && rgba(getComputedStyle(el).color); if (!fg) continue;
      const l = ratio(over(fg, pill), pill), least = okChroma(pill) >= 0.04 ? 4.5 : 7;
      if (l < least) out.chip.push(`the current destination "${name}" has its ${what} only ${l.toFixed(2)}:1 on its highlight (at least ${least}:1, crisp, not muted; decisions 0113, 0143) in ${path(box)}`);
      /* round 127: a duotone icon's quiet part is the same color at --s4-icon-duo-opacity; on the highlight it stands 3:1 too */
      const duo = what === 'icon' && el.querySelector('svg [opacity]') ? parseFloat(getComputedStyle(el).getPropertyValue('--s4-icon-duo-opacity')) : NaN;
      if (duo >= 0) { const q = ratio(over([fg[0], fg[1], fg[2], fg[3] * duo], pill), pill); if (q < 3) out.chip.push(`the current destination "${name}" has an icon whose quiet duotone part is only ${q.toFixed(2)}:1 on its highlight (at least 3:1: a gray icon on the highlight; the icon follows the label's color in both tones, nav-bar.css) in ${path(box)}`); }
      else if (okChroma(pill) >= 0.04 && okChroma(over(fg, pill)) < 0.025) out.chip.push(`the current destination "${name}" has ${what === "icon" ? "an" : "a"} ${what} with no hue (${getComputedStyle(el).color}) on its colored highlight: white, black or gray reads odd on an accent; it is the accent itself, very light or very dark (decision 0114) in ${path(box)}`);
    }
    /* GitHub #33: the current destination's focus ring is drawn on its highlight, so it stands 3:1 from it (the accent ring on
       the accent highlight read 1:1 to 1.5:1). The ring color the item gives its indicator, resolved by the browser (light-dark()
       and color-mix() included) through the item's caret color for a moment */
    let ring = null;
    if (!tabs) { const st = cur.getAttribute('style'); cur.style.setProperty('caret-color', 'var(--s4-focus-ring-color)'); ring = rgba(getComputedStyle(cur).caretColor); if (st === null) cur.removeAttribute('style'); else cur.setAttribute('style', st); }
    if (ring) { const q = ratio(over(ring, pill), pill); if (q < 3) out.chip.push(`the current destination "${name}" draws its keyboard focus ring only ${q.toFixed(2)}:1 on its highlight (at least 3:1: the ring on the highlight is the highlight's own label color, GitHub #33) in ${path(box)}`); }
    /* round 127: the ring is drawn on the indicator's ::after (z 2) over the highlight (z 1) only if the item is not a stack of
       its own (isolation, a z-index, a transform, opacity under 1, a filter): inside one, ring and all sit under the highlight */
    if (!tabs) { const c = getComputedStyle(cur); if (c.isolation === 'isolate' || c.zIndex !== 'auto' || c.transform !== 'none' || +c.opacity < 1 || c.filter !== 'none' || c.willChange !== 'auto') out.chip.push(`the current destination "${name}" is a stack of its own (isolation ${c.isolation}, z-index ${c.zIndex}${c.transform !== 'none' ? ', a transform' : ''}${+c.opacity < 1 ? ', opacity' : ''}${c.filter !== 'none' ? ', a filter' : ''}${c.willChange !== 'auto' ? ', will-change' : ''}): its keyboard focus ring is painted under the highlight and never shows (round 127) in ${path(box)}`); }
  }
  /* Selection in Mono (decision 0130, the owner's A): with no accent, where you are (the nav bar's or rail's highlight, the
     current step, the current page) wears Mono's mid gray (--s4-color-current), at least 1.5:1 from what you pick (the inverted
     pill, inverse-surface) and from the filled main button (primary), as an accent's hue keeps them apart with a seed. Painted
     the same near-black as a pick, where you are and what you set read alike. Mono is where Orion's --s4-color-current is set
     (a seed unsets it); the two roles are resolved on the element itself, through its caret color for a moment. */
  const roleAt = (el, v) => { const st = el.getAttribute('style'); el.style.setProperty('caret-color', v); const c = rgba(getComputedStyle(el).caretColor); if (st === null) el.removeAttribute('style'); else el.setAttribute('style', st); return c; };
  const PLACES = [[':is(.s4-nav-bar, .s4-nav-rail-items) > .s4-nav-pill', 'destination'], [':is(.s4-nav-bar, .s4-nav-rail-items):not(:has(> .s4-nav-pill)) > .s4-nav-item[aria-current]:not([aria-current="false"]) > .s4-nav-indicator', 'destination'],
    ['.s4-stepper > [data-state="current"] > .s4-step-dot', 'step'], ['.s4-page[aria-current]:not([aria-current="false"])', 'page']];
  for (const [sel, what] of PLACES) for (const el of document.querySelectorAll(sel)) {
    const pill = what === 'destination' && el.matches('.s4-nav-pill'), box = el.closest('.s4-nav-bar, .s4-nav-rail-items, .s4-stepper, .s4-pagination') || el.parentElement;
    if (skip(pill ? box : el) || !shown(el) || !getComputedStyle(el).getPropertyValue('--s4-color-current').trim()) continue;   /* the sliding highlight is aria-hidden: judge its bar */
    if (pill && +getComputedStyle(el).opacity < 1) continue;
    const fill = rgba(getComputedStyle(pill ? winFill(el) : el).backgroundColor); if (!fill) continue;
    const item = pill ? box.querySelector(':scope > .s4-nav-item[aria-current]:not([aria-current="false"])') : el.closest('li, .s4-nav-item, .s4-page');
    const seen = over(fill, ground(el.parentElement)), name = ((item || el).textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30);
    for (const [ref, role] of [['a pick (inverse-surface)', 'var(--md-sys-color-inverse-surface)'], ['the filled main button (primary)', 'var(--md-sys-color-primary)']]) {
      const c = roleAt(el, role); if (!c) continue;
      const r = ratio(seen, c);
      if (r < 1.5) { out.chip.push(`in Mono the current ${what} "${name}" is only ${r.toFixed(2)}:1 from ${ref}: where you are reads like what you pick (at least 1.5:1; it wears Mono's mid gray, --s4-color-current, decision 0130) in ${path(box)}`); break; }
    }
  }
  /* one selection language (decision 0124, rows A): a selected list, tree, menu or combobox row and a checked or picked table row
     wear the strong neutral of a selected tab, not an accent tint (a second accent selection beside the navigation's, 0070):
     its fill no more colorful than what it sits on, at least 1.8:1 from it, its words 7:1 on it (4.5 on a tinted or raised
     surface; on glass, the glass's own neutral tint, judged by its hue only). Measured from what the browser paints, the row's
     layers over its ground. A row whose fill is transparent draws no
     mark of its own (the open item under 840, decision 0085) and is left alone. */
  const ROWS = ['.s4-list-item:is([aria-selected="true"], [aria-current]:not([aria-current="false"]))', '.s4-list > li:is([aria-selected="true"], [aria-current]:not([aria-current="false"])) > .s4-list-item',
    '[data-selectable] > [data-picked] > .s4-list-item', ':root:not([data-window-blurred]) .s4-tree-item[aria-selected="true"] > .s4-tree-row', '.s4-menu-item[aria-checked="true"]:not([data-check])',
    '.s4-combobox-option[aria-selected="true"]', 'tbody tr:has(> [data-check] input:checked)', 'tr[data-picked]',
    '.s4-table[data-cells] td[data-s4-in]'].join(', ');   /* a block of picked cells (decision 0146): from the row it is in */
  const seenRow = new Set();
  for (const row of document.querySelectorAll(ROWS)) {
    if (skip(row) || !shown(row) || row.matches('.s4-nav-item')) continue;
    const fill = rgba(getComputedStyle(row).backgroundColor); if (!fill) continue;
    /* a disabled pick (decision 0127, GitHub #40): its words are exempt from 7:1 but stay the fill's own word color, dimmed; on
       glass's solid inverted pick the dimmed on-surface words were dark on dark (about 1.1:1). At least 1.5:1 there (Orion's is 3.1:1 light, 2.1:1 dark) */
    if (row.matches(':disabled, [aria-disabled="true"], :has(input:disabled)')) {
      let gl = false; for (let n = row.parentElement; n && !gl; n = n.parentElement) { const f = getComputedStyle(n); gl = (f.backdropFilter || f.webkitBackdropFilter || 'none') !== 'none'; }
      const wd = row.querySelector('.s4-list-headline, .s4-tree-label, .s4-menu-item-text') || row, fd = rgba(getComputedStyle(wd).color), q = fd && fill[3] >= 0.999 ? ratio(over(fd, fill), fill) : 21;
      if (gl && q < 1.5) out.rows.push(`the disabled, selected ${row.matches('.s4-menu-item') ? 'menu item' : 'row'} "${(wd.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30)}" has its words only ${q.toFixed(2)}:1 on its solid pick on glass, dark on dark: a disabled pick keeps the pick's own word color, dimmed (inverse-on-surface at the disabled opacity, at least 1.5:1; decision 0127) in ${path(row)}`);
      continue;
    }
    const under = ground(row.parentElement), seen = over(fill, under), kind = row.matches('tr') ? 'table row' : row.matches('td') ? 'cell of a block' : row.matches('.s4-menu-item') ? 'menu item' : row.matches('.s4-tree-row') ? 'tree row' : 'list row';
    const words = row.querySelector('.s4-list-headline, .s4-tree-label, .s4-menu-item-text') || row, fg = rgba(getComputedStyle(words).color);
    const name = (words.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30), key = kind + name; if (seenRow.has(key)) continue; seenRow.add(key);
    /* on glass a row you pick is solid, the inverted neutral (decision 0125, amending 0124's tint): judged against the glass
       around it over the worst backdrop (the glass's tint over black and over white after its own contrast and brightness: any
       backdrop lies between), at least 3:1, and its words 7:1 on it; a see-through fill there is the thin tint it replaced */
    let glassy = null; for (let n = row.parentElement; n && !glassy; n = n.parentElement) { const f = getComputedStyle(n), bf = f.backdropFilter || f.webkitBackdropFilter || 'none'; if (bf !== 'none') glassy = [n, bf]; }
    if (glassy) {
      const tint = rgba(getComputedStyle(glassy[0]).backgroundColor) || [1, 1, 1, 0], fx = (k) => { const m = new RegExp(k + '\\(([\\d.]+)(%?)\\)').exec(glassy[1]); return m ? +m[1] / (m[2] ? 100 : 1) : 1; };
      const c = fx('contrast'), br = fx('brightness'), back = (v) => Math.min(1, Math.max(0, ((v - 0.5) * c + 0.5) * br)), ends = [0, 1].map((v) => lum(over(tint, [back(v), back(v), back(v)])));
      const p = lum(fill), lo = Math.min(...ends), hi = Math.max(...ends), apart = p >= lo && p <= hi ? 1 : Math.min(...ends.map((e) => (Math.max(p, e) + 0.05) / (Math.min(p, e) + 0.05)));
      if (fill[3] < 0.999) out.rows.push(`the selected ${kind} "${name}" sits on glass in a see-through fill (${getComputedStyle(row).backgroundColor}), which the backdrop washes out: a row you pick on glass is solid, the inverted neutral (inverse-surface, words inverse-on-surface) (decision 0125) in ${path(row)}`);
      else if (apart < 3) out.rows.push(`the selected ${kind} "${name}" is only ${apart.toFixed(2)}:1 from the glass around it over the worst backdrop (at least 3:1): a row you pick on glass is solid, the inverted neutral (decision 0125) in ${path(row)}`);
      const wg = fg ? ratio(over(fg, fill), fill) : 21;
      if (fill[3] >= 0.999 && wg < 7) out.rows.push(`the selected ${kind} "${name}" has its words only ${wg.toFixed(2)}:1 on its solid fill on glass (at least 7:1; decision 0125) in ${path(row)}`);
    }
    /* everything with words in a picked row, not only its headline (decision 0141, GitHub #44: the palette's shortcut key was
       1.29:1 on the picked row in light and 1.00:1 in dark): each piece of text 4.5:1 on what it is drawn on, its own fill over the row's */
    if (!glassy || fill[3] >= 0.999) {
      const told = new Set();
      for (const el of row.querySelectorAll('*')) {
        if (![...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim()) || !shown(el) || el.closest('[aria-hidden="true"], .s4-visually-hidden, :disabled, [aria-disabled="true"], .s4-button-group, .s4-tabs, [data-s4-skip]')) continue;
        const color = rgba(getComputedStyle(el).color), fills = []; if (!color || color[3] < 0.05) continue;
        let known = true;
        for (let n = el; n && n !== row; n = n.parentElement) { const c = getComputedStyle(n), f = rgba(c.backgroundColor); if (c.backgroundImage !== 'none' || +c.opacity < 0.99) known = false; if (f && f[3] > 0) { fills.push(f); if (f[3] >= 0.999) break; } }
        if (!known) continue;
        const on = fills.reverse().reduce((base, f) => over(f, base), glassy ? fill : seen), r = ratio(over(color, on), on), cls = '.' + (el.className || el.tagName.toLowerCase()).toString().split(' ')[0];
        if (r < 4.5 && !told.has(cls)) { told.add(cls); out.rows.push(`"${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 24)}" (${cls}) in the selected ${kind} "${name}" is only ${r.toFixed(2)}:1 on what it is drawn on (at least 4.5:1): what stands in a picked row reads in the pick's words, --md-sys-color-on-surface and --md-sys-color-on-surface-variant there (decision 0141) in ${path(row)}`); }
      }
    }
    const text = rgba(getComputedStyle(row.parentElement).color);   /* the text color around the row (on a tinted surface or a warm or cool gray, on-surface carries a little hue) */
    const hued = okChroma(under) > 0.003 || (text && okChroma(text) > 0.003);
    const b = glassy ? 21 : ratio(seen, under), w = !fg || glassy ? 21 : ratio(over(fg, seen), seen), wf = hued || row.closest('td, .s4-card, .s4-dialog, .s4-sheet, .s4-bottom-sheet, .s4-side-sheet, .s4-nav-rail') ? 4.5 : 7;
    if (okChroma(seen) > Math.max(okChroma(under), text ? okChroma(text) : 0) + 0.012) out.rows.push(`the selected ${kind} "${name}" is tinted with the accent (${getComputedStyle(row).backgroundColor}): a row you pick wears the strong neutral of a selected tab (on-surface at 34% light, 25% dark), the navigation keeps the one accent selection in ${path(row)}`);
    else if (b < 1.8) out.rows.push(`the selected ${kind} "${name}" is only ${b.toFixed(2)}:1 from what it sits on (at least 1.8:1; the strong neutral is 2:1) in ${path(row)}`);
    if (w < wf) out.rows.push(`the selected ${kind} "${name}" has its words only ${w.toFixed(2)}:1 on its fill (at least ${wf}:1) in ${path(row)}`);
  }
  /* rows fill in place with State (decision 0124, motion A; 0093, nothing just changes): a list, tree, menu (radio and check
     items) or combobox row and a table row move their fill and words with a background-color and color transition; a menu's
     radio item changed at once before round 127. Read at rest, closed menus too; skipped with reduced motion. */
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && document.documentElement.getAttribute('data-motion') !== 'reduced') {
    const kinds = [['list row', '.s4-list-item'], ['tree row', '.s4-tree-row'], ['menu item', '.s4-menu-item:is([role="menuitemradio"], [role="menuitemcheckbox"], [aria-checked]):not([data-check])'], ['combobox option', '.s4-combobox-option'], ['table row', '.s4-table tbody tr']];
    for (const [kind, sel] of kinds) {
      const el = [...document.querySelectorAll(sel)].find((e) => !e.closest('template, iframe, [data-s4-skip]')); if (!el) continue;
      const c = getComputedStyle(el), props = c.transitionProperty.split(',').map((x) => x.trim()), ds = c.transitionDuration.split(',').map(parseFloat);
      const k = props.findIndex((x) => x === 'background-color' || x === 'background' || x === 'all');
      if (k < 0 || !(ds[k % ds.length] > 0)) out.rows.push(`a ${kind} (${path(el)}) changes its selection fill at once (transition ${c.transitionProperty} ${c.transitionDuration}): rows fill in place with State, var(--s4-motion-state) (decisions 0124, 0093)`);
    }
  }
  /* decision 0128 (GitHub #38): at 24px and under an icon whose half tone is a piece of its one shape (the build marks those
     parts data-w) is drawn whole: a heart half filled, a play triangle read as a flag, a bell's body faded under its badge. One
     line per icon name. */
  const flat = new Set();
  for (const ic of document.querySelectorAll('.s4-icon')) {
    if (ic.closest('[data-s4-skip], template, [hidden]') || flat.has(ic.dataset.icon)) continue;
    const w = ic.getBoundingClientRect().width; if (!(w > 0 && w <= 24.5)) continue;   /* the standard and small sizes */
    const part = [...ic.querySelectorAll('svg [data-w]')].find((x) => parseFloat(getComputedStyle(x).opacity) < 0.99);
    if (!part) continue;
    flat.add(ic.dataset.icon);
    out.icons.push(`the ${ic.dataset.icon || ''} icon in ${path(ic)} is ${Math.round(w)}px and draws a piece of its shape in the half tone (${(+getComputedStyle(part).opacity).toFixed(2)}): at the standard and small sizes an icon whose half tone splits its one shape is drawn whole (decision 0128)`);
  }
  /* a badge's number never lands on what sits beside its icon (GitHub #38: "12" on the envelope next to it) */
  for (const b of document.querySelectorAll('.s4-badge-host > .s4-badge:not(:empty)')) {
    if (skip(b.parentElement) || !shown(b)) continue;
    const r = b.getBoundingClientRect();
    for (const n of [b.parentElement.previousElementSibling, b.parentElement.nextElementSibling]) {
      if (!n || !shown(n)) continue;
      const o = n.getBoundingClientRect(), x = Math.min(r.right, o.right) - Math.max(r.left, o.left), y = Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top);
      if (x > 1 && y > 1) out.icons.push(`the badge "${b.textContent.trim()}" in ${path(b.parentElement)} lands ${x.toFixed(0)}px on ${path(n)} beside it: a badge host in a row is as wide as its icon and the number past it (GitHub #38)`);
    }
  }
  return out;
}

/* Window controls (decision 0072): a frameless window's Minimize, Maximize and Close are full cells, as Windows draws
   them, so a pointer thrown into the window's top corner hits Close and one thrown at the top edge hits the control
   below it (Fitts's law). For every shown .s4-window-controls in a .s4-titlebar:
     - each control is at least 40 wide and the bar's whole height, starting at the bar's top edge;
     - Close touches the bar's end edge (the right, or the left in right-to-left) with no gap;
     - where the bar is on screen, the corner pixel and the top-edge pixel above each control hit that control (a
       rounded frame around a demo window may clip its very corner: only a hit inside the bar counts against it).
   Returns a list of problems. */
export function windowAudit() {
  const out = [];
  const path = (e) => { const bits = []; for (let n = e; n && n !== document.body && bits.length < 3; n = n.parentElement) { let s = n.tagName.toLowerCase(); if (n.id) s += '#' + n.id; else if (n.classList.length) s += '.' + [...n.classList].slice(0, 2).join('.'); bits.unshift(s); } return bits.join(' > '); };
  for (const set of document.querySelectorAll('.s4-titlebar .s4-window-controls')) {
    const sr = set.getBoundingClientRect();
    if (!sr.width || !sr.height || set.closest('[hidden], [inert]')) continue;
    const bar = set.closest('.s4-titlebar'), b = bar.getBoundingClientRect();
    const rtl = getComputedStyle(bar).direction === 'rtl', side = rtl ? 'left' : 'right';
    const ctrls = [...set.querySelectorAll('.s4-window-control')].filter((c) => c.getClientRects().length);
    const name = (c) => c.getAttribute('aria-label') || c.dataset.windowAction || 'control';
    for (const c of ctrls) {
      const r = c.getBoundingClientRect();
      if (r.width < 39.5 || r.height < b.height - 1 || r.top > b.top + 0.5)
        out.push(`window control "${name(c)}" is ${Math.round(r.width)}x${Math.round(r.height)}, ${Math.round(r.top - b.top)}px below the top of a ${Math.round(b.height)}px title bar (${path(bar)}): each is a full cell, at least 40 wide, the bar's whole height (decision 0072)`);
    }
    const close = ctrls.find((c) => c.dataset.windowAction === 'close');
    if (!close) { out.push(`window controls without Close in ${path(bar)} (decision 0072)`); continue; }
    const cr = close.getBoundingClientRect(), gap = rtl ? cr.left - b.left : b.right - cr.right;
    if (gap > 0.5) out.push(`Close stops ${Math.round(gap)}px short of the title bar's ${side} edge (${path(bar)}): the window's top ${side} corner must hit Close (decision 0072)`);
    /* decision 0077: the drawn layer (::before) sits as far from the window's top edge as from its end edge, and every
       control's layer has the same insets, so the row is even */
    const layer = (c) => { const r = c.getBoundingClientRect(), s = getComputedStyle(c, '::before'); if (s.content === 'none' || s.position !== 'absolute') return null; const n = (v) => parseFloat(v) || 0; return { t: r.top + n(s.top) - b.top, bt: b.bottom - (r.bottom - n(s.bottom)), l: r.left + n(s.left), rr: r.right - n(s.right), ie: rtl ? n(s.left) : n(s.right), is: rtl ? n(s.right) : n(s.left) }; };
    const cl = layer(close);
    if (cl) {
      const end = rtl ? cl.l - b.left : b.right - cl.rr;
      if (Math.abs(cl.t - end) > 1) out.push(`Close's hover layer is ${cl.t.toFixed(1)}px from the title bar's top edge and ${end.toFixed(1)}px from its ${side} edge (${path(bar)}): the two gaps must be equal (decision 0077)`);
      for (const c of ctrls) {
        const o = layer(c);
        if (o && c !== close && (Math.abs(o.t - cl.t) > 0.5 || Math.abs(o.bt - cl.bt) > 0.5 || Math.abs(o.ie - cl.ie) > 0.5 || Math.abs(o.is - cl.is) > 0.5)) out.push(`the hover layer of window control "${name(c)}" is inset differently from Close's (${path(bar)}): every control's layer has the same inset (decision 0077)`);
      }
    }
    if (b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth) {
      const y = Math.ceil(b.top), x = rtl ? Math.ceil(b.left) : Math.floor(b.right) - 1;
      const hit = document.elementFromPoint(x, y);
      if (hit && bar.contains(hit) && !close.contains(hit)) out.push(`the title bar's top ${side} corner pixel hits ${path(hit)}, not Close (decision 0072)`);
      for (const c of ctrls) {
        const r = c.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, y);
        if (h && bar.contains(h) && !c.contains(h)) out.push(`the top edge above "${name(c)}" hits ${path(h)}, not the control (decision 0072)`);
      }
    }
  }
  return out;
}

/* Flat glass (decision 0088): every glass surface ends in one even 1px line and nothing else. For every shown glass
   surface whose backdrop filter is on (Orion's glass classes, an app's own .s4-glass and FABs), the visible inset layers of
   its computed box-shadow are read. Floating glass draws exactly one: no offset, no blur, a spread of at most 1px (a ring all
   the way round, following the corners). A docked bar (the scrolled top bar, the site header, the nav bar, a docked toolbar,
   an overlay rail) draws exactly one too, offset on one axis only, with no blur and no spread (its content-facing edge).
   Anything else is a rim, a glow, a shade or a line on only some sides. The line is at most one CSS pixel (Orion draws one
   device pixel, --_hair: 1px, .5px at 2x, a third at 3x; issue 144 undid the 1 CSS px of issue 141). And the line must show
   on its own glass: on floating glass the line laid over the glass must differ from the glass by at least 1.2:1 (the glass
   is its tint over the page behind it), so a fixed white line on a light FAB, or on light glass, fails (it reads 1.0 to
   1.11:1; the line is the glass's own text color at 17 to 20%). Why 1.2 (issue 144, measured 2026-12-05 in the Showcase at
   390 wide at 3x and 1280 at 1x, which read the same: one device pixel is drawn at its full alpha at either density): the
   restored line reads 1.50:1 on light glass, 1.64:1 on dark glass, 1.58:1 on the light FAB in dark mode, and 1.27:1 at the
   least (a tertiary FAB with a seed on tinted surfaces in dark mode), so the floor sits just below what Orion draws and well
   above a line that cannot be seen. Returns a list of problems. */
export function edgeAudit() {
  const out = [];
  const GLASS = '.s4-glass, .s4-top-app-bar[data-scrolled], .s4-site-header[data-scrolled], .s4-site-panel[data-open], .s4-nav-bar, .s4-nav-rail:is([data-modal], [data-overlay]), .s4-toolbar, .s4-menu, .s4-dialog, .s4-bottom-sheet, .s4-side-sheet, .s4-rich-tooltip, .s4-tooltip, .s4-snackbar, .s4-selection-bar, .s4-jump-pill, .s4-media-chip, .s4-media-bar, .s4-index-bubble, .s4-fab';
  const DOCKED = '.s4-top-app-bar, .s4-site-header, .s4-nav-bar, .s4-toolbar[data-type="docked"], .s4-nav-rail';
  const path = (e) => { const bits = []; for (let n = e; n && n !== document.body && bits.length < 3; n = n.parentElement) { let s = n.tagName.toLowerCase(); if (n.id) s += '#' + n.id; else if (n.classList.length) s += '.' + [...n.classList].slice(0, 2).join('.'); bits.unshift(s); } return bits.join(' > '); };
  const layers = (v) => { const o = []; let d = 0, cur = ''; for (const ch of v) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { o.push(cur); cur = ''; } else cur += ch; } if (cur.trim()) o.push(cur); return o; };
  /* colors as [r, g, b, a] in 0..1: rgb()/rgba() and color(srgb ...) as browsers compute them, anything else through a probe */
  const rgba = (str) => {
    let m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(str.trim());
    if (m) return [m[1] / 255, m[2] / 255, m[3] / 255, m[4] == null ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : +m[4]];
    m = /^color\(srgb\s+([-\d.e]+)\s+([-\d.e]+)\s+([-\d.e]+)(?:\s*\/\s*([\d.]+%?))?\s*\)$/.exec(str.trim());
    if (m) return [+m[1], +m[2], +m[3], m[4] == null ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : +m[4]];
    try { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = str; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255]; } catch (e) { return null; }
  };
  const over = (top, under) => [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3]));
  const lum = (c) => { const f = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); const [r, g, b] = c.map((v) => f(Math.min(1, Math.max(0, v)))); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const x = lum(a) + 0.05, y = lum(b) + 0.05; return Math.max(x, y) / Math.min(x, y); };
  /* what shows behind an element: the backgrounds of its ancestors laid over each other, down to the page (white if none) */
  const behind = (el) => {
    const stack = [];
    for (let n = el.parentElement; n; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c && c[3] > 0) { stack.push(c); if (c[3] >= 0.999) break; } }
    let under = [1, 1, 1];
    for (const c of stack.reverse()) under = over(c, under);
    return under;
  };
  for (const el of document.querySelectorAll(GLASS)) {
    const cs = getComputedStyle(el), bf = cs.backdropFilter || cs.webkitBackdropFilter;
    if (!el.getClientRects().length || cs.visibility === 'hidden' || !el.offsetHeight) continue;
    /* where the glass is solid (high contrast asked by the page or by the system, reduced transparency, data-glass="off",
       no backdrop-filter) it draws no line either (issue 142) */
    const tint0 = rgba(cs.backgroundColor), solid = !bf || bf === 'none' || /blur\(0(px)?\)/.test(bf) || (tint0 && tint0[3] >= 0.999);
    const seen = [];
    for (const l of cs.boxShadow === 'none' ? [] : layers(cs.boxShadow)) {
      if (!/\binset\b/.test(l)) continue;
      const color = (l.match(/(?:rgba?|oklch|oklab|color|hsla?)\([^)]*\)|transparent/) || [''])[0];
      if (color === 'transparent' || /[,/]\s*0\s*\)$/.test(color)) continue;   /* a layer at strength 0 draws nothing */
      const n = l.replace(color, '').match(/-?[\d.]+px/g); if (!n || n.length < 2) continue;
      const [x, y, b = 0, s = 0] = n.map(parseFloat);
      if (!x && !y && !s) continue;   /* draws nothing */
      seen.push({ x, y, b, s, color });
    }
    const docked = el.matches(DOCKED), what = docked ? 'the docked bar' : 'the floating glass';
    if (solid) {
      const line = seen.find((v) => v.b <= 0.01 && (v.s || v.x || v.y) && (rgba(v.color) || [0, 0, 0, 0])[3] > 0.01);
      if (line) out.push(`${what} ${path(el)} is solid here (${tint0 && tint0[3] >= 0.999 ? 'an opaque tint' : 'no backdrop blur'}) and still draws its glass line in ${line.color}: where glass turns solid (high contrast, reduced transparency, data-glass="off") the line goes too (decision 0088, issue 142)`);
      continue;
    }
    const tell = seen.map((v) => `${v.x} ${v.y} ${v.b} ${v.s}`).join('; ');
    if (seen.length > 1) { out.push(`${what} ${path(el)} draws ${seen.length} edge layers (${tell}): a rim, a glow or a shade; glass draws one even line and nothing else (decision 0088)`); continue; }
    const v = seen[0];
    if (!v) { if (!docked) out.push(`the floating glass ${path(el)} draws no edge line: floating glass draws one device-pixel line all the way round in --s4-glass-edge-line (decision 0088)`); continue; }
    if (v.b > 0.01) out.push(`${what} ${path(el)} draws a blurred edge (${tell}): a glow or a soft rim; glass draws one sharp line (decision 0088)`);
    else if (docked && (v.s || (v.x && v.y) || Math.max(Math.abs(v.x), Math.abs(v.y)) > 1.01)) out.push(`the docked bar ${path(el)} draws its line as ${tell}: a docked bar draws one device-pixel line only on the edge that faces the content (decision 0088)`);
    else if (!docked && (v.x || v.y)) out.push(`the floating glass ${path(el)} draws a line on only some sides (${tell}): floating glass draws one line all the way round (decision 0088)`);
    else if (!docked && v.s > 1.01) out.push(`the floating glass ${path(el)} draws a ${v.s}px edge: the line is one device pixel, never more than one CSS pixel (decision 0088)`);
    else if (!docked) {
      const line = rgba(v.color), tint = rgba(cs.backgroundColor);
      if (line && tint && tint[3] > 0) {
        const glass = over(tint, behind(el)), r = ratio(over(line, glass), glass);
        if (r < 1.2) out.push(`the floating glass ${path(el)} draws its line in ${v.color}, which is ${r.toFixed(2)}:1 from its own glass: the line is the glass's own text color at 17 to 20% (--s4-glass-edge-line) so it shows on light and dark glass, at least 1.2:1 (decision 0088, issue 141; the floor from issue 144)`);
      }
    }
  }
  return out;
}

/* A focused row's ring shows on all four sides (issue 113): for the first focusable row of every table drawn as a table, at
   rest and with its wrap scrolled halfway, the ring must be drawn and not covered on every side of the row that is inside
   the wrap's visible box: by the row's own outline over unpinned cells, or by the cells' ring (table.css); a pinned cell
   over the row's outline, a sticky header or the scroll-edge cue over it is a failure. Focuses rows (the caller presses a
   key first, so focus is keyboard focus) and puts the focus and scroll back. Returns a list of problems. */
export function ringAudit() {
  const out = [], seen = new Set();
  const before = document.activeElement, sx = scrollX, sy = scrollY;
  const tag = (t) => (t.id ? '#' + t.id : 'table.' + [...t.classList].join('.')) + (t.getAttribute('aria-label') ? ` "${t.getAttribute('aria-label')}"` : '');
  const tables = [...document.querySelectorAll('table.s4-table')].filter((t) => { const r = t.getBoundingClientRect(); return r.width > 0 && getComputedStyle(t).display === 'table' && !t.closest('[hidden], [inert], [data-s4-skip], dialog:not([open]), [popover]:not(:popover-open)'); });
  for (const t of tables) {
    const row = t.querySelector('tbody tr[tabindex]:not(.s4-table-spacer, .s4-table-detail, .s4-table-group)');
    if (!row) continue;
    const wrap = t.closest('.s4-table-wrap'), rtl = getComputedStyle(t).direction === 'rtl';
    const spots = [0]; if (wrap && wrap.scrollWidth > wrap.clientWidth + 1) spots.push(0.5);
    for (const at of spots) {
      if (wrap) wrap.scrollLeft = (wrap.scrollWidth - wrap.clientWidth) * at * (rtl ? -1 : 1);
      try { row.focus({ preventScroll: true }); } catch (e) { continue; }
      row.scrollIntoView({ block: 'center', inline: 'nearest' });
      if (wrap) wrap.scrollLeft = (wrap.scrollWidth - wrap.clientWidth) * at * (rtl ? -1 : 1);
      if (document.activeElement !== row || !row.matches(':focus-visible')) continue;
      document.getAnimations().forEach((a) => { if (/^s4-focus-in/.test(a.animationName || '')) a.finish(); });   /* the ring as it lands: it fades in with State (decision 0110) */
      const r = row.getBoundingClientRect(), wr = wrap ? wrap.getBoundingClientRect() : { left: 0, right: innerWidth, top: 0, bottom: innerHeight };
      const box = { l: Math.max(r.left, wr.left + (wrap ? wrap.clientLeft : 0)), r: Math.min(r.right, wrap ? wr.left + wrap.clientLeft + wrap.clientWidth : wr.right), t: Math.max(r.top, 0), b: Math.min(r.bottom, innerHeight) };
      if (box.r - box.l < 40 || box.b - box.t < 8) continue;
      const rs = getComputedStyle(row), outline = rs.outlineStyle !== 'none' && parseFloat(rs.outlineWidth) >= 1 && !/rgba\(\d+, \d+, \d+, 0\)|transparent/.test(rs.outlineColor);
      const cues = wrap ? [...wrap.querySelectorAll(':scope > .s4-table-cue > span')].filter((c) => +getComputedStyle(c).opacity > 0.01).map((c) => c.getBoundingClientRect()) : [];
      const sides = [];
      if (Math.abs(r.top - box.t) < 1) sides.push(['top', (x) => [x, r.top + 1]]);
      if (Math.abs(r.bottom - box.b) < 1) sides.push(['bottom', (x) => [x, r.bottom - 1.5]]);
      if (Math.abs(r.left - box.l) < 1) sides.push(['left', () => [r.left + 1, (r.top + r.bottom) / 2]]);
      if (Math.abs(r.right - box.r) < 1) sides.push(['right', () => [r.right - 1.5, (r.top + r.bottom) / 2]]);
      for (const [side, at2] of sides) {
        const xs = side === 'top' || side === 'bottom' ? [0.02, 0.25, 0.5, 0.75, 0.98].map((f) => box.l + 2 + (box.r - box.l - 4) * f).concat(cues.map((c) => (c.left + c.right) / 2).filter((x) => x > box.l && x < box.r)) : [0];
        for (const x0 of xs) {
          const [x, y] = at2(x0), hit = document.elementFromPoint(x, y);
          let why = '';
          if (!hit || !row.contains(hit)) why = `covered by ${hit ? hit.tagName.toLowerCase() + (hit.className && typeof hit.className === 'string' ? '.' + hit.className.trim().split(/\s+/)[0] : '') : 'nothing'}`;
          else {
            const cell = hit.closest('td, th'), a = cell && getComputedStyle(cell, '::after');
            const prop = { top: 'Top', bottom: 'Bottom', left: 'Left', right: 'Right' }[side];
            const drawn = a && a.content !== 'none' && parseFloat(a['border' + prop + 'Width']) >= 1 && a['border' + prop + 'Style'] !== 'none' && !/rgba\(\d+, \d+, \d+, 0\)/.test(a['border' + prop + 'Color']);
            const positioned = cell && /sticky|fixed|absolute/.test(getComputedStyle(cell).position) && getComputedStyle(cell).zIndex !== 'auto';
            if (!drawn && !(outline && !positioned)) why = outline ? `the row's outline is under the pinned cell "${(cell.textContent || cell.getAttribute('data-field') || '').trim().slice(0, 16)}"` : 'nothing draws it';
          }
          if (!why && cues.some((c) => x >= c.left && x <= c.right && y >= c.top && y <= c.bottom)) why = 'the scroll-edge cue is over it';
          if (why) { const k = `${tag(t)} ${side} ${at}`; if (!seen.has(k)) { seen.add(k); out.push(`the focused row's ring in ${tag(t)} is missing on its ${side} side${at ? ' with the table scrolled sideways' : ''}: ${why} (issue 113)`); } break; }
        }
      }
    }
    if (wrap) wrap.scrollLeft = 0;
  }
  if (before && before !== document.body && before.focus) { try { before.focus({ preventScroll: true }); } catch (e) {} } else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  scrollTo(sx, sy);
  return out;
}
