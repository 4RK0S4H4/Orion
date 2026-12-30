/* Orion motion patterns in script (decision 0046, one motion philosophy; 0091, one liquid material for glass and ink).
   Components never call element.animate or pick a spring themselves: they name a pattern here (npm run check:motion).
   Reveal   S4.transition.reveal(el, { open })               content opens in place and pushes what is below; what is inside follows
     Emerge   S4.transition.emerge(el, { open, from })         glass comes out of its cause: menus, pickers, tooltips, snackbars,
                                                               questions, panels. from: the element that caused it, or the edge
                                                               it lives at ('bottom', 'top', 'start', 'end'). open: false: it goes back,
                                                               words and glass as one (0153)
              S4.transition.scrim(dialog, open, { from })      the dimmed page behind a modal fades with it (from: its opacity now)
     Switch   S4.transition.sharedAxis(outView, inView, dir)   sibling views (tabs, destinations, steps)
              S4.transition.enter(view, dir)                   one view arriving on its own (a pane, a month)
     Morph    S4.transition.move(el, dx, dy)                   a thing lands in a new place (rows after a sort)
              S4.transition.shift(el, from, to)                a dragged thing settles at an offset (a swiped row)
     State    S4.transition.fade(el, open)                     a plain fade, when nothing moves
              S4.transition.swap(el, text)                     words or an icon swapped in place cross-fade (0093)
     Switch   S4.transition.roll(el, value)                    a number rolls per digit, at digit size, calm (0093)
   The rules every pattern keeps (transform and opacity only, Emerge grows the glass layer and never the content, nothing
   cloned, one transition per element, reduced motion) are in docs/foundations/motion.md.
   Each returns a Promise (true when it finished, false when a newer transition replaced it).
   The old names follow(), pop(), rise() and tip() are gone (migrations/2.1.0.json), as are drop(), slide(),
   containerTransform() and unfold() (migrations/1.3.0.json): upgrade.mjs renames an app's calls to emerge(). */
