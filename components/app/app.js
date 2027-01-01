/* App shell behaviour.
   - The nav bar and nav rail of one .s4-app show the same destinations: when one changes, the other follows (same index).
   - Views: if the chosen item has data-view="bills" and the app has <section class="s4-view" data-view="bills">, that
     view takes the current one's place at once and slides in from the side you're heading (Switch; on a touch screen the pressed item
     is drawn first and the view comes in the frame after), the page scrolls to the top, and the top app bar title takes the
     view's data-title. Fires s4-change { view, previous } on the .s4-app just before the view shows, so what a handler fills in is
     drawn with it.
   - The last call wins (decision 0141): the app's views and pages are one stage with one change running at a time. A click, a
     go(), a page opened or Back takes over from a change still running, and the screen, its title, the highlight, the address
     and the focus agree once it settles. A click on the highlighted item puts its view back if another one shows.
   - S4.app.go(app, name) switches views from code (e.g. a "See All" link, a shortcut like mod+comma): focus moves to the
     new view (a region named by its data-title), so the next Tab starts there. A switch from the navigation keeps focus
     on the navigation item; focus left inside the view that went away also moves to the new view, never to <body>.
     It returns a promise: true once the view is on screen and can be used (its slide may still be landing), false when it will not be
     (a later call took over, a handler refused, no such view). S4.pages.open and back answer the same way (decision 0145).
   - Deep links: nav items are <a href="#name">, so the URL follows the view; on load, #name opens that view.
   - Getting past the chrome (decision 0084): every app shell gets a skip link as the first Tab stop ("Skip to Content",
     hidden until it has the focus; Enter puts the focus on main). Nothing to write in markup. F6 region cycling for
     desktop apps is in desktop/desktop.js.
   - The keyboard (decision 0127): in Chromium the shell adds interactive-widget=resizes-content to the viewport, so the
     on-screen keyboard shortens the window instead of covering a bottom panel or the nav bar.
   - Scrollbars (decision 0134): a scroller carries data-s4-scrolling while it scrolls and a moment after, so its scrollbar
     shows however it was scrolled (base.css draws the pill).
   - Back and Forward (decision 0076): the screen follows the URL both ways. A hash that names a view of the app (or no hash:
     the view the app started on) switches to that view when the browser's Back or Forward, the phone's Back gesture or a
     script (location.hash = '#forms') changes it; any open page closes first. */
