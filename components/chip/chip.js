/* Chip behaviour.
   Filter chips (data-type="filter"): click toggles aria-pressed and fires s4-change { pressed } on the chip. In a
   .s4-chip-set[data-select="single"] exactly one can be pressed (radio-like). Nothing is added to a chip: the selected look is its fill (decision 0043; the old .s4-chip-check span is no longer written, and one an old page has draws nothing).
   Add data-clearable to a single set that narrows a collection: at most one is pressed, pressing the pressed chip
   clears it, and none pressed means everything, so the set needs no "All" chip and shows no accent fill at rest
   (decision 0070).
   Input chips: .s4-chip-remove gets a close icon if empty; click (or Delete / Backspace on it) fires a cancelable
   s4-remove { chip } on the chip, then the chip collapses and is removed, and focus moves to a neighbour. data-scroll keeps a
   set on one scrolling row that fades out on the side where chips are out of sight (round 0101). */
S4.register('chip', function (scope) {
  S4.util.all(scope, '.s4-chip[data-type="filter"]').forEach(function (c) {
    if (!S4.util.once(c, 'chip')) return;
    c.hasAttribute('aria-pressed') || c.setAttribute('aria-pressed', 'false');
    c.addEventListener('click', function () {
      if (c.matches(':disabled, [aria-disabled="true"]')) return;
      var set = c.closest('.s4-chip-set'), on = c.getAttribute('aria-pressed') === 'true';
      if (set && set.dataset.select === 'single') {
        if (on && !set.hasAttribute('data-clearable')) return;
        S4.util.all(set, '.s4-chip[data-type="filter"][aria-pressed="true"]').forEach(function (o) {
          if (o.closest('.s4-chip-set') !== set) return;
          o.setAttribute('aria-pressed', 'false');
          S4.util.emit(o, 's4-change', { pressed: false });
        });
      }
      c.setAttribute('aria-pressed', !on);
      S4.util.emit(c, 's4-change', { pressed: !on });
    });
  });

  S4.util.all(scope, '.s4-chip-remove').forEach(function (b) {
    if (!S4.util.once(b, 'chipRemove')) return;
    if (!b.querySelector('.s4-icon')) {
      var i = document.createElement('span'); i.className = 's4-icon'; b.appendChild(i); S4.icon.set(i, 'close');
    }
    var remove = function () {
      var chip = b.closest('.s4-chip'); if (!chip) return;
      if (!chip.dispatchEvent(new CustomEvent('s4-remove', { bubbles: true, cancelable: true, detail: { chip: chip } }))) return;
      /* move focus to the next chip's remove button (or the previous one) */
      var set = chip.parentElement, chips = [].slice.call(set.querySelectorAll(':scope > .s4-chip')), i = chips.indexOf(chip), next = chips[i + 1] || chips[i - 1];
      var target = next && (next.querySelector('.s4-chip-remove') || (next.matches('button, a') && next)), done = function () { chip.remove(); if (target) target.focus(); };
      S4.transition.reveal(chip, { open: false, axis: 'x', gap: parseFloat(getComputedStyle(set).columnGap) || 0 }).then(done, done);
    };
    b.addEventListener('click', function (e) { e.stopPropagation(); remove(); });
    b.addEventListener('keydown', function (e) { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(); } });
  });

  /* a scrolling row (data-scroll) fades out where chips are out of sight: --_fl and --_fr are the widths of the fade at the left
     and the right, from the last label that is fully in view to the edge (at most 24px), so a label you can read is never faded and
     only chips mostly out of view are; a row whose chips change without a scroll or a resize is read again on the next one */
  S4.util.all(scope, '.s4-chip-set[data-scroll]').forEach(function (s) {
    if (s.onscroll) return;
    var f = function () {   /* a chip's words sit 16px in from its sides */
      var r = s.getBoundingClientRect(), L = r.left, R = r.right, a = L + 24, z = R - 24, x, y, b, l, e;
      for (var c of s.children) { b = c.getBoundingClientRect(); l = b.left + 16; e = b.right - 16; l < L ? x = 1 : l < a && (a = l); e > R ? y = 1 : e > z && (z = e); }
      s.style.setProperty('--_fl', (x ? a - L : 0) + 'px'); s.style.setProperty('--_fr', (y ? R - z : 0) + 'px');
    };
    s.onscroll = f; new ResizeObserver(f).observe(s);
    s.addEventListener('focusin', function (e) { e.target.scrollIntoView({ inline: 'nearest', block: 'nearest' }); });   /* the browser calls a chip 85% in view seen and leaves its words cut */
  });
});
