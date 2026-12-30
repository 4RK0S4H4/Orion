/* Command palette (decision 0051): search everything and run any action from one box. The desktop counterpart of the
   navigation bar; on a phone it is a full-width panel.
   - Opens with mod+K anywhere, or from any [data-palette] button. No markup needed: the palette builds itself.
   - Commands come from three places, in this order:
       S4.commands (components/commands/): every command the app registered, unless palette: false; the same list
       feeds the menu bar, menus and shortcuts. S4.palette.register([...]) adds to it (the older name).
       [data-command="Label"] on any button or link                                        runs by clicking it (its data-shortcut is shown)
       the app's navigation                                                                 "Go to Inbox", one per destination
                                                                                            (left out when a command of that name opens it)
     plus "Switch to Dark Mode" / "Light Mode" unless S4.palette.theme = false.
   - The app's own things (orders, people, files) come from a source, also when the answer takes a while (decision 0146):
       S4.palette.source({ id: 'orders', group: 'Orders', find: function (query, signal) { return fetch(…, { signal: signal }).then(…); } })
     find returns a list, or a promise of one, of { id, label, detail, icon, keywords, run }. min (1): letters before it is asked; limit (8): how
     many show; wait (120): ms without typing before it is asked, 0 for a list the app
     already has; run(item): for items without their own. They stand under the
     commands, in the order the sources were added. What is on screen stays while an answer is on its way, but only what still matches;
     an answer to older words is dropped (its signal aborts); rows keep their element and the picked row stays picked.
     S4.palette.source({ id: 'orders', find: null }) takes one away.
   - Type to filter (every word must match), Arrow keys move (Home, End, PageUp and PageDown too, when the box is empty or the
     focus is on the list), Enter runs, Escape closes; clearing the box (Escape, the cross) shows every command again.
   - S4.palette.open() / close(). Fires s4-open and s4-close on the dialog and s4-command { command } on document.
   Focus (decisions 0049, 0067, 0087): opened with the person's own shortcut (mod+K) or their own click or tap on a search
   button ([data-palette]: the search icon in the bar), the cursor is in the box, on a phone too, so they type at once
   instead of tapping twice. S4.palette.open() from a script (anything else) leaves the cursor where it was; the first key
   pressed goes into the box anyway.
   Motion: Pop. */
