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
  function marks(stops, inFill) {
    var h = '';
    if (stops) for (var k = 1; k < 10; k++) h += '<span class="tg-dot" style="--k:' + k / 10 + '"></span>';
    return h;
  }
  function sliderHTML(opt, o) {
    var id = 'tg-s' + (++uid);
    return '<div class="tg-field"><div class="tg-head"><label for="' + id + '">' + o.label + '</label><output class="tg-out" for="' + id + '"></output></div>' +
      '<div class="tg-sl" data-opt="' + opt + '"' + (o.stops ? ' data-stops' : '') + '>' +
        '<input type="range" id="' + id + '" min="0" max="100" step="' + (o.stops ? 10 : 1) + '" value="' + o.value + '">' +
        '<div class="tg-track" aria-hidden="true"><span class="tg-marks">' + marks(o.stops) + '</span><span class="tg-fill"><span class="tg-fill-in">' + marks(o.stops) + '</span></span></div>' +
        '<div class="tg-rail" aria-hidden="true"><div class="tg-pos"><div class="tg-knob"><span class="tg-cut"></span><span class="tg-bar"></span>' +
          '<span class="tg-swell"><span class="tg-glass s4-glass" data-glass-scope="self"></span></span>' +
          '<span class="tg-bub"><span class="tg-bub-glass s4-glass" data-glass-scope="self"></span><span class="tg-bub-num"></span></span>' +
        '</div></div></div>' +
      '</div></div>';
  }
  function wireSlider(field) {
    var sl = field.querySelector('.tg-sl'), input = sl.querySelector('input'), out = field.querySelector('output'), rail = sl.querySelector('.tg-rail');
    var bub = sl.querySelector('.tg-bub-num'), stops = sl.hasAttribute('data-stops'), step = +input.step || 1;
    var active = null;
    var label = field.querySelector('label');
    /* the chip stays clear of the label's words: near the start it slides inward along the track, never under the finger (it stays above the thumb's row) */
    function nudge(v) {
      var half = (parseFloat(getComputedStyle(sl).getPropertyValue('--cw')) || 56) / 2, r = rail.getBoundingClientRect(), l = label.getBoundingClientRect(), tx = r.left + (v - +input.min) / ((+input.max - +input.min) || 1) * r.width;
      sl.style.setProperty('--nx', (r.width ? Math.max(0, l.right + 8 + half - tx) : 0).toFixed(1) + 'px');
    }
    function text(v) { var t = String(Math.round(v)); out.textContent = t + '%'; if (bub) bub.textContent = t + '%'; nudge(v); }
    function paint(p) { sl.style.setProperty('--p', p); }
    function set(v) { input.value = v; text(v); paint((v - input.min) / (input.max - input.min)); }
    function fromX(x) {
      /* the thumb's centre travels the rail, which stops --hw in from each end of the track: 0 and the maximum put the thumb's outer edge flush with the track's end */
      var r = rail.getBoundingClientRect(), p = clamp((x - r.left) / r.width, 0, 1), v = p * 100;
      if (stops) { v = Math.round(v / step) * step; p = v / 100; }   /* a slider with stops glides there (0093) */
      input.value = Math.round(v); text(Math.round(v)); paint(p);   /* continuous: the thumb stays exactly under the finger */
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    sl.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || active) return;
      active = e.pointerId; try { sl.setPointerCapture(e.pointerId); } catch (x) {}
      sl.setAttribute('data-held', ''); fromX(e.clientX);
    });
    sl.addEventListener('pointermove', function (e) { if (e.pointerId === active) fromX(e.clientX); });
    function up(e) { if (e.pointerId !== active) return; active = null; sl.removeAttribute('data-held'); }
    sl.addEventListener('pointerup', up); sl.addEventListener('pointercancel', up);
    input.addEventListener('input', function (e) { if (e.isTrusted) set(+input.value); });
    set(+input.value);
    /* Hold, and Play Drag: a scripted drag you can freeze with the scrubber (it stands in for a finger, so it has its own timing) */
    return {
      put: set,
      hold: function (on) { nudge(+input.value); sl.toggleAttribute('data-held', on); },
      play: function () {
        var from = +input.value / 100, to = from < .5 ? 1 : 0, mid = from + (to - from) * .55, dur = 1800, list = [];
        var pos = sl.querySelector('.tg-pos'), fill = sl.querySelector('.tg-fill'), fin = sl.querySelector('.tg-fill-in'), hw = getComputedStyle(sl).getPropertyValue('--hw').trim();
        var at = function (p) { return [
          'translateX(' + p * 100 + '%)',
          'translateX(calc(' + hw + ' + ' + p + ' * (100% - 2 * ' + hw + ') - 100% + var(--held) * var(--dx) * ' + (1 - 2 * p) + '))',
          'translateX(calc(100% - ' + hw + ' - ' + p + ' * (100% - 2 * ' + hw + ') - var(--held) * var(--dx) * ' + (1 - 2 * p) + '))']; };
        var kf = function (i) { return [from, mid, to].map(function (p, n) { return { transform: at(p)[i], offset: [0, .45, 1][n] }; }); };
        sl.setAttribute('data-held', '');
        list.push(pos.animate(kf(0), { duration: dur, easing: 'ease-in-out' }), fill.animate(kf(1), { duration: dur, easing: 'ease-in-out' }), fin.animate(kf(2), { duration: dur, easing: 'ease-in-out' }));
        /* the number follows the thumb, read back from where it is drawn (so it follows the scrubber too) */
        var tick = function () {
          if (!list.length || list[0].playState === 'finished' || list[0].playState === 'idle') return;
          var r = rail.getBoundingClientRect(), k = pos.getBoundingClientRect();
          var q = clamp((k.left - r.left) / r.width, 0, 1); paint(q); text(q * 100); requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        list[0].finished.then(function () { list.forEach(function (a) { a.cancel(); }); sl.removeAttribute('data-held'); set(Math.round(to * 100)); }, function () {});
      }
    };
  }
  /* each draft starts at 0 (continuous) and at the maximum (with stops), so both ends are in view at once; Hold then shows them held */
  function sliderMode(opt, theme, accent) {
    var el = document.createElement('div'); el.className = 'tg-mode'; el.setAttribute('data-theme', theme); if (accent) el.setAttribute('data-accent', accent);
    var name = (theme === 'light' ? 'Light' : 'Dark') + (accent ? ', blue' : ', monochrome');
    el.innerHTML = '<span class="tg-cap">' + name + '</span>' + sliderHTML(opt, { label: 'Volume', value: 38 }) + sliderHTML(opt, { label: 'Brightness', value: 60, stops: true }) +
      '<div class="tg-acts">' + holdButton('Hold, ' + name) + '<button class="s4-button" data-variant="text" data-color="neutral" data-size="s" type="button" data-play>' + ICON('play') + 'Play Drag</button>' +
      '<button class="s4-button" data-variant="text" data-color="neutral" data-size="s" type="button" data-ends>Show Ends</button></div>';
    var ctl = Array.prototype.map.call(el.querySelectorAll('.tg-field'), wireSlider);
    el.addEventListener('s4-toggle', function (e) { if (e.target.matches('[data-toggle]')) ctl.forEach(function (c) { c.hold(e.detail.pressed); }); });
    el.querySelector('[data-play]').addEventListener('click', function () { ctl[0].play(); });
    /* Show Ends: the first slider to 0 and the second to its maximum, so the thumb can be judged at both ends of the track */
    el.querySelector('[data-ends]').addEventListener('click', function () { ctl[0].put(0); ctl[1].put(100); });
    return el;
  }
  function solidSample(opt) {
    var el = document.createElement('div'); el.className = 'tg-solid'; el.setAttribute('data-glass', 'off');
    el.innerHTML = '<span class="tg-cap">Solid (reduced transparency, high contrast, no blur)</span>' + sliderHTML(opt, { label: 'Volume', value: 38 }) + '<div class="tg-acts">' + holdButton('Hold, solid') + '</div>';
    el.querySelectorAll('.s4-glass').forEach(function (g) { g.setAttribute('data-glass', 'off'); });
    var c = wireSlider(el.querySelector('.tg-field'));
    el.addEventListener('s4-toggle', function (e) { if (e.target.matches('[data-toggle]')) c.hold(e.detail.pressed); });
    return el;
  }
  function sliderPreview(opt, degrade) {
    var pv = document.createElement('div'); pv.className = 'tg tg-pv';
    lazy(pv, function () {
      var g = document.createElement('div'); g.className = 'tg-grid';
      [['light', ''], ['dark', ''], ['light', 'blue'], ['dark', 'blue']].forEach(function (m) { g.appendChild(sliderMode(opt, m[0], m[1])); });
      pv.appendChild(g);
      pv.appendChild(solidSample(opt));
      var n = document.createElement('p'); n.className = 'tg-note'; n.textContent = degrade; pv.appendChild(n);
    });
    return pv;
  }
  /* Keep Today's Slider: straight from the bundle */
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
    { k: 'F', opt: 'f', title: 'Slim Glass Bar',
      desc: 'The published slider (slim 16 track, a 4 by 44 solid bar with a gap either side), with E’s glass kept and its fat pill dropped. Held, the gap closes so the track runs on under the thumb with the fill’s edge at its centre, and the bar grows only a little, to 10 by 48, into clear glass (tint 45%, blur 5, the device-pixel line made stronger so it holds 3:1 over the fill and the track). The number is a standard-glass chip 10 above the held thumb’s top, just clear of a fingertip, following the thumb, free to overlap the label row. The thumb stops half its width in from each end, so at 0 and at the maximum its edge is flush with the track’s end.',
      degrade: 'Reduced motion: the bar and chip appear at once. Reduced transparency or high contrast: a solid accent bar, a solid chip, no blur and no line (the sample above).' },
    { k: 'G', opt: 'g', title: 'Original, Glass Chip',
      desc: 'Today’s slider exactly: the gaps stay, the thumb stays a solid slim bar, and while held it grows only a little (4 by 44 to 6 by 50). All the glass is in the value chip, a little larger (64 by 36), which rises out of the thumb 8 above it, over the label row, so the label’s words blur through it. The least change to what you have, and the glass is where there is detail behind it.',
      degrade: 'Reduced motion: the chip appears at once. Reduced transparency or high contrast: a solid chip, no blur and no line (the sample above).' },
    { k: 'H', opt: 'h', title: 'Glass in Place',
      desc: 'The held thumb keeps exactly its rest size. At rest it is a touch wider than today’s, an 8 by 44 solid bar with its gaps; held, the gaps close and the same bar turns to clear glass in the same box (tint 45%, blur 5, a stronger line), nothing grows. The chip sits 10 above it. The plainest draft, and the one that matches the rule for question 2.',
      degrade: 'Reduced motion: the bar and chip change at once. Reduced transparency or high contrast: a solid accent bar and a solid chip, no blur and no line (the sample above).' },
    { k: 'Today', opt: 'd', title: 'Keep Today’s Slider',
      desc: 'Today’s slider as it shipped (decision 0093): a solid bar that turns into a bar of standard glass in place while held, with a glass value bubble. Nothing changes.',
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
     and a row being reordered. Each is a solid piece that, while held, hands over (opacity) to a clear glass layer of
     exactly its own size; the labels and marks under it blur because they really are under it. Nothing is cloned or magnified. */
  var THUMB = '<span class="tq-thumb"><span class="tq-solid"></span><span class="tq-glass s4-glass" data-glass-scope="self"></span></span>';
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
    var it = [['home', 'Home'], ['search', 'Search'], ['favorite', 'Saved'], ['person', 'Profile']];
    return '<nav class="tq tq-nav s4-glass" data-glass-scope="self" aria-label="Sections" data-kind="nav">' +
      it.map(function (x, i) { return '<button class="tq-item" type="button"' + (i === 0 ? ' data-on aria-current="page"' : '') + '><span class="tq-ic">' + ICON(x[0]) + '</span><span class="tq-lb">' + x[1] + '</span></button>'; }).join('') + THUMB + '</nav>';
  }
  function tqReorder() {
    var rr = [['Lisbon Coast', 'Three nights'], ['Dolomites Loop', 'Six days'], ['Lake Bled', 'A weekend']];
    return '<div class="tq-reorder" data-kind="reorder" role="list" aria-label="Trip Order">' + rr.map(function (r, i) {
      return '<div class="tq-rrow" role="listitem" data-i="' + i + '"><span class="tq-rr-base"></span><span class="tq-rr-glass s4-glass" data-glass-scope="self"></span>' +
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
    var kind = ctl.dataset.kind, thumbs = [].map.call(ctl.querySelectorAll('.tq-thumb'), function (el) { return { el: el, x: 0 }; });
    var items = [].slice.call(ctl.querySelectorAll('.tq-item')), fill = ctl.querySelector('.tq-fill'), out = ctl.parentNode.querySelector('.tq-out');
    var sel = 0, w = 24, lo = 0, hi = 0, cx = [], W = 0, act = null, onMove = mode === 'move';   /* 'move': glass only once the part really moves; a tap stays solid */
    var vals = [.2, .75];
    function measure() {
      W = ctl.offsetWidth;
      if (kind === 'switch') { w = 24; cx = [16, W - 16]; }
      else if (kind === 'range') { w = 8; cx = [8, W - 8]; }
      else { cx = items.map(function (i) { return i.offsetLeft + i.offsetWidth / 2; }); w = kind === 'group' ? items[0].offsetWidth - 16 : items[0].offsetWidth - 8;   /* the nav's highlight is Orion's own: the cell less 4 each side, and 52 tall (below) */ }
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
    ctl.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || act) return;
      measure(); var r = ctl.getBoundingClientRect(), k = r.width / (ctl.offsetWidth || 1), px = (e.clientX - r.left) / k;
      var ti = kind === 'range' && Math.abs(px - (thumbs[1].x + w / 2)) < Math.abs(px - (thumbs[0].x + w / 2)) ? 1 : 0, t = thumbs[ti], c = t.x + w / 2;
      var on = Math.abs(px - c) <= w / 2 + 10;
      act = { id: e.pointerId, t: t, r: r, k: k, off: on ? px - c : 0, from: px, moved: false, lastX: e.clientX, lastT: e.timeStamp };
      try { ctl.setPointerCapture(e.pointerId); } catch (x) {}
      if (!onMove) t.el.setAttribute('data-held', '');
      if (!on) { var to = clamp(px, lo, hi), was = t.x; place(t, to); if (!M.reduced()) M.animate(t.el, [{ transform: tx(was) }, { transform: tx(t.x) }], 'ink', { fill: 'none' }); derive(centres()); act.moved = true; t.el.setAttribute('data-held', ''); }
    });
    ctl.addEventListener('pointermove', function (e) {
      if (!act || e.pointerId !== act.id) return;
      var t = act.t, px = (e.clientX - act.r.left) / act.k;
      if (Math.abs(px - act.from) > 4) { act.moved = true; t.el.setAttribute('data-held', ''); }
      place(t, clamp(px - act.off, lo, hi)); derive(centres());
    });
    function up(e) {
      if (!act || e.pointerId !== act.id) return;
      var t = act.t, moved = act.moved; act = null; t.el.removeAttribute('data-held');
      if (kind !== 'range') choose(kind === 'switch' && !moved ? 1 - sel : nearest(t.x + w / 2), true);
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
        var t = thumbs[kind === 'range' ? 1 : 0], from = t.x + w / 2, to = kind === 'range' ? lo + .3 * (hi - lo) : (sel === cx.length - 1 ? lo : hi), dur = 1400, list = [];
        thumbs.forEach(function (x) { x.el.setAttribute('data-held', ''); });
        list.push(t.el.animate([{ transform: tx(from - w / 2) }, { transform: tx(to - w / 2) }], { duration: dur, easing: 'ease-in-out' }));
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
    var rows = [].slice.call(box.querySelectorAll('.tq-rrow')), P = 56, order = rows.slice(), act = null, onMove = mode === 'move';
    var ty = function (y) { return 'translateY(' + y + 'px)'; };
    function slotY(r) { return order.indexOf(r) * P; }
    function put(r, y) { r._y = y; r.style.transform = ty(y); }
    function glide(r, y) { var from = r._y; put(r, y); if (!M.reduced() && from !== y) M.animate(r, [{ transform: ty(from) }, { transform: ty(y) }], 'ink', { fill: 'none' }); }
    function layout(skip) { rows.forEach(function (r) { if (r !== skip) put(r, slotY(r)); }); }
    layout();
    box.addEventListener('pointerdown', function (e) {
      var r = e.target.closest && e.target.closest('.tq-rrow'); if (!r || e.button > 0 || act) return;
      var b = box.getBoundingClientRect(), k = b.height / (box.offsetHeight || 1);
      act = { id: e.pointerId, r: r, k: k, top: b.top, off: (e.clientY - b.top) / k - r._y, y0: e.clientY };
      try { box.setPointerCapture(e.pointerId); } catch (x) {}
      if (!onMove) r.setAttribute('data-held', '');
    });
    box.addEventListener('pointermove', function (e) {
      if (!act || e.pointerId !== act.id) return;
      var r = act.r, y = clamp((e.clientY - act.top) / act.k - act.off, 0, (rows.length - 1) * P);
      if (Math.abs(e.clientY - act.y0) > 4) r.setAttribute('data-held', '');
      put(r, y);
      var slot = clamp(Math.round(y / P), 0, rows.length - 1);
      if (slot !== order.indexOf(r)) { order.splice(order.indexOf(r), 1); order.splice(slot, 0, r); rows.forEach(function (o) { if (o !== r && o._y !== slotY(o)) glide(o, slotY(o)); }); }
    });
    function up(e) {
      if (!act || e.pointerId !== act.id) return; var r = act.r; act = null; r.removeAttribute('data-held');
      glide(r, slotY(r));
    }
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    return {
      hold: function (on) { var r = rows[0]; r.toggleAttribute('data-held', on); if (!act) put(r, on ? 40 : slotY(r)); },
      play: function () {
        var r = order[0], dur = 1400, o1 = order[1], o2 = order[2], list = [];
        r.setAttribute('data-held', '');
        list.push(r.animate([{ transform: ty(0) }, { transform: ty(112) }], { duration: dur, easing: 'ease-in-out' }));
        list.push(o1.animate([{ transform: ty(P), offset: 0 }, { transform: ty(P), offset: .25 }, { transform: ty(0), offset: .4 }, { transform: ty(0), offset: 1 }], { duration: dur }));
        list.push(o2.animate([{ transform: ty(2 * P), offset: 0 }, { transform: ty(2 * P), offset: .6 }, { transform: ty(P), offset: .75 }, { transform: ty(P), offset: 1 }], { duration: dur }));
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
      so.innerHTML = '<span class="tg-cap">Solid (reduced transparency, high contrast, no blur): the part stays solid at its own size, nothing blurs, labels stay readable</span><div class="tq-row">' + tqSwitch('Trip Alerts, solid') + '</div>' + tqGroup('View, solid', ['Day', 'Week', 'Month']) + '<div class="tq-btns">' + holdButton('Hold, solid') + '</div>';
      so.querySelectorAll('.s4-glass').forEach(function (g) { g.setAttribute('data-glass', 'off'); });
      var sc = [].map.call(so.querySelectorAll('.tq[data-kind]'), function (c) { return wireCtl(c, mode); });
      so.addEventListener('s4-toggle', function (e) { if (e.target.matches('[data-toggle]')) sc.forEach(function (c) { c.hold(e.detail.pressed); }); });
      pv.appendChild(so);
      var n = document.createElement('p'); n.className = 'tg-note'; n.textContent = notes; pv.appendChild(n);
    });
    return pv;
  }
  var TOUCH = [
    { k: '1', mode: 'touch', title: 'Glass in Place (recommended)',
      desc: 'The part you touch turns to glass at exactly the size and shape it already has: no swell, no stretch, no rise. The solid fill hands over to clear glass (tint 45%, blur 5, the device-pixel line firmer so it keeps 3:1) and what is under it blurs because it really is under it: the track’s marks under a switch’s knob, the labels under a button group’s indicator, icons and words under the nav bar’s highlight, the rows a dragged row passes. It slides on the ink spring and goes back to solid on release. Shown on the strong fits only: a switch knob, a button group’s indicator, a range’s two thumbs (8 wide, a touch wider than a slider’s 4 so the glass can read), the nav bar’s highlight (Orion’s own shape, covering icon and label, 52 tall) and a reordered row.',
      notes: 'Reduced motion: the hand-over is at once. Reduced transparency or high contrast: the part stays solid and keeps its size, no blur, no line (the sample above). Cost: one blur, on the part you touch, only while you touch it.' },
    { k: '2', mode: 'move', title: 'Glass Only While Moving',
      desc: 'The same glass, the same size, but it appears only once the part actually moves (about 4px of drag). A tap, a press that goes nowhere and a keyboard choice stay solid and quiet, so glass means “you are dragging this”. Everything else is as the first option.',
      notes: 'Hold turns the glass on for a screenshot. Reduced motion and solid fallbacks as the first option.' }
  ];

  /* ================= Question 3 ================= */
  var WHERE = [
    { k: 'A', title: 'Everything That Moves (recommended)', desc: 'What you move turns to glass while you move it: slider, range, switch, button groups, the tab and nav indicator, reordering. One idea, one rule, and glass only ever on the part under your finger. Recommended: it is the one place glass has something to blur and a reason to show.' },
    { k: 'B', title: 'Only Things You Drag', desc: 'Slider, range and reordering: the parts you hold and slide. Switch knobs, button groups and the nav indicator keep today’s ink fill.' },
    { k: 'C', title: 'Only the Slider', desc: 'The slider (question 1) and nothing else.' },
    { k: 'D', title: 'Nowhere', desc: 'Keep today’s fills and press layers everywhere; question 1’s slider is the only change, if any.' }
  ];

  /* ================= build the page ================= */
  var gs = document.getElementById('g-slider');
  SLIDERS.forEach(function (o) { gs.appendChild(S4Review.card({ pick: 'slider:' + o.k, letter: o.k === 'Today' ? '' : o.k, title: o.title, tag: o.k === 'Today' ? 'Today' : 'New', desc: o.desc, preview: o.opt === 'd' ? todayPreview() : sliderPreview(o.opt, o.degrade) })); });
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
