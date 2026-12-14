/* Amount (decision 0102): S4.amount.format(n, { decimals }) -> { whole, dec }; S4.amount.set(el, value, opts) rolls a
   .s4-amount to a new value and, if asked, shows the change mark and a short-lived delta.
   opts: decimals (default el's data-decimals, else 2), delta (a number or ready words, faded about two seconds later),
   change (a number: its sign picks the mark, which stays), trend ('up' | 'down'), tone (a .s4-status tone for the mark), label (said with the value). */
(function () {
  var S4 = window.S4, q = function (el, c) { return el.querySelector('.s4-amount-' + c); };
  function format(n, o) {
    var d = o.decimals, f = ['', ''];
    new Intl.NumberFormat(document.documentElement.lang || undefined, { minimumFractionDigits: d, maximumFractionDigits: d }).formatToParts(Math.abs(n)).forEach(function (p) { f[/^(decimal|fraction)$/.test(p.type) ? 1 : 0] += p.value; });
    return { whole: (n < 0 ? '−' : '') + f[0], dec: f[1] };
  }
  function set(el, value, o) {
    o = o || {};
    var whole = q(el, 'whole'), dec = q(el, 'dec'), mark = q(el, 'mark'), delta = q(el, 'delta'), cur = (q(el, 'cur') || {}).textContent || '', unit = (q(el, 'unit') || {}).textContent || '';
    var d = o.decimals != null ? o.decimals : el.dataset.decimals != null ? +el.dataset.decimals : 2, f = format(value, { decimals: d }), say, dir = o.trend || (o.change != null && (o.change < 0 ? 'down' : 'up'));
    if (!whole) return;
    S4.transition.roll(whole, f.whole);
    if (dec) S4.transition.roll(dec, f.dec);
    say = (o.label ? o.label + ' ' : '') + cur + f.whole + f.dec + unit;
    if (mark && dir) {
      S4.icon.set(mark.querySelector('.s4-icon'), 'chevron-' + (dir === 'down' ? 'down' : 'up'));
      mark.setAttribute('data-tone', o.tone || (dir === 'down' ? 'warning' : 'success')); mark.setAttribute('aria-label', dir === 'down' ? 'Down' : 'Up'); mark.hidden = false;
      say += ', ' + mark.getAttribute('aria-label').toLowerCase();
    }
    if (delta && o.delta != null) {
      var n = o.delta, g = typeof n == 'number' && format(Math.abs(n), { decimals: n % 1 ? d : 0 }), t = g ? (n < 0 ? '\u2212' : '+') + cur + g.whole + g.dec : String(n);
      delta.textContent = t; delta.setAttribute('data-show', ''); say += ', ' + t.replace('+', 'plus ').replace('−', 'minus ');
      clearTimeout(delta._s4t); delta._s4t = setTimeout(function () { delta.removeAttribute('data-show'); }, 2000);
    }
    if (o.say !== false) S4.util.say(say);
  }
  S4.amount = { format: format, set: set };
})();
