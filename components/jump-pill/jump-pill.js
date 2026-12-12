/* Jump pill (0097): data-jump, S4.jumpPill(el, show). See README. */
S4.jumpPill = function (el, show) {
  show = show !== false;
  if (show === !el.hidden) return;
  if (show) { el.hidden = false; S4.transition.emerge(el, { from: el.getAttribute('data-place') === 'top' ? 'top' : 'bottom' }); }
  else { S4.util.release(el); S4.transition.emerge(el, { open: false }).then(function () { el.hidden = true; }); }
};
S4.register('jump-pill', function (scope) {
  S4.util.all(scope, '.s4-jump-pill[data-jump]').forEach(function (el) {
    if (!S4.util.once(el, 'jump')) return;
    var box = document.querySelector(el.getAttribute('data-jump-in')), sc = box || window, y = function () { return box ? box.scrollTop : scrollY; };
    var sync = function () { S4.jumpPill(el, y() > (box ? box.clientHeight : innerHeight)); };
    sc.addEventListener('scroll', sync, { passive: true });
    el.addEventListener('click', function () { sc.scrollTo({ top: 0, behavior: S4.motion.reduced() ? 'auto' : 'smooth' }); });
    sync();
  });
});
