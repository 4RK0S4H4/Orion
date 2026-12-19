/* Button group behaviour (README.md). data-select single (one pressed) or multi (each toggles): aria-pressed and s4-change
   { value, values, button }; one tab stop, arrows, Home/End, Space/Enter. Connected (the Ink Track, 0059): with at most one
   pressed, one ink pill goes to it whoever pressed it; with several, a wrapped row's start is marked so fusing stops there.
   S4.buttonGroup.set(group, value) presses with no s4-change (0060); .value(group) reads it. */
S4.buttonGroup = {
  set: function (g, value) { if (g && g._s4set) g._s4set(value); },
  value: function (g) { return g && g._s4value ? g._s4value() : null; }
};
S4.register('button-group', function (scope) {
  var ITEM = '.s4-button, .s4-icon-button';
  S4.util.all(scope, '.s4-button-group').forEach(function (g) {
    if (!S4.util.once(g, 'buttonGroup')) return;
    if (!g.hasAttribute('role')) g.setAttribute('role', 'group');
    var mode = g.dataset.select;
    var roving = !!mode || g.hasAttribute('data-connected');
    var items = function () {
      return [].filter.call(g.children, function (b) { return b.matches(ITEM); });
    };
    var enabled = function () { return items().filter(function (b) { return !b.disabled && b.getAttribute('aria-disabled') !== 'true'; }); };
    var valueOf = function (b) { return b.value || b.getAttribute('value') || b.textContent.trim() || b.getAttribute('aria-label'); };
    var pressed = function () { return items().filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; }); };

    if (mode) {
      items().forEach(function (b) { if (!b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', 'false'); });
      if (mode === 'single') {
        var on = pressed();
        if (!on.length && enabled()[0]) enabled()[0].setAttribute('aria-pressed', 'true');
        on.slice(1).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      }
    }

    /* roving tabindex: the tab stop is the focused, else the (first) pressed, else the first enabled button */
    var stop = function (current) {
      if (!roving) return;
      var list = enabled();
      var target = current && list.indexOf(current) >= 0 ? current : (pressed().filter(function (b) { return list.indexOf(b) >= 0; })[0] || list[0]);
      items().forEach(function (b) { b.tabIndex = b === target ? 0 : -1; });
    };
    stop();
    g._s4set = function (value) {
      var want = [].concat(value == null ? [] : value).map(String);
      var list = items(), hit = list.filter(function (b) { return want.indexOf(String(valueOf(b))) >= 0; });
      if (mode !== 'multi') hit = hit.slice(0, 1);
      if (mode === 'single' && !hit.length) return;   /* a single group always has one pressed option */
      list.forEach(function (b) { b.setAttribute('aria-pressed', hit.indexOf(b) >= 0 ? 'true' : 'false'); });
      if (!(document.activeElement && g.contains(document.activeElement))) stop();
    };
    g._s4value = function () { var v = pressed().map(valueOf); return mode === 'multi' ? v : (v[0] == null ? null : v[0]); };

    g.addEventListener('click', function (e) {
      var b = e.target.closest(ITEM);
      if (!b || b.parentElement !== g || b.disabled) return;
      if (mode === 'single') {
        if (b.getAttribute('aria-pressed') === 'true') return;
        items().forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        S4.util.emit(g, 's4-change', { value: valueOf(b), values: [valueOf(b)], button: b });
      } else if (mode === 'multi') {
        b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
        var vals = pressed().map(valueOf);
        S4.util.emit(g, 's4-change', { value: vals, values: vals, button: b });
      }
      stop(b);
    });

    if (g.hasAttribute('data-connected')) inkTrack(g, mode, items, pressed);

    if (!roving) return;
    g.addEventListener('focusin', function (e) { var b = e.target.closest(ITEM); if (b && b.parentElement === g) stop(b); });
    g.addEventListener('keydown', function (e) {
      var list = enabled(), i = list.indexOf(document.activeElement);
      if (i < 0) return;
      var rtl = getComputedStyle(g).direction === 'rtl';
      var next = { ArrowRight: rtl ? -1 : 1, ArrowDown: 1, ArrowLeft: rtl ? 1 : -1, ArrowUp: -1 }[e.key];
      var to = null;
      if (next) to = list[(i + next + list.length) % list.length];
      else if (e.key === 'Home') to = list[0];
      else if (e.key === 'End') to = list[list.length - 1];
      if (!to) return;
      e.preventDefault();
      stop(to);
      to.focus();
    });
  });

  /* the Ink Track: the ink (two copies of the pill, see the stylesheet) over the pressed option, each carrying a copy of every
     label on its option (0112); the real labels stay the ones people and screen readers use */
  function inkTrack(g, mode, items, pressed) {
    var ink = g.insertBefore(document.createElement('span'), g.firstChild), placed = false;
    ink.className = 's4-button-group-ink';
    ink.setAttribute('aria-hidden', 'true');
    ink.innerHTML = '<span><span></span></span><span><span></span></span>';
    var copies = S4.util.inkCopies([ink.firstChild.firstChild, ink.lastChild.firstChild], items);
    function attr(el, name, on) { if (el.hasAttribute(name) !== on) el.toggleAttribute(name, on); }
    function place(animate) {
      var list = items(), on = pressed(), one = mode !== 'multi' && on.length <= 1, b = one && on[0], top = null, r;
      attr(g, 'data-s4-ink', one);
      var gr = g.getBoundingClientRect(), x = gr.left + g.clientLeft, y = gr.top + g.clientTop;
      list.forEach(function (o, i) {
        var t = o.offsetTop;
        /* where a wrapped row starts (written only when it changes) */
        attr(o, 'data-s4-break', i > 0 && t > top + 1); top = t;
        if (o === b) r = o.getBoundingClientRect();
      });
      /* the copies read before the pill is written: one layout, not one per option (issue 24) */
      copies(x, y);
      /* marked to slide before the pill is written, so its first move after the page opens or a resize slides too (round 123) */
      b = !!(r && r.width);
      attr(ink, 'data-animate', !!animate && placed && b);
      if (r) ink.style.cssText = '--_left:' + (r.left - x) + 'px;--_top:' + (r.top - y) + 'px;--_width:' + r.width + 'px;--_height:' + r.height + 'px';
      attr(ink, 'hidden', !b);
      placed = b;
    }
    place(false);
    new MutationObserver(function (records) {
      place(records.some(function (r) { return r.type === 'attributes'; }));
    }).observe(g, { attributes: true, subtree: true, childList: true, characterData: true, attributeFilter: ['aria-pressed', 'disabled'] });
    var ro = new ResizeObserver(function () { place(false); });
    ro.observe(g);
    items().forEach(function (b) { ro.observe(b); });
    document.addEventListener('s4-theme', function () { requestAnimationFrame(function () { place(false); }); });
    S4.util.onLayoutChange(function () { if (g.isConnected) place(false); });   /* dir, a dial or a face changed (issue 77) */
  }
});

/* Theme controls without app code: a connected button group with data-theme-mode (values system|light|dark),
   data-theme-contrast (values 0|0.5|1) or data-brand-dial="surfaces|gray|page|corners|display|text|energy|displayWeight|scale|headings" (values as
   S4.theme takes them, e.g. tinted|neutral, serif|inter) calls S4.theme when picked and follows S4.theme() (restored
   or changed elsewhere). So an app's own Appearance section needs no script. Here with the button group, not with the
   swatches, so a website's footer theme buttons work on the site bundle too (round 127: they were pressed and did nothing). */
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
