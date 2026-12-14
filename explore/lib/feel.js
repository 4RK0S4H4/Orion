/* How It Feels lab (explore/review-feel.html): three ideas, each a working demo inside an option card. A lab, not Orion: nothing in
   components/ uses this. Every movement here is transform or opacity (the one exception, a shape morph, redraws a path from a
   spring) and every spring is read from Orion's own --s4-motion-spring-* tokens. Each animation is a Web Animation (or a driver
   animation a path reads its progress from), so the scrubber can freeze and drag through it. Reduced motion is instant. */
(function () {
  'use strict';
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var reduced = function () { return S4.motion.reduced(); };
  var ic = function (n) { return '<span class="s4-icon" data-icon="' + n + '"></span>'; };
  function icons(root) { root.querySelectorAll('.s4-icon[data-icon]').forEach(function (i) { S4.icon.set(i, i.getAttribute('data-icon')); }); }
  /* a spring from Orion's tokens: stiffness, damping ratio */
  function sp(name) {
    var g = function (p) { return S4.util.css('--s4-motion-spring-' + name + '-' + p) || S4.util.css('--md-sys-motion-spring-' + name + '-' + p); };
    var k = parseFloat(g('stiffness')) || 900, z = parseFloat(g('damping'));
    return { k: k, z: z > 0 ? z : 1 };
  }
  /* 0 to 1 position of a spring released from rest, t in seconds */
  function springPos(t, k, z) {
    var w = Math.sqrt(k); if (t <= 0) return 0;
    if (z >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
    var wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t));
  }
  function settleMs(k, z) { var end = 0.05; for (var t = 0; t < 3; t += 0.004) if (Math.abs(springPos(t, k, z) - 1) > 0.003) end = t; return Math.round(end * 1000 + 30); }

  /* ---------- a driver: a finite animation whose progress a path reads (so the scrubber can drive it) ---------- */
  var host = null, ticks = [], raf = 0;
  function getHost() { if (!host) { host = document.createElement('div'); host.setAttribute('aria-hidden', 'true'); host.className = 'fl-host'; document.body.appendChild(host); } return host; }
  function tick() {
    raf = 0;
    for (var i = ticks.length - 1; i >= 0; i--) {
      var d = ticks[i], t = d.a.currentTime; if (t == null) continue;
      d.fn(Math.min(t, d.dur));
      if (d.a.playState === 'finished') { ticks.splice(i, 1); d.fn(d.dur); try { d.a.cancel(); } catch (e) {} if (d.done) d.done(); }
    }
    if (ticks.length) raf = requestAnimationFrame(tick);
  }
  function driver(dur, fn, done) {
    if (reduced()) { fn(dur); if (done) done(); return { cancel: function () {} }; }
    var a = getHost().animate([{ opacity: 0 }, { opacity: 0.001 }], { duration: dur, easing: 'linear', fill: 'forwards' });
    var d = { a: a, dur: dur, fn: fn, done: done }; ticks.push(d); fn(0); if (!raf) raf = requestAnimationFrame(tick);
    return { cancel: function () { var i = ticks.indexOf(d); if (i >= 0) ticks.splice(i, 1); try { a.cancel(); } catch (e) {} } };
  }

  /* =====================================================================================================
     Q1. Things you drag keep your speed
     ===================================================================================================== */
  var C_Z = 0.7;   /* option C: slightly underdamped */
  /* throw a spring from x0 with speed v0 to rest at t; samples every 8 ms; bounds clamp the container */
  function simulate(x0, v0, t, k, z, lo, hi) {
    var x = x0, v = v0, out = [x0], dt = 0.001, c = 2 * z * Math.sqrt(k), still = 0, past = 0, dir = t >= x0 ? 1 : -1;
    for (var i = 1; i < 2400; i++) {
      v += (-k * (x - t) - c * v) * dt; x += v * dt;
      if (x < lo) { x = lo; if (v < 0) v = 0; } if (x > hi) { x = hi; if (v > 0) v = 0; }
      past = Math.max(past, (x - t) * dir);
      if (i % 8 === 0) out.push(x);
      if (Math.abs(x - t) < 0.08 && Math.abs(v) < 4) { if (++still > 8) break; } else still = 0;
    }
    out.push(t); return { frames: out, past: past };
  }
  var tr = function (axis, v) { return axis === 'y' ? 'translate3d(0,' + v + 'px,0)' : 'translate3d(' + v + 'px,0,0)'; };

  /* one draggable thing. o: el, handle, axis, base, rests(), lo(), hi(), give [lo, hi] (px past an end, option C), mode(), links [{el, f(x) -> style}],
     onMove(x), onSettle(x), onTap(e), onRelease(info), ignore (selector that does not start a drag) */
  function Drag(o) {
    var x = o.start || 0, anims = [], drag = null, axis = o.axis || 'x', base = function () { return typeof o.base === 'function' ? o.base() : (o.base || 0); }, handle = o.handle || o.el;
    function setLinks(px) { (o.links || []).forEach(function (l) { var s = l.f(px); for (var k in s) l.el.style[k] = s[k]; }); }
    function render(px) { x = px; o.el.style.transform = tr(axis, px + base()); setLinks(px); if (o.onMove) o.onMove(px); }
    function readX() { var m = new DOMMatrix(getComputedStyle(o.el).transform); return (axis === 'y' ? m.m42 : m.m41) - base(); }
    function stop() {
      if (!anims.length) return false;
      var cur = readX(); anims.forEach(function (a) { try { a.cancel(); } catch (e) {} }); anims = []; render(cur); return true;
    }
    function bounds(mode) { var g = mode === 'C' ? (o.give || [0, 0]) : [0, 0]; return [o.lo() - g[0], o.hi() + g[1]]; }
    function run(from, to, v0, mode, info) {
      stop();
      if (reduced() || from === to) { render(to); if (o.onSettle) o.onSettle(to); return; }
      var kf = [], dur, opt, past = 0;
      if (mode === 'A') {
        var s = S4.motion.spring('spatial'); dur = s.duration; opt = { duration: dur, easing: s.easing, fill: 'forwards' };
        kf = [from, to].map(function (px) { return px; });
      } else {
        var p = sp('spatial-calm'), b = bounds(mode), r = simulate(from, v0, to, p.k, mode === 'C' ? C_Z : 1, b[0], b[1]);
        kf = r.frames; past = r.past; dur = Math.max(16, (kf.length - 1) * 8); opt = { duration: dur, easing: 'linear', fill: 'forwards' };
      }
      var mk = function (f) { return kf.map(function (px) { return f(px); }); };
      if (o.onTarget) o.onTarget(to);
      anims.push(o.el.animate(mk(function (px) { return { transform: tr(axis, px + base()) }; }), opt));
      (o.links || []).forEach(function (l) { anims.push(l.el.animate(mk(function (px) { return l.f(px); }), opt)); });
      var main = anims[0], mine = anims;
      main.finished.then(function () { if (anims !== mine) return; render(to); mine.forEach(function (a) { try { a.cancel(); } catch (e) {} }); anims = []; if (o.onSettle) o.onSettle(to); }).catch(function () {});
      if (o.onRelease && info) { info.ms = Math.round(dur); info.past = past; o.onRelease(info); }
    }
    function nearest(list, v) { return list.reduce(function (a, b) { return Math.abs(b - v) < Math.abs(a - v) ? b : a; }); }
    var pos = function (e) { return axis === 'y' ? e.clientY : e.clientX; };
    handle.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || (o.ignore && e.target.closest(o.ignore))) return;
      stop(); if (o.capture) { try { handle.setPointerCapture(e.pointerId); } catch (x2) {} }
      drag = { id: e.pointerId, p0: pos(e), x0: x, moved: false, s: [{ t: performance.now(), p: pos(e) }] };
    });
    handle.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = pos(e) - drag.p0;
      if (!drag.moved) { if (Math.abs(d) < 5) return; drag.moved = true; try { handle.setPointerCapture(e.pointerId); } catch (x2) {} if (o.onGrab) o.onGrab(); }
      render(clamp(drag.x0 + d, o.lo(), o.hi()));
      var now = performance.now(); drag.s.push({ t: now, p: pos(e) }); while (drag.s.length > 2 && now - drag.s[0].t > 100) drag.s.shift();
    });
    function end(e, cancelled) {
      if (!drag || e.pointerId !== drag.id) return; var d = drag; drag = null;
      if (!d.moved) { if (!cancelled && o.onTap) o.onTap(e); return; }
      try { handle.releasePointerCapture(e.pointerId); } catch (x2) {}
      var s = d.s, first = s[0], last = s[s.length - 1], v = 0;
      if (!cancelled && performance.now() - last.t < 90 && last.t - first.t > 10) v = (last.p - first.p) / (last.t - first.t) * 1000;
      var mode = o.mode(), rests = o.rests(), A = mode === 'A', to = nearest(rests, A ? x : x + v * 0.2);
      run(x, to, A ? 0 : v, mode, { finger: v, used: A ? 0 : v });
    }
    handle.addEventListener('pointerup', function (e) { end(e, false); });
    handle.addEventListener('pointercancel', function (e) { end(e, true); });
    return {
      x: function () { return x; }, render: render, stop: stop,
      go: function (to, v0) { var mode = o.mode(); run(x, to, mode === 'A' ? 0 : (v0 || 0), mode, null); },
      from: function (a, to) { var mode = o.mode(); render(a); run(a, to, 0, mode, null); },
      reset: function () { stop(); x = 0; o.el.style.transform = ''; setLinks(0); }
    };
  }

  /* ---------- the demo phone: four drags ---------- */
  var ROWS = [['AC', 'Airline Receipt', 'Today, 9:14'], ['HB', 'Hotel Booking', 'Yesterday'], ['TM', 'Train Pass', 'Monday']];
  var ITEMS = [['Pack Bags', 'Before Friday'], ['Print Tickets', 'At the airport'], ['Change Money', 'Euros'], ['Water Plants', 'Neighbour']];
  function phone(mode, theme) {
    var el = document.createElement('div'); el.className = 'fl-device';
    var uid = Math.random().toString(36).slice(2, 7);
    el.innerHTML = '<div class="fl-phone-frame">' +
      '<div class="fl-phone" data-theme="' + theme + '" data-mode="' + mode + '">' +
      '<header class="s4-top-app-bar"><div class="s4-app-bar-title-group"><h3 class="s4-app-bar-title">Trips</h3></div></header>' +
      '<div class="fl-body">' +
        '<nav class="fl-rail" aria-label="Sections"><div class="fl-rail-icons">' + ['home', 'route', 'bookmark', 'settings'].map(function (n, i) { return '<button class="s4-icon-button" type="button" aria-label="' + ['Home', 'Trips', 'Saved', 'Settings'][i] + '"' + (i === 1 ? ' data-selected' : '') + '>' + ic(n) + '</button>'; }).join('') + '</div>' +
        '<div class="fl-rail-labels">' + ['Home', 'Trips', 'Saved', 'Settings'].map(function (n) { return '<span>' + n + '</span>'; }).join('') + '</div>' +
        '<div class="fl-rail-handle" role="separator" aria-orientation="vertical" aria-label="Resize the side rail"><i></i></div></nav>' +
        '<div class="fl-main">' +
          '<section class="fl-zone"><h4 class="fl-zone-t">1. Swipe a Row</h4><div class="fl-swipes">' + ROWS.map(function (r) {
            return '<div class="fl-swipe"><div class="fl-swipe-act">' + ic('delete') + '<span>Delete</span></div><div class="fl-swipe-row"><span class="s4-avatar" data-size="s">' + r[0] + '</span><span class="fl-txt"><b>' + r[1] + '</b><small>' + r[2] + '</small></span></div></div>'; }).join('') + '</div></section>' +
          '<section class="fl-zone"><h4 class="fl-zone-t">2. Reorder by the Handle</h4><ul class="fl-reorder">' + ITEMS.map(function (r) {
            return '<li class="fl-item"><span class="fl-item-h" aria-hidden="true">' + ic('menu') + '</span><span class="fl-txt"><b>' + r[0] + '</b><small>' + r[1] + '</small></span></li>'; }).join('') + '</ul></section>' +
          '<section class="fl-zone fl-zone-row"><button class="s4-button" data-variant="tonal" data-color="neutral" type="button" data-open><span class="s4-button-label">3. Open Panel</span></button></section>' +
        '</div>' +
        '<div class="fl-scrim" hidden></div>' +
        '<div class="fl-sheet s4-glass" hidden><div class="fl-grab"><i></i></div><h4 class="fl-sheet-t">Share This Trip</h4><ul class="fl-sheet-l"><li>' + ic('person') + '<span>Maya Chen</span></li><li>' + ic('mail') + '<span>Send a Link</span></li></ul><div class="fl-sheet-a"><button class="s4-button" data-variant="tonal" data-color="neutral" type="button" data-done><span class="s4-button-label">Done</span></button></div></div>' +
      '</div></div></div>';
    var ph = el.querySelector('.fl-phone'), body = el.querySelector('.fl-body'), rd = document.createElement('p');
    rd.className = 'fl-read'; rd.setAttribute('aria-live', 'polite'); rd.textContent = 'Drag, then let go. The last release shows here.'; el.appendChild(rd);
    var M = function () { return mode; };
    var report = function (name) { return function (i) {
      var t = name + ': finger ' + Math.round(Math.abs(i.finger)) + ' px/s' + (mode === 'A' ? ' (not kept), ' : ', kept, ') + 'settles in ' + i.ms + ' ms' + (mode === 'C' ? ', ' + i.past.toFixed(1) + ' px past' : '') + '.';
      rd.textContent = t; }; };
    var pending = [];   /* things that need layout, built once the phone is on screen */
    function wire() {
      /* 1. swipe rows */
      var OPEN = 88;
      ph.querySelectorAll('.fl-swipe').forEach(function (box) {
        var row = box.querySelector('.fl-swipe-row'), act = box.querySelector('.fl-swipe-act'), W = function () { return box.offsetWidth; };
        var d = Drag({ el: row, mode: M, rests: function () { return [0, -OPEN, -W()]; }, lo: function () { return -W(); }, hi: function () { return 0; }, give: [0, 0],
          onRelease: report('Swipe'),
          onTap: function () { if (d.x() < -4) d.go(0); },
          onSettle: function (px) {
            if (px <= -W() + 1) { box.classList.add('fl-gone'); setTimeout(function () { d.reset(); box.classList.remove('fl-gone'); box.animate([{ opacity: 0 }, { opacity: 1 }], S4.motion.spring('effects').duration ? { duration: S4.motion.spring('effects').duration, easing: S4.motion.spring('effects').easing } : { duration: 1 }); }, 900); }
          } });
        act.addEventListener('click', function () { if (d.x() <= -OPEN + 4) d.go(-W()); });
      });
      /* 2. reorder */
      var ul = ph.querySelector('.fl-reorder'), items = Array.prototype.slice.call(ul.children), H = function () { return items[0].offsetHeight; };
      function slide(li, to) {
        var m = new DOMMatrix(getComputedStyle(li).transform), cur = m.m42; if (li._a) { try { li._a.cancel(); } catch (e) {} li._a = null; }
        li._sh = to; if (cur === to) { li.style.transform = to ? tr('y', to) : ''; return; }
        if (reduced()) { li.style.transform = to ? tr('y', to) : ''; return; }
        var s = S4.motion.spring('fast-spatial-calm'), a = li.animate([{ transform: tr('y', cur) }, { transform: tr('y', to) }], { duration: s.duration, easing: s.easing, fill: 'forwards' }); li._a = a;
        a.finished.then(function () { if (li._a !== a) return; li.style.transform = to ? tr('y', to) : ''; a.cancel(); li._a = null; }).catch(function () {});
      }
      function shiftFor(li, px) {
        var i = Array.prototype.indexOf.call(ul.children, li), s = clamp(i + Math.round(px / H()), 0, items.length - 1);
        Array.prototype.forEach.call(ul.children, function (o, j) { if (o === li) return; var want = (j > i && j <= s) ? -H() : (j < i && j >= s) ? H() : 0; if (want !== o._sh) slide(o, want); });
      }
      items.forEach(function (li) {
        li._sh = 0;
        var idx = function () { return Array.prototype.indexOf.call(ul.children, li); }, n = items.length;
        var d = Drag({ el: li, handle: li.querySelector('.fl-item-h'), capture: true, axis: 'y', mode: M,
          rests: function () { var out = [], i = idx(); for (var s = 0; s < n; s++) out.push((s - i) * H()); return out; },
          lo: function () { return -idx() * H(); }, hi: function () { return (n - 1 - idx()) * H(); }, give: [0, 0],
          onGrab: function () { li.classList.add('fl-lift'); },
          onMove: function (px) { shiftFor(li, px); },
          onTarget: function (px) { shiftFor(li, px); },
          onRelease: report('Reorder'),
          onSettle: function (px) {
            var i = idx(), s = clamp(i + Math.round(px / H()), 0, n - 1);
            Array.prototype.forEach.call(ul.children, function (o) { if (o._a) { try { o._a.cancel(); } catch (e) {} o._a = null; } o.style.transform = ''; o._sh = 0; });
            li.classList.remove('fl-lift'); d.reset();
            if (s !== i) { ul.removeChild(li); ul.insertBefore(li, ul.children[s] || null); }
          } });
      });
      /* 3. modal panel */
      var sheet = ph.querySelector('.fl-sheet'), scrim = ph.querySelector('.fl-scrim'), SH = function () { return sheet.offsetHeight + 24; };
      var sd = Drag({ el: sheet, axis: 'y', mode: M, rests: function () { return [0, SH()]; }, lo: function () { return 0; }, hi: function () { return SH(); }, give: [6, 0],
        links: [{ el: scrim, f: function (px) { return { opacity: String(clamp(1 - px / SH(), 0, 1) * (parseFloat(S4.util.css('--s4-scrim-opacity')) || 0.16)) }; } }],
        onRelease: report('Panel'),
        onSettle: function (px) { if (px >= SH() - 1) { sheet.hidden = true; scrim.hidden = true; } } });
      function openSheet() { sheet.hidden = false; scrim.hidden = false; sd.from(SH(), 0); }
      ph.querySelector('[data-open]').addEventListener('click', openSheet);
      ph.querySelector('[data-done]').addEventListener('click', function () { sd.go(SH()); });
      scrim.addEventListener('click', function () { sd.go(SH()); });
      /* 4. side rail */
      var labels = ph.querySelector('.fl-rail-labels'), handle = ph.querySelector('.fl-rail-handle'), LBL = function () { return labels.offsetWidth; };
      var rd2 = Drag({ el: labels, handle: handle, capture: true, base: function () { return -LBL(); }, mode: M, rests: function () { return [0, LBL()]; }, lo: function () { return 0; }, hi: function () { return LBL(); }, give: [6, 6],
        links: [{ el: handle, f: function (px) { return { transform: tr('x', px) }; } }],
        onRelease: report('Rail'), onTap: function () { rd2.go(rd2.x() > LBL() / 2 ? 0 : LBL()); } });
      rd2.render(0);
    }
    el._build = function () { S4.init(el); icons(el); wire(); };   /* the rail's labels panel rests at minus its own width: Drag's base */
    return el;
  }

  /* =====================================================================================================
     Q2. Shapes that change form
     ===================================================================================================== */
  var N = 120, RAD = {};
  function rbSdf(px, py, hx, hy, r) { var qx = Math.abs(px) - hx + r, qy = Math.abs(py) - hy + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; }
  function castBox(hx, hy, r) {
    var out = []; for (var i = 0; i < N; i++) { var th = 2 * Math.PI * i / N, c = Math.cos(th), s = Math.sin(th), lo = 0, hi = 2; for (var k = 0; k < 28; k++) { var m = (lo + hi) / 2; if (rbSdf(m * c, m * s, hx, hy, r) < 0) lo = m; else hi = m; } out.push(lo); }
    return out;
  }
  function polar(f) { var out = []; for (var i = 0; i < N; i++) out.push(f(2 * Math.PI * i / N)); return out; }
  RAD.circle = polar(function () { return 1; });
  RAD.pill = castBox(1, 0.62, 0.62);
  RAD.soft = castBox(0.86, 0.86, 0.36);
  RAD.cookie = polar(function (t) { return 0.87 + 0.1 * Math.cos(9 * t); });
  RAD.clover = polar(function (t) { return 0.78 + 0.2 * Math.cos(4 * t); });
  /* smooth closed path through the sampled radii (quadratic curves between midpoints) */
  function pathOf(r, S, C) {
    var p = r.map(function (v, i) { var t = 2 * Math.PI * i / N; return [C + v * S * Math.cos(t), C + v * S * Math.sin(t)]; });
    var f = function (n) { return n.toFixed(2); }, mid = function (a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
    var m0 = mid(p[N - 1], p[0]), d = 'M' + f(m0[0]) + ' ' + f(m0[1]);
    for (var i = 0; i < N; i++) { var m = mid(p[i], p[(i + 1) % N]); d += 'Q' + f(p[i][0]) + ' ' + f(p[i][1]) + ' ' + f(m[0]) + ' ' + f(m[1]); }
    return d + 'Z';
  }
  /* something wearing a shape: an HTML element (clip-path) or an SVG path; go(name) morphs to another shape on a spring */
  function Shaped(target, kind, name, px, spring) {
    var s = this; s.t = target; s.kind = kind; s.px = px; s.cur = RAD[name].slice(); s.name = name; s.sp = sp(spring || 'spatial'); s.dur = settleMs(s.sp.k, s.sp.z); s.draw();
  }
  Shaped.prototype.draw = function () {
    var r = this.cur.map(function (v) { return Math.max(0.15, v); });
    if (this.kind === 'html') this.t.style.clipPath = "path('" + pathOf(r, this.px / 2, this.px / 2) + "')";
    else this.t.setAttribute('d', pathOf(r, 1, 0));
  };
  Shaped.prototype.go = function (to, spring) {
    var me = this, from = this.cur.slice(), dest = RAD[to]; if (this.drv) this.drv.cancel(); this.name = to;
    var p = spring ? sp(spring) : this.sp, dur = settleMs(p.k, p.z);
    this.drv = driver(dur, function (ms) { var e = springPos(ms / 1000, p.k, p.z); for (var i = 0; i < N; i++) me.cur[i] = from[i] + (dest[i] - from[i]) * e; me.draw(); });
  };
  var SVGNS = 'http://www.w3.org/2000/svg';

  /* loading indicator that cycles shapes while it turns */
  var CYCLE = ['cookie', 'clover', 'soft', 'circle'];
  function loader(px) {
    var wrap = document.createElement('button'); wrap.type = 'button'; wrap.className = 'fl-loader'; wrap.setAttribute('aria-label', 'Loading. Tap to restart the animation.');
    wrap.style.setProperty('--fl-px', px + 'px');
    var svg = document.createElementNS(SVGNS, 'svg'); svg.setAttribute('viewBox', '-1.1 -1.1 2.2 2.2'); svg.setAttribute('aria-hidden', 'true');
    var g = document.createElementNS(SVGNS, 'g'), path = document.createElementNS(SVGNS, 'path'); g.appendChild(path); svg.appendChild(g); wrap.appendChild(svg);
    var p = sp('slow-spatial'), p2 = { k: p.k, z: Math.min(p.z, 0.7) }, step = 620, cyc = step * CYCLE.length, cur = RAD.cookie.slice(), drv = null, alive = true;
    function frame(ms) {
      var i = Math.min(CYCLE.length - 1, Math.floor(ms / step)), local = ms - i * step, a = RAD[CYCLE[i]], b = RAD[CYCLE[(i + 1) % CYCLE.length]], e = springPos(local / 1000, p2.k, p2.z);
      var r = []; for (var j = 0; j < N; j++) r.push(Math.max(0.2, a[j] + (b[j] - a[j]) * e));
      path.setAttribute('d', pathOf(r, 1, 0)); g.setAttribute('transform', 'rotate(' + (ms / cyc * 720).toFixed(1) + ')');
    }
    function loop() { if (!alive) return; drv = driver(cyc, frame, function () { if (!reduced()) loop(); }); }
    wrap._start = function () { if (drv) drv.cancel(); if (reduced()) { frame(0); return; } loop(); };
    wrap.addEventListener('click', function () { wrap._start(); });
    return wrap;
  }

  /* a button whose container is a path: pill at rest, a softer square while pressed. The button is clipped to the path (its own fill, its state
     layer and its label all follow); the focus ring is drawn on a wrapper, so the clip never cuts it. */
  function morphButton(label, variant, color) {
    var wrap = document.createElement('span'); wrap.className = 'fl-morph-wrap';
    var b = document.createElement('button'); b.type = 'button'; b.className = 's4-button fl-morph'; b.dataset.size = 'm'; b.dataset.variant = variant; if (color) b.dataset.color = color;
    b.innerHTML = '<span class="s4-button-label">' + label + '</span>'; wrap.appendChild(b);
    var r = 0, W = 0, H = 0, drv = null, pr = sp('fast-spatial');
    var soft = function () { return parseFloat(S4.util.css('--md-sys-shape-corner-medium')) || 12; };
    function draw(rr) {
      var q = Math.max(0, Math.min(rr, W / 2, H / 2)), f = function (n) { return n.toFixed(2); };
      b.style.clipPath = "path('M" + f(q) + ' 0H' + f(W - q) + 'A' + f(q) + ' ' + f(q) + ' 0 0 1 ' + f(W) + ' ' + f(q) + 'V' + f(H - q) + 'A' + f(q) + ' ' + f(q) + ' 0 0 1 ' + f(W - q) + ' ' + f(H) + 'H' + f(q) + 'A' + f(q) + ' ' + f(q) + ' 0 0 1 0 ' + f(H - q) + 'V' + f(q) + 'A' + f(q) + ' ' + f(q) + ' 0 0 1 ' + f(q) + " 0Z')";
    }
    function size() { W = b.offsetWidth; H = b.offsetHeight; r = H / 2; draw(r); }
    function to(target) {
      if (!W) size(); var from = r; if (drv) drv.cancel(); var dur = settleMs(pr.k, pr.z);
      drv = driver(dur, function (ms) { r = from + (target - from) * springPos(ms / 1000, pr.k, pr.z); draw(r); });
    }
    wrap._size = size;
    var down = false, press = function () { down = true; to(soft()); }, lift = function () { if (down) { down = false; to(H / 2); } };
    b.addEventListener('pointerdown', press);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { b.addEventListener(t, lift); });
    b.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) press(); });
    b.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') lift(); });
    return wrap;
  }

  /* the places panel for one option: loading, people and apps, buttons. cfg: loader ('spin'|'morph'), shapes (bool), buttons ('plain'|'morph'), press (bool) */
  function places(cfg, theme, cap) {
    var el = document.createElement('div'); el.className = 'fl-panel'; el.setAttribute('data-theme', theme);
    var avs = [['MC', 'cookie'], ['JO', 'clover'], ['PK', 'cookie'], ['SL', 'clover']];
    el.innerHTML = '<div class="fl-cap">' + cap + '</div>' +
      '<section class="fl-zone"><h4 class="fl-zone-t">Loading</h4><div class="fl-load"><span class="fl-slot"></span><span class="fl-txt"><b>Finding Flights</b><small>' + (cfg.loader === 'spin' ? 'A circular spinner' : 'Tap the shape to restart it') + '</small></span></div></section>' +
      '<section class="fl-zone"><h4 class="fl-zone-t">People and Apps</h4><div class="fl-people">' +
        avs.map(function (a) { return '<span class="s4-avatar fl-av" data-size="l" data-tone="' + (a[0] === 'JO' || a[0] === 'SL' ? 'primary' : 'neutral') + '" data-shape="' + a[1] + '" aria-label="' + a[0] + '">' + a[0] + '</span>'; }).join('') +
        '<span class="fl-appicon" data-shape="cookie" aria-label="Orion Trips app">' + ic('route') + '</span></div></section>' +
      '<section class="fl-zone"><h4 class="fl-zone-t">Buttons</h4><div class="fl-btns" data-slot></div></section>';
    var shapes = [];
    el._build = function () {
      var slot = el.querySelector('.fl-slot');
      if (cfg.loader === 'spin') slot.innerHTML = '<div class="s4-progress" data-type="circular" aria-label="Loading"></div>';
      else { var l = loader(56); slot.appendChild(l); el._loader = l; }
      var bs = el.querySelector('.fl-btns');
      if (cfg.buttons === 'morph') { bs.appendChild(morphButton('Book Trip', 'filled')); bs.appendChild(morphButton('Save Draft', 'tonal', 'neutral')); }
      else bs.innerHTML = '<button class="s4-button" data-size="m" type="button"><span class="s4-button-label">Book Trip</span></button><button class="s4-button" data-size="m" data-variant="tonal" data-color="neutral" type="button"><span class="s4-button-label">Save Draft</span></button>';
      S4.init(el); icons(el);
      if (cfg.shapes) {
        el.querySelectorAll('.fl-av, .fl-appicon').forEach(function (n) {
          n.classList.add('fl-shaped'); var px = n.offsetWidth || 56, s = new Shaped(n, 'html', n.dataset.shape, px); shapes.push(s);
          if (cfg.press) {
            var other = n.dataset.shape === 'cookie' ? 'clover' : 'cookie', home = n.dataset.shape;
            n.addEventListener('pointerdown', function () { s.go(other, 'fast-spatial'); });
            ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { n.addEventListener(t, function () { if (s.name !== home) s.go(home, 'fast-spatial'); }); });
            n.style.touchAction = 'manipulation';
          }
        });
      } else el.querySelector('.fl-appicon').classList.add('fl-soft');
      el.querySelectorAll('.fl-morph-wrap').forEach(function (w) { w._size(); });
      if (el._loader) el._loader._start();
    };
    return el;
  }

  /* =====================================================================================================
     Q3. A focus ring that travels
     ===================================================================================================== */
  var OFF = 2;
  function focusDemo(mode) {
    var el = document.createElement('div'); el.className = 'fr-pv'; var u = Math.random().toString(36).slice(2, 6);
    el.innerHTML =
      '<p class="fr-hint"><b>On a computer, press Tab</b> (and Shift+Tab) to move through the form. A phone has no Tab key, so there the ring only shows with a keyboard: tap Step Focus to see it glide.</p>' +
      '<div class="fr-stage" data-travel="' + mode + '">' +
        '<div class="fr-bar" role="toolbar" aria-label="Edit">' + [['add', 'Add'], ['edit', 'Edit'], ['share', 'Share'], ['delete', 'Delete']].map(function (b) { return '<button class="s4-icon-button" type="button" aria-label="' + b[1] + '">' + ic(b[0]) + '</button>'; }).join('') + '</div>' +
        '<div class="s4-text-field"><label for="fr-n' + u + '">Trip Name</label><input id="fr-n' + u + '" value="Lisbon in May"></div>' +
        '<div class="s4-text-field"><label for="fr-e' + u + '">Email</label><input id="fr-e' + u + '" type="email" placeholder="you@example.com"></div>' +
        '<div class="fr-row"><label class="s4-checkbox"><input type="checkbox"><span class="s4-checkbox-box"></span>Remind Me</label>' +
        '<label class="s4-switch" aria-label="Share With Family"><input type="checkbox" role="switch"><span class="s4-switch-track"><span class="s4-switch-handle"></span></span></label></div>' +
        '<div class="s4-chip-set" data-select="single"><button class="s4-chip" data-type="filter" aria-pressed="false" type="button">Day</button><button class="s4-chip" data-type="filter" aria-pressed="false" type="button">Week</button><button class="s4-chip" data-type="filter" aria-pressed="false" type="button">Month</button></div>' +
        '<div class="fr-actions"><button class="s4-button" data-variant="tonal" data-color="neutral" type="button"><span class="s4-button-label">Cancel</span></button><button class="s4-button" type="button"><span class="s4-button-label">Save</span></button></div>' +
      '</div>' +
      '<div class="fr-step"><button class="s4-button" data-variant="tonal" data-color="neutral" data-size="s" type="button" data-step><span class="s4-button-label">Step Focus</span></button><span class="fr-note">Skips the two text fields: a script never puts the cursor in one.</span></div>';
    var stage = el.querySelector('.fr-stage');
    el._build = function () {
      S4.init(el); icons(el);
      var travel = mode !== 'A';
      if (travel) wireRing(stage, mode);
      var seq = Array.prototype.slice.call(stage.querySelectorAll('button, input[type="checkbox"]')), at = -1;
      el.querySelector('[data-step]').addEventListener('click', function () {
        stage.querySelectorAll('.fr-demo-ring').forEach(function (n) { n.classList.remove('fr-demo-ring'); });
        at = (at + 1) % seq.length; stage._force = true; seq[at].focus({ preventScroll: true }); stage._force = false;
        if (!travel) targetOf(seq[at]).classList.add('fr-demo-ring');   /* a tap's focus is not a keyboard focus: draw today's ring by hand so a phone can see it */
      });
      stage.addEventListener('focusout', function (e) { if (!e.relatedTarget || !stage.contains(e.relatedTarget)) stage.querySelectorAll('.fr-demo-ring').forEach(function (n) { n.classList.remove('fr-demo-ring'); }); });
      stage.addEventListener('keydown', function () { stage.querySelectorAll('.fr-demo-ring').forEach(function (n) { n.classList.remove('fr-demo-ring'); }); });
    };
    return el;
  }
  function targetOf(t) {
    if (t.closest('.s4-text-field')) return t.closest('.s4-text-field');
    if (t.matches('input[type="checkbox"]')) { var l = t.closest('label'); return (l && (l.querySelector('.s4-checkbox-box, .s4-switch-track'))) || t; }
    return t;
  }
  function wireRing(stage, mode) {
    var rings = [0, 1].map(function () { var r = document.createElement('i'); r.className = 'fr-ring'; stage.appendChild(r); return r; });
    var ink = document.createElement('i'); ink.className = 'fr-ink'; stage.appendChild(ink);
    var cur = null, spare = rings[1], anims = [], token = 0, shown = false; cur = rings[0];
    function box(t) {
      var sr = stage.getBoundingClientRect(), r = t.getBoundingClientRect(), cs = getComputedStyle(t);
      if (t.classList.contains('s4-text-field')) {   /* the quiet box is the field's second row: the input plus its padding, the whole width */
        var inp = t.querySelector('input, select, textarea'), ir = inp.getBoundingClientRect(), ics = getComputedStyle(inp), pt = parseFloat(ics.paddingTop) || 0, pb = parseFloat(ics.paddingBottom) || 0;
        r = { left: r.left, width: r.width, top: ir.top - pt, height: ir.height + pt + pb }; cs = getComputedStyle(t, '::before');
      }
      return { x: r.left - sr.left - OFF, y: r.top - sr.top - OFF, w: r.width + 2 * OFF, h: r.height + 2 * OFF, r: Math.min((parseFloat(cs.borderTopLeftRadius) || 0) + OFF, (r.height + 2 * OFF) / 2) };
    }
    function place(ring, b) { ring.style.left = b.x + 'px'; ring.style.top = b.y + 'px'; ring.style.width = b.w + 'px'; ring.style.height = b.h + 'px'; ring.style.borderRadius = b.r + 'px'; ring.style.transform = ''; }
    function vis(ring) { var sr = stage.getBoundingClientRect(), r = ring.getBoundingClientRect(); return { x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height, r: parseFloat(ring.style.borderRadius) || 0 }; }
    function clear() { anims.forEach(function (a) { try { a.cancel(); } catch (e) {} }); anims = []; }
    function fx(o) { var s = S4.motion.spring('effects'); return { duration: s.duration, easing: s.easing, fill: 'forwards' }; }
    function rise(ring, b) { place(ring, b); clear(); ring.style.opacity = '0'; var a = ring.animate([{ opacity: 0 }, { opacity: 1 }], fx()); anims = [a]; var t = ++token; a.finished.then(function () { if (t !== token) return; ring.style.opacity = '1'; a.cancel(); anims = []; }).catch(function () {}); shown = true; }
    function go(t) {
      var b = box(t);
      if (reduced() || !shown || !cur) { clear(); place(cur, b); cur.style.opacity = '1'; spare.style.opacity = '0'; ink.style.opacity = '0'; shown = true; return; }
      var from = vis(cur); clear(); place(cur, from); cur.style.opacity = '1'; spare.style.opacity = '0'; ink.style.opacity = '0';
      var out = cur, inn = spare; place(inn, b); inn.style.opacity = '0';
      var dx = from.x - b.x, dy = from.y - b.y, lead = S4.motion.spring(mode === 'C' ? 'fast-spatial-calm' : 'ink'), trail = S4.motion.spring(mode === 'C' ? 'slow-spatial-calm' : 'ink'), e = fx();
      var A = [];
      A.push(inn.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'translate(0,0)' }], { duration: lead.duration, easing: lead.easing, fill: 'forwards' }));
      A.push(inn.animate([{ opacity: 0 }, { opacity: 1 }], e));
      A.push(out.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(' + (-dx) + 'px,' + (-dy) + 'px)' }], { duration: trail.duration, easing: trail.easing, fill: 'forwards' }));
      A.push(out.animate([{ opacity: 1 }, { opacity: 0 }], mode === 'C' ? (function () { var s = S4.motion.spring('slow-effects'); return { duration: s.duration, easing: s.easing, fill: 'forwards' }; })() : e));
      if (mode === 'C') {
        var l = sp('fast-spatial-calm'), tr2 = sp('slow-spatial-calm'), D = settleMs(tr2.k, tr2.z), K = 18;
        var ux = Math.min(from.x, b.x), uy = Math.min(from.y, b.y), uw = Math.max(from.x + from.w, b.x + b.w) - ux, uh = Math.max(from.y + from.h, b.y + b.h) - uy;
        ink.style.left = ux + 'px'; ink.style.top = uy + 'px'; ink.style.width = uw + 'px'; ink.style.height = uh + 'px'; ink.style.borderRadius = Math.max(from.r, b.r) + 'px'; ink.style.opacity = '0';
        var kf = [];
        for (var i = 0; i <= K; i++) {
          var ms = D * i / K, L = springPos(ms / 1000, l.k, l.z), T = springPos(ms / 1000, tr2.k, tr2.z);
          var right = b.x >= from.x, down = b.y >= from.y;
          var x1 = right ? from.x + (b.x - from.x) * T : from.x + (b.x - from.x) * L, x2 = right ? from.x + from.w + (b.x + b.w - from.x - from.w) * L : from.x + from.w + (b.x + b.w - from.x - from.w) * T;
          var y1 = down ? from.y + (b.y - from.y) * T : from.y + (b.y - from.y) * L, y2 = down ? from.y + from.h + (b.y + b.h - from.y - from.h) * L : from.y + from.h + (b.y + b.h - from.y - from.h) * T;
          var f = i / K, op = Math.min(1, f / 0.2) * (1 - clamp((f - 0.65) / 0.35, 0, 1));
          kf.push({ transform: 'translate(' + (x1 - ux) + 'px,' + (y1 - uy) + 'px) scale(' + Math.max(0.001, (x2 - x1) / uw) + ',' + Math.max(0.001, (y2 - y1) / uh) + ')', opacity: op });
        }
        A.push(ink.animate(kf, { duration: D, easing: 'linear', fill: 'forwards' }));
      }
      anims = A; var tk = ++token;
      Promise.all(A.map(function (a) { return a.finished; })).then(function () {
        if (tk !== token) return; clear(); place(inn, b); inn.style.opacity = '1'; out.style.opacity = '0'; ink.style.opacity = '0'; cur = inn; spare = out;
      }).catch(function () {});
      cur = inn; spare = out;   /* the leading ring is the current one at once, so a quick next Tab starts from it */
    }
    function hide() {
      if (!shown) return; shown = false; var ring = cur, t = ++token; var from = vis(ring); clear(); place(ring, from); ring.style.opacity = '1'; spare.style.opacity = '0'; ink.style.opacity = '0';
      if (reduced()) { ring.style.opacity = '0'; return; }
      var a = ring.animate([{ opacity: 1 }, { opacity: 0 }], fx()); anims = [a]; a.finished.then(function () { if (t !== token) return; ring.style.opacity = '0'; a.cancel(); anims = []; }).catch(function () {});
    }
    stage.addEventListener('focusin', function (e) {
      var keys = document.documentElement.dataset.s4Input === 'key';
      if (!(keys || stage._force)) { hide(); return; }
      var t = targetOf(e.target); if (!shown && !reduced()) { rise(cur, box(t)); } else go(t);
    });
    stage.addEventListener('focusout', function (e) { if (!e.relatedTarget || !stage.contains(e.relatedTarget)) hide(); });
  }

  window.S4Feel = { phone: phone, places: places, focusDemo: focusDemo };
})();
