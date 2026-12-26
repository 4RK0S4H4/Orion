/* Spark (decision 0140): a small line beside a number, for a stat or a table cell. No axes: the number says the value, the
   line says which way it is going.
     <span class="s4-spark" data-values="4200,4650,,5120,6240" aria-label="Balance, last five months"></span>
   S4.spark(el, values) draws other values. Nothing is measured: the drawing stretches to the box CSS gives it, so a column of a
   thousand costs no layout. A missing value is a gap, as in a chart, and the label says how many are missing. */
(function () {
  var S4 = window.S4;
  function draw(el, values) {
    var v = (values || (el.getAttribute('data-values') || '').split(',')).map(function (x) { x = typeof x === 'string' && x.trim() ? +x : typeof x === 'number' ? x : NaN; return isFinite(x) ? x : null; });
    var has = v.filter(function (x) { return x != null; }), n = v.length, lo = Infinity, hi = -Infinity, step = Math.max(1, Math.floor(n / 200));
    has.forEach(function (x) { if (x < lo) lo = x; if (x > hi) hi = x; });
    var at = function (i) { return (n > 1 ? i / (n - 1) * 100 : 50).toFixed(1) + ' ' + (hi > lo ? 100 - (v[i] - lo) / (hi - lo) * 100 : 50).toFixed(1); }, d = '', on = false, last = -1;
    for (var i = 0; i < n; i++) {
      if (v[i] == null) { on = false; continue; }
      last = i; if (i % step && i < n - 1 && v[i] !== lo && v[i] !== hi) continue;   /* past 200 points a few pixels hold them all: the ends, the lowest and the highest stay */
      d += (on ? 'L' : 'M') + at(i) + (on || v[i + 1] != null ? '' : 'h0'); on = true;
    }
    if (el._s4name == null) el._s4name = el.getAttribute('aria-label') || '';
    var W = S4.util.words(el), f = S4.util.intl(el, 'NumberFormat').format; el._s4v = values;
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', (el._s4name ? el._s4name + ': ' : '') + W(!has.length ? 'No Data' : has.length < n ? 'from {first} to {last}, highest {max}, no data for {n} of {total}' : 'from {first} to {last}, highest {max}', { first: f(has[0]), last: f(has[has.length - 1]), max: f(hi), n: n - has.length, total: n }));
    var path = '<path vector-effect="non-scaling-stroke" ';
    el.innerHTML = has.length ? '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + path + 'd="' + d + '"/>' + path + 'class="s4-spark-end" d="M' + at(last) + 'h0"/></svg>' : '';
  }
  S4.spark = draw;
  S4.register('spark', '.s4-spark[data-values]', function (el) { S4.util.words(el, function () { if (!el.firstChild || '_s4v' in el) draw(el, el._s4v); }); });
})();
