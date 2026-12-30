/* Dialogs and sheets share the opening machinery here.
   - [data-dialog="id"] opens <dialog class="s4-dialog" id> modally; it emerges out of its opener and goes back into it
     (decision 0091). [data-close="value"] or Escape closes it.
   - Leaving (decision 0153): it sinks and fades as one, and the button that asked a question lights up for a moment. A press beside
     it while it leaves reaches the page; opened again meanwhile, it finishes leaving at once and opens.
   - S4.dialog.open(id | el, { from: element, anchor: element }) / S4.dialog.close(id | el, value). The dialog fires s4-open
     and s4-close { value } (value is "" for Escape or a click outside).
   - Questions hang from what asked them (decision 0090): a question (.s4-dialog) a button asked is anchored to that button
     like a menu (below it, flipping to stay on screen, aligned to it; no arrow): the data-dialog button, the anchor or from
     given to open(), or the button whose click is opening it (a menu item's question hangs from the menu's button). From
     600 wide there is no scrim; it still holds focus, and Escape, Back or a click outside is Cancel, focus back on the
     button. Under 600, and on every width for a question nothing on screen asked, it is the bottom card (0064), centred
     along the bottom, inset, with the scrim. Never centred in the window.
   - Focus: the dialog itself, never a text field (decisions 0043 and 0049: there is no opt-in for fields any more);
     [data-autofocus] on a button picks that button.
     Focus returns to the opener, else to what had it, else to the main landmark (S4.util.land, decision 0069), never <body>.
     Bottom and side sheets are floating panels and open the same way.
   - Tool panels (decision 0054): data-modeless on a floating panel opens it without a scrim and leaves the page behind
     it live (scroll it, tap it), from 600 wide. It closes with its Close button, Escape while focus is inside it, or
     its opener (a second tap). On a phone it is modal like any other panel. Dialogs are always modal.
   - Phones (decision 0064): dialogs and panels sit in the bottom of the screen (dialog.css, sheet.css), and a swipe down
     puts one away: it follows the finger, and past a quarter of its height (or after a flick) it leaves from where the
     finger let go; otherwise it settles back. data-persistent only settles back. Never the only way out: Cancel,
     Escape, Back and a tap outside work too.
   - Back (issue 145): the browser's Back, a phone's Back gesture or a mouse's back button closes the topmost dialog, palette
     or panel and nothing else: the address and the view behind it stay (below). */
