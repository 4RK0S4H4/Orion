/* Fast-scroll index (0097): drag along .s4-index to jump. See README. */
S4.register('fast-index', function (scope) {
  S4.util.all(scope, '.s4-index').forEach(function (rail) {
    if (!S4.util.once(rail, 'index')) return;
    var bubble = rail.querySelector('.s4-index-bubble'), down, now;
    function at(e) {
      var ls = [].slice.call(rail.querySelectorAll('.s4-index-letter')), i = 0, l, b;
      ls.forEach(function (x, k) { if (e.clientY >= x.getBoundingClientRect().top) i = k; });
      if (!(l = ls[i]) || l === now) return;
      now = l; b = l.getBoundingClientRect();
      bubble.textContent = l.textContent; rail.style.setProperty('--_y', b.top + b.height / 2 - rail.getBoundingClientRect().top + 'px');
      var to = document.querySelector(l.getAttribute('href')); if (to) to.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    function up() { down = 0; rail.removeAttribute('data-held'); }
    rail.addEventListener('pointerdown', function (e) { if (e.button) return; down = 1; now = 0; rail.setPointerCapture(e.pointerId); rail.setAttribute('data-held', ''); e.preventDefault(); at(e); });
    rail.addEventListener('pointermove', function (e) { if (down) at(e); });
    rail.addEventListener('pointerup', up); rail.addEventListener('pointercancel', up);
  });
});
