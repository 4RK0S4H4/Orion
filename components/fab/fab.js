/* Extended FAB: the label folds with data-collapsed by animating the max-width of its clip; its words stay laid out on one
   line at their full width (a grid column of --_label-w, white-space: nowrap), so they are cut and faded, never re-wrapped
   (issue 190). The one-line width of the words is measured (a Range over the text, which a clip or a fold does not change)
   and handed to the CSS as --_label-w, rounded up, so the clip shuts and opens exactly over the words. Only a label too long
   for the room the FAB has at rest wraps (data-s4-wrap); it keeps those lines while it folds.
   Issue 200 (Safari): the width was read once, before Inter had loaded, from a narrower face, and only a "loadingdone" event
   re-read it, so "New Note" landed in a column narrower than its words and wrapped. Now it is read again when the fonts are
   ready, on every font load, when the text, the room (the FAB's parent: shown at last, a window or pane resized) or a type
   dial changes; and since the words never wrap, a stale width can only clip, never break a line. */
S4.register('fab', function (scope) {
  S4.util.all(scope, '.s4-fab-label').forEach(function (label) {
    if (!S4.util.once(label, 'fabLabel')) return;
    var fab = label.parentElement, W = '--_label-w', R = 'data-s4-wrap';
    function measure() {
      var open = !fab.hasAttribute('data-collapsed'), rg = document.createRange(), w;
      /* mid-fold the room it lands in measures again; folded, a wrapping label keeps the lines it had at rest */
      if (label.getAnimations().length || (!open && label.hasAttribute(R))) return;
      label.removeAttribute(R);
      label.style.setProperty(W, 'max-content');
      rg.selectNodeContents(label);
      w = Math.ceil(rg.getBoundingClientRect().width);
      /* unfolded and narrower than its words: the FAB is at its widest, so the label wraps at that width */
      if (open && label.getBoundingClientRect().width < w - 0.5) { label.setAttribute(R, ''); label.style.setProperty(W, 'none'); w = Math.ceil(label.getBoundingClientRect().width); }
      w ? label.style.setProperty(W, w + 'px') : label.style.removeProperty(W);
    }
    measure();
    new MutationObserver(measure).observe(label, { childList: true, characterData: true, subtree: true });
    S4.util.onLayoutChange(measure);   /* a type dial, or a face that has loaded (core.js) */
    new ResizeObserver(measure).observe(fab.parentElement);
  });
});
