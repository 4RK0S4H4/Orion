/* Pages: going somewhere (decision 0050). A page is a full screen you push into from a view or another page, with a
   Back button in the top app bar, its own title, its own URL and the phone's Back gesture.
     <section class="s4-view" data-view="inbox" data-title="Inbox"> … </section>
     <section class="s4-subpage" data-page="message" data-title="Message" hidden> … </section>     (a sibling of the views)
     <button data-page-open="message" data-page-id="42" data-page-title="Invoice for October">   opens it
     <button data-page-back>                                                                    goes back (so does the bar's Back)
   - S4.pages.open(app, name, { id, title }) / S4.pages.back(app) / S4.pages.home(app) / S4.pages.current(app) -> { name, id } | null
     The first three return a promise: true once the screen they lead to can be used, false when it will not come (a later call
     took over, the page's s4-open handler refused it, nothing to go back to).
   - The page fires s4-open { id, from } just before it shows (fill it from your data there; set its data-title to
     name it in the bar) and s4-close when left.
   - The URL becomes #view/page/id; opening that link (or reloading) lands on the page, and Back returns to its view.
   - While a page is open the app has data-sub: the top app bar shows Back and the page's title, and on a phone the
     bottom navigation bar steps aside (a pushed page is not a destination). The rail stays on wide screens.
   - Coming back keeps your place: the scroll position of the view you left is restored once it shows again, and focus
     returns to the thing that opened the page (the trigger passed as opts.from, else the focused or last tapped
     control in the view), or to the view itself when that is gone. Focus never drops to <body>.
   - S4.pages.sub(app, { title, close }) gives the same chrome, URL-less, to something that swaps content itself
     (the list-detail split under 840 uses it), so every "one level in" behaves the same. It returns a function that
     renames it while it is open (the bar's title cross-fades).
   Motion: Switch (forward going in, back coming out). Opening a page never focuses a field (decision 0049). */
