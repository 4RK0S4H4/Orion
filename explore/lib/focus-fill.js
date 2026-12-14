/* Focus That Fills In lab (explore/review-focus-fill.html). A draft, not Orion: nothing in components/ uses it.
   Nothing travels between controls. The ring appears only on the control that gets the focus, drawn in from the side that faces the
   control the focus came from. Direction is computed from the two controls' real centres, so it works in every direction and in
   right-to-left. Keyboard focus only (<html data-s4-input="key">); the Step and Auto-play buttons stand in for a keyboard on a phone.
   Timing is read from Orion's own spring tokens; reduced motion is instant. Every movement is a Web Animation, so the scrubber can freeze it. */
(function () {
  'use strict';
  var OFF = 5;   /* ring outer edge: offset 2 + width 3, read from the tokens below */
  var reduced = function () { return S4.motion.reduced(); };
  var ic = function (n) { return '<span class="s4-icon" data-icon="' + n + '"></span>'; };
  function icons(root) { root.querySelectorAll('.s4-icon[data-icon]').forEach(function (i) { S4.icon.set(i, i.getAttribute('data-icon')); }); }
  function ringOff() { return (parseFloat(S4.util.css('--s4-focus-ring-width')) || 3) + (parseFloat(S4.util.css('--s4-focus-ring-offset')) || 2); }

  function targetOf(t) {
    if (t.closest('.s4-text-field')) return t.closest('.s4-text-field');
    return t;
  }
  function html(mode) {
    var u = Math.random().toString(36).slice(2, 6);
    return '<p><b>On a computer, press Tab, Shift+Tab or the arrow keys.</b> A phone has no Tab key, so tap Step Focus, or Auto-play, to see where the ring comes in from.</p>' +
      '<div class="ff-stage" data-fill="' + mode + '">' +
        '<div class="ff-bar" role="toolbar" aria-label="Edit">' + [['add', 'Add'], ['edit', 'Edit'], ['share', 'Share'], ['delete', 'Delete']].map(function (b, i) { return '<button class="s4-icon-button" data-k="' + i + '" type="button" aria-label="' + b[1] + '">' + ic(b[0]) + '</button>'; }).join('') + '</div>' +
        '<div class="ff-chips s4-chip-set" data-select="single"><button class="s4-chip" data-k="4" data-type="filter" aria-pressed="false" type="button">Day</button><button class="s4-chip" data-k="5" data-type="filter" aria-pressed="false" type="button">Week</button><button class="s4-chip" data-k="6" data-type="filter" aria-pressed="false" type="button">Month</button></div>' +
        '<div class="s4-text-field"><label for="ff-n' + u + '">Trip Name</label><input data-k="7" id="ff-n' + u + '" value="Lisbon in May"></div>' +
        '<div class="s4-text-field"><label for="ff-e' + u + '">Email</label><input data-k="8" id="ff-e' + u + '" type="email" placeholder="you@example.com"></div>' +
        '<ul class="s4-list">' + ['Flights', 'Hotel', 'Tickets'].map(function (n, i) { return '<li><a class="s4-list-item" data-k="' + (9 + i) + '" href="#"><span class="s4-list-content"><span class="s4-list-headline">' + n + '</span></span></a></li>'; }).join('') + '</ul>' +
        '<div class="ff-actions"><button class="s4-button" data-k="12" data-variant="tonal" data-color="neutral" type="button"><span class="s4-button-label">Cancel</span></button><button class="s4-button" data-k="13" type="button"><span class="s4-button-label">Save</span></button></div>' +
      '</div>' +
      '<div class="ff-ctl"><button class="s4-button" data-variant="tonal" data-color="neutral" data-size="s" type="button" data-step><span class="s4-button-label">Step Focus</span></button><button class="s4-button" data-variant="tonal" data-color="neutral" data-size="s" type="button" data-auto aria-pressed="false"><span class="s4-button-label">Auto-Play</span></button>' +
      '<label class="s4-switch ff-sw" aria-label="Slow Motion"><input type="checkbox" role="switch" data-slow><span class="s4-switch-track"><span class="s4-switch-handle"></span></span></label><span>Slow Motion</span>' +
      '<label class="s4-switch ff-sw" aria-label="Right to Left"><input type="checkbox" role="switch" data-rtl><span class="s4-switch-track"><span class="s4-switch-handle"></span></span></label><span>Right to Left</span></div>';
  }

  function demo(mode) {
    var el = document.createElement('div'); el.className = 'ff-pv'; el.innerHTML = html(mode);
    var stage = el.querySelector('.ff-stage');
    el._build = function () {
      S4.init(el); icons(el);
      var ctl = {}; ['slow', 'rtl'].forEach(function (k) { ctl[k] = el.querySelector('[data-' + k + ']'); });
      var byK = function (k) { return stage.querySelector('[data-k="' + k + '"]'); };
      var ring = null, anim = null, prev = null, force = false;
      if (mode !== 'A') { ring = document.createElement('i'); ring.className = 'ff-ring'; ring.setAttribute('aria-hidden', 'true'); stage.appendChild(ring); }
      function clearDemo() { stage.querySelectorAll('.ff-demo-ring').forEach(function (n) { n.classList.remove('ff-demo-ring'); }); }
      function box(t) {
        var off = ringOff(), sr = stage.getBoundingClientRect(), r = t.getBoundingClientRect(), cs = getComputedStyle(t);
        if (t.classList.contains('s4-text-field')) {   /* the quiet box is the field's second row: the input plus its padding */
          var inp = t.querySelector('input'), ir = inp.getBoundingClientRect(), ics = getComputedStyle(inp);
          r = { left: r.left, width: r.width, top: ir.top - (parseFloat(ics.paddingTop) || 0), height: ir.height + (parseFloat(ics.paddingTop) || 0) + (parseFloat(ics.paddingBottom) || 0) }; cs = getComputedStyle(t, '::before');
        }
        var w = r.width + 2 * off, h = r.height + 2 * off;
        return { x: r.left - sr.left - off, y: r.top - sr.top - off, w: w, h: h, r: Math.min((parseFloat(cs.borderTopLeftRadius) || 0) + off, h / 2),
                 cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
      }
      /* the unit direction from where the focus was to where it is, in screen space, from the two controls' real centres */
      function dirOf(from, to) { var dx = to.cx - from.cx, dy = to.cy - from.cy, l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l }; }
      function hide() { if (!ring) return; if (anim) { try { anim.cancel(); } catch (e) {} anim = null; } ring.style.opacity = '0'; }
      function show(t, from) {
        var b = box(targetOf(t));
        if (anim) { try { anim.cancel(); } catch (e) {} anim = null; }
        ring.style.left = b.x + 'px'; ring.style.top = b.y + 'px'; ring.style.width = b.w + 'px'; ring.style.height = b.h + 'px'; ring.style.borderRadius = b.r + 'px';
        ring.style.maskImage = ring.style.webkitMaskImage = ''; ring.style.transformOrigin = ''; ring.style.opacity = '1';
        if (!from || reduced()) return;   /* no earlier control (focus came from outside) or reduced motion: the ring is just there */
        var d = dirOf(from, b), s = S4.motion.spring('effects'), slow = ctl.slow.checked ? 4 : 1;
        var o = { duration: Math.max(s.duration, 200) * slow, easing: s.easing, fill: 'both' };
        if (mode === 'B') {   /* a soft-edged band sweeps across from the near edge (a mask, not transform/opacity) */
          var ang = Math.round(Math.atan2(d.x, -d.y) * 180 / Math.PI);
          var g = 'linear-gradient(' + ang + 'deg, #000 calc(var(--ff-p) * 1%), transparent calc(var(--ff-p) * 1% + 14%))';
          ring.style.maskImage = ring.style.webkitMaskImage = g;
          anim = ring.animate([{ '--ff-p': -14 }, { '--ff-p': 100 }], o);
        } else if (mode === 'C') {   /* the line draws itself from the point nearest A and runs both ways round (a conic mask) */
          var toA = Math.round(Math.atan2(-d.x, d.y) * 180 / Math.PI);
          var gc = 'conic-gradient(from calc(' + toA + 'deg - var(--ff-w)), #000 0 calc(2 * var(--ff-w)), transparent 0)';
          ring.style.maskImage = ring.style.webkitMaskImage = gc;
          anim = ring.animate([{ '--ff-w': '0deg' }, { '--ff-w': '181deg' }], o);
        } else if (mode === 'D') {   /* grows out of the edge facing A (transform and opacity only) */
          var m = Math.max(Math.abs(d.x), Math.abs(d.y)) || 1, nx = d.x / m, ny = d.y / m;
          ring.style.transformOrigin = (50 - 50 * nx) + '% ' + (50 - 50 * ny) + '%';
          anim = ring.animate([{ transform: 'scale(' + (1 - 0.4 * Math.abs(nx)) + ',' + (1 - 0.4 * Math.abs(ny)) + ')', opacity: 0 }, { transform: 'scale(1,1)', opacity: 1 }], o);
        }
      }
      var info = el.querySelector('[data-step]');
      stage.addEventListener('focusin', function (e) {
        var t = e.target; if (!t.dataset.k) return;
        var keyboard = document.documentElement.dataset.s4Input === 'key' || force;
        if (!keyboard) return;
        var from = prev && prev !== t ? box(targetOf(prev)) : null; prev = t;
        if (mode === 'A') { clearDemo(); if (force) targetOf(t).classList.add('ff-demo-ring'); return; }
        show(t, from);
      });
      stage.addEventListener('focusout', function (e) {
        /* the last control is kept while the focus is on this card's own Step and Auto-Play buttons, and forgotten when it leaves the card */
        if (!e.relatedTarget || !el.contains(e.relatedTarget)) prev = null;
        if (!e.relatedTarget || !stage.contains(e.relatedTarget)) { hide(); clearDemo(); }
      });
      stage.addEventListener('click', function (e) { if (e.target.closest('a[href="#"]')) e.preventDefault(); });
      ctl.rtl.addEventListener('change', function () { stage.dir = ctl.rtl.checked ? 'rtl' : 'ltr'; });
      /* the path visits every direction: right, down-left, left, down, down, down-right, up-left and back */
      var path = [0, 1, 2, 3, 6, 5, 4, 7, 8, 9, 10, 11, 12, 13, 12, 8, 3, 0], at = -1, timer = 0;
      function step() {
        at = (at + 1) % path.length; var t = byK(path[at]); force = true;
        if (mode === 'A') clearDemo();
        t.focus({ preventScroll: true }); force = false;
      }
      info.addEventListener('click', function () { stop(); step(); });
      var auto = el.querySelector('[data-auto]');
      function stop() { clearInterval(timer); timer = 0; auto.setAttribute('aria-pressed', 'false'); S4.transition.swap(auto.querySelector('.s4-button-label'), 'Auto-Play'); }
      auto.addEventListener('click', function () {
        if (timer) { stop(); return; }
        auto.setAttribute('aria-pressed', 'true'); S4.transition.swap(auto.querySelector('.s4-button-label'), 'Stop'); step();
        timer = setInterval(step, ctl.slow.checked ? 2400 : 1000);
      });
      stage.addEventListener('keydown', function () { clearDemo(); });
    };
    return el;
  }
  window.S4Fill = { demo: demo };
})();
