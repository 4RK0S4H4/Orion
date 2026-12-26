/* Tabs behaviour (WAI-ARIA tabs, automatic activation). Tabs move between panels (decision 0059): every tab controls one.
   - One indicator per tab list slides to the selected tab on the Ink pattern (measured to the tab's box).
   - Each label is written in a .s4-tab-label, which keeps the width of the heavier selected weight (data-text, set here), so
     selecting never moves the other tabs. A bare label works, and moves them a little.
   - Panels (aria-controls) switch with the shared axis pattern (Switch): the new panel takes the old one's place at once
     and slides in from the side of the newly selected tab.
   - Keys: Left / Right move and select (wrapping), Home / End go to the first / last tab. Roving tabindex.
   - Fires s4-change { tab, index, panel } on the tab list. Select from code with tab.click(). */
(function () {
  function panelOf(tab) { var id = tab.getAttribute('aria-controls'); return id ? document.getElementById(id) : null; }
  var uid = 0;
  S4.register('tabs', '.s4-tabs', function (list) {
    var tabs = function () { return [].slice.call(list.querySelectorAll('.s4-tab')); };
    var indicator = S4.util.own(document.createElement('span'));
    indicator.className = 's4-tabs-indicator';
    S4.util.win(indicator);
    indicator.setAttribute('aria-hidden', 'true');
    list.appendChild(indicator);

    /* ---------- indicator ---------- */
    function place(animate) {
      var tab = list.querySelector('.s4-tab[aria-selected="true"]');
      if (!tab) return function () { indicator.style.cssText = S4.util.winAt(0, 0, 0, 0, 0); };   /* no selected tab: an empty box */
      var lr = list.getBoundingClientRect(), tr = tab.getBoundingClientRect();
      var x = tr.left - (lr.left + list.clientLeft - list.scrollLeft), y = tr.top - (lr.top + list.clientTop - list.scrollTop), at = S4.util.winAt(x, y, tr.width, tr.height, Math.max(list.scrollWidth, list.scrollHeight), getComputedStyle(list).direction == 'rtl');
      return function () { indicator.toggleAttribute('data-animate', !!animate); indicator.style.cssText = at; };
    }

    /* ---------- panels: shared axis ---------- */
    var axisState = {};

    function reveal(tab, smooth) {
      if (!list.hasAttribute('data-scrollable')) return;
      var lr = list.getBoundingClientRect(), tr = tab.getBoundingClientRect();
      var pad = parseFloat(getComputedStyle(list).scrollPaddingInlineStart) || 0, dx = 0;
      if (tr.left < lr.left + pad) dx = tr.left - lr.left - pad;
      else if (tr.right > lr.right - pad) dx = tr.right - lr.right + pad;
      if (dx) list.scrollTo({ left: list.scrollLeft + dx, behavior: smooth && !S4.motion.reduced() ? 'smooth' : 'auto' });
    }

    function select(tab, focus) {
      if (!tab || tab.matches(':disabled, [aria-disabled="true"]')) return;
      var all = tabs(), old = list.querySelector('.s4-tab[aria-selected="true"]');
      if (focus) tab.focus({ preventScroll: list.hasAttribute('data-scrollable') });
      if (old === tab) return;
      var dir = all.indexOf(tab) >= all.indexOf(old) ? 1 : -1;
      if (getComputedStyle(list).direction === 'rtl') dir = -dir;
      all.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      /* hide any panel left over from an interrupted switch */
      all.forEach(function (t) { var p = panelOf(t); if (p && t !== tab && t !== old) p.hidden = true; });
      var from = old && panelOf(old), to = panelOf(tab);   /* shared axis from motion/motion.js */
      if (to) S4.transition.sharedAxis(from, to, dir, axisState); else if (from) from.hidden = true;
      S4.util.measure(function () { var write = place(true); return function () { write(); reveal(tab, true); }; });
      S4.util.emit(list, 's4-change', { tab: tab, index: all.indexOf(tab), panel: panelOf(tab) });
    }

    /* ---------- setup ---------- */
    list.setAttribute('data-s4-live', '');   /* a mark for tabs.css, never read here */
    var all = tabs();
    /* each label's own text, again when the app changes it */
    function texts() {
      list.querySelectorAll('.s4-tab-label').forEach(function (l) { var t = l.textContent.trim(); if (l.getAttribute('data-text') !== t) l.setAttribute('data-text', t); });
    }
    texts();
    new MutationObserver(texts).observe(list, { childList: true, characterData: true, subtree: true });
    var selected = all.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || all[0];
    all.forEach(function (t) {
      if (!t.id) t.id = 's4-tab-' + (++uid);
      if (!t.hasAttribute('role')) t.setAttribute('role', 'tab');
      if (t.tagName === 'BUTTON' && !t.hasAttribute('type')) t.type = 'button';
      t.setAttribute('aria-selected', t === selected ? 'true' : 'false');
      t.tabIndex = t === selected ? 0 : -1;
      var p = panelOf(t);
      if (p) {
        if (!p.hasAttribute('role')) p.setAttribute('role', 'tabpanel');
        if (!p.hasAttribute('aria-labelledby')) p.setAttribute('aria-labelledby', t.id);
        if (!p.hasAttribute('tabindex')) p.tabIndex = 0;
        p.hidden = t !== selected;
      }
    });
    if (!list.hasAttribute('role')) list.setAttribute('role', 'tablist');

    list.addEventListener('click', function (e) {
      var t = e.target.closest('.s4-tab');
      if (t && list.contains(t)) { e.preventDefault(); select(t); }
    });
    list.addEventListener('keydown', function (e) {
      var t = e.target.closest('.s4-tab'); if (!t) return;
      var enabled = tabs().filter(function (x) { return !x.matches(':disabled, [aria-disabled="true"]'); });
      var i = enabled.indexOf(t), rtl = getComputedStyle(list).direction === 'rtl', next = null;
      var fwd = rtl ? 'ArrowLeft' : 'ArrowRight', back = rtl ? 'ArrowRight' : 'ArrowLeft';
      if (e.key === fwd) next = enabled[(i + 1) % enabled.length];
      else if (e.key === back) next = enabled[(i - 1 + enabled.length) % enabled.length];
      else if (e.key === 'Home') next = enabled[0];
      else if (e.key === 'End') next = enabled[enabled.length - 1];
      if (!next) return;
      e.preventDefault();
      select(next, true);
    });

    if (selected) S4.util.measure(function () { reveal(selected, false); });
    S4.util.placed(list, function () { return place(false); }, all);
  });
})();
