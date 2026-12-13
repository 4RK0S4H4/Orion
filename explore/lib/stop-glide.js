/* Glide Between Stops lab (explore/review-stop-glide.html): four ways a slider with stops can follow a held finger, each on real
   .s4-slider elements. A lab, not Orion: nothing in components/ uses this. slider.js asks S4.transition.chase for the thumb's
   drawn position (--_vis: thumb, fill, gap and stop dots move as one); here the chase is swapped, per slider, for the variant
   the card shows. A is the shipped chase, untouched (note: it reads its 35ms from S4.motion.spring('follow'), which is 0 today,
   so it lands on each stop at once; see the report for round 85). B, C and D are one spring that keeps its position and speed when the
   target changes (never restarted), and whose stiffness rises with how fast the finger moves, so it glides when you are not
   rushing and never falls far behind when you are. Reduced motion stays instant (the follow spring is 0ms then). */
(function () {
  'use strict';
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var KAPPA = 1.8;      /* the spring is at least this stiff (1/s) per stop a second of finger speed */
  var REACH = 140;     /* extra stiffness (1/s) for each stop the thumb is behind beyond the first */
  var MAG = 0.3;       /* Magnetic: the thumb is drawn at the stop plus this share of the finger's offset from it */
  /* settle = the time to within about 3% of a step (the shipped spring's own definition: w = 5.5 / settle for z = 1) */
  var VARIANTS = {
    A: null,
    B: { w: 5.5 / 0.140, z: 1 },
    C: { w: 3.6 / (0.7 * 0.220), z: 0.7 },
    D: { w: 5.5 / 0.140, z: 1, mag: true }
  };
  var ctls = new WeakMap(), active = null, orig = S4.transition.chase;
  var now = function () { return performance.now(); };

  function Ctl(s, variant) {
    this.s = s; this.input = s.querySelector(':scope > input[type="range"]'); this.variant = variant; this.f = null; this.h = [];
    this.n = Math.max(1, Math.round((parseFloat(this.input.max) - parseFloat(this.input.min)) / (parseFloat(this.input.step) || 1)));
  }
  Ctl.prototype.setFinger = function (f, t) { this.f = clamp(f, 0, 1); this.h.push([t, this.f]); while (this.h.length && t - this.h[0][0] > 100) this.h.shift(); };
  /* the finger's speed in stops a second over the last ~100ms (0 when it has not moved for 80ms) */
  Ctl.prototype.speed = function (t) {
    var h = this.h; if (h.length < 2) return 0;
    var a = h[0], b = h[h.length - 1], dt = b[0] - a[0];
    return t - b[0] > 80 || dt < 4 ? 0 : Math.abs(b[1] - a[1]) / dt * 1000 * this.n;
  };
  Ctl.prototype.held = function () { return this.s.hasAttribute('data-dragging'); };
  Ctl.prototype.fromEvent = function (e) {
    var r = this.input.getBoundingClientRect(), x = (e.clientX - r.left) / (r.width || 1);
    this.setFinger(getComputedStyle(this.s).direction === 'rtl' ? 1 - x : x, now());
  };
  Ctl.prototype.mag = function (f) { var s = Math.round(f * this.n) / this.n; return clamp(s + MAG * (f - s), 0, 1); };

  /* the chase for B, C and D: the same contract as S4.transition.chase ({ from, write, rest }).to(n) */
  function spring(ctl, o) {
    var P = VARIANTS[ctl.variant], x = o.from, v = 0, t = x, raf = 0, last = 0;
    function land() { raf = 0; v = 0; o.write(x = t); o.rest(); }
    function frame(tm) {
      var dt = Math.min((tm - last) / 1000, 0.05), h = 0.004, held = ctl.held(), tt = held && P.mag && ctl.f != null ? ctl.mag(ctl.f) : t;
      var far = Math.max(0, Math.abs(tt - x) * ctl.n - 1);   /* more than a stop behind: stiffen, so it never falls further */
      var w = clamp(Math.max(P.w + REACH * far, KAPPA * ctl.speed(tm)), P.w, 260);
      for (last = tm; dt > 0; dt -= h) { v += (w * w * (tt - x) - 2 * P.z * w * v) * h; x += v * h; if (x < 0 || x > 1) { x = clamp(x, 0, 1); v = 0; } }
      if (!held && Math.abs(t - x) < 5e-4 && Math.abs(v) < 0.05) return land();
      o.write(x); raf = requestAnimationFrame(frame);
    }
    function run() { if (!raf) { last = now(); raf = requestAnimationFrame(frame); } }
    run();
    return { to: function (n) { t = n; if (S4.motion.reduced()) return land(); run(); } };
  }
  S4.transition.chase = function (o) {
    var c = active;
    if (!c || !VARIANTS[c.variant] || S4.motion.reduced()) return orig(o);
    return spring(c, o);
  };

  function attach(s, variant) {
    var c = new Ctl(s, variant); ctls.set(s, c);
    s.addEventListener('pointerdown', function (e) { active = c; c.h = []; if (e.isTrusted) c.fromEvent(e); }, true);   /* a synthetic drag sets the finger itself */
    s.addEventListener('pointermove', function (e) { if (e.isTrusted && c.held()) c.fromEvent(e); }, true);
    return c;
  }

  /* a synthetic drag of the first slider, for measuring: the finger runs from one end to the other in ms, then lifts.
     Reports the most the drawn thumb is behind (or, after the end, past) the finger in stops, the time from lifting to within
     0.05 stop of its stop, and how far past the final stop it went. */
  function drawn(s) { var v = parseFloat(s.style.getPropertyValue('--_vis')); return isNaN(v) ? parseFloat(s.style.getPropertyValue('--_value')) || 0 : v; }
  function drag(s, ms, to) {
    to = to == null ? 1 : to;
    var c = ctls.get(s), input = c.input, n = c.n, min = parseFloat(input.min), step = parseFloat(input.step) || 1;
    return new Promise(function (res) {
      var ev = function (type) { input.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 41, pointerType: 'touch', isPrimary: true })); };
      var set = function (k) { input.value = min + k * step; input.dispatchEvent(new Event('input', { bubbles: true })); };
      set(0); active = c; c.h = []; c.setFinger(0, now()); ev('pointerdown');
      var t0 = 0, prev = 0, frames = 0, lag = 0, over = 0, rel = 0, final = Math.round(to * n) / n;
      (function frame(tm) {
        tm = now(); if (!t0) t0 = tm;
        if (!rel) {
          var p = clamp((tm - t0) / ms, 0, 1), f = p * to;
          if (frames > 2) lag = Math.max(lag, (prev - drawn(s)) * n);   /* against the finger the last frame's drawing could have seen (the frame between a touch and the screen is the same for every option) */
          prev = f; c.setFinger(f, tm); var k = Math.round(f * n);
          if (+input.value !== min + k * step) set(k);
          ev('pointermove'); frames++;
          if (p >= 1) { rel = tm; ev('pointerup'); }
        } else {
          var d = (drawn(s) - final) * n; over = Math.max(over, d);
          if (Math.abs(d) < 0.05 || tm - rel > 1000) return res({ lag: lag, land: Math.round(tm - rel), over: over });
        }
        requestAnimationFrame(frame);
      })();
    });
  }

  window.S4Glide = { attach: attach, drag: drag, ctl: function (s) { return ctls.get(s); }, variants: VARIANTS, params: function () { return { KAPPA: KAPPA, MAG: MAG }; } };
})();
