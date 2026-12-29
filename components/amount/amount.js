/* Amount (decision 0102): S4.amount.format(n, { decimals }) -> { whole, dec }; S4.amount.set(el, value, opts) rolls a
   .s4-amount to a new value and, if asked, shows the change mark and a short-lived delta.
   opts: decimals (default el's data-decimals, else 2), delta (ready words such as '+$42', faded about two seconds later),
   change (a number: its sign picks the mark, which stays), label (said with the value).
   The currency stands where the language puts it (decision 0150): before the number in English, behind it in German, and to the left of it in every
   language written from right to left. With data-currency (USD) Orion writes the sign too, and with data-value (84320) the number, again when lang changes. */
(function () {
  var S4 = window.S4, q = function (el, c) { return el.querySelector('.s4-amount-' + c); };
  function format(n, o) {   /* o.el: whose language it is written in (the page's without it) */
    var d = o.decimals, f = ['', ''];
    S4.util.intl(o.el, 'NumberFormat', { minimumFractionDigits: d, maximumFractionDigits: d }).formatToParts(Math.abs(n)).forEach(function (p) { f[/^(decimal|fraction)$/.test(p.type) ? 1 : 0] += p.value; });
    return { whole: (n < 0 ? '−' : '') + f[0], dec: f[1] };
  }
  function write(node, text) { if (node && node.textContent !== text) node.textContent = text; }
  /* the parts in the order of the language, and one piece of them in text that runs from right to left: the number, with a sign or a unit that touches it, reads
     from left to right in an isolate of its own (LRI to PDI, in spans Orion owns); a page in English is left as it was written */
  function lay(el) {
    var cur = q(el, 'cur'), whole = q(el, 'whole'), end = q(el, 'dec') || whole, unit = q(el, 'unit'), code = el.dataset.currency, first = 1, gap = '', was, p, t, c;
    var put = function (text) { var s = S4.util.own(document.createElement('span')); s.textContent = text; el._s4lay.push(s); return s; };
    (el._s4lay || []).forEach(function (s) { s.remove(); }); el._s4lay = [];
    if (cur) {
      p = S4.util.intl(el, 'NumberFormat', { style: 'currency', currency: code || 'USD' }).formatToParts(1);
      t = p.map(function (x) { return x.type; }); c = t.indexOf('currency');
      was = !!(cur.compareDocumentPosition(whole) & 4); if (el._s4first == null) el._s4first = was;   /* where the page wrote it: English keeps that */
      first = code || !/^en/.test(S4.util.locale(el) || 'en') ? c < t.indexOf('integer') : el._s4first;
      if (code) write(cur, p[c].value);
      if (/\s/.test((p[first ? c + 1 : c - 1] || {}).value)) gap = '\u00a0';
      if (first !== was) first ? whole.before(cur) : end.after(cur);
    }
    if ((el.closest('[dir]') || 0).dir === 'rtl') {
      (cur && first ? cur : whole).before(put('\u2066'));
      (unit && first && !/[\u0590-\u08ff]/.test(unit.textContent) ? unit : end).after(put('\u2069'));
    }
    if (gap) (first ? whole : cur).before(put(gap));
  }
  /* once for each: the number and its parts, now and again in another language */
  function speak(el) {
    var v = el.dataset.value;
    if (!q(el, 'whole') || el._s4lay) return;
    if (v && !el._s4amount) el._s4amount = [+v, el.dataset.decimals ?? 2];
    S4.util.words(el, function () {
      var a = el._s4amount, f; lay(el); if (!a) return;
      f = format(a[0], { decimals: a[1], el: el }); write(q(el, 'whole'), f.whole); write(q(el, 'dec'), f.dec);
    });
  }
  function set(el, value, o) {
    o = o || {};
    var whole = q(el, 'whole'), dec = q(el, 'dec'), mark = q(el, 'mark'), delta = q(el, 'delta'), cur = q(el, 'cur'), unit = (q(el, 'unit') || {}).textContent || '';
    var d = o.decimals ?? el.dataset.decimals ?? 2, f = format(value, { decimals: d, el: el }), W = S4.util.words(el), say, dir = o.change != null && (o.change < 0 ? 'down' : 'up');
    if (!whole) return;
    speak(el); el._s4amount = [value, d];
    S4.transition.roll(whole, f.whole);
    if (dec) S4.transition.roll(dec, f.dec);
    say = f.whole + f.dec; if (cur) say = cur.compareDocumentPosition(whole) & 4 ? cur.textContent + say : say + '\u00a0' + cur.textContent;
    say = (o.label ? o.label + ' ' : '') + say + unit;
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
  S4.register('amount', '.s4-amount', speak);
})();
