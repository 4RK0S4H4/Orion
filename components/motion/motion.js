/* Orion motion patterns in script (decision 0046, one motion philosophy; 0091, one liquid material for glass and ink).
   Components never call element.animate or pick a spring themselves: they name a pattern here (npm run check:motion).
     Ink      S4.transition.chase({ from, write, rest })       a number a finger keeps moving is chased on the follow spring (0096)
   Reveal   S4.transition.reveal(el, { open })               content opens in place and pushes what is below; what is inside follows
     Emerge   S4.transition.emerge(el, { open, from })         glass comes out of its cause: menus, pickers, tooltips, snackbars,
                                                               questions, panels. from: the element that caused it, or the edge
                                                               it lives at ('bottom', 'top', 'start', 'end')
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
   follow(), pop(), rise() and tip() (decision 0046) are old names for Emerge, kept until 1.4.0 so existing apps keep
   working; drop(), slide(), containerTransform() and unfold() are gone (migrations/1.3.0.json). */
(function () {
  var S4 = window.S4, M = S4.motion;

  /* Motion energy: data-energy="calm | lively" on <html> or the nearest container (S4.theme({ energy })). The same
     patterns; only the amounts change. Springs come from the pattern tokens (motion.css remaps Ink, Emerge, Morph and Bend
     per energy, so Emerge and Switch follow them); travel scales how far a surface moves. Reduced motion still wins:
     travel is 0 and spatial springs take 0ms. */
  var ENERGY = { calm: 0.6, lively: 1.25 };
  function energy(el) {
    var e = ((el && el.closest && el.closest('[data-energy]')) || document.documentElement).getAttribute('data-energy');
    return ENERGY[e] ? e : 'standard';
  }
  /* how far a pattern moves: px at standard energy, scaled by the element's energy */
  function travel(el, px) {
    return M.reduced() ? 0 : Math.round(px * (ENERGY[energy(el)] || 1) * 10) / 10;
  }
  /* a pattern token ("<duration> <easing>") as WAAPI timing, read where the element is (so its energy applies) */
  function timing(el, name, opts) {
    var v = S4.util.css('--s4-motion-' + name, el), i = v.indexOf(' ');
    var o = { duration: parseFloat(v) || 0, easing: v.slice(i + 1) || 'ease', fill: 'both' };   /* spatial springs are 0ms under reduced motion (tokens.css) */
    for (var k in opts) o[k] = opts[k];
    return o;
  }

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
  /* ---------- emerge (decision 0091): glass comes out of what caused it ----------
     The glass layer grows by transform from the edge touching its cause (14% of its size, 4 to 44px; the far edge leads on
     the Emerge spring); the content never scales and fades in just behind. Leaving: the content first, then the layer
     shrinks back on the calm spring and fades (docs/foundations/motion.md). */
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
    if (el.hasAttribute(ON)) { if (on) return true; el.removeAttribute(ON); KEEP.forEach(function (p) { st.setProperty(p, el._s4keep[p]); }); return; }
    if (!on) return;
    cs = getComputedStyle(el);
    var bf = cs.backdropFilter || cs.webkitBackdropFilter || 'none';
    if (/^(transparent|rgba\(0, 0, 0, 0\))$/.test(cs.backgroundColor) && bf === 'none') return false;
    el._s4keep = {}; KEEP.forEach(function (p) { el._s4keep[p] = st.getPropertyValue(p); });
    st.setProperty('--_emerge-bg', cs.backgroundColor); st.setProperty('--_emerge-line', cs.boxShadow); st.setProperty('--_emerge-filter', bf);
    /* the overshoot runs past the box: a box that clips (a menu that can scroll) lets it show while nothing in it overflows */
    if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) st.overflow = 'visible';
    if (cs.position === 'static') st.position = 'relative';
    KEEP.slice(0, 4).forEach(function (p, i) { st.setProperty(p, i ? 'none' : 'transparent'); });
    el.setAttribute(ON, '');
    return true;
  }
  function emerge(el, opts) {
    opts = opts || {};
    var open = opts.open !== false, list = el._s4parts || [], anims = [];
    var running = (el._s4anims || []).some(function (a) { return a.playState === 'running'; });
    /* where its glass layer stands; with no layer (its content was leaving on its own glass, issue 202) it reads whole */
    var ls = running && getComputedStyle(el, '::after'), seen = list.map(function (p) { return running ? getComputedStyle(p).opacity : null; });
    begin(el);
    list.forEach(function (p) { p.getAnimations().forEach(function (a) { a.cancel(); }); });
    if (!ls) hand(el, false);
    /* a finger dragged the surface down and let go (decision 0064): it leaves from there, down and fading, as it was going */
    if (!open && opts.pulled) {
      hand(el, false);
      var y = 'translateY(' + opts.pulled + 'px)';
      return settle(el, [track(el, M.animate(el, [{ transform: y, opacity: 1 }, { transform: 'translateY(' + (opts.pulled + travel(el, 8)) + 'px)', opacity: 0 }], 'fast-effects'))], true);
    }
    /* what fades in behind the glass: a menu's items in turn, else the surface's children (loose text wrapped once) */
    list = el.querySelectorAll(':scope > :is(.s4-menu-item, .s4-menu-label, .s4-menu-divider, hr)');
    var step = list.length ? 25 : 0;
    if (!step) {
      el.childNodes.forEach(function (n) { if (n.nodeType === 3 && n.nodeValue.trim()) { var w = document.createElement('span'); el.insertBefore(w, n); w.appendChild(n); } });
      list = el.children;
    }
    list = el._s4parts = [].slice.call(list);
    var wait80 = parseFloat(S4.util.css('--s4-motion-emerge-delay', el)) || 80, glass, both = open || ls;
    /* opening, the layer grows at once and the content waits; leaving, the surface keeps its own glass, standing still,
       until its words have faded, then hands it to the layer (issue 202: in WebKit a moving backdrop-filter layer stopped
       drawing and left the words on the page) */
    function layer() {
      var c = el._s4cause = open || !el._s4cause ? cause(el, opts.from) : el._s4cause;
      var lay = function (frames, name, delay, pe) { anims.push(track(el, el.animate(frames, timing(el, name, { pseudoElement: pe || '::after', delay: delay })))); };
      glass = hand(el, true);
      if (glass) {
        el.style.setProperty('--_emerge-origin', c.origin);
        if (!M.reduced()) lay([{ transform: ls ? ls.transform : open ? c.small : 'none' }, { transform: open ? 'none' : c.small }], open ? 'emerge' : 'emerge-calm', 0);
        var f = [{ opacity: ls ? ls.opacity : +!open }, { opacity: +open }], d = both ? 0 : wait80; lay(f, 'state', d);
        if (getComputedStyle(el, '::before').content !== 'none') lay(f, 'state', d, '::before');   /* a panel's grabber comes and goes with its glass */
      }
      return anims;
    }
    if (both) layer();
    list.forEach(function (p, i) {
      var o = seen[i] != null ? seen[i] : +!open;
      anims.push(track(el, p.animate([{ opacity: o, transform: open && seen[i] == null ? 'translateY(' + travel(el, 4) + 'px)' : 'none' }, { opacity: +open, transform: 'none' }],
        timing(el, open ? 'emerge-content' : 'state', { delay: open ? (glass && !ls ? wait80 : 0) + Math.min(i, 8) * step : 0 }))));
    });
    return settle(el, anims, !both || !open).then(function (done) {
      if (done && !both) { anims = []; return settle(el, layer(), true); }
      if (done && open) hand(el, false);
      return done;
    });
  }
  /* old names (decisions 0042, 0046; until 1.4.0): every glass entrance is Emerge, with the meaning each `from` had */
  function alias(edge) {
    return function (el, o) { o = o || {}; return emerge(el, { open: o.open, pulled: typeof o.from === 'number' && o.from, from: edge(o) }); };
  }

  /* ---------- fade ---------- */
  function fade(el, open) {
    open = open !== false;
    var now = begin(el);
    return settle(el, [track(el, M.animate(el, [{ opacity: now ? now.opacity : +!open }, { opacity: +open }], open ? 'effects' : 'fast-effects'))], !open);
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
        anims.push(track(el, M.animate(c, [{ opacity: 0, transform: 'translateY(' + -travel(el, 4) + 'px)' }, { opacity: 1, transform: 'none' }], 'settle', { fill: 'backwards', delay: 40 })));
      });
    }
    return settle(el, anims, !open).then(function (done) { if (done && open) el.style.overflow = ''; return done; });
  }

  /* ---------- scrim: the page behind a modal dims with it ---------- */
  function scrim(dialog, open, opts) {
    open = open !== false;
    var s = M.spring(open ? 'effects' : 'fast-effects');
    var from = opts && typeof opts.from === 'number' ? opts.from : +!open;   /* the scrim of a dragged panel leaves from where the finger left it */
    var a = dialog.animate([{ opacity: from }, { opacity: +open }], { duration: s.duration, easing: s.easing, pseudoElement: '::backdrop', fill: open ? 'none' : 'forwards' });
    a.id = 's4-scrim';
    return a;
  }

  /* ---------- enter: one view arriving on its own (the second half of a switch) ---------- */
  function enter(el, dir, opts) {
    var now = begin(el);
    var dist = !dir ? 0 : travel(el, (opts && opts.distance) || parseFloat(S4.util.css('--s4-motion-pattern-shared-axis-distance')) || 30);
    var d = dist * (dir < 0 ? -1 : 1) * (getComputedStyle(el).direction === 'rtl' ? -1 : 1);
    var t = track(el, el.animate([{ transform: now ? now.transform : 'translateX(' + d + 'px)' }, { transform: 'none' }], timing(el, 'switch')));   /* Switch rides the ink spring (0091) */
    var o = track(el, el.animate([{ opacity: now ? now.opacity : 0 }, { opacity: 1 }], timing(el, 'switch-fade')));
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
     The old view slides 30px away and fades out, then the new one slides in from the side you're heading and fades in.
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
  /* along: what changes with the view outside it (the bar's title and Back, a nav bar that steps aside): it fades out with
     the old view and back in with the new one, so nothing in the chrome swaps at once at the crossover (round 0067) */
  function sharedAxis(from, to, dir, state, onSwap, along) {
    state = state || {};
    along = (along || []).filter(Boolean);
    (state.anims || []).forEach(function (a) { a.cancel(); });
    state.anims = [];
    var dist = travel(to || from, parseFloat(S4.util.css('--s4-motion-pattern-shared-axis-distance')) || 0);
    var d = dist * (dir < 0 ? -1 : 1) * (to && getComputedStyle(to).direction === 'rtl' ? -1 : 1);
    return new Promise(function (resolve) {
      var enter = function () {
        if (from && from !== to) { from.hidden = true; clip(from, false); }
        if (onSwap) onSwap();
        along.forEach(function (e) { fade(e, true); });
        if (!to) return resolve();
        to.hidden = false;
        var moves = movers(to).map(function (m) { return m.animate([{ transform: 'translateX(' + d + 'px)' }, { transform: 'none' }], timing(to, 'switch')); });
        var show = to.animate([{ opacity: 0 }, { opacity: 1 }], timing(to, 'switch-fade'));
        clip(to, !!d);
        state.anims = moves.concat(show);
        Promise.all(state.anims.map(function (a) { return a.finished; })).then(function () { state.anims.forEach(function (a) { a.cancel(); }); clip(to, false); resolve(); }, resolve);
      };
      if (!from || from.hidden || from === to) return enter();
      var outs = movers(from).map(function (m) { return M.animate(m, [{ transform: 'none' }, { transform: 'translateX(' + (-d) + 'px)' }], 'fast-effects'); });
      var hide = M.animate(from, [{ opacity: 1 }, { opacity: 0 }], 'fast-effects');
      clip(from, !!d);
      along.forEach(function (e) { fade(e, false); });
      state.anims = outs.concat(hide);
      hide.finished.then(function () { outs.forEach(function (a) { a.cancel(); }); hide.cancel(); enter(); }, resolve);
    });
  }

  /* after a surface is hidden: drop any held end state so the next open starts clean */
  function restore(surface, source) {
    begin(surface);
    (surface._s4parts || []).forEach(function (p) { p.getAnimations().forEach(function (a) { a.cancel(); }); });
    hand(surface, false);
    surface.style.visibility = surface.style.overflow = '';
    if (source) source.style.visibility = '';
  }

  /* ---------- shift: something you were dragging settles at an offset that is its new resting place (a swiped row) ----------
     The caller has already set the element's own transform to `to`; this plays the way there from `from`. */
  function shift(el, from, to) {
    begin(el);
    return settle(el, [track(el, M.animate(el, [{ transform: from }, { transform: to }], 'settle'))]);
  }

  /* ---------- nothing just changes (decision 0093) ----------
     swap(el, text): words a person's action swaps in place (a toggled label, Copy to Copied) cross-fade: State. The new
     words are the element's text at once (read back, or heard by a screen reader); the old ones fade out over them from a
     ::before (.s4-swap in motion.css). swap(icon, name) cross-fades an .s4-icon's picture (S4.icon.set calls it).
     roll(el, value): a number that changes in place rolls per digit, up when it rises and down when it falls, and only
     the digits that changed (49 to 50 rolls both, 41 to 42 the last): Switch at digit size, calm (.s4-roll). New text that is
     not the same words around new numbers swaps instead. Both land as plain text; out of sight, or under reduced motion
     for roll, the text is simply written. */
  function land(el, to, ms) {
    el._s4to = to;
    clearTimeout(el._s4land); el._s4land = setTimeout(function () { if (el._s4to === to) { el.textContent = to; el.removeAttribute('data-s4-rolling'); } }, ms + 40);
  }
  function part(cls, from, to, inner) { var s = document.createElement('span'), i = s.appendChild(document.createElement('span')); s.className = cls; s.setAttribute('data-s4-skip', ''); i.textContent = to; (inner ? i : s).setAttribute('data-from', from); return s; }
  function swap(el, to, from) {
    var t = timing(el, 'state'), off = !el.getClientRects().length || !t.duration;
    if (el.classList.contains('s4-icon')) {
      var reg = window.S4_ICONS, old = el.querySelector('svg:not([data-s4-out])');
      el.setAttribute('data-icon', to); el.dataset.s4Drawn = to;
      el.querySelectorAll('[data-s4-out]').forEach(function (o) { o.remove(); });
      el.insertAdjacentHTML('beforeend', '<svg viewBox="' + reg.viewBox + '" aria-hidden="true" focusable="false">' + reg.icons[to] + '</svg>');
      if (old && off) old.remove();
      else if (old) { old.setAttribute('data-s4-out', ''); old.animate([{ opacity: 1 }, { opacity: 0 }], t).finished.then(function () { old.remove(); }, function () {}); el.lastChild.animate([{ opacity: 0 }, { opacity: 1 }], t); }
      return;
    }
    to = String(to); from = from == null ? el.textContent : from;
    if (from === to && el.textContent === to) return;   /* the same words: leave a running swap alone */
    if (from === to || !from || off) { el._s4to = to; el.textContent = to; return; }   /* words appearing from none are not a swap */
    el.removeAttribute('data-s4-rolling'); el.textContent = ''; el.appendChild(part('s4-swap', from, to));
    land(el, to, t.duration);
  }
  var NUM = /(\d(?:[\d.,]*\d)?)/;
  function roll(el, value) {
    var to = String(value), from = el._s4to != null ? el._s4to : el.textContent, a = from.split(NUM), b = to.split(NUM), n = function (x) { return parseFloat(x.replace(/[^\d.-]/g, '')); };
    if (from !== to && (a.length !== b.length || a.some(function (p, i) { return !(i % 2) && p !== b[i]; }))) return swap(el, to, from);
    if (from === to && el._s4to === to) return;   /* already there, or rolling there */
    if (from === to || M.reduced() || !el.getClientRects().length) { el._s4to = to; el.textContent = to; return; }
    var dir = n(to) < n(from) ? 'down' : 'up', f = document.createDocumentFragment(), q = '';
    b.forEach(function (p, i) {
      var o = i % 2 ? a[i] : p, k = Math.max(o.length, p.length), x, y;
      for (var j = 0; j < k; j++) {
        x = o.charAt(o.length - k + j); y = p.charAt(p.length - k + j);
        if (x === y) { q += y; continue; }
        f.append(q, part('s4-roll', x, y)); f.lastChild.setAttribute('data-dir', dir); q = '';
      }
    });
    f.append(q);
    el.setAttribute('data-s4-rolling', ''); el.textContent = ''; el.appendChild(f);
    land(el, to, timing(el, 'switch-fade').duration);
  }

  /* how long a named spring runs, for things that are timed but are not a transition (a number counting up) */
  function duration(name) { return M.spring(name || 'reveal').duration; }

  /* Ink that follows a finger (decision 0096): a frame loop that chases a number the finger keeps moving (a discrete slider's
     displayed position) on the follow spring, critically damped and retargeted from where it is with the speed it has,
     ending exactly on its target. A CSS transition cannot do it: WebKit restarts a transform transition from its start
     while its last change is still pending, so a change every frame never moves. write(x) draws a frame, rest() is called
     each time it comes to rest on the target. to(t) retargets. Reduced motion lands at once. */
  function chase(o) {
    var x = o.from, v = 0, t = x, raf = 0, last = 0;
    function land() { raf = 0; v = 0; o.write(x = t); o.rest(); }
    function frame(now) {
      var dt = Math.min((now - last) / 1000, 0.05), w = 5.5e3 / duration('follow'), h = .004;
      for (last = now; dt > 0; dt -= h) { v += (w * w * (t - x) - 2 * w * v) * h; x += v * h; }
      Math.abs(t - x) < 5e-4 && Math.abs(v) < 0.05 ? land() : (o.write(x), raf = requestAnimationFrame(frame));
    }
    return { to: function (n) { t = n; if (!duration('follow')) return land(); raf || (last = performance.now(), raf = requestAnimationFrame(frame)); } };
  }

  S4.transition = {
    chase: chase, duration: duration, shift: shift, energy: energy, swap: swap, roll: roll,
    reveal: reveal, emerge: emerge, scrim: scrim, sharedAxis: sharedAxis, enter: enter, move: move, fade: fade, restore: restore,
    /* old names for Emerge (decision 0091; migrations/1.3.0.json): the same arguments as before */
    follow: alias(function (o) { return o.from === 'bottom' ? 'bottom' : 'top'; }),
    pop: alias(function (o) { return o.axis === 'x' ? 'end' : 'bottom'; }),
    rise: alias(function () { return 'bottom'; }),
    tip: alias(function (o) { return o.from === 'bottom' ? 'top' : 'bottom'; })
  };
})();
