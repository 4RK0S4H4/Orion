/* Orion's input modality on its own (GitHub #12), for an app that loads Orion's CSS but not orion.js (React, Vue or
   Svelte own the DOM). It sets on <html>, exactly as core.js does:
     data-s4-input  "key" from a key that navigates (Tab, arrows, Escape, Enter, Space, Home, End, Page keys, F6, or a
                    Ctrl/Cmd shortcut) until the next tap or click, "pointer" after a tap or a click
     data-s4-focus  "pointer" when the last focus came from a tap or a click (within 800 ms), "key" otherwise
   and on the element that has the focus and what it is in (three deep), data-s4-focused: the same word as data-s4-input (the focus
   ring's CSS asks them, so a switch from the mouse to the keys never styles the whole page again)
   so a text field rings only after keyboard use and a place-holding container (main, a view) never rings after a tap.
   Load it once, in <head>: <script src="orion.input.min.js"></script>. With orion.js on the page as well, whichever runs
   first installs the listeners and the other does nothing (window.__s4input), so nothing is doubled. */
(function () {
  if (window.__s4input) return;
  window.__s4input = 1;
  var root = document.documentElement, last = -1e9, KEY = /^(Tab|Escape|Enter| |Arrow.+|Home|End|Page.+|F6)$/;
  function set(k, v, el) { if (el.getAttribute(k) !== v) el.setAttribute(k, v); }
  /* the element with the focus and what it is in, three deep; leaving (e, the focusout) takes it off again */
  function mark(e) {
    for (var i = 4, el = e ? e.target : document.activeElement; el && i--; el = el.parentElement) if (e) el.removeAttribute('data-s4-focused'); else set('data-s4-focused', root.getAttribute('data-s4-input'), el);
  }
  function ring(v) { set('data-s4-input', v, root); mark(); }
  document.addEventListener('keydown', function (e) { if (KEY.test(e.key) || ((e.metaKey || e.ctrlKey) && !e.key[1])) ring('key'); }, true);
  document.addEventListener('pointerdown', function () { last = Date.now(); ring('pointer'); }, true);
  document.addEventListener('focusin', function () { set('data-s4-focus', Date.now() - last < 800 ? 'pointer' : 'key', root); mark(); }, true);
  document.addEventListener('focusout', mark, true);
})();
