/* Amount (decision 0102): S4.amount.format(n, { decimals }) -> { whole, dec }; S4.amount.set(el, value, opts) rolls a
   .s4-amount to a new value and, if asked, shows the change mark and a short-lived delta.
   opts: decimals (default el's data-decimals, else 2), delta (ready words such as '+$42', faded about two seconds later),
   change (a number: its sign picks the mark, which stays), label (said with the value). */
(function () {
  var S4 = window.S4, q = function (el, c) { return el.querySelector('.s4-amount-' + c); };
  function format(n, o) {   /* o.el: whose language it is written in (the page's without it) */
    var d = o.decimals, f = ['', ''];
    S4.util.intl(o.el, 'NumberFormat', { minimumFractionDigits: d, maximumFractionDigits: d }).formatToParts(Math.abs(n)).forEach(function (p) { f[/^(decimal|fraction)$/.test(p.type) ? 1 : 0] += p.value; });
    return { whole: (n < 0 ? '−' : '') + f[0], dec: f[1] };
  }
  function set(el, value, o) {
    o = o || {};
    var whole = q(el, 'whole'), dec = q(el, 'dec'), mark = q(el, 'mark'), delta = q(el, 'delta'), cur = (q(el, 'cur') || {}).textContent || '', unit = (q(el, 'unit') || {}).textContent || '';
    var d = o.decimals ?? el.dataset.decimals ?? 2, f = format(value, { decimals: d, el: el }), W = S4.util.words(el), say, dir = o.change != null && (o.change < 0 ? 'down' : 'up');
    if (!whole) return;
    if (!el._s4amount) S4.util.words(el, function () {   /* another language: the same number in its own figures */
      var a = el._s4amount, g; if (!a) return;
      g = format(a[0], { decimals: a[1], el: el }); whole.textContent = g.whole; if (dec) dec.textContent = g.dec;
    });
    el._s4amount = [value, d];
    S4.transition.roll(whole, f.whole);
    if (dec) S4.transition.roll(dec, f.dec);
    say = (o.label ? o.label + ' ' : '') + cur + f.whole + f.dec + unit;
    if (mark && dir) {
      S4.icon.set(mark.querySelector('.s4-icon'), 'chevron-' + dir);
      mark.setAttribute('data-tone', dir === 'down' ? 'warning' : 'success'); W.to(mark, 'aria-label', dir === 'down' ? 'Down^change' : 'Up^change'); mark.hidden = false;
      say += ', ' + mark.getAttribute('aria-label');
    }
    if (delta && o.delta != null) {
      delta.textContent = o.delta; delta.setAttribute('data-show', ''); say += ', ' + o.delta;
      clearTimeout(delta._s4t); delta._s4t = setTimeout(function () { delta.removeAttribute('data-show'); }, 2000);
    }
    S4.util.say(say);
  }
  S4.amount = { format: format, set: set };
})();
