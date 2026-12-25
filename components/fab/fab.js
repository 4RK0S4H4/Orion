/* Extended FAB: the label folds with data-collapsed by animating the max-width of its clip; its words stay laid out on one
   line at their full width (white-space: nowrap, --_label-w wide), so they are cut and faded, never re-wrapped
   (issue 190). The one-line width of the words is measured (a Range over the text, which a clip or a fold does not change)
   and handed to the CSS as --_label-w, rounded up, so the clip shuts and opens exactly over the words. Only a label too long
   for the room the FAB has at rest wraps (data-s4-wrap); it keeps those lines while it folds.
   Read again on every font load, when the text, the room or a type dial changes (issue 200). */
S4.register('fab', '.s4-fab-label', function (label) {
  var fab = label.parentElement, W = '--_label-w', R = 'data-s4-wrap';
  function measure() {
    var open = !fab.hasAttribute('data-collapsed'), rg = document.createRange(), w;
    /* mid-fold the room it lands in measures again; folded, a wrapping label keeps the lines it had at rest */
    if (label.getAnimations().length || (!open && label.hasAttribute(R))) return;
    label.removeAttribute(R);
    label.style.setProperty(W, 'max-content');
    rg.selectNodeContents(label);
    w = rg.getBoundingClientRect().width;
    /* unfolded and narrower than its words: the FAB is at its widest, so the label wraps at that width */
    if (open && label.getBoundingClientRect().width < w - 0.5) { label.setAttribute(R, ''); label.style.setProperty(W, 'none'); w = label.getBoundingClientRect().width; }
    w ? label.style.setProperty(W, Math.ceil(w) + 'px') : label.style.removeProperty(W);
  }
  S4.util.measure(function () { return measure; });
  new MutationObserver(measure).observe(label, { childList: true, characterData: true, subtree: true });
  S4.util.onLayoutChange(measure, label);   /* a type dial, or a face that has loaded (core.js) */
  /* the room is the parent's width: only a new width measures again, in the next frame, so a label that wraps or unwraps
     (and changes the parent's height) never loops the observer (reach's reflowz, WebKit) */
  var pw; S4.util.live(fab, function (signal) { S4.util.hold(new ResizeObserver(function (e) { var w = e[0].contentRect.width; if (w !== pw) { if (pw) requestAnimationFrame(measure); pw = w; } }), signal).observe(fab.parentElement); });
});
