/* The charts pack (decision 0118): an opt-in layer on the chart. A chart that carries data-chart is drawn here; one that
   does not is drawn by the chart in the data pack, exactly as before.
     <figure class="s4-chart" data-chart data-type="column" data-stack data-labels="Q1,Q2,Q3,Q4"
             data-series='[{"name":"Online","values":[…]},{"name":"Store","values":[…]}]' data-format="currency:USD">
       <figcaption class="s4-chart-title">Sales By Quarter</figcaption>
     </figure>
   Types: line, area, column (bars standing up), bar (bars lying down), donut, meter (one reading against data-max, with a
   data-target mark), spark. data-stack stacks the series of columns, bars and areas (otherwise they stand side by side).
   Series wear --s4-series-1 … 6 (1 is the accent; with a seed the color kit writes the rest from it, with none the quiet
   palette of series.css): a series keeps its color when others are switched off. Lines are gently smoothed (a monotone
   curve that never passes a value), bar and column ends are round, gridlines are quiet, numbers are Inter's tabular figures.
   Motion: a chart that first appears after the page's first drawing (scrolled into view, a view opened, data arrived) is
   revealed: bars grow from their baseline, lines are uncovered from the start, a donut turns in; numbers roll when the data
   changes in place (S4.transition.roll); reduced motion and a refresh with new labels are instant. Access: the svg is an
   image named by the title and described in words, it takes focus and the arrow keys move point to point (Home, End,
   Escape), a tap or a click shows the same readout as hovering, and every chart has the same numbers as a table (a Table
   button; a spark or a meter keeps its table for screen readers). Right-to-left mirrors the whole chart.
   Reuses the chart's own parts (S4.chart._k: reading the data, number formats, axis ticks, legend, readout and table). */