(function () {
  var S4 = window.S4, M = S4.motion;

  /* Motion energy: data-energy="calm | lively" on <html> or the nearest container (S4.theme({ energy })). The same
     patterns; only the amounts change. Springs come from the pattern tokens (motion.css remaps Ink, Emerge, Morph and Bend
     per energy, so Emerge and Switch follow them); travel scales how far a surface moves. Reduced motion still wins:
     travel is 0 and spatial springs take 0ms. */
  var ENERGY = { calm: 0.6, lively: 1.25 };
  function energy(el) {
    var e = (el && el.closest && el.closest('[data-energy]') || document.documentElement).getAttribute('data-energy');
    return ENERGY[e] ? e : 'standard';
  }
  /* how far a pattern moves: px at standard energy, scaled by the element's energy */
  function travel(el, px) {
    return M.reduced() ? 0 : Math.round(px * (ENERGY[energy(el)] || 1) * 10) / 10;
  }
  /* a pattern token ("<duration> <easing>") as WAAPI timing, read where the element is (so its energy applies) */
  function timing(el, name, opts) {
    var v = M.token('--s4-motion-' + name, el), i = v.indexOf(' ');
    var o = { duration: parseFloat(v) || 0, easing: v.slice(i + 1) || 'ease', fill: 'both' };   /* spatial springs are 0ms under reduced motion (tokens.css) */
    for (var k in opts) o[k] = opts[k];
    return o;
  }

  /* words at once (decision 0145): what brings words starts a little way in (--s4-motion-lead, two frames), so the first frame that is
     drawn already has them, on their way, not an empty box */
  function lead(el) { return parseFloat(M.token('--s4-motion-lead', el)) || 0; }

  /* end what an element is running and report what it shows right now, so the next transition starts from there */
  function begin(el) {
    var running = (el._s4anims || []).filter(function (a) { return a.playState === 'running'; });
    var now = null;
    if (running.length) { var cs = getComputedStyle(el); now = { opacity: cs.opacity, transform: cs.transform }; }
    (el._s4anims || []).forEach(function (a) { a.cancel(); });
    el._s4anims = [];
    return now;
  }
  function track(el, anim) { el._s4anims.push(anim); return anim; }
  /* done when every animation reaches its end by the clock (false once one was cancelled), not on finished promises,
     which WebKit can settle half a second late (issue 210) */
  function settle(el, anims, keep) {
    return new Promise(function c(r, l) {
      l = 0;
      anims.forEach(function (a, p, t) {
        p = a.playState; t = a.effect.getComputedTiming().endTime - a.currentTime;
        l = p == 'idle' || l < 0 ? -1 : p == 'finished' ? l : Math.max(l, t > 1 ? t : 1);
      });
      /* running or held: look again when the last should end; done: drop the held end state unless kept */
      l > 0 ? setTimeout(c, l + 16, r) : r(!l && (keep || anims.forEach(function (a) { a.cancel(); }), true));
    });
  }
  /* one animation on el from where it is to where it goes */
  function play(el, from, to, name, keep, opts) { return settle(el, [track(el, M.animate(el, [from, to], name, opts))], keep); }
  /* ---------- emerge (decision 0091): glass comes out of what caused it ----------
     The glass layer grows by transform from the edge touching its cause (14% of its size, 4 to 44px; the far edge leads on
     the Emerge spring); the content never scales and fades in just behind. Leaving is leave(), below. */
  var KEEP = ['background-color', 'box-shadow', 'backdrop-filter', '-webkit-backdrop-filter', 'overflow', 'position'], ON = 'data-s4-emerge';
  /* which edge of el faces its cause, and the point the layer grows from (el's own px) */
  function cause(el, from) {
    var r = el.getBoundingClientRect(), w = r.width, h = r.height, cs = getComputedStyle(el), s = 'bottom', x = w / 2, y = h / 2, k, out;
    if (from && from.getBoundingClientRect) {
      var a = from.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
      /* the side the cause's middle lies furthest outside of; under the surface (a FAB under the card it opened) that is the
         nearest edge, since how far inside an edge it lies is the same number negated */
      out = { top: r.top - ay, bottom: ay - r.bottom, left: r.left - ax, right: ax - r.right };
      for (k in out) if (out[k] > out[s]) s = k;
      x = ax - r.left; y = ay - r.top;
    } else if (from === 'top') s = from;
    else if (from === 'start' || from === 'end') s = (from === 'start') === (cs.direction === 'rtl') ? 'right' : 'left';
    var c = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, w / 2, h / 2), v = s === 'top' || s === 'bottom';
    x = v ? Math.max(c, Math.min(w - c, x)) : s === 'left' ? 0 : w; y = v ? (s === 'top' ? 0 : h) : Math.max(c, Math.min(h - c, y));
    var d = v ? h : w, m = d ? Math.max(0, 1 - travel(el, Math.max(4, Math.min(44, d * 0.14))) / d) : 1, n = (1 + m) / 2;
    return { side: s, origin: x + 'px ' + y + 'px', small: 'scale(' + (v ? n + ', ' + m : m + ', ' + n) + ')' };
  }
  /* the surface hands its glass (tint, blur, line, read from itself) to the layer behind its content, or takes it back */
  function hand(el, on) {
    var st = el.style, cs;
    if (el.hasAttribute(ON)) { if (on) return true; el.removeAttribute(ON); KEEP.forEach(function (p) { st.setProperty(p, (el._s4keep || {})[p] || ''); }); return; }   /* none kept: markup copied while its original was on its way */
    if (!on) return;
    cs = getComputedStyle(el);
    var bf = cs.backdropFilter || cs.webkitBackdropFilter || 'none';
    if (/^(transparent|rgba\(0, 0, 0, 0\))$/.test(cs.backgroundColor) && bf === 'none') return false;
    /* everything it reads, before the first write (0138) */
    var bg = cs.backgroundColor, line = cs.boxShadow, still = cs.position === 'static', fits = el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1;
    el._s4grab = getComputedStyle(el, '::before').content !== 'none';   /* a panel's grabber comes and goes with its glass */
    el._s4keep = {}; KEEP.forEach(function (p) { el._s4keep[p] = st.getPropertyValue(p); });
    st.setProperty('--_emerge-bg', bg); st.setProperty('--_emerge-line', line); st.setProperty('--_emerge-filter', bf);
    /* the overshoot runs past the box: a box that clips (a menu that can scroll) lets it show while nothing in it overflows */
    if (fits) st.overflow = 'visible';
    if (still) st.position = 'relative';
    KEEP.slice(0, 4).forEach(function (p, i) { st.setProperty(p, i ? 'none' : 'transparent'); });
    el.setAttribute(ON, '');
    return true;
  }
  /* leaving (decision 0153): the surface itself fades and moves a little way back to where it came from, words and glass on one
     animation, so there is nothing between them to part and no glass layer that moves by itself (issue 202). What hangs from its
     button slips 8px (120ms); a dialog, a panel and the bar for picked rows sink 40px (180ms). From rest it asks the browser for no
     style and no size, so closing never lays the page out.
     pulled: a finger dragged it down and let go (decision 0064): it leaves from there, down, as it was going */
  /* app only */
  /* a bar whose app scrolls in a box of its own (a desktop window, a view that fills the page) would sink behind the edge of that box:
     it steps out of it for its way out, and what the box hides at rest stays hidden. _s4cut: 1 it can; 2 it cannot, because the box
     holds even what is fixed (a workspace pane, a glass panel), so it slips the menu's 8px, which never reaches the edge */
  function place(el, v) { if (el._s4cut === 1) ['position', 'width', 'margin', 'top', 'left', 'right', 'bottom'].forEach(function (k, i) { el.style[k] = v[i] || ''; }); }
  /* end of app only */
  function leave(el, pulled) {
    if (el._s4going) return el._s4going;
    /* closed while it was still arriving: its glass is its own again, and all of it goes from as much as its words had come */
    var word = el.hasAttribute(ON) && (el._s4parts || [])[0], o = word ? getComputedStyle(word).opacity : 1, now = begin(el) || { opacity: 1, transform: 'none' }, s = (el._s4cause || {}).side, d = travel(el, 8), name, p;
    hand(el, false);
    if (M.reduced()) return Promise.resolve(true);
    now.opacity *= o;
    /* app only */
    if (pulled) { now.transform = 'translateY(' + pulled + 'px)'; d += pulled; s = 0; name = 'fast-effects'; }
    else if (el._s4cut !== 2 && el.matches('dialog, .s4-selection-bar')) { d = travel(el, 40); name = 'slow-effects'; }
    /* in the frame after the press's own, where all is laid out and it has moved less than its distance to the edge: where it stands, measured
       from whatever box a fixed element is placed in (an app that is a size container, in some browsers). The way it has come cancels out */
    if (el._s4cut === 1) requestAnimationFrame(function () { requestAnimationFrame(function () {
      if (!p || el._s4going !== p) return;
      var r = el.getBoundingClientRect(), q; place(el, ['fixed', r.width + 'px', '0', '0', '0', 'auto', 'auto']);
      q = el.getBoundingClientRect(); el.style.top = r.top - q.top + 'px'; el.style.left = r.left - q.left + 'px';
    }); });
    /* end of app only */
    p = el._s4going = play(el, now, { opacity: 0, transform: 'translate' + (/t$/.test(s) ? 'X(' : 'Y(') + (s === 'top' || s === 'left' ? -d : d) + 'px)' }, name || 'effects', true, name ? {} : timing(el, 'emerge-calm')).then(function (done) { if (el._s4going === p) el._s4going = 0; return done; });
    return p;
  }
  function emerge(el, opts) {
    opts = opts || {};
    if (opts.open === false) return leave(el, opts.pulled);
    var list = el._s4parts || [], anims = [], going = el._s4going, c;
    var running = (el._s4anims || []).some(function (a) { return a.playState === 'running'; });
    /* opened again while it was still arriving: where its glass layer and its words stand */
    var ls = running && !going && getComputedStyle(el, '::after'), seen = list.map(function (p) { return ls ? getComputedStyle(p).opacity : null; }), now = begin(el);
    el._s4going = 0;
    if (!ls) hand(el, false);
    c = el._s4cause = cause(el, opts.from);
    /* opened again on its way out: it turns round from where it is */
    if (going && now) return play(el, now, { opacity: 1, transform: 'none' }, 'effects');
    /* what fades in with the glass: a menu's items in turn, else the surface's children; a surface that holds loose text fades whole (nothing is wrapped: decision 0138) */
    list = el.querySelectorAll(':scope > :is(.s4-menu-item, .s4-menu-label, .s4-menu-divider, hr)');
    var step = list.length ? 6 : 0;
    if (!step) {
      if ([].some.call(el.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); })) { el._s4parts = null; hand(el, false); return fade(el); }
      list = el.children;
    }
    list = el._s4parts = [].slice.call(list);
    /* the layer grows and its words are there with it */
    var wait = parseFloat(M.token('--s4-motion-emerge-delay', el)) || 0, glass = hand(el, true);
    if (glass) {
      var lay = function (frames, name, delay, pe) { anims.push(track(el, el.animate(frames, timing(el, name, { pseudoElement: pe || '::after', delay: delay })))); };
      el.style.setProperty('--_emerge-origin', c.origin);
      if (!M.reduced()) lay([{ transform: ls ? ls.transform : c.small }, { transform: 'none' }], 'emerge', 0);
      var f = [{ opacity: ls ? ls.opacity : 0 }, { opacity: 1 }], d = 2 * Math.min(wait, 0);   /* the glass is there before its words */
      lay(f, 'state', d);
      /* app only */
      if (el._s4grab) lay(f, 'state', d, '::before');
      /* end of app only */
    }
    list.forEach(function (p, i) {
      anims.push(track(el, p.animate([{ opacity: seen[i] || 0, transform: seen[i] == null ? 'translateY(' + travel(el, 4) + 'px)' : 'none' }, { opacity: 1, transform: 'none' }],
        timing(el, 'emerge-content', { delay: (glass && !ls ? wait : 0) + Math.min(i, 4) * step }))));
    });
    return settle(el, anims).then(function (done) { if (done) hand(el, false); return done; });
  }

  /* ---------- fade ---------- */
  function fade(el, open) {
    open = open !== false;
    var now = begin(el);
    return play(el, { opacity: now ? now.opacity : +!open }, { opacity: +open }, open ? 'effects' : 'fast-effects', !open);
  }

  /* ---------- reveal: content opens in place (accordion, inline expand, disclosure, a chip leaving its set) ----------
     The box grows from nothing on the calm reveal spring and pushes what is below it; its children fade in just behind,
     each rising 4px. Closing shrinks it back; the end state is held until the caller hides it and calls restore().
     axis 'x' closes a thing sideways out of a row (width, side padding and the gap after it). */
  function reveal(el, opts) {
    opts = opts || {};
    var open = opts.open !== false, x = opts.axis === 'x';
    var running = (el._s4anims || []).some(function (a) { return a.playState === 'running'; });
    var r = el.getBoundingClientRect(), from = running || !open ? (x ? r.width : r.height) : 0;
    begin(el);
    /* clipped only along the axis that grows: a folder's guide line, a focus ring or a row's round end that sits a little
       outside the box sideways shows from the first frame, not when the motion ends (round 0067) */
    el.style.overflow = x ? 'clip visible' : 'visible clip';
    if (x) el.style.whiteSpace = 'nowrap';   /* closing sideways, its words keep their line and are cut, never re-wrapped (issue 190) */
    var anims = [], kids = [].slice.call(el.children.length ? el.children : []);
    if (x) {
      var cs = getComputedStyle(el), gap = opts.gap || 0;
      anims.push(track(el, M.animate(el, [
        { width: from + 'px', paddingLeft: cs.paddingLeft, paddingRight: cs.paddingRight, opacity: 1, marginInlineEnd: '0px' },
        { width: '0px', paddingLeft: '0px', paddingRight: '0px', opacity: 0, marginInlineEnd: -gap + 'px' }], 'fast-spatial-calm')));
    } else {
      var to = open ? el.scrollHeight : 0, vs = getComputedStyle(el);
      /* the box's own padding closes with it: a border-box cannot be shorter than its padding, so without this the
         last few pixels stall and then snap shut */
      var box = function (h) { return h ? { height: h + 'px', paddingTop: vs.paddingTop, paddingBottom: vs.paddingBottom } : { height: '0px', paddingTop: '0px', paddingBottom: '0px' }; };
      anims.push(track(el, M.animate(el, [box(open && !running ? 0 : from), box(to)], 'reveal')));
      if (open && !running) kids.forEach(function (c) {
        anims.push(track(el, M.animate(c, [{ opacity: 0, transform: 'translateY(' + -travel(el, 4) + 'px)' }, { opacity: 1, transform: 'none' }], 'settle', { fill: 'backwards', delay: lead(el) })));
      });
    }
    return settle(el, anims, !open).then(function (done) { if (done && open) el.style.overflow = ''; return done; });
  }

  /* ---------- enter: one view arriving on its own (the second half of a switch) ---------- */
  function enter(el, dir, opts) {
    var now = begin(el), l = now ? 0 : lead(el);
    var dist = !dir ? 0 : travel(el, (opts && opts.distance) || parseFloat(M.token('--s4-motion-pattern-shared-axis-distance')) || 30);
    var d = dist * (dir < 0 ? -1 : 1) * (S4.util.rtl(el) ? -1 : 1);
    var t = track(el, el.animate([{ transform: now ? now.transform : 'translateX(' + d + 'px)' }, { transform: 'none' }], timing(el, 'switch', { delay: l })));   /* Switch rides the ink spring (0091) */
    var o = track(el, el.animate([{ opacity: now ? now.opacity : 0 }, { opacity: 1 }], timing(el, 'switch-fade', { delay: l })));
    clip(el, !!d);
    return settle(el, [t, o]).then(function (x) { clip(el, false); return x; });
  }

  /* ---------- move: a thing lands in a new place (FLIP). dx, dy: where it was, measured from where it is now ---------- */
  function move(el, dx, dy) {
    if (dx || dy) return shift(el, 'translate(' + (dx || 0) + 'px, ' + (dy || 0) + 'px)', 'none');
    begin(el);
    return Promise.resolve(true);
  }

  /* Switch clips the views to the box they switch in (issue 192): while a view slides, its box (marked data-s4-switching,
     base.css) cuts it at its sides and round corners, so nothing slides past the card or pane it sits in; a box that
     scrolls keeps its own overflow. */
  function clip(view, on) {
    var p = view && view.parentElement;
    if (p && p !== document.body) p.toggleAttribute('data-s4-switching', on);
  }

  /* ---------- shared axis: switching sibling views ----------
     onSwap (optional) runs at the moment of the swap. dir 1 = forward, -1 = back. state: kept per container so an
     interrupted switch is cancelled cleanly. */
  /* a view that holds something pinned to the window (a [data-fixed] FAB) is moved by its parts: a transform on the view
     would pin them to the view instead, so they left the screen at the first frame and came back after the motion (round 0067) */
  function movers(el) {
    if (!el.querySelector('[data-fixed]')) return [el];
    var out = [];
    [].forEach.call(el.children, function (c) { out = out.concat(c.matches('[data-fixed]') || !c.querySelector('[data-fixed]') ? [c] : movers(c)); });
    return out;
  }
  /* what a tap set in motion: at the end of the task it is still in the same frame, after the app's own handlers, which fill a view
     while it is hidden; on a touch screen the pressed control is drawn first and the view comes in the frame after, so the tap
     itself answers as fast as before (decision 0145) */
  var touch = matchMedia('(pointer: coarse)');
  function soon(fn) {
    if (touch.matches && !document.hidden) requestAnimationFrame(function () { setTimeout(fn); });
    else Promise.resolve().then(fn);
  }
  /* The old view makes way at once and the new one slides in from the side you are heading, fading in: nothing waits for a view to
     leave. along: what changes with the view outside it (beside, above).
     Resolves true when the views have settled, false when a newer switch took over */
  function sharedAxis(from, to, dir, state, onSwap, along) {
    state = state || {};
    (state.anims || []).forEach(function (a) { a.cancel(); });
    state.anims = [];
    var turn = state.turn = {};
    return new Promise(function (resolve) {
      function enter() {
        if (state.turn !== turn) return resolve(false);
        /* the way it reads comes from dir="", not from a computed style: that would lay the page out in the middle of the tap */
        var l = to && lead(to), d = to && travel(to, parseFloat(M.token('--s4-motion-pattern-shared-axis-distance')) || 0) * (dir < 0 ? -1 : 1) * (S4.util.right(to) ? -1 : 1);
        var after = along && S4.transition._beside && S4.transition._beside(along.filter(Boolean));
        if (from && from !== to) { from.hidden = true; clip(from, false); }
        if (onSwap) onSwap();
        if (after) after();
        if (!to) return resolve(true);
        to.hidden = false;
        state.anims = movers(to).map(function (m) { return m.animate([{ transform: 'translateX(' + d + 'px)' }, { transform: 'none' }], timing(to, 'switch', { delay: l })); })
          .concat(to.animate([{ opacity: 0 }, { opacity: 1 }], timing(to, 'switch-fade', { delay: l })));
        clip(to, !!d);
        settle(to, state.anims).then(function (done) { if (state.turn === turn) clip(to, false); resolve(done); });
      }
      if (!from || from.hidden || from === to) enter(); else soon(enter);
    });
  }

  /* after a surface is hidden: drop any held end state so the next open starts clean */
  function restore(surface, source) {
    begin(surface);
    hand(surface, false);
    surface.style.visibility = surface.style.overflow = '';
    if (source) source.style.visibility = '';
  }

  /* ---------- shift: something you were dragging settles at an offset that is its new resting place (a swiped row) ----------
     The caller has already set the element's own transform to `to`; this plays the way there from `from`. */
  function shift(el, from, to) {
    begin(el);
    return play(el, { transform: from }, { transform: to }, 'settle');
  }

  /* ---------- nothing just changes (decision 0093) ----------
     swap(el, text): words a person's action swaps in place (a toggled label, Copy to Copied) cross-fade: State. The new
     words are the element's text at once (read back, or heard by a screen reader); the old ones fade out over them from a
     ::before (.s4-swap in motion.css). swap(icon, name) cross-fades an .s4-icon's picture (S4.icon.set calls it).
     roll(el, value): a number that changes in place rolls per digit, up when it rises and down when it falls, and only
     the digits that changed (49 to 50 rolls both, 41 to 42 the last): Switch at digit size, calm (.s4-roll). New text that is
     not the same words around new numbers swaps instead. Both land as plain text; out of sight, or under reduced motion
     for roll, the text is simply written. roll(el, value, shown) and swap(el, text, from, shown): shown (optional) says whether el is on screen, read by a caller that changes
     many at once (the site's keymap rolls 47 keys), so it reads them all before the first write instead of one layout each (issue 24). */
  /* only Orion's own parts turn into plain text: what the app wrote in the meantime stays as it wrote it (0138) */
  /* landing together: the site's keymap lands 47 keys in one go, so all are looked at before the first is written (0145) */
  var due = [];
  function land(el, ms) {
    clearTimeout(el._s4land); due = due.filter(function (d) { return d !== el; });
    el._s4land = setTimeout(function () { if (due.push(el) < 2) setTimeout(landAll, 8); }, ms + 40);
  }
  function landAll() {
    var all = due, busy; due = [];
    /* a page too busy to draw, or a held picture: the words are still crossing */
    busy = all.map(function (el) { return el.getAnimations({ subtree: true }).some(function (a) { return /^s4-(swap|roll)/.test(a.animationName) && a.playState !== 'finished'; }); });
    all.forEach(function (el, i) {
      if (busy[i]) return land(el, 0);
      el.querySelectorAll('[data-from][data-s4-skip]').forEach(function (p) { p.replaceWith(p.textContent); });
      el.normalize(); el.removeAttribute('data-s4-rolling');
    });
  }
  function part(cls, from, to) { var s = document.createElement('span'); s.appendChild(document.createElement('span')).textContent = to; s.className = cls; s.setAttribute('data-s4-skip', ''); s.setAttribute('data-from', from); return s; }
  function swap(el, to, from, v) {
    var t = timing(el, 'state'), off = !(v == null ? el.getClientRects().length : v) || !t.duration;
    if (el.classList.contains('s4-icon')) {
      var reg = window.S4_ICONS, old = el.querySelector('svg:not([data-s4-out])');
      el._s4icon = to; el.setAttribute('data-icon', to);
      el.querySelectorAll('[data-s4-out]').forEach(function (o) { o.remove(); });
      el.insertAdjacentHTML('beforeend', '<svg viewBox="' + reg.viewBox + '" aria-hidden="true" focusable="false">' + reg.icons[to] + '</svg>');
      if (old && off) old.remove();
      else if (old) { old.setAttribute('data-s4-out', ''); old.animate([{ opacity: 1 }, { opacity: 0 }], t).finished.then(function () { old.remove(); }, function () {}); el.lastChild.animate([{ opacity: 0 }, { opacity: 1 }], t); }
      return;
    }
    to = String(to); from = from == null ? el.textContent : from;
    if (from === to && el.textContent === to) return;   /* the same words: leave a running swap alone */
    if (from === to || !from || off) { el.textContent = to; return; }   /* words appearing from none are not a swap */
    el.removeAttribute('data-s4-rolling'); el.textContent = ''; el.appendChild(part('s4-swap', from, to));
    land(el, t.duration);
  }
  var NUM = /(\d(?:[\d.,]*\d)?)/;
  function roll(el, value, v) {
    var to = String(value), from = el.textContent, a = from.split(NUM), b = to.split(NUM), n = function (x) { return parseFloat(x.replace(/[^\d.-]/g, '')); };
    if (from !== to && (a.length !== b.length || a.some(function (p, i) { return !(i % 2) && p !== b[i]; }))) return swap(el, to, from, v);
    if (from === to) return;   /* already there, or rolling there (its text is the new words from the first frame) */
    if (M.reduced() || !(v == null ? el.getClientRects().length : v)) { el.textContent = to; return; }
    var dir = n(to) < n(from) ? 'down' : 'up', f = document.createDocumentFragment(), q = '', right = S4.util.right(el);
    b.forEach(function (p, i) {
      var o = i % 2 ? a[i] : p, k = Math.max(o.length, p.length), x, y, w = f;
      if (right && i % 2) { w = part('', '', ''); w.dir = 'ltr'; f.append(q, w); q = ''; }   /* a rolling digit is a box, and boxes run from right to left where the text does */
      for (var j = 0; j < k; j++) {
        x = o.charAt(o.length - k + j); y = p.charAt(p.length - k + j);
        if (x === y) { q += y; continue; }
        w.append(q, part('s4-roll', x, y)); w.lastChild.setAttribute('data-dir', dir); q = '';
      }
      if (w !== f) { w.append(q); q = ''; }
    });
    f.append(q);
    el.setAttribute('data-s4-rolling', ''); el.textContent = ''; el.appendChild(f);
    land(el, timing(el, 'switch-fade').duration);
  }

  /* how long a named spring runs, for things that are timed but are not a transition (a number counting up) */
  function duration(name) { return M.spring(name || 'reveal').duration; }

  /* Ink that follows a finger (0096, 0098): chase({ from, write, n, at }).to(x), a frame loop on the follow spring; at() is the finger (0 to 1) over n stops while held, then null; land() ends it on the stop (write(x, true)). */
  function chase(o) {
    var w0 = 5.5e3 / duration('follow'), x = o.from, v = 0, t = x, raf = 0, last = 0, f0 = o.at(), fs = 0;
    function land() { cancelAnimationFrame(raf); raf = v = 0; o.write(x = t, 1); }
    function frame(now) {
      var dt = Math.min((now - last) / 1000, .05), f = o.at(), s = Math.round(f * o.n) / o.n, a, w;
      a = s + .3 * (f - s); fs = Math.max(fs * .8, Math.abs(f - f0) / (dt || 1) * o.n); f0 = f;
      w = Math.min(360, Math.max(w0 + 300 * (Math.abs(a - x) * o.n - 1), 1.8 * fs, w0));
      for (last = now; dt > 0; dt -= .002) { v += (w * w * (a - x) - 2 * w * v) * .002; x = Math.min(1, Math.max(0, x + v * .002)); }
      o.write(x); raf = requestAnimationFrame(frame);
    }
    return { land: land, to: function (n) { t = n; if (w0 == Infinity) return land(); raf || (last = performance.now(), raf = requestAnimationFrame(frame)); } };
  }

  S4.transition = {
    chase: chase, duration: duration, shift: shift, energy: energy, swap: swap, roll: roll,
    reveal: reveal, emerge: emerge, sharedAxis: sharedAxis, enter: enter, move: move, fade: fade, restore: restore
  };

  /* app only: a website has no dialog and no app bar, so its bundle goes without (scripts/build.mjs) */
  /* ---------- scrim: the page behind a modal dims with it ---------- */
  S4.transition.scrim = function (dialog, open, opts) {
    open = open !== false;
    var s = M.spring(open ? 'effects' : opts ? 'fast-effects' : 'slow-effects');   /* the page comes back in step with what covered it (0153) */
    var from = opts && typeof opts.from === 'number' ? opts.from : +!open;   /* the scrim of a dragged panel leaves from where the finger left it */
    var a = dialog.animate([{ opacity: from }, { opacity: +open }], { duration: s.duration, easing: s.easing, pseudoElement: '::backdrop', fill: open ? 'none' : 'forwards' });
    a.id = 's4-scrim';
    return a;
  };
  /* the button that asked, as its question goes (decision 0153): its own state layer lights up for a moment, nothing moves */
  S4.transition._lit = function (b) {
    if (b && !M.reduced()) b.animate({ opacity: 0.24, offset: 0.5 }, { duration: duration(), delay: duration('slow-effects') / 2, pseudoElement: '::before' });
  };
  /* a surface that stands in the page, hidden (a pill, the bar for picked rows): it comes out of its edge, and is hidden once it has left */
  S4.transition._show = function (el, on, from) {
    if (!on === (el.hidden || el.inert)) return;
    el.inert = !on;
    if (on) {
      el.hidden = false; place(el, []); el._s4cut = 0;
      if (el.matches('.s4-selection-bar')) for (var p = el.parentElement, cs, held; p; p = p.parentElement) {
        cs = getComputedStyle(p);
        held = held || /[(]|strict|content|paint/.test([cs.contain, cs.transform, cs.backdropFilter, cs.webkitBackdropFilter]);
        if (cs.overflowY !== 'visible') el._s4cut = held ? 2 : el._s4cut || 1;
      }
      emerge(el, { from: from });
    } else leave(el).then(function (done) { if (done && el.inert) { el.hidden = true; el.inert = false; place(el, []); restore(el); } });
  };
  /* what changes with a view outside its box (the bar's title and Back, a nav bar) never just changes: called before the change, it
     gives what to do after it. What comes fades in, what goes fades out where it stood, over what takes its room, and what has a new place
     glides there, its words cross-fading (swap). Both places are read while the page is laid out */
  S4.transition._beside = function (els) {
    var was = els.map(function (e) { return e._s4out ? 0 : e.getBoundingClientRect(); });
    return function () {
      els.map(function (e) { if (e._s4out) e._s4out(); return e.getBoundingClientRect(); }).forEach(function (r, i) {
        var e = els[i], w = was[i], x, css = e.style;
        if (r.width && w && w.width) {
          if (w.width === r.width && w.left === r.left) return;
          css.setProperty('--_tw', 'calc(' + w.width + 'px - 2 * var(--s4-space-2))');   /* the old title is cut where it was cut */
          return move(e, w.left - r.left, 0).then(function (done) { if (done) css.removeProperty('--_tw'); });
        }
        if (r.width) return fade(e, true);
        if (!w || !w.width) return;
        css.setProperty('display', 'flex', 'important');
        x = getComputedStyle(e).position === 'sticky'; css[x ? 'marginBlockStart' : 'position'] = x ? -w.height + 'px' : 'absolute';
        e.inert = true;
        e._s4out = function () { e._s4out = 0; e.inert = false; css.display = css.marginBlockStart = css.position = ''; };
        fade(e, false).then(function (done) { if (done && e._s4out) { e._s4out(); restore(e); } });
      });
    };
  };
  /* end of app only */
})();
