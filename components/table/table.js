/* Data table behaviour, for every table.s4-table:
   - Column names: copies each header's text into data-label on its body and footer cells (shown when the table reflows
     into stacked rows under 600), and th[data-primary] into data-primary. A cell's own data-label wins; data-label=""
     hides the name for that cell.
   - Sorting: th[aria-sort] > button.s4-table-sort cycles ascending → descending → none (original order), sorts each
     tbody by the cell's data-value or its text (numbers, amounts and dates in data-value sort as numbers), animates the
     rows into place and fires s4-change { type: 'sort', column, label, direction } on the table.
   - Selection: a checkbox in th[data-check] selects all rows (indeterminate when some are); row checkboxes in
     td[data-check]. Fires s4-change { type: 'select', rows } with the selected rows.
   - Clickable rows: tr[tabindex] fires s4-select { row } on click or Enter (and follows the row's first link, if any).
   - A table written without its .s4-table-wrap gets one (so it scrolls and stacks on a phone like any other). */
/* ---------- Tables at scale (round 0056) ----------
   Opt-in, on top of the plain table below; markup that does not ask for these behaves exactly as before.
   Columns (any table):
     data-resizable on the table   a grip between headers: drag (mouse or finger), or focus it and use the arrow keys
                                   (Shift for bigger steps); double-click or Enter fits the column to its content.
     th[data-pin] / data-pin="end" the column stays while the table scrolls sideways (solid, a tonal edge, no shadow).
     data-key="name" on the table  widths, order, hidden and pinned columns are saved per table under that name.
     th[data-priority="1…5"]       (data tables) a column that may fold away when the window is too narrow for every
                                   column: the highest number folds first, a column without it never folds, a pinned
                                   one never folds. A folded column is listed unticked in the Columns menu with "Folded
                                   to Fit" and in a row's details; ticking it there keeps it (the table then scrolls).
                                   Decision 0083.
   Data (S4.table(el, options)): the rows come from data, not markup. Each th[data-field] is a column; the body is drawn
   for what is on screen only (virtual rows: thousands of rows, a scrollbar that never jumps, aria-rowcount and
   aria-rowindex on every row), with sorting, selection, grouping with subtotals, a sticky totals footer, expandable
   rows, inline editing with Undo, a row actions menu, the selection bar, a column menu and the states. See README. */
