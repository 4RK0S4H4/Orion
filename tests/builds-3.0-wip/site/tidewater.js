/* Tidewater: the damper (the theme), the tide, the estuary map, the spyhole and the crate. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var BRAND = { mode: 'system', seed: '#1f6f5c', variant: 'fidelity', corners: 'firm', headings: 'editorial', energy: 'calm', displayWeight: 'regular',
    display: '"Averia Serif Libre", "Iowan Old Style", Charter, Georgia, serif' };

  /* ---- the tide at Ropewalk Quay: two cosines, the moon's and the sun's. High water springs near noon and midnight. ---- */
  var T0 = Date.UTC(2026, 10, 11, 0, 20), HOUR = 36e5, ROAD = 3.1;
  function tide(t) { var h = (t - T0) / HOUR; return 2.35 + 1.45 * Math.cos(2 * Math.PI * h / 12.4206) + 0.42 * Math.cos(2 * Math.PI * h / 12); }
  function clock(t) { var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function turns(a, b) {   /* high and low waters between two times, to the minute */
    var out = [], m = 6e4, p = tide(a - m), c = tide(a);
    for (var t = a; t < b; t += m) { var n = tide(t + m); if (c >= p && c > n) out.push({ t: t, h: c, high: true }); else if (c <= p && c < n) out.push({ t: t, h: c, high: false }); p = c; c = n; }
    return out;
  }
  function crossings(a, b) { var out = [], m = 6e4; for (var t = a; t < b; t += m) { var x = tide(t) >= ROAD, y = tide(t + m) >= ROAD; if (x !== y) out.push({ t: t, floods: y }); } return out; }

  function today() {
    var fig = $('[data-tw-today]'); if (!fig) return;
    var now = Date.now(), day = new Date(now); day.setHours(0, 0, 0, 0); var a = +day, b = a + 24 * HOUR, MAX = 5;
    var pts = []; for (var i = 0; i <= 144; i++) pts.push([i / 144, tide(a + i * HOUR / 6)]);
    var path = function (f) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + (p[0] * 1000).toFixed(1) + ' ' + ((1 - f(p[1]) / MAX) * 100).toFixed(2); }).join(''); };
    $('.tw-water', fig).setAttribute('d', path(function (h) { return h; }) + 'L1000 100L0 100Z');
    var road = (1 - ROAD / MAX) * 100, up = path(function (h) { return Math.max(h, ROAD); });
    $('.tw-flood', fig).setAttribute('d', up + 'L1000 ' + road + 'L0 ' + road + 'Z');
    var r = $('.tw-road', fig); r.setAttribute('y', road - 0.4); r.setAttribute('height', 0.8);
    var x = (now - a) / (24 * HOUR), line = $('.tw-now', fig); line.style.setProperty('--x', x); if (x > 0.7) line.dataset.late = '';
    $('[data-tw-nowtime]', fig).textContent = 'Now, ' + clock(now);
    var dl = $('[data-tw-tides]'); dl.textContent = '';
    turns(a, b).forEach(function (w) { var d = document.createElement('div'), k = document.createElement('dt'), v = document.createElement('dd'); k.className = 's4-body-medium'; v.className = 's4-headline-small'; k.textContent = (w.high ? 'High water, ' : 'Low water, ') + w.h.toFixed(1) + ' m'; v.textContent = clock(w.t); d.append(k, v); dl.append(d); });
    var wet = tide(now) >= ROAD, next = crossings(now, now + 30 * HOUR)[0], say = $('[data-tw-road]');
    say.textContent = wet ? 'Right now the road is under water' + (next ? ' until ' + clock(next.t) + '. Put the kettle on where you are.' : '.') : 'Right now the road is dry' + (next ? ' until ' + clock(next.t) + (next.t >= b ? ' tomorrow' : '') + '. Come on over.' : ' all day. Come on over.');
  }

  /* ---- the estuary: drag the tide, see what can be reached ---- */
  function estuary() {
    var box = $('[data-tw-estuary]'); if (!box) return;
    var input = $('input[type="range"]', box), canvas = $('.tw-canvas', box), draw = null, tried = false, queued = false;
    var finds = $$('[data-reach]', box), pins = $$('.tw-pin', box);
    function paint() {
      queued = false; var h = +input.value;
      finds.forEach(function (f, i) { var under = h > +f.dataset.reach, s = $('.s4-status', f);
        if (f.dataset.was === String(under)) return; pins[i].toggleAttribute('data-under', under);
        if (under) s.removeAttribute('data-tone'); else s.dataset.tone = 'primary';
        if (f.dataset.was) S4.transition.swap(s, under ? 'Under Water' : 'In Reach'); else s.textContent = under ? 'Under Water' : 'In Reach'; f.dataset.was = String(under); });
      if (!tried) { tried = true; draw = window.TwGL && TwGL.estuary(canvas); }
      if (draw) draw(0.1 + (h - 0.4) / 4.35, getComputedStyle(document.documentElement).getPropertyValue('--tw-shut').trim() === '1');
    }
    function ask() { if (!queued) { queued = true; requestAnimationFrame(paint); } }
    input.addEventListener('input', ask); document.addEventListener('s4-theme', ask); addEventListener('resize', ask);
    new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { o.disconnect(); ask(); } }, { rootMargin: '600px' }).observe(box);
  }

  /* ---- the spyhole: the night of firing 212, ten minutes at a time from 17:40 to 02:40 ---- */
  var LOG = [[0, 905, 0.5, 0.15], [30, 948, 0.5, 0.75], [60, 990, 0.7, 0.75], [120, 1072, 1.4, 0.7], [180, 1136, 2.4, 0.7], [240, 1188, 3.4, 0.72], [300, 1222, 4.1, 0.74], [350, 1240, 4.4, 0.76], [370, 1251, 4.6, 0.85], [385, 1260, 4.7, 1], [400, 1262, 4.83, 1], [420, 1262, 4.75, 1], [445, 1259, 4.52, 0.95], [450, 1258, 4.5, 0.02], [480, 1267, 4.1, 0], [510, 1277, 3.6, 0], [540, 1284, 3.0, 0]];
  var NOTES = [[0, 'The damper goes in. The kiln starts looking for air.'], [60, 'Steady smoke. The copper is giving up its oxygen, which is the whole idea.'], [240, 'Bright enough that you stop seeing pots and start seeing edges.'], [330, 'Cone eight is leaning. The wind has gone round to the north.'], [372, 'The sea is on the yard floor. Cone eight is down, cone nine is thinking about it.'], [385, 'Water in the flue. No draught, all smoke, and the needle has stopped at 1,262°.'], [450, 'The flue clears and the kiln breathes in. The flame goes from yellow to nothing at all: that’s air.'], [500, 'Cone nine is down and cone ten is going over. Gas off at 02:40.']];
  function at(m, k) { for (var i = 1; i < LOG.length; i++) if (m <= LOG[i][0]) { var a = LOG[i - 1], b = LOG[i]; return a[k] + (b[k] - a[k]) * (m - a[0]) / (b[0] - a[0]); } return LOG[LOG.length - 1][k]; }
  function spyhole() {
    var fig = $('[data-tw-spyhole]'); if (!fig) return;
    var input = $('input[type="range"]', fig), canvas = $('.tw-canvas', fig), draw = null, tried = false, queued = false, out = {}; $$('[data-gauge]', fig).forEach(function (e) { out[e.dataset.gauge] = e; });
    var note = $('.tw-hole-note', fig), said = null;
    function time(m) { var t = (17 * 60 + 40 + m) % 1440; return ('0' + Math.floor(t / 60)).slice(-2) + ':' + ('0' + t % 60).slice(-2); }
    function paint() {
      queued = false; var m = +input.value, heat = Math.round(at(m, 1)); input.setAttribute('aria-valuetext', time(m));
      out.time.textContent = time(m); out.heat.textContent = heat.toLocaleString('en-GB') + '°'; out.tide.textContent = at(m, 2).toFixed(1) + ' m';
      var n = NOTES.filter(function (x) { return x[0] <= m; }).pop()[1]; if (n !== said) { if (said === null) note.textContent = n; else S4.transition.swap(note, n); said = n; }
      if (!tried) { tried = true; draw = window.TwGL && TwGL.spyhole(canvas); }
      if (draw) draw(heat, at(m, 3), m / 60);
    }
    function ask() { if (!queued) { queued = true; requestAnimationFrame(paint); } }
    input.addEventListener('input', ask); addEventListener('resize', ask);
    new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { o.disconnect(); ask(); } }, { rootMargin: '600px' }).observe(fig);
  }

  /* ---- the crate: kept in this browser, counted in the header ---- */
  var KEY = 'tidewater-crate', NAMES = { 'slack-water': 'Slack Water', reedbed: 'Reedbed', mudlark: 'Mudlark', oyster: 'Oyster', 'sea-fret': 'Sea Fret', buoy: 'Buoy' }, SIZE = { 250: '250 g', 1000: '1 kg', 5000: '5 kg' };
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return memory; } } var memory = [];
  function save(c) { memory = c; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} show(c); }
  function pounds(n) { return '£' + n; }
  function show(c) {
    var n = c.reduce(function (s, l) { return s + l.n; }, 0);
    $$('.tw-crate-count').forEach(function (e) { var w = n ? 'Crate, ' + n : 'Crate'; if (e.textContent !== w) { if (e.dataset.set) S4.transition.swap(e, w); else e.textContent = w; } e.dataset.set = '1'; });
    var list = $('[data-tw-lines]'); if (!list) return;
    $('[data-tw-empty]').hidden = !!n; $('[data-tw-full]').hidden = !n; list.textContent = '';
    c.forEach(function (l, i) {
      var li = document.createElement('li'); li.className = 'tw-line';
      li.innerHTML = '<span class="tw-weather"><img class="tw-in-air" alt="" width="760" height="950"><img class="tw-no-air" alt="" width="760" height="950"></span><span class="tw-line-words"><span class="s4-title-medium"></span><span class="s4-body-medium tw-small"></span></span><span class="s4-body-large tw-tabular"></span><button class="s4-icon-button" type="button"><span class="s4-icon" data-icon="close"></span></button>';
      var im = $$('img', li), w = $$('.tw-line-words > span', li); im[0].src = 'img/tile-' + l.g + '-air.webp'; im[1].src = 'img/tile-' + l.g + '-no-air.webp';
      w[0].textContent = NAMES[l.g]; w[1].textContent = l.n + ' × ' + SIZE[l.s]; li.children[2].textContent = pounds(l.n * l.p);
      var x = $('button', li); x.setAttribute('aria-label', 'Remove ' + NAMES[l.g] + ', ' + SIZE[l.s]);
      x.addEventListener('click', function () { var before = JSON.parse(JSON.stringify(load())), after = load(); after.splice(i, 1); S4.util.release(li, $('#crate')); save(after); S4.snackbar({ text: NAMES[l.g] + ' taken out of the crate', action: 'Undo', onAction: function () { save(before); } }); });
      list.append(li);
    });
    var total = c.reduce(function (s, l) { return s + l.n * l.p; }, 0), t = $('[data-tw-total]'); if (t.dataset.set) S4.transition.roll(t, pounds(total)); else t.textContent = pounds(total); t.dataset.set = '1';
  }
  function shop() {
    $$('[data-tw-add]').forEach(function (b) {
      var card = b.closest('.tw-glaze'), group = $('.s4-button-group', card), price = $('.tw-price', card), P = JSON.parse(card.dataset.prices);
      group.addEventListener('s4-change', function (e) { S4.transition.roll(price, pounds(P[e.detail.value])); });
      b.addEventListener('click', function () {
        var s = S4.buttonGroup.value(group), g = card.id, before = JSON.parse(JSON.stringify(load())), c = load(), l = c.filter(function (x) { return x.g === g && x.s === s; })[0];
        if (l) l.n++; else c.push({ g: g, s: s, n: 1, p: P[s] }); save(c);
        S4.snackbar({ text: SIZE[s] + ' of ' + NAMES[g] + ' in the crate', action: 'Undo', onAction: function () { save(before); } });
      });
    });
    var form = $('[data-tw-reserve]'); if (!form) return;
    var input = $('input', form), field = $('.s4-text-field', form);
    input.addEventListener('input', function () { if (input.validity.valid) field.removeAttribute('data-error'); });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); if (!input.validity.valid) { field.setAttribute('data-error', input.value ? 'That doesn’t look like an email address. Check for the @.' : 'Enter your email address.'); return; }
      field.removeAttribute('data-error'); var who = input.value, before = load(); S4.util.release(form); save([]); input.value = '';
      S4.snackbar({ text: 'Crate reserved. We’ll write to ' + who + ' on packing day.', multiline: true, action: 'Undo', onAction: function () { save(before); input.value = who; } });
    });
  }

  function damper() {
    var groups = $$('[data-tw-damper]'); function shut() { return getComputedStyle(document.documentElement).getPropertyValue('--tw-shut').trim() === '1'; }
    function follow() { groups.forEach(function (g) { var v = shut() ? 'dark' : 'light'; if (S4.buttonGroup.value(g) !== v) S4.buttonGroup.set(g, v); }); }
    groups.forEach(function (g) { g.addEventListener('s4-change', function (e) { S4.theme({ mode: e.detail.value }); }); });
    document.addEventListener('s4-theme', follow); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', follow); follow();
  }

  document.addEventListener('DOMContentLoaded', function () {
    S4.theme.restore('tidewater-theme', BRAND, { only: ['mode'] });
    today(); setInterval(today, 6e4); estuary(); spyhole(); shop();
    S4.ready.then(function () { damper(); show(load()); });
  });
})();