(function () {
  /* shared axis lives in motion/motion.js (S4.transition.sharedAxis) */

  function views(app) { return S4.util.all(app, '.s4-view[data-view]'); }
  function find(app, name) { return views(app).filter(function (v) { return v.dataset.view === name; })[0]; }

  /* the view itself takes the focus (never a field in it, decision 0049): a region named by its title */
  function focusView(view) {
    if (!view.hasAttribute('tabindex')) view.setAttribute('tabindex', '-1');
    if (!view.hasAttribute('aria-label') && !view.hasAttribute('aria-labelledby') && view.dataset.title) view.setAttribute('aria-label', view.dataset.title);
    view.focus({ preventScroll: true });
  }
  /* ---------- the stage (decision 0141) ----------
     aim: the screen the app is heading to, set at once (null at rest); due: its swap has not come yet, so the title and the
     scroll position it will bring (title, y) are not on screen; along: what changes with it outside the screen; n counts the changes. */
  function stage(app) { return app._s4stage || (app._s4stage = { along: [], n: 0 }); }
  /* live lists, which the browser keeps: asked for several times a tap, and a selector would walk the whole app each time (decision 0145) */
  function screens(app) {
    var all = [];
    ['s4-view', 's4-subpage'].forEach(function (c) { [].push.apply(all, app.getElementsByClassName(c)); });
    return all.filter(function (v) { return !v.parentElement.closest('.s4-view, .s4-subpage'); });
  }
  function aim(app) { return stage(app).aim || screens(app).filter(function (v) { return !v.hidden; })[0] || null; }
  /* the view the app is on: under any open page */
  function base(app) { var p = app._s4pages, e = p && p.stack.filter(function (x) { return x.from; })[0]; return e ? e.from : aim(app); }
  function scroller(app) { return app.hasAttribute('data-window') && app.querySelector(':scope > .s4-app-body') || document.scrollingElement; }
  function scrollTo(app, y) { scroller(app).scrollTo({ top: y || 0, behavior: 'instant' }); }
  /* data-current on the shell names the view it is on, from the moment that view shows (decision 0138): an app's CSS styles by it,
     at no cost, where .s4-app:has(.s4-view…) makes every change in the app restyle all of it. An open page keeps it (data-sub) */
  function current(app, name) { if (name) app.setAttribute('data-current', name); }
  /* the one way a screen changes. dir 0: at once. o: swap() runs as the new screen comes in (at the end of the tap; on a touch screen the
     frame after it), y the scroll position, along, title. It answers true once the screen can be used, false when a later call took over */
  function turn(app, to, dir, o) {
    var s = stage(app), n = ++s.n, from = null, along = (o.along || []).concat(s.along);
    screens(app).forEach(function (v) { if (v !== to && !v.hidden) { if (from) from.hidden = true; from = v; } });
    if (from && !to.hidden) { from.hidden = true; from = null; }
    if (s.wait) s.wait(false);
    s.back = 0; s.used = new Promise(function (done) { s.wait = done; });
    s.aim = to; s.due = true; s.title = o.title; s.y = o.y; s.along = along = along.filter(function (e, i) { return e && along.indexOf(e) === i; });
    function rest() { if (s.n === n) { s.aim = 0; s.along = []; } }
    /* every write first, then what asks for the layout: the focus and the scroll position (decision 0145) */
    function swap() { s.due = false; to.hidden = false; current(app, (base(app) || to).dataset.view); o.swap(); scrollTo(app, o.y); s.wait(true); }
    if (!dir) {
      (s.anims || []).forEach(function (a) { a.cancel(); }); s.anims = []; s.turn = 0;
      if (from) from.hidden = true;
      if (to.parentElement) to.parentElement.removeAttribute('data-s4-switching');   /* a slide cut short leaves its box uncut */
      swap(); rest();
    } else S4.transition.sharedAxis(from, to, dir, s, swap, along).then(rest);
    return s.used;
  }
  function show(app, name, dir) {
    var to = find(app, name);
    if (!to) return false;
    if (S4.pages) S4.pages.reset(app);   /* a destination was chosen: any pushed page closes first */
    var s = stage(app), from = aim(app), a = document.activeElement, title = to.dataset.title, bar = app.querySelector('.s4-top-app-bar .s4-app-bar-title'), move = app._s4goFocus;
    var left = screens(app).filter(function (v) { return v !== to && !v.hidden; });
    if (s.aim === to || (from === to && !left.length)) { s.move = s.move || move; return true; }   /* already there, or on the way */
    app._s4goFocus = false; s.move = move;
    /* the title and the scroll reset wait for the moment of the swap, so the old view doesn't jump while it fades out */
    turn(app, to, dir || 1, { title: title, swap: function () {   /* a title that changes cross-fades with the views (round 0067, decision 0145) */
      if (title && bar) S4.transition.swap(bar, title, null, true);   /* not asked whether it shows: that would lay the new view out once more */
      a = document.activeElement;
      if (s.move || !a || a === document.body || left.some(function (v) { return v.contains(a); })) focusView(to);
    } });
    S4.util.emit(app, 's4-change', { value: name, view: name, previous: from && from !== to ? from.dataset.view : null });
    return true;
  }
  /* go to a view: its navigation item is clicked for the app's own handlers (which may refuse with preventDefault), and the
     address is written here, at once, never by the link a moment later (it would cut off a page opened in between) */
  function visit(app, name, write) {
    var v = find(app, name), target = app.querySelector('.s4-nav-item[data-view="' + name + '"]');
    if (!v) { if (target) target.click(); return false; }
    app._s4goFocus = true;
    if (target) {
      var veto = function (e) { e.preventDefault(); };
      window.addEventListener('click', veto, { once: true });
      target.click();
      window.removeEventListener('click', veto);
    }
    else if (base(app) === v && S4.pages) S4.pages.home(app);   /* the view under the open page, with no item to click: back to its start */
    if (base(app) !== v && (!target || target.getAttribute('aria-current') === 'page')) show(app, name, 1);
    if (aim(app) === v) {
      if (app._s4goFocus && !v.hidden && !v.contains(document.activeElement)) focusView(v);   /* already there: the view still takes the focus */
      if (write && app.querySelector('.s4-nav-item[data-view][href^="#"]') && (location.hash.slice(1) || app._s4home) !== name) location.hash = name;
    }
    app._s4goFocus = false;
    return base(app) === v && (stage(app).back || stage(app).used || true);
  }
  /* the screen follows the address: Back, Forward, a script or a typed address */
  function follow(app) {
    var want = decodeURIComponent(location.hash.slice(1)).split('/')[0] || app._s4home, now = base(app);
    if (app.isConnected && !(now && now.dataset.view === want) && find(app, want)) visit(app, want);
  }

  function mirror(app, source, index) {
    app.querySelectorAll('.s4-nav-bar, .s4-nav-rail').forEach(function (nav) {
      if (nav === source || nav.closest('.s4-app') !== app) return;
      nav.querySelectorAll('.s4-nav-item').forEach(function (x, i) { if (i === index) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
    });
  }

  S4.app = {
    go: function (app, name) { return Promise.resolve(visit(app, name, true)); },
    _k: { stage: stage, aim: aim, base: base, turn: turn, follow: follow, scroller: scroller, scrollTo: scrollTo }   /* shared with page.js: views and pages are one stage */
  };

  /* ---------- getting past the chrome (decision 0084) ---------- */
  function mainOf(app) {
    var all = app.querySelectorAll('main, [role="main"]');
    for (var i = 0; i < all.length; i++) if (all[i].getClientRects().length && !all[i].closest('[hidden]')) return all[i];
    return all[0] || null;
  }
  function toMain(app) {
    var m = mainOf(app); if (!m) return false;
    if (!m.hasAttribute('tabindex')) m.setAttribute('tabindex', '-1');
    m.focus({ preventScroll: true });
    m.scrollIntoView({ block: 'nearest' });
    return true;
  }
  /* the skip link: a real Orion pill (base.css), first in the document so it is the first Tab stop; a page that wrote its own keeps it */
  function skipLink(app) {
    var m = mainOf(app);
    if (!m || document.querySelector('.s4-skip-link')) return;
    if (!m.id) m.id = 's4-main';
    var a = S4.util.own(S4.util.el('a', 's4-skip-link')); a.href = '#' + m.id; S4.util.words(app).to(a, '', 'Skip to Content');
    a.setAttribute('data-s4-skip-link', '');
    /* the link never changes the address (an app's views and pages live in the hash): it moves the focus */
    a.addEventListener('click', function (e) { if (toMain(app)) e.preventDefault(); });
    document.body.insertBefore(a, document.body.firstChild);
    return function () { a.remove(); };   /* it goes with its app */
  }

  /* the on-screen keyboard shortens the window (decision 0127): an app's bottom panel, nav bar and FAB stay above it on Android
     as they do on an iPhone. Said in the viewport only where the browser knows the key (Chromium has navigator.virtualKeyboard):
     Safari reports an unknown viewport key as an error */
  function keyboard() {
    var m = document.querySelector('meta[name="viewport"]');
    if (m && navigator.virtualKeyboard && !/interactive-widget/.test(m.content)) m.content += ', interactive-widget=resizes-content';
  }
  /* a scroller shows its scrollbar while it scrolls (decision 0134, base.css): by the wheel, the keys or a finger, it carries
     data-s4-scrolling while it moves and for --s4-motion-linger after, then its pill fades out. Only where base.css draws the
     pill: a pointer (a touch screen's scrollbars are the system's), in Chromium or Firefox (Safari keeps its own); the page
     itself is marked on <html>. One passive listener for every scroller, an attribute written only when it changes. */
  if (matchMedia('(hover: hover)').matches && window.CSS && CSS.supports && (CSS.supports('-webkit-app-region', 'drag') || !CSS.supports('selector(::-webkit-scrollbar)'))) {
    var still = new WeakMap(), met = new WeakSet(), linger = 0, over = null, page = document.documentElement;
    /* what scrolls is marked once (data-s4-scroller, <body> for the page), and only that fades its pill (base.css): looked for under
       the pointer when the browser is idle, so nothing is laid out for it */
    var idle = window.requestIdleCallback || function (f) { setTimeout(f, 50); };   /* Safari has none unless it is turned on, nor may a web view */
    var mark = function (x) { if (x && x.setAttribute && !x.hasAttribute('data-s4-scroller')) x.setAttribute('data-s4-scroller', ''); };
    var look = function () {
      for (var x = over; x && x !== page && !met.has(x); x = x.parentElement) {   /* each element once: one that scrolls only later is marked as it does */
        var s = x === document.body ? document.scrollingElement || page : x;
        met.add(x);
        if ((s === page || /auto|scroll/.test(getComputedStyle(s).overflow)) && (s.scrollHeight > s.clientHeight || s.scrollWidth > s.clientWidth)) mark(x);
      }
      over = null;
    };
    document.addEventListener('pointerover', function (e) { if (!over) idle(look); over = e.target; }, { capture: true, passive: true });
    document.addEventListener('scroll', function (e) {
      var t = e.target.nodeType === 9 ? page : e.target;
      if (!t.setAttribute) return;
      mark(t === page ? document.body : t);
      if (!t.hasAttribute('data-s4-scrolling')) t.setAttribute('data-s4-scrolling', '');
      clearTimeout(still.get(t));
      still.set(t, setTimeout(function () { t.removeAttribute('data-s4-scrolling'); }, linger || (linger = parseFloat(S4.util.css('--s4-motion-linger')) || 700)));
    }, { capture: true, passive: true });
  }
  /* the keyboard brought a control in under something that floats over the page (a FAB, a selection bar, a docked toolbar): it
     moves clear of it (decision 0141); the bars themselves are the page's scroll padding (app.css) */
  document.addEventListener('focusin', function (e) {
    var el = e.target; if (!el.matches('.s4-app :focus-visible')) return;
    requestAnimationFrame(function () {
      var r = el.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), b = t && t.closest('.s4-fab, .s4-selection-bar, .s4-toolbar'), p = el;
      if (!b || b.contains(el)) return;
    while ((p = p.parentElement) && !(p.scrollHeight > p.clientHeight && /auto|scroll/.test(getComputedStyle(p).overflowY)));
    (p || document.scrollingElement).scrollBy({ top: r.bottom - b.getBoundingClientRect().top + 8, behavior: 'instant' });
    });
  });
  S4.register('app', '.s4-app', function (app) {
    if (app === document.querySelector('.s4-app')) {   /* one shell per page has the skip link; <html> says that the page itself scrolls under its bars (app.css) */
      keyboard();
      S4.util.live(app, function () {
        var undo = skipLink(app), root = document.documentElement; root.toggleAttribute('data-s4-app', app.matches('body > :not([data-window])'));
        return function () { root.removeAttribute('data-s4-app'); if (undo) undo(); };
      });
    }
    /* start with only the current destination's view visible */
    var cur = app.querySelector('.s4-nav-item[aria-current="page"][data-view]');
    var list = views(app);
    /* the view an address without a # means: the current destination as written, else the first view, also when the app starts on a
       deep link (Back past it goes there) */
    var home = app._s4home = cur ? cur.dataset.view : list.length ? list[0].dataset.view : '';
    /* deep links: #name in the URL opens that view (reload, shared links); the nav follows */
    var hash = decodeURIComponent(location.hash.slice(1)).split('/')[0];   /* #view or #view/page/id (page.js) */
    if (hash && find(app, hash)) {
      app.querySelectorAll('.s4-nav-item[data-view]').forEach(function (x) {
        if (x.dataset.view === hash) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current');
      });
      var t = find(app, hash).dataset.title;
      var bar = app.querySelector('.s4-top-app-bar .s4-app-bar-title');
      if (t && bar) S4.transition.swap(bar, t);
      home = hash;
    }
    list.forEach(function (v) { v.hidden = v.dataset.view !== home; });
    if (list.length) current(app, home);
    S4.util.live(app, function (signal) { window.addEventListener('hashchange', function () { follow(app); }, { signal: signal }); });
    /* the highlighted item was clicked and another view shows (a script put it there): its view comes back */
    app.addEventListener('click', function (e) {
      var x = !e.defaultPrevented && e.target.closest && e.target.closest('.s4-nav-item[aria-current="page"][data-view]'), v = x && base(app);
      if (v && v.dataset.view !== x.dataset.view) show(app, x.dataset.view, 1);
    });
    /* the window got narrower and what had the focus went (the rail, a list whose detail is open): the same place in the bar has it, else main (round 162) */
    app.addEventListener('focusout', function (e) {
      var x = e.target;
      requestAnimationFrame(function () { if (x.isConnected && !x.getClientRects().length) S4.util.back(S4.util.all(app, '.s4-nav-item[data-view="' + x.dataset.view + '"]')); });
    });
    app.addEventListener('s4-change', function (e) {
      var nav = e.target;
      if (!nav.matches || !nav.matches('.s4-nav-bar, .s4-nav-rail') || !e.detail || !e.detail.item) return;
      var view = e.detail.item.dataset.view, now = base(app), i = e.detail.index;
      mirror(app, nav, i);
      /* from the side you are heading: after or before the item of the view you are on */
      if (view) show(app, view, [].findIndex.call(nav.querySelectorAll('.s4-nav-item'), function (x) { return now && x.dataset.view === now.dataset.view; }) > i ? -1 : 1);
    });
  });
})();
