/* Skeleton behaviour (decision 0042): one sheen wave across a loading region. Each .s4-skeleton gets --_sk-x (its left
   edge within the nearest [aria-busy="true"] region, or its parent) and --_sk-w (the region's width), so the sheens of
   all placeholders line up into a single sweep. Re-measured when the region resizes. */
(function () {
  var regions = new WeakSet();
  S4.register('skeleton', '.s4-skeleton', function (sk) {
    var r = sk.closest('[aria-busy="true"]') || sk.parentElement;
    if (!r || regions.has(r)) return;
    regions.add(r);
    S4.util.placed(r, function () {
      var R = r.getBoundingClientRect(), all = [].slice.call(r.querySelectorAll('.s4-skeleton')), xs = all.map(function (s) { return s.getBoundingClientRect().left - R.left; });
      return function () { all.forEach(function (s, i) { s.style.setProperty('--_sk-w', Math.max(1, R.width) + 'px'); s.style.setProperty('--_sk-x', xs[i] + 'px'); }); };
    });
  });
})();
