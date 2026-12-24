/* Fathom's data: one invented diver's season. Every figure on screen comes from here or is worked out from it. */
(function () {
  var F = window.Fathom = {};
  F.today = '2026-12-10';
  F.names = { CWTB: 'Bi-Fins', FIM: 'Free Immersion', CNF: 'No Fins' };

  /* one line a day at sea: date, place, water °C, buddy, dives as "discipline depth", and what was written afterwards */
  var days = [
    ['2026-04-12', 'Almyros Cove', 17, 'Theo', 'FIM 12.4, FIM 16.0, CWTB 18.2', 'First day back. Cold hands, slow ears.'],
    ['2026-04-26', 'Almyros Cove', 17, 'Theo', 'FIM 15.1, CWTB 19.6, CWTB 21.3', ''],
    ['2026-05-10', 'Kitries Wall', 18, 'Lena', 'FIM 14.8, FIM 20.2, CWTB 22.9, CNF 14.6', 'No fins feels honest. Arms late on the first pull.'],
    ['2026-05-24', 'Kitries Wall', 19, 'Theo', 'FIM 18.0, CWTB 24.1, CWTB 25.5', ''],
    ['2026-06-07', 'Deep Buoy', 21, 'Theo', 'FIM 20.4, CWTB 26.8, CWTB 27.2, CNF 17.3', 'First time on the deep line. Quiet down there.'],
    ['2026-06-21', 'Deep Buoy', 22, 'Lena', 'FIM 19.9, FIM 24.6, CWTB 28.8', ''],
    ['2026-07-05', 'Deep Buoy', 24, 'Theo', 'FIM 22.3, CWTB 29.4, CWTB 30.6', 'Thirty. Hung a second at the plate just to look up.'],
    ['2026-07-19', 'Kitries Wall', 25, 'Lena', 'CNF 18.8, CNF 21.0, FIM 25.2', ''],
    ['2026-08-02', 'Deep Buoy', 26, 'Theo', 'FIM 23.7, CWTB 31.2, CWTB 32.0, FIM 26.0', ''],
    ['2026-08-23', 'Deep Buoy', 27, 'Theo', 'FIM 24.4, CWTB 30.8, CWTB 33.5', 'Mouthfill held to the plate for the first time.'],
    ['2026-09-06', 'Deep Buoy', 26, 'Lena', 'FIM 25.0, CWTB 33.1, CWTB 34.9', ''],
    ['2026-09-27', 'Deep Buoy', 25, 'Theo', 'FIM 26.2, CWTB 35.6, CNF 23.4', ''],
    ['2026-10-11', 'Deep Buoy', 23, 'Theo', 'FIM 24.8, CWTB 34.2, CWTB 36.7', 'Long freefall. Counted to nineteen.'],
    ['2026-10-25', 'Deep Buoy', 22, 'Lena', 'FIM 27.5, CWTB 37.3, FIM 28.0', ''],
    ['2026-11-08', 'Deep Buoy', 20, 'Theo', 'FIM 25.5, CWTB 37.9, CWTB 38.4', 'Best of the season. Ears closed the moment I touched.'],
    ['2026-11-22', 'Deep Buoy', 19, 'Theo', 'FIM 26.1, CWTB 38.1, CWTB 36.4', 'Same wall, same place. No air left to push.'],
    ['2026-12-06', 'Deep Buoy', 18, 'Theo', 'FIM 22.0, CWTB 38.0, CWTB 37.8, FIM 20.5', 'Turned early again. Legs fine, head fine, ears shut at 37.']
  ];
  /* a dive's shape from its depth: finning down, then the freefall past 18 m, a touch, and a steady way up */
  function shape(d, disc, n) {
    var down = { CWTB: 0.98, FIM: 0.78, CNF: 0.7 }[disc] + (n % 3) * 0.02, up = { CWTB: 1.02, FIM: 0.86, CNF: 0.76 }[disc] - (n % 4) * 0.015;
    var fall = Math.min(d, 18 + (n % 4)), t1 = fall / down, t2 = t1 + (d - fall) / (down * 1.08), hang = 1 + (n % 3), t3 = t2 + hang, t4 = t3 + d / up;
    return { fall: fall, turnAt: t2, leave: t3, time: Math.round(t4), down: down, up: up, end: t4,
      at: function (t) {
        if (t <= 0 || t >= t4) return 0;
        if (t < t1) return fall * Math.pow(t / t1, 1.12);
        if (t < t2) return fall + (d - fall) * (t - t1) / (t2 - t1);
        if (t < t3) return d;
        var k = (t - t3) / (t4 - t3); return d * (1 - (k < 0.82 ? k * 1.05 : 0.861 + (k - 0.82) * 0.772));
      } };
  }
  var n = 0; F.dives = []; F.days = [];
  days.forEach(function (row) {
    var day = { date: row[0], place: row[1], temp: row[2], buddy: row[3], note: row[5], dives: [] }, clock = 9 * 60 + 40;
    row[4].split(', ').forEach(function (s, i, all) {
      var p = s.split(' '), d = parseFloat(p[1]), sh = shape(d, p[0], n), dive = { id: 'd' + n, no: n + 1, date: row[0], place: row[1], buddy: row[3], disc: p[0], depth: d, shape: sh, time: sh.time,
        temp: row[2] - (d > 25 ? 3 : d > 15 ? 1 : 0), at: Math.floor(clock / 60) + ':' + ('0' + clock % 60).slice(-2), note: i === all.length - 1 ? row[5] : '',
        rest: i ? Math.max(5, Math.round(d / 5) + 2 + n % 3) : null, fill: d > 28 ? (d > 36 ? 24 : 22) : null };
      clock += 9 + Math.round(d / 4); n++; day.dives.push(dive); F.dives.push(dive);
    });
    day.max = Math.max.apply(null, day.dives.map(function (x) { return x.depth; })); F.days.push(day);
  });
  F.best = F.dives.reduce(function (a, b) { return b.depth > a.depth ? b : a; });
  F.dive = function (id) { return F.dives.filter(function (x) { return x.id === id; })[0]; };
  F.find = function (date, depth) { return F.dives.filter(function (x) { return x.date === date && x.depth === depth; })[0]; };

  /* dry holds, longest of each month, and when the first contraction came */
  F.statics = { labels: ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'], hold: [178, 190, 204, 211, 218, 232, 241, 252], first: [94, 102, 115, 121, 128, 142, 151, 164] };
  F.bestHold = 252;

  /* today's table: eight holds at half the best, fifteen seconds less rest each time */
  F.table = { name: 'CO₂ Table', hold: 125, breathe: 120, rests: [135, 120, 105, 90, 75, 60, 45] };
  F.lastFirst = [101, 97, 95, 90, 88, 84, 79, 77];   /* last week's first contraction in each hold */

  F.plan = [
    { date: '2026-12-07', what: 'O₂ Table', more: '8 holds, rest 2:00', kind: 'dry', done: true },
    { date: '2026-12-08', what: 'Ribs and Diaphragm', more: '20 min on the floor', kind: 'body', done: true },
    { date: '2026-12-10', what: 'CO₂ Table', more: '8 holds of 2:05', kind: 'dry' },
    { date: '2026-12-12', what: '40 m Attempt', more: 'Deep Buoy, 9:30 with Theo', kind: 'sea' },
    { date: '2026-12-13', what: 'Easy Swim', more: '40 min, no holds', kind: 'body' },
    { date: '2026-12-15', what: 'CO₂ Table', more: '8 holds of 2:10', kind: 'dry' },
    { date: '2026-12-19', what: 'Line Diving', more: 'Deep Buoy, three to 30 m', kind: 'sea' }
  ];
  F.change = {
    '2026-12-12': { what: 'Three Dives to 28 m', more: 'Deep Buoy, 9:30 with Theo. Fill at 18 m, stop at 28', kind: 'sea' },
    '2026-12-13': { what: 'Dry Mouthfill Drill', more: '12 min, then the easy swim', kind: 'body' },
    '2026-12-19': { what: '40 m Attempt', more: 'Deep Buoy, only if Saturday’s fills held', kind: 'sea' }
  };
})();
