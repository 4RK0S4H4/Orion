/* Menus: [data-menu="id"] opens <div class="s4-menu" id popover role="menu">. Emerge motion out of its button (decision 0091), positioning
   against the anchor (flips above when there's no room), keyboard (arrows, Home/End, Escape, typeahead), radio/checkbox
   items, and light dismiss from the popover API. Choosing an item fires s4-select { value, item } on the menu and closes it; switching a
   checkbox item fires s4-change { value, checked, item } and the menu stays open.
   Submenus (issue 60): an item with data-submenu="id" opens that menu beside it (on click, Enter, Space, the arrow
   toward it, or resting the pointer on it); the arrow back, or Escape, closes only the submenu. A submenu keeps its
   parent menus open, and choosing in it closes the whole chain.
   S4.menu.open(menu, anchor) / S4.menu.close(menu) / S4.position(popup, anchor, { align, gap, side }). */
(function () {
  var S4 = window.S4;
  function items(menu) { return S4.util.all(menu, '.s4-menu-item').filter(function (i) { return !i.disabled && i.getAttribute('aria-disabled') !== 'true'; }); }

  /* S4.position (placing a popup next to its anchor) lives in core.js: menus, tooltips, pickers and questions use it */

  function isOpen(menu) { return menu.matches(':popover-open') || menu.hasAttribute('data-open'); }
  /* a submenu's chain: the menus it was opened from */
  function ancestors(menu) { var out = []; for (var p = menu._s4parent; p && out.indexOf(p) < 0; p = p._s4parent) out.push(p); return out; }
  function openChildren(menu) { return S4.util.all(document, '.s4-menu').filter(function (o) { return o !== menu && isOpen(o) && !o._s4closing && ancestors(o).indexOf(menu) >= 0; }); }
  /* every item says what it is and is reached by the arrows; read again at each opening, for items the app wrote since */
  function ready(menu) {
    items(menu).forEach(function (i) {
      if (!i.getAttribute('role')) i.setAttribute('role', 'menuitem'); i.tabIndex = -1;
      if (i.dataset.submenu) { i.setAttribute('aria-haspopup', 'menu'); i.setAttribute('aria-expanded', 'false'); i.setAttribute('aria-controls', i.dataset.submenu); }
    });
  }
  function open(menu, anchor) {
    if (isOpen(menu) && !menu._s4closing) return;
    ready(menu);
    menu._s4closing = false;
    menu._s4anchor = anchor;
    var parent = anchor && anchor.closest ? anchor.closest('.s4-menu') : null;
    menu._s4parent = parent && parent !== menu ? parent : null;
    try { menu.showPopover(); } catch (e) { menu.setAttribute('data-open', ''); }
    var pad = parseFloat(getComputedStyle(menu).paddingTop) || 0;
    var from = menu._s4from = menu._s4parent ? S4.position(menu, anchor, { side: true, gap: 0, inset: pad }) : S4.position(menu, anchor, { align: menu.dataset.align });
    var keep = ancestors(menu);
    S4.util.all(document, '.s4-menu').forEach(function (o) { if (o !== menu && isOpen(o) && keep.indexOf(o) < 0) close(o, false); });
    if (anchor) anchor.setAttribute('aria-expanded', 'true');
    S4.transition.emerge(menu, { from: anchor && anchor.getBoundingClientRect ? anchor : from });   /* out of its button (0091) */
    var first = menu.querySelector('.s4-menu-item[aria-checked="true"]') || items(menu)[0];
    if (first) first.focus({ preventScroll: true });
    S4.util.emit(menu, 's4-open', {});
  }
  function gone(menu) {
    menu._s4closing = false;
    try { menu.hidePopover(); } catch (e) {} menu.removeAttribute('data-open');
    S4.transition.restore(menu);
  }
  function close(menu, restoreFocus) {
    var anchor = menu._s4anchor;
    if (anchor) anchor.setAttribute('aria-expanded', 'false');
    if (!isOpen(menu) || menu._s4closing) return;
    openChildren(menu).forEach(function (c) { close(c, false); });
    menu._s4closing = true;
    S4.transition.emerge(menu, { open: false }).then(function () {
      if (menu._s4closing) gone(menu);   /* or opened again meanwhile */
    });
    if (restoreFocus !== false && anchor) anchor.focus({ preventScroll: true });
    S4.util.emit(menu, 's4-close', {});
  }
  S4.menu = { open: open, close: close };
  /* app only */
  /* at a point of the window (a right-click): focus goes back to el. A frame later, when the press that asked is over */
  S4.menu.at = function (menu, x, y, el) {
    close(menu, false);
    requestAnimationFrame(function () {
      open(menu, { getBoundingClientRect: function () { return new DOMRect(x, y, 0, 0); }, setAttribute: function () {}, contains: function () { return false; },
        focus: function () { if (el && el.focus) el.focus({ preventScroll: true }); } });
    });
  };
  /* end of app only */

  /* submenus: the item names its menu with data-submenu="id" */
  function openSub(item, focusFirst) {
    var sub = document.getElementById(item.dataset.submenu); if (!sub) return;
    if (isOpen(sub) && !sub._s4closing) { if (focusFirst) { var f = items(sub)[0]; if (f) f.focus({ preventScroll: true }); } return; }
    open(sub, item);
    if (!focusFirst) item.focus({ preventScroll: true });   /* by pointer: the submenu shows, the pointer decides */
  }
  var hoverT = null;
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType === 'touch') return;
    var item = e.target.closest && e.target.closest('.s4-menu .s4-menu-item'); if (!item) return;
    var menu = item.closest('.s4-menu'); clearTimeout(hoverT);
    hoverT = setTimeout(function () {
      if (!isOpen(menu) || menu._s4closing) return;
      openChildren(menu).forEach(function (c) { if (c._s4anchor !== item) close(c, false); });
      if (item.dataset.submenu && !item.matches('[aria-disabled="true"]')) openSub(item, false);
    }, 160);
  });

  S4.register('menu', '[data-menu]', function (anchor) {
    /* found when it is asked for: an app may write its menu after the button, or write it again */
    var find = function () { return document.getElementById(anchor.dataset.menu); };
    anchor.setAttribute('aria-haspopup', 'menu'); anchor.setAttribute('aria-expanded', 'false'); anchor.setAttribute('aria-controls', anchor.dataset.menu);
    anchor.addEventListener('click', function (e) {
      var menu = find(); if (!menu) { console.warn('S4: no menu with id "' + anchor.dataset.menu + '"'); return; }
      e.preventDefault();
      isOpen(menu) && !menu._s4closing ? close(menu) : open(menu, anchor);
    });
    anchor.addEventListener('keydown', function (e) { var menu = find(); if (menu && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); open(menu, anchor); } });
  });
  S4.register('menu', '.s4-menu', function (menu) {
    /* manual: we close it ourselves (animated), so a click on the open menu's own button toggles instead of reopening */
    menu.setAttribute('popover', 'manual');
    if (!menu.getAttribute('role')) menu.setAttribute('role', 'menu');
    ready(menu);
    /* an open menu taken out of the page: its button says so, and what had the focus gives it back */
    S4.util.live(menu, function () { return function () {
      var a = menu._s4anchor, was = isOpen(menu); gone(menu);
      if (a) a.setAttribute('aria-expanded', 'false');
      if (was) S4.util.back([a]);
    }; });
    /* light dismiss (click outside) closes through the popover API: keep aria-expanded in sync */
    menu.addEventListener('toggle', function (e) { if (e.newState === 'closed' && menu._s4anchor) menu._s4anchor.setAttribute('aria-expanded', 'false'); });
    menu.addEventListener('click', function (e) {
      var item = e.target.closest('.s4-menu-item'); if (!item || !menu.contains(item)) return;
      if (item.dataset.submenu) { openSub(item, false); return; }
      var role = item.getAttribute('role');
      if (role === 'menuitemradio') menu.querySelectorAll('[role="menuitemradio"]').forEach(function (r) { r.setAttribute('aria-checked', r === item); });
      var value = item.value || item.dataset.value || item.textContent.trim();
      if (role === 'menuitemcheckbox') {   /* the menu stays open: a person sets several (0141, GitHub #49) */
        var on = item.getAttribute('aria-checked') !== 'true'; item.setAttribute('aria-checked', on);
        S4.util.emit(menu, 's4-change', { value: value, checked: on, item: item }); return;
      }
      S4.util.emit(menu, 's4-select', { value: value, item: item });
      var top = ancestors(menu).pop();
      close(menu, !top);
      if (top) close(top);   /* chose in a submenu: the whole chain closes, focus goes back to where it all started */
    });
    var typed = '', typedAt = 0;
    menu.addEventListener('keydown', function (e) {
      var list = items(menu), i = list.indexOf(document.activeElement);
      var rtl = S4.util.rtl(menu), toward = rtl ? 'ArrowLeft' : 'ArrowRight', back = rtl ? 'ArrowRight' : 'ArrowLeft';
      var cur = document.activeElement;
      if ((e.key === toward || e.key === 'Enter' || e.key === ' ') && cur && cur.dataset && cur.dataset.submenu && menu.contains(cur)) { e.preventDefault(); openSub(cur, true); return; }
      if (e.key === back && menu._s4parent) { e.preventDefault(); close(menu); return; }
      var n = list.length, to = { ArrowDown: i + 1, ArrowUp: i - 1 + n, Home: 0, End: n - 1 }[e.key];
      if (to != null) { e.preventDefault(); list[to % n].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); close(menu); }
      else if (e.key === 'Tab') { close(ancestors(menu).pop() || menu, false); }
      else if (e.key.length === 1 && /\S/.test(e.key)) {
        typed = (Date.now() - typedAt > 600 ? '' : typed) + e.key.toLowerCase(); typedAt = Date.now();
        var hit = list.find(function (x) { return x.textContent.trim().toLowerCase().indexOf(typed) === 0; }); if (hit) hit.focus();
      }
    });
  });
  document.addEventListener('pointerdown', function (e) {
    document.querySelectorAll('.s4-menu').forEach(function (m) {
      if (!isOpen(m) || m._s4closing || m.contains(e.target)) return;
      if (openChildren(m).some(function (c) { return c.contains(e.target); })) return;   /* inside one of its submenus */
      if (m._s4anchor && m._s4anchor.contains(e.target)) return;   /* a click on the anchor toggles it */
      close(m, false);
    });
  }, true);
  /* core keeps an open menu on its anchor while anything scrolls or the window resizes; once the anchor has left the screen the menu closes (focus back on it, unscrolled) */
  document.addEventListener('s4-anchor-out', function (e) { if (e.target.classList.contains('s4-menu')) close(e.target); });

})();
