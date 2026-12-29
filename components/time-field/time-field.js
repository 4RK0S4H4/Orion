/* Time field: type a time any way ("9", "930", "9:30 pm", "21.30") or pick one from a short list in the glass menu.
     <div class="s4-text-field s4-time-field" data-step="30" data-min="08:00" data-max="18:00">
       <label for="start">Start</label>
       <input id="start" value="09:30">
       <input type="hidden" name="start">                    optional: receives "HH:MM" (24 hours)
       <div class="s4-text-field-supporting">Office hours.</div>
     </div>
   - Shown in the page's language: "9:30 AM" or "09:30" (data-hour-cycle="12" or "24" to choose). Stored as "HH:MM".
   - The list (S4.listbox, the combobox's glass list) offers every data-step minutes (default 30) between data-min and
     data-max; typing narrows it ("93" -> 9:30 AM, 9:30 PM) and a typed time that is not on the list is offered first.
   - data-range-start="id" on an end field: its list starts at the start time and says how long each choice is
     ("11:00 AM, 1 h 30 min"); an end before the start is an error.
   - Not a time, or outside min and max, is an error on blur (data-msg-time, data-msg-range), shown by .s4-form or by the
     field itself. Fires input and change on the input and s4-change { value, minutes } on the field.
   No clock dial: typing and a short list are faster on every device. No script moves the cursor into it (0049). */
