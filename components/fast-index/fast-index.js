/* Fast-scroll index (decision 0097): drag along .s4-index and the list jumps to the section whose letter is under the finger,
   a glass bubble (.s4-index-bubble) naming it. Each letter is a link to its section, so the keyboard and a tap work without
   this script. The jump is instant while dragging (nothing animates under the finger, decision 0052). */
S4.register('fast-index', function (scope) {
  S4.util.all(scope, '.s4-index').forEach(function (rail) {
    if (!S4.util.once(rail, 'index')) return;
    var bubble = rail.querySelector('.s4-index-bubble'), down = false, now = null;
    function at(e) {
      var ls = [].slice.call(rail.querySelectorAll('.s4-index-letter')), r = rail.getBoundingClientRect(), i = 0;
      ls.forEach(function (l, k) { var b = l.getBoundingClientRect(); if (e.clientY >= b.top) i = k; });
      var l = ls[i]; if (!l || l === now) return; now = l;
      ls.forEach(function (x) { x.removeAttribute('aria-current'); }); l.setAttribute('aria-current', 'true');
      if (bubble) { bubble.textContent = l.textContent; var b = l.getBoundingClientRect(); rail.style.setProperty('--_y', (b.top + b.height / 2 - r.top) + 'px'); }
      var to = document.querySelector(l.getAttribute('href')); if (to) to.scrollIntoView({ block: 'start', behavior: 'instant' });
      S4.util.say(l.textContent);
    }
    rail.addEventListener('pointerdown', function (e) { if (e.button) return; down = true; now = null; rail.setPointerCapture(e.pointerId); rail.setAttribute('data-held', ''); e.preventDefault(); at(e); });
    rail.addEventListener('pointermove', function (e) { if (down) at(e); });
    function up() { down = false; rail.removeAttribute('data-held'); }
    rail.addEventListener('pointerup', up); rail.addEventListener('pointercancel', up);
    rail.addEventListener('click', function (e) { if (e.detail && e.target.closest('.s4-index-letter')) e.preventDefault(); });   /* the drag already went there */
  });
});
