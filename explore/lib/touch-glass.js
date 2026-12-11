/* Touch Glass lab (explore/review-touch-glass.html): the draft sliders and touch effects, and the quiz around them.
   A lab, not Orion: nothing in components/ uses this. Motion goes through Orion's own springs (S4.motion.animate and the
   --s4-motion-* tokens), so reduced motion and energy apply; the one exception is Play Drag, which stands in for a finger. */
(function () {
  'use strict';
  var M = S4.motion;
  var uid = 0;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var ICON = function (n) { return '<span class="s4-icon" data-icon="' + n + '"></span>'; };
  function icons(root) { root.querySelectorAll('.s4-icon[data-icon]').forEach(function (i) { S4.icon.set(i, i.getAttribute('data-icon')); }); }
  /* build a Preview only when it comes near the screen: the drafts' blur costs nothing until then */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); e.target._build(); } }); }, { rootMargin: '800px 0px' }) : null;
  function lazy(el, build) { var done = false; el._build = function () { if (done) return; done = true; build(); S4.init(el); icons(el); }; if (io) io.observe(el); else el._build(); }
  function holdButton(label) {
    return '<button class="s4-button" data-variant="text" data-color="neutral" data-size="s" type="button" data-toggle data-label-on="Let Go" aria-pressed="false" aria-label="' + label + '"><span class="s4-button-label">Hold</span></button>';
  }

  /* ================= Question 1: the sliders ================= */
  function marks(opt, stops, onFill) {
    var h = '';
    if (opt === 'b') {
      if (stops) for (var i = 1; i < 10; i++) h += i % 2 === 0 ? '<span class="tg-n" style="left:' + i * 10 + '%">' + i * 10 + '</span>' : '<span class="tg-tick" style="left:' + i * 10 + '%"></span>';
      else for (var j = 1; j < 20; j++) h += j % 5 === 0 ? '<span class="tg-n" style="left:' + j * 5 + '%">' + j * 5 + '</span>' : '<span class="tg-tick" data-minor style="left:' + j * 5 + '%"></span>';
    } else if (stops) for (var k = 1; k < 10; k++) h += '<span class="tg-dot" style="left:' + k * 10 + '%"></span>';
    return h;
  }
  function sliderHTML(opt, o) {
    var id = 'tg-s' + (++uid);
    return '<div class="tg-field"><div class="tg-head"><label for="' + id + '">' + o.label + '</label><output class="tg-out" for="' + id + '"></output></div>' +
      '<div class="tg-sl" data-opt="' + opt + '"' + (o.stops ? ' data-stops' : '') + '>' +
        '<input type="range" id="' + id + '" min="0" max="100" step="' + (o.stops ? 10 : 1) + '" value="' + o.value + '">' +
        '<div class="tg-track" aria-hidden="true"><span class="tg-marks">' + marks(opt, o.stops) + '</span><span class="tg-fill"><span class="tg-fill-in">' + marks(opt, o.stops, true) + '</span></span></div>' +
        '<div class="tg-rail" aria-hidden="true"><div class="tg-pos"><div class="tg-knob">' + (opt === 'e' ? '<span class="tg-bar"></span>' : '') + '<span class="tg-swell"><span class="tg-glass s4-glass" data-glass-scope="self"></span></span>' +
          (opt === 'a' ? '<span class="tg-num"></span>' : '') +
          (opt === 'b' || opt === 'e' ? '<span class="tg-bub"><span class="tg-bub-glass s4-glass" data-glass-scope="self"></span><span class="tg-bub-num"></span></span>' : '') +
        '</div></div></div>' +
      '</div></div>';
  }
  function wireSlider(field) {
    var sl = field.querySelector('.tg-sl'), input = sl.querySelector('input'), out = field.querySelector('output'), track = sl.querySelector('.tg-track');
    var glass = sl.querySelector('.tg-glass'), num = sl.querySelector('.tg-num'), bub = sl.querySelector('.tg-bub-num');
    var opt = sl.dataset.opt, stops = sl.hasAttribute('data-stops'), step = +input.step || 1;
    var active = null, lastX = 0, lastT = 0, vx = 0, s = 0, raf = 0;
    function text(v) { var t = String(Math.round(v)); out.textContent = t + '%'; if (num) num.textContent = t; if (bub) bub.textContent = t + '%'; }
    function paint(p) { sl.style.setProperty('--p', p); }
    function set(v) { input.value = v; text(v); paint((v - input.min) / (input.max - input.min)); }
    function fromX(x) {
      var r = track.getBoundingClientRect(), p = clamp((x - r.left) / r.width, 0, 1), v = p * 100;
      if (stops) { v = Math.round(v / step) * step; p = v / 100; }   /* a slider with stops glides there (0093) */
      input.value = Math.round(v); text(Math.round(v)); paint(p);   /* continuous: the knob stays exactly under the finger */
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    /* C: the drop's leading edge leads as you drag: it stretches the way you move and its trailing edge holds */
    var leans = opt === 'c' || opt === 'e';
    /* the transform of a lean of strength k toward d (+1 right, -1 left): C stretches its edge, E also tips its top the way it travels */
    function lean(d, k, w) {
      return opt === 'e'
        ? 'translate(-50%, -50%) translateX(' + (d * k * w / 2) + 'px) skewX(' + (-d * k * 30) + 'deg) scale(' + (1 + k * .6) + ',' + (1 - k * .12) + ')'
        : 'translate(-50%, -50%) translateX(' + (d * k * w / 2) + 'px) scale(' + (1 + k) + ',' + (1 - k * .3) + ')';
    }
    function stretch() {
      raf = 0; if (!leans || M.reduced()) return;
      vx *= .82; var target = clamp(Math.abs(vx) * .5, 0, .38); s += (target - s) * .35;
      var dir = vx >= 0 ? 1 : -1, w = glass.offsetWidth;
      glass.style.transform = lean(dir, s, w);
      if (active || s > .002) raf = requestAnimationFrame(stretch);
      else glass.style.transform = '';
    }
    function settle() {
      if (!leans || !glass.style.transform) return;
      var from = glass.style.transform; glass.style.transform = ''; s = 0;
      M.animate(glass, [{ transform: from }, { transform: 'translate(-50%, -50%)' }], 'ink', { fill: 'none' });
    }
    sl.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || active) return;
      active = e.pointerId; try { sl.setPointerCapture(e.pointerId); } catch (x) {}
      sl.setAttribute('data-held', ''); lastX = e.clientX; lastT = e.timeStamp; vx = 0; fromX(e.clientX);
    });
    sl.addEventListener('pointermove', function (e) {
      if (e.pointerId !== active) return;
      var dt = Math.max(1, e.timeStamp - lastT); vx = vx * .5 + ((e.clientX - lastX) / dt) * .5; lastX = e.clientX; lastT = e.timeStamp;
      fromX(e.clientX); if (!raf) raf = requestAnimationFrame(stretch);
    });
    function up(e) { if (e.pointerId !== active) return; active = null; sl.removeAttribute('data-held'); if (raf) cancelAnimationFrame(raf); raf = 0; settle(); }
    sl.addEventListener('pointerup', up); sl.addEventListener('pointercancel', up);
    input.addEventListener('input', function (e) { if (e.isTrusted) set(+input.value); });
    set(+input.value);
    /* Hold, and Play Drag: a scripted drag you can freeze with the scrubber (it stands in for a finger, so it has its own timing) */
    return {
      hold: function (on) { sl.toggleAttribute('data-held', on); },
      play: function () {
        var from = +input.value / 100, to = from < .5 ? .82 : .18, mid = from + (to - from) * .55, dur = 1400;
        var list = [], pos = sl.querySelector('.tg-pos'), fill = sl.querySelector('.tg-fill'), fin = sl.querySelector('.tg-fill-in');
        var at = function (p) { return [{ transform: 'translateX(' + p * 100 + '%)' }, { transform: 'translateX(' + (p * 100 - 100) + '%)' }, { transform: 'translateX(' + (100 - p * 100) + '%)' }]; };
        var kf = function (i) { return [from, mid, to].map(function (p, n) { var k = at(p)[i]; k.offset = [0, .45, 1][n]; return k; }); };
        sl.setAttribute('data-held', '');
        list.push(pos.animate(kf(0), { duration: dur, easing: 'ease-in-out' }), fill.animate(kf(1), { duration: dur, easing: 'ease-in-out' }), fin.animate(kf(2), { duration: dur, easing: 'ease-in-out' }));
        if (leans && !M.reduced()) {
          var d = to > from ? 1 : -1, w = glass.offsetWidth, st = function (k) { return lean(d, k, w); };
          list.push(glass.animate([{ transform: st(0), offset: 0 }, { transform: st(.34), offset: .35 }, { transform: st(.2), offset: .7 }, { transform: st(-.06), offset: .9 }, { transform: st(0), offset: 1 }], { duration: dur }));
        }
        /* the number follows the knob, read back from where it is drawn (so it follows the scrubber too) */
        var tick = function () {
          if (!list.length || list[0].playState === 'finished' || list[0].playState === 'idle') return;
          var r = sl.querySelector('.tg-rail').getBoundingClientRect(), k = pos.getBoundingClientRect();
          text(clamp((k.left - r.left) / r.width, 0, 1) * 100); requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        list[0].finished.then(function () { list.forEach(function (a) { a.cancel(); }); sl.removeAttribute('data-held'); set(Math.round(to * 100)); }, function () {});
      }
    };
  }
  function sliderMode(opt, theme, accent) {
    var el = document.createElement('div'); el.className = 'tg-mode'; el.setAttribute('data-theme', theme); if (accent) el.setAttribute('data-accent', accent);
    var name = (theme === 'light' ? 'Light' : 'Dark') + (accent ? ', blue' : ', monochrome');
    el.innerHTML = '<span class="tg-cap">' + name + '</span>' + sliderHTML(opt, { label: 'Volume', value: opt === 'e' ? 10 : 38 }) + sliderHTML(opt, { label: 'Brightness', value: 60, stops: true }) +
      '<div class="tg-acts">' + holdButton('Hold, ' + name) + '<button class="s4-button" data-variant="text" data-color="neutral" data-size="s" type="button" data-play>' + ICON('play') + 'Play Drag</button></div>';
    var ctl = Array.prototype.map.call(el.querySelectorAll('.tg-field'), wireSlider);
    el.addEventListener('s4-toggle', function (e) { if (e.target.matches('[data-toggle]')) ctl.forEach(function (c) { c.hold(e.detail.pressed); }); });
    el.querySelector('[data-play]').addEventListener('click', function () { ctl[0].play(); });
    return el;
  }
  function solidSample(opt) {
    var el = document.createElement('div'); el.className = 'tg-solid'; el.setAttribute('data-glass', 'off');
    el.innerHTML = '<span class="tg-cap">Solid (reduced transparency, high contrast, no blur)</span>' + sliderHTML(opt, { label: 'Volume', value: 38 });
    el.querySelectorAll('.s4-glass').forEach(function (g) { g.setAttribute('data-glass', 'off'); });
    wireSlider(el.querySelector('.tg-field'));
    return el;
  }
  function sliderPreview(opt, degrade) {
    var pv = document.createElement('div'); pv.className = 'tg tg-pv';
    lazy(pv, function () {
      var g = document.createElement('div'); g.className = 'tg-grid';
      [['light', ''], ['dark', ''], ['light', 'blue'], ['dark', 'blue']].forEach(function (m) { g.appendChild(sliderMode(opt, m[0], m[1])); });
      pv.appendChild(g);
      if (opt !== 'd') pv.appendChild(solidSample(opt));
      var n = document.createElement('p'); n.className = 'tg-note'; n.textContent = degrade; pv.appendChild(n);
    });
    return pv;
  }
  /* D: today's slider, straight from the bundle */
  function todayPreview() {
    var pv = document.createElement('div'); pv.className = 'tg tg-pv';
    lazy(pv, function () {
      var g = document.createElement('div'); g.className = 'tg-grid';
      [['light', ''], ['dark', ''], ['light', 'blue'], ['dark', 'blue']].forEach(function (m) {
        var id = 'tg-s' + (++uid), id2 = 'tg-s' + (++uid), el = document.createElement('div'); el.className = 'tg-mode'; el.setAttribute('data-theme', m[0]); if (m[1]) el.setAttribute('data-accent', m[1]);
        var name = (m[0] === 'light' ? 'Light' : 'Dark') + (m[1] ? ', blue' : ', monochrome');
        el.innerHTML = '<span class="tg-cap">' + name + '</span>' +
          '<label class="s4-label-large" for="' + id + '">Volume</label><div class="s4-slider" data-label data-suffix="%"><input type="range" id="' + id + '" min="0" max="100" value="38"></div>' +
          '<label class="s4-label-large" for="' + id2 + '">Brightness</label><div class="s4-slider" data-label data-stops data-suffix="%"><input type="range" id="' + id2 + '" min="0" max="100" step="10" value="60"></div>' +
          '<div class="tg-acts">' + holdButton('Hold, ' + name) + '</div>';
        el.addEventListener('s4-toggle', function (e) { el.querySelectorAll('.s4-slider').forEach(function (s) { s.toggleAttribute('data-dragging', e.detail.pressed); }); });
        g.appendChild(el);
      });
      pv.appendChild(g);
      S4.init(pv);
    });
    return pv;
  }
  var SLIDERS = [
    { k: 'E', opt: 'e', title: 'Clear Bar over the Edge',
      desc: 'Orion’s slim slider, with the gap closed. Today the track opens a gap either side of the thumb, so there is nothing under the glass. Here, while you hold, the track runs on without a gap and the line between the accent fill and the empty track sits exactly at the thumb’s centre. The thumb is a vertical bar like today’s (4 by 44, solid at rest). Held, it grows (Emerge, transform only) into a tall glass pill, 22 by 48, twice the track’s height, so the hard fill edge (and any stop dot passing under it) visibly softens inside it, and the page shows above and below the track. Clearer than standard: tint 45% instead of 75%, blur 6 instead of 8 (a 22-wide pill blurred at 8 to 10 only averages to a flat grey and the hard edge survives; 6 softens it into a gradient), saturate 150%, plus the one device-pixel line made stronger (70% light, 55% dark) so the control keeps 3:1 (a proposed amendment: held controls may be clearer than standard glass). The value is a standard glass bubble, 28 above the pill’s top (a fingertip covers the pill, not the number), over the label row so the label blurs behind it; the number changes directly, never under your finger and never in the pill; the row’s own value fades while it shows. Dragging, the pill leans the way you move on the ink spring (its leading edge runs ahead, its top tips forward) and settles when you stop. Light and dark, monochrome and blue, continuous and with stops.',
      degrade: 'Reduced motion: the pill and bubble appear at once, no lean. Reduced transparency or high contrast: a solid accent pill and a solid bubble, no blur and no line (the sample above).' },
    { k: 'A', opt: 'a', title: 'Lens on the Edge',
      desc: 'The knob is a glass capsule (48 by 32) that sits on the boundary where the accent fill meets the track, so the hard edge between them smears inside it: half the lens is tinted by the fill, half by the track, with a soft seam where your value is. The value lives in the lens, so the number sits under your finger (you dislike that, so it stays here only for comparison). Held, the lens grows by a third (Emerge, from its own footprint); with stops it glides between dots that blur as it passes. Standard glass (75%, 8px blur); the line is the held thumb’s proven line. Rule change: a slider’s knob is glass at rest too, not only while held (amends 0093 part 1).',
      degrade: 'Reduced motion: the lens jumps to its held size. Reduced transparency or high contrast: a solid accent capsule with the value in it (the sample above), no blur and no line.' },
    { k: 'B', opt: 'b', title: 'Scale in a Tube',
      desc: 'The track becomes a 36-high tube with its own scale printed in it (ticks, and numbers every 25, or every 20 with stops), white on the fill and quiet on the rest. A tall glass bar, Orion’s bar thumb grown into glass, glides over it: the numbers and ticks under it go soft and slide through it as you drag, which is the clearest blur of the three. Held, the bar grows a little and a glass bubble with the value comes out of it (Emerge). Standard glass. Rule change: the knob is glass at rest too (amends 0093 part 1); the track may carry its scale (new).',
      degrade: 'Reduced motion: the bar and bubble appear at once. Reduced transparency or high contrast: a solid accent bar over the printed scale, a solid bubble, no blur.' },
    { k: 'C', opt: 'c', title: 'Liquid Drop',
      desc: 'A thin track runs through a round drop of clear glass. Held, the drop swells to 54 across and the fill and track show through it as a soft, magnified-looking band; as you drag, its leading edge runs ahead and its trailing edge holds, then it settles with ink’s small overshoot when you stop (0091’s liquid, on the drop itself). The value shows in the row above, so the drop carries no text. Rule changes: glass with no text on it may be clearer, 45% instead of 75% (the 75% floor is for reading text; the drop would be proven at 3:1 by its line, like the held thumb), and the drop’s shape answers your speed (new).',
      degrade: 'Reduced motion: no stretch, it swells at once. Reduced transparency or high contrast: a solid accent dot, no blur and no line.' },
    { k: 'D', opt: 'd', title: 'Keep Today’s',
      desc: 'Today’s slider as it shipped this morning (decision 0093): a solid bar that turns into a bar of standard glass in place while held, with a glass value bubble. Nothing changes.',
      degrade: '' }
  ];

  /* the picture behind the nav bar: a drawing that stands in for a photo */
  function scene(v, cls) {
    var sx = [262, 96, 300, 150][v % 4];
    return '<svg class="tg-scene' + (cls ? ' ' + cls : '') + '" data-v="' + v + '" viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
      '<rect class="s-sky" width="360" height="200"/><circle class="s-sun" cx="' + sx + '" cy="58" r="24"/>' +
      '<path class="s-far" d="M0 128 L52 82 L98 116 L160 58 L226 120 L284 84 L360 122 V200 H0Z"/>' +
      '<path class="s-mid" d="M0 150 Q70 118 150 140 T300 128 L360 134 V200 H0Z"/>' +
      '<path class="s-near" d="M0 176 Q100 150 200 170 T360 160 V200 H0Z"/>' +
      '<path class="s-tree" d="M28 168 l10 -30 l10 30z M52 172 l8 -24 l8 24z M300 160 l11 -32 l11 32z M326 164 l8 -22 l8 22z"/>' +
      '<path class="s-path" d="M120 200 Q170 176 212 150" stroke-width="7" stroke-linecap="round"/></svg>';
  }
  /* ================= Question 2: what you move turns to glass while you move it =================
     One engine for every moving part: a switch's knob, a button group's indicator, the nav indicator, a range's two thumbs
     and a row being reordered. Each is a solid piece that, while held, swells (transform) and hands over to a clear glass
     layer (opacity); the labels and marks under it blur because they really are under it. Nothing is cloned or magnified. */
  var THUMB = '<span class="tq-thumb"><span class="tq-solid"></span><span class="tq-swell"><span class="tq-lean"><span class="tq-glass s4-glass" data-glass-scope="self"></span></span></span></span>';
  function tqSwitch(label) {
    return '<button class="tq tq-switch" type="button" role="switch" aria-checked="false" aria-label="' + label + '" data-kind="switch"><span class="tq-bg"></span><span class="tq-bgon"></span>' +
      '<span class="tq-m tq-bar tq-a"></span><span class="tq-m tq-bar tq-b"></span><span class="tq-m tq-ring tq-a"></span><span class="tq-m tq-ring tq-b"></span>' + THUMB + '</button>';
  }
  function tqGroup(label, names) {
    return '<div class="tq tq-group" role="radiogroup" aria-label="' + label + '" data-kind="group"><span class="tq-bg"></span>' +
      names.map(function (n, i) { return '<button class="tq-item" type="button" role="radio" aria-checked="' + (i === 0) + '"' + (i === 0 ? ' data-on' : '') + '>' + n + '</button>'; }).join('') + THUMB + '</div>';
  }
  function tqRange(label) {
    return '<div class="tq tq-range" role="group" aria-label="' + label + '" data-kind="range"><span class="tq-track"><span class="tq-bg"></span><span class="tq-fill"></span></span>' + THUMB + THUMB + '</div>';
  }
  function tqNav() {
    var it = [['home', 'Home'], ['search', 'Search'], ['heart', 'Saved'], ['person', 'Profile']];
    return '<nav class="tq tq-nav s4-glass" data-glass-scope="self" aria-label="Sections" data-kind="nav">' +
      it.map(function (x, i) { return '<button class="tq-item" type="button"' + (i === 0 ? ' data-on aria-current="page"' : '') + '><span class="tq-ic">' + ICON(x[0]) + '</span><span class="tq-lb">' + x[1] + '</span></button>'; }).join('') + THUMB + '</nav>';
  }
  function tqReorder() {
    var rr = [['Lisbon Coast', 'Three nights'], ['Dolomites Loop', 'Six days'], ['Lake Bled', 'A weekend']];
    return '<div class="tq-reorder" data-kind="reorder" role="list" aria-label="Trip Order">' + rr.map(function (r, i) {
      return '<div class="tq-rrow" role="listitem" data-i="' + i + '"><span class="tq-rr-base"></span><span class="tq-rr-swell"><span class="tq-rr-lean"><span class="tq-rr-glass s4-glass" data-glass-scope="self"></span></span></span>' +
        '<span class="tq-rr-body"><span class="tq-handle" aria-hidden="true">' + ICON('menu') + '</span><span class="tq-rr-text"><b>' + r[0] + '</b><small>' + r[1] + '</small></span></span></div>';
    }).join('') + '</div>';
  }
  function tqPhone() {
    return '<div class="tg-phone-top">Trip Settings</div><div class="tq-body">' +
      '<section class="s4-card tq-card" data-variant="filled"><div class="tq-row"><span class="tq-lab">Trip Alerts<small>Switch: drag the knob</small></span>' + tqSwitch('Trip Alerts') + '</div></section>' +
      '<section class="s4-card tq-card" data-variant="filled"><span class="tq-lab">View<small>Button group: drag or tap</small></span>' + tqGroup('View', ['Day', 'Week', 'Month']) + '</section>' +
      '<section class="s4-card tq-card" data-variant="filled"><div class="tq-row"><span class="tq-lab">Nights<small>Range: two thumbs</small></span><output class="tq-out">2 to 8</output></div>' + tqRange('Nights') + '</section>' +
      '<section class="s4-card tq-card" data-variant="filled"><span class="tq-lab">Order<small>Reorder: drag a row by its handle</small></span>' + tqReorder() + '</section>' +
      '<figure class="tg-hero tq-hero">' + scene(1) + '</figure></div>' + tqNav();
  }
  function tx(x) { return 'translateX(' + x + 'px)'; }
  function wireCtl(ctl, mode) {
    var kind = ctl.dataset.kind, thumbs = [].map.call(ctl.querySelectorAll('.tq-thumb'), function (el) { return { el: el, lean: el.querySelector('.tq-lean'), x: 0, s: 0, vx: 0, raf: 0 }; });
    var items = [].slice.call(ctl.querySelectorAll('.tq-item')), fill = ctl.querySelector('.tq-fill'), out = ctl.parentNode.querySelector('.tq-out');
    var sel = 0, w = 24, lo = 0, hi = 0, cx = [], W = 0, act = null, leans = mode === 'stretch';
    var vals = [.2, .75];
    function measure() {
      W = ctl.offsetWidth;
      if (kind === 'switch') { w = 24; cx = [16, W - 16]; }
      else if (kind === 'range') { w = 22; cx = [16, W - 16]; }
      else { cx = items.map(function (i) { return i.offsetLeft + i.offsetWidth / 2; }); w = kind === 'group' ? items[0].offsetWidth - 16 : 64; }
      lo = cx[0]; hi = cx[cx.length - 1];
      thumbs.forEach(function (t) { t.el.style.inlineSize = w + 'px'; });
    }
    function place(t, c) { t.x = c - w / 2; t.el.style.transform = tx(t.x); }
    function nearest(c) { var b = 0; cx.forEach(function (v, i) { if (Math.abs(v - c) < Math.abs(cx[b] - c)) b = i; }); return b; }
    function derive(cs) {
      if (kind === 'switch') ctl.style.setProperty('--tq-p', clamp((cs[0] - lo) / (hi - lo), 0, 1).toFixed(3));
      else if (kind === 'range') {
        var a = Math.min(cs[0], cs[1]), b = Math.max(cs[0], cs[1]);
        fill.style.transform = tx(a) + ' scaleX(' + ((b - a) / W).toFixed(4) + ')';
        if (out) out.textContent = Math.round(1 + (a - lo) / (hi - lo) * 9) + ' to ' + Math.round(1 + (b - lo) / (hi - lo) * 9);
      } else { var n = nearest(cs[0]); items.forEach(function (it, i) { it.toggleAttribute('data-on', i === n); if (kind === 'group') it.setAttribute('aria-checked', i === n); else it.toggleAttribute('aria-current', i === n); }); }
    }
    function centres() { return thumbs.map(function (t) { return t.x + w / 2; }); }
    function choose(i, anim) {
      sel = i; var from = thumbs[0].x; place(thumbs[0], cx[i]); derive([cx[i]]);
      if (kind === 'switch') ctl.setAttribute('aria-checked', i === 1);
      if (anim && !M.reduced()) M.animate(thumbs[0].el, [{ transform: tx(from) }, { transform: tx(thumbs[0].x) }], 'ink', { fill: 'none' });
    }
    function setup() {
      measure();
      if (kind === 'range') { place(thumbs[0], lo + vals[0] * (hi - lo)); place(thumbs[1], lo + vals[1] * (hi - lo)); derive(centres()); }
      else choose(sel, false);
    }
    /* the leading edge runs ahead and the trailing edge holds (Ink), then it settles with the ink spring's small overshoot */
    function stretchFrame(t) {
      t.raf = 0; if (!leans || M.reduced()) return;
      t.vx *= .82; var target = clamp(Math.abs(t.vx) * .45, 0, kind === 'group' || kind === 'nav' ? .14 : .3); t.s += (target - t.s) * .35;
      var d = t.vx >= 0 ? 1 : -1;
      t.lean.style.transform = 'translateX(' + (d * t.s * w / 2).toFixed(2) + 'px) scale(' + (1 + t.s * 1.1).toFixed(3) + ',' + (1 - t.s * .12).toFixed(3) + ')';
      if (act || t.s > .002) t.raf = requestAnimationFrame(function () { stretchFrame(t); }); else t.lean.style.transform = '';
    }
    function settle(t, wobble) {
      if (!leans) return;
      var from = t.lean.style.transform || 'none'; t.lean.style.transform = ''; t.s = 0;
      if (M.reduced()) return;
      M.animate(t.lean, wobble ? [{ transform: from }, { transform: 'scale(1.1, .9)' }, { transform: 'scale(.97, 1.03)' }, { transform: 'none' }] : [{ transform: from }, { transform: 'none' }], 'ink', { fill: 'none' });
    }
    ctl.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || act) return;
      measure(); var r = ctl.getBoundingClientRect(), k = r.width / (ctl.offsetWidth || 1), px = (e.clientX - r.left) / k;
      var ti = kind === 'range' && Math.abs(px - (thumbs[1].x + w / 2)) < Math.abs(px - (thumbs[0].x + w / 2)) ? 1 : 0, t = thumbs[ti], c = t.x + w / 2;
      var on = Math.abs(px - c) <= w / 2 + 10;
      act = { id: e.pointerId, t: t, r: r, k: k, off: on ? px - c : 0, from: px, moved: false, lastX: e.clientX, lastT: e.timeStamp };
      try { ctl.setPointerCapture(e.pointerId); } catch (x) {}
      t.el.setAttribute('data-held', '');
      if (!on) { var to = clamp(px, lo, hi), was = t.x; place(t, to); if (!M.reduced()) M.animate(t.el, [{ transform: tx(was) }, { transform: tx(t.x) }], 'ink', { fill: 'none' }); derive(centres()); act.moved = true; }
    });
    ctl.addEventListener('pointermove', function (e) {
      if (!act || e.pointerId !== act.id) return;
      var t = act.t, px = (e.clientX - act.r.left) / act.k;
      if (Math.abs(px - act.from) > 4) act.moved = true;
      var dt = Math.max(1, e.timeStamp - act.lastT); t.vx = t.vx * .5 + ((e.clientX - act.lastX) / dt) * .5; act.lastX = e.clientX; act.lastT = e.timeStamp;
      place(t, clamp(px - act.off, lo, hi)); derive(centres()); if (!t.raf) t.raf = requestAnimationFrame(function () { stretchFrame(t); });
    });
    function up(e) {
      if (!act || e.pointerId !== act.id) return;
      var t = act.t, moved = act.moved; act = null; t.el.removeAttribute('data-held');
      if (t.raf) cancelAnimationFrame(t.raf); t.raf = 0;
      if (kind !== 'range') choose(kind === 'switch' && !moved ? 1 - sel : nearest(t.x + w / 2), true);
      settle(t, true);
    }
    ctl.addEventListener('pointerup', up); ctl.addEventListener('pointercancel', up);
    /* keys: a click with no pointer chooses (switch toggles, an item is picked) */
    ctl.addEventListener('click', function (e) {
      if (e.detail !== 0 || kind === 'range') return;
      var it = e.target.closest && e.target.closest('.tq-item'); choose(kind === 'switch' ? 1 - sel : items.indexOf(it), true);
    });
    setup(); new ResizeObserver(function () { if (!act) setup(); }).observe(ctl);
    return {
      hold: function (on) { thumbs.forEach(function (t) { t.el.toggleAttribute('data-held', on); }); },
      play: function () {
        var t = thumbs[kind === 'range' ? 1 : 0], from = t.x + w / 2, to = kind === 'range' ? lo + .3 * (hi - lo) : (sel === cx.length - 1 ? lo : hi), d = to > from ? 1 : -1, dur = 1400, list = [];
        thumbs.forEach(function (x) { x.el.setAttribute('data-held', ''); });
        list.push(t.el.animate([{ transform: tx(from - w / 2) }, { transform: tx(to - w / 2) }], { duration: dur, easing: 'ease-in-out' }));
        if (leans && !M.reduced()) { var st = function (k) { return 'translateX(' + (d * k * w / 2) + 'px) scale(' + (1 + k * 1.1) + ',' + (1 - k * .12) + ')'; };
          list.push(t.lean.animate([{ transform: st(0), offset: 0 }, { transform: st(.3), offset: .35 }, { transform: st(.18), offset: .7 }, { transform: 'scale(1.1,.9)', offset: .92 }, { transform: 'none', offset: 1 }], { duration: dur })); }
        var tick = function () {
          if (list[0].playState === 'finished' || list[0].playState === 'idle') return;
          var r = ctl.getBoundingClientRect(), k = r.width / (ctl.offsetWidth || 1), b = t.el.getBoundingClientRect(), c = (b.left - r.left) / k + w / 2;
          var cs = centres(); cs[kind === 'range' ? 1 : 0] = c; derive(cs); requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        list[0].finished.then(function () { list.forEach(function (a) { a.cancel(); }); thumbs.forEach(function (x) { x.el.removeAttribute('data-held'); });
          if (kind === 'range') { place(t, to); derive(centres()); } else choose(nearest(to), false); }, function () {});
      }
    };
  }
  /* reordering: rows sit in 56px slots, each moved by transform only; the dragged row is a clear glass slab over the rows it passes */
  function wireReorder(box, mode) {
    var rows = [].slice.call(box.querySelectorAll('.tq-rrow')), P = 56, order = rows.slice(), act = null, leans = mode === 'stretch';
    var ty = function (y) { return 'translateY(' + y + 'px)'; };
    function slotY(r) { return order.indexOf(r) * P; }
    function put(r, y) { r._y = y; r.style.transform = ty(y); }
    function glide(r, y) { var from = r._y; put(r, y); if (!M.reduced() && from !== y) M.animate(r, [{ transform: ty(from) }, { transform: ty(y) }], 'ink', { fill: 'none' }); }
    function layout(skip) { rows.forEach(function (r) { if (r !== skip) put(r, slotY(r)); }); }
    layout();
    var s = 0, vy = 0, raf = 0;
    function frame(r) {
      raf = 0; if (!leans || M.reduced()) return;
      vy *= .82; s += (clamp(Math.abs(vy) * .22, 0, .25) - s) * .35; var d = vy >= 0 ? 1 : -1, lean = r.querySelector('.tq-rr-lean');
      lean.style.transform = 'translateY(' + (d * s * 26).toFixed(2) + 'px) scale(' + (1 - s * .05).toFixed(3) + ',' + (1 + s * 1.2).toFixed(3) + ')';
      if (act || s > .002) raf = requestAnimationFrame(function () { frame(r); }); else lean.style.transform = '';
    }
    box.addEventListener('pointerdown', function (e) {
      var r = e.target.closest && e.target.closest('.tq-rrow'); if (!r || e.button > 0 || act) return;
      var b = box.getBoundingClientRect(), k = b.height / (box.offsetHeight || 1);
      act = { id: e.pointerId, r: r, k: k, top: b.top, off: (e.clientY - b.top) / k - r._y, lastY: e.clientY, lastT: e.timeStamp };
      try { box.setPointerCapture(e.pointerId); } catch (x) {}
      r.setAttribute('data-held', ''); vy = 0; s = 0;
    });
    box.addEventListener('pointermove', function (e) {
      if (!act || e.pointerId !== act.id) return;
      var r = act.r, y = clamp((e.clientY - act.top) / act.k - act.off, 0, (rows.length - 1) * P);
      var dt = Math.max(1, e.timeStamp - act.lastT); vy = vy * .5 + ((e.clientY - act.lastY) / dt) * .5; act.lastY = e.clientY; act.lastT = e.timeStamp;
      put(r, y);
      var slot = clamp(Math.round(y / P), 0, rows.length - 1);
      if (slot !== order.indexOf(r)) { order.splice(order.indexOf(r), 1); order.splice(slot, 0, r); rows.forEach(function (o) { if (o !== r && o._y !== slotY(o)) glide(o, slotY(o)); }); }
      if (!raf) raf = requestAnimationFrame(function () { frame(r); });
    });
    function up(e) {
      if (!act || e.pointerId !== act.id) return; var r = act.r; act = null; r.removeAttribute('data-held');
      if (raf) cancelAnimationFrame(raf); raf = 0; var lean = r.querySelector('.tq-rr-lean'), from = lean.style.transform || 'none'; lean.style.transform = ''; s = 0;
      glide(r, slotY(r));
      if (leans && !M.reduced()) M.animate(lean, [{ transform: from }, { transform: 'scale(.98, 1.04)' }, { transform: 'none' }], 'ink', { fill: 'none' });
    }
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    return {
      hold: function (on) { var r = rows[0]; r.toggleAttribute('data-held', on); if (!act) put(r, on ? 40 : slotY(r)); },
      play: function () {
        var r = order[0], dur = 1400, o1 = order[1], o2 = order[2], lean = r.querySelector('.tq-rr-lean'), list = [];
        r.setAttribute('data-held', '');
        list.push(r.animate([{ transform: ty(0) }, { transform: ty(112) }], { duration: dur, easing: 'ease-in-out' }));
        list.push(o1.animate([{ transform: ty(P), offset: 0 }, { transform: ty(P), offset: .25 }, { transform: ty(0), offset: .4 }, { transform: ty(0), offset: 1 }], { duration: dur }));
        list.push(o2.animate([{ transform: ty(2 * P), offset: 0 }, { transform: ty(2 * P), offset: .6 }, { transform: ty(P), offset: .75 }, { transform: ty(P), offset: 1 }], { duration: dur }));
        if (leans && !M.reduced()) list.push(lean.animate([{ transform: 'none', offset: 0 }, { transform: 'translateY(6px) scale(.99, 1.25)', offset: .35 }, { transform: 'translateY(3px) scale(.99, 1.14)', offset: .7 }, { transform: 'scale(.98, 1.04)', offset: .92 }, { transform: 'none', offset: 1 }], { duration: dur }));
        list[0].finished.then(function () { list.forEach(function (a) { a.cancel(); }); r.removeAttribute('data-held'); order = [o1, o2, r]; layout(); }, function () {});
      }
    };
  }
  function tqSide(theme, accent, mode) {
    var side = document.createElement('div'); side.className = 'tg-side';
    var label = (theme === 'light' ? 'Light' : 'Dark') + (accent ? ', blue' : ', monochrome');
    side.innerHTML = '<div class="tg-side-head"><span class="tg-cap">' + label + '</span><span class="tq-btns">' + holdButton('Hold, ' + label) +
      '<button class="s4-button" data-variant="text" data-color="neutral" data-size="s" type="button" data-play>' + ICON('play') + 'Play Drag</button></span></div>';
    var ph = document.createElement('div'); ph.className = 'tg-phone tq-phone'; ph.setAttribute('data-theme', theme); if (accent) ph.setAttribute('data-accent', accent); ph.setAttribute('data-mode', mode);
    ph.innerHTML = tqPhone(); var dev = document.createElement('div'); dev.className = 'tg-device'; dev.appendChild(ph); side.appendChild(dev);
    return { side: side, ph: ph };
  }
  function wirePhone(ph, mode) {
    var ctl = [].map.call(ph.querySelectorAll('.tq[data-kind]'), function (c) { return wireCtl(c, mode); }).concat([wireReorder(ph.querySelector('.tq-reorder'), mode)]);
    return { hold: function (on) { ctl.forEach(function (c) { c.hold(on); }); }, play: function () { ctl.forEach(function (c) { c.play(); }); } };
  }
  function moverPreview(mode, notes) {
    var pv = document.createElement('div'); pv.className = 'tg tg-pv';
    lazy(pv, function () {
      var pair = document.createElement('div'); pair.className = 'tg-pair';
      [['light', ''], ['dark', 'blue']].forEach(function (m) {
        var s = tqSide(m[0], m[1], mode), eng = wirePhone(s.ph, mode);
        s.side.addEventListener('s4-toggle', function (e) { if (e.target.matches('[data-toggle]')) eng.hold(e.detail.pressed); });
        s.side.querySelector('[data-play]').addEventListener('click', function () { eng.play(); });
        pair.appendChild(s.side);
      });
      pv.appendChild(pair);
      var so = document.createElement('div'); so.className = 'tg-solid tq-solid-sample'; so.setAttribute('data-glass', 'off'); so.setAttribute('data-mode', mode);
      so.innerHTML = '<span class="tg-cap">Solid (reduced transparency, high contrast, no blur): the part still swells a little, nothing blurs, labels stay readable</span><div class="tq-row">' + tqSwitch('Trip Alerts, solid') + '</div>' + tqGroup('View, solid', ['Day', 'Week', 'Month']) + '<div class="tq-btns">' + holdButton('Hold, solid') + '</div>';
      so.querySelectorAll('.s4-glass').forEach(function (g) { g.setAttribute('data-glass', 'off'); });
      var sc = [].map.call(so.querySelectorAll('.tq[data-kind]'), function (c) { return wireCtl(c, mode); });
      so.addEventListener('s4-toggle', function (e) { if (e.target.matches('[data-toggle]')) sc.forEach(function (c) { c.hold(e.detail.pressed); }); });
      pv.appendChild(so);
      var n = document.createElement('p'); n.className = 'tg-note'; n.textContent = notes; pv.appendChild(n);
    });
    return pv;
  }
  var TOUCH = [
    { k: '1', mode: 'swell', title: 'Swell',
      desc: 'The part you are moving swells in place, about 1.5 times its size (Emerge, transform only), and its solid fill hands over to clear glass: tint 45%, blur 6, the one device-pixel line made stronger so it keeps 3:1. The labels, marks and neighbouring rows under it blur because they really are under it; the chosen option’s own label stays on top of the glass, crisp. On release it sinks back into its solid self. Shown on the strong fits only: a switch’s knob (over the track’s marks), a button group’s indicator (gliding over the labels), the nav indicator (sliding over icons and labels, with the page under the bar), a range’s two thumbs, and a row being reordered (a slab of glass over the rows beneath). The rule for every variant: the indicator of a button group, tab bar or nav bar always stays inside its bar, at rest, held and mid-slide: it never grows taller or wider than the bar’s inner box and never crosses its edge (iOS lets it; Orion does not). The switch knob and the range thumbs sit on a slim track by nature and may grow past it. Plain buttons, rows at rest, cards, fields and chips are left out on purpose: nothing in them moves and nothing detailed is behind them, so their touch stays today’s ink fill. Nothing is cloned or magnified: the glass is blur and scale of its own layer, never a copy of what is under it. Proposed amendment: a held moving part may be clearer than standard glass (45% instead of 75%).',
      notes: 'Reduced motion: it swells at once. Reduced transparency or high contrast: no glass; the solid part swells a little and stays solid, no blur, no line (the sample above). Cost: one blur, on the part you hold, only while you hold it.' },
    { k: '2', mode: 'stretch', title: 'Swell and Stretch',
      desc: 'As Swell, and while you drag it also elongates along your direction: the leading edge runs ahead on the ink spring and the trailing edge holds (liquid, transform only), then it lands with a small wobble. A switch’s knob and the thumbs stretch sideways, a reordered row stretches up or down; in a button group or the nav bar it stretches only along the bar, a little, and is clipped by it. The more liquid of the three; it asks for the most motion.',
      notes: 'Reduced motion: no stretch, no wobble, only the swell at once. Reduced transparency or high contrast: solid, as in Swell. Cost: as Swell; the stretch is a transform and adds none.' },
    { k: '3', mode: 'lift', title: 'Lift Off',
      desc: 'As Swell (a little smaller, 1.4), and the part also rises 7px off its track, as if pulled toward your finger, so a clear gap shows the track and its marks under the glass; it drops back in on release. The most layered, and the clearest blur, because the track is seen both through the glass and beside it. A reordered row rises off its slot, leaving an empty slot behind it. A button group’s or nav bar’s indicator does not rise (the rule above): it clears to 35% tint and its line firms up instead.',
      notes: 'Reduced motion: it rises at once, no travel. Reduced transparency or high contrast: no rise (a solid part stays in its place), no blur. Cost: as Swell.' }
  ];

  /* ================= Question 3 ================= */
  var WHERE = [
    { k: 'A', title: 'Everything That Moves (recommended)', desc: 'What you move turns to glass while you move it: slider, range, switch, button groups, the tab and nav indicator, reordering. One idea, one rule, and glass only ever on the part under your finger. Recommended: it is the one place glass has something to blur and a reason to show.' },
    { k: 'B', title: 'Only Things You Drag', desc: 'Slider, range and reordering: the parts you hold and slide. Switch knobs, button groups and the nav indicator keep today’s ink fill.' },
    { k: 'C', title: 'Only the Slider', desc: 'Slider (option E in question 1) and nothing else.' },
    { k: 'D', title: 'Nowhere', desc: 'Keep today’s fills and press layers everywhere; question 1’s slider is the only change, if any.' }
  ];

  /* ================= build the page ================= */
  var gs = document.getElementById('g-slider');
  SLIDERS.forEach(function (o) { gs.appendChild(S4Review.card({ pick: 'slider:' + o.k, letter: o.k, title: o.title, tag: o.k === 'D' ? 'Today' : o.k === 'E' ? 'New' : '', desc: o.desc, preview: o.opt === 'd' ? todayPreview() : sliderPreview(o.opt, o.degrade) })); });
  var gt = document.getElementById('g-touch');
  TOUCH.forEach(function (o) { gt.appendChild(S4Review.card({ pick: 'touch:' + o.k, letter: o.k, title: o.title, tag: o.k === '1' ? '' : '', desc: o.desc, preview: moverPreview(o.mode, o.notes) })); });
  var gw = document.getElementById('g-where');
  WHERE.forEach(function (o) { gw.appendChild(S4Review.card({ pick: 'where:' + o.k, letter: o.k, title: o.title, desc: o.desc })); });

  S4Review.page('touch-glass');

  /* question 4 is the page's notes: what is typed here is saved and copied with the answers */
  var more = document.getElementById('tg-more'), note = document.getElementById('rv-note');
  if (more && note) {
    more.value = note.value;
    more.addEventListener('input', function () { note.value = more.value; note.dispatchEvent(new Event('input')); });
    note.addEventListener('input', function (e) { if (e.isTrusted) more.value = note.value; });
  }
})();
