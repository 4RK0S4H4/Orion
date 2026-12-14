/* Focus That Fills In lab (explore/review-focus-fill.html). A draft, not Orion: nothing in components/ uses it.
   Nothing travels between controls. The ring appears only on the control that gets the focus, drawn in from the side that faces the
   control the focus came from. Direction is computed from the two controls' real centres, so it works in every direction and in
   right-to-left. Keyboard focus only (<html data-s4-input="key">); the Step and Auto-play buttons stand in for a keyboard on a phone.
   Timing is read from Orion's own tokens (the skeleton's cycle, the slow-effects spring); reduced motion is instant. Every movement is a Web Animation, so the scrubber can freeze it. */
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
      var DIM = 0.32;   /* the quiet ring: the ring color at low strength, like a skeleton block */
      var layers = [], anims = [], prev = null, force = false;
      if (mode !== 'A') for (var li = 0; li < 3; li++) { var r0 = document.createElement('i'); r0.className = 'ff-ring'; r0.setAttribute('aria-hidden', 'true'); stage.appendChild(r0); layers.push(r0); }
      var base = layers[0], fillR = layers[1], band = layers[2];
      /* the skeleton's own pace (its cycle token, read from a probe) */
      var probe = document.createElement('i'); probe.className = 's4-skeleton'; probe.setAttribute('aria-hidden', 'true'); probe.style.cssText = 'position:absolute;inline-size:0;block-size:0;min-height:0;visibility:hidden'; stage.appendChild(probe);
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
      function cancel() { anims.forEach(function (x) { try { x.cancel(); } catch (e) {} }); anims = []; }
      function hide() { cancel(); layers.forEach(function (l) { l.style.opacity = '0'; }); }
      function mask(l, g) { l.style.maskImage = l.style.webkitMaskImage = g || ''; }
      /* soft-edged fill round both ways from angle t: black behind the front W, soft ahead of it by S */
      function fillMask(t, S) { return 'conic-gradient(from ' + t + 'deg, #000 0, #000 var(--ff-w), transparent calc(var(--ff-w) + ' + S + 'deg), transparent calc(360deg - var(--ff-w) - ' + S + 'deg), #000 calc(360deg - var(--ff-w)))'; }
      function bandMask(t, B) { return 'conic-gradient(from ' + t + 'deg, transparent 0, transparent calc(var(--ff-w) - ' + B + 'deg), #000 calc(var(--ff-w) - ' + (B * 0.3) + 'deg), transparent var(--ff-w), transparent calc(360deg - var(--ff-w)), #000 calc(360deg - var(--ff-w) + ' + (B * 0.3) + 'deg), transparent calc(360deg - var(--ff-w) + ' + B + 'deg))'; }
      function show(t, from) {
        var b = box(targetOf(t)); cancel();
        layers.forEach(function (l) { l.style.left = b.x + 'px'; l.style.top = b.y + 'px'; l.style.width = b.w + 'px'; l.style.height = b.h + 'px'; l.style.borderRadius = b.r + 'px'; mask(l, ''); l.style.opacity = '0'; });
        var dimmed = mode !== 'C';
        base.style.opacity = dimmed ? String(DIM) : '1';
        if (mode === 'C') { base.style.opacity = '0'; }
        if (!from || reduced()) { (dimmed ? base : fillR).style.opacity = '1'; if (mode === 'C') fillR.style.opacity = '1'; return; }   /* no earlier control, or reduced motion: the ring is just there */
        var d = dirOf(from, b), slow = ctl.slow.checked ? 4 : 1;
        var cyc = parseFloat(getComputedStyle(probe).getPropertyValue('--s4-skeleton-cycle')) || 1600, dur = Math.round(cyc / 3) * slow;
        var toA = Math.round(Math.atan2(-d.x, d.y) * 180 / Math.PI);
        var es = S4.motion.spring('slow-effects'), o = { duration: Math.max(es.duration, 200) * slow, easing: es.easing, fill: 'both' };
        var sk = { duration: dur, easing: 'ease-in-out', fill: 'both' };
        function done(a) { a.onfinish = function () { mask(fillR, ''); fillR.style.opacity = '1'; base.style.opacity = '1'; layers.forEach(function (l, i) { if (i) l.style.opacity = i === 1 ? '1' : '0'; }); }; return a; }
        if (mode === 'C') {   /* round 1: the full ring draws itself with a hard end */
          mask(fillR, 'conic-gradient(from calc(' + toA + 'deg - var(--ff-w)), #000 0 calc(2 * var(--ff-w)), transparent 0)'); fillR.style.opacity = '1';
          anims.push(fillR.animate([{ '--ff-w': '0deg' }, { '--ff-w': '181deg' }], { duration: Math.max(S4.motion.spring('effects').duration, 200) * slow, easing: S4.motion.spring('effects').easing, fill: 'both' }));
        } else if (mode === 'E') {   /* quiet ring at once; the full ring fills in from the near point, both ways, with a soft front */
          mask(fillR, fillMask(toA, 30)); fillR.style.opacity = '1';
          anims.push(done(fillR.animate([{ '--ff-w': '-30deg' }, { '--ff-w': '180deg' }], sk)));
        } else if (mode === 'F') {   /* quiet ring at once; a soft bright band flows round both ways and the ring brightens behind it */
          mask(fillR, fillMask(toA, 90)); fillR.style.opacity = '1'; mask(band, bandMask(toA, 80)); band.style.opacity = '1';
          anims.push(done(fillR.animate([{ '--ff-w': '-90deg', opacity: 0.4 }, { '--ff-w': '180deg', opacity: 1 }], sk)));
          anims.push(band.animate([{ '--ff-w': '0deg', opacity: 0 }, { '--ff-w': '40deg', opacity: 1, offset: 0.2 }, { '--ff-w': '230deg', opacity: 1, offset: 0.8 }, { '--ff-w': '260deg', opacity: 0 }], sk));
        } else if (mode === 'G') {   /* quiet ring at once, brightening evenly: opacity only, no direction */
          anims.push(base.animate([{ opacity: DIM }, { opacity: 1 }], o)); base.style.opacity = '1';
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
        timer = setInterval(function () { var fz = document.querySelector('.rv-scrub button.on'); if (!fz) step(); }, ctl.slow.checked ? 2400 : 1200);   /* frozen means the demo holds still */
      });
      stage.addEventListener('keydown', function () { clearDemo(); });
    };
    return el;
  }
  window.S4Fill = { demo: demo };
})();
