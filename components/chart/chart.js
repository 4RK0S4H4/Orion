/* Charts (decisions 0051, 0118, 0140): the charts pack, the one place Orion draws a chart.
     <figure class="s4-chart" data-type="column" data-labels="Jun,Jul,Aug" data-values="820,640,910" data-format="currency:USD" data-name="Spending">
       <figcaption class="s4-chart-title">Spending by Month <span class="s4-chart-subtitle">August was the highest since March.</span></figcaption>
     </figure>
   Types: line, area, column (default), bar (lying down), donut, scatter, histogram, heat. data-stack stacks columns, bars and
   areas. S4.chart(el, { labels, series: [{ name, values }], refs }) draws or redraws; a chart redraws when its box changes size.
   What it promises (0140): a missing value (null, "", NaN, a word) is missing: nothing is drawn, the table and the readout say
   No Data, and it is in no total and no scale. Labels that are ISO dates sit at their true distance in time and are written in
   the page's language. No two labels touch. Nothing is dropped without saying so on the chart. Thousands of points are thinned
   to what a screen can show, drawn as one path a series, with one listener for the whole plot; the table is built when it is
   opened. A type or data it cannot draw truthfully shows the numbers as a table instead, and says why in the console.
   The drawing is built outside the page and put in once, left to right; right-to-left mirrors it as a whole. */
