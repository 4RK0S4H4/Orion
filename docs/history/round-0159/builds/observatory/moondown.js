/* Moondown's own pieces: the year of nights, the night that is picked, what is up, and the letter. Reads place.js and sky.js. */
(function () {
  'use strict';
  var P = window.PLACE, HOUR = 36e5, N = 365, $ = function (id) { return document.getElementById(id); };
  var today = Sky.isoOf(Date.now(), P), nights = [];
  for (var i = 0; i < N; i++) nights.push(Sky.night(Sky.addDays(today, i), P));

  /* ---------- words ---------- */
  function clock(t) { return new Date(Math.round(t / 3e5) * 3e5).toLocaleTimeString('en-GB', { timeZone: P.zone, hour: '2-digit', minute: '2-digit' }); }
  function dateOf(n, o) { return new Date(n.iso + 'T12:00:00Z').toLocaleDateString('en-GB', Object.assign({ timeZone: 'UTC' }, o)).replace(',', ''); }
  function longDate(n) { return dateOf(n, { weekday: 'long', day: 'numeric', month: 'long' }); }
  function lasting(ms) { var m = Math.round(ms / 3e5) * 5, h = Math.floor(m / 60); m %= 60; return (h ? h + ' h' : '') + (h && m ? ' ' : '') + (m || !h ? m + ' min' : ''); }
  function placeName() {
    return (P.sample ? 'Sample place: ' : '') + Math.abs(P.lat).toFixed(1) + '° ' + (P.lat < 0 ? 'south' : 'north') + ', ' + Math.abs(P.lon).toFixed(1) + '° ' + (P.lon < 0 ? 'west' : 'east');
  }
  function free(n) { return n.freeMs ? lasting(n.freeMs) + ' of dark with no moon' : n.dark ? 'Moonlight all night' : 'Never fully dark'; }
  function say(n) {
    var lit = Math.round(n.lit * 100) + '% lit';
    if (!n.dark) return 'At this time of year the Sun stays close under the horizon, and the sky never gets fully dark. ' + (n.lit > 0.35 ? 'Come for the Moon, ' + lit + ', and for double stars.' : 'Come for double stars and planets, and a short night outside.');
    var head = 'Fully dark from ' + clock(n.dark[0]) + ' to ' + clock(n.dark[1]);
    if (n.lit < 0.1) return head + ', and the Moon is too thin to matter. This is a night for galaxies.';
    if (!n.freeMs) return head + ', but the Moon is up for all of it, ' + lit + '. Come for the Moon itself. Galaxies will be washed out.';
    if (n.freeMs > n.darkMs - 12e5) return head + ', and the Moon stays out of it. This is a night for galaxies.';
    var parts = n.free.map(function (f) {
      if (f[0] === n.dark[0]) return 'before it rises at ' + clock(f[1]);
      if (f[1] === n.dark[1]) return 'after it sets at ' + clock(f[0]);
      return 'from ' + clock(f[0]) + ' to ' + clock(f[1]);
    });
    return head + '. The Moon is ' + lit + ', so look for galaxies ' + parts.join(' and ') + '.';
  }

  /* ---------- what is up ---------- */
  var FAINT = [
    { id: 'andromeda', name: 'Andromeda Galaxy', ra: 10.68, dec: 41.27, faint: true },
    { id: 'orion', name: 'Orion Nebula', ra: 83.82, dec: -5.39, faint: true },
    { id: 'cluster', name: 'Hercules Cluster', ra: 250.42, dec: 36.46, faint: true },
    { id: 'double', name: 'Albireo, Two Colours', ra: 292.68, dec: 27.96 }
  ];
  var THINGS = Sky.planets.map(function (p) { return { id: p.toLowerCase(), name: p, at: function (t) { return Sky.planet(p, t); } }; })
    .concat(FAINT.map(function (f) { return Object.assign({ at: function () { return f; } }, f); }));
  function look(thing, n) {
    var spans = thing.faint ? n.free : [n.sea || n.dusk || n.set], top = null;
    spans.forEach(function (s) { if (!s) return; var b = Sky.best(thing.at, s, P); if (!top || b.alt > top.alt) top = b; });
    if (top && top.alt >= (thing.id === 'venus' ? 10 : 20)) return top;
    return null;
  }
  function up(n) {
    var rows = THINGS.map(function (x) { return { x: x, b: look(x, n) }; }).filter(function (r) { return r.b; }).map(function (r) { return { name: r.x.name, t: r.b.at, alt: r.b.alt }; });
    var span = n.dusk || n.set, m = n.lit > 0.04 && n.moon.map(function (s) { return [Math.max(s[0], span[0]), Math.min(s[1], span[1])]; }).filter(function (s) { return s[1] - s[0] > 18e5; })[0];
    if (m) { var b = Sky.best(Sky.moon, m, P); if (b.alt > 8) rows.push({ name: 'The Moon', t: b.at, alt: b.alt }); }
    return rows.sort(function (a, b) { return a.t - b.t; });
  }

  /* ---------- which night: from the address, else the first Saturday from three weeks on with the Moon out of the way ---------- */
  var asked = new URLSearchParams(location.search).get('night'), at = nights.findIndex(function (n) { return n.iso === asked; });
  if (at < 0) at = nights.findIndex(function (n, k) { return k > 20 && new Date(n.iso + 'T12:00:00Z').getUTCDay() === 6 && n.freeMs > HOUR && n.freeMs > n.darkMs - 12e5; });
  if (at < 0) at = 0;
  var watchers = [];
  function pick(k, tell) {
    at = Math.max(0, Math.min(N - 1, k)); var n = nights[at];
    watchers.forEach(function (f) { f(n, at); });
    if (tell && $('mo-told')) $('mo-told').textContent = longDate(n) + ', ' + free(n);
  }

  /* ---------- the year, drawn ---------- */
  var year = $('mo-year');
  if (year) (function () {
    var mins = function (n, t) { return t / 6e4 + Sky.offset(t, P.zone) - Date.parse(n.iso) / 6e4; };       /* the clock, in minutes since midnight of that date */
    var first = Math.min.apply(null, nights.map(function (n) { return mins(n, n.set[0]); })), last = Math.max.apply(null, nights.map(function (n) { return mins(n, n.set[1]); }));
    var from = first - 60, to = last + 60, y = function (n, t) { return +((mins(n, t) - from) / (to - from) * 1000).toFixed(1); };
    function band(key) {
      var d = '', top = [], low = [];
      function close() { if (top.length) { top.unshift((top.x0) + ',' + top[0].split(',')[1]); low.unshift(top.x0 + ',' + low[0].split(',')[1]); top.push(top.x1 + ',' + top[top.length - 1].split(',')[1]); low.push(top.x1 + ',' + low[low.length - 1].split(',')[1]); d += 'M' + top.join('L') + 'L' + low.reverse().join('L') + 'Z'; } top = []; low = []; }
      nights.forEach(function (n, k) {
        if (!n[key]) return close();
        if (!top.length) top.x0 = k;
        top.push((k + 0.5) + ',' + y(n, n[key][0])); low.push((k + 0.5) + ',' + y(n, n[key][1])); top.x1 = k + 1;
      });
      close(); return d;
    }
    function moonlight(a, b) {
      return nights.map(function (n, k) {
        var span = n.sea || n.dusk; if (!span || n.lit < a || n.lit >= b) return '';
        return n.moon.map(function (m) {
          var s = Math.max(m[0], span[0]), e = Math.min(m[1], span[1]); if (e - s < 3e5) return '';
          return 'M' + k + ',' + y(n, s) + 'H' + (k + 1.03) + 'V' + y(n, e) + 'H' + k + 'Z';
        }).join('');
      }).join('');
    }
    var path = function (c, d) { return '<path class="' + c + '" d="' + d + '"/>'; };
    year.querySelector('svg').innerHTML = path('mo-dusk', band('set')) + path('mo-sea', band('dusk')) + path('mo-late', band('sea')) + path('mo-dark', band('dark')) +
      path('mo-thin', moonlight(0.1, 0.35)) + path('mo-half', moonlight(0.35, 0.7)) + path('mo-full', moonlight(0.7, 1.01));

    var months = $('mo-months'), html = '';
    nights.forEach(function (n, k) { if (n.iso.slice(8) === '01' && k < N - 14) html += '<span style="inset-inline-start:' + (k / N * 100).toFixed(2) + '%">' + dateOf(n, { month: 'short' }).slice(0, 3) + '</span>'; });
    months.innerHTML = html;

    var mark = year.querySelector('.mo-mark'), a = mark.children[0], b = mark.children[1];
    watchers.push(function (n, k) {
      var s = n.dark || n.set, w = n.dark ? ['Dark ', 'Dawn '] : ['Sunset ', 'Sunrise '];
      mark.style.insetInlineStart = ((k + 0.5) / N * 100) + '%';
      mark.dataset.side = k > N * 0.7 ? 'before' : k < N * 0.3 ? 'after' : 'middle';
      a.textContent = w[0] + clock(s[0]); a.style.insetBlockEnd = (100 - y(n, s[0]) / 10) + '%';
      b.textContent = w[1] + clock(s[1]); b.style.insetBlockStart = y(n, s[1]) / 10 + '%';
      year.setAttribute('aria-valuenow', k); year.setAttribute('aria-valuetext', longDate(n) + ', ' + free(n));
    });
    function toPointer(e) { var r = year.getBoundingClientRect(); pick(Math.floor((e.clientX - r.left) / r.width * N)); }
    year.addEventListener('pointerdown', function (e) { if (e.button) return; year.setPointerCapture(e.pointerId); toPointer(e); });
    year.addEventListener('pointermove', function (e) { if (year.hasPointerCapture(e.pointerId)) toPointer(e); });
    year.addEventListener('keydown', function (e) {
      var step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 30, PageDown: -30 }[e.key], k = e.key === 'Home' ? 0 : e.key === 'End' ? N - 1 : step ? at + step : null;
      if (k === null) return; e.preventDefault(); pick(k);
    });
  })();

  /* ---------- the night that is picked: wherever a page has these places, they are filled ---------- */
  watchers.push(function (n, k) {
    var set = function (id, text) { if ($(id)) $(id).textContent = text; };
    set('mo-date', longDate(n)); set('mo-free', free(n)); set('mo-say', say(n));
    if ($('mo-prev')) { $('mo-prev').disabled = k === 0; $('mo-next').disabled = k === N - 1; }
    document.querySelectorAll('[data-ask]').forEach(function (l) { l.href = 'ask.html?night=' + n.iso; });
    if ($('mo-up')) $('mo-up').innerHTML = up(n).map(function (r) {
      return '<div class="s4-dl-row"><dt>' + r.name + '</dt><dd>' + clock(r.t) + ', ' + Math.round(r.alt) + '° up</dd></div>';
    }).join('') || '<div class="s4-dl-row"><dt>Stars and Double Stars</dt><dd>All night</dd></div>';
  });
  if ($('mo-prev')) { $('mo-prev').addEventListener('click', function () { pick(at - 1, true); }); $('mo-next').addEventListener('click', function () { pick(at + 1, true); }); }
  if ($('mo-moonless')) $('mo-moonless').addEventListener('click', function () {
    for (var j = 1; j <= N; j++) { var k = (at + j) % N; if (nights[k].freeMs > HOUR && nights[k].freeMs > nights[k].darkMs - 12e5) return pick(k, true); }
  });

  /* ---------- the longest dark of each month ---------- */
  if ($('mo-best')) {
    var by = {};
    nights.forEach(function (n) { var m = n.iso.slice(0, 7); (by[m] = by[m] || []).push(n); });
    var keys = Object.keys(by).filter(function (m) { return by[m].length > 26; }).slice(0, 12);
    $('mo-best').innerHTML = keys.map(function (m) {
      var n = by[m].reduce(function (a, b) { return b.freeMs > a.freeMs ? b : a; }), words = n.freeMs ? dateOf(n, { weekday: 'short', day: 'numeric' }) : 'No full dark';
      return '<li><a href="ask.html?night=' + n.iso + '"' + (n.freeMs ? '' : ' data-none') + '><b>' + dateOf(by[m][5], { month: 'long' }) + '</b><span>' + words + '</span><span class="mo-bar" aria-hidden="true"><i style="inline-size:' + (n.freeMs / (15 * HOUR) * 100).toFixed(1) + '%"></i></span><span class="mo-len">' + (n.freeMs ? lasting(n.freeMs) : 'Come for Double Stars') + '</span></a></li>';
    }).join('');
  }

  /* ---------- the months in which a thing stands well up in the evening or the night ---------- */
  document.querySelectorAll('[data-season]').forEach(function (el) {
    var x = THINGS.filter(function (q) { return q.id === el.dataset.season; })[0], good = [], names = [], start = +today.slice(5, 7) - 1, y0 = +today.slice(0, 4);
    for (var m = 0; m < 12; m++) {
      var iso = (y0 + Math.floor((start + m) / 12)) + '-' + ('0' + ((start + m) % 12 + 1)).slice(-2) + '-15', n = Sky.night(iso, P), s = x.faint ? n.dark : n.sea || n.dusk;
      names.push(dateOf(n, { month: 'long' })); if (s) s = [s[0], Math.min(s[1], n.mid + 0.5 * HOUR)];                       /* before people go to bed */
      good.push(!!s && Sky.best(x.at, s, P).alt >= 25);
    }
    var runs = [], k = 0; while (k < 12) { if (!good[k]) { k++; continue; } var j = k; while (j < 11 && good[j + 1]) j++; runs.push([k, j]); k = j + 1; }
    if (runs.length > 1 && runs[0][0] === 0 && runs[runs.length - 1][1] === 11 && x.ra !== undefined) { runs[0][0] = runs.pop()[0]; }
    el.textContent = !runs.length ? 'Not well placed in the next 12 months' : runs.length === 1 && runs[0][0] === 0 && runs[0][1] === 11 ? 'All year, before midnight' :
      runs.map(function (r) { var now = r[0] === 0 && x.ra === undefined; return r[0] === r[1] ? (now ? 'this month' : names[r[0]]) : (now ? 'now' : names[r[0]]) + ' to ' + names[r[1]]; }).join(', ') + ', before midnight';
  });

  document.querySelectorAll('[data-where]').forEach(function (el) { el.textContent = placeName(); });
  window.Moondown = { watch: function (f) { watchers.push(f); }, start: function () { pick(at); }, night: function () { return nights[at]; }, longDate: longDate, free: free };
  if (!document.body.hasAttribute('data-letter')) pick(at);
})();
