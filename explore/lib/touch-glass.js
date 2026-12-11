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

  /* ================= Question 2: touch glass ================= */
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
  var ROWS = [['route', 'Lisbon Coast', 'Three nights, from Friday'], ['hike', 'Dolomites Loop', 'Six days, 82 km'], ['water', 'Lake Bled', 'A weekend, by train']];
  var FEED = [['Sunrise Ridge', '2.4 km · Easy'], ['Cliff Path', '6.1 km · Moderate'], ['Pine Valley', '4.0 km · Easy']];
  function rows() { return ROWS.map(function (r) { return '<li><button class="s4-list-item" type="button" data-tg-t><span class="s4-list-leading">' + ICON(r[0]) + '</span><span class="s4-list-content"><span class="s4-list-headline">' + r[1] + '</span><span class="s4-list-supporting">' + r[2] + '</span></span><span class="s4-list-trailing">' + ICON('chevron-right') + '</span></button></li>'; }).join(''); }
  function feed() { return FEED.map(function (f, i) { return '<button class="s4-card" type="button" data-tg-t><div class="s4-card-media tg-media">' + scene(i + 1) + '</div><div class="s4-card-body"><span class="s4-card-title">' + f[0] + '</span><span class="s4-card-subtitle">' + f[1] + '</span></div></button>'; }).join(''); }
  function chips() { return '<div class="s4-chip-set" aria-label="Kinds of Trip">' + ['Coast', 'Hills', 'Lakes'].map(function (c) { return '<button class="s4-chip" data-type="filter" data-elevated type="button" aria-pressed="false" data-tg-t>' + c + '</button>'; }).join('') + '</div>'; }
  function phoneHTML() {
    return '<div class="tg-phone-top">Trips</div><div class="tg-scroll">' +
      '<figure class="tg-hero">' + scene(0) + chips() + '</figure>' +
      '<section class="s4-card" data-variant="filled" aria-label="Saved Trips"><ul class="s4-list tg-list">' + rows() + '</ul></section>' +
      '<div class="tg-acts-row"><button class="s4-button" data-variant="tonal" data-color="neutral" type="button" data-tg-t>' + ICON('share') + 'Share</button><button class="s4-button" data-variant="filled" type="button" data-tg-t>Book Trip</button></div>' +
      '<h3 class="tg-h">Nearby</h3><div class="tg-feed">' + feed() + '</div></div>' +
      '<button class="s4-fab" type="button" aria-label="New Trip" data-tg-t>' + ICON('add') + '</button>';
  }
  function deskHTML() {
    return '<div class="tg-desk-bar"><b>Trips</b><button class="s4-button" data-variant="text" data-color="neutral" type="button" data-tg-t>' + ICON('filter') + 'Filter</button><button class="s4-button" data-variant="tonal" data-color="neutral" type="button" data-tg-t>' + ICON('share') + 'Share</button><button class="s4-button" data-variant="filled" type="button" data-tg-t>Book Trip</button></div>' +
      '<div class="tg-desk-body"><section class="s4-card" data-variant="filled" aria-label="Saved Trips"><ul class="s4-list tg-list">' + rows() + '</ul></section>' +
      '<figure class="tg-hero">' + scene(0) + chips() + '</figure><div class="tg-feed">' + feed() + '</div></div>';
  }

  /* ---------- the touch engine: one per screen, one live glass at a time (Hold may hold several, for screenshots) ---------- */
  var probe = document.createElement('canvas'); probe.width = probe.height = 1; var pctx = probe.getContext('2d', { willReadFrequently: true });
  function rgba(css) { pctx.clearRect(0, 0, 1, 1); pctx.fillStyle = '#000'; pctx.fillStyle = css; pctx.fillRect(0, 0, 1, 1); return pctx.getImageData(0, 0, 1, 1).data; }
  /* the element's own color: its fill, or the first filled thing behind it, made opaque */
  function ownColor(el) {
    for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
      var c = getComputedStyle(n).backgroundColor, d = rgba(c);
      if (d[3] > 40) return 'rgb(' + d[0] + ' ' + d[1] + ' ' + d[2] + ')';
    }
    return 'var(--md-sys-color-surface)';
  }
  function engine(root, mode) {
    var held = new Map(), active = null, hover = null, GROW = 6;
    function prep(el) {
      if (el._tg) return el._tg;
      var cs = getComputedStyle(el); if (cs.position === 'static') el.style.position = 'relative'; el.style.isolation = 'isolate';
      el.style.setProperty('--tg-own', ownColor(el));
      var st = { r: parseFloat(cs.borderTopLeftRadius) || 0 };
      if (mode === 'lift') { st.layer = document.createElement('span'); st.layer.className = 'tg-lift s4-glass'; st.layer.setAttribute('data-glass-scope', 'self'); el.insertBefore(st.layer, el.firstChild); }
      if (mode === 'pull') {
        st.layer = document.createElement('span'); st.layer.className = 'tg-plate s4-glass'; st.layer.setAttribute('data-glass-scope', 'self'); el.insertBefore(st.layer, el.firstChild);
        var w = el.offsetWidth, h = el.offsetHeight;
        el.style.setProperty('--tg-grow', GROW + 'px'); el.style.setProperty('--tg-pr', (Math.min(st.r, h / 2) + GROW) + 'px');   /* concentric: its radius plus the gap */
        el.style.setProperty('--tg-sx', (w / (w + 2 * GROW)).toFixed(4)); el.style.setProperty('--tg-sy', (h / (h + 2 * GROW)).toFixed(4));
      }
      if (mode === 'drop') { st.clip = document.createElement('span'); st.clip.className = 'tg-dclip'; st.clip.innerHTML = '<span class="tg-dpos"><span class="tg-drop s4-glass" data-glass-scope="self"></span></span>'; el.appendChild(st.clip); st.pos = st.clip.firstChild; st.drop = st.pos.firstChild; }
      if (el.closest('[data-glass="off"]')) el.querySelectorAll('.s4-glass').forEach(function (g) { g.setAttribute('data-glass', 'off'); });
      el._tg = st; return st;
    }
    function local(el, x, y) { var r = el.getBoundingClientRect(), k = r.width / (el.offsetWidth || 1); return { x: (x - r.left) / k, y: (y - r.top) / k, w: el.offsetWidth, h: el.offsetHeight }; }
    function lean(el, p) { var dx = clamp((p.x - p.w / 2) * .06, -5, 5), dy = clamp((p.y - p.h / 2) * .1, -4, 4); el.style.setProperty('--tg-lx', dx.toFixed(1) + 'px'); el.style.setProperty('--tg-ly', dy.toFixed(1) + 'px'); }
    function placeDrop(st, p, touch) { var lift = touch ? 14 : 0; st.pos.style.transform = 'translate(' + clamp(p.x, 0, p.w) + 'px,' + clamp(p.y - lift, 0, p.h) + 'px)'; }
    function press(el, p, touch) {
      var st = prep(el); held.set(el, st);
      if (mode === 'drop') {
        (st.anims || []).forEach(function (a) { a.cancel(); });
        el.style.setProperty('--tg-d', (touch ? 60 : 36) + 'px'); placeDrop(st, p, touch);
        st.anims = [M.animate(st.drop, [{ transform: 'scale(.3)' }, { transform: 'none' }], 'ink'), M.animate(st.drop, [{ opacity: 0 }, { opacity: 1 }], 'fast-effects')];
      }
      if (mode === 'pull') lean(el, p);
      el.setAttribute('data-tg-held', '');
    }
    function move(el, p, touch) {
      var st = el._tg; if (!st) return;
      if (mode === 'drop') placeDrop(st, p, touch);
      if (mode === 'pull') lean(el, p);
    }
    function release(el, p) {
      var st = held.get(el); if (!st) return; held.delete(el); el.removeAttribute('data-tg-held');
      if (mode === 'drop') {
        var d = parseFloat(el.style.getPropertyValue('--tg-d')) || 48, q = p || { x: el.offsetWidth / 2, y: el.offsetHeight / 2 };
        var far = Math.max(Math.hypot(q.x, q.y), Math.hypot(el.offsetWidth - q.x, q.y), Math.hypot(q.x, el.offsetHeight - q.y), Math.hypot(el.offsetWidth - q.x, el.offsetHeight - q.y));
        (st.anims || []).forEach(function (a) { a.cancel(); });
        /* the bead spreads to the element's edges on the ink spring and fades: the press, answered where it happened */
        st.anims = [M.animate(st.drop, [{ transform: 'none' }, { transform: 'scale(' + (2 * far / d).toFixed(2) + ')' }], 'ink'), M.animate(st.drop, [{ opacity: 1 }, { opacity: 0 }], 'effects', { delay: M.reduced() ? 0 : 60 })];
        Promise.all(st.anims.map(function (a) { return a.finished; })).then(function () { st.anims.forEach(function (a) { a.cancel(); }); st.anims = []; }, function () {});
      }
      if (mode === 'pull') { el.style.removeProperty('--tg-lx'); el.style.removeProperty('--tg-ly'); }
    }
    function target(e) { var t = e.target.closest && e.target.closest('[data-tg-t]'); return t && root.contains(t) ? t : null; }
    root.addEventListener('pointerdown', function (e) {
      var t = target(e); if (!t || e.button > 0) return;
      held.forEach(function (st, el) { release(el); });   /* one live glass at a time */
      if (hover) { hover.removeAttribute('data-tg-hover'); hover = null; }
      active = { id: e.pointerId, el: t, touch: e.pointerType !== 'mouse' };
      press(t, local(t, e.clientX, e.clientY), active.touch);
    });
    window.addEventListener('pointermove', function (e) {
      if (active && e.pointerId === active.id) return move(active.el, local(active.el, e.clientX, e.clientY), active.touch);
      if (mode !== 'pull' || e.pointerType !== 'mouse' || e.buttons) return;
      /* desktop: the plate leans toward the pointer while it rests on something */
      var t = root.contains(e.target) ? target(e) : null;
      if (t !== hover) { if (hover) { hover.removeAttribute('data-tg-hover'); hover.style.removeProperty('--tg-lx'); hover.style.removeProperty('--tg-ly'); } hover = t; if (t) { prep(t); t.setAttribute('data-tg-hover', ''); } }
      if (t) lean(t, local(t, e.clientX, e.clientY));
    });
    function end(e) { if (!active || e.pointerId !== active.id) return; var el = active.el; active = null; release(el, local(el, e.clientX, e.clientY)); }
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    return {
      hold: function (on) {
        root.querySelectorAll('[data-tg-t]').forEach(function (el) {
          if (on) { var p = { x: el.offsetWidth * .62, y: el.offsetHeight * .45, w: el.offsetWidth, h: el.offsetHeight }; press(el, p, true); }
          else release(el);
        });
      }
    };
  }
  function touchPreview(mode, notes) {
    var pv = document.createElement('div'); pv.className = 'tg tg-pv';
    lazy(pv, function () {
      var pair = document.createElement('div'); pair.className = 'tg-pair';
      ['light', 'dark'].forEach(function (theme) {
        var side = document.createElement('div'); side.className = 'tg-side';
        var label = (theme === 'light' ? 'Light' : 'Dark') + ', phone';
        side.innerHTML = '<div class="tg-side-head"><span class="tg-cap">' + label + '</span>' + holdButton('Hold, ' + label) + '</div>';
        var ph = document.createElement('div'); ph.className = 'tg-phone'; ph.setAttribute('data-theme', theme); ph.setAttribute('data-tg', mode);
        ph.innerHTML = phoneHTML(); var dev = document.createElement('div'); dev.className = 'tg-device'; dev.appendChild(ph); side.appendChild(dev); pair.appendChild(side);
        var eng = engine(ph, mode);
        side.addEventListener('s4-toggle', function (e) { eng.hold(e.detail.pressed); });
      });
      pv.appendChild(pair);
      var deskSide = document.createElement('div'); deskSide.className = 'tg-side'; deskSide.style.maxInlineSize = '1280px';
      deskSide.innerHTML = '<div class="tg-side-head"><span class="tg-cap">Desktop, with a mouse or trackpad (light, blue)</span>' + holdButton('Hold, desktop') + '</div>';
      var dk = document.createElement('div'); dk.className = 'tg-desk'; dk.setAttribute('data-theme', 'light'); dk.setAttribute('data-accent', 'blue'); dk.setAttribute('data-tg', mode);
      dk.innerHTML = deskHTML(); deskSide.appendChild(dk); pv.appendChild(deskSide);
      var de = engine(dk, mode); deskSide.addEventListener('s4-toggle', function (e) { de.hold(e.detail.pressed); });
      var so = document.createElement('div'); so.className = 'tg-solid'; so.setAttribute('data-glass', 'off'); so.setAttribute('data-tg', mode);
      so.innerHTML = '<span class="tg-cap">Solid (reduced transparency, high contrast, no blur): press these</span><div class="tg-acts-row"><button class="s4-button" data-variant="tonal" data-color="neutral" type="button" data-tg-t>Share</button><button class="s4-button" data-variant="filled" type="button" data-tg-t>Book Trip</button></div>';
      engine(so, mode); pv.appendChild(so);
      var n = document.createElement('p'); n.className = 'tg-note'; n.textContent = notes; pv.appendChild(n);
    });
    return pv;
  }
  var TOUCH = [
    { k: '1', mode: 'lift', title: 'Lift',
      desc: 'What you press rises 4px toward you (Emerge’s ink spring, back on the calm one) and its own fill turns into glass of its own color: 75% of its color, the blur, and the held line, so it lightens a little and shows what is under it. Over the picture the chips visibly frost what is behind them; the FAB, already glass, rises; on a flat card the row and the button show it by the rise, the line and the clearing fill, since there is nothing behind them to blur. Words never move apart from the element and never scale. Rule changes: glass on content while it is pressed (0004 keeps content solid; this says pressed content floats), and a press may move a control 4px.',
      notes: 'Reduced motion: no rise, the fill changes with the State fade. Reduced transparency or high contrast: no glass at all, it stays today’s press. Cost: one blur, on the pressed element only.' },
    { k: '2', mode: 'drop', title: 'Droplet',
      desc: 'A bead of clear glass forms where your finger lands (just above the fingertip, so it peeks out round it; under a pointer it is smaller and centered), blurs whatever is under it, the label included, and follows your finger inside the element. When you let go it spreads to the element’s edges on the ink spring and fades: the press answered where it happened, a glass version of the ripple. It always shows, because a label or an icon is always under it. Rule changes: glass over content and its words while pressed, and a clearer glass (35% of the element’s color) for a bead that holds no text; it replaces the state layer on press (0043’s no-halo rule is kept: nothing outside the element).',
      notes: 'Reduced motion: the bead appears and fades in place, no spread. Reduced transparency or high contrast: a plain 12% press layer, never a solid blob over the label. Cost: one small blur that moves with the finger; the heaviest of the three while dragging.' },
    { k: '3', mode: 'pull', title: 'Pull',
      desc: 'The element stays where it is; a plate of glass rises out from under it, 6px bigger on every side (its corners concentric with the element’s), and leans toward your finger or pointer, up to 5px. The element’s own fill gives way to the plate and its words stay crisp on top, so the blur shows in the plate’s rim, over the neighbours, the card’s edge and the picture. On a desktop the plate leans after the pointer as it rests on something, then grows out on press. Rule changes: glass under content while pressed, a press that reaches 6px outside the element (0043 says no hover halos; this is a press halo, and with a pointer a lean on hover), and a chip whose glass grows though the chip itself never changes size.',
      notes: 'Reduced motion: the plate appears in place, no lean or growth. Reduced transparency or high contrast: the plate is the element’s own solid fill, so only the lean shows; forced colors: nothing. Cost: one blur, a little bigger than the element.' }
  ];

  /* ================= Question 3 ================= */
  var WHERE = [
    { k: 'A', title: 'Everything You Can Press', desc: 'Buttons, chips, list rows, cards, the FAB, tabs, menu items, switches, sliders. One material everywhere you touch; the most consistent and the most glass on screen.' },
    { k: 'B', title: 'Only Big Targets', desc: 'The FAB, cards, list rows and the slider: things big enough for the glass to read. Small controls (chips, switches, icon buttons) keep today’s press.' },
    { k: 'C', title: 'Only What Moves With Your Finger', desc: 'The slider, the switch handle, drag handles, rows you swipe or reorder: glass means “you are holding this”. A plain tap keeps today’s press.' },
    { k: 'D', title: 'Nowhere', desc: 'Keep today’s fills and press layers everywhere; only question 1’s slider (if any) changes.' }
  ];

  /* ================= build the page ================= */
  var gs = document.getElementById('g-slider');
  SLIDERS.forEach(function (o) { gs.appendChild(S4Review.card({ pick: 'slider:' + o.k, letter: o.k, title: o.title, tag: o.k === 'D' ? 'Today' : o.k === 'E' ? 'New' : '', desc: o.desc, preview: o.opt === 'd' ? todayPreview() : sliderPreview(o.opt, o.degrade) })); });
  var gt = document.getElementById('g-touch');
  TOUCH.forEach(function (o) { gt.appendChild(S4Review.card({ pick: 'touch:' + o.k, letter: o.k, title: o.title, desc: o.desc, preview: touchPreview(o.mode, o.notes) })); });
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
