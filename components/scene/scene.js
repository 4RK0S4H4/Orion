/* Scene behaviour (decision 0148). Everything the scene pack shows is CSS; two things need a listener:
   - .s4-site-header[data-over][data-theme]: a header on a dark (or light) picture reads in the picture's theme while it lies
     on it, and in the page's own once it is glass over the page. Without this script it keeps the picture's, which reads too.
     Over the page its theme waits in data-over-theme, in the markup, so a copy a library keeps of the page (Turbo, htmx) still has it.
   - .s4-site-header[data-over] with an action marked data-keep: it waits (data-lead) until the cover's own button has gone up past the
     bar. One still below the screen counts as not gone, so the copy never shows, hides and shows again. The watch belongs to the cover's
     button: a header that stays while its page changes under it follows the new cover, and leads alone when there is none.
   It writes no words and sends no event, so it asks for none (decisions 0150, 0151). */
S4.register('scene-header', '.s4-site-header[data-over]:is([data-theme],[data-over-theme])', function (header, signal) {
  function set() {
    var now = ['data-theme', 'data-over-theme'], theme = header.getAttribute(now[0]) || header.getAttribute(now[1]);
    if (header.hasAttribute('data-scrolled')) now.reverse();
    header.removeAttribute(now[1]); header.setAttribute(now[0], theme);
  }
  var o = new MutationObserver(set); o.observe(header, { attributes: true, attributeFilter: ['data-scrolled'] }); set();
  signal.addEventListener('abort', function () { o.disconnect(); });
});
S4.register('scene-lead', '.s4-cover-foot .s4-button', function (own, signal) {
  var header = document.querySelector('.s4-site-header[data-over]');
  if (!header || own !== own.parentNode.querySelector('.s4-button:not([data-variant])')) return;
  var o = new IntersectionObserver(function (seen) { header.toggleAttribute('data-lead', seen[seen.length - 1].isIntersecting); }, { rootMargin: '-' + header.offsetHeight + 'px 0px 999999px' });
  o.observe(own); signal.addEventListener('abort', function () { o.disconnect(); header.removeAttribute('data-lead'); });
});
