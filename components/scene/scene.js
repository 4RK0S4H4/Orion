/* Scene behaviour (decision 0148). Everything the scene pack shows is CSS; two things need a listener:
   - .s4-site-header[data-over][data-theme]: a header on a dark (or light) picture reads in the picture's theme while it lies
     on it, and in the page's own once it is glass over the page. Without this script it keeps the picture's, which reads too.
   - .s4-site-header[data-over] with an action marked data-keep: it waits (data-lead) until the cover's own button has gone up past the
     bar. One still below the screen counts as not gone, so the copy never shows, hides and shows again. */
S4.register('scene-header', '.s4-site-header[data-over][data-theme]', function (header) {
  var theme = header.getAttribute('data-theme');
  function set() { if (header.hasAttribute('data-scrolled')) header.removeAttribute('data-theme'); else header.setAttribute('data-theme', theme); }
  S4.util.live(header, function (signal) {
    var o = new MutationObserver(set); o.observe(header, { attributes: true, attributeFilter: ['data-scrolled'] }); set();
    signal.addEventListener('abort', function () { o.disconnect(); header.setAttribute('data-theme', theme); });
  });
});
S4.register('scene-lead', '.s4-site-header[data-over]', function (header) {
  var own = document.querySelector('.s4-cover-foot .s4-button:is([href], [type]):not([data-variant])');
  if (!own || !header.querySelector('[data-keep]')) return;
  S4.util.live(header, function (signal) {
    var o = new IntersectionObserver(function (seen) { header.toggleAttribute('data-lead', seen[seen.length - 1].isIntersecting); }, { rootMargin: '-' + header.offsetHeight + 'px 0px 999999px' });
    o.observe(own); signal.addEventListener('abort', function () { o.disconnect(); });
  });
});
