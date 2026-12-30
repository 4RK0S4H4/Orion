/* How things close (round 161, issue 226): the drafts judged in motion-3.html, answered on 2026-12-30. The picks (slip, sink and answer)
   are Orion's own now, in components/motion/motion.js (decision 0153); the drafts stay here so the page still shows what was judged.
   "Today" is Orion as it was then. Arriving is Orion's own, untouched.

   What was wrong: the words faded on their glass (90 ms), and only then did the empty glass shrink and fade (200 ms).

   How words and glass leave as one: the surface itself (the menu, the panel, the question) holds both, and it fades as a whole. One
   element, one opacity, one clock: whatever is left of the glass at a moment is left of the words too, in every browser, because no
   layer is moved by itself. What moves with it moves on that same animation, by translate, so words keep their size. That is also what a
   panel already does today when a finger pulls it down and lets go.

   data-leave on a surface names its draft:
     slip     fades whole and moves 8px toward its button (120 ms)
     fold     the glass shortens toward the button and each row rides on the spot of glass it stood on; the surface fades whole (180 ms)
     sink     fades whole and moves 40px back to the edge it came from (180 ms); the page's dimming goes on the same clock
     answer   sink, and the button that asked lights up for a moment as the card goes
     toward   fades whole and steps 48px toward the button that asked (180 ms)
     out      never fades: moves whole past the edge of the screen (200 ms, the calm Emerge spring)
     today    what Orion did until 3.0.0, with its two steps laid on one clock, so the scrubber can reach the second one
   Reduced motion: gone at once, no fade. */
