/* Milestones behaviour: <ol class="s4-milestones"><li data-state="done|current" data-value="0.4" data-label="…">.
   Adds the marker to the current step (at its data-value, 0–1), names each step for screen readers and tooltips from
   data-label ("Algebra, you are here"), and keeps up when the list is redrawn or a step's state changes.
   data-here on the list sets the words for the marker (default "you are here"), data-done those for a finished step. */
(function () {
  function sync(list) {
    var here = list.getAttribute('data-here'), done = list.getAttribute('data-done'), W = S4.util.words(list);
    if (!list.hasAttribute('role')) list.setAttribute('role', 'list');
    [].forEach.call(list.children, function (li) {
      var state = li.getAttribute('data-state'), mark = li.querySelector(':scope > .s4-milestones-here'), label = li.getAttribute('data-label');
      if (state === 'current') {
        var v = Math.min(1, Math.max(0, +li.getAttribute('data-value') || 0));
        li.style.setProperty('--_value', String(v));
        if (v < 0.04) li.setAttribute('data-at', 'start'); else if (v > 0.96) li.setAttribute('data-at', 'end'); else li.removeAttribute('data-at');
        if (!mark) li.insertAdjacentHTML('beforeend', '<span class="s4-milestones-here" aria-hidden="true"></span>');
        li.setAttribute('aria-current', 'step');
      } else {
        if (mark) mark.remove();
        li.removeAttribute('data-at'); li.removeAttribute('aria-current'); li.style.removeProperty('--_value');
      }
      if (label) {
        var text = state === 'current' ? here ? label + ', ' + here : W('{name}, you are here', { name: label }) : state === 'done' ? done ? label + ', ' + done : W('{name}, done', { name: label }) : label;
        if (li.getAttribute('aria-label') !== text) { li.setAttribute('aria-label', text); li.setAttribute('data-tooltip', text); }   /* the glass tooltip, not the browser's title box (decision 0127) */
      }
    });
  }
  S4.register('milestones', '.s4-milestones', function (list) {
    S4.util.words(list, function () { sync(list); });
    new MutationObserver(function () { sync(list); }).observe(list, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-state', 'data-value', 'data-label'] });
  });
})();
