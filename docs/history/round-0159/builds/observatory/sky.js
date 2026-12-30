/* The sky, worked out in the browser: Sun, Moon, planets and a short list of faint things, for one place.
   No service, no data file. Good to a minute or two for the Sun, a few minutes for the Moon, a fraction of a degree for planets
   (Sun and Moon: the Astronomical Almanac's low-precision series and Schlyter's lunar terms; planets: JPL's approximate elements, 1800 to 2050). */
(function (root) {
  'use strict';
  var R = Math.PI / 180, DAY = 864e5;
  function sin(d) { return Math.sin(d * R); }
  function cos(d) { return Math.cos(d * R); }
  function rev(d) { return ((d % 360) + 360) % 360; }
  function days(t) { return t / DAY - 10957.5; }                       /* since J2000.0 */

  function equatorial(lon, lat, d) {
    var e = 23.4393 - 3.563e-7 * d, x = cos(lat) * cos(lon), y = cos(lat) * sin(lon), z = sin(lat);
    var ye = y * cos(e) - z * sin(e), ze = y * sin(e) + z * cos(e);
    return { ra: rev(Math.atan2(ye, x) / R), dec: Math.asin(Math.max(-1, Math.min(1, ze))) / R };
  }
  function sun(t) {
    var d = days(t), g = 357.529 + 0.98560028 * d, L = 280.459 + 0.98564736 * d;
    var lon = L + 1.915 * sin(g) + 0.020 * sin(2 * g), p = equatorial(lon, 0, d);
    p.lon = rev(lon); return p;
  }
  function moon(t) {
    var d = days(t) + 1.5;                                             /* Schlyter's day 0 is 1999 Dec 31.0 */
    var N = 125.1228 - 0.0529538083 * d, i = 5.1454, w = 318.0634 + 0.1643573223 * d, a = 60.2666, e = 0.0549, M = rev(115.3654 + 13.0649929509 * d);
    var E = M + e / R * sin(M) * (1 + e * cos(M));
    for (var k = 0; k < 3; k++) E = E - (E - e / R * sin(E) - M) / (1 - e * cos(E));
    var xv = a * (cos(E) - e), yv = a * Math.sqrt(1 - e * e) * sin(E), v = Math.atan2(yv, xv) / R, r = Math.hypot(xv, yv), u = v + w;
    var xh = r * (cos(N) * cos(u) - sin(N) * sin(u) * cos(i)), yh = r * (sin(N) * cos(u) + cos(N) * sin(u) * cos(i)), zh = r * sin(u) * sin(i);
    var lon = Math.atan2(yh, xh) / R, lat = Math.atan2(zh, Math.hypot(xh, yh)) / R;
    var Ms = 356.0470 + 0.9856002585 * d, Ls = 282.9404 + 4.70935e-5 * d + Ms, Lm = N + w + M, D = Lm - Ls, F = Lm - N;
    lon += -1.274 * sin(M - 2 * D) + 0.658 * sin(2 * D) - 0.186 * sin(Ms) - 0.059 * sin(2 * M - 2 * D) - 0.057 * sin(M - 2 * D + Ms) + 0.053 * sin(M + 2 * D)
      + 0.046 * sin(2 * D - Ms) + 0.041 * sin(M - Ms) - 0.035 * sin(D) - 0.031 * sin(M + Ms) - 0.015 * sin(2 * F - 2 * D) + 0.011 * sin(M - 4 * D);
    lat += -0.173 * sin(F - 2 * D) - 0.055 * sin(M - F - 2 * D) - 0.046 * sin(M + F - 2 * D) + 0.033 * sin(F + 2 * D) + 0.017 * sin(2 * M + F);
    var p = equatorial(lon, lat, d - 1.5), s = sun(t).lon;
    p.age = rev(lon - s);                                               /* 0 new, 90 first quarter, 180 full */
    p.lit = (1 - cos(lat) * cos(lon - s)) / 2;
    p.parallax = Math.asin(1 / r) / R;
    return p;
  }

  /* a (au), e, I, L, long. perihelion, long. node, and each one's change in a century */
  var EL = {
    Earth: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
    Venus: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
    Mars: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
    Jupiter: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
    Saturn: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]
  };
  function helio(name, T) {
    var q = EL[name], a = q[0] + q[6] * T, e = q[1] + q[7] * T, I = q[2] + q[8] * T, L = q[3] + q[9] * T, P = q[4] + q[10] * T, N = q[5] + q[11] * T, w = P - N, M = rev(L - P), E = M;
    for (var k = 0; k < 6; k++) E = E - (E - e / R * sin(E) - M) / (1 - e * cos(E));
    var x = a * (cos(E) - e), y = a * Math.sqrt(1 - e * e) * sin(E);
    return [(cos(w) * cos(N) - sin(w) * sin(N) * cos(I)) * x + (-sin(w) * cos(N) - cos(w) * sin(N) * cos(I)) * y,
      (cos(w) * sin(N) + sin(w) * cos(N) * cos(I)) * x + (-sin(w) * sin(N) + cos(w) * cos(N) * cos(I)) * y, sin(w) * sin(I) * x + cos(w) * sin(I) * y];
  }
  function planet(name, t) {
    var T = days(t) / 36525, p = helio(name, T), o = helio('Earth', T), x = p[0] - o[0], y = p[1] - o[1], z = p[2] - o[2];
    return equatorial(Math.atan2(y, x) / R, Math.atan2(z, Math.hypot(x, y)) / R, 0);
  }

  function altitude(p, t, place) {
    var lst = rev(280.46061837 + 360.98564736629 * days(t) + place.lon);
    return Math.asin(sin(place.lat) * sin(p.dec) + cos(place.lat) * cos(p.dec) * cos(lst - p.ra)) / R;
  }
  function sunAlt(t, place) { return altitude(sun(t), t, place); }
  function moonAlt(t, place) { var m = moon(t), h = altitude(m, t, place); return h - m.parallax * cos(h); }

  /* where a function of time goes through a value, between two times that lie on either side of it */
  function crossing(f, a, b, level) {
    var up = f(b) > f(a);
    for (var i = 0; i < 14; i++) { var m = (a + b) / 2; if ((f(m) > level) === up) b = m; else a = m; }
    return (a + b) / 2;
  }
  /* minutes the place's clock is ahead of UTC at a moment */
  var fmts = {};
  function offset(t, zone) {
    var f = fmts[zone] || (fmts[zone] = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }));
    var o = {}; f.formatToParts(new Date(t)).forEach(function (x) { o[x.type] = +x.value; });
    return Math.round((Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute) - Math.floor(t / 6e4) * 6e4) / 6e4);
  }
  /* noon by the clock of the place, on a date written 2027-01-14 */
  function noon(iso, place) {
    var p = iso.split('-'), t = Date.UTC(+p[0], p[1] - 1, +p[2], 12);
    return t - offset(t, place.zone) * 6e4;
  }
  function isoOf(t, place) { return new Date(t + offset(t, place.zone) * 6e4).toISOString().slice(0, 10); }
  function addDays(iso, n) { var p = iso.split('-'); return new Date(Date.UTC(+p[0], p[1] - 1, +p[2] + n)).toISOString().slice(0, 10); }

  var DOWN = { set: -0.833, dusk: -6, sea: -12, dark: -18 };
  /* one night, from noon to noon: every time in ms, or null when it doesn't happen */
  function night(iso, place) {
    var a = noon(iso, place), n = { iso: iso, noon: a }, f = function (t) { return sunAlt(t, place); }, mid = a, low = 99, t, h;
    for (t = a + 6 * 36e5; t <= a + 18 * 36e5; t += 6e5) { h = f(t); if (h < low) { low = h; mid = t; } }
    n.mid = mid; n.low = low;
    Object.keys(DOWN).forEach(function (k) {
      n[k] = low < DOWN[k] ? [crossing(f, a, mid, DOWN[k]), crossing(f, mid, a + DAY, DOWN[k])] : null;
    });
    var g = function (u) { return moonAlt(u, place) + 0.6; }, prev = g(a), start = prev > 0 ? a : null;
    n.moon = [];
    for (t = a + 18e5; t <= a + DAY; t += 18e5) {
      h = g(t);
      if ((h > 0) !== (prev > 0)) { var c = crossing(g, t - 18e5, t, 0); if (h > 0) start = c; else { n.moon.push([start, c]); start = null; } }
      prev = h;
    }
    if (start !== null) n.moon.push([start, a + DAY]);
    var m = moon(mid); n.lit = m.lit; n.age = m.age;
    n.darkMs = n.dark ? n.dark[1] - n.dark[0] : 0;
    /* a Moon under a tenth lit spoils nothing: it is counted as no Moon */
    n.free = n.dark ? free(n.dark, n.lit < 0.1 ? [] : n.moon) : [];
    n.freeMs = n.free.reduce(function (s, x) { return s + x[1] - x[0]; }, 0);
    return n;
  }
  function free(span, blocks) {
    var out = [], at = span[0];
    blocks.forEach(function (b) { if (b[1] <= at || b[0] >= span[1]) return; if (b[0] > at) out.push([at, b[0]]); at = Math.max(at, b[1]); });
    if (at < span[1]) out.push([at, span[1]]);
    return out.filter(function (x) { return x[1] - x[0] > 6e5; });
  }
  /* when something stands highest in a stretch of time */
  function best(at, span, place) {
    var top = -90, when = span[0];
    for (var t = span[0]; t <= span[1]; t += 9e5) { var h = altitude(at(t), t, place); if (h > top) { top = h; when = t; } }
    return { alt: top, at: when };
  }
  root.Sky = { sun: sun, moon: moon, planet: planet, altitude: altitude, sunAlt: sunAlt, moonAlt: moonAlt, night: night, best: best, noon: noon, offset: offset, isoOf: isoOf, addDays: addDays, planets: ['Venus', 'Mars', 'Jupiter', 'Saturn'] };
})(typeof window === 'undefined' ? globalThis : window);
