/* Color From a Picture, and Fit to the Box (explore/review-color-fit.html). A lab, not Orion: nothing in components/ uses this.
   Q1: four drawn pictures or the owner's own photo (read on this device, never sent) are scaled to 64px, a small median-cut
   quantizer finds the colors, and the chosen one goes through the normal seed path (S4.theme({ seed }, phone)), so every scheme
   is Orion's own and passes the same contrast. Q2: the same pieces in three boxes, laid out by the window (today), by their own
   box (container queries), and in panes you can resize (drag or keys). */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var ic = function (n) { return '<span class="s4-icon" data-icon="' + n + '"></span>'; };
  function icons(root) { root.querySelectorAll('.s4-icon[data-icon]').forEach(function (i) { S4.icon.set(i, i.getAttribute('data-icon')); }); }
  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- the pictures: drawn scenes (flat shapes, real colors, like a photo's pixels) ---------- */
  function svg(inner) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="320" height="200">' + inner + '</svg>'; }
  var PICS = [
    { name: 'Harbor at Sunset', svg: function () {
      var r = rnd(11), h = '', i;
      [['#2b3a6b', 0], ['#5b4a8f', 28], ['#c4607a', 56], ['#ee8a4e', 82], ['#f7b955', 104]].forEach(function (b, k, a) { h += '<rect y="' + b[1] + '" width="320" height="' + ((a[k + 1] ? a[k + 1][1] : 120) - b[1] + 1) + '" fill="' + b[0] + '"/>'; });
      h += '<circle cx="210" cy="116" r="30" fill="#fde7a0"/><path d="M0 118 L40 98 L84 112 L130 92 L176 116 L320 108 V126 H0Z" fill="#3a2f4b"/>';
      h += '<rect y="122" width="320" height="78" fill="#27406c"/>';
      for (i = 0; i < 8; i++) h += '<rect x="' + (190 + r() * 40 - i * 2).toFixed(0) + '" y="' + (128 + i * 8) + '" width="' + (40 - i * 3 + r() * 14).toFixed(0) + '" height="3" rx="1.5" fill="#f7b955"/>';
      [[60, 150, 1], [120, 168, .8], [264, 156, .9]].forEach(function (b) { h += '<g transform="translate(' + b[0] + ' ' + b[1] + ') scale(' + b[2] + ')"><path d="M0 0 L0 -40 L24 -8Z" fill="#1d1b2c"/><path d="M-12 2 H30 L22 14 H-4Z" fill="#1d1b2c"/></g>'; });
      h += '<rect x="0" y="176" width="320" height="24" fill="#1d1b2c"/>'; for (i = 0; i < 12; i++) h += '<rect x="' + (8 + i * 28) + '" y="164" width="5" height="16" fill="#1d1b2c"/>';
      return svg(h); } },
    { name: 'Forest Cabin', svg: function () {
      var r = rnd(23), h = '<rect width="320" height="200" fill="#d4ebe2"/><circle cx="256" cy="40" r="20" fill="#f4f1c9"/>', i;
      h += '<path d="M0 96 Q60 64 120 88 T240 80 L320 92 V140 H0Z" fill="#8cbca0"/><path d="M0 116 Q80 84 170 110 T320 104 V150 H0Z" fill="#5b9a6e"/>';
      for (i = 0; i < 22; i++) { var x = r() * 320, y = 100 + r() * 50, s = .7 + r() * .7; h += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' l' + (7 * s).toFixed(1) + ' ' + (22 * s).toFixed(1) + ' h' + (-14 * s).toFixed(1) + 'Z M' + x.toFixed(0) + ' ' + (y - 9 * s).toFixed(0) + ' l' + (6 * s).toFixed(1) + ' ' + (16 * s).toFixed(1) + ' h' + (-12 * s).toFixed(1) + 'Z" fill="#1f5d3b"/>'; }
      h += '<rect y="146" width="320" height="54" fill="#3b7a4a"/><path d="M0 170 Q80 156 160 172 T320 166 V200 H0Z" fill="#4f9a7f"/><path d="M0 182 Q90 170 170 184 T320 180 V200 H0Z" fill="#3e8aa0"/>';
      h += '<rect x="110" y="104" width="64" height="44" fill="#8a5a3c"/><path d="M102 106 L142 78 L182 106Z" fill="#5b3a29"/><rect x="124" y="116" width="14" height="14" fill="#ffd36e"/><rect x="148" y="122" width="16" height="26" fill="#4a2f22"/><rect x="156" y="70" width="8" height="18" fill="#5b3a29"/>';
      return svg(h); } },
    { name: 'Coral Reef', svg: function () {
      var r = rnd(37), h = '<rect width="320" height="200" fill="#0c4f8c"/><rect y="50" width="320" height="60" fill="#0f66a6"/><rect y="104" width="320" height="50" fill="#1688b6"/><rect y="150" width="320" height="50" fill="#e8d6a0"/>', i;
      for (i = 0; i < 14; i++) h += '<circle cx="' + (r() * 320).toFixed(0) + '" cy="' + (r() * 140).toFixed(0) + '" r="' + (2 + r() * 4).toFixed(1) + '" fill="#bfe6f5" opacity=".7"/>';
      [['#ff5c8a', 60], ['#ff8a3d', 130], ['#9b5de5', 210], ['#ff5c8a', 280]].forEach(function (c, k) { var x = c[1], base = 168 + (k % 2) * 6; h += '<path d="M' + (x - 16) + ' ' + base + ' q-4 -34 6 -48 q4 14 6 24 q4 -26 14 -34 q4 22 -2 58Z" fill="' + c[0] + '"/><circle cx="' + (x + 2) + '" cy="' + (base - 54) + '" r="4" fill="' + c[0] + '"/>'; });
      for (i = 0; i < 9; i++) { var gx = 20 + i * 36 + r() * 10; h += '<path d="M' + gx.toFixed(0) + ' 190 q-6 -20 0 -34 q8 -14 0 -30" fill="none" stroke="#2f9e5c" stroke-width="4" stroke-linecap="round"/>'; }
      [[96, 80, 1], [226, 64, .8], [170, 118, .7]].forEach(function (f) { h += '<g transform="translate(' + f[0] + ' ' + f[1] + ') scale(' + f[2] + ')"><ellipse rx="22" ry="12" fill="#ffd23f"/><path d="M20 0 L36 -12 V12Z" fill="#ffd23f"/><circle cx="-11" cy="-3" r="2.6" fill="#1b1b2f"/><path d="M-4 -12 q8 -6 14 0" fill="#ff8a3d"/></g>'; });
      return svg(h); } },
    { name: 'Lavender Field', svg: function () {
      var r = rnd(53), h = '<rect width="320" height="200" fill="#bcd7f1"/><circle cx="70" cy="42" r="20" fill="#fff3b0"/>', i, j;
      [[40, 36, 70], [190, 28, 80], [262, 52, 50]].forEach(function (c) { h += '<ellipse cx="' + c[0] + '" cy="' + (c[1] + 14) + '" rx="' + c[2] / 2 + '" ry="10" fill="#fff"/><ellipse cx="' + (c[0] + 22) + '" cy="' + (c[1] + 8) + '" rx="' + c[2] / 3 + '" ry="9" fill="#fff"/>'; });
      h += '<path d="M0 98 Q80 76 160 94 T320 88 V116 H0Z" fill="#8fb4a0"/><rect y="112" width="320" height="88" fill="#6fa05a"/>';
      h += '<rect x="226" y="82" width="46" height="32" fill="#f3e7d3"/><path d="M220 84 L249 62 L278 84Z" fill="#b5523b"/><rect x="242" y="96" width="14" height="18" fill="#7a5a3e"/>';
      for (i = 0; i < 7; i++) { var y1 = 120 + i * 11, w = 6 + i * 3.4, tone = ['#5d3a8c', '#7b4fb0', '#9a6fd1'][i % 3]; h += '<path d="M0 ' + (y1 + w).toFixed(0) + ' L320 ' + (y1 - 4).toFixed(0) + ' V' + (y1 + w - 2).toFixed(0) + ' L0 ' + (y1 + w * 2).toFixed(0) + 'Z" fill="' + tone + '"/>'; for (j = 0; j < 16; j++) h += '<rect x="' + (j * 20 + r() * 8).toFixed(0) + '" y="' + (y1 - 6 + r() * 4 + w / 2).toFixed(0) + '" width="3" height="' + (6 + w / 2).toFixed(0) + '" rx="1.5" fill="' + ['#8a5fc4', '#6a42a0', '#a982dc'][j % 3] + '"/>'; }
      return svg(h); } }
  ];
  PICS.forEach(function (p) { p.markup = p.svg(); p.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(p.markup); });

  /* ---------- the quantizer: median cut on a picture scaled to 64px, then near colors merged ---------- */
  var BOXES = 10, MERGE = 46;
  function toHex(c) { return '#' + c.map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join(''); }
  function chroma(c) { var mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]); return (mx - mn) / 255; }
  function light(c) { return (Math.max(c[0], c[1], c[2]) + Math.min(c[0], c[1], c[2])) / 510; }
  function hue(c) {
    var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), d = mx - Math.min(r, g, b); if (!d) return 0;
    var h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360;
  }
  function dist(a, b) { return Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2])); }
  function medianCut(px, k) {
    var boxes = [px];
    function span(b) { var mn = [255, 255, 255], mx = [0, 0, 0]; b.forEach(function (p) { for (var i = 0; i < 3; i++) { if (p[i] < mn[i]) mn[i] = p[i]; if (p[i] > mx[i]) mx[i] = p[i]; } }); var s = [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]], ch = s[0] >= s[1] && s[0] >= s[2] ? 0 : s[1] >= s[2] ? 1 : 2; return { v: s[ch], ch: ch }; }
    while (boxes.length < k) {
      var bi = -1, best = 0;
      boxes.forEach(function (b, i) { if (b.length < 2) return; var s = span(b), score = s.v * Math.sqrt(b.length); if (score > best) { best = score; bi = i; } });
      if (bi < 0) break;
      var b = boxes[bi], ch = span(b).ch; b.sort(function (x, y) { return x[ch] - y[ch]; });
      var m = b.length >> 1; boxes.splice(bi, 1, b.slice(0, m), b.slice(m));
    }
    return boxes.map(function (b) { var s = [0, 0, 0]; b.forEach(function (p) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; }); return { rgb: [s[0] / b.length, s[1] / b.length, s[2] / b.length], n: b.length }; });
  }
  /* analyse(imageData) -> { groups (by share, largest first), colorful, main, suggest[3] } */
  function analyse(data, total) {
    var px = [], i; for (i = 0; i < data.length; i += 4) if (data[i + 3] > 127) px.push([data[i], data[i + 1], data[i + 2]]);
    if (!px.length) return null;
    var groups = [];
    medianCut(px, BOXES).sort(function (a, b) { return b.n - a.n; }).forEach(function (bx) {
      var g = groups.filter(function (x) { return dist(x.rgb, bx.rgb) < MERGE; })[0];
      if (g) { var t = g.n + bx.n; g.rgb = [0, 1, 2].map(function (k) { return (g.rgb[k] * g.n + bx.rgb[k] * bx.n) / t; }); g.n = t; } else groups.push({ rgb: bx.rgb.slice(), n: bx.n });
    });
    groups.forEach(function (g) { g.share = g.n / px.length; g.c = chroma(g.rgb); g.l = light(g.rgb); g.hue = hue(g.rgb); g.hex = toHex(g.rgb); });
    groups.sort(function (a, b) { return b.n - a.n; });
    var usable = groups.filter(function (g) { return g.share >= 0.012 && g.l > 0.14 && g.l < 0.9; }); if (!usable.length) usable = groups;
    var score = function (g) { return g.c * Math.pow(g.share, 0.25); };
    var colorful = usable.slice().sort(function (a, b) { return score(b) - score(a); })[0];
    var mains = groups.filter(function (g) { return g.l > 0.06 && g.l < 0.97; }); var main = (mains.length ? mains : groups)[0];
    var ranked = usable.filter(function (g) { return g.c > 0.1; }).sort(function (a, b) { return (score(b) + b.share * .6) - (score(a) + a.share * .6); }), pick = [];
    function hueGap(a, b) { var d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); }
    ranked.forEach(function (g) { if (pick.length < 3 && pick.every(function (p) { return hueGap(p.hue, g.hue) > 28; })) pick.push(g); });
    groups.forEach(function (g) { if (pick.length < 3 && pick.indexOf(g) < 0 && pick.every(function (p) { return dist(p.rgb, g.rgb) > 30; })) pick.push(g); });
    return { groups: groups, colorful: colorful, main: main, suggest: pick };
  }
  function sample(img) {
    var w = img.naturalWidth || img.width || 320, h = img.naturalHeight || img.height || 200, k = 64 / Math.max(w, h), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
    var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; var cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0, cw, ch); return analyse(cx.getImageData(0, 0, cw, ch).data);
  }

  /* ---------- contrast read-out (just a proof of what the seed path gave) ---------- */
  function parse(c) {
    var m = /^rgba?\(([^)]+)\)/.exec(c); if (m) { var p = m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat); return p.length > 3 && p[3] < 1 ? null : p.slice(0, 3); }
    m = /^color\(srgb ([^)]+)\)/.exec(c); if (m) { var q = m[1].split(/[ \/]+/).map(parseFloat); return q.length > 3 && q[3] < 1 ? null : q.slice(0, 3).map(function (v) { return v * 255; }); }
    return null;
  }
  function lum(c) { var a = c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }

  /* ================= Q1 ================= */
  var state = { pic: 0, img: null, result: null, aSeed: null, custom: null, d: 0, own: null };
  var phones = [];   /* { phone, kind: 'A'|'B'|'C'|'D', note } */

  function tripImg(i) { return '<img class="cf-trip-pic" alt="" src="' + PICS[i == null ? state.pic : i].src + '">'; }
  function phoneHTML() {
    return '<header class="s4-top-app-bar"><div class="s4-app-bar-title-group"><h3 class="s4-app-bar-title">Trips</h3></div><div class="s4-app-bar-actions"><button class="s4-icon-button" type="button" aria-label="Search">' + ic('search') + '</button></div></header>' +
      '<div class="cf-scroll"><div class="cf-trip">' + '<span class="cf-thumb">' + tripImg() + '</span><span class="cf-trip-text"><b>Weekend Away</b><small>Three days, from the photo you picked</small></span></div>' +
      '<div class="cf-chips"><button class="s4-chip" data-type="filter" type="button" aria-pressed="true">Hiking</button><button class="s4-chip" data-type="filter" type="button" aria-pressed="false">Museums</button><button class="s4-chip" data-type="filter" type="button" aria-pressed="false">Food</button></div>' +
      '<label class="cf-row"><span class="cf-row-text"><b>Trip Alerts</b><small>Gate changes and delays</small></span><span class="s4-switch"><input type="checkbox" role="switch" checked aria-label="Trip alerts"><span class="s4-switch-track"><span class="s4-switch-handle"></span></span></span></label>' +
      '<button class="s4-button" data-variant="filled" type="button">Book This Trip</button></div>';
  }
  function makePair(kind) {
    var pair = el('div', 'cf-pair'), out = [];
    [['light', 'Light'], ['dark', 'Dark']].forEach(function (m) {
      var side = el('div', 'cf-side', '<span class="cf-cap">' + m[1] + '</span>'), dev = el('div', 'cf-device'), ph = el('div', 'cf-phone'), proof = el('p', 'cf-proof');
      ph.setAttribute('data-theme', m[0]); ph.innerHTML = phoneHTML(); dev.appendChild(ph); side.appendChild(dev); side.appendChild(proof); pair.appendChild(side);
      out.push({ phone: ph, proof: proof, kind: kind });
    });
    phones.push.apply(phones, out); return pair;
  }
  function seedFor(kind) {
    var r = state.result;
    if (kind === 'A') return state.aSeed;
    if (!r) return null;
    if (kind === 'B') return r.colorful.hex;
    if (kind === 'C') return r.main.hex;
    return (r.suggest[state.d] || r.suggest[0] || r.colorful).hex;
  }
  var timer = 0;
  function applyTheme(p) {
    var seed = seedFor(p.kind), ph = p.phone;
    if (seed) S4.theme({ seed: seed }, ph); else ph.removeAttribute('data-accent');
    ph.querySelectorAll('.cf-trip-pic').forEach(function (i) { i.src = PICS[state.pic] && !state.own ? PICS[state.pic].src : state.own; });
  }
  function proofs() {
    phones.forEach(function (p) {
      var b = p.phone.querySelector('.s4-button[data-variant="filled"]'); if (!b) return;
      var cs = getComputedStyle(b), bg = parse(cs.backgroundColor), fg = parse(cs.color), t = 'Button text on its fill: ';
      p.proof.textContent = bg && fg ? t + ratio(bg, fg).toFixed(1) + ' to 1 (needs 4.5)' : '';
    });
  }
  function renderQ1() {
    phones.forEach(applyTheme);
    clearTimeout(timer); timer = setTimeout(proofs, 700);   /* the scheme's CSS arrives a moment after the seed is set */
    document.querySelectorAll('[data-cf-seed]').forEach(function (n) { var k = n.dataset.cfSeed, s = seedFor(k); n.style.setProperty('--cf-sw', s || 'transparent'); var t = n.querySelector('.cf-hex'); if (t) t.textContent = s ? s : 'No Seed (Monochrome)'; });
    var sug = $('#cf-sug'); if (sug && state.result) {
      sug.querySelectorAll('button').forEach(function (b, i) { var g = state.result.suggest[i]; b.hidden = !g; if (g) { b.style.setProperty('--cf-sw', g.hex); b.querySelector('.cf-hex').textContent = g.hex; b.setAttribute('aria-pressed', i === state.d); b.setAttribute('aria-label', 'Suggestion ' + (i + 1) + ', ' + g.hex); } });
    }
    var bar = $('#cf-pal'); if (bar && state.result) {
      bar.innerHTML = state.result.groups.map(function (g) { return '<i style="--cf-sw:' + g.hex + ';flex:' + Math.max(g.share * 100, 2).toFixed(1) + '" title="' + g.hex + ' · ' + Math.round(g.share * 100) + '%"></i>'; }).join('');
    }
    var st = $('#cf-status'); if (st && state.result) st.textContent = 'Found ' + state.result.groups.length + ' colors: most colorful ' + state.result.colorful.hex + ', main ' + state.result.main.hex + '.';
  }
  function load(src, done) { var im = new Image(); im.onload = function () { done(im); }; im.onerror = function () { var st = $('#cf-status'); if (st) st.textContent = 'That picture could not be read. Try another.'; }; im.src = src; }
  function choose(i) {
    state.pic = i; state.own = null; state.d = 0;
    document.querySelectorAll('#cf-pics [data-pic]').forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.pic === i); });
    $('#cf-own-btn').setAttribute('aria-pressed', 'false');
    load(PICS[i].src, function (im) { state.result = sample(im); renderQ1(); });
  }
  function chooseFile(f) {
    if (!f) return; var url = URL.createObjectURL(f);   /* read in this tab only: nothing leaves the device */
    load(url, function (im) {
      state.result = sample(im); state.own = url; state.d = 0;
      var cv = document.createElement('canvas'), k = 160 / Math.max(im.naturalWidth, im.naturalHeight); cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); state.own = cv.toDataURL('image/jpeg', .85); URL.revokeObjectURL(url);
      document.querySelectorAll('#cf-pics [data-pic]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      $('#cf-own-btn').setAttribute('aria-pressed', 'true'); $('#cf-own-img').src = state.own; $('#cf-own-btn').classList.add('has-img');
      renderQ1();
    });
  }
  function swatchBlock(kind, label) { return '<div class="cf-seed" data-cf-seed="' + kind + '"><i class="cf-sw"></i><span><small>' + label + '</small><b class="cf-hex"></b></span></div>'; }
  function toolsHTML() {
    return '<div class="cf-tools"><div class="cf-tools-head"><b>Pick a Picture</b><small>Your own photo is read on this device and never sent anywhere.</small></div>' +
      '<div class="cf-pics" id="cf-pics" role="group" aria-label="Pictures">' + PICS.map(function (p, i) { return '<button class="cf-pic-btn" type="button" data-pic="' + i + '" aria-pressed="' + (i === 0) + '" aria-label="' + p.name + '"><img alt="" src="' + p.src + '"></button>'; }).join('') +
      '<button class="cf-pic-btn cf-own" id="cf-own-btn" type="button" aria-pressed="false" aria-label="Upload your own photo"><img id="cf-own-img" alt="">' + ic('add') + '<span>Your Photo</span></button></div>' +
      '<input id="cf-file" type="file" accept="image/*" hidden><div class="cf-palbox"><span class="cf-cap">Colors Found</span><div class="cf-pal" id="cf-pal"></div></div><p class="cf-status" id="cf-status" aria-live="polite"></p></div>';
  }
  var CONTRAST = 'Goes through the normal seed path, S4.theme({ seed }): Orion makes every role itself, so contrast is the same as for any accent (216 accent schemes are proven in the checks).';

  function optionPreview(kind) {
    var pv = el('div', 'cf-pv'), ctl = el('div', 'cf-ctl');
    if (kind === 'A') {
      ctl.innerHTML = '<div class="s4-text-field cf-hexfield"><input id="cf-hex" type="text" inputmode="text" autocomplete="off" spellcheck="false" placeholder="#0b57d0" aria-describedby="cf-hex-s"><label for="cf-hex">Type a Color</label><div class="s4-text-field-supporting" id="cf-hex-s">Six digits, like #0b57d0. Or pick one below.</div></div>' +
        '<div class="cf-accents" role="group" aria-label="Accents">' + Object.keys(S4.theme.accents).map(function (n) { return '<button type="button" class="cf-acc" data-acc="' + n + '" style="--cf-sw:' + S4.theme.accents[n] + '" aria-pressed="' + (n === 'mono') + '" aria-label="' + n + '"></button>'; }).join('') + '</div>';
    } else if (kind === 'D') {
      ctl.innerHTML = '<div class="cf-sug" id="cf-sug" role="group" aria-label="Three suggestions">' + [0, 1, 2].map(function (i) { return '<button type="button" class="cf-sugbtn" data-d="' + i + '" aria-pressed="' + (i === 0) + '"><i class="cf-sw"></i><span><small>Suggestion ' + (i + 1) + '</small><b class="cf-hex"></b></span></button>'; }).join('') + '</div>';
    } else ctl.innerHTML = swatchBlock(kind, kind === 'B' ? 'Most Colorful' : 'Main Color');
    pv.appendChild(ctl); pv.appendChild(makePair(kind));
    pv.appendChild(el('p', 'cf-note', CONTRAST)); return pv;
  }
  function buildQ1() {
    var host = $('#g-color'); host.parentNode.insertBefore(el('div', 'cf-tools-wrap', toolsHTML()), host);
    /* [letter shown, internal kind, title, note, recommended]: the recommended option is A, shown first (owner, 2026-12-15) */
    var opts = [['A', 'D', 'Three Suggestions to Pick From', 'Three different colors from the picture; tap one to see it.', true], ['B', 'A', 'Today', 'Type a color or pick an accent. The picture plays no part.'], ['C', 'B', 'The Most Colorful Color in the Picture', 'Orion picks the strongest color that covers a fair part of the picture.'], ['D', 'C', 'The Picture’s Main Color', 'The color most of the picture is, even when it is calm.']];
    opts.forEach(function (o) { host.appendChild(S4Review.card({ pick: 'color:' + o[0], letter: o[0], title: o[2], desc: o[3], recommended: !!o[4], preview: optionPreview(o[1]) })); });
    S4.init(document.querySelector('.lab')); icons(document.querySelector('.lab'));
    document.querySelectorAll('#cf-pics [data-pic]').forEach(function (b) { b.addEventListener('click', function () { choose(+b.dataset.pic); }); });
    $('#cf-own-btn').addEventListener('click', function () { $('#cf-file').click(); });
    $('#cf-file').addEventListener('change', function (e) { chooseFile(e.target.files && e.target.files[0]); });
    document.querySelectorAll('.cf-acc').forEach(function (b) { b.addEventListener('click', function () {
      var n = b.dataset.acc; state.aSeed = n === 'mono' ? null : S4.theme.accents[n]; $('#cf-hex').value = n === 'mono' ? '' : state.aSeed;
      document.querySelectorAll('.cf-acc').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); renderQ1(); }); });
    $('#cf-hex').addEventListener('input', function (e) {
      var v = e.target.value.trim(); if (v && v[0] !== '#') v = '#' + v; var ok = /^#[0-9a-f]{6}$/i.test(v), f = e.target.closest('.s4-text-field');
      e.target.setAttribute('aria-invalid', v && !ok ? 'true' : 'false');
      if (ok) { state.aSeed = v.toLowerCase(); document.querySelectorAll('.cf-acc').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); renderQ1(); }
    });
    document.querySelectorAll('.cf-sugbtn').forEach(function (b) { b.addEventListener('click', function () { state.d = +b.dataset.d; renderQ1(); }); });
    choose(0);
  }

  /* ================= Q2 ================= */
  var SPARK = '<svg class="cf-spark" viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="cf-spark-fill" d="M0 40 L0 28 L15 24 L30 30 L46 16 L62 20 L78 10 L96 14 L120 4 V40Z"/><path class="cf-spark-line" d="M0 28 L15 24 L30 30 L46 16 L62 20 L78 10 L96 14 L120 4" fill="none"/></svg>';
  function paneHTML(name, w) {
    return '<section class="cf-pane" data-w="' + w + '" aria-label="' + name + '"><div class="cf-pane-in"><div class="cf-pane-head"><b>' + name + '</b><span class="cf-w s4-status" data-live>' + w + '</span></div>' +
      '<article class="cf-item"><span class="cf-pic"><img alt="" src="' + PICS[0].src + '"></span><div class="cf-text"><h4>Harbor at Sunset</h4><p class="cf-meta">3 days · 14 km</p><p class="cf-desc">Walk the old docks at golden hour, then take the late ferry across. Booking closes on Friday.</p><button class="s4-button" data-variant="tonal" data-size="s" type="button">Open</button></div></article>' +
      '<div class="cf-stat"><div class="cf-stat-text"><span class="cf-stat-label">Steps Today</span><b class="cf-stat-value">8,420</b><span class="cf-stat-delta">12% more than yesterday</span></div>' + SPARK + '</div></div></section>';
  }
  function liveWidths(root) {
    if (!window.ResizeObserver) return;
    var ro = new ResizeObserver(function (es) { es.forEach(function (e) { var w = e.target.querySelector('[data-live]'); if (w) w.textContent = Math.round(e.contentRect.width) + ' wide'; }); });
    root.querySelectorAll('.cf-pane').forEach(function (p) { ro.observe(p); });
  }
  function previewQ2(fit) {
    var pv = el('div', 'cf-pv cf-q2'); pv.setAttribute('data-fit', fit); pv.setAttribute('data-win', matchMedia('(min-width: 840px)').matches ? 'wide' : 'narrow'); pv._win = true;
    var stage = el('div', 'cf-stage'), frame = el('div', 'cf-frame');
    if (fit === 'c') {
      frame.classList.add('cf-split'); frame.style.setProperty('--cf-left', '320px');
      frame.innerHTML = paneHTML('Left Pane', 320) + '<div class="cf-grip" role="separator" aria-orientation="vertical" tabindex="0" aria-label="Resize the panes" aria-valuemin="200" aria-valuemax="680" aria-valuenow="320"><i></i></div>' + paneHTML('Right Pane', 560);
      grip(frame);
    } else frame.innerHTML = paneHTML('Side Pane', 280) + paneHTML('Medium Pane', 480) + paneHTML('Main Area', 800);
    frame.querySelectorAll('.cf-pane').forEach(function (p) { if (fit !== 'c') p.style.setProperty('--cf-w', p.dataset.w + 'px'); });
    stage.appendChild(frame); pv.appendChild(stage);
    pv.appendChild(el('p', 'cf-note', fit === 'a' ? 'The layout follows the window, so every piece takes the desktop layout in a wide window, even in the narrow pane.' : fit === 'b' ? 'Each pane tells its pieces how wide it is: under 400 the card stacks and the sparkline goes; from 400 they sit side by side; from 640 the card gains a line of text.' : 'Drag the grip between the panes, or focus it and use the arrow keys (Shift for bigger steps, Home and End for the limits). Both panes adapt as they change.'));
    liveWidths(pv); return pv;
  }
  function grip(frame) {
    var g = frame.querySelector('.cf-grip'), MIN = 200, total = 880;
    function max() { return frame.getBoundingClientRect().width - MIN - 24; }
    function set(w) { var m = Math.max(MIN, max()); w = clamp(Math.round(w), MIN, m); frame.style.setProperty('--cf-left', w + 'px'); g.setAttribute('aria-valuenow', w); g.setAttribute('aria-valuemax', Math.round(m)); g.setAttribute('aria-valuetext', w + ' wide'); return w; }
    var dragging = false, x0 = 0, w0 = 0, rtl = function () { return getComputedStyle(frame).direction === 'rtl'; };
    g.addEventListener('pointerdown', function (e) { dragging = true; x0 = e.clientX; w0 = frame.querySelector('.cf-pane').getBoundingClientRect().width; g.setPointerCapture(e.pointerId); g.setAttribute('data-drag', ''); e.preventDefault(); });
    g.addEventListener('pointermove', function (e) { if (dragging) set(w0 + (e.clientX - x0) * (rtl() ? -1 : 1)); });
    ['pointerup', 'pointercancel'].forEach(function (t) { g.addEventListener(t, function () { dragging = false; g.removeAttribute('data-drag'); }); });
    g.addEventListener('keydown', function (e) {
      var cur = frame.querySelector('.cf-pane').getBoundingClientRect().width, step = e.shiftKey ? 64 : 16, dir = rtl() ? -1 : 1, w;
      if (e.key === 'ArrowRight') w = cur + step * dir; else if (e.key === 'ArrowLeft') w = cur - step * dir; else if (e.key === 'Home') w = MIN; else if (e.key === 'End') w = max(); else return;
      e.preventDefault(); set(w);
    });
    if (window.ResizeObserver) new ResizeObserver(function () { set(frame.querySelector('.cf-pane').getBoundingClientRect().width); }).observe(frame);
  }
  function buildQ2() {
    var host = $('#g-fit'), tools = el('div', 'cf-tools cf-tools-win', '<div class="cf-tools-head"><b>Pretend the Window Is</b><small>Only Today follows the window. The other two follow their own box.</small></div><button class="s4-button" id="cf-win" data-variant="tonal" data-color="neutral" type="button" aria-pressed="false"><span class="s4-button-label"></span></button>');
    host.parentNode.insertBefore(tools, host);
    var opts = [['A', 'b', 'Each Piece Fits Its Own Box', 'Container queries: a card stacks its picture above the text when narrow and puts it beside the text when wider; the stat tile drops its sparkline when narrow.', true], ['B', 'a', 'Today', 'The layout follows the window width.'], ['C', 'c', 'As A, With Panes You Can Resize', 'The same, and a grip between two panes you can drag or move with the arrow keys.']];
    opts.forEach(function (o) { host.appendChild(S4Review.card({ pick: 'fit:' + o[0], letter: o[0], title: o[2], desc: o[3], recommended: !!o[4], preview: previewQ2(o[1]) })); });
    var b = $('#cf-win'), wide = matchMedia('(min-width: 840px)').matches;
    function sync(txt) { var l = b.querySelector('.s4-button-label'); if (txt) S4.transition.swap(l, wide ? 'Desktop Window' : 'Phone Window'); else l.textContent = wide ? 'Desktop Window' : 'Phone Window'; document.querySelectorAll('.cf-q2[data-fit="a"]').forEach(function (p) { p.setAttribute('data-win', wide ? 'wide' : 'narrow'); }); b.setAttribute('aria-pressed', wide); }
    sync(false); b.addEventListener('click', function () { wide = !wide; sync(true); });
    S4.init(host.closest('.lab-sec')); icons(host.closest('.lab-sec'));
  }

  function start() {
    buildQ1(); buildQ2(); S4Review.page('color-fit');
    /* the last section's notes are the page's notes: saved and copied with the answers */
    var more = document.getElementById('cf-more'), note = document.getElementById('rv-note');
    if (more && note) {
      more.value = note.value;
      more.addEventListener('input', function () { note.value = more.value; note.dispatchEvent(new Event('input')); });
      note.addEventListener('input', function (e) { if (e.isTrusted) more.value = note.value; });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
