/* The selection bar's script (decisions 0138, 0140): it ships with the bar's styles, in the data pack and the direct pack
   (PACK_SHARED in scripts/build.mjs); a page that links both runs it once for each bar.
   The pinned FAB steps aside while the body's bar shows: selection-bar.css reads data-s4-picking on the body of the app. */
(function () {
  'use strict';
  S4.register('selection-bar', function (scope) {
    S4.util.all(scope, '.s4-app-body > .s4-selection-bar').forEach(function (b) {
      if (!S4.util.once(b, 'bar')) return;
      var see = function () { if (b.parentElement) b.parentElement.toggleAttribute('data-s4-picking', !b.hidden); };
      new MutationObserver(see).observe(b, { attributes: true, attributeFilter: ['hidden'] }); see();
    });
  });
})();