(function () {
  var S4 = window.S4, NS = 'http://www.w3.org/2000/svg', uid = 0, SMOOTH = 0.6, H1 = 36e5, D1 = 864e5, MAX = 6, THICK = 16, RING = 184;
  var booting = document.readyState !== 'complete';
  window.addEventListener('load', function () { requestAnimationFrame(function () { booting = false; }); });
  function warn(el, text) { if (el._s4said !== text) console.warn('S4 chart' + (el.id ? ' #' + el.id : '') + ': ' + text); el._s4said = text; }

  /* ---------- small parts ---------- */
  /* where a number stands on its point, in % of its own size */
  var AT = { top: [-50, -100], end: [0, -50], before: [-100, -50], middle: [-50, -50], centre: [-50, -78], under: [-50, 30] };
  function svgEl(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function h(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  function mine(e) { return S4.util.own(e); }   /* what Orion drew: a copy of the figure is drawn afresh (0138) */
  function own(el, cls) { return el.querySelector(':scope > .' + cls); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function max(a) { return a.reduce(function (x, y) { return y > x ? y : x; }, -Infinity); }   /* never apply(): thousands of values */
  function min(a) { return a.reduce(function (x, y) { return y < x ? y : x; }, Infinity); }
  function known(v) { return v != null; }
  function add(a, b) { return a + (b || 0); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- reading: missing is missing ---------- */
  function num(v) { if (typeof v === 'string') v = v.trim() === '' ? NaN : +v; return typeof v === 'number' && isFinite(v) ? v : null; }
  function list(s) { return s == null || s === '' ? [] : s.split(',').map(function (x) { return x.trim(); }); }
  var ISO = /^(\d{4})-(\d\d)(?:-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d)(?:\.\d+)?)?(Z|[+-]\d\d:?\d\d)?)?)?$/;
  /* labels as moments, or null when one of them is no date. A date is the day it says wherever the reader is; a moment with a
     zone (or a Date) is shown in the reader's own time, unless every one is midnight UTC, which is how dates arrive as numbers */
  function times(labels, loose) {
    var out = [], zoned = false, whole = true, month = true, i, m, l, t;
    for (i = 0; i < labels.length; i++) {
      l = labels[i]; m = typeof l === 'string' && ISO.exec(l);
      if (m && !m[7]) { t = Date.UTC(m[1], m[2] - 1, m[3] || 1, m[4] || 0, m[5] || 0, m[6] || 0); if (m[3]) month = false; }
      else if (m || l instanceof Date || loose) { t = +new Date(m ? l.replace(' ', 'T') : l); zoned = true; month = false; }
      else return null;
      if (isNaN(t)) return null;
      if (t % D1) whole = false;
      out.push(t);
    }
    if (zoned && !whole) out = out.map(function (t) { return t - new Date(t).getTimezoneOffset() * 6e4; });
    out.by = month ? 2 : whole ? 1 : 0;   /* what one label names: a month, a day, a moment */
    return out.length ? out : null;
  }
  function dates(el, o) { o.timeZone = 'UTC'; return S4.util.intl(el, 'DateTimeFormat', o).format; }
  function numbers(el, spec, compact) {
    var p = String(spec || 'number').split(':'), o = p[0] === 'currency' ? { style: 'currency', currency: p[1] || 'USD', maximumFractionDigits: 2 } : p[0] === 'percent' ? { style: 'percent', maximumFractionDigits: 1 } : { maximumFractionDigits: 2 };
    if (compact && p[0] !== 'percent') { o.notation = 'compact'; o.maximumFractionDigits = 1; }
    var nf = S4.util.intl(el, 'NumberFormat', o), none = S4.util.words(el)('No Data');
    return function (v) { return v == null ? none : nf.format(v); };
  }
  function read(el) {
    var raw = el._s4data || {}, get = function (a) { return el.getAttribute('data-' + a); };
    var json = function (a) { try { return JSON.parse(get(a)); } catch (e) { warn(el, 'data-' + a + ' is not JSON'); return []; } };
    var m = { type: get('type') || 'column', stack: el.hasAttribute('data-stack'), labels: (raw.labels || (raw.series ? [] : list(get('labels')))).slice(), t: null };
    m.series = (raw.series || (get('series') ? json('series') : [{ name: get('name'), values: list(get('values')) }]) || []).map(function (s, i) {
      return { name: s.name || '', ci: i, points: s.points || null, values: (s.values || []).map(num) };
    });
    m.refs = raw.refs || (get('refs') ? json('refs') : []);
    m.count = Math.max(m.labels.length, max(m.series.map(function (s) { return s.values.length; }).concat(0)));
    if (m.labels.length && m.labels.length < m.count && m.type !== 'histogram') warn(el, m.count + ' values, ' + m.labels.length + ' labels; the rest are numbered');
    while (m.labels.length < m.count) m.labels.push(String(m.labels.length + 1));
    m.series.forEach(function (s) { while (s.values.length < m.count) s.values.push(null); });
    var axis = get('axis');
    if (axis !== 'even' && m.type !== 'histogram' && m.type !== 'scatter') m.t = times(m.labels, axis === 'time');
    if (axis === 'time' && !m.t && m.labels.length) warn(el, 'data-axis="time" needs dates as labels');
    if (m.t && m.t.some(function (t, i) { return i && t < m.t[i - 1]; })) {   /* time runs one way */
      var by = m.t.by, order = m.t.map(function (t, i) { return i; }).sort(function (a, b) { return m.t[a] - m.t[b]; }), turn = function (a) { return order.map(function (i) { return a[i]; }); };
      m.t = turn(m.t); m.t.by = by; m.labels = turn(m.labels); m.series.forEach(function (s) { s.values = turn(s.values); });
    }
    var full = m.t && dates(el, m.t.by === 2 ? { month: 'long', year: 'numeric' } : m.t.by ? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    m.text = function (i) { return full ? full(m.t[i]) : String(m.labels[i]); };
    m.W = S4.util.words(el); m.fmt = numbers(el, get('format')); m.short = numbers(el, get('format'), true); m.none = m.fmt();
    return m;
  }
  /* parts past the limit become one part named Other, the largest kept (only where a sum is true: parts of a total) */
  function fold(m, parts, limit, size, sum) {
    if (parts.length <= limit) return parts;
    var keep = parts.slice().sort(function (a, b) { return size(b) - size(a); }).slice(0, limit - 1), rest = parts.filter(function (p) { return keep.indexOf(p) < 0; });
    var out = parts.filter(function (p) { return keep.indexOf(p) >= 0; });
    var o = sum(rest); o.name = m.W('Other ({n})', { n: rest.length }); out.push(o);
    return out.map(function (p, i) { p.ci = i; return p; });
  }

  /* ---------- the width of words, without asking the page for each (GitHub #52) ---------- */
  /* One look at the chart's three text styles (in the svg they are drawn in, so any face, size, weight, spacing and tabular
     figures are the real ones), then every label is measured on a canvas and remembered. A canvas has no tabular figures, so
     digits take the width the page gave them. */
  var FACES = ['s4-chart-axis', 's4-chart-name', 's4-chart-value'], pens = {}, ctx = null;
  function ruler(el) {
    var box = svgEl('svg', { class: 's4-chart-probe', 'aria-hidden': 'true', width: 0, height: 0 }, el), T = FACES.map(function (c) { var t = svgEl('text', { class: c }, box); t.textContent = '0000000000'; return t; });
    box.style.cssText = 'position:absolute;visibility:hidden';
    var elW = el.clientWidth, css = getComputedStyle(el); if (!elW && ro) { box.remove(); return null; }   /* in a hidden screen */
    var P = T.map(function (t) {
      var cs = getComputedStyle(t), font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily, gap = parseFloat(cs.letterSpacing) || 0, digit = t.getComputedTextLength() / 10 || parseFloat(cs.fontSize) * 0.64, k = font + gap + '/' + digit;
      return pens[k] || (pens[k] = { k: k, font: font, gap: gap, digit: digit, seen: new Map() });
    });
    return {
      w: elW - (parseFloat(css.paddingLeft) || 0) - (parseFloat(css.paddingRight) || 0), rtl: css.direction === 'rtl', id: P[0].k, done: function () { box.remove(); },
      tw: function (s, cls) {
        var p = P[Math.max(0, FACES.indexOf(cls))], w; s = String(s); w = p.seen.get(s);
        if (w == null) {
          ctx = ctx || document.createElement('canvas').getContext('2d'); if (ctx.font !== p.set) { ctx.font = p.font; p.set = ctx.font; }
          var figures = 0, rest = s.replace(/[0-9]/g, function () { figures++; return ''; });
          w = ctx.measureText(rest).width + figures * p.digit + rest.length * p.gap; if (p.seen.size > 4000) p.seen.clear(); p.seen.set(s, w);
        }
        return w;
      }
    };
  }

  /* ---------- drawing parts ---------- */
  /* a gentle curve: monotone (it never passes a value), its handles at SMOOTH of their full length */
  function curve(P, cont) {
    var n = P.length, d = [], m = [], i, s = (cont ? 'L' : 'M') + r1(P[0][0]) + ' ' + r1(P[0][1]);
    if (n < 3 || (P[n - 1][0] - P[0][0]) / n < 5) { for (i = 1; i < n; i++) s += 'L' + r1(P[i][0]) + ' ' + r1(P[i][1]); return s; }   /* packed points: straight between them */
    for (i = 0; i < n - 1; i++) d[i] = (P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0] || 1);
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (i = 0; i < n - 1; i++) {
      if (!d[i]) { m[i] = m[i + 1] = 0; continue; }
      var a = m[i] / d[i], b = m[i + 1] / d[i], q = a * a + b * b;
      if (q > 9) { q = 3 / Math.sqrt(q); m[i] = q * a * d[i]; m[i + 1] = q * b * d[i]; }
    }
    for (i = 0; i < n - 1; i++) {
      var w = (P[i + 1][0] - P[i][0]) / 3 * SMOOTH;
      s += 'C' + r1(P[i][0] + w) + ' ' + r1(P[i][1] + m[i] * w) + ' ' + r1(P[i + 1][0] - w) + ' ' + r1(P[i + 1][1] - m[i + 1] * w) + ' ' + r1(P[i + 1][0]) + ' ' + r1(P[i + 1][1]);
    }
    return s;
  }
  /* the unbroken runs of a series ([x, y] or null): a missing point ends one. A run with more points than the screen has room
     for keeps, in each pixel, its first, lowest, highest and last: the picture is the same, the path is short */
  function runs(P) {
    var out = [], cur = null;
    P.forEach(function (p) { if (!p) cur = null; else if (cur) cur.push(p); else out.push(cur = [p]); });
    return out.map(function (R) {
      if (R.length < 600 || R.length < 3 * (R[R.length - 1][0] - R[0][0])) return R;
      var keep = [], i = 0;
      while (i < R.length) {
        var x = Math.floor(R[i][0]), a = i, lo = i, hi = i;
        for (; i < R.length && Math.floor(R[i][0]) === x; i++) { if (R[i][1] < R[lo][1]) lo = i; if (R[i][1] > R[hi][1]) hi = i; }
        [a, Math.min(lo, hi), Math.max(lo, hi), i - 1].forEach(function (k) { if (keep[keep.length - 1] !== R[k]) keep.push(R[k]); });
      }
      return keep;
    });
  }
  /* a bar with a round data end and a square foot, up (dir 1), down (-1) or along (0). The round end takes at most half its
     length; a bar shorter than it is thick keeps small corners, so it reads as a stub, never a half disc (GitHub #38) */
  function bar(x, y, w, hh, dir, round) {
    var len = dir ? hh : w, th = dir ? w : hh, r = round ? Math.min(round, len < th ? len / 4 : th / 2) : 0;
    x = r1(x); y = r1(y); w = r1(w); hh = r1(hh); r = r1(r);
    if (!r) return 'M' + x + ' ' + y + 'h' + w + 'v' + hh + 'h' + -w + 'Z';
    var arc = function (a, b, dx, dy) { return 'a' + r + ' ' + r + ' 0 0 ' + a + ' ' + r1(dx * r) + ' ' + r1(dy * r); };
    if (dir > 0) return 'M' + x + ' ' + r1(y + hh) + 'V' + r1(y + r) + arc(1, 0, 1, -1) + 'h' + r1(w - 2 * r) + arc(1, 0, 1, 1) + 'V' + r1(y + hh) + 'Z';
    if (dir < 0) return 'M' + x + ' ' + y + 'V' + r1(y + hh - r) + arc(0, 0, 1, 1) + 'h' + r1(w - 2 * r) + arc(0, 0, 1, -1) + 'V' + y + 'Z';
    return 'M' + x + ' ' + y + 'H' + r1(x + w - r) + arc(1, 0, 1, 1) + 'v' + r1(hh - 2 * r) + arc(1, 0, -1, 1) + 'H' + x + 'Z';
  }
  /* points of a scatter: a shape for each series as well as its color */
  function glyph(k, x, y, r) {
    x = r1(x); y = r1(y);
    if (k % 3 === 1) { r *= 1.25; return 'M' + x + ' ' + r1(y - r) + 'l' + r + ' ' + r + 'l' + -r + ' ' + r + 'l' + -r + ' ' + -r + 'Z'; }
    if (k % 3 === 2) { r *= 1.15; return 'M' + x + ' ' + r1(y - r) + 'l' + r1(r) + ' ' + r1(r * 1.8) + 'h' + r1(-2 * r) + 'Z'; }
    return 'M' + r1(x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0Z';
  }
  function nice(raw, ints) {
    var pow = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / pow, s = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow;
    return ints ? Math.max(1, s % 1 ? Math.ceil(s) : s) : s;   /* things that are counted have no half */
  }
  function ticks(lo, hi, want, ints) {
    var step = nice((hi - lo || 1) / want, ints), out = [];
    for (var v = Math.floor(lo / step + 1e-9) * step; v < hi + step * 0.999; v += step) out.push(+v.toPrecision(12));
    return out;
  }
  function whole(m) { return m.series.every(function (s) { return s.values.every(function (v) { return v == null || v % 1 === 0; }); }); }
  function lines(s, room, tw) {   /* words that do not fit go on more lines: never cut, never split */
    var out = [], cur = '';
    String(s).split(/\s+/).forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (cur && tw(t) > room) { out.push(cur); cur = w; } else cur = t; });
    out.push(cur); return out;
  }

  /* ---------- the axis along the bottom ---------- */
  /* how far along a moment is: months are named as months, so they stand a month apart, not 28 or 31 days */
  function along(ts) { return ts.by === 2 ? function (t) { var d = new Date(t); return (d.getUTCFullYear() * 12 + d.getUTCMonth() + (d.getUTCDate() - 1) / 31) * 30 * D1; } : function (t) { return t; }; }
  /* where labels go: each under its point but inside the box. The first and the last (end) always stay and what would touch
     them gives way (GitHub #46); null when two of the others would touch, so the caller tries fewer */
  function settle(items, tw, W, gap) {
    var out = [], hit = function (a, b) { return b.at - b.w / 2 < a.at + a.w / 2 + gap; };
    for (var i = 0; i < items.length; i++) {
      var it = items[i]; it.w = tw(it.s); it.at = clamp(it.x, it.w / 2, W - it.w / 2);
      if (it.end) while (out.length > 1 && hit(out[out.length - 1], it)) out.pop();
      if (!out.length || !hit(out[out.length - 1], it)) out.push(it);
      else if (!it.end && !out[0].loose) return null;
      else if (!it.end && out.length > 1) return null;
    }
    return out;
  }
  /* the finest even thinning whose labels do not touch */
  function thinned(count, item, tw, W) {
    for (var k = Math.max(1, Math.ceil(count / (W / 18))); count; k++) {
      var items = []; for (var i = 0; i < count - 1; i += k) items.push(item(i));
      var last = item(count - 1); last.end = true; items.push(last);
      var got = settle(items, tw, W, 10); if (got) return got;
    }
    return [];
  }
  /* time: a mark every so many minutes, days (from the first point), months or years, the finest that fits; a second line names
     the day, month or year where it begins. Level: 0 time, 1 day, 2 month, 3 year */
  var UNITS = [1, 5, 15, 30, 60, 180, 360, 720].map(function (n) { return [0, n * 6e4, n * 6e4]; }).concat([1, 2, 7, 14].map(function (n) { return [1, n * D1, n * D1]; }),
    [1, 2, 3, 6].map(function (n) { return [2, n, n * 28 * D1]; }), [1, 2, 5, 10, 20, 50, 100].map(function (n) { return [3, n * 12, n * 365 * D1]; }));
  function when(level, u, el) { return dates(el, [u && u % H1 ? { hour: 'numeric', minute: '2-digit' } : { hour: 'numeric' }, { day: 'numeric' }, { month: 'short' }, { year: 'numeric' }][level]); }
  /* the second line, once it is known which labels stand: the day, month or year, under the first label it is true for */
  function subs(items, level, el, tw, W) {
    var g = [dates(el, { day: 'numeric', month: 'short' }), dates(el, { month: 'short' }), dates(el, { year: 'numeric' })][level], gy = dates(el, { month: 'short', year: 'numeric' }), k0 = null, y0 = null, end = -Infinity;
    if (g) items.forEach(function (it) {
      var d = new Date(it.t), y = d.getUTCFullYear(), k = level === 0 ? Math.floor(it.t / D1) : level === 1 ? y * 12 + d.getUTCMonth() : y;
      if (k !== k0) { var t = level === 1 && y !== y0 ? gy(it.t) : g(it.t), w = tw(t), x = clamp(it.x, w / 2, W - w / 2), to = Math.max(x, end + 8 + w / 2); if (to - x < 24 && to + w / 2 <= W) { it.sub = t; it.subAt = to; end = to + w / 2; } }   /* two short months side by side step apart */
      k0 = k; y0 = y;
    });
    return items;
  }
  function marksIn(u, t0, t1) {
    var out = [], t;
    if (u[0] < 2) { t = u[0] ? Math.ceil(t0 / D1) * D1 : Math.ceil(t0 / u[1]) * u[1]; for (; t <= t1 && out.length < 400; t += u[1]) out.push(t); return out; }
    var d = new Date(t0), k = Math.floor((d.getUTCFullYear() * 12 + d.getUTCMonth()) / u[1]) * u[1];
    for (; (t = Date.UTC(Math.floor(k / 12), k % 12)) <= t1; k += u[1]) if (t >= t0) out.push(t);
    return out;
  }
  function timeAxis(ts, X, tw, W, el, atPoints) {
    var n = ts.length, t0 = ts[0], t1 = ts[n - 1], gap = min(ts.slice(1).map(function (t, i) { return t - ts[i] || Infinity; }).concat(n > 1 ? Infinity : D1)), native = gap >= 360 * D1 ? 3 : gap >= 27 * D1 ? 2 : gap >= D1 ? 1 : 0;
    if (atPoints && (n < 40 || native > 1 || atPoints > 1)) { var name = when(native, gap, el); return subs(thinned(n, function (i) { return { t: ts[i], x: X(ts[i]), s: name(ts[i]) }; }, tw, W), native, el, tw, W); }   /* a few columns: a label belongs to its column */
    for (var i = 0; i < UNITS.length; i++) {
      var u = UNITS[i], lv = u[0]; if (u[2] < gap * 0.9 || (t1 - t0) / u[2] > W / 18) continue;
      /* the ends say their own day, month or minute where the marks between them are coarser than that */
      var f = when(lv, u[1], el), own = lv > native && lv > 1 ? dates(el, lv === 3 ? { month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' }) : lv ? f : when(0, t0 % H1 || t1 % H1 ? 1 : 0, el), at = marksIn(u, t0, t1);
      var items = at.filter(function (t) { return t > t0 && t < t1; }).map(function (t) { return { t: t, x: X(t), s: f(t) }; });
      items.unshift({ t: t0, x: X(t0), s: (at[0] === t0 ? f : own)(t0), loose: true }); var e = (at[at.length - 1] === t1 ? f : own)(t1);
      if (e !== items[items.length - 1].s) items.push({ t: t1, x: X(t1), s: e, end: true });   /* a day the marks have already named is not named again */
      var got = settle(items, tw, W, 14); if (got) return subs(got, lv, el, tw, W);
    }
    return subs(settle([{ t: t0, x: X(t0), s: when(1, 0, el)(t0) }], tw, W, 10), 1, el, tw, W);
  }

  /* ---------- the readout, the legend, the table ---------- */
  function show(el, tip, head, rows, ev, same, top) {
    var came = !same && (tip.hidden || tip._s4out);   /* it comes out of the point it reads, and goes back into it (Emerge, 0091); from point to point it only moves */
    if (!same) {
      tip.textContent = '';
      if (head) h('b', '', head, tip);
      rows.forEach(function (r) { var s = h('span', '', null, tip); if (r.key != null) h('i', '', null, s).setAttribute('data-s', r.key); if (r.name) s.append(r.name + ' '); h('em', '', r.value, s); });
      tip.removeAttribute('aria-hidden'); tip.hidden = tip._s4out = false;
      tip.style.left = 0;   /* measured with the chart's whole width to wrap in */
      tip._s4box = [tip.offsetWidth, tip.offsetHeight];   /* its own size, not as scaled while it Emerges */
    }
    var box = el.getBoundingClientRect(), tw = tip._s4box[0], th = tip._s4box[1], x = ev.clientX - box.left + 12, y = ev.clientY - box.top - th - 12;
    if (x + tw > box.width) x = ev.clientX - box.left - tw - 12;
    if (y < 0) y = ev.clientY - box.top + 16;
    if (top != null) { x = ev.clientX - box.left - tw / 2; y = Math.max(0, top - box.top - th); }   /* read along an axis: it stands over the point and above the marks, so it never covers what is being read */
    tip.style.left = clamp(x, 0, Math.max(0, box.width - tw)) + 'px'; tip.style.top = y + 'px';   /* inside the chart, so never past the screen's edge */
    if (came) S4.transition.emerge(tip, { from: { getBoundingClientRect: function () { return { left: ev.clientX, top: ev.clientY, width: 0, height: 0 }; } } });
  }
  function hide(tip) { tip.hidden = true; tip.setAttribute('aria-hidden', 'true'); }
  function leaves(tip) { tip._s4out = true; tip.setAttribute('aria-hidden', 'true'); S4.transition.emerge(tip, { open: false }).then(function (done) { if (done && tip._s4out) tip.hidden = true; }); }
  function legend(el, items, kind) {
    var lg = own(el, 's4-chart-legend');
    if (!items.length) { if (lg) lg.remove(); return; }
    if (!lg) { lg = mine(h('ul', 's4-chart-legend')); el.insertBefore(lg, own(el, 's4-chart-plot')); }
    var toggle = kind === 'toggle';
    lg.setAttribute('data-kind', kind || ''); lg.toggleAttribute('data-toggle', toggle);
    if (toggle) S4.util.words(el).to(lg, 'aria-label', 'Series shown'); else lg.removeAttribute('aria-label');
    var was = lg.contains(document.activeElement) && document.activeElement.getAttribute('data-series');
    lg.textContent = '';
    items.forEach(function (it) {
      var li = h('li', '', null, lg), on = li;
      if (toggle) { on = h('button', 's4-chart-series', null, li); on.type = 'button'; on.setAttribute('aria-pressed', !it.off); on.setAttribute('data-series', it.name); }
      if (it.glyph != null) svgEl('path', { d: glyph(it.glyph, 6, 6, 4), 'data-s': it.key }, svgEl('svg', { class: 's4-chart-key', viewBox: '0 0 12 12' }, on));
      else if (it.key != null) h('span', 's4-chart-key', null, on).setAttribute('data-s', it.key);
      (it.values ? h('span', 's4-chart-name', it.name, on) : on.append(it.name));
      (it.values || []).forEach(function (v) { h('b', '', v, li); });
      if (toggle && it.name === was) on.focus();
    });
    if (toggle && !lg._s4wired) {
      lg._s4wired = true;
      lg.addEventListener('click', function (e) {
        var b = e.target.closest('.s4-chart-series'); if (!b) return;
        var off = el._s4off = el._s4off || {}, name = b.getAttribute('data-series');
        if (!off[name] && lg.querySelectorAll('[aria-pressed="true"]').length <= 1) return;   /* one series always stays */
        off[name] = !off[name];
        b.focus(); draw(el);
        S4.util.emit(el, 's4-change', { type: 'series', name: name, value: !off[name], shown: !off[name] });
      });
    }
  }
  /* the same numbers as rows, one tap away: made when it is opened, so a chart of thousands costs the page nothing until then */
  function table(el, sheet, name) {
    var W = S4.util.words(el), word = function () { return wrap.hidden ? W('Table') : W('Chart'); }, btn = own(el, 's4-chart-toggle'), wrap = own(el, 's4-chart-table');
    if (el.hasAttribute('data-no-table')) { if (btn) { btn.remove(); wrap.remove(); } return; }
    if (!btn) {
      btn = mine(h('button', 's4-button s4-chart-toggle', W('Table'))); btn.type = 'button'; wrap = mine(h('div', 's4-chart-table')); wrap.id = 's4-chart-t' + (++uid); wrap.hidden = true;
      btn.setAttribute('data-variant', 'text'); btn.setAttribute('data-size', 'xs'); btn.setAttribute('data-color', 'neutral'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', wrap.id);
      el.insertBefore(btn, own(el, 's4-chart-plot')); el.appendChild(wrap);   /* it sits at the top end, and comes before the chart in focus order too */
      btn.addEventListener('click', function () { var on = wrap.hidden; if (on) wrap._s4fill(); open(el, on); S4.transition.swap(btn, word()); });
    } else if (!btn.firstElementChild) btn.textContent = word();   /* not while it swaps */
    wrap._s4fill = function () {
      var s = sheet(), t = h('table'), cell = function (tr, x, head) { var c = h(head ? 'th' : 'td', '', x == null ? W('No Data') : x, tr); if (head) c.scope = head; if (x == null) c.setAttribute('data-none', ''); };
      h('caption', 's4-visually-hidden', name, t);
      var tr = h('tr', '', null, h('thead', '', null, t)); s.heads.forEach(function (x) { cell(tr, x, 'col'); });
      [['tbody', s.rows], ['tfoot', s.foot || []]].forEach(function (part) { if (!part[1].length) return; var b = h(part[0], '', null, t); part[1].forEach(function (r) { var tr = h('tr', '', null, b); r.forEach(function (x, i) { cell(tr, x, i ? '' : 'row'); }); }); });
      wrap.replaceChildren(t); wrap.tabIndex = s.rows.length > 12 ? 0 : -1;   /* a long one scrolls in its own box: reachable by the keyboard */
      if (s.rows.length > 12) { wrap.setAttribute('role', 'region'); wrap.setAttribute('aria-label', name); } else wrap.removeAttribute('role');
    };
    if (!wrap.hidden) wrap._s4fill();
  }
  function open(el, on) { own(el, 's4-chart-table').hidden = !on; own(el, 's4-chart-toggle').setAttribute('aria-expanded', on); el.toggleAttribute('data-table', on); }

  /* ---------- a chart ---------- */
  var io = window.IntersectionObserver ? new IntersectionObserver(function (seen) {
    seen.forEach(function (x) { if (!x.isIntersecting) return; io.unobserve(x.target); x.target._s4rv = 2; var svg = x.target.querySelector(':scope > .s4-chart-plot > svg'); if (svg) requestAnimationFrame(function () { requestAnimationFrame(function () { svg.removeAttribute('data-reveal'); }); }); });
  }, { threshold: 0.25 }) : null;

  /* one drawing for one reason: a chart nobody has given numbers yet is not drawn (it has no news, not No Data), and one in a
     hidden screen is drawn when it is shown (the ResizeObserver says so), at the width it then has */
  function draw(el, data) {
    var before = el._s4key, fresh = !!data && before != null;
    if (data) el._s4data = data;
    if (!el._s4data && !['values', 'series', 'labels'].some(function (a) { return el.hasAttribute('data-' + a); })) return;
    var REF = 's4-chart-axis s4-chart-refname';
    /* everything the drawing needs to know about the page is read here, together, before anything else is written: one style pass */
    var pen = ruler(el); if (!pen) { el._s4w = 0; return; }
    var place0 = !el._s4rv && el.getBoundingClientRect(), tw = pen.tw, rtl = pen.rtl; pen.done();
    var m = read(el), type = m.type, fmt = m.fmt, short = m.short, said = [];
    var line = type === 'line' || type === 'area', upright = type === 'column', lying = type === 'bar', off = el._s4off || {};
    var key = el._s4key = m.labels.join('\n'), roll = fresh && before === key;   /* the same categories with new values roll; new labels are a refresh: instant */
    var title = own(el, 's4-chart-title') || el.querySelector('.s4-chart-title'), name = el.getAttribute('aria-label') || (title ? ((title.firstChild || title).textContent.trim() || title.textContent.trim()) : m.W('Chart'));
    var plot = own(el, 's4-chart-plot'), tip = own(el, 's4-chart-tip');
    if (!plot) { plot = mine(h('div', 's4-chart-plot', null, el)); tip = mine(h('div', 's4-chart-tip', null, el)); tip.setAttribute('role', 'status'); hide(tip); }
    var wide = function (a) { return max(a.map(function (x) { return tw(x, 's4-chart-value'); })); };
    /* a donut's parts stand beside it when their names and numbers fit there whole */
    var side = type === 'donut' && m.count > 0 && pen.w >= RING + 32 + 20 + wide(m.labels.map(function (l, i) { return m.text(i); })) + 16 + wide(m.series.length ? m.series[0].values.map(fmt) : []) + 16 + 40, W = Math.max(120, Math.round(side ? RING : pen.w || 320)), H;
    el._s4w = pen.w; el._s4pen = pen.id; hide(tip);

    /* the whole table of the chart as it was given: every series, every value, whatever is drawn */
    var first = m.t || !m.labels.every(function (l, i) { return l === String(i + 1); });
    var sheet = function () {
      return { heads: [''].concat(m.series.map(function (s) { return s.name || m.W('Value'); })), rows: m.labels.map(function (l, i) { return [m.text(i)].concat(m.series.map(function (s) { return s.values[i] == null ? null : fmt(s.values[i]); })); }), foot: refRows() };
    };
    function refText(r, f) { var v = r.y != null ? r.y : r.x; return [].concat(v).map(f || function (x) { return typeof x === 'number' ? fmt(x) : x; }).join(' – '); }
    function refRows() { return m.refs.map(function (r) { return [r.name || m.W('Reference'), refText(r)].concat(m.series.slice(1).map(function () { return ''; })); }); }

    /* what cannot be drawn truthfully is not drawn: the numbers stand there instead */
    var refuse = function (why) {
      warn(el, why + '; its table is shown'); legend(el, []); plot.textContent = ''; table(el, sheet, name);
      var b = own(el, 's4-chart-toggle'); if (b) { own(el, 's4-chart-table')._s4fill(); open(el, true); b.hidden = true; }
      el.setAttribute('data-drawn', 'table');
    };
    var below = function (s) { return s.values.some(function (v) { return v < 0; }); };
    if (!/^(line|area|column|bar|donut|scatter|histogram|heat)$/.test(type)) return refuse('no data-type="' + type + '"' + (type === 'spark' ? ' (use .s4-spark)' : type === 'meter' ? ' (use .s4-meter or .s4-ring)' : ''));
    if (type === 'donut' && m.series[0] && below(m.series[0])) return refuse('a part below zero');
    if (m.stack && type === 'area' && m.series.some(below)) { warn(el, 'areas below zero do not stack'); m.stack = false; }
    var tog = own(el, 's4-chart-toggle'); if (tog && tog.hidden) { tog.hidden = false; open(el, false); }   /* it was refused before */

    /* the series that are drawn: all up to six; past that the smallest of a stack are one Other, and any other chart says how many it shows */
    var all = m.series, stack = m.stack && all.length > 1 && (line || upright || lying);
    if (type !== 'heat' && all.length > MAX) {
      if (stack) { all = fold(m, all.map(function (s) { return { name: s.name, values: s.values }; }), MAX, function (s) { return s.values.map(Math.abs).reduce(add, 0); }, function (rest) { return { values: m.labels.map(function (l, i) { var v = rest.map(function (s) { return s.values[i]; }).filter(known); return v.length ? v.reduce(add, 0) : null; }) }; }); warn(el, m.series.length + ' series, the smallest as Other'); }
      else { all = all.slice(0, MAX); said.push(m.W('{n} of {total} series shown. The table has them all.', { n: MAX, total: m.series.length })); warn(el, 'only ' + MAX + ' of ' + m.series.length + ' series drawn'); }
    }
    if ((type === 'donut' || type === 'histogram') && all.length > 1) { all = all.slice(0, 1); said.push(m.W(all[0].name ? 'Shows {name} only. The table has them all.' : 'Shows the first series only. The table has them all.', all[0])); warn(el, type + ' draws one series'); }
    var S = all.filter(function (s) { return !off[s.name]; }); if (!S.length) S = all.slice(0, 1);
    var n = S.length, many = all.length > 1, count = m.count, toggle = el.getAttribute('data-legend') === 'toggle' && many && type !== 'heat';

    el.toggleAttribute('data-side', side);
    var rolls = [], nums = el._s4nums || {}, news = el._s4nums = {};
    var old = plot.querySelector(':scope > svg'), held = old && old === document.activeElement, box = document.createDocumentFragment();
    var svg = svgEl('svg', { role: 'img', 'aria-label': name, tabindex: '0', width: W }), did = 's4-chart-d' + (++uid), desc = svgEl('desc', { id: did }, svg);
    svg.setAttribute('aria-describedby', did);
    plot.replaceChildren(svg);
    var frame = svgEl('g', {}), grid = svgEl('g', {}, frame), marks = svgEl('g', { class: 's4-chart-marks' }, frame), lone = svgEl('g', {}, frame), over = svgEl('g', { class: 's4-chart-over' }, frame), hot = svgEl('g', {}, frame), hits = [];
    var mirror = function (x) { return rtl ? W - x : x; };
    /* an amount in right-to-left text comes as an isolate (S4.util.piece), and Safari's drawings know none: here, where every line runs from left to
       right, what stands at the left is written first, and embeddings take the place of isolates */
    var plain = function (s) { return String(s).replace(/^\u2067\u200f(.*)(\s)\u2068(.*)\u2069{2}$/, '$3$2\u2067$1\u2069').replace(/[\u2066-\u2069]/g, function (c) { return '\u202b\u202c\u202a\u202b'[c.charCodeAt() & 3]; }); };
    var text = function (x, y, s, anchor, cls, to) { var e = svgEl('text', { x: r1(x), y: r1(y), 'text-anchor': anchor || 'middle', class: cls || 's4-chart-axis' }, to || grid); e.textContent = plain(s); return e; };
    var stroke = function (d, cls, to) { return svgEl('path', { d: d, class: 's4-chart-' + cls, fill: 'none' }, to || grid); };
    var path = function (d, cls, ci, to) { if (d) svgEl('path', { d: d, class: cls, fill: 'none', 'data-s': ci + 1 }, to || marks); };
    var axisText = function (items, y) { items.forEach(function (it) { text(it.at, y, it.s); if (it.sub) text(it.subAt, y + 14, it.sub); }); };
    var figure = function (k, x, y, s, at, big) {   /* a number over the chart, in HTML so it can roll */
      var e = h('span', 's4-chart-num', null, box); e.setAttribute('data-at', at); e.setAttribute('aria-hidden', 'true'); if (big) e.setAttribute('data-big', '');
      var by = AT[at]; e.style.cssText = 'left:' + r1(mirror(x)) + 'px;top:' + r1(y) + 'px;translate:' + (rtl ? -100 - by[0] : by[0]) + '% ' + by[1] + '%'; news[k] = s;
      if (roll && nums[k] != null && nums[k] !== s) { e.textContent = nums[k]; rolls.push([e, s]); } else e.textContent = s;
    };
    var words = [], values = S.map(function (s) { return s.values.filter(known); }), any = type === 'scatter' || values.some(function (v) { return v.length; });

    if (!any) { H = 120; figure('none', W / 2, H / 2, m.none, 'middle'); words.push(m.none); legend(el, []); }
    else if (type === 'donut') donut();
    else if (type === 'heat') heat();
    else if (type === 'scatter') scatter();
    else if (type === 'histogram') histogram();
    else if (lying) bars();
    else upstanding();
    finish();

    /* ---- parts of one whole ---- */
    function donut() {
      var s = S[0], parts = fold(m, m.labels.map(function (l, i) { return { name: m.text(i), v: s.values[i], ci: i }; }), MAX, function (p) { return p.v || 0; }, function (rest) { return { v: rest.reduce(function (a, p) { return a + (p.v || 0); }, 0) }; });
      if (parts.length < count) warn(el, count + ' parts, the smallest as Other');
      var sum = parts.reduce(function (a, p) { return a + (p.v || 0); }, 0), sw = 14, live = parts.filter(function (p) { return p.v; }).length;
      H = Math.min(W, RING);
      var R = H / 2 - sw / 2 - 1, cx = W / 2, cy = H / 2, at = -90, trim = live > 1 ? (sw / 2 + 1) / R * 180 / Math.PI : 0;
      var P = function (a) { var t = a * Math.PI / 180; return r1(cx + R * Math.cos(t)) + ' ' + r1(cy + R * Math.sin(t)); }, ring = 'M' + cx + ' ' + r1(cy - R) + 'a' + R + ' ' + R + ' 0 1 1 -0.01 0Z';
      marks.style.transformOrigin = cx + 'px ' + cy + 'px';
      var share = function (p) { return p.v == null ? '' : m.pct(p.v / (sum || 1)); }; m.pct = numbers(el, 'percent'); var pct0 = m.pct; m.pct = function (v) { return pct0(Math.round(v * 100) / 100); };
      parts.forEach(function (p) {
        var a0 = at, a1 = at += (p.v || 0) / (sum || 1) * 360; if (!p.v) return;
        /* round ends: each part gives up its cap and half a gap, so parts never touch; a sliver is a dot */
        var c = Math.min(trim, (a1 - a0) / 2 - 0.05), d = live < 2 ? ring : 'M' + P(a0 + c) + 'A' + R + ' ' + R + ' 0 ' + (a1 - a0 - 2 * c > 180 ? 1 : 0) + ' 1 ' + P(a1 - c);
        path(d, 's4-chart-arc', p.ci);
        var mid = ((a0 + a1) / 2) * Math.PI / 180;
        hits.push({ ax: cx + R * Math.cos(mid), ay: cy + R * Math.sin(mid), from: a0 + 90, to: a1 + 90, head: p.name, rows: function () { return [{ value: fmt(p.v) + ' · ' + share(p), key: p.ci + 1 }]; }, hot: function () { path(d, 's4-chart-arc', p.ci, hot); } });
      });
      figure('total', cx, cy, short(sum), 'centre', true); figure('under', cx, cy, el.getAttribute('data-total-label') || m.W('Total'), 'under');
      legend(el, parts.map(function (p) { return { name: p.name, key: p.ci + 1, values: p.v == null ? [m.none, ''] : [fmt(p.v), share(p)] }; }), 'parts');
      words = [parts.map(function (p) { return p.name + ' ' + fmt(p.v) + (p.v == null ? '' : ' (' + share(p) + ')'); }).join(', ')];
      sheet = function () { return { heads: ['', s.name || m.W('Value')].concat(m.series.slice(1).map(function (o) { return o.name; })), rows: m.labels.map(function (l, i) { return [m.text(i)].concat(m.series.map(function (o) { return o.values[i] == null ? null : fmt(o.values[i]); })); }) }; };
      wire(function (x, y) { var a = (Math.atan2(y - cy, x - cx) * 180 / Math.PI + 450) % 360; return Math.abs(Math.hypot(x - cx, y - cy) - R) > 24 ? -1 : hits.findIndex(function (q) { return a >= q.from && a <= q.to; }); });
    }

    /* ---- one drawing of a value axis, its gridlines and what a reference line needs ---- */
    function domain(lo, hi) { refs('y').forEach(function (r) { [].concat(r.y).forEach(function (v) { lo = Math.min(lo, v); hi = Math.max(hi, v); }); }); return [lo, hi]; }
    function refs(k) { return m.refs.filter(function (r) { return r[k] != null; }); }
    function limits() { return stack ? [min(sums(-1).concat(0)), max(sums(1).concat(0))] : [min([].concat.apply([], values)), max([].concat.apply([], values))]; }
    function sums(sign) { return m.labels.map(function (l, i) { return S.reduce(function (a, s) { var v = s.values[i]; return v * sign > 0 ? a + v : a; }, 0); }); }
    /* a part of a stack: what it stands on (parts below zero stand on their own), and whether it is the last */
    function under(si, i) { return S.slice(0, stack ? si : 0).reduce(function (a, s) { return s.values[i] * S[si].values[i] > 0 ? a + s.values[i] : a; }, 0); }
    function topmost(si, i) { return !stack || !S.slice(si + 1).some(function (s) { return s.values[i] * S[si].values[i] > 0; }); }
    function total(i) { var v = S.map(function (s) { return s.values[i]; }).filter(known); return v.length ? v.reduce(add, 0) : null; }

    /* the name of every series, unless they stand at their ends; and what the readout says of one place */
    function named(on, shaped) { legend(el, many && on ? all.map(function (s) { return { name: s.name, key: s.ci + 1, off: !!off[s.name], glyph: shaped && s.ci }; }) : [], toggle ? 'toggle' : ''); }
    function readout(i) { return S.map(function (s) { return { name: many ? s.name : '', value: fmt(s.values[i]), key: many ? s.ci + 1 : null }; }).concat(stack && n > 1 ? [{ name: m.W('Total'), value: fmt(total(i)) }] : []); }

    /* ---- lines, areas and columns ---- */
    function upstanding() {
      var lim = limits(), fit = type === 'line' && el.getAttribute('data-base') === 'fit', dom = domain(fit ? lim[0] : Math.min(0, lim[0]), fit ? lim[1] : Math.max(0, lim[1]));
      var g = canvas(dom, whole(m)), Y = g.Y, ts = m.t, to = ts && along(ts), ps = ts && ts.map(to), t0 = ts && ps[0], t1 = ts && ps[count - 1], X, band;
      /* how much room the end needs: the last value of one series, or the names of a few whose ends stand apart */
      var last = S.map(function (s) { for (var i = count - 1; i >= 0; i--) if (s.values[i] != null) return i; return -1; }), endLabels = null, solo = line && n === 1;
      if (solo && last[0] === count - 1) g.end(tw(short(S[0].values[count - 1]), 's4-chart-value') + 14);
      if (line && many && n > 1 && !toggle && W >= 440) {
        var foot = 0, wName = max(S.map(function (s) { return tw(s.name, 's4-chart-name'); }));
        endLabels = S.map(function (s, i) { var v = s.values[count - 1], y = Y(stack ? foot + v / 2 : v); foot += v || 0; return { s: s.name, y: y, i: last[i] }; }).sort(function (a, b) { return a.y - b.y; });
        if (wName > W * 0.24 || endLabels.some(function (e, i) { return e.i !== count - 1 || !e.s || i && e.y - endLabels[i - 1].y < 15; })) endLabels = null; else g.end(wName + 14);
      }
      named(!endLabels);
      var pl = g.left, pw = W - pl - g.right, room = 0;
      if (ts && t1 > t0) {
        if (upright) { var step = min(ps.slice(1).map(function (t, i) { return t - ps[i] || Infinity; })); room = step / (t1 - t0 + step); band = room * pw; room = band / 2; } else band = pw / Math.max(1, count - 1);
        X = function (t) { return pl + room + (to(t) - t0) / (t1 - t0) * (pw - 2 * room); };
      } else { ts = null; band = pw / (line ? Math.max(1, count - 1) : count); }
      var at = function (i) { return ts ? X(ts[i]) : line ? pl + (count > 1 ? i * band : pw / 2) : pl + i * band + band / 2; };
      var labels = ts ? timeAxis(ts, X, tw, W, el, upright) : thinned(count, function (i) { return { x: at(i), s: m.text(i) }; }, tw, W);
      g.axis(labels);
      if (m.refs.length) g.refs(function (v) {   /* a date, a label, or a number of the point */
        var i = m.labels.indexOf(v); if (i >= 0) return at(i);
        var t = ts && times([v], true); return t ? clamp(X(t[0]), pl, W - g.right) : typeof v === 'number' ? at(v) : null;
      }, solo && last[0] === count - 1 ? Y(S[0].values[count - 1]) : null);
      var up = sums(1), top;
      if (upright) {
        /* columns: 16 wide at most, side by side or stacked; wide panes space them, never fatten them (0070). Where there are
           more than fit, each place on the screen shows its tallest */
        var across = stack ? 1 : n, cw = clamp((band - Math.min(8, band * 0.3) - 2 * (across - 1)) / across, 2, THICK), gw = across * cw + 2 * (across - 1), shown = m.labels.map(function (l, i) { return i; });
        if (band < gw + 1) { var slot = {}; shown.forEach(function (i) { var k = Math.floor(at(i) / (gw + 1)), v = stack ? up[i] : max(S.map(function (s) { return Math.abs(s.values[i] || 0); })); if (!slot[k] || v > slot[k][1]) slot[k] = [i, v]; }); shown = Object.keys(slot).map(function (k) { return slot[k][0]; }); }
        var column = function (s, si, i) {
          var v = s.values[i]; if (v == null || stack && !v) return '';
          var x = at(i) - gw / 2 + (stack ? 0 : si * (cw + 2)), from = under(si, i);
          var y0 = Y(from), y1 = Y(from + v), tip2 = topmost(si, i), gap = stack && !tip2 && Math.abs(y1 - y0) > 3 ? 2 : 0, len = Math.max(v ? 1 : 0, Math.abs(y1 - y0) - gap);
          return len ? bar(x, v > 0 ? y0 - len : y0, cw, len, v > 0 ? 1 : -1, tip2 ? THICK : 0) : 'M' + r1(x) + ' ' + r1(y0 - 0.5) + 'h' + r1(cw) + 'v1h' + r1(-cw) + 'Z';   /* a zero is a zero: a hairline on the base, where a missing value has nothing */
        };
        S.forEach(function (s, si) { path(shown.map(function (i) { return column(s, si, i); }).join(''), 's4-chart-mark', s.ci); });
        top = stack ? up : S[0].values.map(function (v) { return v == null ? -Infinity : v; });
        if (n === 1 || stack) { var hi = top.indexOf(max(top)); if (top[hi] > 0) figure('top', clamp(at(hi), tw(short(top[hi]), 's4-chart-value') / 2, W - tw(short(top[hi]), 's4-chart-value') / 2), Y(top[hi]) - 4, short(top[hi]), 'top'); }
        marks.style.transformOrigin = '0px ' + r1(Y(Math.max(0, g.lo))) + 'px';
      } else {
        var base = m.labels.map(function () { return 0; }), dots = '', cid = 's4-chart-c' + uid, clip = svgEl('clipPath', { id: cid }, svg);
        svgEl('rect', { x: 0, y: -8, width: W, height: g.bottom + 16, class: 's4-chart-uncover' }, clip).style.transformOrigin = r1(pl) + 'px 0px';   /* a line is uncovered from its start (Reveal) */
        marks.setAttribute('clip-path', 'url(#' + cid + ')'); marks.setAttribute('data-line', '');
        S.map(function (s) {
          var low = [], P = s.values.map(function (v, i) { if (v == null) return null; var b = base[i]; if (stack) base[i] = v += b; low[i] = [at(i), Y(stack ? b : clamp(0, g.lo, g.hi))]; return [at(i), Y(v)]; });
          return { s: s, R: runs(P), L: runs(m.labels.map(function (l, i) { return low[i] || null; })) };
        }).reverse().forEach(function (o, k) {   /* the first series is drawn last, on top */
          if (type === 'area') path(o.R.map(function (R, i) { return R.length > 1 ? curve(R) + curve(o.L[i].slice().reverse(), true) + 'Z' : ''; }).join(''), 's4-chart-area', o.s.ci);
          path(o.R.map(function (R) { return R.length > 1 ? curve(R) : ''; }).join(''), 's4-chart-line', o.s.ci);
          /* a point with no neighbour is a point: a line cannot show it */
          path(o.R.map(function (R) { return R.length < 2 ? glyph(0, R[0][0], R[0][1], 3) : ''; }).join(''), 's4-chart-mark', o.s.ci);
          var j = last[n - 1 - k], e = j < 0 ? null : [at(j), Y(stack ? base[j] : o.s.values[j])];
          if (e && !stack) path(glyph(0, e[0], e[1], 4), 's4-chart-dot', o.s.ci);
        });
        if (solo && last[0] >= 0) figure('end', at(last[0]) + (last[0] === count - 1 ? 10 : 0), Y(S[0].values[last[0]]) - (last[0] === count - 1 ? 0 : 10), short(S[0].values[last[0]]), last[0] === count - 1 ? 'end' : 'top');
        if (endLabels) endLabels.forEach(function (e) { text(W - g.right + 12, e.y + 4, e.s, 'start', 's4-chart-name', lone); });
      }
      for (var i = 0; i < count; i++) hits.push({ i: i, ax: at(i) });
      var cross = svgEl('path', { class: 's4-chart-cross' }, null);
      words = S.map(summary);
      wire(function (x, y) {
        if (y < g.top - 24 || y > g.bottom + 40 || x < pl - 12 || x > W - g.right + 12) return -1;
        var a = 0, b = count - 1; while (b - a > 1) { var c = (a + b) >> 1; if (at(c) < x) a = c; else b = c; }   /* the nearest point: found, not searched */
        return x - at(a) < at(b) - x ? a : b;
      }, function (q) {
        q.ay = Y(stack ? up[q.i] : max(S.map(function (s) { return s.values[q.i]; }).filter(known).concat(g.lo)));
        q.head = m.text(q.i);
        q.rows = function () { return readout(q.i); };
        q.hot = function () {
          if (upright) return S.forEach(function (s, si) { path(column(s, si, q.i), 's4-chart-mark', s.ci, hot); });
          cross.setAttribute('d', 'M' + r1(q.ax) + ' ' + g.top + 'V' + g.bottom); hot.appendChild(cross);
          var b = 0; S.forEach(function (s) { var v = s.values[q.i]; if (v == null) return; if (stack) v = b += v; path(glyph(0, q.ax, Y(v), 4), 's4-chart-dot', s.ci, hot); });
        };
      }, null, null, null, g.top - 4);
    }
    function less(t, n, all) { return n ? m.W(all ? '{text}, no data for {n} of {total}' : '{text}, no data for {n}', { text: t, n: n, total: all }) : t; }
    function summary(s) {
      var v = s.values, a = 0, b = v.length - 1, gone = v.filter(function (x) { return x == null; }).length; while (a < b && v[a] == null) a++; while (b > a && v[b] == null) b--;
      var hi = max(v.filter(known)), at = function (i) { return fmt(v[i]) + (first ? ' (' + m.text(i) + ')' : ''); };
      var t = gone === v.length ? m.W('no data') : less(m.W('from {a} to {b}, highest {c}', { a: at(a), b: at(b), c: at(v.indexOf(hi)) }), gone, v.length);
      return s.name ? m.W('{name}: {text}', { name: s.name, text: t }) : t;
    }

    function rule(d) { if (!line) stroke(d, 'halo', over); stroke(d, 'ref', line ? grid : over); }   /* a reference line: over bars it stands on a line of the surface, so it reads on any color */
    /* the frame of a chart with a value axis up its side: gridlines, labels, reference lines and bands */
    function canvas(dom, ints, wide) {
      H = Math.round(clamp(W * 0.5, 176, 264));
      var tk = ticks(dom[0], dom[1], H > 220 ? 4 : 3, ints), tall = 0;
      if (el.getAttribute('data-base') === 'fit' && type === 'line') { tk = tk.filter(function (t) { return t > dom[0] - (tk[1] - tk[0]) && t < dom[1] + (tk[1] - tk[0]); }); }
      var yr = refs('y'), side = yr.map(function (r) { return { s: r.name || '', v: refText(r, short), y: 0, r: r }; });
      var g = { lo: tk[0], hi: tk[tk.length - 1], left: Math.ceil(max(tk.map(function (t) { return tw(short(t)); }))) + 10, right: line || wide ? 6 : 2, top: 20, bottom: H - 24 };
      var xr = refs('x'); if (xr.length) g.top += 16;
      if (m.t && !wide) { g.sub = true; g.bottom -= 14; }
      if (wide) g.bottom -= 16;
      g.Y = function (v) { return g.top + (g.hi - v) / (g.hi - g.lo || 1) * (g.bottom - g.top); };
      g.end = function (w) { g.right = Math.max(g.right, Math.ceil(w)); };
      /* a line's name and number stand at its end, outside the plot; one too long to stand there is written on it */
      side.forEach(function (e) { e.y = g.Y([].concat(e.r.y).reduce(add, 0) / [].concat(e.r.y).length); e.w = Math.max(tw(e.s), tw(e.v)); e.out = e.w < W * 0.26; if (e.out) tall = Math.max(tall, e.w); });
      if (tall) g.end(tall + 10);
      g.axis = function (items) {
        var end = W - g.right;
        tk.forEach(function (t) { var y = Math.round(g.Y(t)) + 0.5; stroke('M' + g.left + ' ' + y + 'H' + end, t === 0 ? 'base' : 'grid'); text(g.left - 8, y + 4, short(t), 'end'); });
        axisText(items, g.bottom + 18);
      };
      g.refs = function (Xof, mine) {
        var end = W - g.right, taken = mine == null ? [] : [[mine - 8, mine + 8]];
        /* the nearest place to y, h tall each way, that no label at the end of the plot has */
        var clear = function (y, h) {
          for (var d = 0; d < H; d++) for (var k = -1; k < 2; k += 2) { var c = y + d * k; if (c - h >= 0 && c + h <= H && taken.every(function (t) { return c + h <= t[0] || c - h >= t[1]; })) { taken.push([c - h, c + h]); return c; } }
          return y;
        };
        side.forEach(function (e) {
          var ys = [].concat(e.r.y).map(g.Y);
          if (ys.length > 1) stroke('M' + g.left + ' ' + r1(ys[0]) + 'H' + end + 'V' + r1(ys[1]) + 'H' + g.left + 'Z', 'band');
          else rule('M' + g.left + ' ' + r1(e.y) + 'H' + end);
          if (e.out) { var ly = clear(e.y, e.s ? 14 : 8); if (e.s) text(end + 8, ly - 2, e.s, 'start', REF, over); text(end + 8, ly + (e.s ? 11 : 4), e.v, 'start', 's4-chart-axis', over); }
          else text(end - 2, Math.min.apply(null, ys) - 5, e.s + ' ' + e.v, 'end', REF, over);
        });
        var used = -Infinity;
        xr.map(function (r) { var v = [].concat(r.x).map(Xof); return { r: r, v: v, x: v[0] == null ? null : v.reduce(add, 0) / v.length }; }).filter(function (o) { if (o.x == null) warn(el, 'reference ' + (o.r.name || o.r.x) + ' is not on the axis'); return o.x != null; }).sort(function (a, b) { return a.x - b.x; }).forEach(function (o) {
          if (o.v.length > 1) stroke('M' + r1(o.v[0]) + ' ' + g.top + 'H' + r1(o.v[1]) + 'V' + g.bottom + 'H' + r1(o.v[0]) + 'Z', 'band');
          else rule('M' + r1(o.x) + ' 16V' + g.bottom);
          var w = tw(o.r.name || ''), a = clamp(o.x, w / 2, W - w / 2); if (a - w / 2 < used) return; used = a + w / 2 + 10;   /* its name is in the table and the description whatever happens here */
          text(a, 10, o.r.name || '', 'middle', REF, over);
        });
      };
      return g;
    }

    /* ---- bars lying down: a row each, the name beside its bar when it fits in two fifths of the width, else above it ---- */
    function bars() {
      var lim = limits(), dom = domain(Math.min(0, lim[0]), Math.max(0, lim[1])), tall = stack || n === 1, names = m.labels.map(function (l, i) { return m.text(i); });
      var vals = m.labels.map(function (l, i) { return stack ? total(i) : S[0].values[i]; }), valW = tall ? max(vals.map(function (v) { return tw(short(v), 's4-chart-value'); })) + 10 : 4, nameW = max(names.map(function (l) { return tw(l, 's4-chart-name'); }));
      var beside = nameW + 12 <= W * 0.4, left = beside ? Math.ceil(nameW) + 12 : 1, thick = tall ? THICK : 12, rowBars = tall ? thick : n * thick + (n - 1) * 2;
      named(1);
      var tk = tall ? [dom[0], dom[1]] : ticks(dom[0], dom[1], 4, whole(m)), lo = tk[0], hi = tk[tk.length - 1] || (lo < 0 ? 0 : 1), neg = lo < 0 && tall ? valW : 0, right = W - valW - (tall ? 0 : 8);
      var X = function (v) { return left + neg + (v - lo) / (hi - lo || 1) * (right - left - neg); }, yr = refs('y'), y = yr.length ? 22 : 2, y00 = y;
      var rows = names.map(function (l) { var ll = beside ? [l] : lines(l, W - 4, function (s) { return tw(s, 's4-chart-name'); }), o = { ll: ll, y: y, h: beside ? Math.max(rowBars, 16) + 12 : ll.length * 16 + 4 + rowBars + 14 }; o.by = beside ? y + (o.h - rowBars) / 2 : y + ll.length * 16 + 4; y += o.h; return o; });
      var foot = y; H = foot + (tall ? 0 : 22);
      /* names above their bars start at the base: a line breaks where it would cross one. Where every bar carries its value the
         gridlines and their numbers would say it twice, so only the base line is drawn */
      (tall ? [0] : tk).forEach(function (t) { var x = X(t), d = 'M' + r1(x) + ' ' + (tall ? rows[0].by - 6 : y00); if (!beside) rows.forEach(function (o) { if (x < 8 + max(o.ll.map(function (s) { return tw(s, 's4-chart-name'); }))) d += 'V' + o.y + 'M' + r1(x) + ' ' + (o.by - 2); }); stroke(d + 'V' + (tall ? r1(rows[count - 1].by + rowBars + 6) : foot), t === 0 ? 'base' : 'grid'); if (!tall) text(clamp(x, tw(short(t)) / 2, W - tw(short(t)) / 2), H - 6, short(t)); });
      var one = function (s, si, i) {
        var v = s.values[i]; if (v == null || stack && !v) return '';
        var from = under(si, i), x0 = X(from), x1 = X(from + v), end = topmost(si, i), w = Math.max(1, Math.abs(x1 - x0) - (end ? 0 : 2));
        return bar(v < 0 ? x0 - w : x0, rows[i].by + (tall ? 0 : si * (thick + 2)), w, thick, 0, end && v > 0 ? THICK : 0);
      };
      S.forEach(function (s, si) { path(rows.map(function (o, i) { return one(s, si, i); }).join(''), 's4-chart-mark', s.ci); });
      rows.forEach(function (o, i) {
        var mid = o.by + rowBars / 2;
        if (beside) text(left - 10, mid + 4, o.ll[0], 'end', 's4-chart-name'); else { var te = text(1, o.y + 12, '', 'start', 's4-chart-name'); o.ll.forEach(function (s, k) { svgEl('tspan', { x: 1, dy: k ? 16 : 0 }, te).textContent = s; }); }
        if (tall) { var v = vals[i], at = stack ? sums(v < 0 ? -1 : 1)[i] : v || 0; figure('v' + i, X(at) + (v < 0 ? -6 : 6), mid, short(v), v < 0 ? 'before' : 'end'); if (v == null) box.lastChild.setAttribute('data-none', ''); }
        hits.push({ i: i, ax: X(Math.max(0, stack ? sums(1)[i] : max(S.map(function (s) { return s.values[i] || 0; })))), ay: mid, y: o.y, head: m.text(i), rows: function () { return readout(i); }, hot: function () { S.forEach(function (s, si) { path(one(s, si, i), 's4-chart-mark', s.ci, hot); }); } });
      });
      yr.forEach(function (r) { var v = [].concat(r.y).map(X), l = (r.name ? r.name + ' ' : '') + refText(r, short), w = tw(l); v.length > 1 ? stroke('M' + r1(v[0]) + ' 18V' + foot + 'H' + r1(v[1]) + 'V18Z', 'band') : rule('M' + r1(v[0]) + ' 16V' + foot); text(clamp((v[0] + v[v.length - 1]) / 2, w / 2, W - w / 2), 10, l, 'middle', REF, over); });
      marks.style.transformOrigin = r1(X(0)) + 'px 0px';
      words = S.map(summary);
      wire(function (x, yy) { for (var i = count - 1; i >= 0; i--) if (yy >= rows[i].y && yy < rows[i].y + rows[i].h) return i; return -1; }, null, 'ArrowDown', 'ArrowUp');
    }

    /* ---- how often: raw numbers sorted into even steps ---- */
    function histogram() {
      var v = values[0], gone = S[0].values.length - v.length, lo = min(v), hi = max(v), ints = v.every(function (x) { return x % 1 === 0; }), step = nice((hi - lo || 1) / (+el.getAttribute('data-bins') || clamp(Math.sqrt(v.length), 5, W < 400 ? 14 : 24)), ints);
      var b0 = Math.floor(lo / step + 1e-9), k = Math.max(1, Math.floor(hi / step + 1e-9) - b0 + (hi / step % 1 || hi === lo || ints ? 1 : 0)), counts = []; for (var i = 0; i < k; i++) counts.push(0);
      v.forEach(function (x) { counts[clamp(Math.floor(x / step + 1e-9) - b0, 0, k - 1)]++; });
      var edge = function (i) { return +((b0 + i) * step).toPrecision(12); }, each = ints && step === 1, range = function (i) { return each ? fmt(edge(i)) : fmt(edge(i)) + ' – ' + fmt(edge(i + 1)); }, cf = numbers(el), g;
      short = numbers(el, '', true); var dom = domain(0, max(counts)); g = canvas(dom, true); var sx = numbers(el, el.getAttribute('data-format'), true);
      var pw = W - g.left - g.right, w = pw / k, X = function (x) { return g.left + (x / step - b0) * w; };
      g.axis(each ? thinned(k, function (i) { return { x: g.left + (i + 0.5) * w, s: sx(edge(i)) }; }, tw, W) : thinned(k + 1, function (i) { return { x: g.left + i * w, s: sx(edge(i)) }; }, tw, W));
      short = sx; g.refs(function (x) { return typeof x === 'number' ? clamp(X(x) + (each ? w / 2 : 0), g.left, W - g.right) : null; });
      var one = function (c, i) { var hh = g.bottom - g.Y(c); return c ? bar(g.left + i * w + 1, g.bottom - Math.max(1, hh), Math.max(1, w - 2), Math.max(1, hh), 1, 4) : ''; };
      path(counts.map(one).join(''), 's4-chart-mark', S[0].ci);
      marks.style.transformOrigin = '0px ' + g.bottom + 'px';
      counts.forEach(function (c, i) { hits.push({ i: i, ax: g.left + (i + 0.5) * w, ay: g.Y(c), head: range(i), rows: function () { return [{ value: cf(c) }]; }, hot: function () { path(one(c, i), 's4-chart-mark', S[0].ci, hot); } }); });
      legend(el, []);
      var most = counts.indexOf(max(counts));
      words = [less(m.W(each ? '{n} values from {a} to {b}, most ({count}) at {c}' : '{n} values from {a} to {b}, most ({count}) in {c}', { n: v.length, a: fmt(lo), b: fmt(hi), count: counts[most], c: range(most) }), gone)];
      sheet = function () { return { heads: ['', m.W('Count')], rows: counts.map(function (c, i) { return [range(i), cf(c)]; }).concat(gone ? [[m.none, cf(gone)]] : []), foot: refRows().map(function (r) { return r.slice(0, 2); }) }; };
      wire(function (x, y) { return y < g.top - 24 || y > g.bottom + 24 ? -1 : clamp(Math.floor((x - g.left) / w), 0, k - 1); }, null, null, null, null, g.top - 4);
    }

    /* ---- two numbers for each thing: how they go together ---- */
    function scatter() {
      var xn = el.getAttribute('data-x-name') || 'X', yn = el.getAttribute('data-name') || el.getAttribute('data-y-name') || 'Y', xf = el.getAttribute('data-x-format'), fx = numbers(el, xf), sx = numbers(el, xf, true), pts = [], gone = 0, rowsAll = [];
      m.series.forEach(function (s) { (s.points || []).forEach(function (p) { var o = Array.isArray(p) ? { x: p[0], y: p[1], label: p[2] } : p, q = { s: s, x: num(o.x), y: num(o.y), label: o.label || '' }; rowsAll.push(q); if (q.x == null || q.y == null) gone++; else if (S.indexOf(s) >= 0) pts.push(q); }); });
      sheet = function () { var titled = rowsAll.some(function (q) { return q.label; }); return { heads: [''].concat(many ? [m.W('Series')] : [], [xn, yn]), rows: rowsAll.map(function (q, i) { return [titled ? q.label : String(i + 1)].concat(many ? [q.s.name] : [], [q.x == null ? null : fx(q.x), q.y == null ? null : fmt(q.y)]); }) }; };
      named(1, 1);
      if (!pts.length) { H = 120; figure('none', W / 2, H / 2, m.none, 'middle'); words = [m.none]; return; }
      var xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; }), near0 = function (a, b) { return a > 0 && a < (b - a) * 0.25 ? 0 : a; }, dom = domain(near0(min(ys), max(ys)), max(ys)), g = canvas(dom, false, true);
      var xt = ticks(near0(min(xs), max(xs)), max(xs), W < 420 ? 4 : 6), x0 = xt[0], x1 = xt[xt.length - 1], X = function (x) { return g.left + 6 + (x - x0) / (x1 - x0 || 1) * (W - g.left - g.right - 12); };
      g.axis(thinned(xt.length, function (i) { return { x: X(xt[i]), s: sx(xt[i]) }; }, tw, W));
      xt.forEach(function (t) { stroke('M' + (Math.round(X(t)) + 0.5) + ' ' + g.top + 'V' + g.bottom, 'grid'); });
      text(W - g.right, g.bottom + 34, xn, 'end', REF); text(0, 11, yn, 'start', REF);
      g.refs(function (x) { return typeof x === 'number' ? X(x) : null; });
      var r = pts.length > 1500 ? 2 : pts.length > 300 ? 3 : 4.5;
      pts.forEach(function (p) { p.px = X(p.x); p.py = g.Y(p.y); });
      S.forEach(function (s) { var seen = {}; path(pts.filter(function (p) { if (p.s !== s) return false; var k = Math.round(p.px) + ',' + Math.round(p.py); return seen[k] ? false : seen[k] = true; }).map(function (p) { return glyph(s.ci, p.px, p.py, r); }).join(''), 's4-chart-point', s.ci); });
      if (pts.length > 300) marks.setAttribute('data-many', '');
      marks.setAttribute('data-still', '');
      hits = pts.sort(function (a, b) { return a.px - b.px || a.py - b.py; }).map(function (p) { return { ax: p.px, ay: p.py, head: p.label || p.s.name, rows: function () { return [{ name: xn, value: fx(p.x) }, { name: yn, value: fmt(p.y) }]; }, hot: function () { path(glyph(p.s.ci, p.px, p.py, Math.max(5.5, r + 1.5)), 's4-chart-dot', p.s.ci, hot); } }; });
      words = [less(m.W('{n} points, {x} {a} to {b}, {y} {c} to {d}', { n: pts.length, x: xn, a: fx(min(xs)), b: fx(max(xs)), y: yn, c: fmt(min(ys)), d: fmt(max(ys)) }), gone)];
      var up = hits.map(function (q, i) { return i; }).sort(function (a, b) { return hits[b].ay - hits[a].ay; });
      wire(function (x, y) { var best = -1, far = 28 * 28; hits.forEach(function (q, i) { var d = (q.ax - x) * (q.ax - x) + (q.ay - y) * (q.ay - y); if (d < far) { far = d; best = i; } }); return best; }, null, null, null, function (k, cur) { var d = k === 'ArrowUp' ? 1 : k === 'ArrowDown' ? -1 : 0; return d ? up[clamp(up.indexOf(cur) + d, 0, up.length - 1)] : -1; });
    }

    /* ---- a grid of cells: when, or where, there is more ---- */
    function heat() {
      var v = [].concat.apply([], values), lo = min(v), hi = max(v), rowW = max(S.map(function (s) { return tw(s.name); })), left = rowW ? Math.ceil(rowW) + 10 : 0, w = (W - left) / count, ch = Math.round(clamp(w, 16, 28)), gap = w > 9 ? 2 : 1, top = 0, bottom = n * ch;
      H = bottom + (m.t ? 36 : 22);
      var level = function (x) { return hi === lo ? 4 : Math.min(4, Math.floor((x - lo) / (hi - lo) * 5)); }, round = w > 9 ? 2 : 0, cell = function (si, i, grow) { var in0 = gap / 2 + round - grow; return 'M' + r1(left + i * w + in0) + ' ' + r1(si * ch + in0) + 'h' + r1(w - 2 * in0) + 'v' + r1(ch - 2 * in0) + 'h' + r1(2 * in0 - w) + 'Z'; };   /* a square box: its stroke, in its own color, rounds it */
      var bins = ['', '', '', '', ''];
      S.forEach(function (s, si) { if (s.name) text(left - 8, si * ch + ch / 2 + 4, s.name, 'end'); s.values.forEach(function (x, i) { if (x != null) bins[level(x)] += cell(si, i, 0); hits.push({ si: si, i: i, v: x, ax: left + (i + 0.5) * w, ay: (si + 0.5) * ch, head: (s.name ? s.name + ' · ' : '') + m.text(i), rows: function () { return [{ value: fmt(x) }]; }, hot: function () { if (x != null) { stroke(cell(si, i, 1.5), 'cell', hot).setAttribute('data-on', ''); stroke(cell(si, i, 0), 'cell', hot).setAttribute('data-s', 'l' + level(x)); } } }); }); });
      bins.forEach(function (d, l) { if (d) stroke(d, 'cell', marks).setAttribute('data-s', 'l' + l); });
      marks.setAttribute('data-still', ''); if (round) svg.setAttribute('data-round', '');
      var place = function (i) { return left + (i + 0.5) * w; }, items = m.t ? timeAxis(m.t, function (t) { return place(m.t.indexOf(t)); }, tw, W, el, 2) : thinned(count, function (i) { return { x: place(i), s: m.text(i) }; }, tw, W);
      axisText(items, bottom + 16);
      /* the scale: five steps of the accent from the lowest value to the highest, named by both */
      legend(el, [{ name: short(lo) }].concat(hi > lo ? [0, 1, 2, 3, 4].map(function (l) { return { name: '', key: 'l' + l }; }) : [{ name: '', key: 'l4' }], hi > lo ? [{ name: short(hi) }] : []), 'scale');
      var best = hits.reduce(function (a, q) { return q.v != null && (!a || q.v > a.v) ? q : a; }, null), gone = hits.length - v.length;
      words = [less(m.W('{n} rows of {count}, from {a} to {b}, highest at {c}', { n: n, count: count, a: fmt(lo), b: fmt(hi), c: best.head }), gone, hits.length)];
      wire(function (x, y) { return x < left || y > bottom ? -1 : clamp(Math.floor(y / ch), 0, n - 1) * count + clamp(Math.floor((x - left) / w), 0, count - 1); }, null, null, null, function (k, cur) { var d = k === 'ArrowUp' ? -count : k === 'ArrowDown' ? count : 0; return d ? (cur + d >= 0 && cur + d < hits.length ? cur + d : cur) : -1; });
    }

    /* ---------- the words, the table, right-to-left, Reveal ---------- */
    function finish() {
      if (m.refs.length && !/donut|heat/.test(type)) words.push(m.refs.map(function (r) { return m.W('{name} at {value}', { name: r.name || m.W('Reference'), value: refText(r) }); }).join(', '));
      desc.textContent = m.W(hits.length ? '{text}. Use the arrow keys to move from point to point.' : '{text}.', { text: words.join('; ') });
      svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      if (rtl) {   /* the whole drawing is flipped, and each text turned back around its own anchor */
        frame.setAttribute('transform', 'matrix(-1 0 0 1 ' + W + ' 0)');
        frame.querySelectorAll('text').forEach(function (t) { var a = t.getAttribute('text-anchor'); t.setAttribute('transform', 'matrix(-1 0 0 1 ' + r1(2 * t.getAttribute('x')) + ' 0)'); t.setAttribute('text-anchor', a === 'start' ? 'end' : a === 'end' ? 'start' : a); });
      }
      table(el, sheet, name);
      var note = own(el, 's4-chart-note'); if (!said.length) { if (note) note.remove(); } else { if (!note) { note = h('p', 's4-chart-note'); plot.after(note); } note.textContent = said.join(' '); }
      if (!el._s4rv) {   /* first drawing: on screen while the page first draws it is simply there; anywhere else it reveals when it is seen */
        el._s4rv = booting && place0.bottom > 0 && place0.top < innerHeight || !io ? 2 : 1;
        if (el._s4rv === 1) io.observe(el);
      }
      if (el._s4rv === 1) svg.setAttribute('data-reveal', '');
      el.setAttribute('data-drawn', type);
      svg.appendChild(frame); plot.appendChild(box);
      rolls.forEach(function (x) { S4.transition.roll(x[0], x[1], 1); });
      if (held) svg.focus({ preventScroll: true });
    }
    /* hover, tap, a finger drawn across and the keyboard share one current point; one listener for the whole plot */
    function wire(find, fill, next, back, jump, over0) {
      var cur = -1;
      function point(i, ev) {
        var q = hits[i], same = i === cur; if (!q) return leave();
        if (!same) { cur = i; if (fill && !q.rows) fill(q); hot.textContent = ''; q.hot(); marks.setAttribute('data-dim', ''); }
        var r = svg.getBoundingClientRect(); show(el, tip, q.head, same ? null : q.rows(), ev && over0 == null ? ev : { clientX: r.left + mirror(q.ax), clientY: r.top + q.ay }, same, over0 == null ? null : r.top + over0);
      }
      function leave() { if (cur < 0) return; cur = -1; hot.textContent = ''; marks.removeAttribute('data-dim'); leaves(tip); }
      var move = function (e) { var r = svg.getBoundingClientRect(); point(find(mirror(e.clientX - r.left), e.clientY - r.top), e); };
      svg.addEventListener('pointermove', move);
      svg.addEventListener('pointerdown', move);
      svg.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') leave(); });
      svg.addEventListener('blur', leave);
      svg.addEventListener('keydown', function (e) {
        var k = e.key, end = hits.length - 1, page = Math.max(1, Math.round(end / 10)), to = jump && cur >= 0 ? jump(k, cur) : -1;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (to < 0) {
          if (k === (rtl ? 'ArrowLeft' : 'ArrowRight') || k === (next || 'ArrowDown')) to = cur + 1; else if (k === (rtl ? 'ArrowRight' : 'ArrowLeft') || k === (back || 'ArrowUp')) to = cur - 1;
          else if (k === 'PageDown') to = cur + page; else if (k === 'PageUp') to = cur - page; else if (k === 'Home') to = 0; else if (k === 'End') to = end;
          else { if (k === 'Escape' && cur >= 0) { leave(); e.stopPropagation(); } return; }
        }
        e.preventDefault(); point(clamp(to, 0, end));
      });
    }
  }
  /* a chart is watched from its first drawing on, whoever asked for it: Orion's own start then finds nothing left to do
     (GitHub #53: a figure added and drawn at once was drawn again when Orion started it) */
  function watch(el, now) {
    if (!now && !S4.util.once(el, 'chart')) return;
    if (ro) ro.observe(el);
    var said; S4.util.words(el, function () { if (said) draw(el); said = 1; });   /* its words and numbers in the language the page now has */
  }
  S4.chart = function (el, data) { draw(el, data); watch(el); };

  /* ---------- a time range control for a chart: a button group of ranges plus Custom (a date range) ----------
     <div class="s4-chart-range" data-for="#visits">
       <div class="s4-button-group" data-connected data-select="single" data-fit="content" aria-label="Range">…buttons with value="7"…, value="custom"</div>
       <div class="s4-chart-range-custom" hidden>…a date field with data-range-end…</div>
     </div>
     Fires s4-range { from, to, days, value } on the control (and on the chart named in data-for); the app redraws the
     chart with S4.chart(el, data). Custom opens its date range in place (Reveal). */
  function day(d) { return d.toISOString().slice(0, 10); }
  function rangeOf(ctl, value) {
    if (value === 'custom') {
      var a = ctl.querySelector('.s4-chart-range-custom input[type="date"][data-range-end]'), b = a && document.getElementById(a.getAttribute('data-range-end'));
      if (!a || !a.value) return null;
      var to = b && b.value || a.value;
      return { from: a.value, to: to, days: Math.round((new Date(to) - new Date(a.value)) / D1) + 1, value: value };
    }
    var n = +value || 30, end = new Date(ctl.getAttribute('data-today') || Date.now());
    return { from: day(new Date(end - (n - 1) * D1)), to: day(end), days: n, value: value };
  }
  S4.register('chart-range', '.s4-chart-range', function (ctl) {
    var custom = ctl.querySelector('.s4-chart-range-custom'), target = ctl.getAttribute('data-for') && document.querySelector(ctl.getAttribute('data-for'));
    var send = function (r) { if (!r) return; S4.util.emit(ctl, 's4-range', r); if (target) S4.util.emit(target, 's4-range', r); };
    ctl.addEventListener('s4-change', function (e) {
      if (!e.target.matches('.s4-button-group')) return;
      var v = e.detail.value;
      if (custom) {
        var open = v === 'custom';
        if (open === custom.hidden) {
          custom.hidden = false;
          S4.transition.reveal(custom, { open: open }).then(function (done) { if (!open && !done) return; custom.hidden = !open; S4.transition.restore(custom); custom.style.overflow = ''; });
        }
      }
      send(rangeOf(ctl, v));
    });
    if (custom) custom.addEventListener('change', function () { send(rangeOf(ctl, 'custom')); });
  });

  var ro = window.ResizeObserver ? new ResizeObserver(function (seen) {
    /* redraw on the next frame, never inside the observer (drawing changes the figure's height, which browsers report as a
       loop), and only when its width is not the one it was drawn at: the first report, a change of height and a chart hidden
       and shown again are no reason (round 119, GitHub #53) */
    seen.forEach(function (x) {
      var el = x.target, w = x.contentRect.width; if (!w || el._s4raf || Math.abs(w - el._s4w) < 1) return;
      el._s4raf = requestAnimationFrame(function () { el._s4raf = 0; draw(el); });
    });
  }) : null;
  S4.register('chart', '.s4-chart', function (el) { if (S4.util.once(el, 'chart')) { draw(el); watch(el, 1); } });
  /* drawn before the page's own type was in: its labels were measured in another face */
  if (document.fonts && document.fonts.status === 'loading') document.fonts.ready.then(function () { document.querySelectorAll('.s4-chart[data-drawn]').forEach(function (el) { if (!el._s4w) return; var pen = ruler(el); if (!pen) { el._s4w = 0; return; } pen.done(); if (pen.id !== el._s4pen) draw(el); }); });
})();