(function () {
  var S4 = window.S4, esc = S4.commands._esc, dlg, input, list, empty, shown = [], active = -1, sources = [], rowOf = new Map(), n = 0, W = S4.util.words();
  function text(el) { return (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim(); }
  function iconOf(el) { var i = el.querySelector('.s4-icon[data-icon]'); return i ? i.dataset.icon : ''; }
  function build() {
    if (dlg) return;
    dlg = S4.util.el('dialog', 's4-dialog s4-palette'); W.to(dlg, 'aria-label', 'Command palette');
    dlg.innerHTML = '<div class="s4-search s4-palette-search" role="search"><span class="s4-icon" data-icon="search"></span>' +
      '<input class="s4-search-input" type="search" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="s4-palette-list"></div>' +
      '<ul class="s4-list s4-palette-list" id="s4-palette-list" role="listbox"></ul>' +
      '<p class="s4-palette-empty s4-body-medium" role="status" hidden></p>';
    document.body.appendChild(dlg);
    input = dlg.querySelector('input'); list = dlg.querySelector('ul'); empty = dlg.querySelector('.s4-palette-empty');
    W.to(input, 'placeholder', 'Search or Run a Command'); W.to(input, 'aria-label', 'Search or run a command'); W.to(list, 'aria-label', 'Commands');
    input.addEventListener('input', ask);
    input.addEventListener('search', ask);   /* the field's own clear (Escape, the cross) fires no input event: the list follows the box (decision 0076) */
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      /* the first Escape clears the box and the list with it (the search field may have cleared the box already and said so by consuming the key); the next one closes */
      else if (e.key === 'Escape' && (input.value || e.defaultPrevented)) { e.preventDefault(); input.value = ''; ask(); }
      else if (e.key === 'PageDown' || e.key === 'PageUp') { e.preventDefault(); if (shown[0]) mark(Math.max(0, Math.min(shown.length - 1, active + (e.key === 'PageDown' ? 8 : -8)))); }
      else if ((e.key === 'Home' || e.key === 'End') && (document.activeElement !== input || !input.value)) { e.preventDefault(); if (shown[0]) mark(e.key === 'Home' ? 0 : shown.length - 1); }   /* in a typed query they move the caret */
      else if (e.key === 'Enter') {
        e.preventDefault();
        if (shown[active]) run(shown[active]);
        else { input.setAttribute('aria-invalid', 'true'); S4.util.say(empty.textContent); }   /* nothing to run: say so again, stay open */
      }
      else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && document.activeElement !== input) input.focus({ preventScroll: true });   /* your own key press starts the typing */
    });
    var on = function (type, fn) { list.addEventListener(type, function (e) { var li = e.target.closest('[data-i]'); if (li) fn(+li.dataset.i); }); };
    on('click', function (i) { run(shown[i]); }); on('pointermove', function (i) { if (i !== active) mark(i, false); });
    dlg.addEventListener('s4-close', function () { input.value = ''; sources.forEach(stop); });
  }
  /* everything that can be run right now */
  function commands() {
    var out = S4.commands.list().filter(function (c) { return c.palette !== false && c.label && S4.commands.enabled(c.id); }).map(function (c) {
      var label = c.type && c.paletteLabel ? (typeof c.paletteLabel === 'function' ? c.paletteLabel() : c.paletteLabel) : c.label;
      return { id: c.id, label: label, group: c.group || W('Commands'), icon: c.icon || '', shortcut: c.shortcut || '', keywords: c.keywords || '', registered: true };
    });
    document.querySelectorAll('[data-command]').forEach(function (el) {
      if (el.disabled || el.closest('.s4-palette')) return;
      out.push({ label: el.dataset.command || text(el), group: el.dataset.commandGroup || W('Actions'), icon: iconOf(el), shortcut: el.dataset.shortcut || '', keywords: el.dataset.commandKeywords || '', el: el });
    });
    var nav = document.querySelector('.s4-app .s4-nav-rail, .s4-app .s4-nav-bar');
    /* one row per thing: a destination that a command already opens ("Settings", mod+comma) is not listed twice */
    var have = {}; out.forEach(function (c) { have[c.label.toLowerCase()] = true; });
    if (nav) nav.querySelectorAll('.s4-nav-item').forEach(function (a) {
      var name = text(a.querySelector('.s4-nav-label') || a);
      var go = W('Go to {name}', { name: name });
      if (have[name.toLowerCase()] || have[go.toLowerCase()]) return;
      out.push({ label: go, group: W('Go To'), icon: iconOf(a), el: a });
    });
    if (S4.palette.theme !== false) {
      var now = (S4.theme() || {}).mode, dark = now === 'dark' || (now !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
      out.push({ label: W(dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'), group: W('Appearance'), icon: dark ? 'light-mode' : 'dark-mode', keywords: W('theme appearance^keywords'), run: function () { S4.theme({ mode: dark ? 'light' : 'dark' }); } });
    }
    return out;
  }
  function wordsOf(q) { return q.toLowerCase().split(/\s+/).filter(Boolean); }
  function matches(c, words) { var hay = [c.label, c.group, c.keywords, c.detail].join(' ').toLowerCase(); return words.every(function (w) { return hay.indexOf(w) >= 0; }); }
  /* ---------- the app's own results ---------- */
  function busy() { return sources.some(function (s) { return s.busy; }); }
  function stop(s) { clearTimeout(s.timer); if (s.ctl) s.ctl.abort(); s.busy = s.late = s.failed = false; s.items = []; }
  function ask() {
    var q = input.value.trim(), words = wordsOf(q);
    sources.forEach(function (s) {
      var kept = s.items.filter(function (c) { return words.length && matches(c, words); });
      stop(s); if (q.length < s.min) return;
      s.items = kept; s.busy = true; var no = (s.ctl = new AbortController()).signal;
      s.timer = setTimeout(function () { s.late = true; render(true); }, s.wait + 400);
      var done = function (items, e) {
        if (no.aborted) return;   /* an answer to older words */
        stop(s); s.items = (items || []).slice(0, s.limit); if (e) { s.failed = true; console.error(e); }
        render(true); if (shown[0] && !busy()) S4.util.say(W(['{n} result', '{n} results'], { n: shown.length }));
      };
      new Promise(function (ok) { if (q && s.wait) setTimeout(ok, s.wait); else ok(); }).then(function () { if (!no.aborted) return s.find(q, no); }).then(done, function (e) { done(0, e || 1); });
    });
    render();
  }
  function render(late) {
    var words = wordsOf(input.value), first = function (c) { return c.label.toLowerCase().startsWith(words[0]); }, was = late && shown[active] && shown[active].key, slow;
    shown = commands().filter(function (c) { return matches(c, words); });
    if (words.length) shown.sort(function (a, b) { return first(b) - first(a); });
    shown.forEach(function (c) { c.key = 'c' + (c.id || c.group + c.label); c.group = words.length ? '' : c.group; });
    sources.forEach(function (s) {
      s.items.forEach(function (c) { shown.push(Object.assign({}, c, { key: s.id + '\n' + (c.id || c.label), group: s.group, run: function () { (c.run || s.run)(c); } })); });
      if (s.failed) shown.push({ key: s.id + '\nfailed', group: s.group, label: W('Try Again'), detail: W('Couldn’t look in {name}', { name: s.group }), icon: 'refresh', stay: true });
      slow = slow || s.late;
    });
    var next = new Map(), at = list.firstChild, group, drop = function () { var x = at; at = x.nextSibling; x.remove(); }, put = function (key, html, head) {
      while (next.has(key)) key += ' ';
      var li = rowOf.get(key);   /* the same thing reading the same keeps its element: nothing flickers and a click lands on what was under it */
      if (!li || li._s4html !== html) { li = document.createElement('li'); if (head) li.className = 's4-list-subheader'; li.setAttribute('role', 'none'); li.innerHTML = li._s4html = html; }
      if (li.parentNode) while (at !== li) drop();
      next.set(key, li); if (li === at) at = at.nextSibling; else list.insertBefore(li, at);
      return li;
    };
    shown.forEach(function (c, i) {
      if (c.group && c.group !== group) put('g' + c.group, esc(c.group), true);
      group = c.group;
      var o = put(c.key, '<div class="s4-list-item" role="option" aria-selected="false">' +
        (c.icon ? '<span class="s4-icon" data-icon="' + esc(c.icon) + '"></span>' : '<span class="s4-palette-noicon"></span>') +
        '<span class="s4-list-content"><span class="s4-list-headline">' + esc(c.label) + '</span>' + (c.detail ? '<span class="s4-list-supporting">' + esc(c.detail) + '</span>' : '') + '</span>' +
        (c.shortcut ? '<span class="s4-list-trailing"><kbd class="s4-kbd">' + esc(S4.desktop.format(c.shortcut)) + '</kbd></span>' : '') + '</div>').firstChild;
      o.dataset.i = i; if (!o.id) o.id = 's4-palette-o' + n++;
    });
    if (slow) put('looking', esc(W('Looking…')), true);
    while (at) drop(); rowOf = next;
    empty.hidden = !(list.hidden = !next.size); empty.textContent = W(busy() ? 'Looking…' : 'No matches. Try another word.'); input.removeAttribute('aria-invalid');
    S4.init(list);
    mark(Math.max(0, shown.findIndex(function (c) { return c.key === was; })), false, true);
  }
  function mark(i, scroll, still) {
    active = i; var cur; list.toggleAttribute('data-s4-still', !!still);   /* typing is instant: the pick fades only when it is moved */
    list.querySelectorAll('[data-i]').forEach(function (o) { var on = +o.dataset.i === i; o.setAttribute('aria-selected', on); if (on) cur = o; });
    input.setAttribute('aria-activedescendant', cur ? cur.id : ''); if (cur && scroll !== false) cur.scrollIntoView({ block: 'nearest' });
  }
  function move(d) { if (shown[0]) mark((active + d + shown.length) % shown.length); }
  function run(c) {
    if (c.stay) return ask();
    if (dlg._s4closing) return;   /* Enter pressed twice runs it once */
    close().then(function () {
      if (!c.registered) S4.util.emit(document, 's4-command', { command: c });   /* registered commands announce themselves */
      if (c.registered) S4.commands.run(c.id, { source: 'palette' }); else if (c.run) c.run(); else if (c.el) c.el.click();
    });
  }
  function open(opts) {
    build(); if (dlg.open && !dlg._s4closing) return;
    ask();
    /* you opened it by typing, or by pressing its search button: the cursor goes into the box. Still in the click's own
       turn, so a phone brings its keyboard up (it only does for a focus inside the person's gesture) */
    S4.dialog.open(dlg, { from: opts && opts.from, focus: opts && (opts.keyboard || opts.search) && input });
  }
  function close() { return Promise.resolve(dlg && dlg.open && S4.dialog.close(dlg, '')); }
  S4.palette = {
    open: open, close: close, commands: commands,
    register: function (cmds) { return S4.commands.add(cmds || []); },
    source: function (s) { sources = sources.filter(function (x) { return x.id !== s.id || stop(x); }); if (s.find) sources.push(Object.assign({ min: 1, wait: 120, limit: 8, items: [] }, s)); if (dlg && dlg.open) ask(); },
    clear: function () { S4.commands.list().forEach(function (c) { S4.commands.remove(c.id); }); }
  };

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k' && S4.palette.shortcut !== false) {
      e.preventDefault();
      if (dlg && dlg.open && !dlg._s4closing) close(); else open({ keyboard: true });
    }
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-palette]');
    if (b) { e.preventDefault(); open({ from: b, search: e.isTrusted !== false }); }   /* the person's own click (decision 0087); a script's .click() is not */
  });
})();