(function () {
  var S4 = window.S4;
  function el(x) { return typeof x === 'string' ? document.getElementById(x) : x; }
  /* Decision 0043: opening never focuses a text field (on a phone that pops the keyboard up over the dialog that just
     appeared). [autofocus] or [data-autofocus] is the app asking for it explicitly; otherwise the dialog itself takes
     focus, so Tab goes to its first control and Escape and screen readers work as usual. */
  function initialFocus(d) {
    var a = d.querySelector('[autofocus], [data-autofocus]');
    if (a && !S4.util.typable(a)) return a;
    if (a) a.removeAttribute('autofocus');
    if (!d.hasAttribute('tabindex')) d.setAttribute('tabindex', '-1');
    return d;
  }
  function narrow() { return matchMedia('(max-width: 599.98px)').matches; }
  function question(d) { return d.matches('.s4-dialog:not(.s4-palette, [data-fullscreen])'); }
  function shown(x) { return x && x.isConnected && x.getClientRects && x.getClientRects().length && !x.closest('[hidden]'); }
  /* decision 0090: anchored to its button from 600 wide (like a menu, S4.position), else the bottom card */
  function place(d) {
    var on = question(d) && shown(d._s4anchor) && !narrow() && S4.position;
    d.toggleAttribute('data-s4-anchored', !!on);
    d.style.left = d.style.top = ''; d._s4pin = 0;
    if (on) {
      /* around: what the question is about (a pasted block): below it, above it, or beside it when neither has room, so it stays in view */
      var w = d._s4around, r = w && w(), b = d.getBoundingClientRect(), H = innerHeight - 16, W = innerWidth - 16;
      S4.position(d, w ? { getBoundingClientRect: w } : d._s4anchor, { gap: 8, side: !!r && r.bottom + b.height > H && r.top - b.height < 16 && (W - r.right >= b.width || r.left - 16 >= b.width) });
    }
    return on;
  }
  /* what it comes out of (0091): its button when anchored; the bottom edge for the bottom card; a panel out of its button,
     on a phone up from the bottom unless its button is under it (the FAB); the palette from the top */
  function cause(d) {
    var a = d._s4anchor || d._s4from, r = d.getBoundingClientRect(), b = shown(a) && a.getBoundingClientRect();
    return d.hasAttribute('data-s4-anchored') || (b && !question(d) && !(narrow() && b.top + b.height / 2 < r.top)) ? a
      : d.matches('.s4-palette') ? 'top' : d.matches('.s4-side-sheet') && !narrow() ? 'end' : 'bottom';
  }
  window.addEventListener('resize', function () { document.querySelectorAll('dialog.s4-dialog[open]').forEach(function (d) { if (!d._s4closing) place(d); }); });
  function modeless(d) { return d.hasAttribute('data-modeless') && !d.classList.contains('s4-dialog') && !narrow(); }
  function open(id, opts) {
    var d = el(id); if (!d) console.warn('S4: no dialog with id "' + id + '"'); if (!d) return;
    if (d._s4closing) d._s4end();
    if (d.open) return;
    opts = opts || {};
    /* the button that asked: given, or the one whose click is opening it (decision 0090: a question never floats free of
       it); a menu item's question hangs from the menu's own button (the item is going away) */
    var ev = window.event, a = opts.anchor || opts.from || (ev && ev.isTrusted && ev.type === 'click' && ev.target.closest && ev.target.closest('button, a[href], [role="button"], [role="menuitem"]'));
    for (var i = 0, m; a && i < 4 && (m = a.closest('.s4-menu')) && m._s4anchor; i++) a = m._s4anchor;
    var from = opts.from || a || null;
    d._s4anchor = a || null; d._s4around = opts.around;
    d._s4from = from; d.style.visibility = '';
    d._s4prev = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;   /* what had focus, for the way back */
    d._s4modeless = modeless(d);
    /* the attribute, not show(): show() would put the cursor in the panel's first field (decision 0049) */
    if (d._s4modeless) { d.setAttribute('open', ''); d.setAttribute('aria-modal', 'false'); } else { d.removeAttribute('aria-modal'); d.showModal(); S4.util.modal(); }
    mark(d);
    S4.transition.restore(d);
    var hung = place(d);
    (opts.focus || initialFocus(d)).focus({ preventScroll: true });   /* opts.focus: the palette's own box, when the person asked for it (palette.js): one move of the focus, not two */
    d._s4scrim = !d._s4modeless && !hung;
    if (d._s4scrim) S4.transition.scrim(d, true);
    var p = S4.transition.emerge(d, { from: cause(d) });   /* out of what opened it (0091) */
    S4.util.emit(d, 's4-open', { from: from });
    return p;
  }

  /* swipe down to put it away (phones, decision 0064). Starts only where nothing else wants the finger: not on a field,
     a slider or a scrolling area that is not at its top, and not a sideways or upward drag. The surface follows the
     finger (it is not animated under it, decision 0052); the way back or away is a transition from where it was let go. */
  function scrolled(t, d) {
    for (var n = t; n && n !== d.parentNode; n = n.parentNode) if (n.nodeType === 1 && n.scrollTop > 0) return true;
    return false;
  }
  function swipe(d) {
    var y0 = null, x0 = 0, t0 = 0, dy = 0, dragging = false;
    d.addEventListener('touchstart', function (e) {
      y0 = null;
      if (!narrow() || !d.open || d._s4closing || d._s4modeless || e.touches.length !== 1) return;
      if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable], .s4-slider, [data-s4-noswipe]')) return;
      if (scrolled(e.target, d)) return;
      y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = e.timeStamp; dy = 0; dragging = false;
    }, { passive: true });
    d.addEventListener('touchmove', function (e) {
      if (y0 === null) return;
      var y = e.touches[0].clientY - y0, x = e.touches[0].clientX - x0;
      if (!dragging) {
        if (Math.abs(y) < 8 && Math.abs(x) < 8) return;
        if (y <= 0 || Math.abs(x) > Math.abs(y)) { y0 = null; return; }   /* up or sideways: not ours */
        dragging = true;
      }
      e.preventDefault();
      dy = Math.max(0, y);
      d.style.transform = 'translateY(' + dy + 'px)';
      /* a modal panel's scrim follows the finger (decision 0066; opacity under direct manipulation, not a transition);
         a dialog's stays: it is a question, not a surface you move */
      if (!d.classList.contains('s4-dialog')) { d.setAttribute('data-s4-dragging', ''); d.style.setProperty('--s4-sheet-drag', String(Math.min(1, dy / Math.max(1, d.offsetHeight)))); }
    }, { passive: false });
    function end(e) {
      if (y0 === null) return;
      y0 = null;
      if (!dragging) return;
      dragging = false;
      var flick = dy > 24 && dy / Math.max(1, e.timeStamp - t0) > 0.5;
      d.removeAttribute('data-s4-dragging');
      if (!d.hasAttribute('data-persistent') && (dy > d.offsetHeight / 4 || flick)) { close(d, '', { pulled: dy }); return; }
      d.style.removeProperty('--s4-sheet-drag');   /* the scrim settles back with State (sheet.css) */
      d.style.transform = '';
      S4.transition.shift(d, 'translateY(' + dy + 'px)', 'none');   /* settles back */
    }
    d.addEventListener('touchend', end);
    d.addEventListener('touchcancel', end);
  }
  function close(id, value, opts) {
    var d = el(id); if (!d || !d.open || d._s4closing) return Promise.resolve();
    d._s4closing = true;
    var from = d._s4from;
    if (question(d)) S4.transition._lit(d._s4anchor);
    var drag = parseFloat(d.style.getPropertyValue('--s4-sheet-drag')) || 0;
    if (d._s4scrim) S4.transition.scrim(d, false, drag ? { from: 1 - drag } : undefined);   /* from where the finger left it */
    return new Promise(function (ok) { d._s4end = function end() {
      if (d._s4end !== end) return;   /* over already: opened again, a press beside it, taken out of the page */
      d._s4end = 0;
      d.close(value || '');
      S4.transition.restore(d);
      d.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
      d.style.transform = '';
      d.style.removeProperty('--s4-sheet-drag');
      d.removeAttribute('data-s4-anchored'); d.style.left = d.style.top = '';
      d._s4closing = false;
      /* focus goes back to the opener; with none (opened by a shortcut with nothing focused) to what had focus; with neither
         to the main landmark, never <body> (decisions 0065 and 0069) */
      var back = [from, d._s4prev].filter(function (x) { return x && x.isConnected && x.getClientRects().length && !x.closest('[hidden]'); })[0];
      d._s4prev = null;
      if (back) back.focus({ preventScroll: true }); else { var a = document.activeElement; if (!a || a === document.body || d.contains(a)) S4.util.land(); }   /* a closed dialog can still hold focus for a moment */
      S4.util.emit(d, 's4-close', { value: value || '' });
      ok();
    };
    S4.transition.emerge(d, { open: false, pulled: opts && opts.pulled }).then(d._s4end); });   /* pulled: how far a finger dragged it down (swipe) */
  }
  /* Back puts the open layer away (issue 145; decisions 0050, 0064, 0065): with a dialog, the palette or a panel open, the browser's Back,
     a phone's Back gesture or a mouse's back button closes the topmost one as Cancel (focus goes back as on Escape) and
     nothing else moves: the address and the view behind it stay where they were. The entry a layer opened on carries a
     mark; the step away is undone (Forward to the mark, or Back if the step was Forward) and the views, pages and splits
     never hear it. Android's Back reaches a modal dialog as cancel first and needs none of this. */
  var seq = 0, undo = null;
  function top() {
    var t = null;
    document.querySelectorAll('dialog[open]').forEach(function (d) { if (d.matches('.s4-dialog, .s4-bottom-sheet, .s4-side-sheet') && !d._s4closing && (!t || d._s4at > t._s4at)) t = d; });
    return t;
  }
  function mark(d) {
    d._s4at = ++seq;
    var st = history.state, m = st && st.s4layer;
    if (!m) { m = 'L' + Date.now() + '.' + seq; try { history.replaceState(Object.assign({}, st, { s4layer: m }), ''); } catch (e) { m = null; } }   /* state that cannot be copied: Back moves as before */
    d._s4mark = m;
  }
  /* the step is undone by going Forward to the mark; when that finds no mark (the step was Forward), Back past it; a step
     that finds nothing to go to says so by no popstate at all, so each try has a moment, then the next one */
  function retry(by) {
    clearTimeout(undo.t);
    if (undo.tried++ > 1) { undo = null; return; }
    history.go(by);
    undo.t = setTimeout(function () { if (undo) retry(-1); }, 1000);
  }
  S4.util._layer = function (e) {
    var st = e.state && e.state.s4layer;
    if (undo) {
      e.stopImmediatePropagation();
      if (st === undo.mark) { clearTimeout(undo.t); undo = null; } else retry(-2);
      return;
    }
    var d = top();
    if (!d) S4.util.all(document, 'dialog[open]').forEach(function (x) { if (x._s4closing) x._s4end(); });   /* one on its way out is done, so the page is no longer inert and the focus can go where Back goes */
    if (!d || !d._s4mark || st === d._s4mark) return;   /* back on the entry the layer opened on: nothing to undo */
    e.stopImmediatePropagation();
    undo = { mark: d._s4mark, tried: 0 };
    close(d, '');
    retry(1);
  };
  window.addEventListener('hashchange', function (e) { if (undo) e.stopImmediatePropagation(); }, true);

  S4.dialog = { open: open, close: close };
  S4.sheet = { open: open, close: close };

  S4.register('dialog', '[data-dialog], [data-sheet]', function (opener) {
    opener.setAttribute('aria-haspopup', 'dialog');
    opener.addEventListener('click', function (e) {
      e.preventDefault();
      var id = opener.dataset.dialog || opener.dataset.sheet, d = el(id);
      if (d && d.open && d._s4modeless && !d._s4closing) close(d, ''); else open(id, { from: opener });   /* a tool panel's button also puts it away */
    });
  });
  S4.register('dialog', 'dialog.s4-dialog, dialog.s4-bottom-sheet, dialog.s4-side-sheet', function (d) {
    if (!d.classList.contains('s4-palette')) swipe(d);
    /* taken out of the page while it is open (a framework moved on): the page behind scrolls again, and the focus goes where
       closing it would have sent it */
    S4.util.live(d, function () { return function () {
      if (!d.open) return;
      if (d._s4closing) { d._s4end(); return S4.util.modal(); }
      d.close(); S4.transition.restore(d); d.removeAttribute('data-s4-anchored'); d.style.cssText = '';
      S4.util.modal(); S4.util.back([d._s4from, d._s4prev]); d._s4prev = null;
      S4.util.emit(d, 's4-close', { value: '' });
    }; });
    d.addEventListener('cancel', function (e) { e.preventDefault(); close(d, ''); });   /* Escape: animate out */
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && d._s4modeless && d.open && !e.defaultPrevented) { e.preventDefault(); close(d, ''); } });
    var at = [];
    d.addEventListener('click', function (e) {
      var c = e.target.closest('[data-close]'), r, x = e.clientX, y = e.clientY;
      if (!d._s4closing) at = [x, y];
      if (c && d.contains(c)) { e.preventDefault(); close(d, c.getAttribute('data-close')); return; }
      if (e.target !== d) return;
      r = d.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return;
      /* on its way out the page is still inert: the press is meant for what is under it, unless it is the second tap where the first one closed it */
      if (d._s4closing) { if (!(Math.hypot(x - at[0], y - at[1]) < 24)) { d._s4end(); if (c = document.elementFromPoint(x, y)) { if (S4.util.typable(c)) c.focus(); c.click(); } } }
      else if (!d.hasAttribute('data-persistent')) close(d, '');   /* a click on the scrim dismisses, unless the dialog asks not to */
    });
  });
})();
