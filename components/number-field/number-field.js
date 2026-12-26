/* Number field with steppers (WAI-ARIA spinbutton).
     <div class="s4-text-field s4-number-field">
       <label for="guests">Guests</label>
       <input id="guests" value="2" data-min="1" data-max="12" data-step="1">
       <span class="s4-text-field-affix" data-suffix>people</span>
       <div class="s4-text-field-supporting">Up to twelve.</div>
     </div>
   number-field.js adds the minus and plus buttons around the value (one box, one label), sets role="spinbutton",
   inputmode and aria-value*, and:
   - minus / plus step once on a tap and repeat while held (faster after a moment); they stop at min and max and are
     out of the Tab order (the field takes the keys)
   - keys: Up / Down step, Page Up / Page Down step by data-page-step (10 steps by default), Home / End go to min / max
   - typing is free; on blur or Enter the text is read in the page's language ("1.234,5" or "1,234.5"), and shown back
     with tabular figures and the step's decimals. Out of range or not a number is an error (data-msg-min, data-msg-max,
     data-msg-number), shown on blur by .s4-form or by the field itself.
   - data-inline on the field: the compact quantity stepper for a row in a list or cart (no label above: aria-label).
   Fires input and change on the input and s4-change { value } on the field (value is a number or null).
   S4.numberField.value(field), S4.numberField.set(field, n). */
