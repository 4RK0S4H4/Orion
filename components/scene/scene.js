/* Scene behaviour (decision 0148). Everything the scene pack shows is CSS; one thing needs a listener:
   - .s4-site-header[data-over][data-theme]: a header on a dark (or light) picture reads in the picture's theme while it lies
     on it, and in the page's own once it is glass over the page. Without this script it keeps the picture's, which reads too. */
S4.register('scene-header', '.s4-site-header[data-over][data-theme]', function (header) {
  var theme = header.getAttribute('data-theme');
  function set() { if (header.hasAttribute('data-scrolled')) header.removeAttribute('data-theme'); else header.setAttribute('data-theme', theme); }
  S4.util.live(header, function () {
    var o = new MutationObserver(set); o.observe(header, { attributes: true, attributeFilter: ['data-scrolled'] }); set();
    return function () { o.disconnect(); header.setAttribute('data-theme', theme); };
  });
});
