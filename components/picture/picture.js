/* Picture with a quiet tile (decision 0107): a [data-fallback] frame shows its tile until its img has loaded, and keeps it
   if the img fails or has no src. The img fades in (State) once loaded. */
S4.register('picture', function (scope) {
  function mark(img) { img.toggleAttribute('data-loaded', !!(img.complete && img.naturalWidth)); }
  S4.util.all(scope, '[data-fallback] > img').forEach(function (img) {
    if (!S4.util.once(img, 'picture')) return;
    img.addEventListener('load', function () { mark(img); });
    img.addEventListener('error', function () { img.removeAttribute('data-loaded'); });
    mark(img);
  });
});
