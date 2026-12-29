/* Orion's color kit (decision 0063): the pure part of the color engine, no DOM, no S4, and after it what the engine writes to the page. The build appends it to
   components/assets/m3color.js (the Material Color Utilities bundle, components/core/m3color.vendor.js), which core.js
   loads only when a page sets a seed, so the core runtime does not carry it (round 0071). scripts/brand.mjs and
   scripts/check-accent.mjs run or read exactly this file, so a brand file is what the browser would have written. */
(function () {
/* color-kit:begin. The pure part of the color engine: no DOM, no S4. scripts/brand.mjs runs exactly this block in Node
   to write a brand file (decision 0063), so a fixed brand paints its color on the first frame and the runtime below
   recognises it instead of painting it again. M is M3Color; glass is { fab, color, lo, hi } (the FAB tints and the
   black and white backdrop after the glass's filter). */
function colorKit(M, glass) {
  /* Decision 0060: a seed given without a variant keeps its own color when it is muted or deep (a brand color such as
     plum, terracotta, navy or espresso: 'fidelity'), and takes the 'vibrant' when it is already vivid (blue, magenta,
     orange). 'vibrant' raises a muted seed's chroma to about 74 and turns it neon. Tinted mode keeps 'tonal'.
     scripts/check-accent.mjs reads AUTO_VARIANT, so the proof follows this rule. */
  var AUTO_VARIANT = { chroma: 60, tone: 35 };
  function variantFor(seed) { var h = M.hct(seed); return h.chroma < AUTO_VARIANT.chroma || h.tone < AUTO_VARIANT.tone ? 'fidelity' : 'vibrant'; }
  function role(k) { return k.charAt(0) === '-' ? k : '--md-sys-color-' + k; }
  function rolesCss(scheme) { return Object.keys(scheme).map(function (k) { return role(k) + ':' + scheme[k]; }).join(';'); }
  /* Decision 0043: by default a seed colors only the accents (primary and its container, the FAB, selection, focus);
     surfaces, text, outlines and status keep the neutral values in tokens.css. surfaces: 'tinted' is stock (every
     role from the seed). */
  var ACCENT = ['primary', 'on-primary', 'primary-container', 'on-primary-container', 'inverse-primary', 'surface-tint',
    'primary-fixed', 'primary-fixed-dim', 'on-primary-fixed', 'on-primary-fixed-variant'];
  function schemeFor(dark, c, cfg) {
    /* Tinted (decision 0052): every role from the seed. Unless the app asked for a variant, tinted uses the calm
       "tonal" scheme (surfaces carry a little of the color, every surface washed with the accent), not the vivid accent variant:
       a whole screen in a vivid tint is tiring. Controls that are a fixed neutral gray take the scheme's outline. */
    var tinted = cfg.surfaces === 'tinted';
    var variant = cfg.variantSet && cfg.variant && cfg.variant !== 'auto' ? cfg.variant : tinted ? 'tonal' : variantFor(cfg.seed);
    var s = M.scheme(cfg.seed, variant, dark, c);
    var pal = M.palettes(cfg.seed, variant), tone = function (t) { return pal.rows.Primary[pal.tones.indexOf(t)]; };
    /* selection: a soft tint of the accent (a deep one in dark mode, so it never competes with the main button). Decision
       0063: never more colorful than the calm tonal palette for the same hue, so a vivid accent (Parley's vermilion,
       an indigo) selects a row clearly but quietly instead of painting it a saturated block */
    var calm = M.palettes(cfg.seed, 'tonal'), sel = function (t, row) { var a = tone(t), b = calm.rows[row || 'Primary'][calm.tones.indexOf(t)]; return M.hct(b).chroma < M.hct(a).chroma ? b : a; };
    /* Decision 0143 (on 0113, 0114): the navigation's selected destination (nav bar, rail) is the accent at full strength
       (primary), and its label and icon are the accent's own very light (tone 90) or very dark (tone 20) tone: colored, never
       white or black, 4.5:1 or more on the highlight, which stands 3:1 or more from the bar. Without a seed Mono's where-you-are gray serves (nav-bar.css).
       check:accent proves it. Decision 0130: that gray (--s4-color-current, tokens) is Mono's alone, so a seed unsets it and the
       current step and page keep their own roles. */
    var nav = function (o) { o['--s4-color-nav-selected'] = s.primary; o['--s4-color-on-nav-selected'] = tone(dark ? 20 : 90); o['--s4-color-current'] = o['--s4-color-on-current'] = 'initial'; return o; };
    var ser = seriesFor(dark, c, s, tinted), put = function (o) { for (var k in ser) o[k] = ser[k]; return o; };
    /* --_s4-top: on a tinted soft page the firmest gray (chips, fields; brand.css) steps 8%, not 10%, so a chip's words keep 4.5:1 */
    if (tinted) { s['--s4-color-control'] = s.outline; s['--_s4-top'] = 0.08; return fabTints(put(nav(s)), c, tone); }
    var o = put(nav({})); ACCENT.forEach(function (k) { o[k] = s[k]; });
    o['secondary-container'] = dark ? sel(25, 'Secondary') : sel(90);   /* dark: the quiet secondary tone, a little lighter than the page's panes */
    o['on-secondary-container'] = sel(dark ? 90 : 10);
    o['--s4-focus-ring-color'] = s.primary;
    return fabTints(o, c, tone);
  }
  /* Glass in its own color (decisions 0060 and 0063, extends 0032): a floating button, or the vibrant toolbar, is glass
     tinted with its own color, and its label must read at 4.5:1 over anything behind it (a pure black or white
     backdrop after the glass's filter). The default FAB's icon and label (--s4-color-on-fab) are on-primary-container,
     or white or the accent's darkest tone when that keeps more of the glass. Every tint starts at the owner's (75% for
     the default FAB, 90% for a colored one and the vibrant toolbar) and rises only as far as its own label needs, one
     tint per color. Roles the seed does not write (neutral mode: secondary, tertiary) keep the monochrome values and
     the token tints (computed by the build with the same rule). scripts/check-glass.mjs proves the same rule. */
  var hexRgb = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); };
  var lumOf = function (c) { var v = c.map(function (x) { x = Math.min(255, Math.max(0, x)) / 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  var ratioOf = function (a, b) { var x = lumOf(a), y = lumOf(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  function fabTint(bg, fg, from) {
    var b = hexRgb(bg), f = hexRgb(fg), at = function (t, k) { return b.map(function (v) { return v * t + k * (1 - t); }); };
    for (var t = from; t < 1; t = Math.round((t + 0.01) * 100) / 100) if (Math.min(ratioOf(f, at(t, glass.lo)), ratioOf(f, at(t, glass.hi))) >= 4.5) return t;
    return 1;
  }
  var COLORED = [['secondary-container', 'on-secondary-container', 'fab-secondary-container'], ['tertiary-container', 'on-tertiary-container', 'fab-tertiary-container'],
    ['primary', 'on-primary', 'fab-primary'], ['secondary', 'on-secondary', 'fab-secondary'], ['tertiary', 'on-tertiary', 'fab-tertiary'],
    ['primary-container', 'on-primary-container', 'toolbar-vibrant']];
  function fabTints(o, c, tone) {
    if (c >= 1) {   /* high contrast: solid, as in the tokens */
      o['--s4-glass-tint-opacity-fab'] = 1; o['--s4-color-on-fab'] = o['on-primary-container'];
      COLORED.forEach(function (p) { if (o[p[0]]) o['--s4-glass-tint-opacity-' + p[2]] = 1; });
      return o;
    }
    var best = null;
    [o['on-primary-container'], tone(100), tone(10)].forEach(function (fg) { var t = fabTint(o['primary-container'], fg, glass.fab); if (!best || t < best.t) best = { t: t, fg: fg }; });
    o['--s4-glass-tint-opacity-fab'] = best.t;
    o['--s4-color-on-fab'] = best.fg;
    COLORED.forEach(function (p) { if (o[p[0]] && o[p[1]]) o['--s4-glass-tint-opacity-' + p[2]] = fabTint(o[p[0]], o[p[1]], glass.color); });
    return o;
  }
  /* one role list as light-dark(light, dark): the element's own color-scheme (set by the token blocks for every light
     or dark scope) picks the value, so a scoped scheme follows whatever mode the element is in */
  function rolesLD(L, D) {
    var css = Object.keys(L).map(function (k) {
      if (typeof L[k] === 'number') return k + ':' + Math.max(L[k], D[k]);   /* a glass tint is a number: light-dark() takes colors only, so the larger one serves both */
      if (L[k] === 'initial') return k + ':initial';   /* unset (decision 0130): light-dark() of it would be invalid, not unset */
      return role(k) + ':light-dark(' + L[k] + ',' + D[k] + ')';
    }).join(';');
    /* tinted: the glass tints follow the tinted surfaces (a light or dark scope gets them as plain values in tokens.css) */
    if (L['surface-container']) css += ';--s4-glass-tint-float:light-dark(' + L['surface-container'] + ',' + D['surface-container'] + ')' +
      ';--s4-glass-tint-fill:light-dark(' + L['surface-container-highest'] + ',' + D['surface-container-highest'] + ')';
    return css;
  }
  /* Scoped rules (issue 52) inside @scope: the nearest scope root wins, whatever the order. sel lists the subjects
     relative to :scope; the high-contrast copies put the page-wide contrast in front of each. */
  function scopedCss(scopeSel, subjects, L, D, LH, DH) {
    var pre = function (p) { return subjects.map(function (x) { return p + ' ' + x; }).join(','); };
    return '@scope (' + scopeSel + '){:where(' + subjects.join(',') + '){' + rolesLD(L, D) + '}}' +
      '@media (prefers-contrast: more){@scope (' + scopeSel + '){:where(' + pre(':root:not([data-contrast])') + '){' + rolesLD(LH, DH) + '}}}' +
      '@scope (' + scopeSel + '){:where(' + pre(':root[data-contrast="high"]') + '){' + rolesLD(LH, DH) + '}}';
  }
  /* the page's whole scheme for one seed, in the same zero-specificity blocks as tokens.css (light, dark, high contrast,
     and light or dark scopes inside the page), so device dark mode and high contrast keep working */
  function pageCss(cfg, contrast) {
    var c = contrast >= 1 ? 1 : contrast || 0;
    var L = schemeFor(false, c, cfg), D = schemeFor(true, c, cfg), LH = schemeFor(false, 1, cfg), DH = schemeFor(true, 1, cfg);
    var W = function (s) { return ':where(' + s + ')'; };
    return '@layer s4.tokens{' +
      W(':root') + '{' + rolesCss(L) + '}' +
      '@media screen and (prefers-color-scheme: dark){' + W(':root:not([data-theme="light"])') + '{' + rolesCss(D) + '}}' +
      '@media screen{' + W(':root[data-theme="dark"]') + '{' + rolesCss(D) + '}}' +
      '@media (prefers-contrast: more){' + W(':root:not([data-contrast])') + '{' + rolesCss(LH) + '}}' +
      W(':root[data-contrast="high"]') + '{' + rolesCss(LH) + '}' +
      '@media screen and (prefers-color-scheme: dark) and (prefers-contrast: more){' + W(':root:not([data-theme="light"]):not([data-contrast])') + '{' + rolesCss(DH) + '}}' +
      '@media screen and (prefers-color-scheme: dark){' + W(':root:not([data-theme="light"])[data-contrast="high"]') + '{' + rolesCss(DH) + '}}' +
      '@media screen{' + W(':root[data-theme="dark"][data-contrast="high"]') + '{' + rolesCss(DH) + '}}' +
      /* a light or dark scope (or a gray scope) inside the page keeps the page's accent; one inside a scoped accent takes that one
         (scoped roles use light-dark(), so they follow color-scheme, which is light in print) */
      scopedCss(':not(:root):is([data-theme], [data-gray]):not([data-accent], [data-accent] *)', [':scope'], L, D, LH, DH) + '}';
  }
  /* the names a brand file answers to: the seed, how its variant was asked for, and the color mode. A brand written for
     'auto' also answers to the variant auto resolves to, so variant: 'fidelity' and no variant meet the same file. */
  function brandKeys(cfg) {
    var seed = String(cfg.seed).toLowerCase(), surf = cfg.surfaces === 'tinted' ? 'tinted' : 'neutral';
    var asked = cfg.variantSet && cfg.variant && cfg.variant !== 'auto' ? cfg.variant : 'auto';
    var auto = surf === 'tinted' ? 'tonal' : variantFor(cfg.seed);
    return [seed + '/' + asked + '/' + surf].concat(asked === 'auto' ? [seed + '/' + auto + '/' + surf] : asked === auto ? [seed + '/auto/' + surf] : []);
  }
  /* Chart series (decision 0118): six colors for the charts pack, in a fixed order. Series 1 is the accent itself (primary);
     2 to 6 are found from it: for each slot, the color (OKLCH, hue every 10 degrees, seven lightness steps, the accent's own
     chroma held between 0.07 and 0.14) that stands furthest from the ones already chosen, where "far" is the smallest OKLab
     distance under normal vision and under protan, deutan and tritan simulation (Machado 2009, full severity), never within
     25 degrees of a chosen hue, never a drab olive, and 3:1 or more (3.1 here, a margin for the gray dials) against every
     surface given (the surfaces a chart sits on: the page, panes and cards, never surface-dim). Two passes then trade each slot for a better one, and slots 2 to 6 take the order that keeps neighbours
     furthest apart (they touch in a stack). With no seed the same search starts from monochrome primary (black or white) at
     chroma 0.07: the quiet palette scripts/build-series.mjs writes to components/chart/series.css. scripts/check-charts.mjs
     proves every palette. first: the accent; surfaces: the hex colors charts may sit on; chroma: the cap for slots 2 to 6. */
  var lin = function (h) { return hexRgb(h).map(function (x) { x /= 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); };
  var toHex = function (v) { return '#' + v.map(function (x) { x = Math.max(0, Math.min(1, x)); x = x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055; return ('0' + Math.round(x * 255).toString(16)).slice(-2); }).join(''); };
  function oklab(v) {
    var l = Math.cbrt(0.4122214708 * v[0] + 0.5363325363 * v[1] + 0.0514459929 * v[2]), m = Math.cbrt(0.2119034982 * v[0] + 0.6806995451 * v[1] + 0.1073969566 * v[2]), s = Math.cbrt(0.0883024619 * v[0] + 0.2817188376 * v[1] + 0.6299787005 * v[2]);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }
  function fromLch(L, C, H) {
    var a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180), l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3), m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3), s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  }
  var CVD = [[0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998], [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881], [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039]];
  /* a color as seen: normal vision, then protan, deutan and tritan, each in OKLab */
  function views(h) { var v = lin(h); return [oklab(v)].concat(CVD.map(function (M) { return oklab([0, 3, 6].map(function (i) { return Math.max(0, Math.min(1, M[i] * v[0] + M[i + 1] * v[1] + M[i + 2] * v[2])); })); })); }
  function apart(A, B) { var d = Infinity; for (var i = 0; i < 4; i++) d = Math.min(d, 100 * Math.hypot(A[i][0] - B[i][0], A[i][1] - B[i][1], A[i][2] - B[i][2])); return d; }
  function lch(h) { var o = oklab(lin(h)); return [o[0], Math.hypot(o[1], o[2]), (Math.atan2(o[2], o[1]) * 180 / Math.PI + 360) % 360]; }
  function series(first, surfaces, chroma, wide) {
    var dark = lumOf(hexRgb(surfaces[0])) < 0.18, cands = [], L, H, C, v, hx, k;
    for (H = 0; H < 360; H += wide ? 5 : 10) for (k = wide ? -2 : 0; k < (wide ? 8 : 7); k++) {
      L = (dark ? 0.62 : 0.38) + k * 0.04;
      if (H >= 80 && H <= 125 && L < 0.72) continue;   /* yellow-green this dark reads as olive */
      for (C = chroma; C > 0; C -= 0.005) { v = fromLch(L, C, H); if (v.every(function (x) { return x >= -1e-4 && x <= 1.0001; })) break; }
      hx = toHex(v);
      if (surfaces.every(function (s) { return ratioOf(hexRgb(hx), hexRgb(s)) >= 3.1; })) cands.push({ hx: hx, V: views(hx), H: H, C: C });
    }
    var f = lch(first), out = [{ hx: first, V: views(first), H: f[2], C: f[1] }];
    var near = function (c, list) { return list.some(function (o) { return o.C > 0.03 && Math.abs((c.H - o.H + 540) % 360 - 180) < 25; }); };
    var best = function (list, keep) { var b = keep, bs = keep ? Math.min.apply(null, list.map(function (o) { return apart(keep.V, o.V); })) : -1;
      cands.forEach(function (c) { if (near(c, list)) return; var s = Math.min.apply(null, list.map(function (o) { return apart(c.V, o.V); })); if (s > bs + 1e-9) { bs = s; b = c; } }); return b; };
    while (out.length < 6) out.push(best(out));
    for (var pass = 0; pass < 2; pass++) for (k = 1; k < 6; k++) out[k] = best(out.filter(function (o, i) { return i !== k; }), out[k]);
    /* neighbours furthest apart: the order of slots 2 to 6 whose closest neighbouring pair is furthest */
    var top = -1, order = null;
    (function perm(done, left) {
      if (!left.length) { var w = Infinity, seq = [out[0]].concat(done); for (var i = 1; i < 6; i++) w = Math.min(w, apart(seq[i - 1].V, seq[i].V)); if (w > top + 1e-9) { top = w; order = seq; } return; }
      left.forEach(function (o, i) { perm(done.concat([o]), left.slice(0, i).concat(left.slice(i + 1))); });
    })([], out.slice(1));
    var pal = order.map(function (o) { return o.hx; });
    if (wide) return pal;
    /* when the calm lightness band (0.38 to 0.62 light, 0.62 to 0.86 dark) leaves two series closer than 7, search again
       with room to 0.30 and 0.90 and keep the palette that stands further apart */
    var gap = function (p) { var w = Infinity; for (var i = 0; i < 6; i++) for (var j = i + 1; j < 6; j++) w = Math.min(w, apart(views(p[i]), views(p[j]))); return w; };
    var adj = function (p) { var w = Infinity; for (var i = 1; i < 6; i++) w = Math.min(w, apart(views(p[i - 1]), views(p[i]))); return w; };
    var g = gap(pal), more = (g < 7 || adj(pal) < 8.5) && series(first, surfaces, chroma, true);
    return more && gap(more) > g ? more : pal;
  }
  /* the neutral surfaces of each mode (from tokens.json, written in by scripts/build.mjs) */
  var NEUTRAL = {/* neutral surfaces: scripts/build.mjs writes them from tokens/tokens.json */};
  function seriesFor(dark, c, s, tinted) {
    var surf = tinted ? ['surface', 'surface-container-lowest', 'surface-container-low', 'surface-container', 'surface-container-high', 'surface-container-highest', 'surface-bright'].map(function (r) { return s[r]; })
      : NEUTRAL[(dark ? 'dark' : 'light') + (c >= 1 ? '-hc' : '')];
    if (!surf || !surf.length) return {};
    var p = series(s.primary, surf, Math.max(0.07, Math.min(0.14, lch(s.primary)[1]))), o = {};
    for (var i = 1; i < 6; i++) o['--s4-series-' + (i + 1)] = p[i];
    return o;
  }
  return { AUTO_VARIANT: AUTO_VARIANT, variantFor: variantFor, schemeFor: schemeFor, scopedCss: scopedCss, pageCss: pageCss, brandKeys: brandKeys, series: series, seriesFor: seriesFor, NEUTRAL: NEUTRAL, views: views, apart: apart };
}
/* color-kit:end */
  /* What the engine writes to the page (round 158: it was in core.js, which every page carries). core.js calls it once this file is here. */
  var kit, sheets = {}, made = {};
  /* the kit with this page's glass */
  colorKit.page = function () {
    if (kit) return kit;
    var css = window.S4.util.css, n = function (name, d) { var v = parseFloat(css(name)); return isNaN(v) ? d : v; };
    /* a brand file raises the default FAB's tint at :root, so it also carries the owner's floors it started from */
    var floors = css('--s4-brand-floors').replace(/["']/g, '').split(/\s+/).map(parseFloat);
    var k = n('--s4-glass-backdrop-contrast-float', 1), br = n('--s4-glass-backdrop-brightness-float', 1);
    var filt = function (v) { return Math.min(255, Math.max(0, ((v - 127.5) * k + 127.5) * br)); };
    return (kit = colorKit(window.M3Color, { fab: floors[0] || n('--s4-glass-tint-opacity-fab', 0.75), color: floors[1] || n('--s4-glass-tint-opacity-fab-color', 0.9), lo: filt(0), hi: filt(255) }));
  };
  /* CSS that Orion writes is a sheet the document adopts, not a <style> element: a strict security policy (style-src without
     unsafe-inline) throws those away (decision 0151) */
  colorKit.sheet = function (id, css) {
    var s = sheets[id], all = Array.from(document.adoptedStyleSheets);
    if (!s && !css) return;
    if (!s) s = sheets[id] = (id === 's4-dynamic-color' && window.S4_PAINTED) || new CSSStyleSheet();   /* the one a page's head made before the first paint (docs/foundations/frameworks.md) */
    s.replaceSync(css); if (all.indexOf(s) < 0) document.adoptedStyleSheets = all.concat(s);
  };
  /* the accents of regions: each distinct scheme written once, keyed by data-s4-accent-id; contrast follows the page */
  colorKit.scoped = function (nodes, contrast) {
    var c = contrast >= 1 ? 1 : contrast, used = {}, names = window.S4.theme.accents;
    nodes.forEach(function (node) {
      var raw = node.getAttribute('data-accent'), seed = raw && (names[raw.toLowerCase()] || raw), v = node.getAttribute('data-accent-variant'), kit = colorKit.page();
      if (!seed || !/^#[0-9a-f]{6}$/i.test(seed)) { node.removeAttribute('data-s4-accent-id'); return; }
      var cfg = { seed: seed, variant: v || 'auto', variantSet: !!v && v !== 'auto', surfaces: node.getAttribute('data-surfaces') === 'tinted' ? 'tinted' : 'neutral' };
      var key = (cfg.seed + '-' + (cfg.variantSet ? cfg.variant : '') + '-' + cfg.surfaces + '-' + c).toLowerCase().replace(/[^a-z0-9-]/g, '');
      node.setAttribute('data-s4-accent-id', key);
      used[key] = made[key] = made[key] || kit.scopedCss('[data-s4-accent-id="' + key + '"]', [':scope', ':scope [data-theme]', ':scope [data-gray]'],
        kit.schemeFor(false, c, cfg), kit.schemeFor(true, c, cfg), kit.schemeFor(false, 1, cfg), kit.schemeFor(true, 1, cfg));
    });
    var css = Object.keys(used).map(function (k) { return used[k]; }).join('');
    colorKit.sheet('s4-scoped-color', css && '@layer s4.tokens{' + css + '}');
  };
  window.S4ColorKit = colorKit;
})();
