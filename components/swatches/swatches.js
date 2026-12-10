/* Swatches behaviour.
   Single choice: a click presses one swatch (aria-pressed) and fires s4-change { seed } on the group (seed null for
   the mono swatch, data-seed="#000000" or empty). One tab stop with arrow keys, Home and End (roving tabindex).
   data-theme-seed: the click also calls S4.theme({ seed, variant }), and the group follows S4.theme() via the
   s4-theme event, so it stays right when the theme changes elsewhere. variant is the group's data-variant, or else the
   page's own (an app that set 'fidelity' keeps it; with none, 'auto' picks per seed, decision 0060). */
S4.register('swatches', function (scope) {
  var norm = function (s) { return !s || String(s).toLowerCase() === '#000000' ? null : String(s).toLowerCase(); };
  S4.util.all(scope, '.s4-swatches').forEach(function (g) {
    if (!S4.util.once(g, 'swatches')) return;
    if (!g.hasAttribute('role')) g.setAttribute('role', 'group');
    var items = function () { return Array.prototype.slice.call(g.querySelectorAll('.s4-swatch')); };
    var enabled = function () { return items().filter(function (b) { return !b.disabled; }); };
    items().forEach(function (b) {
      var seed = b.getAttribute('data-seed') || '#000000';
      if (!b.style.getPropertyValue('--s4-swatch-color')) b.style.setProperty('--s4-swatch-color', seed);
      if (!b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', 'false');
      if (!b.querySelector('.s4-swatch-check')) { var k = document.createElement('span'); k.className = 's4-swatch-check'; k.setAttribute('aria-hidden', 'true'); b.appendChild(k); }
    });
    var stop = function (current) {
      var list = enabled();
      var t = current && list.indexOf(current) >= 0 ? current : (list.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0] || list[0]);
      items().forEach(function (b) { b.tabIndex = b === t ? 0 : -1; });
    };
    var select = function (seed) {
      var hit = null;
      items().forEach(function (b) { var on = norm(b.getAttribute('data-seed')) === norm(seed); if (on && !hit) hit = b; });
      items().forEach(function (b) { b.setAttribute('aria-pressed', b === hit ? 'true' : 'false'); });
      if (document.activeElement && g.contains(document.activeElement)) stop(document.activeElement); else stop();
      showName(hit);
    };
    /* data-show-name (decision 0063): the pressed swatch's name, written beside the group (or into the element whose id
       the attribute names, such as an <output> in the group's own label) */
    var nameEl = null;
    function showName(hit) {
      if (!g.hasAttribute('data-show-name')) return;
      var id = g.getAttribute('data-show-name');
      if (!nameEl) {
        nameEl = id && document.getElementById(id);
        if (!nameEl) { nameEl = document.createElement('span'); nameEl.className = 's4-swatches-name'; nameEl.setAttribute('aria-hidden', 'true'); g.appendChild(nameEl); }
      }
      S4.transition.swap(nameEl, hit ? (hit.getAttribute('aria-label') || hit.title || '').trim() : '');
    }
    var theme = g.hasAttribute('data-theme-seed');
    if (theme) {
      select(S4.theme().seed);
      document.addEventListener('s4-theme', function (e) { select((e.detail || S4.theme()).seed); });
    } else { stop(); showName(items().filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0] || null); }

    g.addEventListener('click', function (e) {
      var b = e.target.closest('.s4-swatch');
      if (!b || !g.contains(b) || b.disabled) return;
      var seed = norm(b.getAttribute('data-seed'));
      var was = b.getAttribute('aria-pressed') === 'true';
      select(seed); stop(b);
      if (was) return;
      S4.util.emit(g, 's4-change', { seed: seed, swatch: b });
      if (theme) S4.theme({ seed: seed, variant: g.dataset.variant || S4.theme().variant || 'auto' });
    });
    g.addEventListener('focusin', function (e) { var b = e.target.closest('.s4-swatch'); if (b) stop(b); });
    g.addEventListener('keydown', function (e) {
      var list = enabled(), i = list.indexOf(document.activeElement);
      if (i < 0) return;
      var rtl = getComputedStyle(g).direction === 'rtl';
      var d = { ArrowRight: rtl ? -1 : 1, ArrowDown: 1, ArrowLeft: rtl ? 1 : -1, ArrowUp: -1 }[e.key];
      var to = d ? list[(i + d + list.length) % list.length] : e.key === 'Home' ? list[0] : e.key === 'End' ? list[list.length - 1] : null;
      if (!to) return;
      e.preventDefault(); stop(to); to.focus();
    });
  });
});

/* Theme controls without app code: a connected button group with data-theme-mode (values system|light|dark),
   data-theme-contrast (values 0|0.5|1) or data-brand-dial="surfaces|gray|page|corners|display|text|energy|displayWeight|scale|headings" (values as
   S4.theme takes them, e.g. tinted|neutral, serif|inter) calls S4.theme when picked and follows S4.theme() (restored
   or changed elsewhere). So an app's own Appearance section needs no script. */
S4.register('theme-controls', function (scope) {
  var DIALS = ['surfaces', 'gray', 'page', 'corners', 'display', 'text', 'energy', 'displayWeight', 'scale', 'headings'];
  S4.util.all(scope, '[data-theme-mode], [data-theme-contrast], [data-brand-dial]').forEach(function (g) {
    if (!S4.util.once(g, 'themectl')) return;
    var key = g.hasAttribute('data-theme-mode') ? 'mode' : g.hasAttribute('data-theme-contrast') ? 'contrast' : g.getAttribute('data-brand-dial');
    if (key !== 'mode' && key !== 'contrast' && DIALS.indexOf(key) < 0) return;
    function reflect() {
      var t = S4.theme(), cur = key === 'mode' ? (t.mode || 'system') : key === 'contrast' ? +(t.contrast || 0) : String(t[key]);
      g.querySelectorAll('[value]').forEach(function (b) { b.setAttribute('aria-pressed', String(key === 'contrast' ? +b.value === cur : b.value === cur)); });
    }
    g.addEventListener('s4-change', function (e) {
      if (e.target !== g || !e.detail || e.detail.value == null) return;
      var o = {}; o[key] = key === 'contrast' ? +e.detail.value : e.detail.value; S4.theme(o);
    });
    document.addEventListener('s4-theme', reflect);
    reflect();
  });
});
