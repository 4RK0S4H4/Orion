/* Jump pill (0097): data-jump, S4.jumpPill(el, show). See README. */
S4.jumpPill = function (el, show) {
  show = show !== false;
  if (show === !(el.hidden || el.inert)) return;
  if (!show) S4.util.release(el);
  S4.transition._show(el, show, el.getAttribute('data-place'));
};
S4.register('jump-pill', '.s4-jump-pill[data-jump]', function (el) {
  var box = document.querySelector(el.getAttribute('data-jump-in')), sc = box || window, y = function () { return box ? box.scrollTop : scrollY; };
  var sync = function () { S4.jumpPill(el, y() > (box ? box.clientHeight : innerHeight)); };
  sc.addEventListener('scroll', sync, { passive: true });
  el.addEventListener('click', function () { sc.scrollTo({ top: 0, behavior: S4.motion.reduced() ? 'auto' : 'smooth' }); });
  sync();
});
