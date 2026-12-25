/* Site behaviour (issue 53): the header's glass, the phone menu and docs panel, the pricing period, the comparison
   table on a phone, and the "on this page" contents that follow the reader.
   - .s4-site-header: data-scrolled while content is under it (glass.css turns it into glass).
   - .s4-site-menu-button: opens a floating glass panel (.s4-site-menu, made from the header's links and actions when
     the page has none) with Pop, under the header and its button (--_below). Escape, a tap outside, choosing a link or
     growing past 840 close it; focus goes back to the button. It is a disclosure (aria-expanded), not a modal.
   - [data-site-panel="id"] on a button: the same for another panel (the docs sidebar on a phone).
   - [data-period] on a joined capsule group: each element with data-period-<value> in the same section shows that text.
   - .s4-compare: its button group (values 1..4) picks the plan column shown under 600.
   - .s4-toc: the link of the section being read gets aria-current="location".
   - .s4-site-nav links to sections of this page: the same, never while the hero is in view (decision 0066). */
(function () {
  var wide = window.matchMedia('(width >= 840px)');

  /* ---------- tables on the site bundle (decision 0066) ----------
     The site runtime leaves table.js out; a site table still needs its column names on each cell to stack on a
     phone. Only when table.js is absent, and a cell's own data-label always wins. */
  if (!S4.table) S4.register('site-table', 'table.s4-table', function (t) {
    var heads = S4.util.all(t, 'thead th').map(function (th) { return th.textContent.trim(); });
    S4.util.all(t, 'tbody tr, tfoot tr').forEach(function (tr) {
      Array.prototype.forEach.call(tr.cells, function (td, i) { if (heads[i] && !td.hasAttribute('data-label')) td.setAttribute('data-label', heads[i]); });
    });
    var p = t.querySelector('thead th[data-primary]');
    if (p) S4.util.all(t, 'tbody tr').forEach(function (tr) { var c = tr.cells[p.cellIndex]; if (c) c.setAttribute('data-primary', ''); });
  });

  /* look (S4.util.measure) now, and as the page scrolls or changes size */
  function follow(look, signal) {
    var at = function () { S4.util.measure(look); }, o = { passive: true, signal: signal };
    window.addEventListener('scroll', at, o); window.addEventListener('resize', at, o); at();
  }

  /* ---------- a floating panel opened by a button ---------- */
  function panel(button, el) {
    if (button._s4panel) return; button._s4panel = el;
    if (!el.id) el.id = 's4-panel-' + Math.random().toString(36).slice(2, 8);
    button.setAttribute('aria-controls', el.id);
    button.setAttribute('aria-expanded', 'false');
    function isOpen() { return el.hasAttribute('data-open'); }
    function open() {
      if (isOpen()) return;
      /* under the header and under its button, whichever is lower (site.css reads --_below; issue #32) */
      var h = document.querySelector('.s4-site-header');
      el.style.setProperty('--_below', Math.max(button.getBoundingClientRect().bottom, h ? h.getBoundingClientRect().bottom : 0) + 'px');
      el.setAttribute('data-open', '');
      button.setAttribute('aria-expanded', 'true');
      S4.transition.emerge(el, { from: button });
      var first = el.querySelector('[aria-current]:not([aria-current="false"]), a[href], button:not([disabled])');
      if (first && !S4.util.typable(first)) first.focus({ preventScroll: true });
      document.addEventListener('pointerdown', outside, true);
      document.addEventListener('keydown', key);
    }
    function close(returnFocus) {
      if (!isOpen()) return;
      button.setAttribute('aria-expanded', 'false');
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', key);
      if (returnFocus) button.focus({ preventScroll: true });
      S4.transition.emerge(el, { open: false }).then(function (done) {
        if (done && button.getAttribute('aria-expanded') === 'false') el.removeAttribute('data-open');
      });
    }
    function outside(e) { if (!el.contains(e.target) && !button.contains(e.target)) close(false); }
    function key(e) { if (e.key === 'Escape') { e.preventDefault(); close(true); } }
    button.addEventListener('click', function () { if (isOpen()) close(false); else open(); });
    el.addEventListener('click', function (e) { if (e.target.closest('a[href]')) close(false); });
    el.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !el.contains(e.relatedTarget) && e.relatedTarget !== button) close(false);
    });
    /* the button is gone (or the window grew past it): the panel closes at once */
    function shut() { if (!isOpen()) return; el.removeAttribute('data-open'); button.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', key); }
    S4.util.live(button, function (signal) { wide.addEventListener('change', function () { if (wide.matches) shut(); }, { signal: signal }); return shut; });
  }

  /* ---------- header ---------- */
  S4.register('site-header', '.s4-site-header', function (header) {
    var sentinel = S4.util.own(document.createElement('div'));
    sentinel.setAttribute('aria-hidden', 'true');
    sentinel.style.cssText = 'display:block;height:0;margin:0;padding:0;border:0;flex:none';
    S4.util.live(header, function (signal) {
      header.parentNode.insertBefore(sentinel, header);
      follow(function () { var under = sentinel.getBoundingClientRect().top < -0.5; return function () { header.toggleAttribute('data-scrolled', under); }; }, signal);
      return function () { sentinel.remove(); };
    });

    var button = header.querySelector('.s4-site-menu-button');
    if (!button) return;
    var menu = button.getAttribute('aria-controls') && document.getElementById(button.getAttribute('aria-controls'));
    if (!menu) {
      /* made from the header's own links and actions. It sits after the header, not inside it: a glass panel inside the
         glass header would only blur the header */
      menu = S4.util.own(document.createElement('nav'));
      menu.className = 's4-site-menu';
      menu.setAttribute('aria-label', button.getAttribute('aria-label') || 'Menu');
      var links = header.querySelector('.s4-site-nav ul');
      if (links) {
        var ul = links.cloneNode(true);
        ul.className = 's4-site-menu-links';
        ul.querySelectorAll('.s4-button').forEach(function (b) { b.setAttribute('data-size', 'm'); });
        menu.appendChild(ul);
      }
      var actions = header.querySelector('.s4-site-actions');
      if (actions && actions.children.length) {
        var row = document.createElement('div');
        row.className = 's4-site-menu-actions';
        Array.prototype.forEach.call(actions.children, function (a) {
          if (a === button || a.classList.contains('s4-site-menu-button') || a.hasAttribute('data-keep')) return;   /* a kept action stays in the header above the menu: never twice (GitHub #38) */
          var c = a.cloneNode(true);
          c.removeAttribute('data-keep');
          c.removeAttribute('id');
          if (c.matches('.s4-button[data-variant="text"]')) c.setAttribute('data-variant', 'tonal');
          row.appendChild(c);
        });
        if (row.children.length) menu.appendChild(row);
      }
      S4.util.live(header, function () { header.parentNode.insertBefore(menu, header.nextSibling); return function () { menu.remove(); }; });
    }
    menu.classList.add('s4-glass');
    panel(button, menu);
  });

  /* ---------- other panels (the docs sidebar on a phone) ---------- */
  S4.register('site-panel', '[data-site-panel]', function (button) {
    var el = document.getElementById(button.getAttribute('data-site-panel'));
    if (!el) return;
    el.classList.add('s4-site-panel');
    panel(button, el);
  });

  /* ---------- pricing period ---------- */
  S4.register('site-period', '[data-period]', function (group) {
    function show(value) {
      var root = group.closest('[data-period-scope], .s4-site-section, main') || document;
      /* prices roll (decision 0093). Every key's place is read before the first one changes: one layout, not one per key (issue 24) */
      var els = root.querySelectorAll('[data-period-' + value + ']'), shown = [].map.call(els, function (el) { return el.getClientRects().length; });
      els.forEach(function (el, i) { S4.transition.roll(el, el.getAttribute('data-period-' + value), shown[i]); });
    }
    group.addEventListener('s4-change', function (e) { if (e.detail && typeof e.detail.value === 'string') show(e.detail.value); });
    var on = group.querySelector('[aria-pressed="true"][value]');
    if (on) show(on.value);
  });

  /* ---------- comparison table on a phone ---------- */
  S4.register('site-compare', '.s4-compare', function (c) {
    var group = c.querySelector(':scope > .s4-button-group');
    if (!group) return;
    var on = group.querySelector('[aria-pressed="true"][value]');
    if (on && !c.dataset.show) c.dataset.show = on.value;
    group.addEventListener('s4-change', function (e) { if (e.detail && e.detail.value) c.dataset.show = e.detail.value; });
  });

  /* ---------- the header on a one-page site (decision 0066) ----------
     Links to sections of this page mark the section being read (aria-current="location"), and nothing while the
     first section (the hero) fills the top: the home page never opens with a nav item already selected. A link to
     another page keeps the aria-current="page" the markup gives it. */
  S4.register('site-spy', '.s4-site-header', function (header) {
    var links = Array.prototype.filter.call(header.querySelectorAll('.s4-site-nav a[href^="#"]'), function (a) { return a.hash.length > 1 && document.getElementById(decodeURIComponent(a.hash.slice(1))); });
    if (!links.length) return;
    links.forEach(function (a) { if (a.getAttribute('aria-current') === 'page') a.removeAttribute('aria-current'); });
    var first = document.querySelector('main .s4-site-section');
    function look() {
      var line = window.innerHeight * 0.4, current = null;
      links.forEach(function (a) {
        var t = document.getElementById(decodeURIComponent(a.hash.slice(1)));
        if (!t || t === first || t.contains(first) || (first && first.contains(t))) return;
        var r = t.getBoundingClientRect(); if (r.top <= line && r.bottom > line) current = a;
      });
      return function () { links.forEach(function (a) { if (a === current) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); }); };
    }
    S4.util.live(header, function (signal) { follow(look, signal); });
  });

  /* ---------- on this page ---------- */
  S4.register('site-toc', '.s4-toc', function (toc) {
    var links = Array.prototype.filter.call(toc.querySelectorAll('a[href^="#"]'), function (a) { return a.hash.length > 1 && document.getElementById(decodeURIComponent(a.hash.slice(1))); });
    if (!links.length) return;
    var targets = links.map(function (a) { return document.getElementById(decodeURIComponent(a.hash.slice(1))); });
    function look() {
      var line = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + 8, current = 0;
      targets.forEach(function (t, i) { if (t.getBoundingClientRect().top <= line) current = i; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = targets.length - 1;
      return function () { links.forEach(function (a, i) { if (i === current) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); }); };
    }
    S4.util.live(toc, function (signal) { follow(look, signal); });
  });
})();
