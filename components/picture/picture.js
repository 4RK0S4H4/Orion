/* Picture with a quiet tile (decision 0107): README.md. */
(function () {
  function mark(img) { var on = !!(img.complete && img.naturalWidth); img.toggleAttribute('data-loaded', on); img.parentNode.toggleAttribute('data-loaded', on); }   /* the frame too: its tile hides with no :has() (GitHub #34) */
  S4.register('picture', '[data-fallback] > img', function (img) {
    img.addEventListener('load', function () { mark(img); });
    img.addEventListener('error', function () { img.removeAttribute('data-loaded'); img.parentNode.removeAttribute('data-loaded'); });
    mark(img);
  });
})();
