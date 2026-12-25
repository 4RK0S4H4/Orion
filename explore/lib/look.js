/* The Look lab (round 147): applies the lab's options to a page on the live Orion bundle (look-frame.html's scenes and the
   Desktop App template). look.css has what each option changes; this sets its attributes and does the three things CSS can't:
   the accent's own tones for question 2, the other mode's colors inside the open row (question 4), and the icons (question 5).
     S4Look.apply(document, { page: 'A', nav: 'A', … }, { seed: '#e4572e' })   seed: the page's own accent, if it has one */
(function () {
  var KEYS = ['page', 'nav', 'fab', 'rows', 'icons', 'checks', 'window'];
  function lum(h) { var v = [1, 3, 5].map(function (i) { var x = parseInt(h.slice(i, i + 2), 16) / 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function mix(a, b, t) { return '#' + [1, 3, 5].map(function (i) { return ('0' + Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16)).slice(-2); }).join(''); }
  /* the accent's tones for one mode. A: the scheme's vivid primary, its words the accent's own tone 95 (light) or 10 (dark).
     C: the seed itself; its words its own darkest or lightest tone, whichever reads better; a seed neither reads on at 4.8:1
     moves just far enough toward black (light words) or white (dark words). */
  function tones(w, seed, dark) {
    var M = w.M3Color, K = w.S4ColorKit(M, { fab: 0.75, color: 0.9, lo: 0, hi: 255 }), v = K.variantFor(seed), P = M.palettes(seed, v);
    var t = function (n) { return P.rows.Primary[P.tones.indexOf(n)]; }, a = M.scheme(seed, v, dark, 0).primary, ink = t(10), pale = t(95);
    var c = seed, on = ratio(seed, ink) > ratio(seed, pale) ? ink : pale, k = 0;
    while (ratio(c, on) < 4.8 && k < 0.5) c = mix(seed, on === pale ? '#000000' : '#ffffff', k += 0.01);
    return { a: a, onA: t(dark ? 10 : 95), c: c, onC: on };
  }
  function engine(w, done) {
    if (w.M3Color && w.S4ColorKit) return done();
    var src = [].map.call(w.document.scripts, function (s) { return s.src; }).filter(function (s) { return /components\/orion\./.test(s); })[0] || '';
    var s = w.document.createElement('script'); s.src = src.replace(/components\/orion\..*$/, 'components/assets/m3color.js'); s.onload = done; w.document.head.appendChild(s);
  }
  function paintAccents(w, seed) {
    var d = w.document, list = [].slice.call(d.querySelectorAll('[data-accent]')).map(function (n) { var s = n.getAttribute('data-accent'); return [n, (w.S4.theme.accents || {})[s] || s]; });
    if (seed) list.push([d.documentElement, seed]);
    d.querySelectorAll('[data-look-seed]').forEach(function (n) { n.removeAttribute('data-look-seed'); });
    list = list.filter(function (p) { return /^#[0-9a-f]{6}$/i.test(p[1]); }); if (!list.length) return;
    engine(w, function () {
      list.forEach(function (p) {
        var host = p[0].closest('[data-theme]') || p[0].querySelector('[data-theme]') || d.documentElement, x = tones(w, p[1], host.getAttribute('data-theme') === 'dark');
        p[0].style.setProperty('--look-a', x.a); p[0].style.setProperty('--look-on-a', x.onA);
        p[0].style.setProperty('--look-c', x.c); p[0].style.setProperty('--look-on-c', x.onC);
        p[0].setAttribute('data-look-seed', '');
      });
    });
  }
  /* the open row wears the other mode: a scope of its own, so its status and avatar keep their colors and read on it */
  function paintRows(d, on) {
    d.querySelectorAll('.s4-list-item[data-look-flip]').forEach(function (r) { r.removeAttribute('data-look-flip'); r.removeAttribute('data-theme'); });
    if (on) d.querySelectorAll('.s4-list-item[data-split-open][aria-selected="true"]').forEach(function (r) {
      var host = r.parentElement.closest('[data-theme]'); r.setAttribute('data-theme', host && host.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); r.setAttribute('data-look-flip', '');
    });
  }
  /* one icon voice: linear, except the selected destination (the highlight's own copies), empty states and tiles */
  function paintIcons(w, on) {
    var d = w.document, L = w.S4_LOOK_ICONS || {}, full = (w.S4_ICONS || {}).icons || {};
    var svg = function (b) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + b + '</svg>'; };
    d.querySelectorAll('.s4-icon[data-icon]').forEach(function (el) {
      var n = el.getAttribute('data-icon'), keep = !on || el.closest('.s4-nav-pill, .s4-empty-icon, .s4-card-media, .s4-nav-rail-footer .s4-nav-item[aria-current]');
      var body = keep ? full[n] : L[n === 'check' && el.closest('.s4-nav-item') ? 'check-circle' : n], key = (keep ? 'full:' : 'line:') + n;
      if (!body || el.getAttribute('data-look-icon') === key || (!on && !el.hasAttribute('data-look-icon'))) return;
      el.innerHTML = svg(body); el.setAttribute('data-look-icon', key);
    });
  }
  function apply(d, look, own) {
    var w = d.defaultView, r = d.documentElement; own = own || {};
    KEYS.forEach(function (k) { var v = look[k]; if (v && v !== 'today') r.setAttribute('data-look-' + k, v); else r.removeAttribute('data-look-' + k); });
    if (!own.keepPage) { if (look.page === 'A') r.setAttribute('data-page', 'soft'); else r.removeAttribute('data-page'); }
    paintAccents(w, own.seed); paintRows(d, look.rows === 'A');
    var icons = function () { paintIcons(w, look.icons === 'A'); };
    icons(); clearTimeout(w._lookT); w.requestAnimationFrame(icons); w._lookT = setTimeout(icons, 300);   /* the highlight copies the items again when they change */
  }
  window.S4Look = { apply: apply, KEYS: KEYS, tones: tones, ratio: ratio };
})();
