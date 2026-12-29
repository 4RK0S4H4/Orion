/* Color from a picture (decision 0108, the imagecolor pack).
   S4.theme.fromImage(source, { count, done, fail }) reads a picture on this device (an <img>, a canvas, an ImageBitmap,
   ImageData, a File or Blob, or a URL), scaled down to at most 128 pixels a side, and resolves to up to three suggested
   seeds, each { seed: '#rrggbb', name: 'Deep Teal', variant: 'fidelity' | 'vibrant' } with distinct hues, the most fitting
   first. A picture with no color suggests Mono ({ seed: '#000000', name: 'Mono' }). It never themes anything: the app
   shows the suggestions and the person picks one, then S4.theme({ seed }), the normal seed path, so contrast is the same
   as for any accent. It never rejects: a picture that cannot be read resolves to [] and calls fail(reason, message),
   reason 'load' (it did not load), 'cors' (another site's picture that does not allow reading) or 'empty'.
   Nothing leaves the device: the pixels are read from a canvas in this tab.
   Declarative: <div class="s4-image-color"> with a file input, a button that opens it ([data-image-pick]) and a
   .s4-swatches group: picking a picture fills the group with one swatch per suggestion. */
(function () {
  if (!window.S4 || !S4.theme) return;
  var NAMES = /* words */ [[15, 'Red'], [40, 'Orange'], [52, 'Amber'], [65, 'Yellow'], [90, 'Lime'], [150, 'Green'], [180, 'Teal'], [200, 'Cyan'], [245, 'Blue'], [265, 'Indigo'], [285, 'Violet'], [310, 'Purple'], [330, 'Magenta'], [345, 'Pink'], [361, 'Red']];
  /* a color's name in words, from its hue, lightness and saturation (HSL): 'Deep Teal', 'Light Pink', 'Muted Blue', 'Brown' */
  function name(hex) {
    var c = [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16) / 255; }), mx = Math.max.apply(0, c), mn = Math.min.apply(0, c), d = mx - mn, l = (mx + mn) / 2;
    var s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = !d ? 0 : mx === c[0] ? ((c[1] - c[2]) / d + 6) % 6 * 60 : mx === c[1] ? ((c[2] - c[0]) / d + 2) * 60 : ((c[0] - c[1]) / d + 4) * 60;
    if (s < 0.12 || d < 0.06) return l < 0.3 ? /* words */ 'Charcoal' : l > 0.75 ? /* words */ 'Silver' : /* words */ 'Gray';
    var hue = NAMES.filter(function (n) { return h < n[0]; })[0][1];
    if ((hue === 'Yellow' || hue === 'Lime') && l < 0.45) return /* words */ 'Olive';
    if ((hue === 'Orange' || hue === 'Amber' || hue === 'Red') && l < 0.42 && s < 0.75) return l < 0.22 ? 'Deep Brown' : /* words */ 'Brown';
    return (l < 0.3 ? 'Deep ' : l > 0.72 ? 'Light ' : s < 0.4 ? 'Muted ' : '') + hue;
  }
  /* the same name in the language of the page; name() stays English, so what is suggested does not depend on who reads it */
  var TONES = /* words */ { Deep: 'Deep {name}', Light: 'Light {name}', Muted: 'Muted {name}' };
  function say(W, name) {
    var m = /^(?:(Deep|Light|Muted) )?(\w+)( \d+)?$/.exec(name);
    return (m[1] ? W(TONES[m[1]], { name: W(m[2]) }) : W(m[2])) + (m[3] || '');
  }
  /* pixels (RGBA, ImageData.data) -> suggestions; M is the color engine (window.M3Color). Pure, so the checks run it too */
  function seeds(M, data, count, variantFor) {
    var out = [], seen = {}, some = colorful(data);
    (M.seedsFromPixels(data, count || 3) || []).forEach(function (hex) {
      hex = hex.toLowerCase();
      /* a near-gray (chroma under 8) is not a color to take; in a picture with no color, nor is anything (the engine's fallback) */
      if (!some || out.length >= (count || 3) || seen[hex] || M.hct(hex).chroma < 8) return; seen[hex] = 1;
      out.push({ seed: hex, name: name(hex), variant: variantFor(hex) });
    });
    /* a gray picture suggests Mono */
    if (!out.length) out = [{ seed: '#000000', name: /* words */ 'Mono', variant: 'auto' }];
    var n = {}; out.forEach(function (o) { n[o.name] = (n[o.name] || 0) + 1; if (n[o.name] > 1) o.name += ' ' + n[o.name]; });
    return out;
  }
  /* at least 1 pixel in 100 with real color (its channels more than 36 apart): a gray photo's noise is not color */
  function colorful(data) { var n = 0, all = 0; for (var i = 0; i < data.length; i += 4) { all++; if (Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]) > 36) n++; } return n >= all / 100; }
  var MAX = 128;
  function pixels(src) {
    if (src && src.data && src.width) return src.data;
    var w = src.naturalWidth || src.videoWidth || src.width, h = src.naturalHeight || src.videoHeight || src.height;
    if (!w || !h) throw { reason: 'empty' };
    var k = Math.min(1, MAX / Math.max(w, h)), cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
    var cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(src, 0, 0, cv.width, cv.height);
    try { return cx.getImageData(0, 0, cv.width, cv.height).data; } catch (e) { throw { reason: 'cors' }; }
  }
  var SAY = /* words */ { load: 'That picture could not be opened.', cors: 'That picture is on another site that does not allow reading its colors. Save it and pick the file instead.', empty: 'That picture has nothing to read.' };
  function image(src) {
    return new Promise(function (ok, no) {
      if (typeof src !== 'string' && !(window.Blob && src instanceof Blob)) {
        if (src instanceof HTMLImageElement && !src.complete) { src.addEventListener('load', function () { ok(src); }, { once: true }); src.addEventListener('error', function () { no({ reason: 'load' }); }, { once: true }); return; }
        return src ? ok(src) : no({ reason: 'empty' });
      }
      var url = typeof src === 'string' ? src : URL.createObjectURL(src), im = new Image();
      /* another site's picture is asked for with CORS, so a server that allows it can be read; one that does not fails to load */
      if (typeof src === 'string' && !/^(data|blob):/.test(src) && new URL(src, location.href).origin !== location.origin) im.crossOrigin = 'anonymous';
      im.onload = function () { if (typeof src !== 'string') URL.revokeObjectURL(url); ok(im); };
      im.onerror = function () { if (typeof src !== 'string') URL.revokeObjectURL(url); no({ reason: im.crossOrigin ? 'cors' : 'load' }); };
      im.src = url;
    });
  }
  /* a .s4-swatches group with one swatch per suggestion, named in words (a new group, so swatches.js wires it afresh) */
  function fill(old, list) {
    var g = document.createElement('div');
    [].forEach.call(old.attributes, function (a) { if (!/^data-s4/.test(a.name)) g.setAttribute(a.name, a.value); });
    list.forEach(function (o) {
      var b = S4.util.el('button', 's4-swatch');
      b.setAttribute('data-seed', o.seed); b.setAttribute('aria-label', o.name); g.appendChild(b);
    });
    old.replaceWith(g); S4.init(g.parentNode); return g;
  }
  /* the color engine (m3color.js) sits where core looks for it; this pack loads it itself so core stays in its budget, and
     waits on a request core already started rather than fetching it twice */
  var me = document.currentScript, own = (me && me.src) || '';
  function engine(cb) {
    if (window.M3Color) return cb();
    var s = document.querySelector('script[src*="m3color"]'), hint = document.querySelector('script[data-m3color]');
    if (!s) {
      s = document.createElement('script'); var n = document.querySelector('script[nonce]'); if (n) s.nonce = n.nonce;
      s.src = (hint || me || { dataset: {} }).dataset.m3color || (own.indexOf('/components/') >= 0 ? own.slice(0, own.indexOf('/components/')) + '/components/assets/m3color.js' : own.replace(/[^/]*$/, '') + 'm3color.js');
      document.head.appendChild(s);
    }
    s.addEventListener('load', function () { cb(); });
    s.addEventListener('error', function () { cb(); });
  }
  S4.theme.fromImage = function (src, opts) {
    opts = opts || {};
    var W = S4.util.words(opts.swatches);
    return image(src).then(function (im) {
      var data = pixels(im);
      return new Promise(function (ok, no) { engine(function () { if (!window.M3Color) return no({ reason: 'load' }); ok(seeds(window.M3Color, data, opts.count || 3, S4.theme.variantFor)); }); });
    }).then(function (list) { list.forEach(function (o) { o.name = say(W, o.name); }); if (opts.swatches) fill(opts.swatches, list); if (opts.done) opts.done(list); return list; }, function (e) {
      var r = (e && e.reason) || 'load';
      if (opts.fail) opts.fail(r, W(SAY[r])); else console.warn('S4: fromImage: ' + SAY[r]);
      return [];
    });
  };
  S4.theme.fromImage.seeds = seeds;   /* for the checks (scripts/check-accent.mjs runs it on test pictures) */

  /* the declarative pattern: pick a picture, get its colors as swatches */
  S4.register('image-color', '.s4-image-color', function (box) {
    var input = box.querySelector('input[type="file"]'), out = box.querySelector('output');
    box.addEventListener('click', function (e) { if (e.target.closest('[data-image-pick]') && input) input.click(); });
    if (input) input.addEventListener('change', function () {
      var f = input.files && input.files[0]; if (!f) return;
      var note = function (t) { if (out) S4.transition.swap(out, t); else S4.util.say(t); };
      S4.theme.fromImage(f, { swatches: box.querySelector('.s4-swatches'), fail: function (r, t) { note(t); } }).then(function (list) {
        var thumb = box.querySelector('.s4-image-color-picture'); if (!list.length) return;
        if (thumb) { var u = URL.createObjectURL(f); thumb.onload = function () { URL.revokeObjectURL(u); }; thumb.src = u; thumb.hidden = false; }
        note(S4.util.words(box)(['One color from the picture: {names}.', '{n} colors from the picture: {names}.'], { n: list.length, names: list.map(function (o) { return o.name; }).join(', ') }));
        S4.util.emit(box, 's4-change', { value: list, suggestions: list });
      });
      input.value = '';
    });
  });
})();
