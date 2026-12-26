/* Rating: a read-only display with its number beside it (never the stars alone), and an input (a radio group).
     <span class="s4-rating" data-value="4.5" data-count="128"></span>                         display; half steps
     <fieldset class="s4-rating" data-input data-name="service" data-value="4" data-labels="Poor,Fair,Good,Very Good,Excellent">
       <legend>Rate the Service</legend>
     </fieldset>                                                                             input; whole steps
   data-max (default 5). The display rounds to halves and reads "Rated 4.5 out of 5, 128 reviews". The input is real radio
   buttons (arrow keys, forms, required); hovering previews, tapping the chosen star again clears it, and the words
   beside it ("Very Good", or "4 of 5") say the choice. Fires s4-change { value } on the input. S4.rating.set(el, n). */
(function () {
  var S4 = window.S4, uid = 0;
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6-4.4-4.2 6-.8z"/></svg>';
  function span(c, t) { var e = document.createElement('span'); e.className = c; if (t != null) e.textContent = t; return e; }
  function star(fill) {
    var s = span('s4-rating-mark');
    s.innerHTML = '<span class="s4-rating-empty">' + STAR + '</span><span class="s4-rating-full">' + STAR + '</span>';
    if (fill != null) s.style.setProperty('--_fill', (fill * 100) + '%');
    return s;
  }
  S4.rating = { set: function (el, n) { if (el._s4rating) el._s4rating(n); } };
  S4.register('rating', '.s4-rating', function (r) {
    var W = S4.util.words(r);
    var max = Math.max(1, +r.dataset.max || 5);
    if (!r.hasAttribute('data-input')) {
      /* ---------- display ---------- */
      var draw = function (raw) {
        raw = Math.max(0, Math.min(max, +raw || 0));
        var said = S4.util.intl(r, 'NumberFormat', { maximumFractionDigits: 1 }).format(raw), v = Math.round(raw * 2) / 2;   /* the stars show halves; the number says the real value */
        r.innerHTML = '';
        var stars = span('s4-rating-stars');
        for (var i = 0; i < max; i++) stars.appendChild(star(Math.max(0, Math.min(1, v - i))));
        r.appendChild(stars);
        r.appendChild(span('s4-rating-value', said));
        var count = r.dataset.count;
        if (count) r.appendChild(span('s4-rating-count', W('({n})', { n: +count })));
        r.setAttribute('role', 'img');
        r.setAttribute('aria-label', W(count ? ['Rated {value} out of {max}, {n} review', 'Rated {value} out of {max}, {n} reviews'] : 'Rated {value} out of {max}', { value: said, max: max, n: +count }));
      };
      S4.util.words(r, function () { draw(r.dataset.value); });
      r._s4rating = function (n) { r.dataset.value = n; draw(n); };
      return;
    }
    /* ---------- input: a radio group ---------- */
    var name = r.dataset.name || ('s4-rating-' + (++uid));
    var labels = (r.dataset.labels || '').split(',').map(function (s) { return s.trim(); });
    var required = r.hasAttribute('data-required');
    var row = S4.util.own(span('s4-rating-stars'));
    var radios = [];
    for (var i = 1; i <= max; i++) {
      var lab = document.createElement('label'); lab.className = 's4-rating-star';
      var inp = document.createElement('input'); inp.type = 'radio'; inp.name = name; inp.value = String(i);
      if (required && i === 1) inp.required = true;
      lab.appendChild(inp); lab.appendChild(star(null));
      row.appendChild(lab); radios.push(inp);
    }
    var words = S4.util.own(span('s4-rating-value')); words.setAttribute('aria-hidden', 'true');
    var legend = r.querySelector(':scope > legend');
    if (legend) legend.after(row); else r.prepend(row);
    row.after(words);
    var current = function () { var c = radios.find(function (x) { return x.checked; }); return c ? +c.value : 0; };
    var paint = function (n) { radios.forEach(function (x, k) { x.parentElement.toggleAttribute('data-on', k < n); }); };
    var say = function (n) { S4.transition.swap(words, n ? (labels[n - 1] || W('{n} of {max}', { n: n, max: max })) : (r.dataset.emptyText || W('Not rated'))); words.toggleAttribute('data-empty', !n); };
    var set = function (n, events) {
      radios.forEach(function (x) { x.checked = +x.value === n; });
      paint(n); say(n);
      if (events) { S4.util.emit(r, 's4-change', { value: n }); }
    };
    var start = Math.round(+r.dataset.value || 0);
    set(start, false);
    S4.util.words(r, function () {
      labels = (r.dataset.labels || '').split(',').map(function (s) { return s.trim(); });
      radios.forEach(function (x, k) { x.setAttribute('aria-label', W(labels[k] ? ['{label}, {n} star', '{label}, {n} stars'] : ['{n} star', '{n} stars'], { label: labels[k], n: k + 1 })); });
      if (r._s4rating) say(current());
    });
    radios[start ? start - 1 : 0].defaultChecked = !!start;
    S4.util.follow(radios[0], function () { paint(current()); say(current()); });   /* the form is reset */
    r._s4rating = function (n) { set(Math.round(n), false); };
    var downOn = 0;
    radios.forEach(function (x) {
      var lab = x.parentElement;
      lab.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !x.disabled) paint(+x.value); });
      lab.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') paint(current()); });
      /* tapping the chosen star again clears the rating */
      lab.addEventListener('pointerdown', function () { downOn = x.checked ? +x.value : 0; });
      lab.addEventListener('click', function (e) {
        if (e.target !== x) return;
        if (downOn && downOn === +x.value && !required) { downOn = 0; x.checked = false; set(0, true); x.dispatchEvent(new Event('change', { bubbles: true })); return; }
        downOn = 0;
      });
      x.addEventListener('change', function () { if (x.checked) { paint(+x.value); say(+x.value); S4.util.emit(r, 's4-change', { value: +x.value }); } });
    });
    r.addEventListener('pointerleave', function () { paint(current()); });
    /* .s4-form puts its message on the first radio (a rating has no field around it): show it under the stars */
    if (required) {
      if (!radios[0].dataset.msgRequired) { if (r.dataset.msgRequired) radios[0].dataset.msgRequired = r.dataset.msgRequired; else W.to(radios[0], 'data-msg-required', 'Choose a rating.'); }
      var err = S4.util.own(document.createElement('div')); err.className = 's4-rating-error'; err.hidden = true; err.id = name + '-error'; r.appendChild(err);
      radios.forEach(function (x) { x.setAttribute('aria-describedby', err.id); });
      var showErr = function () { var m = radios[0].getAttribute('data-error'); err.hidden = !m; err.textContent = m || ''; r.toggleAttribute('data-error', !!m); };
      new MutationObserver(showErr).observe(radios[0], { attributes: true, attributeFilter: ['data-error'] });
      r.addEventListener('s4-change', function () { if (current()) { radios[0].removeAttribute('data-error'); radios.forEach(function (x) { x.removeAttribute('aria-invalid'); }); } });
    }
    if (r.disabled || r.hasAttribute('disabled')) radios.forEach(function (x) { x.disabled = true; });
  });
})();