(function () {
  var S4 = window.S4;
  var slice = function (l) { return [].slice.call(l); };
  var esc = S4.util.esc;
  function store(key, val) {
    if (!key) return null;
    try { if (val === undefined) return JSON.parse(localStorage.getItem('s4-table:' + key) || 'null'); localStorage.setItem('s4-table:' + key, JSON.stringify(val)); } catch (e) {}
    return null;
  }
  var rtl = S4.util.rtl;
  /* a table's wrap (the scroller, and the container that stacks rows on a phone) is written by the page (decision 0138: Orion adds no
     parent around what somebody else wrote). A bare table works, but neither scrolls nor stacks, and says so once */
  function wrapOf(table) {
    var w = table.closest('.s4-table-wrap');
    if (!w && !table._s4bare && table.parentNode && table.parentNode.nodeType === 1) { table._s4bare = 1; if (!/auto|scroll/.test(getComputedStyle(table.parentNode).overflowX)) S4.util.bare(table, '<div class="s4-table-wrap"> around it'); }
    return w;
  }
  S4.tableWrap = wrapOf;
  /* the scroll-edge cue (decision 0083): while a wrap hides columns to one side, that side fades into the table's own
     surface (no shadow), just inside any pinned columns, so a person sees there is more. A zero-height sticky layer at the
     wrap's top holds the two fades; data-scrolled-start / data-scrolled-end say which side has more (the pinned columns'
     tonal edge reads them too). */
  function cueOf(wrap) {
    if (!wrap) return;
    var cue = wrap._s4cue;
    if (!cue) {
      cue = wrap._s4cue = S4.util.own(document.createElement('div')); cue.className = 's4-table-cue'; cue.setAttribute('aria-hidden', 'true');
      cue.innerHTML = '<span data-side="start"></span><span data-side="end"></span>';
      wrap.insertBefore(cue, wrap.firstChild); ringOf(wrap);
      wrap.addEventListener('scroll', function () { S4.util.measure(edgeLook(wrap)); }, { passive: true });
      S4.util.placed(wrap, edgeLook(wrap), wrap.querySelector('table') || []);
    } else S4.util.measure(edgeLook(wrap));
  }
  /* one per wrap: reads which side has more, returns the writes (S4.util.measure) */
  function edgeLook(w) {
    return w._s4edges || (w._s4edges = function () {
      /* a reserved scrollbar gutter can stop the scroll that much short of scrollWidth - clientWidth (Chromium with
         scrollbar-gutter: stable): the end counts as reached within the gutter */
      var x = Math.abs(w.scrollLeft), max = w.scrollWidth - w.clientWidth, gutter = Math.max(0, w.offsetWidth - w.clientWidth - 2 * w.clientLeft);
      var start = max > 1 && x > 1, end = max > 1 && x < max - 1 - gutter, cue = w._s4cue, css;
      if (cue && (start || end)) {
        /* the fades sit inside the pinned columns: their widths, and the height they cover (on the cue, not the wrap: a
           property the wrap hands down restyled every cell) */
        var t = w.querySelector('table'), head = t && t.tHead && t.tHead.rows[t.tHead.rows.length - 1], ps = 0, pe = 0;
        if (head) slice(head.cells).forEach(function (th) { if (th.hidden || !th.hasAttribute('data-pin')) return; var wd = th.getBoundingClientRect().width; if (th.getAttribute('data-pin') === 'end') pe += wd; else ps += wd; });
        css = '--_cue-start:' + ps + 'px;--_cue-end:' + pe + 'px;--_cue-h:' + Math.min(w.clientHeight, t ? t.getBoundingClientRect().height : w.clientHeight) + 'px';
      }
      return function () {
        if (w.hasAttribute('data-scrolled-start') !== start) w.toggleAttribute('data-scrolled-start', start);
        if (w.hasAttribute('data-scrolled-end') !== end) w.toggleAttribute('data-scrolled-end', end);
        if (css && cue._s4css !== css) cue.style.cssText = cue._s4css = css;
      };
    });
  }
  S4.tableCue = cueOf;
  /* the keyboard's focus in the wrap, for what a :has() on it would make the browser restyle the whole table for: data-ring on
     the scroll-edge cue while a row holds it (the cue steps aside), data-on on the hint while anything does */
  function ringOf(wrap) {
    if (wrap._s4ring) return; wrap._s4ring = 1;
    var see = function (e) {
      var a = e.type === 'focusout' ? null : document.activeElement, on = !!a && wrap.contains(a) && a.matches(':focus-visible'), h = wrap.nextElementSibling;
      if (wrap._s4cue) wrap._s4cue.toggleAttribute('data-ring', on && a.matches('tbody tr'));
      if (h && h.matches('.s4-table-hint')) h.toggleAttribute('data-on', on);
    };
    ['focusin', 'focusout', 'keydown', 'keyup', 'pointerup'].forEach(function (n) { wrap.addEventListener(n, see); });
  }
  /* right-aligned figures: .s4-num (the documented class) or .num (the older name, still read) */
  function isNum(el) { return el.classList.contains('s4-num') || el.classList.contains('num'); }
  S4.tableIsNum = isNum;
  /* icons drawn into row markup directly (rows come and go while scrolling; the page-wide icon pass never has to visit them) */
  function icon(name) {
    var reg = window.S4_ICONS, body = reg && reg.icons[name];
    return '<span class="s4-icon" data-icon="' + name + '"' + (body ? ' data-s4-drawn="' + name + '"' : '') + ' aria-hidden="true">' + (body ? '<svg viewBox="' + reg.viewBox + '" aria-hidden="true" focusable="false">' + body + '</svg>' : '') + '</span>';
  }
  /* text width without layout: one canvas, the font read once per call */
  var canvas;
  function textWidth(texts, el) {
    canvas = canvas || document.createElement('canvas');
    var ctx = canvas.getContext('2d'), cs = getComputedStyle(el), w = 0;
    ctx.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    for (var i = 0; i < texts.length; i++) w = Math.max(w, ctx.measureText(texts[i]).width);
    return Math.ceil(w);
  }
  /* the width a column needs for what its cells show (GitHub #43): a cell() or a cell with elements in it (a status, an
     icon, a formatted amount) is drawn, not guessed from its value. The widest texts of each kind of content are drawn in
     one row of the table itself, so every style is the real one, read once and removed before anything is painted. A table
     in a hidden view has no layout, so the row is drawn in an empty copy of it, in the nearest box that is on screen */
  function drawnWidth(table, th, htmls) {
    var kinds = {}, rows = htmls.map(function (h) { h = String(h == null ? '' : h); return { h: h, n: h.replace(/<[^>]*>/g, '').length, k: h.replace(/>[^<]*|"[^"]*"/g, '') }; });
    var pick = rows.sort(function (a, b) { return b.n - a.n; }).filter(function (r) { kinds[r.k] = (kinds[r.k] || 0) + 1; return kinds[r.k] < 7; }).slice(0, 60);
    var tr = document.createElement('tr'), host = table, box = tr;
    tr.innerHTML = '<td' + (isNum(th) ? ' class="s4-num"' : '') + '>' + pick.map(function (r) { return '<div>' + r.h + '</div>'; }).join('');
    slice(tr.cells[0].children).forEach(function (d) { d.style.cssText = 'inline-size:max-content;white-space:nowrap'; });
    while (host.parentElement && !host.getClientRects().length) host = host.parentElement;
    if (host === table) table.tBodies[0].appendChild(tr);
    else {
      box = table.cloneNode(false); box.id = ''; box.setAttribute('data-s4-skip', ''); box.style.position = 'absolute';
      box.appendChild(document.createElement('tbody')).appendChild(tr); host.appendChild(box);
    }
    var cs = getComputedStyle(tr.cells[0]), w = slice(tr.cells[0].children).reduce(function (a, d) { return Math.max(a, d.getBoundingClientRect().width); }, 0) + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    box.remove();
    return Math.ceil(w) + 2;
  }

  /* ======================= columns: resize, pin, order, hide (any table) ======================= */
  function Columns(table) {
    var self = this;
    this.table = table; this.wrap = wrapOf(table); this.W = S4.util.words(table);
    this.key = table.getAttribute('data-key');
    this.resizable = table.hasAttribute('data-resizable');
    var saved = store(this.key) || {};
    this.saved = saved;
    var row = table.tHead && table.tHead.rows[table.tHead.rows.length - 1];
    this.cols = row ? slice(row.cells).map(function (th, i) {
      var kind = th.hasAttribute('data-check') ? 'check' : th.hasAttribute('data-row-expand') ? 'expand' : th.hasAttribute('data-row-actions') ? 'actions' : 'field';
      var field = th.getAttribute('data-field') || (kind === 'field' ? 'c' + i : kind);
      var label = (th.getAttribute('data-label') || th.textContent).trim();
      var prio = kind === 'field' && th.hasAttribute('data-priority') ? Math.max(1, parseInt(th.getAttribute('data-priority'), 10) || 1) : 0;
      return { th: th, kind: kind, field: field, label: label, index: i, pin: th.getAttribute('data-pin') === 'end' ? 'end' : th.hasAttribute('data-pin') ? 'start' : '', hidden: th.hidden, width: 0, prio: prio, folded: false, keep: false };
    }) : [];
    /* the order, pins and hidden columns saved last time */
    if (saved.order) {
      var at = {}; saved.order.forEach(function (f, i) { at[f] = i; });
      this.cols.sort(function (a, b) { return (a.field in at ? at[a.field] : 1e3 + a.index) - (b.field in at ? at[b.field] : 1e3 + b.index); });
    }
    if (saved.hidden) this.cols.forEach(function (c) { if (c.kind === 'field') c.hidden = saved.hidden.indexOf(c.field) >= 0; });
    if (saved.pins) this.cols.forEach(function (c) { if (c.field in saved.pins) c.pin = saved.pins[c.field]; });
    if (saved.keep) this.cols.forEach(function (c) { c.keep = saved.keep.indexOf(c.field) >= 0; });
    this.cols.forEach(function (c) { c.width = (saved.widths && saved.widths[c.field]) || 0; c.th.hidden = c.hidden; });
    this.pinSort();
    this.colgroup = table.querySelector(':scope > colgroup[data-s4]');
    if (!this.colgroup) { this.colgroup = document.createElement('colgroup'); this.colgroup.setAttribute('data-s4', ''); table.insertBefore(this.colgroup, table.firstChild.nodeName === 'CAPTION' ? table.firstChild.nextSibling : table.firstChild); }
    this.headerOrder();
    if (this.resizable) this.grips();
    table.setAttribute('data-s4-cols', '');
    if (this.wrap) {
      this.wrap.addEventListener('scroll', function () { self.edges(); }, { passive: true });
      /* laid out in the next frame, not inside the observer: a layout that changes the wrap's size from within its own
         notification looped WebKit's ResizeObserver on paper (issue 124) */
      new ResizeObserver(function () { S4.util.measure(look); }).observe(this.wrap);
    }
    var look = function () { return self.look(); };
    S4.util.measure(look);
  }
  Columns.prototype = {
    visible: function () { return this.cols.filter(function (c) { return !c.hidden && !c.folded; }); },
    /* column priority (decision 0083): with less room than the columns need, the lowest-priority columns fold away (the
       highest data-priority first) until the rest fit; a pinned column, one without a priority and one the person chose to
       keep never fold. Only a data table folds (its rows are drawn from the visible columns). Returns whether it changed. */
    fold: function (room) {
      if (!this.table._s4data || !this.wrap) return false;
      var shown = this.cols.filter(function (c) { return !c.hidden; });
      var need = function (c) { return c.least || c.width || 0; }, total = shown.reduce(function (a, c) { return a + need(c); }, 0), out = new Set();   /* least: what a column that may be squeezed needs (data-fit-columns) */
      shown.filter(function (c) { return c.prio && !c.pin && !c.keep && c.width; })
        .sort(function (a, b) { return b.prio - a.prio || b.index - a.index; })
        .forEach(function (c) { if (total > room + 1) { out.add(c); total -= need(c); } });
      var changed = false;
      this.cols.forEach(function (c) {
        var f = out.has(c); if (c.folded !== f) changed = true;
        c.folded = f; c.th.hidden = c.hidden || f; c.th.toggleAttribute('data-s4-folded', f);
      });
      this.table.toggleAttribute('data-s4-folding', out.size > 0);
      return changed;
    },
    folded: function () { return this.cols.filter(function (c) { return c.folded; }); },
    /* pinned columns sit together at their edge: start pins first, end pins last */
    pinSort: function () {
      /* the checkbox and details columns lead the row and travel with the start pins */
      var lead = function (c) { return c.kind === 'check' ? 0 : c.kind === 'expand' ? 1 : 2; };
      var startPins = this.cols.some(function (c) { return c.kind === 'field' && c.pin === 'start'; });
      this.cols.forEach(function (c) { if (c.kind === 'check' || c.kind === 'expand') c.pin = startPins ? 'start' : ''; });
      var rank = function (c) { return c.pin === 'start' ? 0 : c.pin === 'end' ? 2 : 1; };
      this.cols = this.cols.map(function (c, i) { return [c, i]; }).sort(function (a, b) {
        var r = rank(a[0]) - rank(b[0]); if (r) return r;
        var l = lead(a[0]) - lead(b[0]); if (l && (lead(a[0]) < 2 || lead(b[0]) < 2)) return l;
        return a[1] - b[1];
      }).map(function (x) { return x[0]; });
    },
    headerOrder: function () {
      var row = this.cols.length && this.cols[0].th.parentNode; if (!row) return;
      this.cols.forEach(function (c) { if (row.lastElementChild !== c.th) row.appendChild(c.th); });
      this.cols.forEach(function (c) { if (c.pin) c.th.setAttribute('data-pin', c.pin); else c.th.removeAttribute('data-pin'); });
    },
    save: function () {
      if (!this.key) return;
      var o = { widths: {}, order: this.cols.map(function (c) { return c.field; }), hidden: [], pins: {}, keep: [] };
      this.cols.forEach(function (c) { if (c.width) o.widths[c.field] = Math.round(c.width); if (c.hidden) o.hidden.push(c.field); if (c.keep) o.keep.push(c.field); if (c.kind === 'field') o.pins[c.field] = c.held ? '' : c.pin; });
      store(this.key, o);
    },
    /* dense rows for a mouse (data-dense-rows, decision 0146): 8 to each side of a cell instead of 16 */
    slim: function () { return this.table.hasAttribute('data-dense-rows') && matchMedia('(pointer: fine)').matches ? 16 : 0; },
    min: function (c) { return c.kind === 'field' ? Math.max(64, textWidth([c.label], c.th) * 0.5 + 48) - this.slim() : 0; },
    layout: function () { this.look()(); },
    /* measure the widths the browser chose once, then hold them: table-layout fixed from here on. Reads first, returns the
       writes (S4.util.measure) */
    look: function () {
      var self = this, table = !!this.wrap && getComputedStyle(this.table).display === 'table', room = table && this.wrap.clientWidth;
      var chose = room && !this.measured && !this.table._s4data && this.visible().map(function (c) { return c.width || c.th.getBoundingClientRect().width; });
      return function () { self.lay(table, room, chose); };
    },
    lay: function (table, room, chose) {
      var t = this.table, self = this, vis = this.visible();
      if (!table) {
        /* stacked rows (a phone) show every field: nothing is folded */
        if (this.cols.some(function (c) { return c.folded; })) { this.cols.forEach(function (c) { c.folded = false; c.th.hidden = c.hidden; c.th.removeAttribute('data-s4-folded'); }); t.removeAttribute('data-s4-folding'); if (this.onChange) this.onChange('fold'); }
        t.removeAttribute('data-fixed'); if (this.more) this.more(); return;
      }
      if (!room) return;   /* not on screen (a view not shown yet): measure when it shows (the wrap's ResizeObserver) */
      if (t._s4data ? !t._s4data.sized : !this.measured && !t.querySelector('tbody td')) return;   /* never from a header alone: a data table takes its first widths from its data, any other from its rows, whenever they come */
      if (!this.measured) {
        var w = chose || vis.map(function (c) { return c.width || c.th.getBoundingClientRect().width; });
        vis.forEach(function (c, i) { c.auto = !c.width; c.width = Math.max(self.min(c), Math.ceil(w[i]));   /* never round a column below its text: the last letter would wrap */ });
        this.measured = true;
      }
      if (S4.tableFit && t.hasAttribute('data-fit-columns')) S4.tableFit(this, room);
      if (this.fold(room)) { vis = this.visible(); if (this.onChange) this.onChange('fold'); }
      /* the fill column takes what is left when the columns are narrower than the table */
      var fill = vis.find(function (c) { return c.th.hasAttribute('data-fill'); }) || vis.find(function (c) { return c.th.hasAttribute('data-primary'); }) || vis.find(function (c) { return c.kind === 'field' && !c.pin; });
      var total = vis.reduce(function (a, c) { return a + c.width; }, 0);
      var extra = Math.max(0, room - total), tight = total > room && S4.tableFit && vis[0].least && S4.tableFit.share(vis, room);
      if (tight) total = vis.reduce(function (a, c, i) { return a + tight[i]; }, 0);
      var html = vis.map(function (c, i) { c.is = tight ? tight[i] : c.width + (c === fill ? extra : 0); return '<col data-w="' + c.is + '">'; }).join('') + '<!--' + (total + extra) + '-->';
      if (this.html !== html || !t.hasAttribute('data-fixed')) {   /* the same widths: nothing to write, nothing to lay out */
        this.colgroup.innerHTML = this.html = html;
        slice(this.colgroup.children).forEach(function (x) { x.style.width = x.dataset.w + 'px'; });   /* widths, offsets and lengths by script: a strict security policy ignores style="" in markup a script writes (decision 0151) */
        t.style.setProperty('--_table-w', (total + extra) + 'px');
        t.setAttribute('data-fixed', '');
      }
      this.pins(); if (this.more) this.more();
      if (this.onLayout) this.onLayout();
    },
    /* pinned offsets from the widths just given (a fixed table keeps them, so nothing is read back) */
    pins: function () {
      var t = this.table, vis = this.visible(), at = 0, i, starts = [], ends = [];
      for (i = 0; i < vis.length && vis[i].pin === 'start'; i++) starts.push(vis[i]);
      for (i = vis.length - 1; i >= 0 && vis[i].pin === 'end'; i--) ends.push(vis[i]);
      var set = function (c) { var v = at + 'px'; if (c.at !== v) { c.at = v; t.style.setProperty('--s4-pin-' + c.field, v); c.th.style.setProperty('--_pin-at', v); } at += c.is; };
      starts.forEach(set);
      at = 0;
      ends.forEach(set);
      this.lastStart = starts.length ? starts[starts.length - 1].field : null;
      this.firstEnd = ends.length ? ends[ends.length - 1].field : null;
      this.cols.forEach(function (c) { c.th.toggleAttribute('data-pin-edge', c.field === this.lastStart || c.field === this.firstEnd); }, this);
      t.toggleAttribute('data-pinned', !!(starts.length || ends.length));
      this.edgeKey = this.lastStart + '|' + this.firstEnd;
      this.edges();
    },
    /* and the cells of a row that has just been written, one for each column on show (only: the one cell there is) */
    place: function (tr, only) { this.visible().forEach(function (c, i) { var td = only ? c === only && tr : c.pin && tr.cells[i]; if (td && c.pin) td.style.setProperty('--_pin-at', 'var(--s4-pin-' + c.field + ',0px)'); }); },
    /* the tonal edge shows only while something is under it */
    edges: function () { if (this.wrap) S4.util.measure(edgeLook(this.wrap)); },
    style: function (c) {
      return c.pin ? ' data-pin="' + c.pin + '"' + (c.field === this.lastStart || c.field === this.firstEnd ? ' data-pin-edge' : '') : '';
    },
    grips: function () {
      var self = this;
      this.cols.forEach(function (c) {
        if (c.kind !== 'field' || c.th.querySelector(':scope > .s4-table-grip')) return;
        var g = S4.util.el('span', 's4-table-grip'); g.tabIndex = 0;
        self.W.to(g, 'aria-label', 'Resize {name}', { name: c.label });
        g.setAttribute('aria-valuemin', Math.round(self.min(c)));
        g.setAttribute('aria-valuemax', '960');
        c.th.appendChild(g); c.grip = g;
        g.addEventListener('keydown', function (e) {
          var dir = rtl(g) ? -1 : 1, d = 0, roving = !!self.table._s4data, resizing = g.hasAttribute('data-resizing');
          /* in a data table the header is one Tab stop whose arrows move along it (the grid pattern): a grip resizes with
             Shift and the arrows, or after Enter (or F2) until Enter, Escape (puts the width back) or Tab */
          if (roving && !resizing) {
            if (e.key === 'Enter' || e.key === 'F2') { e.preventDefault(); e.stopPropagation(); g.setAttribute('data-resizing', ''); g._s4was = c.width; self.say(self.W('Resizing {name}. Left and Right change the width, Enter to finish', { name: c.label })); return; }
            if (!e.shiftKey || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
          }
          if (roving && resizing && (e.key === 'Enter' || e.key === 'F2' || e.key === 'Escape' || e.key === 'Tab')) {
            if (e.key !== 'Tab') { e.preventDefault(); e.stopPropagation(); }
            if (e.key === 'Escape' && g._s4was) self.width(c.field, g._s4was);
            g.removeAttribute('data-resizing'); self.say(self.W('{name} is {n} pixels wide', { name: c.label, n: Math.round(c.width) })); return;
          }
          var step = e.shiftKey && !roving ? 64 : 16;
          if (e.key === 'ArrowRight') d = step * dir; else if (e.key === 'ArrowLeft') d = -step * dir;
          else if (e.key === 'Enter' && !roving) { e.preventDefault(); self.fit(c.field); return; }
          else if (e.key === 'Home' && !roving) { e.preventDefault(); self.width(c.field, self.min(c)); return; }
          else return;
          e.preventDefault(); e.stopPropagation(); self.width(c.field, c.width + d);
        });
        g.addEventListener('blur', function () { g.removeAttribute('data-resizing'); });
        g.addEventListener('dblclick', function (e) { e.preventDefault(); self.fit(c.field); });
        var raf = 0, next;
        S4.util.grip(g, function (e) {
          e.stopPropagation(); g.setAttribute('data-active', '');
          var x0 = e.clientX, w0 = next = c.width, dir = rtl(g) ? -1 : 1;
          return function (ev) { next = w0 + (ev.clientX - x0) * dir; raf = raf || requestAnimationFrame(function () { raf = 0; self.width(c.field, next, true); }); };
        }, function () { g.removeAttribute('data-active'); cancelAnimationFrame(raf); raf = 0; self.width(c.field, next); });
        g.addEventListener('click', function (e) { e.stopPropagation(); });
      });
      this.syncGrips();
    },
    say: function (text) { if (this.table._s4data) this.table._s4data.say(text); },
    syncGrips: function () { var W = this.W; this.cols.forEach(function (c) { if (c.grip) { c.grip.setAttribute('aria-valuenow', Math.round(c.width)); c.grip.setAttribute('aria-valuetext', W('{n} pixels', { n: Math.round(c.width) })); } }); },
    col: function (field) { return this.cols.find(function (c) { return c.field === field; }); },
    width: function (field, px, live) {
      var c = this.col(field); if (!c) return;
      c.auto = 0; c.width = Math.round(Math.max(this.min(c), Math.min(960, px)));
      this.layout(); this.syncGrips();
      if (!live) { this.save(); S4.util.emit(this.table, 's4-change', { type: 'resize', field: field, width: c.width }); }
    },
    /* fit: the widest value (from the data when there is data, otherwise the cells), plus the header and padding */
    fit: function (field) {
      var c = this.col(field); if (!c) return;
      var html = this.texts ? this.shown(field) : slice(this.table.querySelectorAll('tbody tr')).map(function (tr) { var x = tr.cells[c.th.cellIndex]; return x && x.innerHTML; }), texts = html ? [] : this.texts(field);
      var body = this.table.querySelector('tbody td') || c.th;
      var w = Math.max(textWidth(texts, body), textWidth([c.label], c.th) + (c.th.hasAttribute('aria-sort') ? 24 : 0)) + 32 + 16 - this.slim();
      this.width(field, html ? Math.max(w, drawnWidth(this.table, c.th, html)) : w);
    },
    hide: function (field, hidden) {
      var c = this.col(field); if (!c || c.kind !== 'field') return;
      if (hidden && this.visible().filter(function (x) { return x.kind === 'field'; }).length <= 1) return;   /* never hide the last column */
      /* showing a folded column keeps it (the person asked for it: the table scrolls instead); hiding one lets it fold again later */
      c.keep = !hidden && (c.folded || c.keep) && !!c.prio;
      c.hidden = !!hidden; c.folded = false; c.th.hidden = c.hidden; c.th.removeAttribute('data-s4-folded');
      this.changed('columns');
    },
    move: function (field, to) {
      var c = this.col(field); if (!c) return;
      var from = this.cols.indexOf(c); to = Math.max(0, Math.min(this.cols.length - 1, to));
      this.cols.splice(from, 1); this.cols.splice(to, 0, c);
      this.pinSort(); this.headerOrder();
      this.changed('columns');
    },
    pin: function (field, side) {
      var c = this.col(field); if (!c || c.kind !== 'field') return;
      c.pin = side === 'end' ? 'end' : side ? 'start' : '';
      this.pinSort(); this.headerOrder();
      this.changed('columns');
    },
    changed: function (type) {
      this.measured = this.cols.every(function (c) { return c.width; });
      this.save(); this.layout();
      if (this.onChange) this.onChange(type);
      S4.util.emit(this.table, 's4-change', { type: type, columns: this.cols.map(function (c) { return { field: c.field, label: c.label, hidden: c.hidden, folded: c.folded, pin: c.pin, width: c.width }; }) });
    }
  };
  S4.tableColumns = function (table) { return table._s4cols || (table._s4cols = new Columns(table)); };

  /* ======================= data: S4.table(el, options) ======================= */
  /* a column's data-format as a function, in the language of el */
  function formatter(spec, el) {
    var p = (spec || '').split(':'), k = p[0], f = String, nf = function (o) { return S4.util.intl(el, 'NumberFormat', o).format; };
    try {
      if (k === 'currency') f = nf({ style: k, currency: p[1] || 'USD' });
      else if (k === 'number' || k === 'integer') f = nf({ maximumFractionDigits: k === 'integer' ? 0 : +(p[1] || 2) });
      else if (k === 'percent') f = nf({ style: k, maximumFractionDigits: 1 });
      else if (k === 'date') { var df = S4.util.intl(el, 'DateTimeFormat', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }); f = function (v) { if (!v) return ''; var d = new Date(v); return isNaN(d) ? String(v) : df.format(d); }; }
    } catch (e) { /* a format it does not know: as it is */ }
    return function (v) { return v == null || v === '' ? '' : f(v); };
  }
  function sorter(el) { return S4.util.intl(el, 'Collator', { numeric: true, sensitivity: 'base' }).compare; }
  /* a row's searchable text, lower case without accents, its fields joined by a character no query holds; kept per row and
     made again only when one of its values changed, so a key press does not normalize every cell of every row (issue 24) */
  var HAY = new WeakMap();
  function hay(r, fs) {
    var c = HAY.get(r), v = fs.map(function (f) { return r[f]; });
    if (!c || c.v.length !== v.length || c.v.some(function (x, i) { return x !== v[i]; })) HAY.set(r, c = { v: v, s: v.map(S4.util.fold).join('\0') });
    return c.s;
  }
  S4.tableHay = hay;
  function compare(a, b, by) {
    var an = a == null || a === '', bn = b == null || b === '';
    if (an || bn) return an && bn ? 0 : an ? 1 : -1;                     /* empty values last */
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    return by(String(a), String(b));
  }
  var AGG = {
    sum: function (vs) { return vs.reduce(function (a, v) { return a + (+v || 0); }, 0); },
    avg: function (vs) { var n = vs.filter(function (v) { return v !== '' && v != null; }); return n.length ? AGG.sum(n) / n.length : null; },
    min: function (vs) { var n = vs.filter(function (v) { return v !== '' && v != null; }); return n.length ? Math.min.apply(null, n) : null; },
    max: function (vs) { var n = vs.filter(function (v) { return v !== '' && v != null; }); return n.length ? Math.max.apply(null, n) : null; },
    count: function (vs) { return vs.length; }
  };

  function paper() { return !!matchMedia('print').matches; }
  function Data(table, opts) {
    var self = this;
    this.table = table; this.opts = opts || {};
    this.wrap = wrapOf(table); this.W = S4.util.words(table);
    this.states = table.closest('.s4-states');
    table._s4data = this;
    if (table._s4mo) table._s4mo.disconnect();
    this.c = S4.tableColumns(table);
    this.c.texts = function (field) { var col = self.c.col(field), f = self.fmt(col); return self.view.map(function (i) { return f(self.rows[i][field]); }); };
    this.c.shown = function (field) { var c = self.c.col(field), f = self.opts.cell && self.opts.cell[field]; return f && !self.input(c) ? self.view.map(function (i) { return f(self.rows[i][field], self.rows[i]); }) : null; };
    this.c.onChange = function () { self.known = {}; self.sure = false; self.ask(true); };
    this.c.onLayout = function () { if (self.edgeKey !== self.c.edgeKey) { self.edgeKey = self.c.edgeKey; if (self.loaded) self.ask(true); } self.schedule(); };
    this.idKey = this.opts.id || 'id';
    this.rows = []; this.view = []; this.items = [];
    this.expanded = new Set(); this.collapsed = new Set();
    this.selectModel();
    this.sortBy = null; this.pred = null; this.query = ''; this.groupBy = this.opts.group || table.getAttribute('data-group') || null;
    this.rendered = new Map(); this.current = 0; this.known = {};   /* known: each drawn item's height, by its key */
    this.body = table.tBodies[0] || table.appendChild(document.createElement('tbody'));
    this.body.textContent = '';
    this.top = this.spacer(); this.mid = this.spacer(); this.bottom = this.spacer();
    this.body.append(this.top, this.bottom);
    if (this.wrap) {
      this.wrap.setAttribute('data-virtual', '');
      this.wrap.addEventListener('scroll', function () { self.schedule(); }, { passive: true });
      var wide = 0, rove = function () { self.headRove(); };   /* which header controls show is asked in the next frame: another part may have written in this one */
      new ResizeObserver(function (e) {
        self.viewport = 0; self.headH = null; var w = e[0].contentRect.width;
        if (w !== wide) { wide = w; self.known = {}; self.sure = self.measuredRow = false; }   /* another width wraps the words otherwise */
        self.schedule(); if (self.headRoving) S4.util.measure(rove);
      }).observe(this.wrap);
      S4.util.onLayoutChange(function () { self.rowH = 0; self.known = {}; self.sure = self.measuredRow = false; self.headH = null; self.schedule(); }, table);   /* a density, a type size, a face */
    }
    var head = table.tHead && table.tHead.rows[table.tHead.rows.length - 1];
    if (head) head.setAttribute('aria-rowindex', '1');
    this.menu = this.opts.rowMenu || (table.getAttribute('data-row-menu') && document.querySelector(table.getAttribute('data-row-menu')));
    this.bar = table.getAttribute('data-selection-bar') && document.querySelector(table.getAttribute('data-selection-bar'));
    if (!table.hasAttribute('role')) table.setAttribute('role', 'grid');   /* the grid pattern (decision 0065): one Tab stop, arrows move */
    if (this.multi()) { table.setAttribute('aria-multiselectable', 'true'); table.setAttribute('data-s4-multiselect', ''); }
    if (table.hasAttribute('data-cells')) { if (S4.cells) S4.cells(this); else console.warn('Orion: data-cells needs the cells pack (orion.cells.min.js) before the table is made'); }   /* decision 0146 */
    this.wire();
    this.columnMenus();
    var was = S4.util.locale(table); S4.util.words(table, function () {   /* another language: its figures and dates, its words, widths that fit them (the ones a person chose stay) */
      var now = S4.util.locale(table), typing = self.W && self.typing(); if (typing) { typing.addEventListener('blur', function () { setTimeout(again); }, { once: true }); } else again();
      function again() {
        if (!self.loaded) return;
        var same = was === now; if (!same) { was = now; self.c.cols.forEach(function (c) { if (c.auto) c.width = 0; }); self.size(); }
        self.known = {}; self.ask(same ? 1 : true);
      }
    });
    this.headKeys();
    this.hint();
    this.skeletons();
  }
  /* what a change left to draw is drawn before anything of it is read (ask(), below) */
  function lazy(name) { Object.defineProperty(Data.prototype, name, { get: function () { this.now(); return this['_' + name]; }, set: function (v) { this['_' + name] = v; } }); }
  Data.prototype = {
    fmt: function (c, agg) { return formatter(agg === 'count' ? 'integer' : c.th.getAttribute('data-format'), this.table); },
    typing: function () { var a = document.activeElement; return a && a.matches('.s4-table-input') && this.table.contains(a) ? a : null; },
    spacer: function () { var tr = S4.util.el('tr', 's4-table-spacer'); tr.setAttribute('aria-hidden', 'true'); tr.innerHTML = '<td colspan="99"></td>'; return tr; },
    id: function (row, i) { return row[this.idKey] != null ? String(row[this.idKey]) : String(i); },
    input: function (c) { return c.th.hasAttribute('data-edit') && !this.cellAttrs; },   /* its cells are real inputs, not what cell() draws */
    fields: function () { return this.c.cols.filter(function (c) { return c.kind === 'field'; }); },
    /* first widths from the data itself (a sample of it), never from whichever rows happen to be drawn */
    size: function () {
      var self = this, sample = this.rows.length > 400 ? this.rows.filter(function (r, i) { return i % Math.ceil(self.rows.length / 400) === 0; }) : this.rows;
      var pad = 36 - this.c.slim();
      this.c.cols.forEach(function (c) {
        if (c.width && !c.auto) return;   /* saved, or dragged; one measured from the page's own rows is measured again */
        if (c.kind !== 'field') { c.width = 52 - self.c.slim() / 2; return; }
        c.auto = 1;
        var f = self.fmt(c), edit = self.input(c), custom = !edit && self.opts.cell && self.opts.cell[c.field];
        var data = custom ? drawnWidth(self.table, c.th, sample.map(function (r) { return custom(r[c.field], r); })) - pad : textWidth(sample.map(function (r) { return f(r[c.field]); }), self.table) + (edit ? 16 - self.c.slim() : 0);
        var touch = matchMedia('(hover: none)').matches;
        var head = textWidth([c.label], c.th) + (c.th.hasAttribute('aria-sort') ? 24 : 0) + (touch && self.table.hasAttribute('data-column-menu') ? 36 : 0);
        var agg = c.th.getAttribute('data-total'); if (agg && AGG[agg]) head = Math.max(head, textWidth([self.fmt(c, agg)(AGG[agg](self.rows.map(function (r) { return r[c.field]; }))).replace(/\p{Nd}/gu, function (c) { return c > '9' ? c : '0'; })], c.th));   /* the total (tabular figures, all as wide as a 0) is the widest figure of its column (it was cut: “$672,4…”) */
        c.width = Math.round(Math.min(320, Math.max(self.c.min(c), data, head) + pad));
      });
      this.c.measured = true; this.sized = true;
      this.c.layout(); this.c.syncGrips && this.c.syncGrips();
    },
    /* ---------- the data ---------- */
    setRows: function (rows) {
      /* the current row's key is read from the rows it was an index into, before they are replaced (a shorter list used to throw) */
      this.keepKey = this.keepKey !== undefined ? this.keepKey : this.curKey();
      this.rows = (rows || []).slice(); this.loaded = true; this.known = {}; this.sure = false; this.c.worded = false;
      this.index = {}; for (var i = 0; i < this.rows.length; i++) this.index[this.id(this.rows[i], i)] = i;
      var ids = this.index; this.selected.forEach(function (id) { if (!(id in ids)) this.selected.delete(id); }, this);
      if (this.rows.length && !this.sized) this.size();
      return this.ask();
    },
    /* setRows, filter, search, sort and group draw once however many are called together (GitHub #56, decision 0138): after the
       app's own script, or as soon as anything of the table is read (view, items, a row, the selection); now() draws at once,
       for a script that reads the page's own rows right after. quiet: no view event; 1: the same rows in the same order, only written again (other
       words, another direction), so nothing is filtered or sorted */
    ask: function (quiet) {
      var self = this; if (!quiet) this.told = false;
      this.same = quiet === 1 && (!this.due || this.same);
      if (!this.due) { this.due = true; Promise.resolve().then(function () { self.now(); }); }
      return this;
    },
    now: function () { if (this.due) this.draw(this.told !== false); return this; },
    filter: function (fn) { this.pred = fn || null; return this.ask(); },
    search: function (q, fields) { this.query = S4.util.fold(q); this.searchFields = fields || null; return this.ask(); },
    sort: function (field, dir) {
      this.sortBy = field && dir && dir !== 'none' ? { field: field, dir: dir } : null;
      this.c.cols.forEach(function (c) { if (c.th.hasAttribute('aria-sort')) c.th.setAttribute('aria-sort', this.sortBy && c.field === field ? dir : 'none'); }, this);
      return this.ask();
    },
    group: function (field) {
      if ((field || null) === this.groupBy) return this;   /* grouped that way already */
      this.groupBy = field || null; this.collapsed.clear(); return this.ask();
    },
    /* indices of the rows that pass the filter and search, in sort order */
    compute: function () {
      var rows = this.rows, pred = this.pred, q = this.query, self = this, view = [];
      var fs = this.searchFields || this.fields().map(function (c) { return c.field; });
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        if (pred && !pred(r)) continue;
        if (q && hay(r, fs).indexOf(q) < 0) continue;
        view.push(i);
      }
      if (this.sortBy) { var f = this.sortBy.field, d = this.sortBy.dir === 'descending' ? -1 : 1, by = sorter(this.table); view.sort(function (a, b) { return compare(rows[a][f], rows[b][f], by) * d || a - b; }); }
      this.view = view;
      /* display items: group headers, rows, details */
      var items = [];
      var push = function (i) { items.push({ t: 'r', i: i }); if (self.expanded.has(self.id(rows[i], i))) items.push({ t: 'd', i: i }); };
      if (this.groupBy) {
        var g = this.groupBy, groups = new Map();
        view.forEach(function (i) { var k = rows[i][g] == null || rows[i][g] === '' ? '—' : String(rows[i][g]); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); });
        var keys = Array.from(groups.keys()); if (!this.sortBy || this.sortBy.field !== g) keys.sort(sorter(this.table)); else if (this.sortBy.dir === 'descending') keys.reverse();
        keys.forEach(function (k) { var list = groups.get(k); items.push({ t: 'g', key: k, list: list }); if (!self.collapsed.has(k)) list.forEach(push); });
      } else view.forEach(push);
      this.items = items;
    },
    draw: function (columns) {
      if (!this.rows) return;
      if (this.told === false) columns = false;   /* a change of what is shown is waiting: it is told, whoever draws */
      this.due = false; this.told = true;
      var keep = this.keepKey !== undefined ? this.keepKey : this.curKey(); this.keepKey = undefined;
      if (!this.same) this.compute();
      this.lengths(keep);
      this.rendered.forEach(function (tr) { tr.remove(); }); this.rendered.clear();
      this.syncAll();
      /* where it was scrolled to when last seen (nothing is read after all this is written), but no lower than the new end */
      this.offsets();
      if (this.headH == null) this.paint(); else if (this.wrap) this.put(Math.max(0, Math.min(this.y || 0, this.offs[this.items.length] + this.headH - this.viewport)), this.viewport || innerHeight, this.headH, 1);
      this.announce();
      if (columns !== true) S4.util.emit(this.table, 's4-change', { type: 'view', count: this.view.length, total: this.rows.length });
    },
    /* after compute(): how tall every item is (measured, or as its kind is), which one is current now, how many, the totals */
    lengths: function (keep) {
      this.estimate();
      this.heights = Float64Array.from(this.items, function (it) { return this.known[this.keyOf(it)] || this.est[it.t]; }, this);
      this.dirty = true;
      if (keep) { var at = this.find(keep); this.current = at >= 0 ? at : Math.min(this.current, Math.max(0, this.items.length - 1)); }
      this.table.setAttribute('aria-rowcount', this.items.length + 1 + (this.hasTotals() ? 1 : 0));
      this.totals();
    },
    /* the key of the current item, or null when there is none or its row is gone (items index the rows of the last draw) */
    curKey: function () {
      var it = this._items[this._current];
      return it && (it.t === 'g' || this.rows[it.i]) ? this.keyOf(it) : null;   /* null, never undefined: undefined means no key is waiting */
    },
    keyOf: function (it) { return it.t === 'g' ? 'g' + it.key : it.t + this.id(this.rows[it.i], it.i); },
    find: function (key) { for (var i = 0; i < this.items.length; i++) if (this.keyOf(this.items[i]) === key) return i; return -1; },
    estimate: function () {
      var row = this.rowH = this.rowH || parseFloat(S4.util.css('--s4-size-table-row', this.table)) || 52;
      this.est = this.est || { r: row, d: row * 3, g: row };
      if (!this.measuredRow) this.est.r = this.est.g = row;
    },
    /* ---------- states ---------- */
    announce: function () {
      if (this.states && S4.states && this.loaded) {
        var cur = S4.states.get(this.states);
        if (!((cur === 'error' || cur === 'offline') && this._s4loaded === this.rows)) {
          this._s4loaded = this.rows;
          var parts = this.states.querySelectorAll(':scope > [data-when]'), has = function (n) { return slice(parts).some(function (p) { return (' ' + p.getAttribute('data-when') + ' ').indexOf(' ' + n + ' ') >= 0; }); };
          var next = !this.rows.length ? 'empty' : !this.view.length && has('no-results') ? 'no-results' : 'ready';
          if (cur !== next) S4.states.set(this.states, next);
        }
      }
    },
    skeletons: function () {
      var host = this.states; if (!host) return;
      var vis = this.c.visible();
      host.querySelectorAll('[data-table-skeleton]').forEach(function (part) {
        if (part.children.length) return;
        var n = Math.max(1, +part.getAttribute('data-table-skeleton') || 6), cols = vis.filter(function (c) { return c.kind === 'field'; }).slice(0, 6), html = '<div class="s4-table-skeleton-head">' + cols.map(function () { return '<span class="s4-skeleton" data-shape="text"></span>'; }).join('') + '</div>';
        for (var i = 0; i < n; i++) html += '<div class="s4-table-skeleton-row">' + cols.map(function (c, k) { return '<span class="s4-skeleton" data-shape="text" data-w="' + [72, 88, 56, 64, 80, 48][(i + k) % 6] + '"></span>'; }).join('') + '</div>';
        part.classList.add('s4-table-skeleton'); part.style.setProperty('--_cols', String(cols.length));
        part.innerHTML = html; part.setAttribute('aria-hidden', 'true');
        part.querySelectorAll('[data-w]').forEach(function (x) { x.style.inlineSize = x.dataset.w + '%'; });
      });
    },
    /* ---------- painting what is on screen ---------- */
    schedule: function () { var self = this; S4.util.measure(this.looks = this.looks || function () { self.now(); return self.look(); }); },
    offsets: function () {
      if (!this.dirty) return;
      var n = this.items.length, o = this.offs = new Float64Array(n + 1);
      for (var i = 0; i < n; i++) o[i + 1] = o[i] + this.heights[i];
      this.dirty = false;
    },
    at: function (y) { var o = this.offs, lo = 0, hi = this.items.length - 1; while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (o[mid] <= y) lo = mid; else hi = mid - 1; } return Math.max(0, lo); },
    paint: function () { var put = this.look(); if (put) put(); },
    /* the reads of one frame: how tall the rows drawn last are (each once a width), where the scroller is, how tall it is and
       where the body starts in it. Returns the writes. GitHub #55: rows used to be measured in the frame that wrote them,
       a layout of the page for every step of a scroll; they are now measured in the next one, already laid out */
    look: function () {
      if (!this.wrap || !this.heights) return;
      /* on paper the wrap is not a scroller and grows to hold every row: drawing for that height drew them all (the page a
         million pixels tall, and WebKit's ResizeObserver looping). Paper prints the rows that are drawn (README), so the drawn
         rows stay; a page opened straight into print draws one screenful (issue 124) */
      var on = paper(), self = this, w = this.wrap;
      if (on && this.rendered.size) return;
      var hs = this.heightsNow();
      var top = this.y = w.scrollTop, h = this.viewport || (this.viewport = on ? innerHeight : w.clientHeight), headH = this.headH != null ? this.headH : (this.headH = this.body.offsetTop);
      return function () { self.learn(hs); self.put(top, h, headH); };
    },
    /* the drawn rows not measured at this width: [index, height] */
    heightsNow: function () {
      var out = [], self = this;
      this.rendered.forEach(function (tr, key) { if (!self.known[key]) out.push([+tr.dataset.n, tr.getBoundingClientRect().height]); });
      return out;
    },
    learn: function (hs) {
      var self = this, changed = false;
      hs.forEach(function (r) {
        var it = self.items[r[0]], hgt = r[1]; if (!hgt || !it) return;
        self.known[self.keyOf(it)] = hgt;
        if (it.t !== 'd' && !self.sure) { self.est[it.t] = hgt; self.sure = self.measuredRow = true; }   /* taken again whenever the heights are read again: the first picture's may not be the last word */
        if (Math.abs(self.heights[r[0]] - hgt) > 0.5) { self.heights[r[0]] = hgt; changed = true; }
      });
      if (!changed) return;
      /* every unmeasured row of the same kind takes the new estimate, so the scrollbar settles at once */
      if (hs.length > 2) for (var i = 0; i < this.items.length; i++) if (!this.known[this.keyOf(this.items[i])]) this.heights[i] = this.est[this.items[i].t];
      this.dirty = true;
      return true;
    },
    /* the rows around top, h tall, with six more to each side: writes only. bare: without the six, which come a frame later (a table drawn afresh answers sooner) */
    put: function (top, h, headH, bare) {
      var self = this; this.offsets();
      var n = this.items.length, y0 = Math.max(0, top - headH), over = bare ? 0 : 6;
      var first = n ? Math.max(0, this.at(y0) - over) : 0, last = n ? Math.min(n - 1, this.at(y0 + h) + over) : -1;
      /* the row with the focus stays drawn however far it is scrolled away, by itself, so the keyboard never loses its place;
         what lies between it and the view is one spacer, as above and below (it used to be up to 200 rows: a scroll after a click crawled) */
      var a = document.activeElement, f = -1, want = new Map(), add = function (i) { want.set(self.keyOf(self.items[i]), i); };
      this.rendered.forEach(function (tr, key) { if (tr.contains(a)) { f = +tr.dataset.n; if (!self.items[f] || self.keyOf(self.items[f]) !== key) f = self.find(key); } });   /* rows may have come or gone above it */
      this.first = first; this.last = last; if (f >= first && f <= last) f = -1; this.far = f;
      if (f >= 0 && f < first) add(f);
      for (var i = first; i <= last; i++) add(i);
      if (f > last) add(f);
      this.rendered.forEach(function (tr, key) { if (!want.has(key)) { tr.remove(); this.rendered.delete(key); } }, this);
      if (f < 0 || this.top.nextSibling === this.mid) this.mid.remove();
      var cursor = this.top.nextSibling, fresh = [], lay = function (tr) { if (tr === cursor) cursor = cursor.nextSibling; else self.body.insertBefore(tr, cursor); };
      want.forEach(function (i, key) {
        var tr = this.rendered.get(key);
        if (f >= 0 && i === (f < first ? first : f)) lay(this.mid);
        if (!tr) { tr = this.make(this.items[i], i); this.rendered.set(key, tr); fresh.push(tr); }
        else if (+tr.dataset.n !== i) this.renumber(tr, i);
        lay(tr);
      }, this);
      this.spacers();
      this.roving();
      /* the first rows at a width tell how tall a row is: read at once, so the scrollbar is right from the first picture */
      if (fresh.length && !this.measuredRow && this.learn(this.heightsNow())) this.spacers();
      if (fresh.length && !this.soon) { this.soon = requestAnimationFrame(function () { self.soon = 0; self.schedule(); }); }   /* their heights are read once this picture is laid out, not before */
      if (fresh.length && this.onPaint) this.onPaint(fresh);
    },
    /* the room of the rows that are not drawn: above and below the ones that are, and between them and a focused row far from them */
    spacers: function () {
      this.offsets();
      var o = this.offs, a = this.first, z = this.last, f = this.far, up = f >= 0 && f < a, down = f > z;
      var set = function (tr, from, to) { var css = tr.firstChild.style, v = Math.round(o[to]) - Math.round(o[from]) + 'px'; if (css.blockSize !== v) css.blockSize = v; };
      set(this.top, 0, up ? f : a); set(this.bottom, (down ? f : z) + 1, this.items.length);
      if (up) set(this.mid, f + 1, a); if (down) set(this.mid, z + 1, f);
    },
    renumber: function (tr, i) { tr.dataset.n = String(i); tr.setAttribute('aria-rowindex', i + 2); },
    /* ---------- one row ---------- */
    make: function (it, n) {
      var tr = document.createElement('tr'), vis = this.c.visible(), self = this;
      tr.dataset.n = String(n); tr.setAttribute('aria-rowindex', n + 2);
      if (it.t === 'g') {
        tr.className = 's4-table-group';
        var collapsed = this.collapsed.has(it.key), firstField = vis.find(function (c) { return c.kind === 'field'; });
        tr.dataset.key = it.key; tr.tabIndex = -1;
        tr.innerHTML = vis.map(function (c) {
          var pin = self.c.style(c);
          if (c === firstField) return '<th scope="rowgroup"' + pin + '><button type="button" class="s4-table-group-toggle" aria-expanded="' + !collapsed + '" tabindex="-1">' + icon('chevron-down') + '<span class="s4-table-group-name">' + esc(it.key) + '</span><span class="s4-table-group-count">' + self.W('{n}', { n: it.list.length }) + '</span></button></th>';
          var agg = c.th.getAttribute('data-total');
          if (agg && AGG[agg] && c.kind === 'field') { var vals = it.list.map(function (i) { return self.rows[i][c.field]; }); return '<td class="s4-num"' + pin + ' data-label="' + esc(c.label) + '">' + esc(self.fmt(c, agg)(AGG[agg](vals))) + '</td>'; }
          return '<td' + pin + ' data-label=""></td>';
        }).join('');
        this.c.place(tr); return tr;
      }
      var row = this.rows[it.i], id = this.id(row, it.i);
      tr.dataset.id = id;
      if (it.t === 'd') {
        tr.className = 's4-table-detail';
        tr.id = this.detailId(id);
        var html = this.opts.detail ? this.opts.detail(row) : '';
        tr.innerHTML = '<td colspan="' + vis.length + '" data-label=""><div class="s4-table-detail-body">' + (typeof html === 'string' ? html : '') + '</div></td>';
        if (html && typeof html !== 'string') tr.querySelector('.s4-table-detail-body').appendChild(html);
        /* the columns folded to fit (decision 0083) are read here, under the app's own details */
        var folded = this.c.folded();
        if (folded.length) {
          var dl = S4.util.el('dl', 's4-table-folded'); dl.setAttribute('aria-label', self.W('Folded columns'));
          dl.innerHTML = folded.map(function (c) { var v = row[c.field], custom = self.opts.cell && self.opts.cell[c.field]; return '<div><dt>' + esc(c.label) + '</dt><dd>' + (custom ? custom(v, row) : esc(self.fmt(c)(v))) + '</dd></div>'; }).join('');
          tr.querySelector('.s4-table-detail-body').appendChild(dl);
        }
        return tr;
      }
      tr.tabIndex = -1;
      if (this.selected.has(id)) tr.setAttribute('data-picked', '');
      if (this.multi()) tr.setAttribute('aria-selected', this.selected.has(id));
      var name = this.name(row), cells = [];
      for (var k = 0; k < vis.length; k++) cells.push(this.cell(vis[k], row, id, name));
      tr.innerHTML = cells.join(''); tr._s4c = cells; this.c.place(tr);
      if (this.opts.row) this.opts.row(tr, row);
      /* one Tab stop for the whole table (the current row): what is inside a row is reached with the arrow keys */
      tr.querySelectorAll('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])').forEach(function (x) { x.tabIndex = -1; });
      return tr;
    },
    /* decision 0099: a row's values as plain text, one per column shown (null for the select, details and actions columns),
       as its cells read; the copy pack copies rows and ranges from it, drawn or not. whole: with the columns folded to fit
       too (a copied row is the whole row, however narrow the window) */
    plain: function (row, whole) {
      var self = this, d = document.createElement('div');
      return (whole ? this.c.cols.filter(function (c) { return !c.hidden; }) : this.c.visible()).map(function (c) {
        if (c.kind !== 'field') return null;
        var v = row[c.field], custom = self.opts.cell && self.opts.cell[c.field];
        if (!custom) return self.fmt(c)(v);
        var h = custom(v, row); if (typeof h === 'string') d.innerHTML = h; else { d.textContent = ''; if (h) d.appendChild(h); }
        return d.textContent.trim();
      });
    },
    /* said (what a copy took) with what it left out: the hidden columns between the shown ones a and b, or those of whole rows */
    missed: function (said, a, b) {
      var v = this.c.visible(), all = this.c.cols, whole = a == null;
      var n = (whole ? all : all.slice(all.indexOf(v[a]), all.indexOf(v[b]) + 1)).filter(function (c) { return c.kind === 'field' && (c.hidden || (!whole && c.folded)); }).length;
      return n ? this.W(['{what}, {n} hidden column left out', '{what}, {n} hidden columns left out'], { n: n, what: said }) : said;
    },
    name: function (row) {
      var p = this.c.cols.find(function (c) { return c.th.hasAttribute('data-primary'); }) || this.fields()[0];
      return p ? String(row[p.field] == null ? '' : row[p.field]) : '';
    },
    detailId: function (id) { return (this.table.id || 's4t') + '-detail-' + String(id).replace(/[^\w-]/g, '_'); },
    cell: function (c, row, id, name) {
      var pin = this.c.style(c), W = this.W;
      if (c.kind === 'check') return '<td data-check' + pin + '><label class="s4-checkbox"><input type="checkbox" tabindex="-1" aria-label="' + esc(W('Select {name}', { name: name })) + '"' + (this.selected.has(id) ? ' checked' : '') + '><span class="s4-checkbox-box"></span></label></td>';
      if (c.kind === 'expand') { var open = this.expanded.has(id); return '<td data-row-expand data-label=""' + pin + '><button type="button" class="s4-icon-button s4-table-expand" data-size="xs" tabindex="-1" aria-expanded="' + open + '" aria-controls="' + this.detailId(id) + '" aria-label="' + esc(W('Details for {name}', { name: name })) + '">' + icon('chevron-down') + '</button></td>'; }
      if (c.kind === 'actions') return '<td data-row-actions data-label=""' + pin + '><button type="button" class="s4-icon-button s4-table-row-menu" data-size="xs" tabindex="-1" aria-haspopup="menu" aria-expanded="false"' + (this.menu ? ' aria-controls="' + this.menu.id + '"' : '') + ' aria-label="' + esc(W('Actions for {name}', { name: name })) + '">' + icon('more-vert') + '</button></td>';
      var v = row[c.field], th = c.th, cls = isNum(th) ? ' class="s4-num"' : '';
      var attrs = cls + pin + ' data-label="' + esc(c.label) + '"' + (th.hasAttribute('data-primary') ? ' data-primary' : '') + (th.hasAttribute('data-wrap') ? ' data-wrap' : '') + (this.cellAttrs ? this.cellAttrs(c) : '');
      var edit = th.getAttribute('data-edit');
      if (edit != null && !this.cellAttrs) {
        var shown = this.typed(v);
        return '<td' + attrs + ' data-edit tabindex="-1"><input class="s4-table-input" tabindex="-1" autocomplete="off"' + (edit === 'number' ? ' inputmode="decimal"' : '') + ' aria-label="' + esc(W('{a}, {b}', { a: c.label, b: name })) + '" value="' + esc(shown) + '"></td>';
      }
      var custom = this.opts.cell && this.opts.cell[c.field];
      var body = custom ? custom(v, row) : esc(this.fmt(c)(v));
      return '<td' + attrs + '>' + body + '</td>';
    },
    /* a value as it is typed: a number with this language's decimal mark, no thousands */
    typed: function (v) { return v == null ? '' : typeof v === 'number' ? S4.util.intl(this.table, 'NumberFormat', { useGrouping: false, maximumFractionDigits: 20 }).format(v) : String(v); },
    /* ---------- totals footer (sticky): only when a column asks for one ---------- */
    hasTotals: function () { return this.fields().some(function (c) { return c.th.hasAttribute('data-total'); }) && !this.table.hasAttribute('data-no-totals'); },
    totals: function () {
      var t = this.table, foot = t.tFoot;
      if (!this.hasTotals()) { if (foot && foot.hasAttribute('data-s4')) foot.remove(); return; }
      if (!foot) { foot = t.createTFoot(); foot.setAttribute('data-s4', ''); }
      var vis = this.c.visible(), rows = this.rows, view = this.view, self = this, first = vis.find(function (c) { return c.kind === 'field'; }), W = this.W, own = this.opts.noun, nouns = this.opts.nouns;
      if (nouns && nouns.trim) nouns = { one: own || W('row'), other: nouns };
      foot.innerHTML = '<tr aria-rowindex="' + (this.items.length + 2) + '">' + vis.map(function (c) {
        var pin = self.c.style(c), agg = c.th.getAttribute('data-total');
        if (c === first) return '<th scope="row"' + pin + '>' + esc(W('Total')) + ' <span class="s4-table-foot-count">' + esc(nouns || own ? W('{n} {noun}', { n: view.length, noun: W.title(W.form(nouns || { one: own, other: own }, view.length)) }) : W(['{n} Row', '{n} Rows'], { n: view.length })) + '</span></th>';
        if (agg && AGG[agg]) { var v = AGG[agg](view.map(function (i) { return rows[i][c.field]; })); return '<td class="s4-num"' + pin + ' data-label="' + esc(agg === 'avg' ? W('Average {name}', { name: c.label }) : agg === 'count' ? W('Count of {name}', { name: c.label }) : c.label) + '">' + esc(self.fmt(c, agg)(v)) + '</td>'; }
        return '<td' + pin + ' data-label=""></td>';
      }).join('') + '</tr>'; this.c.place(foot.rows[0]);
    },
    /* ---------- focus: one row is in the Tab order; arrows move ---------- */
    roving: function () {
      var cur = Math.min(this.current, this.items.length - 1), self = this, set = false;
      var want = null;
      this.rendered.forEach(function (tr) { if (+tr.dataset.n === cur && !tr.classList.contains('s4-table-detail')) want = tr; });
      if (!want) { var firstTr = this.top.nextElementSibling; if (firstTr && firstTr !== this.bottom && !firstTr.classList.contains('s4-table-detail')) want = firstTr; }
      /* only touch the rows that change: an attribute written each frame would restyle every row */
      if (this.tabRow && this.tabRow !== want && this.tabRow.tabIndex !== -1) this.tabRow.tabIndex = -1;
      if (want && want.tabIndex !== 0) want.tabIndex = 0;
      this.tabRow = want;
    },
    row: function (n) { var it = this.items[n]; return it ? this.rendered.get(this.keyOf(it)) : null; },
    go: function (n, cellTarget) {
      n = Math.max(0, Math.min(this.items.length - 1, n));
      if (this.items[n] && this.items[n].t === 'd') n += n > this.current ? 1 : -1;
      n = Math.max(0, Math.min(this.items.length - 1, n));
      this.current = n;
      this.reveal(n);
      var tr = this.row(n); if (!tr) return;
      this.roving();
      tr.focus({ preventScroll: true });
    },
    /* scroll so item n is in view (under the sticky header, above the sticky footer), then draw */
    reveal: function (n) {
      this.offsets();
      var w = this.wrap, headH = this.table.tHead ? this.table.tHead.getBoundingClientRect().height : 0, footH = this.table.tFoot ? this.table.tFoot.getBoundingClientRect().height : 0;
      var y = this.offs[n] + (this.headH || 0), h = this.heights[n], top = w.scrollTop, view = w.clientHeight;
      if (y - headH < top) w.scrollTop = y - headH;
      else if (y + h > top + view - footH) w.scrollTop = y + h - view + footH;
      this.paint();
    },
    targets: function (tr) { return slice(tr.querySelectorAll('td[data-edit], button, a[href], input[type="checkbox"]')).filter(function (t) { return !t.closest('td[data-edit]') || t.matches('td[data-edit]'); }); },
    activate: function (tr) {
      var it = this.items[+tr.dataset.n]; if (!it || it.t !== 'r') return;
      var row = this.rows[it.i], open = tr.querySelector('[data-page-open], a[href]');
      if (open) open.click();
      S4.util.emit(tr, 's4-select', { row: tr, data: row });
    },
    /* ---------- selection (decision 0078): the shared model in core, keyed by row id, so it lives in the data and
       survives virtual scrolling, sorting and filtering. A table selects several when it has a select column. ---------- */
    multi: function () { return !!this.table.querySelector('thead [data-check]'); },
    selectModel: function () {
      var self = this;
      this.sel = S4.util.multiselect({
        el: this.table,
        multi: function () { return self.multi(); },
        count: function () { return self.items.length; },
        key: function (n) { var it = self.items[n]; return self.id(self.rows[it.i], it.i); },
        skip: function (n) { return !self.items[n] || self.items[n].t !== 'r'; },
        index: function (id) { return self.find('r' + id); },
        every: function () { return self.view.map(function (i) { return self.id(self.rows[i], i); }); },   /* every row the filter shows, drawn or not */
        focus: function (n) { self.go(n); return self.current; },
        page: function () { return self.pageSize(); },
        apply: function (added, removed) { added.forEach(function (id) { self.paintPick(id, true); }); removed.forEach(function (id) { self.paintPick(id, false); }); },
        changed: function (d) { self.selectionChanged(d); }
      });
      this.selected = this.sel.selected;
    },
    pageSize: function () { return Math.max(1, Math.floor((this.wrap ? this.wrap.clientHeight : 480) / (this.est ? this.est.r : 52)) - 2); },
    paintPick: function (id, on) {
      var tr = this.rendered.get('r' + id);
      if (tr) { tr.toggleAttribute('data-picked', on); tr.setAttribute('aria-selected', on); var b = tr.querySelector('[data-check] input'); if (b) b.checked = on; }
    },
    /* one row on or off (or flipped), without the event: pick() then selectionChanged(), or use select() */
    pick: function (id, on) {
      id = String(id); if (on === undefined) on = !this.selected.has(id);
      if (on) this.selected.add(id); else this.selected.delete(id);
      this.paintPick(id, on);
    },
    /* selected rows the filter or search hides now (they stay selected; the count says so) */
    hiddenPicks: function () {
      if (!this.selected.size) return 0;
      var shown = 0, self = this; this.view.forEach(function (i) { if (self.selected.has(self.id(self.rows[i], i))) shown++; });
      return this.selected.size - shown;
    },
    syncAll: function () {
      var a = this.table.querySelector('thead [data-check] input'), self = this;
      var n = this.view.reduce(function (k, i) { return k + (self.selected.has(self.id(self.rows[i], i)) ? 1 : 0); }, 0);
      if (a) { a.checked = n > 0 && n === this.view.length; a.indeterminate = n > 0 && n < this.view.length; }
      var count = this.selected.size, hidden = count - n;
      if (this.bar) {
        var c = this.bar.querySelector('[data-selection-count]');
        if (c && count) S4.transition.roll(c, this.W(hidden ? '{n} Selected, {m} Not Shown' : '{n} Selected', { n: count, m: hidden }));
        if (!count) S4.util.release(this.bar, this.tabRow && this.tabRow.isConnected ? this.tabRow : this.row(Math.max(0, Math.min(this.current, this.items.length - 1))));   /* its Delete or Clear had focus */
        S4.transition._show(this.bar, count);
      }
      /* a filter that hides selected rows says so once (they are still selected: the bar's actions include them) */
      if (hidden !== (this.saidHidden || 0)) { if (hidden && this.loaded) S4.util.say(this.W('{n} of {total} selected not shown by the filter', { n: hidden, total: count })); this.saidHidden = hidden; }
    },
    selectionChanged: function (d) {
      this.syncAll(); d = d || {};
      S4.util.emit(this.table, 's4-change', { type: 'select', rows: this.selectedRows(), ids: this.selection(), count: this.selected.size, hidden: this.hiddenPicks(), added: d.added || [], removed: d.removed || [], why: d.why || 'api' });
    },
    /* the selected ids: the shown ones in the table's order, then any the filter hides */
    selection: function () {
      var self = this, out = [], seen = {};
      this.view.forEach(function (i) { var id = self.id(self.rows[i], i); if (self.selected.has(id)) { out.push(id); seen[id] = 1; } });
      this.selected.forEach(function (id) { if (!seen[id]) out.push(id); });
      return out;
    },
    /* select(ids) replaces the selection; select(ids, { add: true }) adds; select('all') is every row the filter shows */
    select: function (ids, o) {
      if (ids === 'all') { this.sel.all('api'); return this; }
      var next = new Set(o && o.add ? this.selected : []);
      (ids || []).forEach(function (id) { if (id != null) next.add(String(id)); });
      this.sel.set(next, 'api'); return this;
    },
    selectedRows: function () { var self = this; return Array.from(this.selected).map(function (id) { return self.rows[self.index[id]]; }).filter(Boolean); },
    /* ---------- expand ---------- */
    expand: function (id, open) {
      id = String(id); if (open === undefined) open = !this.expanded.has(id);
      if (open === this.expanded.has(id)) return;
      var self = this, tr = this.rendered.get('r' + id), btn = tr && tr.querySelector('.s4-table-expand');
      if (btn) btn.setAttribute('aria-expanded', open);
      if (open) {
        this.expanded.add(id); this.redraw(1);
        var d = this.rendered.get('d' + id), body = d && d.querySelector('.s4-table-detail-body');
        if (body) S4.transition.reveal(body, { open: true }).then(function () { S4.transition.restore(body); body.style.overflow = ''; delete self.known['d' + id]; self.schedule(); });
      } else {
        var dd = this.rendered.get('d' + id), b2 = dd && dd.querySelector('.s4-table-detail-body');
        var done = function () { self.expanded.delete(id); self.redraw(1); };
        if (b2) S4.transition.reveal(b2, { open: false }).then(done); else done();
      }
      S4.util.emit(this.table, 's4-toggle', { id: id, open: open, row: this.rows[this.index[id]] });
    },
    /* recompute the items but keep every drawn row (no flash, nothing re-inserted that did not move) */
    redraw: function (kept) {
      /* asked for by the app, the rows on screen are made afresh (what cell or row would write has changed); the table's own calls keep them (round 159) */
      if (!kept) slice(this.body.querySelectorAll('tr[data-id]')).forEach(function (tr) { this.afresh(tr, tr.dataset.id); }, this);
      var keep = this.curKey();
      this.compute(); this.lengths(keep);
      this.paint();
    },
    /* ---------- editing ---------- */
    update: function (id, patch, silent) {
      var i = this.index[String(id)]; if (i == null) return;
      var row = this.rows[i]; for (var k in patch) row[k] = patch[k];
      this.afresh(this.rendered.get('r' + id), id);
      this.totals();
      if (!silent) S4.util.emit(this.table, 's4-change', { type: 'update', id: String(id), row: row, patch: patch });
    },
    /* one drawn row, or its details, made again (details that hold the focus stay as they are) */
    afresh: function (tr, id) {
      var d = tr && tr.matches('.s4-table-detail') ? 'd' : 'r', i = this.index[String(id)];
      if (tr && (d === 'r' || !tr.contains(document.activeElement))) {
        /* the row is drawn again: whatever in it had focus (or is about to: a Tab that is leaving an edited cell) keeps it, on the same cell */
        var fa = document.activeElement, spot = this.focusSpot(fa === document.body || !fa ? this.nextFocus : fa, tr); this.nextFocus = null;
        var fresh = this.make({ t: d, i: i }, +tr.dataset.n); tr.replaceWith(fresh); this.rendered.set(d + id, fresh); this.roving();
        delete this.known[d + id]; this.schedule();
        if (spot) this.focusBack(fresh, spot);
      }
    },
    /* where focus is inside a row, as something that survives the row being drawn again: { row } or { cell, k } (k-th control in the cell) */
    focusSpot: function (el, tr) {
      if (!el || !tr.contains(el)) return null;
      if (el === tr) return { row: true };
      var td = el.closest('td, th'); if (!td) return { row: true };
      var q = td.querySelectorAll('button, a[href], input'), k = [].indexOf.call(q, el);
      return { cell: td.cellIndex, k: el === td ? -1 : k };
    },
    focusBack: function (tr, spot) {
      var to = tr; if (!spot.row) { var td = tr.cells[spot.cell]; to = td || tr; if (td && spot.k >= 0 && !td.matches('[data-edit]')) to = td.querySelectorAll('button, a[href], input')[spot.k] || td; }
      if (to.tabIndex < 0 && !to.hasAttribute('tabindex')) to.setAttribute('tabindex', '-1');
      to.focus({ preventScroll: true });
    },
    /* Returns the removed rows. Decision 0076: the array also says where each one was (`.at`, indices in the rows before the
       removal), so restore(rows) puts them back in place; Undo never moves a record to the end. */
    remove: function (ids) {
      var gone = {}; (ids || []).forEach(function (id) { gone[String(id)] = true; });
      var self = this, removed = [], at = [], had = this.focusedRow();
      this.keepKey = this.curKey();   /* before the rows change under the items */
      this.rows = this.rows.filter(function (r, i) { var g = gone[self.id(r, i)]; if (g) { removed.push(r); at.push(i); } return !g; });
      ids.forEach(function (id) { self.selected.delete(String(id)); self.expanded.delete(String(id)); });
      this.setRows(this.rows); this.selectionChanged();
      removed.at = at;
      if (had && (document.activeElement === document.body || !document.body.contains(document.activeElement))) this.keepPlace();
      return removed;
    },
    /* the rows come back where they were (rows from remove(), or { row, index } pairs); focus stays where it is */
    restore: function (removed, atList) {
      var at = atList || removed.at || [], rows = this.rows.slice();
      removed.forEach(function (r, k) { var i = at[k]; if (i == null || i > rows.length) i = rows.length; rows.splice(i, 0, r); });
      var had = this.focusedRow(); this.setRows(rows); this.selectionChanged();
      if (had && (document.activeElement === document.body || !document.body.contains(document.activeElement))) this.keepPlace();
      return this;
    },
    focusedRow: function () { var a = document.activeElement; return a && this.table.contains(a) ? a.closest('tbody tr') : null; },
    /* a row that held focus went away: the nearest row takes it (the keyboard keeps its place in the table), else the table's own stop */
    keepPlace: function () {
      var n = Math.max(0, Math.min(this.items.length - 1, this.current)); if (this.items[n] && this.items[n].t === 'd') n = Math.max(0, n - 1);
      var tr = this.items.length ? (this.reveal(n), this.row(n)) : null;
      if (tr) { this.current = n; this.roving(); tr.focus({ preventScroll: true }); } else if (this.wrap && !this.wrap.contains(document.activeElement)) { S4.util.land(); }
    },
    /* what was typed or pasted, as a value: { value }, or { refuse: 'the words that say why' }. The app's own reader for a column
       (options.parse[field](text, row) -> a value, or { refuse: 'Needs a time, like 07:42' }) comes first */
    read: function (c, raw, row) {
      var own = this.opts.parse && this.opts.parse[c.field], th = c.th, W = this.W, no = function (why, n) { return { refuse: W(why, { name: c.label, n: n }) }; };
      if (raw === '' && th.hasAttribute('data-required')) return no(/* words */ '{name} can’t be empty');
      if (own) { var v = own(raw, row); return v && v.refuse ? v : { value: v }; }
      if (th.getAttribute('data-edit') !== 'number') return { value: raw };
      if (raw === '') return { value: null };
      var n = S4.util.number(this.table, raw), min = th.getAttribute('data-min'), max = th.getAttribute('data-max');
      if (isNaN(n)) return no(/* words */ '{name} needs a number');
      if (th.getAttribute('data-format') === 'integer' && n % 1) return no(/* words */ '{name} needs a whole number');
      if (min !== null && n < +min) return no(/* words */ '{name} can’t be less than {n}', +min);
      if (max !== null && n > +max) return no(/* words */ '{name} can’t be more than {n}', +max);
      return { value: n };
    },
    commit: function (input) {
      var td = input.closest('td'), tr = td.closest('tr'), it = this.items[+tr.dataset.n]; if (!it) return;
      var c = this.c.visible()[td.cellIndex], row = this.rows[it.i], id = this.id(row, it.i), before = row[c.field];
      var raw = input.value.trim(), W = this.W; if (raw === this.typed(before).trim()) return;
      var got = this.read(c, raw, row), val = got.value;
      if (got.refuse) {
        /* a refusal is shown (decision 0076): the field says so to a screen reader, the old value comes back, a message says why */
        input.value = this.typed(before); input.setAttribute('aria-invalid', 'true');
        S4.snackbar(raw ? W('{why}. “{text}” was not saved.', { why: got.refuse, text: raw }) : got.refuse + (/[.!?。؟।]$/.test(got.refuse) ? '' : W('.^ends a sentence')));
        return;
      }
      if (String(val == null ? '' : val) === String(before == null ? '' : before)) return;
      var self = this, patch = {}; patch[c.field] = val;
      var put = function (to, was, undo) { return function () { patch[c.field] = to; self.update(id, patch, true); S4.util.emit(self.table, 's4-change', { type: 'edit', id: id, field: c.field, value: to, previous: was, row: row, undo: undo }); }; };
      put(val, before)();
      S4.snackbar({ el: this.table, text: W('{name} changed', { name: c.label }), undo: put(before, val, true), redo: put(val, before) });
    },
    /* ---------- events ---------- */
    wire: function () {
      var self = this, t = this.table;
      t.addEventListener('click', function (e) {
        var sortBtn = e.target.closest('.s4-table-sort');
        if (sortBtn && t.tHead.contains(sortBtn)) {
          var th = sortBtn.closest('th[aria-sort]'), f = self.c.cols.find(function (c) { return c.th === th; }); if (!f) return;
          var next = { none: 'ascending', ascending: 'descending', descending: 'none' }[th.getAttribute('aria-sort')] || 'ascending';
          self.sort(f.field, next);
          S4.util.emit(t, 's4-change', { type: 'sort', field: f.field, label: f.label, direction: next });
          return;
        }
        var tr = e.target.closest('tbody tr'); if (!tr || !self.body.contains(tr)) return;
        var n = +tr.dataset.n, it = self.items[n]; if (!it) return;
        if (it.t === 'g') { var k = it.key; if (self.collapsed.has(k)) self.collapsed.delete(k); else self.collapsed.add(k); self.current = n; self.redraw(1); var g = self.row(n); if (g) g.focus({ preventScroll: true }); return; }
        if (it.t !== 'r') return;
        self.current = n; self.roving();
        var id = self.id(self.rows[it.i], it.i);
        var exp = e.target.closest('.s4-table-expand'); if (exp) { self.expand(id); return; }
        var menuBtn = e.target.closest('.s4-table-row-menu');
        if (menuBtn && self.menu) { self.menuRow = self.rows[it.i]; self.menuId = id; if (self.menu.matches(':popover-open') && self.menu._s4anchor === menuBtn) S4.menu.close(self.menu); else S4.menu.open(self.menu, menuBtn); return; }
        /* a row's own checkbox adds or removes that row (Shift: the range from the anchor), never clearing the others; it takes
           focus, as a click on its label gave it (GitHub #18: the click now lands on the box itself, and a Shift+click's
           mousedown takes no focus, so its row would not be the focused one) */
        var box = e.target.closest('[data-check] input[type="checkbox"]');
        if (box) { box.focus({ preventScroll: true }); if (self.multi()) { if (e.shiftKey) self.sel.extend(n, e.ctrlKey || e.metaKey, 'range'); else self.sel.toggle(n, box.checked, 'toggle'); } return; }
        if (e.target.closest('[data-check]')) return;
        if (e.target.closest('a, button, input, label, select, textarea')) return;
        if (e.s4Handled) return;   /* a cell the copy pack copied (data-copy-cells, decision 0099) */
        if (self.multi()) {
          /* decision 0078: a mouse click selects the row (Shift, Ctrl and both as in a file manager; double-click or Enter
             opens it); a finger opens it, and while rows are picked a tap picks (select several on touch, unchanged) */
          if (self.pointer !== 'touch' && self.pointer !== 'pen') { self.sel.click(e, n, 'select'); tr.focus({ preventScroll: true }); return; }
          if (self.selected.size || e.ctrlKey || e.metaKey || e.shiftKey) { self.sel.click(e, n, 'toggle'); return; }
        }
        self.activate(tr);
      });
      t.addEventListener('pointerdown', function (e) { self.pointer = e.pointerType; }, true);
      t.addEventListener('dblclick', function (e) {
        var tr = e.target.closest('tbody tr'); if (!tr || !self.body.contains(tr) || !self.multi() || self.pointer === 'touch') return;
        if (e.target.closest('a, button, input, label, select, textarea, [data-check]')) return;
        var it = self.items[+tr.dataset.n]; if (it && it.t === 'r') self.activate(tr);
      });
      t.addEventListener('change', function (e) {
        var box = e.target; if (!box.matches('thead [data-check] input[type="checkbox"]')) return;
        /* Select All picks exactly the rows the filter shows; off clears */
        if (box.checked) self.sel.all('all'); else self.sel.clear('clear');
      });
      /* editing: a real input that reads as text. Enter (or leaving it) saves, Escape puts it back */
      t.addEventListener('keydown', function (e) {
        var input = e.target.closest && e.target.closest('.s4-table-input');
        if (input) {
          if (e.key === 'Enter') { e.preventDefault(); var td0 = input.closest('td'), tr0 = td0.closest('tr'), ci = td0.cellIndex; self.commit(input); var tr1 = self.row(+tr0.dataset.n) || tr0; (tr1.cells[ci] || tr1).focus({ preventScroll: true }); }
          else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); input.value = input.defaultValue; input._s4cancel = true; input.closest('td').focus(); }
          return;
        }
        self.keys(e);
      });
      t.addEventListener('focusout', function (e) {
        var input = e.target.closest && e.target.closest('.s4-table-input');
        if (input) { if (input._s4cancel) { input._s4cancel = false; return; } self.nextFocus = e.relatedTarget; self.commit(input); self.nextFocus = null; }
      });
      t.addEventListener('input', function (e) { var input = e.target.closest && e.target.closest('.s4-table-input'); if (input) input.removeAttribute('aria-invalid'); });
      t.addEventListener('focusin', function (e) { var tr = e.target.closest && e.target.closest('tbody tr[data-n]'); if (tr && self.body.contains(tr) && !tr.classList.contains('s4-table-detail')) { self.current = +tr.dataset.n; self.roving(); } });
      if (this.menu) this.hear(this.menu, 's4-select', function (e) {
        if (!self.menuRow) return;
        S4.util.emit(t, 's4-row-action', { action: e.detail.value, row: self.menuRow, id: self.menuId });
      });
      if (this.bar) this.bar.addEventListener('click', function (e) { if (e.target.closest('[data-selection-clear]')) self.clear(); });
    },
    /* something outside the table (a menu) is heard only while the table is in the page */
    hear: function (el, type, fn, capture) { S4.util.live(this.table, function (signal) { el.addEventListener(type, fn, { signal: signal, capture: !!capture }); }); },
    clear: function () { this.sel.clear('api'); return this; },
    keys: function (e) {
      if (e.defaultPrevented) return;
      var self = this, a = document.activeElement, tr = a && a.closest && a.closest('tbody tr[data-n]');
      if (!tr || !this.body.contains(tr)) return;
      var n = +tr.dataset.n, it = this.items[n], onRow = a === tr, page = this.pageSize();
      var dir = rtl(this.table) ? -1 : 1, k = e.key;
      if (k === 'ArrowUp' && !e.shiftKey && !e.ctrlKey && !e.metaKey && n === 0 && this.headTo()) { e.preventDefault(); return; }
      if (k === 'Escape' && !onRow) { e.preventDefault(); e.stopPropagation(); tr.focus({ preventScroll: true }); return; }
      /* selecting several (decision 0078): Shift with Up, Down, PageUp, PageDown, Home or End extends the rows from the anchor,
         from the row or from a cell (Orion selects rows, never cell ranges); Ctrl with them moves without selecting; Space
         and Shift+Space on the row; Ctrl+A every row shown; Escape clears. Plain Home and End stay the row's start and end. */
      if (this.multi() && (k !== ' ' || onRow) && this.sel.keydown(e, n)) return;
      if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); this.go(n + (k === 'ArrowDown' ? 1 : -1)); return; }
      if (k === 'PageDown' || k === 'PageUp') { e.preventDefault(); this.go(n + (k === 'PageDown' ? page : -page)); return; }
      /* Ctrl+Home and Ctrl+End: the first and last row; Home and End: the start and end of this row (the grid pattern) */
      if ((k === 'Home' || k === 'End') && (e.ctrlKey || e.metaKey || it.t !== 'r')) { e.preventDefault(); this.go(k === 'Home' ? 0 : this.items.length - 1); return; }
      if (k === 'Home' || k === 'End') {
        e.preventDefault();
        var row = this.targets(tr), to = k === 'End' && row.length ? row[row.length - 1] : tr;
        to.focus({ preventScroll: true }); this.scrollCell(to === tr ? tr.cells[0] : to); return;
      }
      if (it.t === 'g') {
        if (k === 'Enter' || k === ' ' || (k === 'ArrowRight') === (dir > 0) && (k === 'ArrowRight' || k === 'ArrowLeft')) {
          var key = it.key, open = !this.collapsed.has(key), want = k === 'Enter' || k === ' ' ? !open : (k === 'ArrowRight') === (dir > 0);
          e.preventDefault(); if (want !== open) { if (want) this.collapsed.delete(key); else this.collapsed.add(key); this.redraw(1); var g = this.row(n); if (g) g.focus({ preventScroll: true }); }
        }
        return;
      }
      if (it.t !== 'r') return;
      var ts = this.targets(tr), ti = ts.indexOf(a.closest('td[data-edit]') || a);
      var fwd = (k === 'ArrowRight' && dir > 0) || (k === 'ArrowLeft' && dir < 0), back = (k === 'ArrowLeft' && dir > 0) || (k === 'ArrowRight' && dir < 0);
      if (fwd && ts.length) { e.preventDefault(); var nx = ts[Math.min(ts.length - 1, ti + 1)]; nx.focus({ preventScroll: true }); this.scrollCell(nx); return; }
      if (back) { e.preventDefault(); if (ti <= 0) { tr.focus({ preventScroll: true }); this.scrollCell(tr.cells[0]); } else { ts[ti - 1].focus({ preventScroll: true }); this.scrollCell(ts[ti - 1]); } return; }
      if (onRow) {
        var id = this.id(this.rows[it.i], it.i);
        if (k === 'Enter') { e.preventDefault(); this.activate(tr); return; }
        if (k === 'F10' && e.shiftKey || k === 'ContextMenu') { var m = tr.querySelector('.s4-table-row-menu'); if (m) { e.preventDefault(); m.click(); } return; }
        if ((k === '+' || k === '-') && tr.querySelector('.s4-table-expand')) { e.preventDefault(); this.expand(id, k === '+'); return; }
      }
      /* a cell that edits: Enter puts the cursor in it (a key press is the person asking, decision 0049) */
      if (a.matches('td[data-edit]') && (k === 'Enter' || k === 'F2')) { e.preventDefault(); var inp = a.querySelector('input'); inp.defaultValue = inp.value; inp.focus({ preventScroll: true }); inp.select(); return; }
      if (a.matches('td[data-edit], button') && k === 'Enter' && a.tagName === 'BUTTON') return;   /* buttons press themselves */
    },
    scrollCell: function (el) {
      var w = this.wrap, r = el.getBoundingClientRect(), wr = w.getBoundingClientRect();
      var pinS = 0, pinE = 0;
      this.table.querySelectorAll('thead th[data-pin="start"]').forEach(function (th) { pinS += th.getBoundingClientRect().width; });
      this.table.querySelectorAll('thead th[data-pin="end"]').forEach(function (th) { pinE += th.getBoundingClientRect().width; });
      if (el.closest('[data-pin]')) return;
      var ltr = !rtl(w), left = ltr ? wr.left + pinS : wr.left + pinE, right = ltr ? wr.right - pinE : wr.right - pinS;
      if (r.left < left) w.scrollLeft -= left - r.left; else if (r.right > right) w.scrollLeft += r.right - right;
    },
    /* ---------- the header: one Tab stop, arrows move along it (WAI-ARIA grid) ---------- */
    headTargets: function () {
      var row = this.table.tHead && this.table.tHead.rows[this.table.tHead.rows.length - 1]; if (!row) return [];
      return slice(row.querySelectorAll('input, button, a[href], .s4-table-grip')).filter(function (x) { return !x.disabled && !x.closest('th[hidden]') && x.getClientRects().length; });
    },
    /* the grid's header keys are not on screen anywhere, so they are said: aria-description on the table for a screen reader,
       and a short line under the wrap that fades in while the keyboard is inside the table (decision 0067). data-hint="off"
       on the table leaves the visible line out (the description stays). */
    /* the line of its own a table has under its wrap already, or null */
    under: function (sel) { for (var n = this.wrap.nextElementSibling; n && n.matches('.s4-table-hint, .s4-table-more'); n = n.nextElementSibling) if (n.matches(sel)) return n; return null; },
    hint: function () {
      var t = this.table, W = this.W;
      var many = this.multi();
      if (!t.hasAttribute('aria-description')) W.to(t, 'aria-description', many ? 'Arrow keys move between rows and cells. Space selects a row; Shift with Up, Down, Home, End or a click selects a range; Ctrl with a click adds or removes one, with the arrows moves without selecting; Ctrl+A selects every row shown; Escape clears. Up from the first row reaches the column headers: Left and Right move between each column\'s sort, options and resize controls, and Down returns to the rows.' : 'Arrow keys move between rows and cells. Up from the first row reaches the column headers: Left and Right move between each column\'s sort, options and resize controls, and Down returns to the rows.');
      if (t.getAttribute('data-hint') === 'off' || !this.wrap || this.under('.s4-table-hint')) return;
      var h = S4.util.el('p', 's4-table-hint'); h.setAttribute('aria-hidden', 'true');
      W.to(h, '', many ? 'Shift with the arrows or a click selects a range, Ctrl adds one, Ctrl+A selects all. Up from the first row reaches the column headers: Left and Right choose sort, options or resize, Down comes back.' : 'Up from the first row reaches the column headers: Left and Right choose sort, options or resize, Down comes back.');
      var wrap = this.wrap, self = this;
      S4.util.stand(wrap, h, function () { (self.under('.s4-table-more') || wrap).after(h); }); ringOf(wrap);
      /* a touch screen with a keyboard (decision 0069): the line stays out of the way until a navigation key is pressed inside
         the table, whatever the pointer, then it shows like anywhere else (data-keys, table.css) */
      wrap.addEventListener('keydown', function onKey(e) {
        if (!/^(Arrow(Up|Down|Left|Right)|Tab|Home|End|PageUp|PageDown)$/.test(e.key)) return;
        h.setAttribute('data-keys', ''); wrap.removeEventListener('keydown', onKey);
      });
    },
    headRove: function (to) {
      var ts = this.headTargets(); if (!ts.length) return;
      if (to && ts.indexOf(to) >= 0) this.headCur = to;
      if (!this.headCur || ts.indexOf(this.headCur) < 0) this.headCur = ts[0];
      var cur = this.headCur, row = cur.closest('tr');
      /* every header control leaves the Tab order, shown or not (a hidden one may show at another width), but one */
      slice(row.querySelectorAll('input, button, a[href], .s4-table-grip')).forEach(function (x) { var want = x === cur ? 0 : -1; if (x.tabIndex !== want) x.tabIndex = want; });
    },
    /* to the header from the body (Up on the first row) */
    headTo: function () { this.headRove(); if (!this.headCur) return false; this.headCur.focus({ preventScroll: true }); return true; },
    headKeys: function () {
      var self = this, t = this.table, head = t.tHead; if (!head) return;
      this.headRoving = true;
      this.headRove();
      /* the header changes (columns moved, hidden, menus and grips added): keep exactly one Tab stop */
      new MutationObserver(function () { if (self.headQueued) return; self.headQueued = true; requestAnimationFrame(function () { self.headQueued = false; self.headRove(); }); }).observe(head, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
      head.addEventListener('focusin', function (e) { var ts = self.headTargets(); if (ts.indexOf(e.target) >= 0) self.headRove(e.target); });
      head.addEventListener('keydown', function (e) {
        if (e.defaultPrevented || e.altKey) return;
        var ts = self.headTargets(), i = ts.indexOf(document.activeElement); if (i < 0) return;
        var dir = rtl(t) ? -1 : 1, k = e.key, to = null;
        if (k === 'ArrowRight') to = ts[Math.min(ts.length - 1, i + dir)] || ts[i];
        else if (k === 'ArrowLeft') to = ts[Math.max(0, i - dir)] || ts[i];
        else if (k === 'Home') to = ts[0];
        else if (k === 'End') to = ts[ts.length - 1];
        else if (k === 'ArrowDown' && !document.activeElement.matches('[aria-haspopup], [data-menu]')) { e.preventDefault(); if (self.items.length) self.go(self.current); return; }
        else return;
        e.preventDefault();
        self.headRove(to); to.focus({ preventScroll: true });
        var cell = to.closest('th'); if (cell && self.wrap) self.scrollCell(cell);
      });
    },
    /* ---------- menus: a column's own menu, and the Columns menu (show, hide, order) ---------- */
    columnMenus: function () {
      var self = this, t = this.table, W = this.W;
      if (S4.tableFit && t.hasAttribute('data-fit-columns')) S4.tableFit.more(this);   /* the button that says how many columns are hidden, and opens their menu */
      var colsMenu = document.querySelector('.s4-menu[data-table-columns="#' + t.id + '"]');
      if (colsMenu) {
        this.colsMenu = colsMenu;
        var fill = function () {
          colsMenu.innerHTML = '<div class="s4-menu-label">' + esc(W('Show Columns')) + '</div>' + self.fields().map(function (c) {
            /* a folded column (decision 0083) is unticked and says why: ticking it keeps it on screen and the table scrolls */
            return '<button class="s4-menu-item" type="button" role="menuitemcheckbox" tabindex="-1" aria-checked="' + !(c.hidden || c.folded) + '" value="' + esc(c.field) + '"><span class="s4-menu-item-text">' + esc(c.label) + (c.folded ? '<span class="s4-menu-item-supporting">' + esc(W('Folded to Fit')) + '</span>' : '') + '</span>' + (c.pin ? '<span class="s4-menu-item-trailing">' + icon('pin') + '</span>' : '') + '</button>';
          }).join('') + '<div class="s4-menu-label s4-table-menu-hint">' + esc(W('Alt and the arrow keys move a column')) + '</div>';
        };
        fill();
        this.hear(colsMenu, 'click', function (e) { var it = e.target.closest('[role="menuitemcheckbox"]'); if (!it) return; setTimeout(function () { self.c.hide(it.value, it.getAttribute('aria-checked') !== 'true'); if (self.c.col(it.value).hidden !== (it.getAttribute('aria-checked') !== 'true')) it.setAttribute('aria-checked', 'true'); var sup = it.querySelector('.s4-menu-item-supporting'); if (sup) sup.remove(); }); });
        this.hear(colsMenu, 'keydown', function (e) {
          if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
          var it = e.target.closest('[role="menuitemcheckbox"]'); if (!it) return;
          e.preventDefault(); e.stopImmediatePropagation();
          var f = it.value, fs = self.fields(), i = fs.indexOf(self.c.col(f)), to = fs[i + (e.key === 'ArrowDown' ? 1 : -1)]; if (!to) return;
          self.c.move(f, self.c.cols.indexOf(to)); fill();
          var again = colsMenu.querySelector('[value="' + f + '"]'); if (again) again.focus();
          self.say(W('{name} moved to position {n} of {total}', { name: self.c.col(f).label, n: self.fields().indexOf(self.c.col(f)) + 1, total: self.fields().length }));
        }, true);
        /* fill it before menu.js opens it (it focuses the first item), never after */
        document.querySelectorAll('[data-menu="' + colsMenu.id + '"]').forEach(function (b) { self.hear(b, 'click', fill, true); self.hear(b, 'keydown', function (e) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') fill(); }, true); });
      }
      if (!t.hasAttribute('data-column-menu')) return;
      var m = document.getElementById(t.id + '-column-menu');
      if (!m) {
        m = S4.util.el('div', 's4-menu'); m.id = t.id + '-column-menu'; W.to(m, 'aria-label', 'Column options');
        S4.util.stand(this.table, m);
      }
      this.colMenu = m;
      this.fields().forEach(function (c) {
        if (c.th.querySelector('.s4-table-col-menu')) return;
        var b = S4.util.el('button', 's4-icon-button s4-table-col-menu'); b.dataset.size = 'xs';
        b.setAttribute('data-menu', m.id); W.to(b, 'aria-label', '{name} Column Options', { name: c.label }); b.innerHTML = icon('more-vert');
        c.th.insertBefore(b, c.grip || null);   /* the same order in every column: name, options, grip */
        b.addEventListener('click', function () { self.menuCol = c.field; self.fillColMenu(); }, true);
      });
      m.addEventListener('s4-select', function (e) {
        var c = self.c.col(self.menuCol); if (!c) return;
        var v = e.detail.value, vis = self.c.cols, i = vis.indexOf(c), ltr = !rtl(t);
        var step = function (d) { var j = i + d; while (vis[j] && (vis[j].hidden || vis[j].kind !== 'field')) j += d; if (vis[j]) self.c.move(c.field, j); };
        if (v === 'asc' || v === 'desc') self.sort(c.field, v === 'asc' ? 'ascending' : 'descending');
        else if (v === 'fit') self.c.fit(c.field);
        else if (v === 'pin') self.c.pin(c.field, c.pin ? '' : 'start');
        else if (v === 'left') step(ltr ? -1 : 1);
        else if (v === 'right') step(ltr ? 1 : -1);
        else if (v === 'hide') self.c.hide(c.field, true);
        else if (v === 'group') self.group(self.groupBy === c.field ? null : c.field);
      });
    },
    fillColMenu: function () {
      var c = this.c.col(this.menuCol), m = this.colMenu; if (!c || !m) return;
      var fs = this.fields().filter(function (x) { return !x.hidden; }), i = fs.indexOf(c), ltr = !rtl(this.table), W = this.W;
      var item = function (v, label, ic, dis) { return '<button class="s4-menu-item" type="button" role="menuitem" tabindex="-1" value="' + v + '"' + (dis ? ' disabled' : '') + '>' + icon(ic) + '<span class="s4-menu-item-text">' + esc(label) + '</span></button>'; };
      var sortable = c.th.hasAttribute('aria-sort'), canGroup = c.th.hasAttribute('data-groupable');
      m.innerHTML = '<div class="s4-menu-label">' + esc(c.label) + '</div>' +
        (sortable ? item('asc', W('Sort Ascending'), 'chevron-up') + item('desc', W('Sort Descending'), 'chevron-down') + '<hr class="s4-menu-divider">' : '') +
        (canGroup ? item('group', this.groupBy === c.field ? W('Stop Grouping') : W('Group by {name}', { name: c.label }), 'list') : '') +
        item('pin', W(c.pin ? 'Unpin Column' : 'Pin Column'), 'pin') + item('fit', W('Fit to Content'), 'columns') +
        item('left', W('Move Left'), ltr ? 'chevron-left' : 'chevron-right', ltr ? i <= 0 : i >= fs.length - 1) + item('right', W('Move Right'), ltr ? 'chevron-right' : 'chevron-left', ltr ? i >= fs.length - 1 : i <= 0) +
        '<hr class="s4-menu-divider">' + item('hide', W('Hide Column'), 'hidden', fs.length <= 1);
      m.querySelectorAll('.s4-menu-item').forEach(function (b) { b.tabIndex = -1; });
    },
    say: function (text) {
      var live = this.live; if (!live) { live = this.live = S4.util.own(document.createElement('span')); live.className = 's4-visually-hidden'; live.setAttribute('role', 'status'); this.table.parentNode.insertBefore(live, this.table); }
      live.textContent = ''; setTimeout(function () { live.textContent = text; }, 30);
    }
  };
  ['view', 'items', 'rendered', 'current'].forEach(lazy);

  /* S4.table(el, options) -> the controller (created once per table). el is the table or its wrap. */
  S4.table = function (el, opts) {
    var t = el && (el.matches('table') ? el : el.querySelector('table.s4-table')); if (!t) return null;
    if (!t._s4data) new Data(t, opts); else if (opts) for (var k in opts) t._s4data.opts[k] = opts[k];
    return t._s4data;
  };
})();

S4.register('table', 'table.s4-table', function (table) {
  if (S4.tableWrap) S4.tableCue(S4.tableWrap(table));
  var slice = function (l) { return [].slice.call(l); };
  var bodies = function () { return slice(table.tBodies); };
  var bodyRows = function () { return bodies().reduce(function (a, b) { return a.concat(slice(b.rows)); }, []); };
  var headRow = function () { var h = table.tHead; return h && h.rows.length ? h.rows[h.rows.length - 1] : null; };
  var counter = 0, isNum = S4.tableIsNum;

  /* header cell for each column index, honouring colspan */
  function columns() {
    var out = [], row = headRow(); if (!row) return out;
    slice(row.cells).forEach(function (th) { for (var i = 0; i < (th.colSpan || 1); i++) out.push(th); });
    return out;
  }
  function cellAt(row, col) {
    var c = 0, cells = row.cells;
    for (var i = 0; i < cells.length; i++) { if (col < c + (cells[i].colSpan || 1)) return cells[i]; c += cells[i].colSpan || 1; }
    return null;
  }

  /* ---------- column names on cells, original order ---------- */
  function label() {
    var cols = columns();
    /* a column whose every body cell is a figure (.s4-num) right-aligns its header too */
    cols.forEach(function (th, i) {
      if (isNum(th) || th.hasAttribute('data-check')) return;
      var cells = bodyRows().map(function (tr) { return cellAt(tr, i); }).filter(Boolean);
      if (cells.length && cells.every(function (c) { return isNum(c) && (c.colSpan || 1) === 1; })) th.classList.add('s4-num');
    });
    var rows = bodyRows().concat(table.tFoot ? slice(table.tFoot.rows) : []);
    rows.forEach(function (tr) {
      if (tr.parentNode.tagName === 'TBODY' && !tr.dataset.s4Order) tr.dataset.s4Order = String(counter++);
      var c = 0;
      slice(tr.cells).forEach(function (cell) {
        var th = cols[c]; c += cell.colSpan || 1;
        if (!th || th.hasAttribute('data-check') || cell.hasAttribute('data-check')) return;
        if ((!cell.hasAttribute('data-label') || cell._s4l === cell.getAttribute('data-label')) && (cell.colSpan || 1) === 1) { var l = th.textContent.trim(); if (cell._s4l !== l) cell.setAttribute('data-label', cell._s4l = l); }   /* not where the page wrote its own; again when the header's words change */
        if (th.hasAttribute('data-primary')) cell.setAttribute('data-primary', '');
        if (isNum(th) && (cell.colSpan || 1) === 1) cell.classList.add('s4-num');
      });
    });
  }

  /* ---------- sorting ---------- */
  /* a figure with its sign, its brackets for a loss, its percent and its currency ("$1,234", "US$ 5", "SAR 5" with the hard space Intl writes): the figure */
  var NUM = /^[\s(+\-−]*(?:[A-Z]*\p{Sc}[A-Z]*|\P{Nd}+\u00a0)?[\s(+\-−]*(\d(?:[\d,.٫٬\s\u2019']*[\d.,])?)[%٪\s]*(?:[A-Z]*\p{Sc}[A-Z]*|\u00a0\P{Nd}+)?\)?$/u;
  function key(cell) {
    if (!cell) return { n: null, s: '' };
    var own = cell.getAttribute('data-value'), raw = own ?? S4.util.digits(cell.textContent).trim(), m = own == null && NUM.exec(raw);
    var n = own ? +own : m ? S4.util.number(table, m[1].replace(/[\u2019']/g, '')) * (/^\P{Nd}*[(\-−]/u.test(raw) ? -1 : 1) : NaN;
    return { n: isNaN(n) ? null : n, s: raw };
  }
  function sort(col, dir) {
    var before = new Map(), by = S4.util.intl(table, 'Collator', { numeric: true, sensitivity: 'base' }).compare;
    bodyRows().forEach(function (tr) { before.set(tr, tr.getBoundingClientRect().top); });
    bodies().forEach(function (tb) {
      var rows = slice(tb.rows);
      rows.sort(function (a, b) {
        if (dir === 'none') return +a.dataset.s4Order - +b.dataset.s4Order;
        var x = key(cellAt(a, col)), y = key(cellAt(b, col)), r;
        if (x.n !== null && y.n !== null) r = x.n - y.n;
        else if (x.n !== null || y.n !== null) r = x.n !== null ? -1 : 1;   /* numbers before text */
        else r = by(x.s, y.s);
        if (r === 0) r = +a.dataset.s4Order - +b.dataset.s4Order;           /* stable */
        return dir === 'descending' ? -r : r;
      });
      rows.forEach(function (tr) { tb.appendChild(tr); });
    });
    /* FLIP: each row slides from where it was */
    bodyRows().forEach(function (tr) {
      var dy = before.get(tr) - tr.getBoundingClientRect().top;
      S4.transition.move(tr, 0, dy);
    });
  }
  table.addEventListener('click', function (e) {
    if (table._s4data) return;   /* a data table (S4.table) sorts its rows itself */
    var btn = e.target.closest('.s4-table-sort'); if (!btn || !table.contains(btn)) return;
    var th = btn.closest('th[aria-sort]'); if (!th) return;
    var next = { none: 'ascending', ascending: 'descending', descending: 'none' }[th.getAttribute('aria-sort')] || 'ascending';
    table.querySelectorAll('th[aria-sort]').forEach(function (h) { h.setAttribute('aria-sort', 'none'); });
    th.setAttribute('aria-sort', next);
    var col = columns().indexOf(th);
    sort(col, next);
    S4.util.emit(table, 's4-change', { type: 'sort', column: col, label: th.textContent.trim(), direction: next });
  });

  /* ---------- selection ---------- */
  var all = function () { return table.querySelector('thead [data-check] input[type="checkbox"]'); };
  var boxes = function () { return slice(table.querySelectorAll('tbody [data-check] input[type="checkbox"]')).filter(function (b) { return !b.disabled; }); };
  function syncAll() {
    var a = all(), b = boxes(), n = b.filter(function (x) { return x.checked; }).length;
    table.querySelectorAll('tbody [data-check] input').forEach(function (x) { S4.util.follow(x, later, 'checked'); });
    if (!a) return;
    a.checked = n > 0 && n === b.length;
    a.indeterminate = n > 0 && n < b.length;
  }
  var due = 0, later = function () { due = due || Promise.resolve().then(function () { due = 0; if (!table._s4data) syncAll(); }); };   /* a box checked by code (a framework's state), or the form reset */
  function selected() { return boxes().filter(function (b) { return b.checked; }).map(function (b) { return b.closest('tr'); }); }
  /* selecting several (decision 0078): the shared model, keyed by the row itself (rows keep their identity when sorted);
     the checkboxes are the data. One Tab stop for the rows (the grid pattern): arrows move, Right reaches the row's controls. */
  var rows = function () { return boxes().map(function (b) { return b.closest('tr'); }); };
  var multi = !!all(), turned = null;
  var sel = multi && S4.util.multiselect({
    el: table,
    count: function () { return rows().length; },
    key: function (i) { return rows()[i]; },
    index: function (tr) { return rows().indexOf(tr); },
    read: function () { return boxes().filter(function (b) { return b.checked !== (b === turned); }).map(function (b) { return b.closest('tr'); }); },
    focus: function (i) { var tr = rows()[i]; if (tr) rove(tr, true); return i; },
    page: function () { var w = table.closest('.s4-table-wrap'), r = table.tBodies[0] && table.tBodies[0].rows[0]; return w && r ? Math.max(1, Math.floor(w.clientHeight / (r.offsetHeight || 52)) - 1) : 10; },
    apply: function (added, removed) { var set = function (on) { return function (tr) { var x = tr.querySelector('[data-check] input[type="checkbox"]'); if (x && x.checked !== on) x.checked = on; paint(tr); }; }; added.forEach(set(true)); removed.forEach(set(false)); syncAll(); },
    changed: function (d) { S4.util.emit(table, 's4-change', { type: 'select', rows: selected(), count: selected().length, added: d.added, removed: d.removed, why: d.why }); }
  });
  function paint(tr) { var b = tr.querySelector('[data-check] input[type="checkbox"]'); tr.setAttribute('aria-selected', !!(b && b.checked)); }
  function rove(tr, focus) {
    rows().forEach(function (r) { var want = r === tr ? 0 : -1; if (r.tabIndex !== want) r.tabIndex = want; });
    if (focus) { tr.focus({ preventScroll: true }); tr.scrollIntoView({ block: 'nearest' }); }
  }
  function controls(tr) { return slice(tr.querySelectorAll('a[href], button, input, select, textarea')).filter(function (x) { return !x.disabled && x.getClientRects().length; }); }
  if (multi) {
    table.setAttribute('role', 'grid'); table.setAttribute('aria-multiselectable', 'true'); table.setAttribute('data-s4-multiselect', '');
    if (!table.hasAttribute('aria-description')) S4.util.words(table).to(table, 'aria-description', 'Up and Down move between rows, Right reaches a row\'s controls. Space selects a row; Shift with Up, Down, Home, End or a click selects a range; Ctrl with a click adds or removes one; Ctrl+A selects every row; Escape clears.');
    var setup = function () {
      if (table._s4data) return;   /* a data table made before this ran keeps its own Tab stop */
      var list = rows(), cur = list.find(function (r) { return r.tabIndex === 0 && r.hasAttribute('data-s4-rove'); }) || list[0];
      list.forEach(function (r) { r.setAttribute('data-s4-rove', ''); paint(r); controls(r).forEach(function (x) { x.tabIndex = -1; }); });
      if (cur) rove(cur);
    };
    setup(); table._s4rows = setup;
    var pointer = 'mouse';
    table.addEventListener('pointerdown', function (e) { pointer = e.pointerType; }, true);
    table.addEventListener('click', function (e) {
      if (table._s4data || e.s4Handled) return;   /* s4Handled: a cell the copy pack copied (decision 0099) */
      var tr = e.target.closest('tbody tr'), i = rows().indexOf(tr); if (i < 0) return;
      var box = e.target.closest('[data-check] input[type="checkbox"]');
      if (box) {
        turned = box;   /* the browser turned it before the click came: the model reads it as it was, or nothing has changed (no event, no aria-selected, no mixed header) */
        box.focus({ preventScroll: true }); if (e.shiftKey) sel.extend(i, e.ctrlKey || e.metaKey, 'range'); else sel.toggle(i, box.checked, 'toggle'); turned = null;
        if (box.checked !== sel.selected.has(tr)) { box.checked = !box.checked; syncAll(); }   /* Shift on a box already in the range: it stays picked */
        rove(tr); return; }   /* focus: as the other model's (GitHub #18) */
      if (e.target.closest(INTERACTIVE)) return;
      e.s4Handled = true;
      if (pointer === 'touch' || pointer === 'pen') { if (selected().length || e.shiftKey || e.ctrlKey || e.metaKey) sel.click(e, i, 'toggle'); else { e.s4Handled = false; return; } }
      else { sel.click(e, i, 'select'); rove(tr, true); }
    });
    table.addEventListener('dblclick', function (e) {
      var tr = e.target.closest('tbody tr[tabindex]'); if (table._s4data || !tr || rows().indexOf(tr) < 0 || e.target.closest(INTERACTIVE)) return;
      activate(tr, e);
    });
    table.addEventListener('focusin', function (e) { var tr = e.target.closest && e.target.closest('tbody tr'); if (tr && !table._s4data && rows().indexOf(tr) >= 0) rove(tr); });
    table.addEventListener('keydown', function (e) {
      if (table._s4data) return;
      var a = document.activeElement, tr = a && a.closest && a.closest('tbody tr'), i = rows().indexOf(tr); if (i < 0) return;
      var onRow = a === tr, list = rows(), k = e.key, cs = controls(tr), ci = cs.indexOf(a), dir = S4.util.rtl(table) ? -1 : 1;
      if (k === 'Escape' && !onRow) { e.preventDefault(); e.stopPropagation(); rove(tr, true); return; }
      if ((k !== ' ' || onRow) && sel.keydown(e, i)) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); var to = list[Math.max(0, Math.min(list.length - 1, i + (k === 'ArrowDown' ? 1 : -1)))]; rove(to, true); return; }
      if (k === 'PageDown' || k === 'PageUp') { e.preventDefault(); rove(list[Math.max(0, Math.min(list.length - 1, i + (k === 'PageDown' ? 1 : -1) * sel.o.page()))], true); return; }
      var fwd = k === (dir > 0 ? 'ArrowRight' : 'ArrowLeft'), back = k === (dir > 0 ? 'ArrowLeft' : 'ArrowRight');
      if (fwd && cs.length) { e.preventDefault(); cs[Math.min(cs.length - 1, ci + 1)].focus(); return; }
      if (back && !onRow) { e.preventDefault(); if (ci <= 0) tr.focus(); else cs[ci - 1].focus(); return; }
      if (k === 'Home' && !onRow) { e.preventDefault(); tr.focus(); return; }
      if (k === 'End' && cs.length) { e.preventDefault(); cs[cs.length - 1].focus(); }
    });
  }
  table.addEventListener('change', function (e) {
    if (table._s4data) return;
    var box = e.target; if (!box.matches || !box.matches('[data-check] input[type="checkbox"]')) return;
    if (box === all()) { if (sel) { if (box.checked) sel.all('all'); else sel.clear('clear'); return; } boxes().forEach(function (b) { b.checked = box.checked; }); }
    if (sel) return;   /* a row's box: the model took its click */
    syncAll();
    S4.util.emit(table, 's4-change', { type: 'select', rows: selected() });
  });

  /* ---------- clickable rows ---------- */
  var INTERACTIVE = 'a, button, input, select, textarea, label, [data-check]';
  function activate(tr, e) {
    var link = tr.querySelector('a[href]');
    if (link && !(e && e.target.closest('a'))) link.click();
    S4.util.emit(tr, 's4-select', { row: tr });
  }
  table.addEventListener('click', function (e) {
    if (table._s4data || e.s4Handled) return;
    var tr = e.target.closest('tbody tr[tabindex]'); if (!tr || !table.contains(tr)) return;
    if (e.target.closest(INTERACTIVE)) return;
    activate(tr, e);
  });
  table.addEventListener('keydown', function (e) {
    if (table._s4data || e.key !== 'Enter' || !e.target.matches('tbody tr[tabindex]')) return;
    e.preventDefault();
    activate(e.target, null);
  });

  label();
  syncAll();
  /* rows added or removed later */
  table._s4mo = new MutationObserver(function () { if (!table._s4data) { label(); syncAll(); if (table._s4rows) table._s4rows(); var c = table._s4cols; if (c && !c.measured) S4.util.measure(function () { return c.look(); }); } });
  table._s4mo.observe(table, { childList: true, subtree: true });
  if (table.hasAttribute('data-resizable') || table.querySelector('th[data-pin]')) S4.tableColumns(table);
});
