/* Orion's color kit (decision 0063): the pure part of the color engine, no DOM, no S4. The build appends it to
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
    /* Decisions 0113, 0114: the navigation's selected destination (nav bar, rail) is a strong accent highlight from the calm
       palette, tone 30 in light and 80 in dark, and its label and icon are the accent itself from the accent's own palette, very
       light (tone 90) on the deep highlight or very dark (tone 20) on the light one: colored, never white or black, 7:1 or more
       on the highlight, which stands 3:1 or more from the bar. Without a seed the monochrome container serves (nav-bar.css).
       check:accent proves it. */
    var nav = function (o) { o['--s4-color-nav-selected'] = sel(dark ? 80 : 30); o['--s4-color-on-nav-selected'] = tone(dark ? 20 : 90); return o; };
    if (tinted) { s['--s4-color-control'] = s.outline; return fabTints(nav(s), c, tone); }
    var o = nav({}); ACCENT.forEach(function (k) { o[k] = s[k]; });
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
  return { AUTO_VARIANT: AUTO_VARIANT, variantFor: variantFor, schemeFor: schemeFor, scopedCss: scopedCss, pageCss: pageCss, brandKeys: brandKeys };
}
/* color-kit:end */
  window.S4ColorKit = colorKit;
})();
