/* Navigation bar behaviour: activating an item makes it current (aria-current="page" moves to it, the CSS expands its
   indicator) and fires s4-change { item, index, value } on the bar. value is the item's data-view, else its href.
   Links that load another page simply navigate; buttons and in-page links stay on the page. Call preventDefault() on the
   click to veto the change. Inside .s4-app, app.js mirrors the change to the nav rail and switches .s4-view sections. */
S4.register('nav-bar', function (scope) {
  S4.util.all(scope, '.s4-nav-bar').forEach(function (bar) {
    if (!S4.util.once(bar, 'navbar')) return;
    S4.navPill(bar);
    bar.addEventListener('click', function (e) {
      S4.navPill.pick(bar, e);
    });
  });
});

/* S4.navPill(container): adds the sliding highlight to a nav bar or a rail's item list. It covers the current item's icon
   and label, follows layout changes (the rail expanding) without animating, and slides + resizes when aria-current moves.
   It carries copies of the items, so a label changes where it is covered (0114, 0112). pick(nav, event) is the click on an item of
   a bar or a rail: it becomes the current one and the nav says so. */
S4.navPill = function (box) {
  if (!box || box.querySelector(':scope > .s4-nav-pill')) return;
  var pill = box.insertBefore(document.createElement('span'), box.firstChild);
  pill.className = 's4-nav-pill'; pill.setAttribute('aria-hidden', 'true'); box.setAttribute('data-s4-pill', '');   /* nav-bar.css: the box has its highlight */
  var items = function () { return [].slice.call(box.querySelectorAll('.s4-nav-item')); }, copies = S4.util.inkCopies([S4.util.win(pill)], items);
  /* the highlight's box inside an item: the whole item in a row (the rail, a bar from 600 wide); in a column (a bar under 600) the
     icon and label with 10px of the bar above and below it (2px past the icon's pill, 6px past the label: GitHub #38, it sat 6px
     from the bar's edges) and 4px beside, narrower where the label is as wide as the cell. The hover,
     focus and pressed layers use exactly this box (issue 81), so every state of a tab is the same shape as its selection. */
  function geometry(it, ox, oy) {   /* ox, oy: the box's content origin on screen, scroll included: the rail's items and a bar at large text scroll inside themselves and the pill with them (issues 131, 78) */
    var r = it.getBoundingClientRect(), x = r.left - ox, y = r.top - oy, w = r.width, h = r.height, ix = 0, iy = 0;
    var cs = getComputedStyle(it);
    if (cs.flexDirection === 'column') {
      /* the label keeps a gap of 8px inside the highlight where the cell has room; a label as wide as the cell gets the
         whole cell (a highlight narrower than its label is what round 0061 fixed) */
      var lab = it.querySelector('.s4-nav-label'), lw = lab ? lab.getBoundingClientRect().width : 0;
      ix = Math.max(0, Math.min(4, (w - lw) / 2 - 8)); iy = Math.max(0, Math.min(parseFloat(cs.paddingTop) - 2, parseFloat(cs.paddingBottom) - 6));
      x += ix; w -= ix * 2; y += iy; h -= iy * 2;
    }
    return { x: x, y: y, w: w, h: h, ix: ix, iy: iy };
  }
  var was = { x: 0, y: 0, h: 0 };
  function place(animate) {
    /* every read (the items' boxes, then the copies') before any write: one layout per move, not one per item (issue 24) */
    var b = box.getBoundingClientRect(), ox = b.left + box.clientLeft - box.scrollLeft, oy = b.top + box.clientTop - box.scrollTop, cur = box.querySelector('.s4-nav-item[aria-current]:not([aria-current="false"])'), g, all = items();
    var gs = all.map(function (it) { return it.getClientRects().length && geometry(it, ox, oy); }), sz = Math.max(box.scrollWidth, box.scrollHeight), rtl = getComputedStyle(box).direction == 'rtl';
    copies(ox, oy);
    pill.toggleAttribute('data-s4-none', !cur);
    gs.forEach(function (e, i) {
      if (!e) return;
      if (all[i] == cur) g = e;
      all[i].style.cssText += ';--_hl-ix:' + e.ix + 'px;--_hl-iy:' + e.iy + 'px;--_hl-h:' + e.h + 'px';
    });
    if (!g) { pill.style.cssText = S4.util.winAt(was.x, was.y, 0, was.h, sz, rtl); return; }   /* no current item here: no width where it was (as before), its copies still on their items */
    was = g;
    pill.toggleAttribute('data-animate', !!animate && !S4.motion.reduced());
    pill.style.cssText = S4.util.winAt(g.x, g.y, g.w, g.h, sz, rtl);
  }
  /* aria-current moved: slide; content changed: copy again */
  new MutationObserver(function (r) { place(r.some(function (m) { return m.attributeName; })); }).observe(box, { attributes: true, attributeFilter: ['aria-current'], childList: true, characterData: true, subtree: true });
  var ro = new ResizeObserver(function () { place(false); }); ro.observe(box); items().forEach(function (i) { ro.observe(i); });
  S4.util.onLayoutChange(function () { if (box.isConnected) place(false); });   /* dir flipped after load (issue 77), a face arrived */
  place(false);
};
S4.navPill.pick = function (nav, e) {
  var item = e.target.closest('.s4-nav-item'), items = [].slice.call(nav.querySelectorAll('.s4-nav-item')), current = item && item.getAttribute('aria-current');
  if (e.defaultPrevented || items.indexOf(item) < 0 || item.matches(':disabled, [aria-disabled="true"]') || (current && current !== 'false')) return;
  items.forEach(function (x) { if (x !== item) x.removeAttribute('aria-current'); });
  item.setAttribute('aria-current', 'page');
  S4.util.emit(nav, 's4-change', { item: item, index: items.indexOf(item), value: item.dataset.view || item.getAttribute('href') });
};