(function () {
  var S4 = window.S4, M = S4.motion, T = S4.transition, emerge = T.emerge, scrim = T.scrim;
  var FADE = { slip: 'effects', fold: 'slow-effects', sink: 'slow-effects', answer: 'slow-effects', toward: 'slow-effects', out: 'fast-spatial-calm' };
  var KEEP = ['background-color', 'box-shadow', 'backdrop-filter', '-webkit-backdrop-filter', 'overflow', 'position'], ON = 'data-s4-emerge';

  /* the marks motion.js, menu.js and dialog.js leave on a surface, spelled at run time: the build keeps the long name of a mark that a
     page writes out, and a lab must not change Orion's own files */
  var own = function (n) { return '_s' + 4 + n; }, ANCHOR = own('anchor'), ANIMS = own('anims'), CAUSE = own('cause'), FROM = own('from'), KEPT = own('keep');

  function pattern(el, name, more) {   /* a pattern token, as motion.js reads it */
    var v = M.token('--s4-motion-' + name, el), i = v.indexOf(' ');
    return Object.assign({ duration: parseFloat(v) || 0, easing: v.slice(i + 1) || 'ease', fill: 'both' }, more);
  }
  function spring(name, more) { var s = M.spring(name); return Object.assign({ duration: s.duration, easing: s.easing, fill: 'both' }, more); }
  function running(el) { return (el[ANIMS] || []).some(function (a) { return a.playState === 'running' || a.playState === 'paused'; }); }
  /* done by the clock, false once one was cancelled (as settle in motion.js, issue 210) */
  function settle(anims) {
    return new Promise(function look(done) {
      var left = 0;
      anims.forEach(function (a) {
        if (a.playState === 'idle') left = -1;
        if (left < 0 || a.playState === 'finished') return;
        left = Math.max(left, a.effect.getComputedTiming().endTime - a.currentTime, 1);
      });
      if (left > 0) setTimeout(look, left + 16, done); else done(!left);
    });
  }
  /* the way back to where it came from: the side of the surface that faces its cause (Emerge worked it out as it opened) */
  function back(el, px) {
    var s = (el[CAUSE] || {}).side;
    return s === 'top' ? [0, -px] : s === 'left' ? [-px, 0] : s === 'right' ? [px, 0] : [0, px];
  }
  function away(el) {   /* far enough to be past the edge: of the screen, or of the app it stands in */
    var r = el.getBoundingClientRect(), box = el.matches('dialog') ? { left: 0, right: innerWidth, bottom: innerHeight } : el.closest('.s4-app').getBoundingClientRect();
    if (el.matches('.s4-side-sheet') && innerWidth >= 600) return S4.util.rtl(el) ? [box.left - r.right, 0] : [box.right - r.left, 0];
    return [0, box.bottom - r.top];
  }
  function toward(el, px) {
    var b = el[ANCHOR] || el[FROM]; if (!b || !b.isConnected) return back(el, px);
    var r = el.getBoundingClientRect(), a = b.getBoundingClientRect(), x = a.left + a.width / 2 - r.left - r.width / 2, y = a.top + a.height / 2 - r.top - r.height / 2, d = Math.hypot(x, y) || 1;
    px = Math.min(px, d);
    return [x / d * px, y / d * px];
  }

  /* one animation for the whole surface: words and glass cannot part, because there is nothing between them to part */
  function whole(el, by, name, fades) {
    var end = { transform: 'translate(' + by.map(function (v) { return Math.round(v * 10) / 10 + 'px'; }).join(', ') + ')', opacity: fades ? 0 : 1 };
    return el.animate([{ transform: 'none', opacity: 1 }, end], spring(name));
  }

  /* the glass on a layer of its own behind the words, the same pixels (hand() in motion.js; its restore() takes it back) */
  function hand(el) {
    if (el.hasAttribute(ON)) return;
    var cs = getComputedStyle(el), st = el.style, bf = cs.backdropFilter || cs.webkitBackdropFilter || 'none', bg = cs.backgroundColor, line = cs.boxShadow, still = cs.position === 'static';
    el[KEPT] = {}; KEEP.forEach(function (p) { el[KEPT][p] = st.getPropertyValue(p); });
    st.setProperty('--_emerge-bg', bg); st.setProperty('--_emerge-line', line); st.setProperty('--_emerge-filter', bf);
    if (still) st.position = 'relative';
    KEEP.slice(0, 4).forEach(function (p, i) { st.setProperty(p, i ? 'none' : 'transparent'); });
    el.setAttribute(ON, '');
  }
  /* where the parts stand now (it may close while it is still arriving), then what was running ends */
  function take(el) {
    var parts = [].slice.call(el.children), on = running(el), ls = on && el.hasAttribute(ON) && getComputedStyle(el, '::after');
    var seen = { layer: ls ? { transform: ls.transform, opacity: ls.opacity } : { transform: 'none', opacity: 1 }, parts: parts.map(function (p) { var cs = on && getComputedStyle(p); return { el: p, opacity: on ? cs.opacity : 1, transform: on ? cs.transform : 'none' }; }) };
    (el[ANIMS] || []).forEach(function (a) { a.cancel(); });
    return seen;
  }
  function layer(el, frames, opts) { return el.animate(frames, Object.assign({ pseudoElement: '::after' }, opts)); }

  /* the glass is SHORT of its height at the end, the edge at the button held; a row's middle stays on the spot of glass it stood on */
  var SHORT = 0.2;
  function fold(el) {
    var h = el.offsetHeight, top = (el[CAUSE] || {}).side !== 'bottom', o = spring(FADE.fold), k = 1 - SHORT;
    var mids = [].map.call(el.children, function (p) { return p.offsetTop + p.offsetHeight / 2; }), now = take(el);
    hand(el);
    el.style.setProperty('--_emerge-origin', '50% ' + (top ? '0%' : '100%'));
    return [layer(el, [now.layer, { transform: 'scaleY(' + k + ')', opacity: now.layer.opacity }], o)]
      .concat(now.parts.map(function (p, i) { return p.el.animate([{ transform: p.transform, opacity: p.opacity }, { transform: 'translateY(' + (top ? -mids[i] : h - mids[i]) * SHORT + 'px)', opacity: p.opacity }], o); }))
      .concat(el.animate([{ opacity: 1 }, { opacity: 0 }], o));
  }

  /* today: the words go in 90 ms, a timer of 16 passes, then the empty glass shrinks (200 ms) and fades (90, after 80) */
  function today(el) {
    var c = el[CAUSE] || { origin: '50% 100%', small: 'scale(.93, .86)' }, now = take(el), words = pattern(el, 'state'), wait = words.duration + 16;
    hand(el);
    el.style.setProperty('--_emerge-origin', c.origin);
    var out = [layer(el, [{ transform: now.layer.transform }, { transform: c.small }], spring('fast-spatial-calm', { delay: wait })), layer(el, [{ opacity: now.layer.opacity }, { opacity: 0 }], pattern(el, 'state', { delay: wait + 80 }))];
    if (getComputedStyle(el, '::before').content !== 'none') out.push(el.animate([{ opacity: 1 }, { opacity: 0 }], pattern(el, 'state', { delay: wait + 80, pseudoElement: '::before' })));
    return out.concat(now.parts.map(function (p) { return p.el.animate([{ opacity: p.opacity }, { opacity: 0 }], words); }));
  }

  /* the button that asked, for a moment: its own state layer, nothing that moves */
  function answer(b) {
    if (!b || !b.isConnected || !b.getClientRects().length) return;
    var s = spring('slow-effects', { delay: spring('slow-effects').duration / 2, fill: 'none', pseudoElement: '::before' });
    b.animate([{ opacity: 0 }, { opacity: 0.24, easing: 'linear' }, { opacity: 0 }], Object.assign(s, { duration: 300, easing: 'linear' }));
  }

  var LEAVE = {
    slip: function (el) { return whole(el, back(el, 8), FADE.slip, true); },
    sink: function (el) { return whole(el, back(el, 40), FADE.sink, true); },
    answer: function (el) { answer(el[ANCHOR] || el[FROM]); return whole(el, back(el, 40), FADE.answer, true); },
    toward: function (el) { return whole(el, toward(el, 48), FADE.toward, true); },
    out: function (el) { return whole(el, away(el), FADE.out, false); },
    fold: fold, today: today
  };
  function draft(el) { var d = el && el.getAttribute && el.getAttribute('data-leave'); return LEAVE[d] ? d : null; }

  function leave(el) {
    var d = draft(el), anims;
    if (M.reduced()) return Promise.resolve(true);
    anims = [].concat(LEAVE[d](el));
    el[ANIMS] = (el[ANIMS] || []).filter(function (a) { return a.playState !== 'idle'; }).concat(anims);   /* whatever comes next ends them, as it does Orion's own */
    return settle(anims);
  }

  T.emerge = function (el, opts) {
    var d = draft(el);
    if (!d || (opts && opts.pulled) || (d === 'today' && M.reduced())) return emerge.apply(this, arguments);
    if (opts && opts.open === false) return leave(el);
    /* opened again on its way out: it comes back from where it is */
    var cs = running(el) && getComputedStyle(el), now = cs && { opacity: cs.opacity, transform: cs.transform }, done = emerge.apply(this, arguments);
    if (now) el[ANIMS].push(el.animate([now, { opacity: 1, transform: 'none' }], spring('effects', { fill: 'none' })));
    return done;
  };
  /* the page behind comes back on the clock of what covered it */
  T.scrim = function (dialog, open, opts) {
    var d = draft(dialog);
    if (open !== false || !d || d === 'today' || (opts && opts.from != null) || M.reduced()) return scrim.apply(this, arguments);
    var a = dialog.animate([{ opacity: 1 }, { opacity: 0 }], spring(FADE[d], { pseudoElement: '::backdrop', fill: 'forwards' }));
    a.id = 's4-scrim';
    return a;
  };

  /* The bar for picked rows had no way out then: Orion hid it in the frame that cleared the last row, as this does for the lab's bars.
     Here it is shown again in that same frame, before anything is drawn, with the count it had, and leaves. */
  var show = T._show;
  T._show = function (el, on) {
    if (!draft(el)) return show.apply(this, arguments);
    if (!on) { el.hidden = true; T.restore(el); } else if (!el.inert) show.apply(this, arguments);
  };
  function bar(list, b) {
    var n = 0, words = b.querySelector('[data-selection-count]'), had = '', turn = 0;
    list.addEventListener('s4-selection', function (e) {
      var was = n, mine; n = e.detail.count;
      if (n) {
        had = n + ' Selected';
        if (b.inert) {   /* picked again on its way out */
          turn++; b.inert = false;
          var cs = getComputedStyle(b), now = { opacity: cs.opacity, transform: cs.transform };
          T.restore(b); b.animate([now, { opacity: 1, transform: 'none' }], spring('effects', { fill: 'none' }));
        }
        return;
      }
      if (!was || !draft(b) || b.getAttribute('data-leave') === 'today' || M.reduced()) return;
      words.textContent = had; b.hidden = false; b.inert = true; mine = ++turn;
      leave(b).then(function () { if (mine !== turn) return; b.hidden = true; b.inert = false; T.restore(b); });
    });
  }
  window.S4Leaving = { bar: bar };
})();
