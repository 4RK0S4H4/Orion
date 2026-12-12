/* Jump pill (decision 0097). data-jump="top" scrolls the window (or data-jump-in="#list", that scroller) to its start and shows
   itself once the person is a screen down. S4.jumpPill(el, show) shows or hides any pill, glass emerging out of its edge. */
(function () {
  var S4 = window.S4;
  S4.jumpPill = function (el, show) {
    show = show !== false;
    if (show === !el.hidden) return;
    if (show) { el.hidden = false; S4.transition.emerge(el, { from: el.getAttribute('data-place') === 'top' ? 'top' : 'bottom' }); }
    else { S4.util.release(el); S4.transition.emerge(el, { open: false }).then(function () { el.hidden = true; }); }
  };
  S4.register('jump-pill', function (scope) {
    S4.util.all(scope, '.s4-jump-pill[data-jump]').forEach(function (el) {
      if (!S4.util.once(el, 'jump')) return;
      var box = el.getAttribute('data-jump-in') && document.querySelector(el.getAttribute('data-jump-in')), src = box || window;
      var top = function () { return box ? box.scrollTop : window.scrollY; }, view = function () { return box ? box.clientHeight : innerHeight; };
      var sync = function () { S4.jumpPill(el, top() > view()); };
      src.addEventListener('scroll', sync, { passive: true });
      el.addEventListener('click', function () { (box || window).scrollTo({ top: 0, behavior: S4.motion && S4.motion.reduced() ? 'auto' : 'smooth' }); });
      sync();
    });
  });
})();
