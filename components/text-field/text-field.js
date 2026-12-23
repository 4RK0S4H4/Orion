/* Text field behaviour.
   - adds placeholder=" " (an empty placeholder) to text controls
   - selects get a chevron; clicking anywhere in the field focuses the control (and opens a select's picker)
   - textareas grow with their content
   - data-counter shows "length / maxlength" under the field
   - links the supporting text with aria-describedby; data-error="Message" sets aria-invalid on the control and shows
     the message in place of the helper text (removing data-error restores it). */
S4.register('text-field', function (scope) {
  var uid = 0;
  S4.util.all(scope, '.s4-text-field').forEach(function (f) {
    if (!S4.util.once(f, 'textField')) return;
    var c = f.querySelector(':scope > input, :scope > select, :scope > textarea');
    if (!c) return;
    var label = f.querySelector(':scope > label');
    var isSelect = c.tagName === 'SELECT', isArea = c.tagName === 'TEXTAREA';
    if (!isSelect && !c.hasAttribute('placeholder')) c.setAttribute('placeholder', ' ');

    /* select chevron */
    if (isSelect && !f.querySelector(':scope > select ~ .s4-icon, :scope > select ~ .s4-icon-button')) {
      var ch = document.createElement('span'); ch.className = 's4-icon s4-text-field-chevron'; ch.dataset.icon = 'chevron-down';
      c.after(ch); S4.icon.set(ch, 'chevron-down');
    }

    /* a search field: the browser's own × is gone (text-field.css), so Orion's clear button takes its place while there is
       text; it empties the field, says so with an input event and puts the cursor back, as the search bar's does (decision 0127) */
    if (c.type === 'search' && !f.querySelector(':scope > input ~ .s4-icon-button')) {
      var x = document.createElement('button'); x.type = 'button'; x.className = 's4-icon-button'; x.setAttribute('aria-label', 'Clear'); x.setAttribute('data-s4-clear', ''); x.hidden = !c.value;
      var xi = document.createElement('span'); xi.className = 's4-icon'; x.appendChild(xi); S4.icon.set(xi, 'close'); c.after(x);
      c.addEventListener('input', function () { x.hidden = !c.value; });
      x.addEventListener('click', function () { c.value = ''; x.hidden = true; c.dispatchEvent(new Event('input', { bubbles: true })); c.focus(); });
    }

    /* a select opens the glass menu instead of the browser's list */
    var trigger = null;
    if (isSelect && S4.menu) {
      var menu = document.createElement('div'); menu.className = 's4-menu'; menu.setAttribute('role', 'listbox'); menu.dataset.fieldMenu = '';
      menu.id = 's4-select-' + Math.random().toString(36).slice(2, 8);
      trigger = document.createElement('button'); trigger.type = 'button'; trigger._s4field = f; trigger.className = 's4-text-field-select';
      trigger.setAttribute('aria-haspopup', 'listbox'); trigger.setAttribute('aria-expanded', 'false');
      trigger.id = (c.id || menu.id) + '-button';
      if (label) { label.htmlFor = trigger.id; }
      c.setAttribute('data-s4-native', ''); c.tabIndex = -1; c.setAttribute('aria-hidden', 'true');
      c.before(trigger);
      var build = function () {
        menu.innerHTML = '';
        [].forEach.call(c.options, function (o) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 's4-menu-item'; b.setAttribute('role', 'menuitemradio');
          b.setAttribute('aria-checked', o.selected); b.dataset.value = o.value; b.textContent = o.textContent;
          if (o.disabled) b.disabled = true;
          menu.appendChild(b);
        });
        var sel = c.options[c.selectedIndex]; S4.transition.swap(trigger, sel ? sel.textContent : '');   /* the chosen option cross-fades in (decision 0093) */
        trigger.setAttribute('aria-label', (label ? label.textContent + ': ' : '') + trigger.textContent);
      };
      build();
      document.body.appendChild(menu);
      S4.init && S4.init(menu);
      trigger.addEventListener('click', function () {
        if (c.disabled) return;
        build();   /* the picker always shows the select as it is now */
        var d = devicePixelRatio || 1;   /* at least the field's width, to a whole device pixel (its edge stays crisp, round 141); core's S4.position hangs it from the field */
        menu.style.minWidth = Math.ceil(f.getBoundingClientRect().width * d - 0.01) / d + 'px';
        menu.hasAttribute('data-open') || menu.matches(':popover-open') ? S4.menu.close(menu) : S4.menu.open(menu, trigger);
      });
      /* the select-only combobox keys (decision 0076): Down, Up and Alt+Down open the list on the chosen option; Home, End and a letter
         open it and hand the key to the list, which moves to the first, last or matching option */
      trigger.addEventListener('keydown', function (e) {
        var k = e.key;
        if (c.disabled || e.ctrlKey || e.metaKey || (e.altKey && k !== 'ArrowDown') || !/^(Arrow(Down|Up)|Home|End|\S)$/.test(k)) return;
        e.preventDefault(); trigger.click();
        if (k[1] !== 'r' && document.activeElement !== trigger) document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      });
      menu.addEventListener('s4-select', function (e) {
        c.value = e.detail.item.dataset.value; build();
        c.dispatchEvent(new Event('input', { bubbles: true })); c.dispatchEvent(new Event('change', { bubbles: true }));
        trigger.focus();
      });
      menu.addEventListener('s4-close', function () { trigger.setAttribute('aria-expanded', 'false'); });
      c.addEventListener('change', build);
      /* a select changed from script redraws its picker and its button (decision 0060): options added, removed or
         disabled, and value or selectedIndex set as properties (which fire no event) */
      new MutationObserver(build).observe(c, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['disabled', 'selected', 'label'] });
      ['value', 'selectedIndex'].forEach(function (k) {
        var d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, k);
        if (d && d.set) Object.defineProperty(c, k, { configurable: true, get: function () { return d.get.call(c); }, set: function (v) { d.set.call(c, v); build(); } });
      });
    }

    /* the whole container is the hit area */
    f.addEventListener('click', function (e) {
      if (c.disabled || e.target === c || e.target === trigger || e.target.closest('button, a, .s4-text-field-supporting, .s4-text-field-counter')) return;
      if (trigger) { trigger.click(); return; }
      c.focus();
      if (isSelect && c.showPicker) { try { c.showPicker(); } catch (err) {} }
    });

    /* textarea auto height */
    if (isArea) {
      var grow = function () { c.style.height = 'auto'; c.style.height = c.scrollHeight + 'px'; };
      c.addEventListener('input', grow);
      requestAnimationFrame(grow);
    }

    /* supporting text + aria-describedby */
    var sup = f.querySelector(':scope > .s4-text-field-supporting');
    var describe = function (el) {
      if (!el.id) el.id = 's4-tf-' + (++uid) + '-' + Math.random().toString(36).slice(2, 6);
      var ids = (c.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
      if (ids.indexOf(el.id) < 0) { ids.push(el.id); c.setAttribute('aria-describedby', ids.join(' ')); }
    };
    if (sup) describe(sup);

    /* counter */
    if (f.hasAttribute('data-counter')) {
      var ct = document.createElement('span'); ct.className = 's4-text-field-counter'; ct.setAttribute('aria-hidden', 'true');
      f.appendChild(ct);
      var count = function () { var max = c.getAttribute('maxlength'); ct.textContent = c.value.length + (max ? ' / ' + max : ''); };
      c.addEventListener('input', count); count();
    }

    /* error message */
    var helper = sup ? sup.textContent : '';
    var syncError = function () {
      var msg = f.getAttribute('data-error');
      if (msg === null) {
        if (f.dataset.s4ErrorSet) { c.removeAttribute('aria-invalid'); delete f.dataset.s4ErrorSet; }
        if (sup && sup.textContent !== helper) sup.textContent = helper;
        return;
      }
      if (c.getAttribute('aria-invalid') !== 'true') { c.setAttribute('aria-invalid', 'true'); f.dataset.s4ErrorSet = '1'; }
      if (msg) {
        if (!sup) { sup = document.createElement('div'); sup.className = 's4-text-field-supporting'; f.appendChild(sup); describe(sup); }
        sup.textContent = msg;
      }
    };
    requestAnimationFrame(function () { requestAnimationFrame(function () { f.setAttribute('data-ready', ''); }); });
    new MutationObserver(syncError).observe(f, { attributes: true, attributeFilter: ['data-error'] });
    syncError();
  });
});
