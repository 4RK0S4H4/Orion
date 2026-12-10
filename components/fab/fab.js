/* Extended FAB: the label folds with data-collapsed by animating the max-width of its clip; its words stay laid out at
   the full width (a grid column of --_label-w), so they are cut and faded, never re-wrapped (issue 190). A fixed cap (20em) made the fold wait while
   the cap shrank down to the label's real width and then snap shut (and open the same way backwards), so the real width
   is measured and handed to the CSS as --_label-w. Re-measured when fonts load, when the label's text changes, and when a label first measured hidden is shown. */
S4.register('fab', function (scope) {
  S4.util.all(scope, '.s4-fab-label').forEach(function (label) {
    if (!S4.util.once(label, 'fabLabel')) return;
    function measure() {
      /* folded, its clip is 0 wide: the words are read on one line (as they fold), never by unfolding it mid-fold */
      label.style.setProperty('--_label-w', label.closest('.s4-fab[data-collapsed]') ? 'max-content' : 'none');
      var w = Math.max(label.scrollWidth, label.getBoundingClientRect().width);   /* scrollWidth rounds: a label 81.4 wide read as 81 and wrapped */
      if (w) label.style.setProperty('--_label-w', Math.ceil(w) + 'px'); else label.style.removeProperty('--_label-w');
    }
    measure();
    /* every font load re-measures (a face asked for after this ran: lazy font load); fonts already loaded are in the measure above */
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', measure);
    new MutationObserver(measure).observe(label, { childList: true, characterData: true, subtree: true });
    var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(measure, 100); });   /* text size or window changed */
    if (window.ResizeObserver) new ResizeObserver(function () { if (!label.style.getPropertyValue('--_label-w')) measure(); }).observe(label);   /* first shown (it was in a hidden view) */
  });
});
