/* Sections you can see (decision 0106). Shared by the page checker (check.mjs) and the checker proofs (tests/checker.mjs).
   Runs in Node with a Playwright page:

     const { errors, warnings } = await sectionAudit(page);

   Errors:
   - rows the tone of their surface: a list whose rows are filled, but with less than a 1.03:1 step from the pane, card or page
     they sit on, so nothing tells a person it is a list (a segmented list needs its container to be an Orion pane, card, dialog or
     sheet, which step the rows themselves: --s4-row-fill);
   - text touching what follows: a line of text in main content, then a filled surface (pane, card, a list with filled rows, a
     table) less than 8px (--s4-space-2) below its last line.
   Warnings:
   - a heading directly above a list that is no stronger than the rows it heads (the same size and a weight under 600), or that sits
     no nearer to its list than to what is above it (use .s4-group-title, or .s4-list-subheader inside the list);
   - a plain list in a pane or card with unfilled rows, no dividers and no heading: text on a background. */
export async function sectionAudit(page) {
  return page.evaluate(() => {
    const errors = [], warnings = [];
    const px = (v) => parseFloat(v) || 0;
    const MIN_STEP = 1.03, MIN_GAP = px(getComputedStyle(document.documentElement).getPropertyValue('--s4-space-2')) || 8;
    const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const parse = (c) => {
      let m = c.match(/^rgba?\(([^)]+)\)/);
      if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] == null ? 1 : p[3]]; }
      if (!c || c === 'transparent') return null;
      cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1);
      const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255];
    };
    const over = (t, b) => [0, 1, 2].map((i) => t[i] * t[3] + b[i] * (1 - t[3])).concat(1);
    const lum = (c) => { const v = c.slice(0, 3).map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const ownBg = (e) => { const c = parse(getComputedStyle(e).backgroundColor); return c && c[3] > 0.05 ? c : null; };
    const behind = (e) => {   /* what is painted behind e: the nearest filled ancestors composited, over the page */
      const stack = [];
      for (let n = e.parentElement; n; n = n.parentElement) { const c = ownBg(n); if (c) { stack.push(c); if (c[3] >= 0.99) break; } }
      return stack.reduceRight((acc, c) => over(c, acc), [255, 255, 255, 1]);
    };
    const filled = (e) => { const c = ownBg(e); if (!c) return null; const f = over(c, behind(e)); return ratio(f, behind(e)) >= 1.02 || c[3] > 0.99 ? f : null; };
    const path = (e) => {
      const bits = []; for (let n = e; n && n !== document.body && bits.length < 3; n = n.parentElement) {
        let s = n.tagName.toLowerCase(); if (n.id) s += '#' + n.id; else if (n.classList.length) s += '.' + [...n.classList].slice(0, 2).join('.'); bits.unshift(s);
      } return bits.join(' > ');
    };
    const shown = (e) => {
      if (!e || e.closest('[hidden],[inert],[aria-hidden="true"],.s4-visually-hidden,[data-s4-skip]')) return false;
      const cs = getComputedStyle(e), r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && cs.visibility === 'visible' && cs.display !== 'none' && +cs.opacity > 0;
    };
    const inFlow = (e) => !/^(fixed|absolute|sticky)$/.test(getComputedStyle(e).position);
    const roots = [...document.querySelectorAll('main, .s4-content, .s4-view, .s4-subpage, .s4-pane, .s4-card, .s4-dialog, .s4-sheet')].filter(shown);
    const inMain = (e) => !!e.closest('main, .s4-content, .s4-view, .s4-subpage, .s4-pane, .s4-card, .s4-dialog, .s4-sheet') && !e.closest('.s4-top-app-bar, .s4-nav-bar, .s4-nav-rail, .s4-titlebar, .s4-menubar, .s4-statusbar, .s4-toolbar, .s4-tooltip, .s4-snackbar');

    /* 1. rows the tone of their surface */
    for (const list of document.querySelectorAll('ul.s4-list, ol.s4-list, div.s4-list')) {
      if (!shown(list) || !inMain(list)) continue;
      const rows = [...list.querySelectorAll(':scope > li > .s4-list-item, :scope > .s4-list-item')].filter((r) => shown(r) && !r.matches('[aria-selected="true"], [aria-current]:not([aria-current="false"])'));
      if (!rows.length) continue;
      const bg = ownBg(rows[0]), under = behind(list);
      if (bg) {
        const r = ratio(over(bg, under), under);
        if (r < MIN_STEP) errors.push(`${path(list)}: its filled rows are ${r.toFixed(2)}:1 from the surface they sit on, the same tone, so nothing tells a person it is a list (a step of ${MIN_STEP}:1 at least: put the list in a .s4-pane, .s4-card, .s4-dialog or .s4-sheet, which step the rows by themselves, or name --s4-list-segment-color)`);
      } else if (rows.length >= 3 && !list.hasAttribute('data-dividers') && !list.matches('[data-style="segmented"]') && list.closest('.s4-pane, .s4-card') && !list.querySelector('.s4-list-subheader')) {
        const head = list.previousElementSibling;
        if (!head || !/^(H[1-6]|P)$/.test(head.tagName) && !head.matches('[class*="-title"], .s4-group-title')) warnings.push(`${path(list)}: ${rows.length} rows with no fill, no dividers and no heading in a pane or card read as text on a background (give the list data-style="segmented" or data-dividers, and a heading above it: .s4-group-title)`);
      }
    }

    /* 2. a heading directly above a list: stronger than its rows, nearer to its list than to what is above it */
    for (const h of document.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"], .s4-group-title')) {
      if (!shown(h) || !inMain(h) || h.closest('.s4-list')) continue;
      const own = [...h.classList].some((c) => (/^s4-.*-title$/.test(c) || /^s4-(title|headline|display)-/.test(c)) && c !== 's4-group-title' && c !== 's4-section-title');   /* Orion's own title classes and type roles are its own choice */
      let next = h.nextElementSibling; while (next && !shown(next)) next = next.nextElementSibling;
      if (!next || !next.matches('ul, ol, .s4-list, [role="list"]')) continue;
      const row = next.querySelector('.s4-list-headline, .s4-list-item, li'); if (!row) continue;
      const hc = getComputedStyle(h), rc = getComputedStyle(row);
      if (!own && px(hc.fontSize) <= px(rc.fontSize) + 0.5 && +hc.fontWeight < 600)
        warnings.push(`${path(h)}: a heading above a list that is no stronger than the rows it heads (${hc.fontSize} at weight ${hc.fontWeight}, rows ${rc.fontSize} at ${rc.fontWeight}) reads as body text; use class="s4-group-title"`);
      let prev = h.previousElementSibling; while (prev && !shown(prev)) prev = prev.previousElementSibling;
      if (prev && inFlow(prev)) {
        const above = h.getBoundingClientRect().top - prev.getBoundingClientRect().bottom, below = next.getBoundingClientRect().top - h.getBoundingClientRect().bottom;
        if (above > -1 && above <= below + 1) warnings.push(`${path(h)}: the heading sits ${Math.round(below)}px above its list and ${Math.round(above)}px under what is above it, so it does not bind to its list (more room above than below; .s4-group-title does it)`);
      }
    }

    /* 3. text touching what follows */
    const INLINE = /^(A|ABBR|B|BDI|BR|CITE|CODE|EM|I|KBD|MARK|Q|S|SMALL|SPAN|STRONG|SUB|SUP|TIME|U|WBR)$/;
    const textBottom = (e) => {   /* the bottom of the last line of words, when e is a block of words on nothing */
      if (ownBg(e) || !inFlow(e)) return null;
      if (e.querySelector('button, input, select, textarea, img, svg, canvas, video, table, ul, ol, .s4-button, .s4-chip, .s4-status, .s4-icon, .s4-meter')) return null;
      const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.nodeValue.trim() ? 1 : 2 });
      let bottom = null;
      for (let n; (n = w.nextNode());) {
        const p = n.parentElement; if (p !== e && !INLINE.test(p.tagName) && !p.matches('p, h1, h2, h3, h4, h5, h6, div, span')) return null;
        const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (b.height) bottom = Math.max(bottom ?? -1e9, b.bottom);
      }
      return bottom;
    };
    const surfaceTop = (e, depth = 0) => {   /* the top of the first filled thing that starts at e's own top */
      if (!shown(e) || !inFlow(e)) return null;
      const r = e.getBoundingClientRect();
      if (filled(e) || e.matches('table, .s4-table-wrap')) return r.top;
      if (e.matches('.s4-list') || depth > 3) { const first = e.querySelector('.s4-list-item'); return first && ownBg(first) && filled(first) ? first.getBoundingClientRect().top : null; }
      const kids = [...e.children].filter((k) => shown(k) && inFlow(k));
      if (!kids.length || e.matches('p, h1, h2, h3, h4, h5, h6')) return null;
      const t = surfaceTop(kids[0], depth + 1);
      return t != null && Math.abs(t - r.top) <= 2 ? t : null;
    };
    const seenPair = new Set();
    for (const root of roots) {
      const kids = [...root.children].filter((k) => shown(k));
      for (let i = 0; i + 1 < kids.length; i++) {
        const a = kids[i], b = kids[i + 1];
        if (seenPair.has(a) || !inMain(a) || b.matches('.s4-top-app-bar, .s4-nav-bar, .s4-nav-rail, .s4-fab, .s4-snackbar')) continue;
        const bottom = textBottom(a), top = surfaceTop(b);
        if (bottom == null || top == null || top < bottom - 1) continue;
        seenPair.add(a);
        const gap = top - bottom;
        if (gap < MIN_GAP - 0.5) errors.push(`${path(a)}: the last line of text is ${Math.max(0, Math.round(gap))}px above ${path(b)}, so text touches what follows it (at least ${MIN_GAP}px, the standard gap between blocks: a view's own text takes one by default, so look for a margin: 0 written over it)`);
      }
    }
    return { errors, warnings };
  });
}