(function () {
  var S4 = window.S4, NS = 'http://www.w3.org/2000/svg', uid = 0, SMOOTH = 0.6, booting = document.readyState !== 'complete';
  window.addEventListener('load', function () { requestAnimationFrame(function () { booting = false; }); });
  var io = window.IntersectionObserver ? new IntersectionObserver(function (list) {
    list.forEach(function (x) { if (!x.isIntersecting) return; io.unobserve(x.target); x.target._s4rv = 2; reveal(x.target); });
  }, { threshold: 0.25 }) : null;
  function reveal(el) {
    var svg = el.querySelector(':scope > .s4-chart-plot > svg');
    if (svg) requestAnimationFrame(function () { requestAnimationFrame(function () { svg.removeAttribute('data-reveal'); }); });
  }
  function svgEl(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function color(ci) { return 'var(--_c' + (ci % 6 + 1) + ')'; }
  var r1 = function (v) { return Math.round(v * 10) / 10; };
  /* a gentle curve through the points: monotone (it never passes a value or wobbles between two equal ones), with the
     handles at SMOOTH of their full length, so corners are rounded and the line stays close to straight between points */
  function curve(P, cont) {
    var n = P.length, d = [], m = [], i, s = cont ? 'L' : 'M';
    s += r1(P[0][0]) + ' ' + r1(P[0][1]);
    if (n < 3) { for (i = 1; i < n; i++) s += 'L' + r1(P[i][0]) + ' ' + r1(P[i][1]); return s; }
    for (i = 0; i < n - 1; i++) d[i] = (P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0] || 1);
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (i = 0; i < n - 1; i++) {
      if (!d[i]) { m[i] = m[i + 1] = 0; continue; }
      var a = m[i] / d[i], b = m[i + 1] / d[i], q = a * a + b * b;
      if (q > 9) { q = 3 / Math.sqrt(q); m[i] = q * a * d[i]; m[i + 1] = q * b * d[i]; }
    }
    for (i = 0; i < n - 1; i++) {
      var h = (P[i + 1][0] - P[i][0]) / 3 * SMOOTH;
      s += 'C' + r1(P[i][0] + h) + ' ' + r1(P[i][1] + m[i] * h) + ' ' + r1(P[i + 1][0] - h) + ' ' + r1(P[i + 1][1] - m[i + 1] * h) + ' ' + r1(P[i + 1][0]) + ' ' + r1(P[i + 1][1]);
    }
    return s;
  }
  /* a bar with its data end fully round and its base square: up (a column) or along (a bar, toward the inline end); the
     round end takes at most half the bar's length, so a short bar is a short bar with round corners, never a half disc */
  function barPath(x, y, w, h, up, round) {
    /* a round end as wide as the bar is half its thickness; a bar shorter than its thickness takes a square end with small
       corners (a quarter of its length), so a short bar reads as a stub, never a half disc (GitHub #38) */
    var len = up ? h : w, th = up ? w : h, r = round ? (len < th ? len / 4 : th / 2) : 0;
    if (!r) return 'M' + r1(x) + ' ' + r1(y) + 'h' + r1(w) + 'v' + r1(h) + 'h' + r1(-w) + 'Z';
    if (up) return 'M' + r1(x) + ' ' + r1(y + h) + 'V' + r1(y + r) + 'a' + r1(r) + ' ' + r1(r) + ' 0 0 1 ' + r1(r) + ' ' + r1(-r) + 'h' + r1(w - 2 * r) + 'a' + r1(r) + ' ' + r1(r) + ' 0 0 1 ' + r1(r) + ' ' + r1(r) + 'V' + r1(y + h) + 'Z';
    return 'M' + r1(x) + ' ' + r1(y) + 'H' + r1(x + w - r) + 'a' + r1(r) + ' ' + r1(r) + ' 0 0 1 ' + r1(r) + ' ' + r1(r) + 'v' + r1(h - 2 * r) + 'a' + r1(r) + ' ' + r1(r) + ' 0 0 1 ' + r1(-r) + ' ' + r1(r) + 'H' + r1(x) + 'Z';
  }
  /* round axis steps over [lo, hi] (lo is 0 unless a value is below it) */
  function ticks(lo, hi) {
    var span = hi - lo || 1, raw = span / 4, pow = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / pow;
    var step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow, out = [];
    for (var v = Math.floor(lo / step) * step; v < hi + step * 0.999; v += step) out.push(+v.toPrecision(12));
    return out;
  }
  /* text width, measured in the svg it will be drawn in (a guess when nothing is laid out yet) */
  function measurer(svg) {
    var t = svgEl('text', { class: 's4-chart-axis', x: -999, y: -999 }, svg);
    var f = function (s, cls) { t.setAttribute('class', cls || 's4-chart-axis'); t.textContent = s; var w = 0; try { w = t.getComputedTextLength(); } catch (e) {} return w || String(s).length * 7; };
    f.done = function () { t.remove(); };
    return f;
  }
  /* words that do not fit a width go on more lines (never cut, never split) */
  function lines(s, max, tw) {
    var out = [], cur = '';
    String(s).split(/\s+/).forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (cur && tw(t) > max) { out.push(cur); cur = w; } else cur = t; });
    if (cur) out.push(cur);
    return out.length ? out : [''];
  }
  function text(parent, x, y, s, anchor, cls) { var e = svgEl('text', { x: r1(x), y: r1(y), 'text-anchor': anchor || 'middle', class: cls || 's4-chart-axis' }, parent); e.textContent = s; return e; }

  function draw(el, data) {
    var K = S4.chart._k;
    var before = el._s4labels, fresh = !!data && before != null;   /* new data for a chart already drawn */
    if (data) el._s4data = data;
    var all = K.read(el), type = el.getAttribute('data-type') || 'column', stack = el.hasAttribute('data-stack'), nAll = all.series.length;
    if (!all.labels.length) all.labels = (all.series[0] ? all.series[0].values : []).map(function (v, i) { return String(i + 1); });   /* a spark's points have no names: number them for its table */
    el._s4labels = all.labels.join('\n');
    var off = el._s4off || {};
    var d = { labels: all.labels, series: all.series.map(function (s, i) { s.ci = i; return s; }).filter(function (s) { return !off[s.name]; }) };
    if (!d.series.length) d.series = all.series.slice(0, 1);
    var n = d.series.length, fmt = K.fmt(el.getAttribute('data-format')), short = K.fmt(el.getAttribute('data-format'), true);
    var rtl = getComputedStyle(el).direction === 'rtl', spark = type === 'spark', round = type === 'donut' || type === 'meter';
    var roll = fresh && before === el._s4labels;   /* the same categories with new values roll; new labels are a refresh: instant */
    var plot = el.querySelector(':scope > .s4-chart-plot');
    if (!plot) {
      plot = document.createElement('div'); plot.className = 's4-chart-plot'; el.appendChild(plot);
      var tp = document.createElement('div'); tp.className = 's4-chart-tip'; tp.hidden = true; tp.setAttribute('aria-hidden', 'true'); tp.setAttribute('role', 'status'); el.appendChild(tp);
    }
    var tip = el.querySelector(':scope > .s4-chart-tip');
    var title = el.querySelector('.s4-chart-title'), name = el.getAttribute('aria-label') || (title ? title.childNodes[0] && title.childNodes[0].textContent.trim() || title.textContent.trim() : 'Chart');
    var laid = plot.clientWidth || el.clientWidth, W = Math.max(120, Math.round(laid || 320));
    if (!laid) el._s4w = 0; /* drawn while hidden: the first real width redraws it (chart.js) */
    var nums = el._s4nums || {}; el._s4nums = {};
    plot.textContent = '';
    var svg = svgEl('svg', { width: W, role: 'img', 'aria-label': name, tabindex: spark ? '-1' : '0' }, plot);
    var did = 's4-chart-d' + (++uid), desc = svgEl('desc', { id: did }, svg);
    svg.setAttribute('aria-describedby', did);
    var tw = measurer(svg);
    var frame = svgEl('g', {}, svg), grid = svgEl('g', {}, frame), marks = svgEl('g', { class: 's4-chart-marks' }, frame), over = svgEl('g', {}, frame), hits = [], H, mirror = function (x) { return rtl ? W - x : x; };
    var num = function (key, x, y, s, at) {   /* a number drawn over the chart in HTML, so it can roll */
      var e = document.createElement('span'); e.className = 's4-chart-num'; e.setAttribute('data-at', at); e.setAttribute('aria-hidden', 'true');
      e.style.left = r1(mirror(x)) + 'px'; e.style.top = r1(y) + 'px'; plot.appendChild(e);
      el._s4nums[key] = s;
      if (roll && nums[key] != null && nums[key] !== s) { e.textContent = nums[key]; S4.transition.roll(e, s); } else e.textContent = s;
      return e;
    };
    var summary = K.summary(d, fmt);

    if (round) {
      /* donut: parts of one whole; meter: one reading (or its parts) against data-max, with an optional data-target */
      var meter = type === 'meter', vals = d.series[0].values.slice(0, meter ? 6 : 5), sum = vals.reduce(function (a, b) { return a + b; }, 0);
      var max = meter ? +el.getAttribute('data-max') || 100 : sum || 1, target = meter && el.hasAttribute('data-target') ? +el.getAttribute('data-target') : null;
      H = Math.min(W, meter ? 180 : 200);
      var sw = 14, R = (meter ? H * 0.56 : H / 2) - sw / 2 - 2, cx = W / 2, cy = meter ? H / 2 + 12 : H / 2, span = meter ? 240 : 360, at0 = meter ? 150 : -90;
      var P = function (a, r) { var t = a * Math.PI / 180; return [cx + (r || R) * Math.cos(t), cy + (r || R) * Math.sin(t)]; };
      var arc = function (a0, a1) { var p0 = P(a0), p1 = P(a1); return 'M' + r1(p0[0]) + ' ' + r1(p0[1]) + 'A' + r1(R) + ' ' + r1(R) + ' 0 ' + (a1 - a0 > 180 ? 1 : 0) + ' 1 ' + r1(p1[0]) + ' ' + r1(p1[1]); };
      var ring = 'M' + r1(cx) + ' ' + r1(cy - R) + 'a' + r1(R) + ' ' + r1(R) + ' 0 1 1 -0.01 0';
      svgEl('path', { d: meter ? arc(at0, at0 + span) : ring, class: 's4-chart-track' }, grid);
      marks.style.transformOrigin = r1(cx) + 'px ' + r1(cy) + 'px';
      /* round ends: each part is shortened by its cap and a 2px gap, so the parts never touch */
      var cap = (sw / 2) / R * 180 / Math.PI, gap = 2 / R * 180 / Math.PI, at = at0, parts = vals.filter(Boolean).length;
      vals.forEach(function (v, i) {
        var sweep = Math.min(v, Math.max(0, max - (at - at0) / span * max)) / max * span, a0 = at, a1 = at + sweep; at += sweep;
        if (!(sweep > 0)) return;
        var trim = parts > 1 ? cap + gap / 2 : (meter ? cap : 0), seg;
        if (!meter && parts === 1) seg = svgEl('path', { d: ring, class: 's4-chart-arc', style: 'stroke:' + color(i) }, marks);
        else if (a1 - a0 <= 2 * trim) { var c = P((a0 + a1) / 2); seg = svgEl('circle', { cx: r1(c[0]), cy: r1(c[1]), r: sw / 2, class: 's4-chart-mark', style: 'fill:' + color(i) }, marks); }
        else seg = svgEl('path', { d: arc(meter && i === 0 && parts === 1 ? a0 + cap : a0 + trim, a1 - trim), class: 's4-chart-arc', style: 'stroke:' + color(i) }, marks);
        seg.setAttribute('data-i', i);
        var mid = P((a0 + a1) / 2);
        hits.push({ i: i, ax: mid[0], ay: mid[1], arc: [a0 - at0, a1 - at0], c: [cx, cy, R, at0] });
      });
      if (target != null) { var t0 = P(at0 + Math.min(1, Math.max(0, target / max)) * span, R - sw / 2 - 3), t1 = P(at0 + Math.min(1, Math.max(0, target / max)) * span, R + sw / 2 + 3); svgEl('line', { x1: r1(t0[0]), y1: r1(t0[1]), x2: r1(t1[0]), y2: r1(t1[1]), class: 's4-chart-target' }, over); }
      var lab = meter ? (el.getAttribute('data-total-label') || 'of ' + fmt(max)) : (el.getAttribute('data-total-label') || 'Total');
      num('total', cx, cy, meter ? short(sum) : short(sum), 'centre').setAttribute('data-big', '');
      var sub = document.createElement('span'); sub.className = 's4-chart-num'; sub.setAttribute('data-at', 'under'); sub.setAttribute('aria-hidden', 'true'); sub.style.left = r1(mirror(cx)) + 'px'; sub.style.top = r1(cy) + 'px'; sub.textContent = lab; plot.appendChild(sub);
      var legendItems = d.labels.slice(0, vals.length).map(function (l, i) { return { name: l + ' · ' + fmt(vals[i]), color: color(i) }; });
      if (meter && vals.length < 2) legendItems = [];
      summary = (meter ? fmt(sum) + ' of ' + fmt(max) + (target != null ? ', target ' + fmt(target) : '') : '') + (vals.length > (meter ? 1 : 0) ? (meter ? ': ' : '') + d.labels.slice(0, vals.length).map(function (l, i) { return l + ' ' + fmt(vals[i]) + (meter ? '' : ' (' + Math.round(vals[i] / (sum || 1) * 100) + '%)'); }).join(', ') : '');
      K.legend(el, legendItems);
      /* the table: the parts (or the reading), then for a meter what it is out of and its target */
      var rows = { labels: meter && vals.length < 2 ? [d.series[0].name || 'Value'] : d.labels.slice(0, vals.length), series: [{ name: d.series[0].name || 'Value', values: meter && vals.length < 2 ? [sum] : vals }] };
      if (meter) { rows.labels.push('Out Of'); rows.series[0].values.push(max); if (target != null) { rows.labels.push('Target'); rows.series[0].values.push(target); } }
      finish(meter ? 'hidden' : 'button', rows);
      if (!meter || vals.length > 1) wire(function (h) { return [{ name: '', value: fmt(vals[h.i]) + (meter ? ' of ' + fmt(max) : ' · ' + Math.round(vals[h.i] / (sum || 1) * 100) + '%'), color: color(h.i) }]; }, function (h) { return d.labels[h.i] || d.series[0].name || ''; }, 'both');
      else wire(function () { return [{ name: '', value: fmt(sum) + ' of ' + fmt(max) + (target != null ? ' · target ' + fmt(target) : ''), color: color(0) }]; }, function () { return d.series[0].name || name; }, 'both');
      return;
    }

    /* ---------- the value axis ---------- */
    var count = d.labels.length || Math.max.apply(null, d.series.map(function (s) { return s.values.length; }));
    var bar = type === 'bar', lineLike = type === 'line' || type === 'area' || spark, val = function (s, i) { return Math.max(stack ? 0 : -Infinity, s.values[i] || 0); };
    var sums = []; for (var i = 0; i < count; i++) sums[i] = stack ? d.series.reduce(function (a, s) { return a + Math.max(0, s.values[i] || 0); }, 0) : Math.max.apply(null, d.series.map(function (s) { return val(s, i); }));
    var mins = d.series.map(function (s) { return Math.min.apply(null, s.values.slice(0, count).concat(0)); });
    var hiV = Math.max.apply(null, sums.concat(0)), loV = stack ? 0 : Math.min.apply(null, mins.concat(0));
    if (spark) { loV = Math.min.apply(null, d.series[0].values); if (hiV === loV) hiV = loV + 1; }
    var tk = spark ? [loV, hiV] : ticks(loV, hiV), lo = tk[0], hi = tk[tk.length - 1];
    var tickW = spark || bar ? 0 : Math.max.apply(null, tk.map(function (t) { return tw(short(t)); }));

    if (bar) {
      /* bars lie down: a row per label; the label beside the bars when it fits in 40% of the width, else above them */
      var labW = Math.max.apply(null, d.labels.map(function (l) { return tw(l); }).concat(0)), valW = Math.max.apply(null, d.series.map(function (s) { return Math.max.apply(null, s.values.map(function (v) { return tw(short(v), 's4-chart-value'); })); }).concat(0));
      var beside = labW + 12 <= W * 0.4, padL = beside ? labW + 12 : 2, padR = (stack || n === 1 ? valW + 8 : 4) + 4, pw = W - padL - padR;
      var thick = n > 1 && !stack ? 12 : 20, rowBars = n > 1 && !stack ? n * thick + (n - 1) * 2 : thick, labelLines = d.labels.map(function (l) { return beside ? [l] : lines(l, W - 4, tw); });
      var rowsH = labelLines.map(function (ll) { return beside ? Math.max(rowBars, 16) + 14 : ll.length * 16 + 4 + rowBars + 14; });
      var padT = 6, axisH = 22; H = padT + rowsH.reduce(function (a, b) { return a + b; }, 0) + axisH;
      var Xb = function (v) { return padL + (v - lo) / (hi - lo || 1) * pw; };
      /* names above their bars start at the bars' base: a line breaks where it would cross a name (it never runs through one) */
      var gaps = [], gy = padT;
      if (!beside) labelLines.forEach(function (ll, i) { gaps.push([gy, gy + ll.length * 16 + 4, 8 + Math.max.apply(null, ll.map(function (s) { return tw(s); }))]); gy += rowsH[i]; });
      tk.forEach(function (t) { var x = Xb(t), d = 'M' + r1(x) + ' ' + padT; gaps.forEach(function (g) { if (x < g[2]) d += 'V' + g[0] + 'M' + r1(x) + ' ' + g[1]; }); svgEl('path', { d: d + 'V' + (H - axisH), class: t === 0 ? 's4-chart-base' : 's4-chart-grid' }, grid); text(grid, x, H - 6, short(t), t === hi && x > W - 20 ? 'end' : t === lo && x < 20 ? 'start' : 'middle'); });
      var y = padT;
      d.labels.forEach(function (l, i) {
        var top = y, by = beside ? y + (rowsH[i] - rowBars) / 2 : y + labelLines[i].length * 16 + 4;
        if (beside) text(grid, padL - 8, top + rowsH[i] / 2 + 4, l, 'end');
        else { var te = text(grid, 2, top + 12, '', 'start'); labelLines[i].forEach(function (ln, k) { var ts = svgEl('tspan', { x: 2, dy: k ? 16 : 0 }, te); ts.textContent = ln; }); }
        var acc = 0;
        d.series.forEach(function (s, si) {
          var v = val(s, i), x0 = stack ? Xb(acc) : Xb(Math.min(0, v)), w = Math.max(1, Math.abs(Xb(v) - Xb(0))), yb = stack ? by : by + si * (thick + 2), last = !stack || si === n - 1 || !d.series.slice(si + 1).some(function (o) { return val(o, i) > 0; });
          if (stack) { acc += v; if (!v) return; }
          var gapW = stack && !last ? 2 : 0;
          svgEl('path', { d: barPath(x0, yb, Math.max(1, w - gapW), thick, false, last && v >= 0), class: 's4-chart-mark', style: 'fill:' + color(s.ci), 'data-i': i }, marks);
        });
        var end = stack ? Xb(acc) : null;
        if (stack || n === 1) num('v' + i, (stack ? end : Xb(val(d.series[0], i))) + 6, by + thick / 2, short(stack ? acc : val(d.series[0], i)), 'end');
        hits.push({ i: i, x: 0, y: top, w: W, h: rowsH[i], ax: stack ? end : Xb(Math.max.apply(null, d.series.map(function (s) { return val(s, i); }))), ay: by + rowBars / 2 });
        y += rowsH[i];
      });
      marks.style.transformOrigin = r1(Xb(Math.max(0, lo))) + 'px 0px';
    } else {
      var padL = spark ? 3 : tickW + 10, padR = spark ? 5 : lineLike ? 10 : 4, padT = spark ? 5 : 22, padB = spark ? 5 : 24;
      H = spark ? Math.max(24, Math.round(plot.clientHeight || 32)) : Math.round(Math.max(160, Math.min(260, W * 0.5)));
      var pw = W - padL - padR, ph = H - padT - padB, band = pw / (lineLike ? Math.max(1, count - 1) : count);
      var X = function (i) { return lineLike ? padL + (count > 1 ? i * band : pw / 2) : padL + i * band + band / 2; };
      var Y = function (v) { return padT + ph - (v - lo) / (hi - lo || 1) * ph; };
      if (!spark) {
        tk.forEach(function (t) { var yy = Y(t); svgEl('line', { x1: padL, x2: W - padR, y1: r1(yy), y2: r1(yy), class: t === 0 ? 's4-chart-base' : 's4-chart-grid' }, grid); text(grid, padL - 8, yy + 4, short(t), 'end'); });
        /* category labels: as many as fit with room between them; the first and last of a line sit inside the plot */
        var lw = Math.max.apply(null, d.labels.map(function (l) { return tw(l); }).concat(1)), every = Math.max(1, Math.ceil(count / Math.max(1, Math.floor((pw + (lineLike ? band : 0)) / (lw + 12)))));
        d.labels.forEach(function (l, i) { if (i % every) return; text(grid, X(i), H - 6, l, lineLike && i === 0 ? 'start' : lineLike && i === count - 1 ? 'end' : 'middle'); });
      }
      if (!lineLike) {
        /* columns: 16 wide at most, side by side or stacked; a wide window spaces them, never fattens them (decision 0070) */
        var cw = stack ? Math.min(16, band - 8) : Math.min(16, (band - 8 - 2 * (n - 1)) / n), gw = stack ? cw : n * cw + 2 * (n - 1);
        for (var j = 0; j < count; j++) {
          var acc = 0;
          d.series.forEach(function (s, si) {
            var v = val(s, j); if (stack && !v) return;
            var x = X(j) - gw / 2 + (stack ? 0 : si * (cw + 2)), y0 = stack ? Y(acc + v) : Y(Math.max(0, v)), h = stack ? Y(acc) - Y(acc + v) : Math.abs(Y(v) - Y(0)), last = !stack || !d.series.slice(si + 1).some(function (o) { return val(o, j) > 0; });
            if (stack) acc += v;
            var gapH = stack && !last ? 2 : 0;
            svgEl('path', { d: barPath(x, y0 + gapH, cw, Math.max(1, h - gapH), true, last && v >= 0), class: 's4-chart-mark', style: 'fill:' + color(s.ci), 'data-i': j }, marks);
          });
          hits.push({ i: j, x: padL + j * band, y: padT, w: band, h: ph, ax: X(j), ay: Y(sums[j]) });
        }
        /* one number on what matters: the tallest column (or stack) */
        if (n === 1 || stack) { var top = sums.indexOf(Math.max.apply(null, sums)); num('top', X(top), Y(sums[top]) - 6, short(sums[top]), 'top'); }
        marks.style.transformOrigin = '0px ' + r1(Y(Math.max(0, lo))) + 'px';
      } else {
        var base = [], area = type === 'area';
        for (var b = 0; b < count; b++) base[b] = 0;
        d.series.forEach(function (s, si) {
          var pts = [], low = [];
          for (var i2 = 0; i2 < count; i2++) { var v = stack ? base[i2] + val(s, i2) : s.values[i2] || 0; pts.push([X(i2), Y(v)]); low.push([X(i2), Y(stack ? base[i2] : Math.max(lo, 0))]); if (stack) base[i2] = v; }
          if (area && !spark) svgEl('path', { d: curve(pts) + (stack ? curve(low.slice().reverse(), true) : 'L' + r1(pts[count - 1][0]) + ' ' + r1(low[0][1]) + 'L' + r1(pts[0][0]) + ' ' + r1(low[0][1])) + 'Z', class: 's4-chart-area', style: 'fill:' + color(s.ci) }, marks);
          svgEl('path', { d: curve(pts), class: 's4-chart-line', style: 'stroke:' + color(s.ci) }, marks);
          svgEl('circle', { cx: r1(pts[count - 1][0]), cy: r1(pts[count - 1][1]), r: spark ? 3 : 4, class: 's4-chart-dot', style: 'fill:' + color(s.ci) }, marks);
          if (!spark && (n === 1 || stack && si === n - 1)) num('end', pts[count - 1][0], pts[count - 1][1] - 10, short(stack ? base[count - 1] : s.values[count - 1] || 0), 'top-end');
        });
        if (!spark) for (var k = 0; k < count; k++) hits.push({ i: k, x: X(k) - band / 2, y: padT, w: band, h: ph, ax: X(k), ay: Y(sums[k]) });
        /* a line is uncovered from its start: a clip whose rectangle grows (by transform) on Reveal */
        var cid = 's4-chart-c' + uid, clip = svgEl('clipPath', { id: cid }, svg);
        svgEl('rect', { x: 0, y: -8, width: W, height: H + 16, class: 's4-chart-uncover', style: 'transform-origin:' + r1(padL) + 'px 0px' }, clip);
        marks.setAttribute('clip-path', 'url(#' + cid + ')');
        marks.setAttribute('data-line', '');
      }
    }
    finish(spark ? 'hidden' : 'button', all);
    if (!spark) {
      if (nAll > 1) K.legend(el, all.series.map(function (s, i) { return { name: s.name, color: color(i), off: !!off[s.name] }; })); else K.legend(el, []);
      var cross = svgEl('line', { class: 's4-chart-cross', y1: 22, y2: H - 24, x1: 0, x2: 0, style: 'display:none' }, over);
      wire(function (h) { return d.series.map(function (s) { return { name: nAll > 1 ? s.name : '', value: fmt(s.values[h.i] || 0), color: color(s.ci) }; }).concat(stack && n > 1 ? [{ name: 'Total', value: fmt(sums[h.i]), color: 'transparent' }] : []); }, function (h) { return d.labels[h.i] || ''; }, bar ? 'vertical' : 'horizontal', function (h) {
        if (!lineLike) return;
        cross.setAttribute('x1', r1(h.ax)); cross.setAttribute('x2', r1(h.ax)); cross.style.display = h.show ? '' : 'none';
        svg.querySelectorAll('[data-hover]').forEach(function (x) { x.remove(); });
        if (h.show) d.series.forEach(function (s) { var cum = stack ? d.series.slice(0, d.series.indexOf(s) + 1).reduce(function (a, o) { return a + val(o, h.i); }, 0) : s.values[h.i] || 0; svgEl('circle', { cx: r1(h.ax), cy: r1(Y(cum)), r: 4, class: 's4-chart-dot', 'data-hover': '', style: 'fill:' + color(s.ci) }, marks); });
      });
    }

    /* the description, the table, right-to-left, the size and Reveal */
    function finish(tableKind, rows) {
      tw.done();
      desc.textContent = summary + (spark ? '' : '. Use the arrow keys to move from point to point.');
      svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      if (!el.hasAttribute('data-no-table')) {
        K.table(el, rows, fmt, name);
        var tb = el.querySelector(':scope > .s4-chart-toggle'), wrap = el.querySelector(':scope > .s4-chart-table');
        if (tb && tb.nextElementSibling !== plot) el.insertBefore(tb, plot);   /* it sits at the top end: it comes before the chart in focus order too */
        if (tableKind === 'hidden' && tb) { tb.hidden = true; wrap.hidden = false; wrap.classList.add('s4-visually-hidden'); }
      }
      if (rtl) {
        /* mirrored: the whole drawing is flipped, and each text turned back around its own anchor */
        frame.setAttribute('transform', 'matrix(-1 0 0 1 ' + W + ' 0)');
        frame.querySelectorAll('text').forEach(function (t) { var x = +t.getAttribute('x'), a = t.getAttribute('text-anchor'); t.setAttribute('transform', 'matrix(-1 0 0 1 ' + r1(2 * x) + ' 0)'); t.setAttribute('text-anchor', a === 'start' ? 'end' : a === 'end' ? 'start' : a); });
      }
      if (!el._s4rv) {
        /* first drawing: on screen while the page first draws, it is simply there; anywhere else it reveals when it is seen */
        var r = el.getBoundingClientRect(), seen = r.width > 0 && r.bottom > 0 && r.top < innerHeight;
        el._s4rv = booting && seen || !io ? 2 : 1;
        if (el._s4rv === 1) { svg.setAttribute('data-reveal', ''); io.observe(el); }
      } else if (el._s4rv === 1) svg.setAttribute('data-reveal', '');
      el.setAttribute('data-drawn', type);
    }
    /* hover, tap and the keyboard share one current point; nothing is hover-only */
    function wire(rowsOf, headOf, keys, mark) {
      var cur = -1;
      function point(i, ev) {
        cur = i; var h = hits[i]; if (!h) return leave();
        marks.querySelectorAll('[data-i]').forEach(function (m) { m.toggleAttribute('data-dim', +m.getAttribute('data-i') !== h.i); });
        if (mark) mark({ ax: h.ax, i: h.i, show: true });
        var r = svg.getBoundingClientRect(), at = ev || { clientX: r.left + mirror(h.ax), clientY: r.top + h.ay };
        K.show(el, tip, headOf(h), rowsOf(h), at);
      }
      function leave() { cur = -1; marks.querySelectorAll('[data-dim]').forEach(function (m) { m.removeAttribute('data-dim'); }); if (mark && hits[0]) mark({ ax: 0, i: 0, show: false }); K.hide(tip); }
      function hitAt(e) {
        var r = svg.getBoundingClientRect(), x = mirror(e.clientX - r.left), y = e.clientY - r.top, best = -1;
        hits.forEach(function (h, i) {
          if (h.c) {   /* a part of a ring: the pointer's angle round the centre, near the ring */
            var a = ((Math.atan2(y - h.c[1], x - h.c[0]) * 180 / Math.PI - h.c[3]) % 360 + 360) % 360, dd = Math.abs(Math.hypot(x - h.c[0], y - h.c[1]) - h.c[2]);
            if (dd < 24 && a >= h.arc[0] && a <= h.arc[1]) best = i;
            return;
          }
          if (x >= h.x && x <= h.x + h.w && y >= h.y - 8 && y <= h.y + h.h + 8) best = i;
        });
        return best;
      }
      svg.addEventListener('pointermove', function (e) { var i = hitAt(e); if (i < 0) leave(); else if (i !== cur || !tip.hidden) point(i, e); });
      svg.addEventListener('pointerdown', function (e) { var i = hitAt(e); if (i >= 0) point(i, e); });
      svg.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') leave(); });
      svg.addEventListener('blur', leave);
      svg.addEventListener('keydown', function (e) {
        var k = e.key, fwd = keys === 'vertical' ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight', back = keys === 'vertical' ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
        if (keys === 'both') { fwd = k === 'ArrowDown' || k === (rtl ? 'ArrowLeft' : 'ArrowRight') ? k : fwd; back = k === 'ArrowUp' || k === (rtl ? 'ArrowRight' : 'ArrowLeft') ? k : back; }
        if (k === fwd) point(Math.min(hits.length - 1, cur + 1)); else if (k === back) point(Math.max(0, cur < 0 ? 0 : cur - 1));
        else if (k === 'Home') point(0); else if (k === 'End') point(hits.length - 1); else if (k === 'Escape' && cur >= 0) leave(); else return;
        e.preventDefault();
      });
    }
  }
  S4.charts = { draw: draw };
})();
