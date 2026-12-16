/* Copy motion lab drafts (explore/review-copy-motion.html): how a copy icon turns into its check and back. Lab only: nothing
   in components/ reads this. It wraps S4.icon.set for icons inside a [data-cm] demo and draws the change itself, the way
   S4.transition.swap does (the old picture stays in the icon's one grid cell as svg[data-s4-out], the new one is added
   beside it), but with transform and opacity on Orion's springs instead of a plain cross-fade. A demo without data-cm, and
   every real component, keeps swap. Reduced motion: the picture changes at once. The springs are read from the tokens
   (--s4-motion-ink, -ink-calm, -morph, -morph-calm, -state), so the energy dial moves these too. */
(function () {
  'use strict';
  var S4 = window.S4; if (!S4 || !S4.icon || S4.icon._cm) return;
  var orig = S4.icon.set;
  function t(el, name) {
    var v = S4.util.css('--s4-motion-' + name, el), i = v.indexOf(' ');
    return { duration: parseFloat(v) || 0, easing: v.slice(i + 1) || 'ease', fill: 'both' };
  }
  /* the picture swap, without the fade: returns the old and the new svg (old is null the first time) */
  function put(el, to) {
    var reg = window.S4_ICONS, old = el.querySelector('svg:not([data-s4-out])');
    el.setAttribute('data-icon', to); el.dataset.s4Drawn = to;
    el.querySelectorAll('[data-s4-out]').forEach(function (o) { o.remove(); });
    el.insertAdjacentHTML('beforeend', '<svg viewBox="' + reg.viewBox + '" aria-hidden="true" focusable="false">' + reg.icons[to] + '</svg>');
    if (old) old.setAttribute('data-s4-out', '');
    return { old: old, neu: el.lastChild };
  }
  function go(old, neu, outFrames, inFrames, outT, inT) {
    if (old) old.animate(outFrames, outT).finished.then(function () { old.remove(); }, function () {});
    neu.animate(inFrames, inT);
  }
  var scale = function (s, o, extra) { return { opacity: o, transform: (extra || '') + 'scale(' + s + ')' }; };
  var VARIANTS = {
    /* A: the picture shrinks away on Morph while the new one pops in from small on the ink spring (its overshoot is the pop); back, calmer */
    pop: function (el, to, back) {
      var p = put(el, to);
      go(p.old, p.neu, [scale(1, 1), scale(0.6, 0)], [scale(back ? 0.85 : 0.5, 0), scale(1, 1)], back ? t(el, 'morph-calm') : t(el, 'morph'), back ? t(el, 'ink-calm') : t(el, 'ink'));
    },
    /* B: it turns as it shrinks, the new one turns in from the other side and settles with the spring's little overshoot; back, a gentler quarter turn */
    turn: function (el, to, back) {
      var p = put(el, to), a = back ? 45 : 90, r = function (d) { return 'rotate(' + d + 'deg) '; };
      go(p.old, p.neu, [scale(1, 1, r(0)), scale(0.5, 0, r(-a))], [scale(back ? 0.6 : 0.4, 0, r(back ? -a : a)), scale(1, 1, r(0))], back ? t(el, 'morph-calm') : t(el, 'morph'), back ? t(el, 'ink-calm') : t(el, 'ink'));
    },
    /* C: pop (A) with a round neutral fill that grows behind the check on Ink and goes when the icon goes back */
    circle: function (el, to, back) {
      VARIANTS.pop(el, to, back);
      el.animate(back ? [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(0.3)' }] : [{ opacity: 0, transform: 'scale(0.3)' }, { opacity: 1, transform: 'scale(1)' }],
        Object.assign(back ? t(el, 'morph-calm') : t(el, 'ink'), { pseudoElement: '::before' }));
    }
  };
  S4.icon.set = function (el, name) {
    var demo = el.closest && el.closest('[data-cm]'), v = demo && VARIANTS[demo.getAttribute('data-cm')], reg = window.S4_ICONS;
    if (!v || !reg || !reg.icons[name] || !el.dataset.s4Drawn || el.dataset.s4Drawn === name) return orig.apply(this, arguments);
    if (S4.motion.reduced() || !el.getClientRects().length) { el.querySelectorAll('svg').forEach(function (s) { s.remove(); }); el.setAttribute('data-icon', name); delete el.dataset.s4Drawn; return orig.apply(this, arguments); }
    v(el, name, name !== 'check');
  };
  S4.icon._cm = true;
})();