(function () {
  var S4 = window.S4;
  function hm(v) { var m = /^(\d{1,2}):(\d{2})/.exec(v || ''); return m ? +m[1] * 60 + +m[2] : null; }
  function iso(min) { return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0'); }
  function parse(t, f) {
    t = S4.util.digits(t || '');
    if (f) [21, 9].forEach(function (h, i) {   /* the language's own words for before and after noon */
      S4.util.intl(f, 'DateTimeFormat', { hour: 'numeric', hour12: true }).formatToParts(new Date(2000, 0, 1, h)).forEach(function (p) { if (p.type === 'dayPeriod' && t.indexOf(p.value) >= 0) t = t.replace(p.value, '') + (i ? 'am' : 'pm'); });
    });
    t = t.trim().toLowerCase().replace(/\s+/g, '');
    if (!t) return null;
    var ap = null, m = /([ap])\.?m?\.?$/.exec(t);
    if (m) { ap = m[1]; t = t.slice(0, m.index); }
    t = t.replace(/[.h]/g, ':');
    var h, mi;
    if (t.indexOf(':') >= 0) { var p = t.split(':'); h = p[0]; mi = p[1] || '0'; }
    else if (/^\d{1,2}$/.test(t)) { h = t; mi = '0'; }
    else if (/^\d{3,4}$/.test(t)) { h = t.slice(0, t.length - 2); mi = t.slice(-2); }
    else return NaN;
    if (!/^\d{1,2}$/.test(h) || !/^\d{1,2}$/.test(mi)) return NaN;
    h = +h; mi = +mi;
    if (mi > 59) return NaN;
    if (ap) { if (h < 1 || h > 12) return NaN; h = h % 12 + (ap === 'p' ? 12 : 0); }
    else if (h > 23) return NaN;
    return h * 60 + mi;
  }
  S4.timeField = {
    parse: parse,
    value: function (f) { return f._s4time ? f._s4time.get() : null; },
    set: function (f, v) { if (f._s4time) f._s4time.set(typeof v === 'number' ? v : hm(v), true); }
  };

  S4.register('time-field', '.s4-time-field', function (f) {
    var input = f.querySelector(':scope > input:not([type="hidden"])'); if (!input) return;
    var hidden = f.querySelector(':scope > input[type="hidden"]');
    var cycle = f.dataset.hourCycle, W = S4.util.words(f), read = function () { return parse(input.value, f); };
    var at;   /* the time the field holds, whoever set it (NaN: not a time) */
    var span = function (d) { var h = Math.floor(d / 60), m = d % 60; return W(!h ? '{m} min^time' : m ? '{h} h {m} min^time' : '{h} h^time', { h: h, m: m }); };
    var show = function (min) { return S4.util.intl(f, 'DateTimeFormat', { hour: 'numeric', minute: '2-digit', hour12: cycle ? cycle === '12' : undefined }).format(new Date(2000, 0, 1, Math.floor(min / 60), min % 60)); };
    var step = Math.max(5, +f.dataset.step || 30);
    var min = hm(f.dataset.min), max = hm(f.dataset.max);
    var startField = f.dataset.rangeStart ? document.getElementById(f.dataset.rangeStart) : null;
    if (startField && !startField.matches('.s4-time-field')) startField = startField.closest('.s4-time-field');
    var inForm = !!f.closest('form.s4-form');
    input.type = 'text';
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('inputmode', 'text');
    input.setAttribute('spellcheck', 'false');
    /* what the page or the app wrote: a time as people say it, or 14:30 */
    function take() {
      var v = read();
      if (typeof v !== 'number' || isNaN(v)) v = hm(input.value);
      if (v != null) S4.util.put(input, show(v));
      input._s4said = v == null ? '' : iso(v); if (hidden) hidden.value = input._s4said;
      sync();
    }
    take();

    var lb = S4.listbox(f, input, { autocomplete: 'list', minWidth: 200, onChoose: function (it) { set(it.minutes, true); lb.close(); } });
    var btn = S4.util.own(S4.util.el('button', 's4-icon-button s4-time-field-toggle')); btn.tabIndex = -1;
    W.to(btn, 'aria-label', 'Show Times'); btn.setAttribute('aria-controls', lb.list.id); btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span class="s4-icon" aria-hidden="true"></span>'; S4.icon.set(btn.firstChild, 'schedule');
    input.after(btn);
    f.addEventListener('s4-open', function (e) { if (e.target === f) btn.setAttribute('aria-expanded', 'true'); });
    f.addEventListener('s4-close', function (e) { if (e.target === f) btn.setAttribute('aria-expanded', 'false'); });

    function start() { return startField && startField._s4time ? startField._s4time.get() : null; }
    function bounds() { var lo = min != null ? min : 0, hi = max != null ? max : 24 * 60 - 1, s = start(); if (s != null) lo = Math.max(lo, s + step); return [lo, hi]; }
    function message(v) {
      if (v === null) return '';
      if (isNaN(v)) return input.dataset.msgTime || W('Enter a time like {time}.', { time: show(9 * 60 + 30) });
      var s = start();
      if (s != null && v <= s) return input.dataset.msgRange || W('End after the start, {time}.', { time: show(s) });
      if ((min != null && v < min) || (max != null && v > max)) return input.dataset.msgRange || W('Choose a time from {from} to {to}.', { from: show(min != null ? min : 0), to: show(max != null ? max : 1439) });
      return '';
    }
    function sync() {
      var v = at = read();
      input.setCustomValidity(message(v));
      if (!inForm && f.hasAttribute('data-error') && input.validity.valid) f.removeAttribute('data-error');
    }
    function set(v, events) {
      var before = input.value;
      S4.util.put(input, v == null ? '' : show(v));
      if (hidden) hidden.value = v == null ? '' : iso(v);
      sync();
      if (events && (input.value !== before || events === 'force')) {
        f._s4quiet = true;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        if (events !== 'typed') input.dispatchEvent(new Event('change', { bubbles: true }));
        f._s4quiet = false;
      }
    }
    f._s4tell = function () { var v = f._s4time.get(); return { value: v == null ? '' : iso(v), minutes: v }; };   /* s4-change, with every change of the input (core.js) */
    f._s4time = { get: function () { var v = read(); return typeof v === 'number' && !isNaN(v) ? v : null; }, set: set };

    function options(q) {
      var b = bounds(), s = start(), out = [];
      for (var t = Math.ceil(b[0] / step) * step; t <= b[1]; t += step) out.push(t);
      var digits = S4.util.digits(q || '').toLowerCase().replace(/[^0-9apm]/g, '');
      var typed = parse(q, f);
      if (digits) {
        out = out.filter(function (t) { var l = S4.util.digits(show(t)).toLowerCase().replace(/[^0-9apm]/g, ''); var l24 = iso(t).replace(':', ''); return l.indexOf(digits) === 0 || l24.indexOf(digits) === 0 || l24.replace(/^0/, '').indexOf(digits) === 0; });
        if (typeof typed === 'number' && !isNaN(typed) && out.indexOf(typed) < 0 && !message(typed)) out.unshift(typed);
      }
      return out.map(function (t) { return { value: iso(t), label: show(t), minutes: t, supporting: s != null ? span(t - s) : '' }; });
    }
    function open(all) {
      var res = options(all ? '' : input.value);
      lb.render(res, '', function (it) { return it.minutes === f._s4time.get(); });
      if (!res.length) lb.state('empty', W('No times match. Type a time like {time}.', { time: show(9 * 60 + 30) })); else lb.state(null);
      lb.open();
      /* start at the chosen time (or the nearest), not at midnight */
      var cur = f._s4time.get(), idx = -1;
      if (cur != null) { var best = Infinity; res.forEach(function (it, i) { var d = Math.abs(it.minutes - cur); if (d < best) { best = d; idx = i; } }); }
      if (all && idx >= 0) { var o = lb.list.querySelectorAll('[role="option"]')[idx]; if (o) lb.pop.scrollTop = o.offsetTop - lb.pop.clientHeight / 2 + o.offsetHeight / 2; }
      return idx;
    }
    input.addEventListener('input', function () { if (f._s4quiet) return; sync(); if (input.value.trim()) open(false); else lb.close(); });
    input.addEventListener('keydown', function (e) {
      var isOpen = lb.isOpen();
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!isOpen) { var i = open(!input.value.trim() || f._s4time.get() != null); if (i >= 0) lb.setActive(i); else lb.move(e.key === 'ArrowDown' ? 1 : -1); }
        else lb.move(e.key === 'ArrowDown' ? 1 : -1);
      } else if (e.key === 'Enter') {
        if (isOpen && lb.current()) { e.preventDefault(); set(lb.current().minutes, true); lb.close(); }
        else { var v = read(); if (typeof v === 'number' && !isNaN(v) && !message(v)) { e.preventDefault(); set(v, 'force'); lb.close(); } }
      } else if (e.key === 'Escape') { if (isOpen) { e.preventDefault(); e.stopPropagation(); lb.close(); } }
      else if (e.key === 'Tab') { if (isOpen) lb.close(); }
    });
    input.addEventListener('click', function () { if (!lb.isOpen() && !input.readOnly) open(true); });
    /* the browser's own change (leaving the field): what was typed is written as a time here, before anyone hears of it */
    input.addEventListener('change', function () { var v = read(); if (typeof v === 'number' && !isNaN(v) && !message(v)) set(v, 'typed'); });
    input.addEventListener('blur', function () {
      setTimeout(function () { var a = document.activeElement; if (a !== input && !f.contains(a) && !lb.pop.contains(a)) lb.close(); }, 0);   /* focus on Show Times keeps the list it opened */
      sync();
      if (!inForm && input.value && !input.validity.valid) f.setAttribute('data-error', input.validationMessage);
    });
    var wasOpen = false;
    btn.addEventListener('pointerdown', function () { wasOpen = lb.isOpen(); });
    btn.addEventListener('click', function (e) { var o = e.detail ? wasOpen : lb.isOpen(); if (o) lb.close(); else open(true); });
    if (startField) S4.util.live(f, function (signal) { startField.addEventListener('s4-change', function () { sync(); if (inForm || f.hasAttribute('data-error')) { if (input.value && !input.validity.valid) f.setAttribute('data-error', input.validationMessage); else f.removeAttribute('data-error'); } }, { signal: signal }); });
    new MutationObserver(function () { btn.disabled = input.disabled || input.readOnly; }).observe(input, { attributes: true, attributeFilter: ['disabled', 'readonly'] });
    btn.disabled = input.disabled || input.readOnly;
    S4.util.follow(input, take);
    /* another language: the same time as it writes it; half a time a person typed stays */
    S4.util.words(f, function () { if (at || at === 0) S4.util.put(input, show(at)); sync(); });
  });
})();
