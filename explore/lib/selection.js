/* The phone screen of the One Selection Language lab (explore/selection-frame.html). Lab code, not part of Orion.
   - ?seed=blue (any accent name) colors the screen; ?seed=none (or nothing) keeps it monochrome. Never saved.
   - The menu stays open on the screen: choosing an item moves its check and nothing closes.
   - Question 1, B (?fam=B): the tab indicator carries copies of the tab labels, so a label changes where the inverse
     indicator covers it (the button group's way, 0112), built with S4.util.inkCopies.
   - Question 3, B (?move=B): one sliding fill for a list, the tree and the menu, with copies of the rows, so the selection
     slides from row to row the way it does in a button group. */
(function () {
  var q = new URLSearchParams(location.search), root = document.documentElement;
  var seed = q.get('seed');
  if (seed && seed !== 'none' && window.S4 && S4.theme) S4.theme({ seed: seed, save: false });

  function ready(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(fn); }); else setTimeout(fn); }
  function each(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }
  function reduced() { return !!(window.S4 && S4.motion && S4.motion.reduced()); }

  ready(function () {
    /* ?lab=1 (the lab's phones, not the audit): the button group's ink keeps its data-animate. Today a group's first move
       after it was placed without motion (the page opening, a resize) jumps: button-group.js measures the options after it
       has written the new place and before it marks the ink to animate, so the browser applies the place with no
       transition. Found by the audit (docs/reviews/selection-audit.md); fixed in Orion only after the owner's answers. */
    if (q.get('lab')) each('.s4-button-group[data-connected] > .s4-button-group-ink', function (ink) {
      var keep = function () { if (!ink.hasAttribute('data-animate')) ink.setAttribute('data-animate', ''); };
      keep(); new MutationObserver(keep).observe(ink, { attributes: true, attributeFilter: ['data-animate'] });
    });

    /* the menu shown open: radio items move their check, the menu never closes */
    each('.sf-menu', function (menu) {
      menu.addEventListener('click', function (e) {
        var item = e.target.closest('.s4-menu-item'); if (!item) return;
        e.stopPropagation();
        menu.querySelectorAll('[role="menuitemradio"]').forEach(function (r) { r.setAttribute('aria-checked', r === item ? 'true' : 'false'); });
      }, true);
    });

    /* question 1, B: tab labels that change under the inverse indicator */
    if (root.dataset.slFam === 'B') each('.s4-tabs', function (list) {
      var ind = list.querySelector('.s4-tabs-indicator'); if (!ind) return;
      /* round 136: since round 130 the indicator is a moving window (S4.util.win): its fourth part holds what it shows, held
         still against the list, so the copies go there (on the window itself they sat at its corner, uncovered) */
      var layer = (ind.querySelector('s4-w4') || ind).appendChild(document.createElement('span')); layer.className = 'sl-copies';
      var tabs = function () { return Array.prototype.slice.call(list.querySelectorAll('.s4-tab')); };
      var copies = S4.util.inkCopies([layer], tabs);
      function place() {
        var r = list.getBoundingClientRect();
        copies(r.left + list.clientLeft - list.scrollLeft, r.top + list.clientTop - list.scrollTop);
        tabs().forEach(function (t, i) { layer.children[i].toggleAttribute('data-on', t.getAttribute('aria-selected') === 'true'); });
      }
      place();
      new MutationObserver(place).observe(list, { attributes: true, subtree: true, attributeFilter: ['aria-selected'] });
      new ResizeObserver(place).observe(list);
      S4.util.onLayoutChange(place);   /* the face came in after the copies were placed: the tabs changed width, the row did not (round 152) */
    });

    /* question 3, B: one sliding fill for rows */
    if (root.dataset.slMove === 'B') {
      glide(document.querySelector('[data-sel="list-segmented"]'), '.s4-list-item', function (it) { return it.getAttribute('aria-selected') === 'true'; });
      glide(document.querySelector('[data-sel="list"]'), '.s4-list-item', function (it) { return it.getAttribute('aria-selected') === 'true'; });
      glide(document.querySelector('[data-sel="tree"]'), '.s4-tree-row', function (it) { return it.parentElement.getAttribute('aria-selected') === 'true'; });
      glide(document.querySelector('[data-sel="menu"]'), '.s4-menu-item', function (it) { return it.getAttribute('aria-checked') === 'true'; });
    }
  });

  /* a fill over the selected row that slides to the next one; inside it, a copy of every row in the selected colors, held
     still against the rows by the opposite transform, so a row's words change exactly where the fill covers them */
  function glide(box, sel, on) {
    if (!box) return;
    box.classList.add('sl-glide-box');
    var g = box.appendChild(document.createElement('span')), layer = g.appendChild(document.createElement('span')), placed = false;
    g.className = 'sl-glide'; g.setAttribute('aria-hidden', 'true'); layer.className = 'sl-glide-copies';
    function place(animate) {
      var items = Array.prototype.slice.call(box.querySelectorAll(sel)).filter(function (it) { return !g.contains(it) && it.getClientRects().length; });
      var b = box.getBoundingClientRect(), x0 = b.left + box.clientLeft, y0 = b.top + box.clientTop, cur = null;
      layer.textContent = '';
      items.forEach(function (it) {
        var r = it.getBoundingClientRect(), c = it.cloneNode(true);
        c.removeAttribute('id'); c.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
        c.removeAttribute('aria-selected'); c.removeAttribute('aria-checked'); c.removeAttribute('role'); c.removeAttribute('tabindex');
        c.style.cssText = 'position:absolute;margin:0;box-sizing:border-box;left:' + (r.left - x0) + 'px;top:' + (r.top - y0) + 'px;width:' + r.width + 'px;height:' + r.height + 'px;' +
          '--_bg:transparent;background:transparent;--_fg:var(--sl-row-fg);--_fg-variant:var(--sl-row-fgv);color:var(--sl-row-fg)';
        if (on(it)) { cur = r; c.querySelectorAll('.s4-list-headline, .s4-tree-label').forEach(function (n) { n.style.fontWeight = 'var(--sl-row-weight)'; }); if (!c.querySelector('.s4-list-headline, .s4-tree-label')) c.style.fontWeight = 'var(--sl-row-weight)'; }
        layer.appendChild(c);
      });
      if (!cur) { g.hidden = true; return; }
      g.hidden = false;
      var radius = getComputedStyle(items[0]).borderTopLeftRadius;
      g.toggleAttribute('data-animate', !!animate && placed && !reduced());
      g.style.cssText = '--_x:' + (cur.left - x0) + 'px;--_y:' + (cur.top - y0) + 'px;--_w:' + cur.width + 'px;--_h:' + cur.height + 'px;--_r:' + radius;
      placed = true;
    }
    place(false);
    new MutationObserver(function () { place(true); }).observe(box, { attributes: true, subtree: true, attributeFilter: ['aria-selected', 'aria-checked'] });
    new ResizeObserver(function () { place(false); }).observe(box);
  }
})();
