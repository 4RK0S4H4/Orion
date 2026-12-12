/* Slider behaviour: draws the track, handle, value label and stops for .s4-slider > input[type=range], keeps --_value (0..1)
   and --_steps in sync, and fires s4-change { value } on the slider for every change (the native input and change
   events still fire as usual). data-prefix / data-suffix format the value label and aria-valuetext.
   data-value="heading": the label and the value (or a paired number field) on one row above the track. */
S4.register('slider', function (scope) {
  S4.util.all(scope, '.s4-slider').forEach(function (s) {
    if (!S4.util.once(s, 'slider')) return;
    var input = s.querySelector(':scope > input[type="range"]');
    if (!input) return;
    var mk = function (cls, parent) { var e = document.createElement('span'); e.className = cls; e.setAttribute('aria-hidden', 'true'); (parent || s).appendChild(e); return e; };
    var track = mk('s4-slider-track'), stops = mk('s4-slider-stops'), thumb = mk('s4-slider-thumb');
    var handle = mk('s4-slider-handle', thumb);
    var label = mk('s4-slider-value', mk('s4-slider-label', handle));
    [track, stops, thumb].forEach(function (e) { s.insertBefore(e, input); });   /* the input stays last, on top */
    /* data-value="heading" (0063): label and value on one row above the track, and an optional paired number field */
    var out = null, exact = null;
    if (s.dataset.value === 'heading') {
      var head = s.querySelector(':scope > .s4-slider-head');
      if (!head) { head = document.createElement('div'); head.className = 's4-slider-head'; s.insertBefore(head, s.firstChild); }
      var lab = s.querySelector(':scope > label'); if (lab) head.appendChild(lab);
      if (!lab && !head.querySelector('label') && input.getAttribute('aria-label')) { var t = document.createElement('label'); t.textContent = input.getAttribute('aria-label'); if (input.id) t.htmlFor = input.id; head.appendChild(t); }
      var EXACT = 'input[type="number"], input[inputmode="numeric"], input[inputmode="decimal"]';
      exact = s.querySelector(EXACT.split(', ').map(function (x) { return ':scope > ' + x + ', :scope > .s4-slider-head > ' + x; }).join(', '));
      out = s.querySelector(':scope > output, :scope > .s4-slider-head > output');
      if (!out && !exact) { out = document.createElement('output'); if (input.id) out.htmlFor = input.id; }
      if (out) head.appendChild(out);
      if (exact) {
        head.appendChild(exact);
        ['min', 'max', 'step'].forEach(function (a) { if (!exact.hasAttribute(a) && input.hasAttribute(a)) exact.setAttribute(a, input.getAttribute(a)); });
        if (!exact.getAttribute('aria-label') && !exact.labels.length) exact.setAttribute('aria-label', ((head.querySelector('label') || {}).textContent || 'Value').trim() + ', Exact');
        var grouped = exact.type !== 'number';
        exact.addEventListener('focus', function () { if (grouped) exact.value = input.value; });
        exact.addEventListener('blur', function () { if (grouped) exact.value = Number(input.value).toLocaleString(); });
        exact.addEventListener('change', function () {
          var v = parseFloat(String(exact.value).replace(/[^\d.\-]/g, '')); if (isNaN(v)) { exact.value = grouped ? Number(input.value).toLocaleString() : input.value; return; }
          input.value = v; sync(); exact.value = document.activeElement === exact || !grouped ? input.value : Number(input.value).toLocaleString();
          input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true }));
        });
      }
    }
    var css = function (k, v) { s.style.setProperty(k, v); };
    var fmt = function (v) {
      var n = Number(v), dec = (String(input.step).split('.')[1] || '').length;
      var txt = n.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec });
      return (s.dataset.prefix || '') + txt + (s.dataset.suffix || '');
    };
    /* the bubble stays on the screen: measured on hold and on layout changes only (the CSS does the rest, --_sh) */
    var fit = function () {
      if (!('label' in s.dataset)) return;
      var r = s.getBoundingClientRect(), vv = window.visualViewport, l = vv ? vv.offsetLeft : 0;
      css('--_vl', r.left - l + 'px'); css('--_vw', (vv ? vv.width : innerWidth) + 'px');
      css('--_sw', r.width + 'px');
      var k = label.textContent;   /* half the bubble at the end value, usually its widest */
      label.textContent = fmt(input.max || 100);
      css('--_vh', label.parentNode.offsetWidth / 2 + 'px'); label.textContent = k;
    };
    var fv = 0, sync = function () {
      var min = parseFloat(input.min || 0), max = parseFloat(input.max || 100), step = parseFloat(input.step) || 1;
      var v = parseFloat(input.value);
      css('--_value', fv = max > min ? (v - min) / (max - min) : 0);
      css('--_steps', Math.max(1, Math.round((max - min) / step)));
      /* the number follows a held thumb; it rolls (0093, calm) only for keys and the exact field; the first drawing is plain */
      var held = s.hasAttribute('data-dragging');
      [label, out].forEach(function (e) { if (!e) return; if (S4.transition && e._s4to != null && !held) S4.transition.roll(e, fmt(v)); else { e.removeAttribute('data-s4-rolling'); e.textContent = e._s4to = fmt(v); } });
      if (exact && document.activeElement !== exact) exact.value = exact.type === 'number' ? input.value : Number(input.value).toLocaleString();
      if (s.dataset.prefix || s.dataset.suffix) input.setAttribute('aria-valuetext', fmt(v));
    };
    input.addEventListener('input', function () { sync(); if (chase) chase.to(fv); S4.util.emit(s, 's4-change', { value: input.valueAsNumber }); });
    /* label up during a touch drag (no :active on some touch browsers); the row's own value hides while it shows (0095) */
    var rows = function (v) { if (!('label' in s.dataset)) return; [out].concat([].slice.call(input.id ? document.querySelectorAll('output[for~="' + input.id + '"]') : [])).forEach(function (o) { if (o) o.setAttribute('data-s4-slider-for', v); }); };
    rows('');
    input.addEventListener('pointerdown', function () { s.setAttribute('data-dragging', ''); rows('held'); fit(); sync(); });
    /* a finger that moves while held: the thumb is chased each frame (S4.transition.chase), never left behind by a glide that
       restarts at every stop (0096); a tap and the keys still glide to their stop on the ink spring */
    var chase = null;
    var endFollow = function () { if (s.hasAttribute('data-dragging')) return; s.removeAttribute('data-s4-following'); s.style.removeProperty('--_vis'); chase = null; };
    input.addEventListener('pointermove', function () {
      if (!('stops' in s.dataset) || !s.hasAttribute('data-dragging') || chase || !S4.transition) return;
      s.setAttribute('data-s4-following', ''); css('--_vis', fv);
      chase = S4.transition.chase({ from: fv, write: function (x) { css('--_vis', x); }, rest: endFollow });
    });
    input.addEventListener('focus', function () { if (input.matches(':focus-visible')) { rows('held'); fit(); sync(); } });
    ['pointerup', 'pointercancel', 'blur'].forEach(function (t) { input.addEventListener(t, function () { s.removeAttribute('data-dragging'); if (chase) chase.to(fv); rows(''); }); });
    fit(); sync(); S4.util.onLayoutChange(fit);
  });
});
