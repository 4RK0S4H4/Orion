/* Filters and saved views (round 0056): one pattern for narrowing a collection.
     <div class="s4-filter" id="f" data-for="#records" data-key="records" data-url>
       <div class="s4-filter-views" aria-label="Saved Views"></div>        named views (chips; filled by script)
       <div class="s4-filter-bar"> search, Add Filter, All Filters, Sort, View Options (see README) </div>
       <div class="s4-filter-active" aria-label="Active Filters"></div>    the filters in force, each removable, Clear All
       <p class="s4-filter-count"></p>                                       "1,204 of 5,000 records", announced politely
     </div>
     <dialog class="s4-side-sheet" data-modeless id="f-panel">… <div class="s4-filter-facets"></div> …</dialog>
   S4.filter(el, { facets, views, sorts, noun, nouns }) wires it to the S4.table named in data-for (or any target with
   { onChange }). Facets: { field, label, type: 'choice' | 'range' | 'tags', values?, format? }. State lives in the URL
   query (data-url): ?q=owl&family=Strigidae|Corvidae&year=1900..1950&sort=year:descending&view=on-loan, so a view can be
   linked; S4.pages keeps using the hash. Fires s4-change { state, count, total } on the element. */
(function () {
  var S4 = window.S4;
  var esc = S4.util.esc;
  var norm = S4.util.fold;
  var uid = 0;
  function copy(o) { return JSON.parse(JSON.stringify(o || {})); }
  function blank() { return { q: '', f: {}, sort: null }; }
  function same(a, b) { return JSON.stringify(clean(a)) === JSON.stringify(clean(b)); }
  function on(v) { return Array.isArray(v) ? v.length : v && (v.min != null || v.max != null); }   /* a filter in force */
  function clean(s) {
    var o = { q: s.q || '', f: {}, sort: s.sort || null };
    Object.keys(s.f || {}).sort().forEach(function (k) { var v = s.f[k]; if (on(v)) o.f[k] = Array.isArray(v) ? v.slice().sort() : v; });
    return o;
  }

  function Filter(el, opts) {
    var self = this;
    var W = this.W = S4.util.words(el);
    this.el = el; this.opts = opts || {}; el._s4filter = this;
    this.id = el.id || (el.id = 's4-filter-' + (++uid));
    this.target = this.opts.table || (el.dataset.for && S4.table(document.querySelector(el.dataset.for)));
    this.facets = this.opts.facets || [];
    this.key = el.dataset.key;
    /* what a row is called: noun and nouns, or nouns with every form the language has ({ one, few, many, other }) */
    this.nouns = this.opts.nouns && !this.opts.nouns.trim ? this.opts.nouns : this.opts.noun || this.opts.nouns ? { one: this.opts.noun || W('record'), other: this.opts.nouns || W('records') } : null;
    this.state = blank();
    this.builtin = (this.opts.views || []).map(function (v) { return { id: v.id, name: v.name, hidden: !!v.hidden, state: clean(Object.assign(blank(), v.state || {})), builtin: true }; });
    if (!this.builtin.length) this.builtin = [this.all = { id: 'all', name: W('All'), state: clean(blank()), builtin: true }];
    var saved = this.load();
    this.views = this.builtin.concat(saved.views || []);
    this.view = saved.view || this.views[0].id;
    this.parts();
    this.panelFacets();
    var fromUrl = this.readUrl();
    if (fromUrl) { this.state = fromUrl.state; this.view = fromUrl.view || (this.views.find(function (v) { return same(v.state, fromUrl.state); }) || {}).id || null; }
    else { var v = this.viewOf(this.view); this.state = copy(v ? v.state : blank()); }
    if (this.target && this.target.table) this.target.table.addEventListener('s4-change', function (e) {
      if (e.detail.type === 'sort' && !self.applying) { self.state.sort = e.detail.direction === 'none' ? null : { field: e.detail.field, dir: e.detail.direction }; self.drawn = true; self.after(); }   /* the table has drawn its new order: apply does not draw it again (issue 24) */
      if (e.detail.type === 'update' || e.detail.type === 'edit') self.counts();
      /* rows added, removed or put back by the app (decision 0076): the count line and the panel's counts follow the table */
      if (e.detail.type === 'view' && !self.applying) { self.counts(); self.announce(); }
    });
    this.apply();
    S4.util.words(el, function () { if (self.worded) self.reword(); self.worded = true; });
  }
  Filter.prototype = {
    $: function (sel) { return this.el.querySelector(sel); },
    load: function () { if (!this.key) return {}; try { return JSON.parse(localStorage.getItem('s4-filter:' + this.key) || '{}'); } catch (e) { return {}; } },
    save: function () { if (!this.key) return; try { localStorage.setItem('s4-filter:' + this.key, JSON.stringify({ views: this.views.filter(function (v) { return !v.builtin; }), view: this.view })); } catch (e) {} },
    viewOf: function (id) { return this.views.find(function (v) { return v.id === id; }); },
    facet: function (f) { return this.facets.find(function (x) { return x.field === f; }); },
    rows: function () { return this.target && this.target.rows || this.opts.rows || []; },

    /* a menu can outlive the filter it serves, or serve the next one: it is heard only while this one is in the page */
    hear: function (menu, fn) { S4.util.live(this.el, function (signal) { menu.addEventListener('s4-select', fn, { signal: signal }); }); },
    /* ---------- the parts in the markup ---------- */
    parts: function () {
      var self = this, el = this.el;
      this.viewsEl = this.$('.s4-filter-views');
      this.activeEl = this.$('.s4-filter-active');
      this.countEl = this.$('.s4-filter-count');
      if (this.countEl) { this.countEl.setAttribute('role', 'status'); this.countEl.setAttribute('aria-live', 'polite'); }
      this.search = this.$('.s4-filter-bar .s4-search input, .s4-filter-bar input[type="search"]');
      if (this.search) {
        this.search.closest('.s4-search').addEventListener('s4-change', function () { if (self.search.value !== self.state.q) { self.state.q = self.search.value; self.after(); } });
      }
      /* Add Filter: a menu of the facets; choosing one opens the panel at that facet */
      var opens = function (sel, a) { var b = self.$(sel); return b && document.getElementById(b.getAttribute(a || 'data-menu')); };   /* the menu (or panel) a button opens */
      this.addMenu = opens('[data-filter-add]');
      if (this.addMenu) {
        this.drawAdd();
        this.hear(this.addMenu, function (e) { self.openPanel(e.detail.value); });
      }
      this.panel = opens('[data-filter-panel]', 'data-sheet');
      /* Sort: one menu, a radio per sortable column and the direction */
      this.sortBtn = this.$('[data-filter-sort]');
      this.sortMenu = opens('[data-filter-sort]');
      if (this.sortMenu) this.hear(this.sortMenu, function (e) {
        var v = e.detail.value, cur = self.state.sort || {};
        if (v === 'ascending' || v === 'descending') self.state.sort = { field: cur.field || (self.sorts()[0] || {}).field, dir: v };
        else if (v === 'none') self.state.sort = null;
        else self.state.sort = { field: v, dir: cur.dir || (self.sorts().find(function (s) { return s.field === v; }) || {}).dir || 'ascending' };
        self.after();
      });
      /* View Options: save, update, rename, delete */
      this.viewBtn = this.$('[data-filter-views]');
      this.viewMenu = opens('[data-filter-views]');
      if (this.viewMenu) {
        this.hear(this.viewMenu, function (e) { self.viewAction(e.detail.value); });
        this.viewBtn.addEventListener('click', function () { self.fillViewMenu(); }, true);
      }
      if (this.viewsEl) {
        this.viewsEl.classList.add('s4-chip-set'); this.viewsEl.setAttribute('role', 'group');
        if (this.views[0].hidden) { this.viewsEl.dataset.select = 'single'; this.viewsEl.dataset.clearable = ''; }   /* a first view with hidden: true has no chip: none pressed is everything (decision 0070) */
        this.viewsEl.addEventListener('click', function (e) { var c = e.target.closest('.s4-chip[data-view]'); if (!c) return; self.viewsWere = 0; self.useView(c.getAttribute('aria-pressed') === 'false' && self.views[0].hidden ? self.views[0].id : c.dataset.view); });   /* chip.js has toggled it first: an unpressed chip means the quiet first view (everything) */
      }
      if (this.activeEl) {
        this.activeEl.classList.add('s4-chip-set'); this.activeEl.setAttribute('role', 'group');
        /* chip.js asks before it removes a chip (s4-remove): we take the filter away and draw the chips again */
        this.activeEl.addEventListener('s4-remove', function (e) {
          var r = e.detail.chip.querySelector('.s4-chip-remove'); if (!r) return;
          e.preventDefault();
          if (r.dataset.field === '__q') { self.state.q = ''; self.after(); var n = self.activeEl.querySelector('.s4-chip-remove, [data-filter-clear]') || self.$('[data-filter-add]'); if (n) n.focus(); return; }
          self.drop(r.dataset.field, r.dataset.value, r);
        });
      }
      el.addEventListener('click', function (e) { if (e.target.closest('[data-filter-clear]')) self.clear(); });
    },
    drawAdd: function () {
      if (!this.addMenu) return;
      this.addMenu.innerHTML = '<div class="s4-menu-label">' + esc(this.W('Filter By')) + '</div>' + this.facets.map(function (f) { return '<button class="s4-menu-item" type="button" value="' + esc(f.field) + '">' + (f.icon ? '<span class="s4-icon" data-icon="' + f.icon + '"></span>' : '') + esc(f.label) + '</button>'; }).join('');
      S4.init(this.addMenu);
    },
    /* the language, or a word, changed: what is written here is written again, what a person typed stays */
    reword: function () {
      var self = this;
      if (this.all) this.all.name = this.W('All');
      this.drawAdd(); this.nameFacets(); this.chips(); this.drawViews(); this.drawSort(); this.counts(); this.syncPanel(); this.announce();
    },
    nameFacets: function () {
      var self = this, W = this.W;
      if (this.facetsEl) this.facets.forEach(function (f) {
        var sec = self.facetsEl.querySelector('[data-facet="' + f.field + '"]'), l = sec && sec.querySelectorAll('label');
        if (!sec) return;
        sec.querySelector('.s4-filter-facet-title').textContent = f.label;
        if (f.type === 'range') { l[0].textContent = W('From'); l[1].textContent = W('To'); }
        else if (f.type === 'tags') { l[0].textContent = f.placeholder || W('Any {name}', { name: f.label }); sec.querySelector('.s4-tag-input').dataset.noun = f.noun || W.low(f.label); }
      });
    },
    sorts: function () {
      if (this.opts.sorts) return this.opts.sorts;
      var t = this.target && this.target.c; if (!t) return [];
      return t.cols.filter(function (c) { return c.th.hasAttribute('aria-sort'); }).map(function (c) { return { field: c.field, label: c.label }; });
    },
    /* ---------- the panel: every facet, with counts ---------- */
    panelFacets: function () {
      var self = this, host = this.panel && this.panel.querySelector('.s4-filter-facets'); if (!host) return;
      this.facetsEl = host;
      host.innerHTML = this.facets.map(function (f) {
        var id = self.id + '-' + f.field;
        var head = '<h3 class="s4-filter-facet-title" id="' + id + '-h">' + esc(f.label) + '</h3>';
        if (f.type === 'range') {
          return '<section class="s4-filter-facet" data-facet="' + esc(f.field) + '" aria-labelledby="' + id + '-h">' + head + '<div class="s4-filter-range">' +
            ['min', 'max'].map(function (b) { return '<div class="s4-text-field s4-number-field"><label for="' + id + '-' + b + '"></label><input id="' + id + '-' + b + '" data-bound="' + b + '"' + (f.min != null ? ' data-min="' + f.min + '"' : '') + (f.max != null ? ' data-max="' + f.max + '"' : '') + (f.step ? ' data-step="' + f.step + '"' : '') + (f.grouping === false ? ' data-no-grouping' : '') + '></div>'; }).join('') + '</div></section>';
        }
        if (f.type === 'tags') {
          var opts = self.values(f).map(function (v) { return '<option>' + esc(v) + '</option>'; }).join('');
          return '<section class="s4-filter-facet" data-facet="' + esc(f.field) + '" aria-labelledby="' + id + '-h">' + head + '<div class="s4-text-field s4-tag-input" data-noun="' + esc(f.noun || self.W.low(f.label)) + '"><label for="' + id + '-t"></label><div class="s4-tag-input-row"><input id="' + id + '-t"></div><template>' + opts + '</template></div></section>';
        }
        return '<section class="s4-filter-facet" data-facet="' + esc(f.field) + '" aria-labelledby="' + id + '-h">' + head + '<ul class="s4-list s4-filter-options" aria-labelledby="' + id + '-h"></ul></section>';
      }).join('');
      this.nameFacets();
      S4.init(host);
      host.addEventListener('change', function (e) {
        var box = e.target, sec = box.closest('[data-facet]'); if (!sec) return;
        var f = self.facet(sec.dataset.facet);
        if (f.type === 'choice' || !f.type) {
          if (!box.matches('input[type="checkbox"]')) return;
          var list = (self.state.f[f.field] || []).slice(), at = list.indexOf(box.value);
          if (box.checked && at < 0) list.push(box.value); if (!box.checked && at >= 0) list.splice(at, 1);
          self.state.f[f.field] = list; self.after();
        }
      });
      host.addEventListener('s4-change', function (e) {
        var sec = e.target.closest('[data-facet]'); if (!sec) return;
        var f = self.facet(sec.dataset.facet);
        if (f.type === 'tags' && e.detail && e.detail.values) { if (self.syncing) return; self.state.f[f.field] = e.detail.values.slice(); self.after(); }
        if (f.type === 'range') {
          var num = function (b) { var inp = sec.querySelector('[data-bound="' + b + '"]'), v = S4.util.number(inp, inp.value); return isNaN(v) ? null : v; };
          self.state.f[f.field] = { min: num('min'), max: num('max') }; self.after();
        }
      });
    },
    values: function (f) {
      if (f.values) return f.values;
      var seen = {}, out = [];
      this.rows().forEach(function (r) { var v = r[f.field]; if (v != null && v !== '' && !seen[v]) { seen[v] = 1; out.push(String(v)); } });
      return out.sort(S4.util.intl(this.el, 'Collator', { numeric: true }).compare);
    },
    openPanel: function (field) {
      if (!this.panel) return;
      if (!this.panel.open) S4.sheet.open(this.panel, this.$('[data-filter-panel]'));
      var sec = field && this.panel.querySelector('[data-facet="' + field + '"]');
      if (sec) { sec.scrollIntoView({ block: 'nearest' }); sec.dataset.flash = ''; setTimeout(function () { sec.removeAttribute('data-flash'); }, 1200); }
    },
    /* ---------- applying ---------- */
    test: function (r, skip) {
      var f = this.state.f;
      for (var k in f) {
        if (k === skip) continue;
        var v = f[k], x = r[k];
        if (Array.isArray(v)) { if (v.length && v.indexOf(String(x)) < 0) return false; }
        else if (v) { if (v.min != null && !(x >= v.min)) return false; if (v.max != null && !(x <= v.max)) return false; }
      }
      return true;
    },
    matchesQ: function (r) {
      var q = norm(this.state.q); if (!q) return true;
      var fs = this.opts.searchFields || (this.target ? this.target.fields().map(function (c) { return c.field; }) : Object.keys(r));
      if (S4.tableHay) return S4.tableHay(r, fs).indexOf(q) >= 0;   /* the table's kept text (issue 24) */
      for (var i = 0; i < fs.length; i++) if (norm(r[fs[i]]).indexOf(q) >= 0) return true;
      return false;
    },
    apply: function () {
      var self = this, t = this.target, sees = function (el) { return el && el.getClientRects().length; };
      this.sees = sees(this.countEl); this.badge = this.$('[data-filter-panel] .s4-badge'); this.saw = sees(this.badge);   /* asked before anything is written: asked in between, the whole page is laid out once more */
      this.applying = true;
      if (t && t.filter) {
        t.pred = Object.values(this.state.f).some(on) ? function (r) { return self.test(r); } : null;
        t.query = norm(this.state.q); t.searchFields = this.opts.searchFields || null;
        if (this.drawn) this.drawn = false;
        else if (this.state.sort) t.sort(this.state.sort.field, this.state.sort.dir);
        else t.sort(null);
      }
      this.applying = false;
      if (this.opts.onChange) this.opts.onChange(this.state);
      this.applying = true;   /* the table draws as it is read below: its counts are written once, here */
      if (this.search && this.search.value !== this.state.q) { this.search.value = this.state.q; var clr = this.search.parentNode.querySelector('.s4-search-clear'); if (clr) clr.hidden = !this.state.q; }
      this.chips(); this.drawViews(); this.drawSort(); this.counts(); this.syncPanel();
      if (this.el.hasAttribute('data-url')) this.writeUrl();
      this.announce(); this.applying = false;
      S4.util.emit(this.el, 's4-change', { value: copy(this.state), state: copy(this.state), count: t ? t.view.length : null, total: t ? t.rows.length : null, view: this.view });
    },
    /* after a change made here: the selected view stays selected while it still matches; otherwise no view is current */
    after: function () { var v = this.viewOf(this.view); this.modified = !!v && !same(v.state, this.state); this.apply(); },
    clear: function () {
      var before = copy(this.state), self = this;
      this.state.f = {}; this.state.q = '';
      this.after();
      if (Object.keys(clean(before).f).length) S4.snackbar({ text: this.W('Filters cleared'), el: this.el, undo: function () { self.state = before; self.after(); } });
    },
    drop: function (field, value, btn) {
      var v = this.state.f[field];
      if (Array.isArray(v)) this.state.f[field] = v.filter(function (x) { return x !== value; }); else delete this.state.f[field];
      var chips = this.activeEl ? S4.util.all(this.activeEl, '.s4-chip-remove') : [], at = btn ? chips.indexOf(btn) : -1;
      this.after();
      /* focus goes to the neighbouring chip's remove button (or Clear All, or Add Filter), never lost */
      if (btn) {
        var now = this.activeEl ? this.activeEl.querySelectorAll('.s4-chip-remove') : [];
        var to = now[Math.min(Math.max(0, at), now.length - 1)] || (this.activeEl && this.activeEl.querySelector('[data-filter-clear]')) || this.$('[data-filter-add]') || this.search;
        if (to && !S4.util.typable(to)) to.focus();
      }
    },
    /* ---------- drawing ---------- */
    label: function (f, v) { return f.format ? f.format(v) : v; },
    chips: function () {
      if (!this.activeEl) return;
      var self = this, html = '', W = this.W;
      if (this.state.q) html += '<span class="s4-chip" data-type="input"><span class="s4-icon" data-icon="search"></span>“' + esc(this.state.q) + '”<button class="s4-chip-remove" type="button" data-field="__q" aria-label="' + esc(W('Remove search {name}', { name: this.state.q })) + '"><span class="s4-icon" data-icon="close"></span></button></span>';
      this.facets.forEach(function (f) {
        var v = self.state.f[f.field];
        if (Array.isArray(v)) v.forEach(function (x) { html += '<span class="s4-chip" data-type="input"><span class="s4-filter-chip-key">' + esc(f.label) + '</span>' + esc(self.label(f, x)) + '<button class="s4-chip-remove" type="button" data-field="' + esc(f.field) + '" data-value="' + esc(x) + '" aria-label="' + esc(W('Remove {name}', { name: f.label + ' ' + x })) + '"><span class="s4-icon" data-icon="close"></span></button></span>'; });
        else if (on(v)) {
          var text = v.min != null && v.max != null ? self.label(f, v.min) + '–' + self.label(f, v.max) : v.min != null ? W('From {value}', { value: String(self.label(f, v.min)) }) : W('Up to {value}', { value: String(self.label(f, v.max)) });
          html += '<span class="s4-chip" data-type="input"><span class="s4-filter-chip-key">' + esc(f.label) + '</span>' + esc(text) + '<button class="s4-chip-remove" type="button" data-field="' + esc(f.field) + '" aria-label="' + esc(W('Remove {name} range', { name: f.label })) + '"><span class="s4-icon" data-icon="close"></span></button></span>';
        }
      });
      if (html) html += '<button class="s4-button" data-variant="text" data-size="xs" type="button" data-filter-clear>' + esc(W('Clear All')) + '</button>';
      this.activeEl.innerHTML = html;
      this.activeEl.hidden = !html;
      S4.init(this.activeEl);
      var badge = this.badge, n = Object.keys(clean(this.state).f).length;
      if (badge) { badge.hidden = !n; S4.transition.roll(badge, n ? W('{n}', { n: n }) : '', this.saw); }
      var pb = this.$('[data-filter-panel]'); if (pb) pb.setAttribute('aria-label', n ? W('All Filters, {n} active', { n: n }) : W('All Filters'));
    },
    drawViews: function () {
      if (!this.viewsEl) return;
      var self = this;
      var html = this.views.filter(function (v) { return !v.hidden; }).map(function (v) {
        var on = v.id === self.view;
        return '<button class="s4-chip" data-type="filter" type="button" data-view="' + esc(v.id) + '" aria-pressed="' + on + '">' + esc(v.name) + (on && self.modified ? '<span class="s4-filter-modified" aria-label="' + esc(self.W('changed')) + '"></span>' : '') + '</button>';
      }).join('');
      if (this.viewsWere === html) return;   /* as they stand (a press on one clears this: the chip has turned itself) */
      var chips = this.viewsEl.children, at = [].indexOf.call(chips, document.activeElement);
      this.viewsEl.innerHTML = this.viewsWere = html;
      S4.init(this.viewsEl);
      if (chips[at]) chips[at].focus({ preventScroll: true });   /* the chip pressed keeps the focus (round 162) */
    },
    drawSort: function () {
      var s = this.state.sort, W = this.W, list = this.sorts();
      if (this.sortBtn) {
        var lab = s ? (list.find(function (x) { return x.field === s.field; }) || { label: s.field }).label : null;
        var txt = this.sortBtn.querySelector('.s4-filter-sort-label') || this.sortBtn;
        txt.textContent = lab ? lab : W('Sort');
        this.sortBtn.setAttribute('aria-label', lab ? W(s.dir === 'descending' ? 'Sort: {name}, descending' : 'Sort: {name}, ascending', { name: lab }) : W('Sort'));
        var ic = this.sortBtn.querySelector('.s4-icon'); if (ic) ic.toggleAttribute('data-descending', !!(s && s.dir === 'descending'));
      }
      if (this.sortMenu) {
        this.sortMenu.innerHTML = '<div class="s4-menu-label">' + esc(W('Sort By')) + '</div>' + list.map(function (x) { return '<button class="s4-menu-item" type="button" role="menuitemradio" value="' + esc(x.field) + '" aria-checked="' + !!(s && s.field === x.field) + '">' + esc(x.label) + '</button>'; }).join('') +
          '<hr class="s4-menu-divider"><button class="s4-menu-item" type="button" role="menuitemradio" value="ascending" aria-checked="' + !!(s && s.dir === 'ascending') + '"' + (s ? '' : ' disabled') + '>' + esc(W('Ascending')) + '</button><button class="s4-menu-item" type="button" role="menuitemradio" value="descending" aria-checked="' + !!(s && s.dir === 'descending') + '"' + (s ? '' : ' disabled') + '>' + esc(W('Descending')) + '</button>' +
          (s ? '<button class="s4-menu-item" type="button" value="none">' + esc(W('Original Order')) + '</button>' : '');
        this.sortMenu.querySelectorAll('.s4-menu-item').forEach(function (i) { i.tabIndex = -1; });
      }
    },
    /* counts for each choice: the rows that pass every other filter and the search, so a count is what you would get */
    counts: function () {
      if (!this.facetsEl) return;
      var self = this, rows = this.rows(), q = rows.map(function (r) { return self.matchesQ(r); });   /* the search once, not once per facet (issue 24) */
      this.facets.forEach(function (f) {
        if (f.type && f.type !== 'choice') return;
        var ul = self.facetsEl.querySelector('[data-facet="' + f.field + '"] .s4-filter-options'); if (!ul) return;
        var n = {}, vals = self.values(f), chosen = self.state.f[f.field] || [];
        rows.forEach(function (r, i) { if (q[i] && self.test(r, f.field)) { var k = String(r[f.field]); n[k] = (n[k] || 0) + 1; } });
        /* written in place, so the choice just ticked keeps the focus; the list is made again only when the choices are others */
        var boxes = ul.getElementsByTagName('input'), a = document.activeElement, at = [].indexOf.call(boxes, a), was = a.value;
        if (boxes.length !== vals.length || vals.some(function (v, i) { return boxes[i].value !== String(v); })) {
          ul.innerHTML = vals.map(function (v) {
            return '<li><label class="s4-list-item"><span class="s4-list-leading"><span class="s4-checkbox"><input type="checkbox" value="' + esc(v) + '"><span class="s4-checkbox-box"></span></span></span><span class="s4-list-content"><span class="s4-list-headline"></span></span><span class="s4-list-trailing"><span class="s4-filter-option-count"></span></span></label></li>';
          }).join('');
          if (at >= 0) (boxes[vals.map(String).indexOf(was)] || boxes[Math.min(at, vals.length - 1)] || self.panel.querySelector('button')).focus({ preventScroll: true });
        }
        vals.forEach(function (v, i) {
          var c = n[v] || 0, row = boxes[i].closest('label'), set = function (q, x) { q = row.querySelector(q); if (q.textContent !== x) q.textContent = x; };
          boxes[i].checked = chosen.indexOf(String(v)) >= 0; row.toggleAttribute('data-zero', !c && !boxes[i].checked);
          set('.s4-list-headline', String(self.label(f, v))); set('.s4-filter-option-count', self.W('{n}', { n: c }));
        });
      });
    },
    syncPanel: function () {
      if (!this.facetsEl) return;
      var self = this;
      this.facets.forEach(function (f) {
        var sec = self.facetsEl.querySelector('[data-facet="' + f.field + '"]'); if (!sec) return;
        var v = self.state.f[f.field];
        if (f.type === 'range') {
          ['min', 'max'].forEach(function (b) {
            var inp = sec.querySelector('[data-bound="' + b + '"]'), val = v && v[b] != null ? String(v[b]) : '';
            if (document.activeElement !== inp && String(S4.numberField ? S4.numberField.value(inp.parentNode) ?? '' : inp.value) !== val) inp.value = val;
          });
        } else if (f.type === 'tags') {
          var tf = sec.querySelector('.s4-tag-input'), cur = S4.tagInput ? S4.tagInput.values(tf) : [];
          if (S4.tagInput && JSON.stringify(cur) !== JSON.stringify(v || [])) { self.syncing = true; S4.tagInput.set(tf, v || []); self.syncing = false; }
        }
      });
      var done = this.panel && this.panel.querySelector('[data-filter-done]');
      if (done && this.target) { var W = this.W, n = this.target.view.length; done.textContent = this.nouns ? W('Show {n} {noun}', { n: n, noun: W.title(W.form(this.nouns, n)) }) : W(['Show {n} Record', 'Show {n} Records'], { n: n }); }
    },
    announce: function () {
      if (!this.countEl || !this.target) return;
      var self = this, W = this.W, n = this.target.view.length, total = this.target.rows.length, o = { n: n, total: total, noun: this.nouns && W.form(this.nouns, total), by: total };
      clearTimeout(this.sayT);
      var text = n === total ? W(this.nouns ? '{n} {noun}' : ['{n} record', '{n} records'], o) : W(this.nouns ? '{n} of {total} {noun}' : '{n} of {total} records', o);
      /* the number on screen changes at once; screen readers hear it when typing pauses */
      this.countEl.setAttribute('aria-live', 'off'); S4.transition.roll(this.countEl, text, this.sees);   /* it rolls (decision 0093) */
      this.sayT = setTimeout(function () { self.countEl.setAttribute('aria-live', 'polite'); self.countEl.textContent = ''; self.countEl.textContent = text; }, 450);
    },
    /* ---------- views ---------- */
    useView: function (id) {
      var v = this.viewOf(id); if (!v) return;
      this.view = id; this.modified = false; this.state = copy(v.state);
      this.save(); this.apply();
    },
    summary: function () {
      var self = this, parts = [];
      if (this.state.q) parts.push('“' + this.state.q + '”');
      this.facets.forEach(function (f) { var v = self.state.f[f.field]; if (!on(v)) return; if (Array.isArray(v)) parts.push(v.length > 2 ? self.W('{n} {name}', { n: v.length, name: f.label }) : v.join(', ')); else parts.push(f.label + ' ' + (v.min != null ? v.min : '') + '–' + (v.max != null ? v.max : '')); });
      return parts.join(' · ').slice(0, 40) || this.W('My View');
    },
    fillViewMenu: function () {
      var v = this.viewOf(this.view), W = this.W, own = v && !v.builtin;
      var item = function (val, label, icon, dis, color) { return '<button class="s4-menu-item" type="button" value="' + val + '"' + (dis ? ' disabled' : '') + (color ? ' data-color="' + color + '"' : '') + '><span class="s4-icon" data-icon="' + icon + '"></span>' + esc(label) + '</button>'; };
      this.viewMenu.innerHTML = '<div class="s4-menu-label">' + esc(W('Views')) + '</div>' + item('save', W('Save as New View'), 'bookmark') + (own ? item('update', W('Update “{name}”', { name: v.name }), 'save', !this.modified) + item('rename', W('Rename View'), 'edit') + '<hr class="s4-menu-divider">' + item('delete', W('Delete View'), 'delete', false, 'error') : '');
      S4.init(this.viewMenu);
      this.viewMenu.querySelectorAll('.s4-menu-item').forEach(function (i) { i.tabIndex = -1; });
    },
    viewAction: function (a) {
      var self = this, W = this.W, v = this.viewOf(this.view);
      if (a === 'save') {
        var nv = { id: 'v' + Date.now().toString(36), name: this.summary(), state: clean(this.state) };
        var prev = this.view;
        this.views.push(nv); this.view = nv.id; this.modified = false; this.save(); this.apply();
        S4.snackbar({ text: W('View “{name}” saved', { name: nv.name }), el: this.el, undo: function () { self.views = self.views.filter(function (x) { return x !== nv; }); self.view = prev; self.after(); self.save(); } });
        this.rename(nv.id);
      } else if (a === 'update' && v && !v.builtin) {
        var old = v.state; v.state = clean(this.state); this.modified = false; this.save(); this.apply();
        S4.snackbar({ text: W('View “{name}” updated', { name: v.name }), el: this.el, undo: function () { v.state = old; self.after(); self.save(); } });
      } else if (a === 'rename' && v && !v.builtin) this.rename(v.id);
      else if (a === 'delete' && v && !v.builtin) {
        var at = this.views.indexOf(v);
        this.views.splice(at, 1); this.view = this.views[0].id; this.modified = !same(this.views[0].state, this.state); this.save(); this.apply();
        S4.snackbar({ text: W('View “{name}” deleted', { name: v.name }), el: this.el, undo: function () { self.views.splice(at, 0, v); self.view = v.id; self.modified = !same(v.state, self.state); self.save(); self.apply(); } });
      }
    },
    /* rename in place: the name becomes a field where the chips are (never focused for you: tap it to type) */
    rename: function (id) {
      var self = this, v = this.viewOf(id); if (!v || !this.viewsEl) return;
      var box = this.el.querySelector('.s4-filter-rename');
      if (!box) {
        box = S4.util.el('div', 's4-filter-rename');
        box.innerHTML = '<div class="s4-text-field"><label for="' + this.id + '-name"></label><input id="' + this.id + '-name" maxlength="40" autocomplete="off"></div><button class="s4-button" type="button" data-variant="tonal" data-rename-done></button>';
        this.W.to(box.querySelector('label'), '', 'View Name'); this.W.to(box.querySelector('button'), '', 'Done');
        this.viewsEl.after(box); S4.init(box);
        var input = box.querySelector('input');
        var done = function () { var name = input.value.trim(); var w = self.viewOf(box.dataset.view); if (w && name) { w.name = name; self.save(); self.drawViews(); } box.hidden = true; var c = self.viewsEl.querySelector('[data-view="' + box.dataset.view + '"]'); if (c) c.focus(); };
        box.querySelector('[data-rename-done]').addEventListener('click', done);
        input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); done(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); box.hidden = true; } });
      }
      box.dataset.view = id; box.hidden = false;
      box.querySelector('input').value = v.name;
      S4.transition.reveal(box, { open: true }).then(function () { S4.transition.restore(box); box.style.overflow = ''; });
    },
    /* ---------- the URL: ?q=…&family=a|b&year=1900..1950&sort=year:descending&view=id ---------- */
    writeUrl: function () {
      var u = new URL(location.href), p = u.searchParams, self = this;
      ['q', 'sort', 'view'].concat(this.facets.map(function (f) { return f.field; })).forEach(function (k) { p.delete(k); });
      if (this.state.q) p.set('q', this.state.q);
      this.facets.forEach(function (f) { var v = self.state.f[f.field]; if (Array.isArray(v) && v.length) p.set(f.field, v.join('|')); else if (v && !Array.isArray(v) && (v.min != null || v.max != null)) p.set(f.field, (v.min != null ? v.min : '') + '..' + (v.max != null ? v.max : '')); });
      if (this.state.sort) p.set('sort', this.state.sort.field + ':' + this.state.sort.dir);
      if (this.view && !this.modified && this.view !== this.views[0].id) p.set('view', this.view);
      var next = u.pathname + (p.toString() ? '?' + p.toString() : '') + location.hash;
      if (next !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', next);
    },
    readUrl: function () {
      if (!this.el.hasAttribute('data-url')) return null;
      var p = new URLSearchParams(location.search), self = this, st = blank(), any = false;
      if (p.get('view') && this.viewOf(p.get('view'))) { st = copy(this.viewOf(p.get('view')).state); any = true; }
      if (p.has('q')) { st.q = p.get('q'); any = true; }
      this.facets.forEach(function (f) {
        if (!p.has(f.field)) return; any = true;
        var raw = p.get(f.field);
        if (f.type === 'range') { var m = raw.split('..'); st.f[f.field] = { min: m[0] === '' ? null : +m[0], max: m[1] === '' || m[1] == null ? null : +m[1] }; }
        else st.f[f.field] = raw.split('|').filter(Boolean);
      });
      if (p.get('sort')) { var s = p.get('sort').split(':'); st.sort = { field: s[0], dir: s[1] === 'descending' ? 'descending' : 'ascending' }; any = true; }
      return any ? { state: st, view: p.get('view') } : null;
    }
  };

  S4.filter = function (el, opts) { if (!el) return null; return el._s4filter || new Filter(el, opts); };
    /* the panel's Done button closes it (on a phone the panel covers the list); nothing to apply: filters act at once */
  S4.register('filter', '[data-filter-done]', function (b) {
    b.addEventListener('click', function () { var d = b.closest('dialog'); if (d) S4.sheet.close(d); });
  });
})();
