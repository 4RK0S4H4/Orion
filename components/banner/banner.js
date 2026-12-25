/* Banner: [data-dismiss] inside a .s4-banner fades it out, hides it and fires s4-close (bubbling). */
S4.register('banner', '.s4-banner [data-dismiss]', function (btn) {
  btn.addEventListener('click', function () {
    var b = btn.closest('.s4-banner');
    b.setAttribute('data-closing', '');
    var done = function () { b.hidden = true; b.removeAttribute('data-closing'); S4.util.emit(b, 's4-close', {}); };
    S4.motion.reduced() ? done() : setTimeout(done, 200);
  });
});
