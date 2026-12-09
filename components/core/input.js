/* Orion's input modality on its own (GitHub #12), for an app that loads Orion's CSS but not orion.js (React, Vue or
   Svelte own the DOM). It sets on <html>, exactly as core.js does:
     data-s4-input  "key" from a key that navigates (Tab, arrows, Escape, Enter, Space, Home, End, Page keys, F6, or a
                    Ctrl/Cmd shortcut) until the next tap or click, "pointer" after a tap or a click
     data-s4-focus  "pointer" when the last focus came from a tap or a click (within 800 ms), "key" otherwise
   so a text field rings only after keyboard use and a place-holding container (main, a view) never rings after a tap.
   Load it once, in <head>: <script src="orion.input.min.js"></script>. With orion.js on the page as well, whichever runs
   first installs the listeners and the other does nothing (window.__s4input), so nothing is doubled. */
(function () {
  if (window.__s4input) return;
  window.__s4input = 1;
  var root = document.documentElement, last = -1e9, KEY = /^(Tab|Escape|Enter| |Arrow\w+|Home|End|PageUp|PageDown|F6)$/;
  function set(k, v) { if (root.getAttribute(k) !== v) root.setAttribute(k, v); }
  document.addEventListener('keydown', function (e) { if (KEY.test(e.key) || ((e.metaKey || e.ctrlKey) && e.key.length === 1)) set('data-s4-input', 'key'); }, true);
  document.addEventListener('pointerdown', function () { last = Date.now(); set('data-s4-input', 'pointer'); }, true);
  document.addEventListener('focusin', function () { set('data-s4-focus', Date.now() - last < 800 ? 'pointer' : 'key'); }, true);
})();