(function () {
  var S4 = window.S4, K = S4.app._k;   /* views and pages are one stage (app.js, decision 0141): a page opened while a view is still changing takes over from it */
  function st(app) { return app._s4pages || (app._s4pages = { stack: [], base: null }); }
  function bar(app) { return app.querySelector('.s4-top-app-bar'); }
  function backButton(app) {
    var b = bar(app); if (!b) return null;
    var k = b.querySelector('.s4-app-bar-back');
    if (!k) {
      k = document.createElement('button'); k.type = 'button'; k.className = 's4-icon-button s4-app-bar-back'; k.hidden = true;
      k.setAttribute('aria-label', 'Back'); k.setAttribute('data-page-back', '');
      k.innerHTML = '<span class="s4-icon" data-icon="back"></span>';
      b.insertBefore(k, b.firstChild);
      if (S4.init) S4.init(k);
    }
    return k;
  }
  /* the top app bar and the app follow the stack */
  function chrome(app) {
    var s = st(app), top = s.stack[s.stack.length - 1], k = backButton(app), t = bar(app) && bar(app).querySelector('.s4-app-bar-title');
    if (s.stack.length) app.dataset.sub = s.stack.length; else delete app.dataset.sub;
    if (k) k.hidden = !top;
    if (t) {
      if (top) keep(app);
      if (s.base != null) say(t, top && top.title || s.base);
      if (!top) s.base = null;
    }
  }
  /* written at once, over any words still cross-fading in the bar */
  function say(t, text) { t._s4to = t.textContent = text; }
  /* the view's own title, to come back to: the one on its way when the view is still changing */
  function keep(app) {
    var s = st(app), k = K.stage(app), t = bar(app) && bar(app).querySelector('.s4-app-bar-title');
    if (t && s.base == null) s.base = (k.aim && k.due && k.title) || t.textContent;
  }
  /* what changes in the chrome with a page: the title and Back, and on a phone the nav bar when the first page opens or
     the last one closes; they fade with the views (round 0067) */
  function along(app, edge) {
    var b = bar(app), list = b ? [b.querySelector('.s4-app-bar-title-group') || b.querySelector('.s4-app-bar-title'), backButton(app)] : [];   /* Back is made on the first page */
    var nav = edge && app.querySelector(':scope > .s4-nav-bar');
    if (nav) list.push(nav);
    return list;
  }
  function shown(app) {
    var s = st(app);
    for (var i = s.stack.length - 1; i >= 0; i--) if (s.stack[i].el) return s.stack[i].el;
    return K.aim(app);
  }
  function viewName(app) { var v = K.base(app); return v ? v.dataset.view || '' : ''; }
  var FOCUSABLE = 'a[href],button,input,select,textarea,summary,[tabindex]';
  /* the control that opened a page: passed in, focused, or last tapped inside the view being left */
  function opener(app, from, given) {
    var c = [given, document.activeElement, app._s4tapped];
    for (var i = 0; i < c.length; i++) {
      var el = c[i]; if (!el || el === document.body || !el.closest) continue;
      el = el.closest(FOCUSABLE) || el;
      if (i === 0 || !from || from.contains(el) || (bar(app) && bar(app).contains(el))) return el;   /* the one passed in, or in the view or its top bar */
    }
    return null;
  }
  /* back where you were: focus the opener if it is still there and visible, else the view, never <body> */
  function refocus(app, entry, to) {
    var el = entry.opener;
    el = el && el.getClientRects().length ? el.matches(FOCUSABLE) ? el : el.querySelector(FOCUSABLE) : null;
    if (!el && entry.openerId && to) el = to.querySelector('[data-page-id="' + entry.openerId.replace(/"/g, '') + '"]');
    if (!el) { el = to || shown(app); if (el && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1'); }
    if (el) el.focus({ preventScroll: true });
  }
  function find(app, name) { return typeof name === 'string' ? app.querySelector('.s4-subpage[data-page="' + name + '"]') : name; }

  function open(app, name, opts) {
    opts = opts || {};
    var page = find(app, name); if (!page) return false;
    var s = st(app), k = K.stage(app), from = shown(app), id = opts.id == null ? '' : String(opts.id);
    if (from === page && page.dataset.pageId === id) { if (s.asked) s.asked.n = 0; return k.used || true; }   /* asked for again after a Back still on its way: it stays */
    for (var prev = null; from === page && (prev = s.stack.pop()) && !prev.el;) leave(app, prev);   /* what the page had open inside it closes first */
    var entry = { el: page, from: prev ? prev.from : from, id: id, scroll: prev ? prev.scroll : k.aim && k.due ? k.y : K.scroller(app).scrollTop, name: page.dataset.page,
      opener: prev ? prev.opener : opener(app, from, opts.from), openerId: prev ? prev.openerId : id };
    var oldId = page.dataset.pageId;
    s.stack.push(entry);
    page.dataset.pageId = id;
    /* the page's own s4-open handler fills it from the id, and may refuse (preventDefault): an id that is not there opens nothing,
       and the URL stays where it was instead of naming a page that does not exist (decision 0076) */
    if (!page.dispatchEvent(new CustomEvent('s4-open', { bubbles: true, cancelable: true, detail: { id: id, from: opts.from || null } }))) {
      s.stack.pop(); if (prev) s.stack.push(prev); chrome(app);
      if (oldId == null) delete page.dataset.pageId; else page.dataset.pageId = oldId;
      return false;
    }
    entry.title = opts.title || page.dataset.title || '';   /* the s4-open handler may have set data-title */
    keep(app);
    if (!opts.silent || !history.state) address(app, !opts.silent);
    var swap = function () { chrome(app); if (!page.hasAttribute('tabindex')) page.setAttribute('tabindex', '-1'); Promise.resolve().then(function () { page.focus({ preventScroll: true }); }); };
    return K.turn(app, page, opts.instant || from === page ? 0 : 1, { swap: swap, along: along(app, s.stack.length === 1) });
  }
  /* the address of what is on screen. A page's entry knows how many entries (up) lie between it and its view. An entry already as
     deep as the stack is this page's own: another item, or the page after a reload, takes its place, so no step is dead (GitHub #59) */
  function address(app, push) {
    var s = st(app), e = s.stack[s.stack.length - 1], now = history.state || {}, v = viewName(app), off = (location.hash.slice(1) || app._s4home || '') !== v;
    push = push && !(now.s4page >= s.stack.length);
    if (!e || !e.el) { if (off) history.replaceState(null, '', '#' + v); return; }
    if (push && s.stack.length === 1 && !now.s4page && v && off) history.replaceState(null, '', '#' + v);   /* Back from the page comes to its own view */
    history[push ? 'pushState' : 'replaceState']({ s4page: s.stack.length, up: push ? (s.stack.length > 1 || now.name ? now.up || now.s4page || 0 : 0) + 1 : now.up, name: e.name, id: e.id, title: e.title }, '', '#' + [v, e.name].concat(e.id ? [encodeURIComponent(e.id)] : []).join('/'));
  }
  /* something that swaps its own content (the split on a phone) borrows the chrome and the Back gesture */
  function sub(app, opts) {
    var s = st(app), e; opts = opts || {};
    s.stack.push(e = { el: null, title: opts.title || '', close: opts.close, scroll: K.scroller(app).scrollTop, opener: opener(app, null, opts.from) });
    history.pushState({ s4page: s.stack.length, up: ((history.state || {}).up || 0) + 1 }, '');
    chrome(app);
    /* renames it while it is open (the split's data-detail-title changed): the bar's title cross-fades (decision 0133) */
    return function (title) {
      var t = bar(app) && bar(app).querySelector('.s4-app-bar-title');
      e.title = title || '';
      if (t && s.stack[s.stack.length - 1] === e && t.textContent !== (e.title || s.base)) S4.transition.swap(t, e.title || s.base);
    };
  }
  function leave(app, entry, animate) {
    var s = st(app), to = entry.from;
    if (!entry.el) { if (entry.close) entry.close(); if (!animate) return; chrome(app); K.scrollTo(app, entry.scroll); refocus(app, entry, null); return; }
    S4.util.emit(entry.el, 's4-close', { id: entry.id });
    if (!animate) return;
    /* the page under it was opened again with another id since: it is filled for its own again */
    var under = s.stack[s.stack.length - 1];
    if (under && under.el && under.el.dataset.pageId !== under.id) { under.el.dataset.pageId = under.id; under.el.dispatchEvent(new CustomEvent('s4-open', { bubbles: true, cancelable: true, detail: { id: under.id, from: null } })); }
    var swap = function () { chrome(app); refocus(app, entry, to); };
    if (!to) { entry.el.hidden = true; swap(); K.scrollTo(app, entry.scroll); }
    else K.turn(app, to, -1, { swap: swap, y: entry.scroll, along: along(app, s.stack.length === 0) });
    }
  function popTo(app, depth) {
    var s = st(app);
    while (s.stack.length > depth) { var e = s.stack.pop(); leave(app, e, s.stack.length === depth); }   /* several levels at once: one change */
  }
  /* Back is the browser's: the screen follows when its popstate comes, a moment later. asked: how many entries are on their
     way back (so two quick presses never leave the app), and which change was the last one when they were asked for */
  function away(app, all) {
    var s = st(app), k = K.stage(app), q = s.asked, up; if (!s.stack.length) return false;
    if (!q || Date.now() - q.at > 1000) q = s.asked = { steps: 0, left: 0, done: [] };
    up = ((history.state || {}).up || s.stack.length) - q.steps; if (up < 1) return k.back || false;
    if (!all) up = 1;
    q.at = Date.now(); q.steps += up; q.left++; q.n = k.n;
    history.go(-up);
    return k.back = new Promise(function (done) { q.done.push(done); setTimeout(done, 2000, false); });   /* a step that finds nothing to go to says nothing */
  }
  function back(app) { return Promise.resolve(away(app)); }
  function home(app) { return Promise.resolve(away(app, true)); }
  /* a top-level destination was chosen while pages were open: they close at once, the view switch does the motion */
  function reset(app) {
    var s = st(app), all = s.stack, root = K.base(app);
    if (!all.length) { if (s.base != null) chrome(app); return; }   /* a page still leaving: its bar is put right now */
    s.stack = [];
    all.forEach(function (e) { if (e.el) { e.el.hidden = true; S4.util.emit(e.el, 's4-close', { id: e.id }); } else if (e.close) e.close(); });
    if (root) K.turn(app, root, 0, { y: K.scroller(app).scrollTop, swap: function () { chrome(app); } }); else chrome(app);
  }
  function current(app) { var s = st(app), e = s.stack[s.stack.length - 1]; return e && e.el ? { name: e.name, id: e.id } : null; }
  S4.pages = { open: function (app, name, opts) { return Promise.resolve(open(app, name, opts)); }, back: back, home: home, sub: sub, reset: reset, current: current, depth: function (app) { return st(app).stack.length; } };

  /* the address moved (Back, Forward, a link, a typed address): the screen follows it, and the Back that asked for it is told */
  function sync(app) {
    var k = K.stage(app), q = st(app).asked, done = q && q.left && q.done.shift(), was = k.back, stays = arrive(app);
    k.back = q && q.left ? was : 0;
    if (done) done(!!was && !stays && (k.used || true));   /* no was: a change since (turn) took over */
  }
  /* the page by its entry's own name and id. True: something asked for since stays on screen instead */
  function arrive(app) {
    var s = st(app), q = s.asked, e = history.state || {}, h = location.hash.slice(1).split('/'), top = s.stack[s.stack.length - 1];
    if (!e.name && h[1] && find(app, h[1])) e = { s4page: 1, name: h[1], id: decodeURIComponent(h[2] || '') };   /* a plain link to a page */
    var d = e.s4page || 0, same = function () { return d === s.stack.length && (!d || !e.name || (top.name === e.name && top.id === (e.id || ''))); };
    if (same() && viewName(app) === (decodeURIComponent(h[0]) || app._s4home)) return;
    if (q && q.left) {
      if (!--q.left) q.steps = 0;
      /* something was asked for after this Back: that stays on screen, and the address goes to it */
      if (q.n !== K.stage(app).n && Date.now() - q.at < 1000) {
        if (viewName(app)) history.replaceState(null, '', '#' + viewName(app));
        if (top && top.el) { var n = s.stack.length; address(app, true); if (n > 1) history.replaceState(Object.assign({}, history.state, { up: 1 }), ''); }
        return true;
      }
    }
    K.follow(app);
    if (d < s.stack.length) popTo(app, d);
  top = s.stack[s.stack.length - 1];
  if (e.name && !same()) {
    if (d === s.stack.length && !(top && top.el === find(app, e.name))) popTo(app, d - 1);
    if (!open(app, e.name, { id: e.id, title: e.title, silent: true })) address(app);
    }
  if (q) q.n = K.stage(app).n;
  }
window.addEventListener('popstate', function () {
  document.querySelectorAll('.s4-app').forEach(function (app) { if (app._s4pages || app.querySelector('.s4-subpage')) sync(app); });
  });

  S4.register('page', '.s4-app', function (app) {
    app.querySelectorAll('.s4-subpage').forEach(function (p) { p.hidden = true; });
    /* remember the last control tapped, for openers that call S4.pages.open from code */
    app.addEventListener('pointerdown', function (e) { var t = e.target.closest && e.target.closest(FOCUSABLE); app._s4tapped = t || e.target; }, true);
    app.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target : e.target.parentElement; if (!t) return;
      var b = t.closest('[data-page-back]');
      if (b && app.contains(b)) { e.preventDefault(); back(app); return; }
      var o = t.closest('[data-page-open]');
      if (o && app.contains(o)) { e.preventDefault(); open(app, o.dataset.pageOpen, { id: o.dataset.pageId, title: o.dataset.pageTitle, from: o }); return; }
      /* tapping the destination you are already in goes back to its start */
      var nav = t.closest('.s4-nav-item[aria-current="page"]');
      if (nav && st(app).stack.length) { e.preventDefault(); home(app); }
    });
    /* a link straight to a page: #view/page/id */
    var parts = decodeURIComponent(location.hash.slice(1)).split('/');
    if (parts[1] && find(app, parts[1])) {
      if (!(history.state || {}).s4page) history.replaceState(null, '', '#' + parts[0]);
      if (!open(app, parts[1], { id: parts[2] || '', instant: true })) address(app);
    }
  });
})();
