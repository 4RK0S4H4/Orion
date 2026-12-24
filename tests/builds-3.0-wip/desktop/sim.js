/* Switchyard, the railway: an invented line, its printed timetable, what is expected now, and what will go wrong.
   Everything on screen reads this file: the wall asks where each train is at a minute, the grid edits the expected times,
   and conflicts are worked out from those times, never written by hand. Times are minutes after midnight. */
(function (root) {
  'use strict';
  var PLACES = {
    TBY: { name: 'Thornby', u: 0.035 }, KEB: { name: 'Kell Bridge', u: 0.165 }, CWR: { name: 'Coldwater', u: 0.42 },
    MAR: { name: 'Marsh Lane', u: 0.655 }, OSD: { name: 'Osier Dock', u: 0.795 }, SLM: { name: 'Saltmarket', u: 0.955 },
    HEX: { name: 'Hexley', u: 0.69 }, FGT: { name: 'Fellgate', u: 0.9 }, YRD: { name: 'Marsh Yard', u: 0.76 }
  };
  var KINDS = {
    express: { word: 'Express', cls: '1' }, stopper: { word: 'Stopping', cls: '2' }, branch: { word: 'Branch', cls: '2' },
    freight: { word: 'Freight', cls: '6' }, empty: { word: 'Empty Stock', cls: '5' }
  };
  /* which platforms each way in can reach: the points allow no more */
  var REACH = { E: [1, 2, 3], W: [3, 4, 5], N: [1, 2], S: [1, 2] };
  var GAP = 2;            /* minutes between trains on one track */
  var BERTH = 1;          /* minutes a platform needs between trains */

  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hm(m) { if (m == null) return ''; m = Math.floor(m + 1e-6); return pad(Math.floor(m / 60) % 24) + ':' + pad(((m % 60) + 60) % 60); }
  function hms(m) { var s = Math.floor(m * 60 + 1e-6); return pad(Math.floor(s / 3600) % 24) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60); }

  /* runs: [place, minutes from the place before, dwell] */
  var RUNS = {
    expressE: { dir: 'E', letters: 'S', runs: [['TBY', 0, 0], ['KEB', 4, 0], ['CWR', 5, 3], ['MAR', 4, 0], ['OSD', 4, 0], ['SLM', 5, 0]] },
    expressW: { dir: 'W', letters: 'T', runs: [['SLM', 0, 0], ['OSD', 5, 0], ['MAR', 4, 0], ['CWR', 4, 3], ['KEB', 5, 0], ['TBY', 4, 0]] },
    stopperE: { dir: 'E', letters: 'S', runs: [['TBY', 0, 0], ['KEB', 5, 1], ['CWR', 6, 3], ['MAR', 5, 1], ['OSD', 5, 1], ['SLM', 6, 0]] },
    stopperW: { dir: 'W', letters: 'T', runs: [['SLM', 0, 0], ['OSD', 6, 1], ['MAR', 5, 1], ['CWR', 5, 3], ['KEB', 6, 1], ['TBY', 5, 0]] },
    branchN: { dir: 'N', letters: 'F', runs: [['CWR', 0, 0], ['HEX', 8, 1], ['FGT', 8, 0]] },
    branchS: { dir: 'S', letters: 'C', runs: [['FGT', 0, 0], ['HEX', 8, 1], ['CWR', 8, 0]] },
    freightE: { dir: 'E', letters: 'Y', runs: [['TBY', 0, 0], ['KEB', 7, 0], ['CWR', 8, 1], ['YRD', 9, 0]] },
    freightW: { dir: 'W', letters: 'T', runs: [['YRD', 0, 0], ['CWR', 9, 1], ['KEB', 8, 0], ['TBY', 7, 0]] },
    freightX: { dir: 'E', letters: 'S', runs: [['TBY', 0, 0], ['KEB', 6, 0], ['CWR', 7, 1], ['MAR', 6, 0], ['OSD', 6, 0], ['SLM', 7, 0]] },
    emptyE: { dir: 'E', letters: 'Q', runs: [['KEB', 0, 0], ['CWR', 6, 1], ['MAR', 5, 0], ['OSD', 5, 0], ['SLM', 6, 0]] },
    emptyW: { dir: 'W', letters: 'Q', runs: [['SLM', 0, 0], ['OSD', 6, 0], ['MAR', 5, 0], ['CWR', 5, 1], ['KEB', 6, 0]] }
  };
  function build(key, kind, start, plat, num) {
    var r = RUNS[key], t = start, stops = r.runs.map(function (x, i) { var a = t + x[1], d = a + x[2]; t = d; return { p: x[0], a: a, d: d, run: x[1], dwell: x[2] }; });
    var cls = kind === 'freight' && key === 'freightX' ? '4' : KINDS[kind].cls;
    return { id: cls + r.letters + pad(num), kind: kind, dir: r.dir, plat: plat, planPlat: plat, stops: stops, e: stops.map(function (s) { return { a: s.a, d: s.d }; }) };
  }
  function at(s, p) { for (var i = 0; i < s.stops.length; i++) if (s.stops[i].p === p) return i; return -1; }

  /* ---------- conflicts, from the expected times ---------- */
  function clash(a, b) {   /* every way two trains can be in each other's way; null when they never are */
    if (a === b) return null;
    var out = null, i, j;
    function take(c) { if (!out || c.t < out.t) out = c; }
    if (a.e[a.e.length - 1].d + 5 < b.e[0].a || b.e[b.e.length - 1].d + 5 < a.e[0].a) return null;
    if (a.plat === b.plat) {
      i = at(a, 'CWR'); j = at(b, 'CWR');
      var A = berth(a, i), B = berth(b, j), x = A[0] <= B[0] ? a : b, y = x === a ? b : a, X = x === a ? A : B, Y = x === a ? B : A;
      if (Y[0] < X[1] + BERTH) take({ type: 'platform', t: Y[0], x: x, y: y, need: Math.ceil(X[1] + BERTH - Y[0]), plat: a.plat, place: 'CWR' });
    }
    for (i = 0; i < a.stops.length - 1; i++) for (j = 0; j < b.stops.length - 1; j++) {
      var p = a.stops[i].p, q = a.stops[i + 1].p, m = b.stops[j].p, n = b.stops[j + 1].p;
      var a0 = a.e[i].d, a1 = a.e[i + 1].a, b0 = b.e[j].d, b1 = b.e[j + 1].a;
      if (p === m && q === n) {   /* following: the second must stay behind all the way */
        var f = a0 < b0 || a0 === b0 && a1 <= b1, g0 = f ? b0 - a0 : a0 - b0, g1 = f ? b1 - a1 : a1 - b1, F = f ? a : b, S = f ? b : a;
        if (g0 < GAP) take({ type: 'follow', t: f ? b0 : a0, x: F, y: S, need: GAP - g0, from: p, to: q, place: p });
        else if (g1 < GAP) take({ type: 'follow', t: f ? b1 : a1, x: F, y: S, need: GAP - g1, from: p, to: q, place: q });
      } else if (p === n && q === m && (p === 'HEX' || q === 'HEX')) {   /* one track, both ways */
        if (a0 < b1 && b0 < a1) { var fa = a0 <= b0; take({ type: 'single', t: Math.max(a0, b0), x: fa ? a : b, y: fa ? b : a, need: Math.ceil((fa ? a1 - b0 : b1 - a0)), from: fa ? p : m, to: fa ? q : n, place: fa ? m : p }); }
      }
    }
    return out;
  }
  function berth(s, i) { var e = s.e[i]; return s.dir === 'N' ? [e.d - 3, e.d] : s.dir === 'S' ? [e.a, e.a + 2] : [e.a, e.d]; }
  function key(c) { return c.x.id + '-' + c.y.id + '-' + c.type; }
  /* every conflict between now and the horizon, soonest first */
  function conflicts(list, now, horizon) {
    var live = list.filter(function (s) { return s.e[s.e.length - 1].d > now - 1 && s.e[0].a < horizon + 8; }), out = [];
    for (var i = 0; i < live.length; i++) for (var j = i + 1; j < live.length; j++) { var c = clash(live[i], live[j]); if (c && c.t > now && c.t < horizon) { c.key = key(c); out.push(c); } }
    return out.sort(function (a, b) { return a.t - b.t; });
  }

  /* ---------- the printed timetable: each train goes in where the plan is clean ---------- */
  function timetable() {
    var list = [], n = {}, want = [];
    function every(key, kind, first, last, step, plats) { for (var t = first; t <= last; t += step) want.push([key, kind, t, plats]); }
    every('expressE', 'express', 302, 1430, 20, [2, 3]); every('expressW', 'express', 309, 1436, 20, [4, 3]);
    every('stopperE', 'stopper', 290, 1440, 20, [3, 2]); every('stopperW', 'stopper', 296, 1444, 20, [5, 4]);
    every('branchN', 'branch', 312, 1410, 30, [1, 2]); every('branchS', 'branch', 330, 1430, 30, [1, 2]);
    every('freightE', 'freight', 270, 1470, 45, [3, 2]); every('freightW', 'freight', 285, 1460, 42, [5, 4]);
    every('freightX', 'freight', 280, 1400, 140, [3, 2]);
    every('emptyE', 'empty', 280, 420, 28, [3, 2]); every('emptyW', 'empty', 1180, 1450, 27, [4, 5]);
    every('expressE', 'express', 972, 1130, 20, [2, 3]); every('expressW', 'express', 979, 1130, 20, [4, 3]);   /* the evening peak */
    want.forEach(function (w) {
      var c = RUNS[w[0]], cls = w[0] === 'freightX' ? '4' : KINDS[w[1]].cls, k = cls + c.letters;
      for (var shift = 0; shift < (w[0] === 'freightX' ? 70 : 19); shift++) for (var p = 0; p < w[3].length; p++) {
        var s = build(w[0], w[1], w[2] + shift, w[3][p], n[k] || 1);
        if (!list.some(function (o) { return clash(s, o); })) { n[k] = (n[k] || 1) + 1; list.push(s); return; }
      }
    });
    list.forEach(function (s) { var i = at(s, 'CWR'); s.key = s.stops[i].d; });
    return list.sort(function (a, b) { return a.key - b.key; });
  }

  /* ---------- changing a train ---------- */
  function late(s, i) { return Math.round(s.e[i].d - s.stops[i].d); }
  /* push everything from stop i on by some minutes; part 'a' the arrival (the stop soaks up what it can), 'd' the departure */
  function push(s, i, by, part) {
    var e = s.e, st = s.stops;
    if (part === 'a') { e[i].a += by; var d = Math.max(e[i].a + st[i].dwell, by > 0 ? e[i].d : Math.max(st[i].d, e[i].a + st[i].dwell)); by = d - e[i].d; e[i].d = d; }
    else { e[i].d += by; if (!st[i].dwell || i === 0) e[i].a += by; }
    for (var k = i + 1; k < e.length; k++) { e[k].a += by; e[k].d += by; }
  }
  function snap(s) { return { plat: s.plat, e: s.e.map(function (x) { return { a: x.a, d: x.d }; }) }; }
  function put(s, sn) { s.plat = sn.plat; s.e = sn.e.map(function (x) { return { a: x.a, d: x.d }; }); }
  /* may this time change? null, or a sentence that says why not */
  function refuse(s, i, value, part, now) {
    var st = s.stops[i], e = s.e[i], was = part === 'a' ? e.a : e.d, name = PLACES[st.p].name;
    if (was <= now) return s.id + (part === 'a' ? ' has already reached ' : ' has already left ') + name + '.';
    if (value <= now) return 'That is in the past. It is ' + hm(now) + '.';
    if (part === 'a' && i > 0) { var soon = s.e[i - 1].d + st.run; if (value < soon - 1) return s.id + ' can’t reach ' + name + ' before ' + hm(soon - 1) + '.'; }
    if (part === 'd') {
      if (st.dwell ? value < e.a + st.dwell - 1 : i > 0 && value < s.e[i - 1].d + st.run - 1) return s.id + ' can’t leave ' + name + ' before ' + hm(st.dwell ? e.a + st.dwell - 1 : s.e[i - 1].d + st.run - 1) + '.';
      if (st.dwell > 0 && value < st.d && s.kind !== 'freight' && s.kind !== 'empty') return 'Passengers have ' + hm(st.d) + ' printed. ' + s.id + ' can’t leave ' + name + ' sooner.';
    }
    if (value - was > 180) return 'That is ' + Math.round((value - was) / 60) + ' hours later. Check the time.';
    return null;
  }

  /* ---------- ways out of a conflict, tried for real and ranked ---------- */
  function ways(list, c, now, horizon) {
    var before = conflicts(list, now, horizon), had = {}, out = [];
    before.forEach(function (k) { had[k.key] = 1; });
    function attempt(s, text, act, cost) {
      var keep = snap(s); act();
      var after = conflicts(list, now, horizon), still = after.some(function (k) { return k.key === c.key; }), fresh = after.filter(function (k) { return !had[k.key]; });
      var gone = before.length - (after.length - fresh.length);
      var next = snap(s); put(s, keep);
      if (!still) out.push({ s: s, text: text, next: next, fresh: fresh, gone: gone, cost: cost, score: fresh.length * 20 - gone * 6 + cost });
    }
    function hold(s, other) {
      /* the last stop the train has not left yet, before the place it would clash */
      var ci = at(s, c.type === 'follow' && c.place === c.to ? c.from : c.place), i;
      for (i = 0; i < s.stops.length; i++) if (s.e[i].d > now && (i >= ci || i === ci - 1)) break;
      if (c.type === 'platform' && i === at(s, 'CWR') && i > 0) return;
      if (i > ci || i >= s.stops.length - 1) return;
      for (var m = 1; m <= 25; m++) {
        var keep = snap(s); push(s, i, m, 'd'); var ok = !clash(s, other); put(s, keep);
        if (ok) { attempt(s, 'Hold ' + s.id + ' ' + m + ' Min at ' + PLACES[s.stops[i].p].name, function () { push(s, i, m, 'd'); }, m * (s.kind === 'express' ? 1.4 : s.kind === 'freight' ? 0.7 : 1)); return; }
      }
    }
    hold(c.y, c.x); hold(c.x, c.y);
    if (c.type === 'platform') [c.y, c.x].forEach(function (s) {
      if (s.e[at(s, 'CWR')].a <= now + 2) return;
      REACH[s.dir].forEach(function (p) { if (p !== s.plat) attempt(s, 'Move ' + s.id + ' to Platform ' + p, function () { s.plat = p; }, 1.5 + Math.abs(p - s.plat) * 0.4); });
    });
    return out.sort(function (a, b) { return a.score - b.score; });
  }

  /* ---------- where a train is ---------- */
  /* lanes: the main lines run at -0.5 (east) and 0.5 (west), platforms 1 to 5 at -2 to 2, the branch above, the yard below */
  var THROAT = [0.29, 0.335, 0.505, 0.55], LOOP = [0.635, 0.66, 0.72, 0.745], BR = -4.2;
  function lane(s) { return s.dir === 'E' || s.dir === 'N' ? -0.5 : 0.5; }
  function pl(p) { return p - 3; }
  function yardLane(s) { return 2.75 + (parseInt(s.id.slice(2), 10) % 3) * 0.85; }
  function leg(s, i, tall) {   /* the track from stop i to stop i + 1, as points */
    var p = s.stops[i].p, q = s.stops[i + 1].p, L = lane(s), P = pl(s.plat), c = stand(s, tall), A = PLACES[p].u, B = PLACES[q].u;
    if (s.dir === 'N') return p === 'CWR' ? [[c, P], [THROAT[2], P]].concat(s.plat === 2 ? [[0.54, -3.54]] : [], [[THROAT[3] + 0.005, BR], [LOOP[0], BR], [LOOP[1], BR - 0.5], [PLACES.HEX.u, BR - 0.5]]) : [[PLACES.HEX.u, BR - 0.5], [LOOP[2], BR - 0.5], [LOOP[3], BR], [B, BR]];
    if (s.dir === 'S') return p === 'FGT' ? [[A, BR], [LOOP[3], BR], [LOOP[2], BR + 0.5], [B, BR + 0.5]] : [[A, BR + 0.5], [LOOP[1], BR + 0.5], [LOOP[0], BR], [THROAT[3] + 0.005, BR]].concat(s.plat === 2 ? [[0.54, -3.54]] : [], [[THROAT[2], P], [c, P]]);
    if (q === 'CWR') return p === 'YRD' ? [[A, yardLane(s)], [0.65, yardLane(s)], [0.6, L], [THROAT[3], L], [THROAT[2], P], [c, P]] : s.dir === 'E' ? [[A, L], [THROAT[0], L], [THROAT[1], P], [c, P]] : [[A, L], [THROAT[3], L], [THROAT[2], P], [c, P]];
    if (p === 'CWR') return q === 'YRD' ? [[c, P], [THROAT[2], P], [THROAT[3], L], [0.575, L], [0.6, 0.5], [0.65, yardLane(s)], [B, yardLane(s)]] : s.dir === 'E' ? [[c, P], [THROAT[2], P], [THROAT[3], L], [B, L]] : [[c, P], [THROAT[1], P], [THROAT[0], L], [B, L]];
    return [[A, L], [B, L]];
  }
  function stand(s, tall) { return tall ? 0.36 + (s.plat - 1) * 0.03 : s.dir === 'W' ? 0.405 : 0.435; }
  function along(pts, f) {
    var d = [0], i; for (i = 1; i < pts.length; i++) d[i] = d[i - 1] + Math.abs(pts[i][0] - pts[i - 1][0]);
    var x = f * d[d.length - 1]; for (i = 1; i < pts.length - 1 && d[i] < x; i++);
    var k = d[i] === d[i - 1] ? 0 : (x - d[i - 1]) / (d[i] - d[i - 1]); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
  }
  /* { u, v, i, moving } at minute t, or null when the train is not on the line */
  function where(s, t, tall) {
    var e = s.e, n = e.length, first = s.dir === 'N' ? e[0].d - 3 : e[0].a - 0.4;
    if (t < first || t > e[n - 1].d + (s.dir === 'S' ? 2 : 0.4)) return null;
    for (var i = 0; i < n; i++) {
      if (t <= e[i].d || i === n - 1) {
        if (t >= e[i].a || i === 0) { var pt = i === n - 1 && n > 1 ? along(leg(s, i - 1, tall), 1) : along(leg(s, i, tall), 0); return { u: pt[0], v: pt[1], i: i, moving: false }; }
        var f = (t - e[i - 1].d) / Math.max(0.1, e[i].a - e[i - 1].d), w = f < 0.08 ? f * f / 0.16 + 0.0 : f; /* a touch of pulling away */
        var q = along(leg(s, i - 1, tall), f < 0.08 ? w : f - 0.04 * (1 - f) / 0.92); return { u: q[0], v: q[1], i: i, moving: true };
      }
    }
    return null;
  }

  /* ---------- the day so far: some trains are late ---------- */
  var WHY = ['Slow doors', 'A wheelchair ramp', 'Driver change', 'Crowding', 'A speed limit in the wet', 'Trespassers cleared', 'Slow to load', 'Signal test'];
  function start(seed, now) {
    var list = timetable(), r = rng(seed), log = [];
    list.forEach(function (s, i) {
      s.n = i; s.cars = s.kind === 'freight' ? 18 + Math.floor(r() * 9) : s.kind === 'express' ? (r() < 0.6 ? 8 : 5) : s.kind === 'branch' ? 2 : r() < 0.5 ? 4 : 8;
      s.unit = s.kind === 'freight' ? '66 ' + (100 + Math.floor(r() * 400)) : (s.kind === 'express' ? '802 ' : s.kind === 'branch' ? '156 ' : '385 ') + (100 + Math.floor(r() * 130));
      s.driver = ['Adeyemi', 'Brannigan', 'Castell', 'Dunmore', 'Eastlake', 'Farrow', 'Gwynne', 'Harkness', 'Iqbal', 'Jessop', 'Kowal', 'Lindqvist', 'Mbeki', 'Norrie', 'Okafor', 'Pellow', 'Rusk', 'Santoro', 'Tranter', 'Vance'][Math.floor(r() * 20)];
      var chance = s.e[0].a < now - 70 ? 0.3 : s.e[0].a < now ? 0.5 : s.e[0].a < now + 45 ? 0.3 : 0, k = s.e[0].a < now ? Math.floor(r() * (s.stops.length - 1)) : 0, by = 1 + Math.floor(r() * r() * 9), why = WHY[Math.floor(r() * WHY.length)];
      if (r() < chance && (s.e[k].d < now || !k)) { var ahead = s.e[k].d >= now; push(s, k, by, 'd'); if (s.e[k].d > now - 75 || ahead) log.push({ t: ahead ? now - 2 - r() * 26 : Math.min(now - 0.6, s.e[k].d), kind: 'delay', id: s.id, text: ahead ? 'In late from its last trip' : why + ' at ' + PLACES[s.stops[k].p].name, by: by }); }
    });
    return { list: list, log: log.sort(function (a, b) { return a.t - b.t; }), rand: r };
  }
  root.Sim = { PLACES: PLACES, KINDS: KINDS, REACH: REACH, WHY: WHY, GAP: GAP, hm: hm, hms: hms, at: at, late: late, push: push, snap: snap, put: put, refuse: refuse, clash: clash, conflicts: conflicts, ways: ways, where: where, leg: leg, start: start, timetable: timetable, lanes: { THROAT: THROAT, LOOP: LOOP, BR: BR } };
})(typeof window === 'undefined' ? globalThis : window);
