/* Glass Places lab (explore/review-glass-places.html): one place per question, each shown as the real element in a phone
   over real busy content, light and dark. A lab, not Orion: nothing in components/ uses this. Every glass surface is Orion's
   own (class s4-glass through the glass tokens); the one exception is the held switch knob, whose numbers are set in
   glass-places.css and stated on its card. Glass never grows: every glass piece has one fixed size. */
(function () {
  'use strict';
  var uid = 0;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var ic = function (n) { return '<span class="s4-icon" data-icon="' + n + '"></span>'; };
  function icons(root) { root.querySelectorAll('.s4-icon[data-icon]').forEach(function (i) { S4.icon.set(i, i.getAttribute('data-icon')); }); }
  /* a Preview is built only when it comes near the screen: the blur costs nothing until then */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); e.target._build(); } }); }, { rootMargin: '900px 0px' }) : null;
  function lazy(el, build) { var done = false; el._build = function () { if (done) return; done = true; build(); S4.init(el); icons(el); }; if (io) io.observe(el); else el._build(); }

  /* ---------- the pictures: drawings that stand in for photos (fixed chart hues, so they read the same in every accent) ---------- */
  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function scene(v, cls) {
    var r = rnd(7 + v * 13), h = '<svg class="gp-scene' + (cls ? ' ' + cls : '') + '" data-v="' + v + '" viewBox="0 0 360 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect class="s-sky" width="360" height="220"/>', i, x, y;
    if (v === 0) {   /* mountains over a lake */
      h += '<circle class="s-sun" cx="272" cy="52" r="22"/><path class="s-far" d="M0 120 L46 70 L84 104 L140 40 L206 112 L262 74 L320 108 L360 90 V150 H0Z"/><path class="s-snow" d="M140 40 L120 64 L134 60 L142 70 L152 58 L160 64Z M46 70 L34 84 L46 82 L54 90 L60 80Z"/>';
      h += '<path class="s-mid" d="M0 140 Q60 108 130 132 T270 124 L360 134 V170 H0Z"/>';
      for (i = 0; i < 26; i++) { x = 6 + i * 14 + r() * 6; y = 150 + r() * 10; h += '<path class="s-tree" d="M' + x.toFixed(1) + ' ' + (y + 12).toFixed(1) + ' l5 -16 l5 16z"/>'; }
      h += '<rect class="s-water" y="168" width="360" height="52"/>';
      for (i = 0; i < 9; i++) h += '<rect class="s-ripple" x="' + (r() * 280).toFixed(0) + '" y="' + (172 + i * 5.2).toFixed(1) + '" width="' + (30 + r() * 70).toFixed(0) + '" height="1.6" rx=".8"/>';
    } else if (v === 1) {   /* a city at dusk */
      h += '<circle class="s-sun" cx="70" cy="60" r="18"/>';
      for (i = 0; i < 14; i++) { var w = 18 + r() * 20, ht = 50 + r() * 100; x = i * 26 - 4; y = 220 - ht; h += '<rect class="s-bld s-b' + (i % 3) + '" x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" width="' + w.toFixed(0) + '" height="' + ht.toFixed(0) + '"/>';
        for (var wy = y + 8; wy < 212; wy += 11) for (var wx = x + 4; wx < x + w - 5; wx += 8) if (r() > .35) h += '<rect class="s-win" x="' + wx.toFixed(0) + '" y="' + wy.toFixed(0) + '" width="4" height="6" rx="1"/>'; }
    } else if (v === 2) {   /* a coast with boats */
      h += '<circle class="s-sun" cx="90" cy="56" r="26"/><rect class="s-water" y="104" width="360" height="116"/>';
      for (i = 0; i < 16; i++) h += '<path class="s-wave" d="M' + (r() * 330).toFixed(0) + ' ' + (112 + i * 7) + ' q8 -5 16 0 t16 0 t16 0" fill="none" stroke-width="2" stroke-linecap="round"/>';
      h += '<path class="s-far" d="M250 104 L290 60 L326 84 L360 56 V130 H250Z"/><path class="s-near" d="M0 220 L0 176 Q60 160 120 190 T220 200 V220Z"/>';
      [[150, 130, 1], [230, 150, .8], [60, 148, .7]].forEach(function (b) { h += '<g transform="translate(' + b[0] + ' ' + b[1] + ') scale(' + b[2] + ')"><path class="s-sail" d="M0 0 L0 -34 L22 -6Z"/><path class="s-hull" d="M-10 2 H28 L20 12 H-4Z"/></g>'; });
    } else {   /* farmland and a barn */
      h += '<circle class="s-sun" cx="300" cy="46" r="20"/><path class="s-far" d="M0 100 Q90 70 190 96 T360 90 V130 H0Z"/><path class="s-mid" d="M0 126 Q120 100 240 124 T360 118 V220 H0Z"/>';
      for (i = 0; i < 12; i++) h += '<path class="s-row" d="M' + (-20 + i * 36) + ' 220 L' + (150 + i * 4) + ' 128" fill="none" stroke-width="3"/>';
      h += '<rect class="s-barn" x="228" y="112" width="44" height="30"/><path class="s-roof" d="M222 112 L250 92 L278 112Z"/><rect class="s-door" x="242" y="124" width="16" height="18"/>';
      for (i = 0; i < 7; i++) { x = 20 + r() * 150; y = 134 + r() * 40; h += '<circle class="s-bush" cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + (6 + r() * 8).toFixed(0) + '"/>'; }
    }
    return h + '</svg>';
  }
  /* a map: water, parks, blocks, roads, labels and pins */
  function mapSVG() {
    var r = rnd(99), h = '<svg class="gp-map" viewBox="0 0 390 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect class="m-land" width="390" height="640"/>', i, j;
    for (i = 0; i < 9; i++) for (j = 0; j < 13; j++) h += '<rect class="m-block" x="' + (i * 46 + 6 + r() * 4).toFixed(0) + '" y="' + (j * 50 + 6 + r() * 4).toFixed(0) + '" width="' + (28 + r() * 10).toFixed(0) + '" height="' + (30 + r() * 10).toFixed(0) + '" rx="3"/>';
    h += '<path class="m-water" d="M-10 420 C60 380 110 470 190 440 S320 360 400 400 V520 C320 480 250 540 180 520 S40 470 -10 520Z"/>';
    h += '<rect class="m-park" x="236" y="70" width="120" height="96" rx="14"/><rect class="m-park" x="14" y="180" width="86" height="70" rx="12"/><rect class="m-park" x="120" y="560" width="150" height="64" rx="14"/>';
    for (i = 0; i < 10; i++) h += '<circle class="m-tree" cx="' + (250 + r() * 94).toFixed(0) + '" cy="' + (82 + r() * 70).toFixed(0) + '" r="4"/>';
    h += '<path class="m-road m-major" d="M-10 120 L400 150 M60 -10 L130 650 M-10 330 L400 300 M300 -10 L260 650" fill="none"/>';
    h += '<path class="m-road m-minor" d="M-10 60 L400 40 M-10 250 L400 230 M200 -10 L180 650 M340 -10 L350 650 M-10 580 L400 560 M-10 200 L400 210" fill="none"/>';
    h += '<path class="m-route" d="M70 600 L130 480 L186 300 L262 240 L300 140" fill="none"/>';
    [['Old Town', 150, 98], ['Harbor', 210, 452], ['Riverside', 246, 126], ['Market St', 80, 316], ['Central', 232, 280], ['Elm Park', 30, 218], ['Station', 296, 208]].forEach(function (l) { h += '<text class="m-label" x="' + l[1] + '" y="' + l[2] + '">' + l[0] + '</text>'; });
    [[130, 482], [262, 240], [300, 140], [186, 300], [70, 598]].forEach(function (p, k) { h += '<g transform="translate(' + p[0] + ' ' + p[1] + ')"><path class="m-pin' + (k === 0 ? ' m-pin-on' : '') + '" d="M0 0 C-10 -14 -12 -20 -12 -26 a12 12 0 0 1 24 0 c0 6 -2 12 -12 26Z"/><circle class="m-dot" cy="-26" r="4.5"/></g>'; });
    return h + '</svg>';
  }

  /* ---------- the frames: one phone per theme, 390 wide, with a Hold button where a touch has to be kept lifted ---------- */
  function holdButton(label) { return '<button class="s4-button" data-variant="text" data-color="neutral" data-size="s" type="button" aria-pressed="true" data-hold aria-label="' + label + '"><span class="s4-button-label">Let Go</span></button>'; }
  /* pair(spec): spec.body(theme, i) -> html for inside the phone; spec.wire(phone, held) after it is in the page;
     spec.hold: a Hold button, on at first. Returns the Preview element for S4Review.card. */
  function pair(spec) {
    var pv = document.createElement('div'); pv.className = 'gp gp-pv';
    lazy(pv, function () {
      var row = document.createElement('div'); row.className = 'gp-pair';
      [['light', 'Light'], ['dark', 'Dark']].forEach(function (m, i) {
        var side = document.createElement('div'); side.className = 'gp-side';
        side.innerHTML = '<div class="gp-side-head"><span class="gp-cap">' + m[1] + '</span>' + (spec.hold ? holdButton('Hold, ' + m[1]) : '') + '</div>';
        var dev = document.createElement('div'); dev.className = 'gp-device';
        var ph = document.createElement('div'); ph.className = 'gp-phone'; ph.setAttribute('data-theme', m[0]); ph.style.setProperty('--gp-h', (spec.height || 640) + 'px');
        if (spec.hold) ph.setAttribute('data-held', '');
        ph.innerHTML = spec.body(m[0], i); dev.appendChild(ph); side.appendChild(dev); row.appendChild(side);
        var b = side.querySelector('[data-hold]');
        if (b) b.addEventListener('click', function () {
          var on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); S4.transition.swap(b.querySelector('.s4-button-label'), on ? 'Let Go' : 'Hold');
          ph.toggleAttribute('data-held', on); if (spec.onHold) spec.onHold(ph, on);
        });
      });
      pv.appendChild(row);
      S4.init(pv); icons(pv);
      pv.querySelectorAll('.gp-phone').forEach(function (ph) { if (spec.wire) spec.wire(ph); if (spec.onHold) spec.onHold(ph, true); });
      if (spec.note) { var n = document.createElement('p'); n.className = 'gp-note'; n.textContent = spec.note; pv.appendChild(n); }
    });
    return pv;
  }
  var TOP = function (title, actions) { return '<header class="s4-top-app-bar"><div class="s4-app-bar-title-group"><h3 class="s4-app-bar-title">' + title + '</h3></div><div class="s4-app-bar-actions">' + (actions || '') + '</div></header>'; };
  var IB = function (n, label, extra) { return '<button class="s4-icon-button" type="button" aria-label="' + label + '"' + (extra || '') + '>' + ic(n) + '</button>'; };

  /* ================= 1. The switch knob while held ================= */
  function switchRow(icon, title, sub, on, held, b) {
    var id = 'gp-sw' + (++uid);
    return '<li class="gp-row"><span class="gp-row-ic">' + ic(icon) + '</span><span class="gp-row-text"><b>' + title + '</b><small>' + sub + '</small></span>' +
      '<label class="s4-switch" aria-label="' + title + '"' + (held ? ' data-held' : '') + '><input type="checkbox" role="switch" id="' + id + '"' + (on ? ' checked' : '') + '><span class="s4-switch-track">' +
      (b ? '<i class="gp-mk gp-mk-bar"></i><i class="gp-mk gp-mk-ring"></i>' : '') + '<span class="s4-switch-handle"' + (b ? ' data-glass-scope="self"' : '') + '></span></span></label></li>';
  }
  function knobSync(label) { var h = label.querySelector('.s4-switch-handle'); if (h && h.hasAttribute('data-glass-scope')) h.classList.toggle('s4-glass', label.hasAttribute('data-held') || !!label._p); }
  function knobPhone(b) {
    return function () {
      return TOP('Notifications') + '<div class="gp-scroll"><ul class="gp-card">' +
        switchRow('notifications', 'Trip Alerts', 'Gate changes and delays', false, true, b) +
        switchRow('favorite', 'Price Drops', 'Saved trips and flights', true, true, b) +
        switchRow('mail', 'Weekly Digest', 'Every Monday morning', true, false, b) +
        switchRow('location', 'Nearby Offers', 'While you are travelling', false, false, b) +
        '</ul><p class="gp-hint">Press and hold any switch. The first two are held for you.</p><figure class="gp-hero">' + scene(0) + '</figure></div>';
    };
  }
  function knobWire(ph) {
    ph.querySelectorAll('.s4-switch').forEach(function (l) {
      l.addEventListener('pointerdown', function () { l._p = true; knobSync(l); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { l.addEventListener(t, function () { l._p = false; knobSync(l); }); });
      knobSync(l);
    });
  }
  function knobHold(ph, on) { ph.querySelectorAll('.s4-switch').forEach(function (l, i) { if (i < 2) { l.toggleAttribute('data-held', on); knobSync(l); } }); }

  /* ================= 2. A "New Items" or "Back to Top" pill over a scrolling list ================= */
  var NAMES = [['Maya Chen', 'Booked: Lisbon in March', '9:41'], ['Ravi Patel', 'Photos from the coast walk', '9:12'], ['Studio Nord', 'Your proofs are ready', '8:57'], ['Ines Duarte', 'Dinner on Friday?', '8:30'], ['Omar Haddad', 'Re: the Dolomites route', 'Yesterday'], ['Lena Fischer', 'Train times, updated', 'Yesterday'], ['Tomas Rey', 'Lake Bled, day two', 'Mon'], ['Priya Nair', 'Receipts for the trip', 'Mon'], ['Jonas Berg', 'Ferry is moved to 14:10', 'Sun'], ['Aiko Mori', 'A few picture ideas', 'Sun'], ['Cleo Martin', 'Packing list v3', 'Sat'], ['Hugo Alves', 'Map pins you asked for', 'Sat']];
  function inboxRows() {
    return NAMES.map(function (n, i) {
      var lead = i % 3 === 1 ? '<span class="gp-thumb">' + scene(i % 4) + '</span>' : '<span class="s4-avatar">' + n[0].split(' ').map(function (w) { return w[0]; }).join('') + '</span>';
      return '<li><div class="s4-list-item"><span class="s4-list-leading">' + lead + '</span><span class="s4-list-content"><span class="s4-list-headline">' + n[0] + '</span><span class="s4-list-supporting">' + n[1] + '</span></span><span class="s4-list-trailing">' + n[2] + '</span></div></li>';
    }).join('');
  }
  function pillPhone(glass) {
    return function () {
      var cls = glass ? 'gp-pill gp-pill-glass s4-glass' : 'gp-pill s4-button', at = glass ? ' data-glass-scope="self"' : ' data-variant="tonal" data-size="s"';
      return TOP('Inbox', IB('search', 'Search')) + '<div class="gp-scroll gp-flush" data-scrollto="2"><ul class="s4-list gp-list">' + inboxRows() + '</ul></div>' +
        '<button class="' + cls + '" type="button"' + at + ' data-top>' + ic('chevron-up') + '<span class="gp-pill-label">New Items</span></button>';
    };
  }
  function pillWire(ph) {
    var sc = ph.querySelector('.gp-scroll'), b = ph.querySelector('[data-top]');
    setTimeout(function () { sc.scrollTop = 150; }, 0);
    b.addEventListener('click', function () { sc.scrollTo({ top: 0, behavior: S4.motion && S4.motion.reduced && S4.motion.reduced() ? 'auto' : 'smooth' }); });
  }

  /* ================= 3. Labels and controls over pictures ================= */
  function picsPhone(glass) {
    var G = glass ? 's4-glass' : 'gp-scrim', at = glass ? ' data-glass-scope="self"' : '';
    var chip = function (cls, inner, extra) { return '<span class="gp-chip ' + G + ' ' + cls + '"' + at + (extra || '') + '>' + inner + '</span>'; };
    return function () {
      return TOP('Trips', IB('share', 'Share')) + '<div class="gp-scroll gp-pics">' +
        '<figure class="gp-photo">' + scene(0) + chip('gp-pos-bl', ic('location') + '<span>Dolomites Loop, Day 3</span>') + '</figure>' +
        '<figure class="gp-photo gp-video">' + scene(2) +
          '<span class="gp-play ' + G + '"' + at + ' role="img" aria-label="Play">' + ic('play') + '</span>' +
          '<span class="gp-ctl ' + G + '"' + at + '><span class="gp-time">0:42</span><span class="gp-scrub"><span class="gp-scrub-fill"></span><span class="gp-scrub-dot"></span></span><span class="gp-time">3:10</span></span></figure>' +
        '<figure class="gp-photo">' + scene(1) + chip('gp-pos-tr', '2 / 8') + '</figure></div>';
    };
  }

  /* ================= 4. The selection bar ================= */
  var FILES = [['Lisbon Coast', 'Jun 2, 24 photos', 0], ['Dolomites Loop', 'May 20, 61 photos', 3], ['Harbor Lights', 'May 11, 18 photos', 1], ['Lake Bled', 'Apr 29, 33 photos', 2], ['Old Town', 'Apr 14, 12 photos', 1], ['Ferry Day', 'Apr 2, 40 photos', 2], ['Market Morning', 'Mar 30, 9 photos', 3]];
  function filesRows(picked) {
    return FILES.map(function (f, i) {
      var on = picked.indexOf(i) >= 0;
      return '<div' + (on ? ' data-picked' : '') + '><div class="s4-list-item"><span class="s4-list-leading"><span class="gp-thumb">' + scene(f[2]) + (on ? '<span class="gp-check">' + ic('check') + '</span>' : '') + '</span></span><span class="s4-list-content"><span class="s4-list-headline">' + f[0] + '</span><span class="s4-list-supporting">' + f[1] + '</span></span></div></div>';
    }).join('');
  }
  function selPhone(floating) {
    return function () {
      var picked = [1, 2, 4];
      if (!floating) return '<header class="s4-top-app-bar" data-selecting><div class="s4-selection-bar">' + IB('close', 'Clear Selection') + '<span class="s4-selection-count">3 Selected</span>' + IB('share', 'Share') + IB('delete', 'Delete') + IB('more-vert', 'More') + '</div></header><div class="gp-scroll gp-flush"><div class="s4-list gp-list" data-selectable data-selecting>' + filesRows(picked) + '</div></div>';
      return TOP('Albums', IB('search', 'Search')) + '<div class="gp-scroll gp-flush gp-under"><div class="s4-list gp-list" data-selectable data-selecting>' + filesRows(picked) + '</div></div>' +
        '<div class="gp-selbar s4-glass" data-glass-scope="self" role="toolbar" aria-label="Selection">' + IB('close', 'Clear Selection') + '<span class="gp-selcount">3 Selected</span>' + IB('share', 'Share') + IB('delete', 'Delete') + IB('more-vert', 'More') + '</div>';
    };
  }

  /* ================= 5. The fast-scroll index letter ================= */
  var PEOPLE = 'Aiko Mori,Amara Okafor,Bruno Costa,Beatriz Lima,Camille Roy,Chen Wei,Daniel Reyes,Dara Singh,Elena Petrova,Emil Berg,Farah Khan,Felix Wagner,Gita Rao,Gustavo Pena,Hana Sato,Hugo Alves,Ines Duarte,Ivan Kovac,Jonas Berg,Julia Moreau,Kenji Ono,Klara Novak,Lena Fischer,Luca Bianchi,Maya Chen,Mateo Silva,Nadia Aziz,Noah Park,Omar Haddad,Olivia Reed,Priya Nair,Pablo Ruiz,Quinn Avery,Rafa Mendes,Ravi Patel,Sofia Lund,Stefan Roth,Tomas Rey,Tara Quinn,Uma Desai,Vera Holm,Victor Lang,Wen Li,Xavier Dube,Yara Haas,Zoe Marsh'.split(',');
  function indexPhone(glass) {
    return function () {
      var letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), seen = {}, rows = '';
      PEOPLE.forEach(function (p) { var L = p[0]; if (!seen[L]) { seen[L] = 1; rows += '<li class="gp-sec" id="gp-' + uid + L + '" data-l="' + L + '">' + L + '</li>'; } rows += '<li><div class="s4-list-item"><span class="s4-list-leading"><span class="s4-avatar" data-tone="' + ['secondary', 'tertiary', 'neutral', ''][p.length % 4] + '">' + p.split(' ').map(function (w) { return w[0]; }).join('') + '</span></span><span class="s4-list-content"><span class="s4-list-headline">' + p + '</span></span></div></li>'; });
      return TOP('Contacts', IB('search', 'Search')) + '<div class="gp-scroll gp-flush gp-people"><ul class="s4-list gp-list">' + rows + '</ul></div>' +
        '<div class="gp-rail" role="slider" aria-label="Jump to letter" aria-orientation="vertical" tabindex="0">' + letters.map(function (l) { return '<span data-l="' + l + '">' + l + '</span>'; }).join('') + '</div>' +
        '<span class="gp-bubble ' + (glass ? 's4-glass' : 'gp-solid') + '"' + (glass ? ' data-glass-scope="self"' : '') + ' aria-hidden="true">M</span>';
    };
  }
  function indexWire(ph) {
    var sc = ph.querySelector('.gp-scroll'), rail = ph.querySelector('.gp-rail'), bub = ph.querySelector('.gp-bubble'), ls = [].slice.call(rail.children), down = false;
    function go(y) {
      var r = rail.getBoundingClientRect(), k = r.height / (rail.offsetHeight || 1), p = clamp((y - r.top) / (r.height || 1), 0, .9999), L = ls[Math.floor(p * ls.length)], dl = L.dataset.l;
      bub.textContent = dl; bub.style.setProperty('--y', (L.offsetTop + L.offsetHeight / 2) + 'px');
      ls.forEach(function (s) { s.toggleAttribute('data-on', s === L); });
      var sec = sc.querySelector('.gp-sec[data-l="' + dl + '"]') || sc.querySelector('.gp-sec'); sc.scrollTop = sec.offsetTop - sc.offsetTop;
    }
    rail.addEventListener('pointerdown', function (e) { down = true; try { rail.setPointerCapture(e.pointerId); } catch (x) {} ph.setAttribute('data-held', ''); go(e.clientY); });
    rail.addEventListener('pointermove', function (e) { if (down) go(e.clientY); });
    function up() { if (!down) return; down = false; var b = ph.parentNode.parentNode.querySelector('[data-hold]'); if (!b || b.getAttribute('aria-pressed') !== 'true') ph.removeAttribute('data-held'); }
    rail.addEventListener('pointerup', up); rail.addEventListener('pointercancel', up);
    var m = rail.querySelector('[data-l="M"]'); setTimeout(function () { var r = rail.getBoundingClientRect(); m && go(r.top + m.offsetTop + m.offsetHeight / 2); }, 0);
  }

  /* ================= 6. A chart readout while you scrub ================= */
  function chartPhone(glass) {
    return function () {
      var r = rnd(5), N = 30, W = 330, H = 210, series = [0, 1, 2].map(function (s) { var y = 120 - s * 30, pts = []; for (var i = 0; i < N; i++) { y = clamp(y + (r() - .5) * 26 - (i > 18 ? 3 : 0) + (s === 1 ? 2 : 0), 24, H - 24); pts.push([i * W / (N - 1), y]); } return pts; });
      var grid = ''; for (var g = 1; g < 6; g++) grid += '<path class="c-grid" d="M0 ' + g * 35 + ' H' + W + '" />';
      var lines = series.map(function (p, s) { return '<path class="c-line c-l' + s + '" fill="none" stroke-width="' + (s === 0 ? 3 : 2) + '" stroke-linecap="round" stroke-linejoin="round" d="' + p.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ') + '"/>'; }).join('');
      var area = '<path class="c-area" d="' + series[0].map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ') + ' V' + H + ' H0Z"/>';
      return TOP('Spending', IB('filter', 'Filter')) + '<div class="gp-scroll"><section class="gp-card gp-chartcard"><div class="gp-chart-head"><b>Last 30 Days</b><small>Groceries, travel and bills</small></div><div class="gp-chart" data-n="' + N + '">' +
        '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + grid + area + lines + '</svg><span class="gp-cursor"></span><span class="gp-dotmark"></span>' +
        '<span class="gp-readout ' + (glass ? 's4-glass' : 'gp-solid') + '"' + (glass ? ' data-glass-scope="self"' : '') + '><b class="gp-ro-v">$1,240</b><small class="gp-ro-d">Day 18</small></span></div>' +
        '<ul class="gp-legend"><li><i class="c-k0"></i>Travel</li><li><i class="c-k1"></i>Groceries</li><li><i class="c-k2"></i>Bills</li></ul></section><figure class="gp-hero gp-short">' + scene(3) + '</figure></div>';
    };
  }
  function chartWire(ph) {
    var ch = ph.querySelector('.gp-chart'), N = +ch.dataset.n, ro = ph.querySelector('.gp-readout'), cur = ph.querySelector('.gp-cursor'), dot = ph.querySelector('.gp-dotmark'), down = false;
    function at(x) {
      var r = ch.getBoundingClientRect(), p = clamp((x - r.left) / (r.width || 1), 0, 1), i = Math.round(p * (N - 1)), px = i / (N - 1) * 100;
      ch.style.setProperty('--x', px + '%'); ch.style.setProperty('--shift', clamp(px, 14, 86) + '%');
      ph.querySelector('.gp-ro-d').textContent = 'Day ' + (i + 1); ph.querySelector('.gp-ro-v').textContent = '$' + (900 + Math.round(Math.sin(i / 4.5) * 220 + i * 18)).toLocaleString();
      var path = ch.querySelector('.c-l0'), len = path.getTotalLength(), pt = path.getPointAtLength(len * i / (N - 1)); ch.style.setProperty('--y', (pt.y / 210 * 100) + '%');
    }
    ch.addEventListener('pointerdown', function (e) { down = true; try { ch.setPointerCapture(e.pointerId); } catch (x) {} ph.setAttribute('data-held', ''); at(e.clientX); });
    ch.addEventListener('pointermove', function (e) { if (down) at(e.clientX); });
    function up() { if (!down) return; down = false; var b = ph.parentNode.parentNode.querySelector('[data-hold]'); if (!b || b.getAttribute('aria-pressed') !== 'true') ph.removeAttribute('data-held'); }
    ch.addEventListener('pointerup', up); ch.addEventListener('pointercancel', up);
    setTimeout(function () { var r = ch.getBoundingClientRect(); at(r.left + r.width * .6); }, 0);
  }

  /* ================= 7. Map overlays ================= */
  function mapPhone(glass) {
    return function () {
      var G = glass ? 's4-glass' : 'gp-solid', at = glass ? ' data-glass-scope="self"' : '';
      var pill = glass ? '<button class="gp-mappill s4-glass" type="button" data-glass-scope="self">' + ic('refresh') + '<span class="gp-pill-label">Search This Area</span></button>' : '<button class="gp-mappill s4-button" data-variant="tonal" data-size="s" type="button">' + ic('refresh') + '<span class="gp-pill-label">Search This Area</span></button>';
      return '<div class="gp-mapwrap">' + mapSVG() + pill +
        '<div class="gp-zoom ' + G + '"' + at + ' role="group" aria-label="Zoom"><button type="button" aria-label="Zoom In">' + ic('plus') + '</button><span class="gp-zoom-div"></span><button type="button" aria-label="Zoom Out">' + ic('minus') + '</button></div>' +
        '<button class="gp-locate ' + G + '"' + at + ' type="button" aria-label="My Location">' + ic('location') + '</button></div>';
    };
  }

  /* ================= the cards ================= */
  var KNOB = { tint: '65%', blur: '5', line: '70%' };
  function put(id, list) { var g = document.getElementById(id); list.forEach(function (o) { g.appendChild(S4Review.card({ pick: o.pick, letter: o.letter, title: o.title, tag: o.tag, desc: o.desc, preview: o.preview })); }); }

  put('g-knob', [
    { pick: 'knob:A', letter: 'A', title: 'Solid (Today)', tag: 'Today', desc: 'The switch as it is: a small knob when off, bigger when on, bigger again while pressed. The knob is always a solid fill. Two switches are held for you; press and hold any other.',
      preview: pair({ hold: true, height: 560, body: knobPhone(false), wire: knobWire, onHold: knobHold }) },
    { pick: 'knob:B', letter: 'B', title: 'Glass While Held', tag: 'New', desc: 'Same knob, same sizes, nothing grows. While you hold it, the fill turns to clear glass in its own box and the track’s two marks (a bar and a ring, added to the track in this option only, so there is something to see) show blurred through it. Its numbers differ from standard glass, because a 28 knob is small: tint ' + KNOB.tint + ' (standard 75%), blur ' + KNOB.blur + ' (standard 8, so the marks still show), and one hairline at ' + KNOB.line + ' of the text color (standard about 20%). Measured on real pixels, light and dark, off and on, over monochrome and 12 accents: the knob’s inside against the track beside it is 3.35:1 at worst in light and 3.86:1 in dark. Earlier numbers (tint 45%, line 77%) read 2.5:1. The line alone never reaches 3:1: it is the text color, so against a track of the same polarity it reads about 1:1 at any strength; the tint carries the contrast.',
      preview: pair({ hold: true, height: 560, body: knobPhone(true), wire: knobWire, onHold: knobHold, note: 'Reduced transparency, high contrast and no backdrop-filter: the knob stays solid, no line.' }) }
  ]);
  put('g-pill', [
    { pick: 'pill:A', letter: 'A', title: 'Solid Tonal Pill (Today)', tag: 'Today', desc: 'A tonal button that appears over the list when something new lands, or after a long scroll. Scroll the list: the rows pass under it. Tap it to go to the top.', preview: pair({ height: 600, body: pillPhone(false), wire: pillWire }) },
    { pick: 'pill:B', letter: 'B', title: 'Glass Pill', tag: 'New', desc: 'The same pill, same size and place, as standard glass (tint 75%, blur 8, saturate 150%, one hairline, text on-surface). The rows blur as they pass under it. It appears and goes by Emerge and never changes size.', preview: pair({ height: 600, body: pillPhone(true), wire: pillWire }) }
  ]);
  put('g-pics', [
    { pick: 'pictures:A', letter: 'A', title: 'Solid Scrim Chips', tag: 'Today', desc: 'A caption on a photo card, a video’s play button and scrub strip, and the image counter “2 / 8”, each on a solid scrim chip (the inverse of the page: dark in light mode, light in dark mode) so the words stay readable over any picture.', preview: pair({ height: 780, body: picsPhone(false) }) },
    { pick: 'pictures:B', letter: 'B', title: 'Glass Chips', tag: 'New', desc: 'The same chips as standard glass (tint 75%, blur 8, saturate 150%, one hairline, on-surface text). The photo shows through, blurred. Same sizes as the solid ones; nothing grows when you tap.', preview: pair({ height: 780, body: picsPhone(true) }) }
  ]);
  put('g-sel', [
    { pick: 'selection:A', letter: 'A', title: 'Docked Into the Top Bar (Today)', tag: 'Today', desc: 'Select a few photos and the top bar becomes the selection bar: close, the count and the actions, as decision 0085 has it.', preview: pair({ height: 640, body: selPhone(false) }) },
    { pick: 'selection:B', letter: 'B', title: 'Floating Glass Bar Near the Bottom', tag: 'New', desc: 'The top bar stays as it is. A floating glass bar rises near the bottom with the same close, count and actions, at one fixed size (358 wide, 56 tall, 16 in from the edges). The list scrolls under it.', preview: pair({ height: 640, body: selPhone(true) }) }
  ]);
  put('g-index', [
    { pick: 'index:A', letter: 'A', title: 'Solid Bubble', tag: 'Today', desc: 'Drag along the letters at the edge of a long list and a bubble shows the letter you are on, beside your finger. Drag the strip, or press Let Go to see it kept.', preview: pair({ hold: true, height: 640, body: indexPhone(false), wire: indexWire }) },
    { pick: 'index:B', letter: 'B', title: 'Glass Bubble, Chip Shape', tag: 'New', desc: 'The same bubble as standard glass, in the exact shape of the slider’s value chip (a pill, 64 by 44), so the two read as one family: the thing that tells you the value you are holding. The names blur under it.', preview: pair({ hold: true, height: 640, body: indexPhone(true), wire: indexWire }) }
  ]);
  put('g-read', [
    { pick: 'readout:A', letter: 'A', title: 'Solid Readout', tag: 'Today', desc: 'Drag across a chart: a cursor and a small readout with the value and the day, on a solid chip.', preview: pair({ hold: true, height: 640, body: chartPhone(false), wire: chartWire }) },
    { pick: 'readout:B', letter: 'B', title: 'Glass Readout', tag: 'New', desc: 'The same readout as standard glass, same size, following the cursor. The lines blur under it as it passes.', preview: pair({ hold: true, height: 640, body: chartPhone(true), wire: chartWire }) }
  ]);
  put('g-map', [
    { pick: 'map:A', letter: 'A', title: 'Solid', tag: 'Today', desc: 'Zoom buttons, a locate button and a “Search This Area” pill over a map, each a solid piece.', preview: pair({ height: 640, body: mapPhone(false) }) },
    { pick: 'map:B', letter: 'B', title: 'Glass', tag: 'New', desc: 'The same pieces as standard glass (tint 75%, blur 8, saturate 150%, one hairline). Roads, water and labels blur beneath them. Same sizes and places.', preview: pair({ height: 640, body: mapPhone(true) }) }
  ]);
  put('g-rule', [
    { pick: 'rule:A', letter: 'A', title: 'Floating, Plus Small Things You Hold', desc: 'Glass only on what floats (menus, panels, dialogs, FABs, bars once content scrolls under them), plus small things you hold: the slider’s chip, the switch’s knob. Nothing laid over a picture or a map is glass.' },
    { pick: 'rule:B', letter: 'B', title: 'Also Anything Laid Over Pictures or Maps', desc: 'Everything in A, and also any label or control that sits on a picture, a video or a map: caption chips, counters, player controls, map buttons and pills.' },
    { pick: 'rule:C', letter: 'C', title: 'Keep It as Today', desc: 'Glass only on what floats and the slider’s chip (decision 0095). No new places.' }
  ]);

  S4Review.page('glass-places');

  /* the last question's notes are the page's notes: what is typed here is saved and copied with the answers */
  var more = document.getElementById('gp-more'), note = document.getElementById('rv-note');
  if (more && note) {
    more.value = note.value;
    more.addEventListener('input', function () { note.value = more.value; note.dispatchEvent(new Event('input')); });
    note.addEventListener('input', function (e) { if (e.isTrusted) more.value = note.value; });
  }
})();
