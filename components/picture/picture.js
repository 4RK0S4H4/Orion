/* Picture with a quiet tile (decision 0107): README.md. */
S4.register('picture', function (scope) {
  function mark(img) { var on = !!(img.complete && img.naturalWidth); img.toggleAttribute('data-loaded', on); img.parentNode.toggleAttribute('data-loaded', on); }   /* the frame too: its tile hides with no :has() (GitHub #34) */
  S4.util.all(scope, '[data-fallback] > img').forEach(function (img) {
    if (!S4.util.once(img, 'picture')) return;
    img.addEventListener('load', function () { mark(img); });
    img.addEventListener('error', function () { img.removeAttribute('data-loaded'); img.parentNode.removeAttribute('data-loaded'); });
    mark(img);
  });
});