(function () {
  var S4 = window.S4;
  function decimals(n) { var s = String(n); return s.indexOf('.') < 0 ? 0 : s.length - s.indexOf('.') - 1; }
  S4.numberField = {
    value: function (f) { return f._s4num ? f._s4num.get() : null; },
    set: function (f, n) { if (f._s4num) f._s4num.set(n, true); }
  };
  S4.register('number-field', '.s4-number-field', function (f) {
    var input = f.querySelector(':scope > input'); if (!input) return;
    var W = S4.util.words(f), fmt, group, dec, widest;
    var num = function (k) { var v = input.getAttribute('data-' + k) || input.getAttribute(k); return v === null || v === '' ? null : parseFloat(v); };
    var min = num('min'), max = num('max'), step = num('step') || 1, page = num('page-step') || step * 10;
    var places = Math.max(decimals(step), input.hasAttribute('data-decimals') ? +input.dataset.decimals : 0);
    function region() {
      fmt = S4.util.intl(f, 'NumberFormat', { minimumFractionDigits: places, maximumFractionDigits: Math.max(places, 6), useGrouping: !input.hasAttribute('data-no-grouping') });
      var part = function (k, or) { return (S4.util.intl(f, 'NumberFormat').formatToParts(12345.6).find(function (p) { return p.type === k; }) || {}).value || or; };
      group = part('group', ','); dec = part('decimal', '.');
      /* the value's box is as wide as its longest value, so minus, value, unit and plus sit together in the middle */
      widest = Math.max(1, max !== null ? fmt.format(max).length : 0, min !== null ? fmt.format(min).length : 0);
    }
    region();
    input.type = 'text';
    input.removeAttribute('min'); input.removeAttribute('max'); input.removeAttribute('step');
    /* a phone's number pad has no minus sign: a field that takes negatives gets the full keyboard */
    input.setAttribute('inputmode', min === null || min < 0 ? 'text' : places ? 'decimal' : 'numeric');
    input.setAttribute('role', 'spinbutton');
    input.setAttribute('autocomplete', 'off');
    if (min !== null) input.setAttribute('aria-valuemin', min);
    if (max !== null) input.setAttribute('aria-valuemax', max);
    var suffix = f.querySelector(':scope > .s4-text-field-affix[data-suffix]'), prefix = f.querySelector(':scope > .s4-text-field-affix[data-prefix]');
    var inForm = !!f.closest('form.s4-form');

    function parse(text) {
      var t = S4.util.digits(text).trim().replace(/\s| | /g, '');
      if (!t) return null;
      /* a group mark only counts between groups of three ("1,234", never "1,5"): otherwise "1,5" would be read as 15 (decision 0076) */
      var esc = function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
      if (group.trim() && t.indexOf(group) >= 0 && !new RegExp('^[-−]?\\d{1,3}(' + esc(group) + '\\d{3})+(' + esc(dec) + '\\d*)?$').test(t)) return NaN;
      t = t.split(group.trim() || group).join('');
      if (dec !== '.') t = t.replace(dec, '.');
      t = t.replace(/^−/, '-');
      if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return NaN;
      return parseFloat(t);
    }
    function clamp(n) { if (min !== null && n < min) n = min; if (max !== null && n > max) n = max; return n; }
    function round(n) { var base = min !== null ? min : 0; var k = Math.round((n - base) / step); return +(base + k * step).toFixed(places + 2); }
    /* what the page or the app wrote is a number as code writes it (1234.5), whatever the language; what a person typed is not */
    function format() { var v = input.value.trim(), n = /^-?\d+(\.\d+)?$/.test(v) ? +v : parse(v); if (n !== null && !isNaN(n)) S4.util.put(input, fmt.format(n)); }
    format();

    /* the buttons: minus before the value, plus after it */
    var mk = function (icon) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 's4-icon-button s4-number-field-step'; b.tabIndex = -1;
      if (f.hasAttribute('data-inline')) b.dataset.size = 'xs';
      var i = document.createElement('span'); i.className = 's4-icon'; b.appendChild(i); S4.icon.set(i, icon);
      return b;
    };
    var minus = mk('minus'), plus = mk('plus');
    [minus, plus].forEach(S4.util.own);
    minus.dataset.dir = '-1'; plus.dataset.dir = '1';
    (prefix || input).before(minus);
    (suffix || input).after(plus);
    var live = S4.util.own(document.createElement('div')); live.className = 's4-visually-hidden'; live.setAttribute('role', 'status'); f.appendChild(live);
    var sayT = null;
    var say = function () { clearTimeout(sayT); sayT = setTimeout(function () { live.textContent = input.getAttribute('aria-valuetext') || input.value; }, 500); };

    function message(n) {
      if (n === null) return '';
      if (isNaN(n)) return input.dataset.msgNumber || W('Enter a number.');
      var range = min !== null && max !== null ? W('Enter {min} to {max}.', { min: fmt.format(min), max: fmt.format(max) }) : '';
      if (min !== null && n < min) return input.dataset.msgMin || range || W('Enter {min} or more.', { min: fmt.format(min) });
      if (max !== null && n > max) return input.dataset.msgMax || range || W('Enter {max} or less.', { max: fmt.format(max) });
      return '';
    }
    function size() { input.style.inlineSize = 'calc(' + Math.max(widest, input.value.length, 1) + 'ch + 2px)'; }
    function sync() {
      size();
      var n = parse(input.value);
      input.setCustomValidity(message(n));
      if (n === null || isNaN(n)) { input.removeAttribute('aria-valuenow'); input.removeAttribute('aria-valuetext'); }
      else {
        input.setAttribute('aria-valuenow', clamp(n));   /* never past aria-valuemin / max, whatever was typed (the text and the error carry the rest) */
        var words = (prefix ? prefix.textContent.trim() : '') + fmt.format(n) + (suffix ? ' ' + suffix.textContent.trim() : '');
        input.setAttribute('aria-valuetext', words);
      }
      var cur = n === null || isNaN(n) ? null : n;
      minus.disabled = input.disabled || input.readOnly || (min !== null && cur !== null && cur <= min);
      plus.disabled = input.disabled || input.readOnly || (max !== null && cur !== null && cur >= max);
      if (!inForm && f.hasAttribute('data-error') && input.validity.valid) f.removeAttribute('data-error');
    }
    function set(n, events) {
      n = n === null ? null : clamp(round(n));
      var before = input.value;
      S4.util.put(input, n === null ? '' : fmt.format(n));
      sync();
      if (events && input.value !== before) {
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        S4.util.emit(f, 's4-change', { value: n });
      }
    }
    function by(d) {
      if (input.disabled || input.readOnly) return;
      var n = parse(input.value);
      if (n === null || isNaN(n)) n = d > 0 ? (min !== null ? min - step : -step) : (max !== null ? max + step : step);
      set(n + d, true);
      if (document.activeElement !== input) say();
    }
    f._s4num = { get: function () { var n = parse(input.value); return n === null || isNaN(n) ? null : n; }, set: set };

    /* hold to repeat: once at once, then after a pause again and again, a little faster as it goes */
    [minus, plus].forEach(function (b) {
      var t = null, n = 0, fired = false;
      var stop = function () { clearTimeout(t); t = null; };
      var tick = function () { n++; by(+b.dataset.dir * step); if (b.disabled) return stop(); t = setTimeout(tick, n < 6 ? 140 : n < 20 ? 80 : 40); };
      b.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 || b.disabled) return;
        e.preventDefault();   /* never moves focus (or the phone's keyboard) */
        try { b.setPointerCapture(e.pointerId); } catch (x) {}
        fired = true; n = 0; by(+b.dataset.dir * step);
        t = setTimeout(tick, 450);
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { b.addEventListener(ev, stop); });
      b.addEventListener('click', function () { if (fired) { fired = false; return; } by(+b.dataset.dir * step); });   /* a click with no pointer (assistive tech) */
    });

    input.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); by(k === 'ArrowUp' ? step : -step); }
      else if (k === 'PageUp' || k === 'PageDown') { e.preventDefault(); by(k === 'PageUp' ? page : -page); }
      else if (k === 'Home' && min !== null) { e.preventDefault(); set(min, true); }
      else if (k === 'End' && max !== null) { e.preventDefault(); set(max, true); }
      else if (k === 'Enter') { var n = parse(input.value); if (n !== null && !isNaN(n) && !message(n)) set(n, true); }
    });
    input.addEventListener('input', function (e) { if (e.isTrusted) sync(); });
    input.addEventListener('blur', function () {
      var n = parse(input.value);
      if (n !== null && !isNaN(n) && !message(n)) { var r = round(n); if (r !== n || input.value !== fmt.format(r)) set(r, true); }
      sync();
      if (!inForm && !input.validity.valid) f.setAttribute('data-error', input.validationMessage);
    });
    new MutationObserver(sync).observe(input, { attributes: true, attributeFilter: ['disabled', 'readonly'] });
    S4.util.follow(input, function () { format(); sync(); });
    S4.util.words(f, function () {
      var n = parse(input.value), label = ((f.querySelector(':scope > label') || {}).textContent || input.getAttribute('aria-label') || '').trim();
      region(); if (n !== null && !isNaN(n)) S4.util.put(input, fmt.format(n));   /* the same number in this language's figures; half a word stays */
      minus.setAttribute('aria-label', W(label ? 'Decrease {name}' : 'Decrease', { name: label })); plus.setAttribute('aria-label', W(label ? 'Increase {name}' : 'Increase', { name: label }));
      sync();
    });
  });
})();
