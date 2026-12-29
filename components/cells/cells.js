/* Orion cells (decision 0146): a data table that is worked in from the keyboard, cell by cell. The cells pack
   (orion.cells.min.css/js), on top of the data pack; the full bundle has it too. An opt-in on the same table:
     <table class="s4-table" data-cells> … <th data-field="weight" data-edit="number">     and S4.table(el, { … }) as always
   Without data-cells a table is as it was. With it:
   - One cell is current. Arrows, Home, End, PageUp, PageDown and Ctrl with them move it; Shift with them (or a drag, or Shift+click)
     selects a block of cells. Tab leaves the table: it is one stop.
   - In a column with data-edit: typing, Enter, F2 or a double-click starts editing (a tap on a touch screen). Enter saves and moves down,
     Tab to the next cell that edits (after a run of Tabs, Enter goes back to the column it began in), Up and Down save and move, Escape
     puts it back. Delete empties. Enter on a cell that does not edit opens its row.
   - options.parse[field](text, row) turns what was typed into a value or refuses it: { refuse: 'Needs a time, like 07:42' }. The words
     stay on the cell and so does what was typed, also after leaving it, until it is right or Escape. t.refuse(change, words) does the same
     later, when a server says no. options.text[field](value, row) is the text an edit starts from.
   - Ctrl+C copies, Ctrl+X cuts, Ctrl+V pastes a block from a spreadsheet: what does not fit or was refused is shown before anything is
     written. Ctrl+D (or the handle at the corner) fills down. Each is one step of S4.undo.
   Events: s4-change { type: 'edit', why: 'type' | 'clear' | 'paste' | 'fill' | 'set' | 'undo' | 'redo', changes: [{ id, field, value, previous,
   row }] }; with one change its fields are on the detail itself too, as a plain table's edit has them. */
(function () {
  'use strict';
  var S4 = window.S4;
  if (!S4 || S4.cells) return;
  var slice = function (l) { return Array.prototype.slice.call(l); };
  /* n of something: the forms its sentence has in English */
  var CELLS = /* words */ ['{n} cell', '{n} cells'], ROWS = /* words */ ['{n} row', '{n} rows'], COLS = /* words */ ['{n} column', '{n} columns'];
  var str = function (v) { return v == null ? '' : String(v); };
  var CONTROL = 'a[href], button, input, select, textarea, label, summary, [contenteditable]';

  /* ---------- a spreadsheet's text: tabs between cells, line breaks between rows, quotes round a cell that holds either ---------- */
  function fromTSV(t) {
    var rows = [[]], v = '', q = false, i = 0, end = function () { rows[rows.length - 1].push(v); v = ''; };
    t = String(t).replace(/\r\n?/g, '\n').replace(/\n$/, '');
    for (; i < t.length; i++) {
      var ch = t[i];
      if (q) { if (ch !== '"') v += ch; else if (t[i + 1] === '"') { v += ch; i++; } else q = false; }
      else if (ch === '"' && !v) q = true;
      else if (ch === '\t') end();
      else if (ch === '\n') { end(); rows.push([]); }
      else v += ch;
    }
    end(); return rows;
  }
  function toTSV(rows) { return rows.map(function (r) { return r.map(function (v) { v = str(v); return /[\t\r\n"]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join('\t'); }).join('\n'); }

  S4.cells = function (d) {
    var t = d.table, wrap = d.wrap, c = d.c, P = Object.getPrototypeOf(d), W = S4.util.words(t), many = function (n, w) { return W(w, { n: n }); };
    var cc = null;        /* the current column; the current row is d.current */
    var from = null;      /* where a block of cells began: { n, c }, or null when only one cell is current */
    var ed = null;        /* the cell being edited: { id, c, input, run } */
    var bad = new Map();  /* refused: what was typed and why, by 'id\nfield' */
    var stop = null, parked = false, busy = 0, run = null, note = null, drag = null, marked = new Map(), touch = false;
    var knob = document.createElement('span'); knob.className = 's4-cell-handle'; knob.setAttribute('aria-hidden', 'true');

    /* ---------- where things are ---------- */
    var vis = function () { return c.visible(); };
    var at = function () { var v = vis(), i = v.indexOf(cc); if (i < 0) { i = Math.max(0, v.findIndex(function (x) { return x.kind === 'field'; })); cc = v[i]; } return i; };
    var item = function (n) { return d.items[n]; };
    var idOf = function (n) { var it = item(n); return it && it.t === 'r' ? d.id(d.rows[it.i], it.i) : null; };
    var cellAt = function (n, v) { var tr = d.row(n); return tr && (tr.cells[v] || null); };
    var edits = function (x) { return x && x.kind === 'field' && x.th.hasAttribute('data-edit'); };
    var key = function (id, x) { return id + '\n' + x.field; };
    var typed = function (id, x) { return bad.get(key(id, x)); };
    var rtl = function () { return S4.util.rtl(t); };
    /* what takes the focus in a cell: its one control in the select, details and actions columns, else the cell */
    function target(n, v) {
      var tr = d.row(n), td = cellAt(n, v); if (!tr) return null;
      if (tr.matches('.s4-table-group')) return tr;
      return (vis()[v].kind !== 'field' && td.querySelector('input, button')) || td;
    }
    /* the block of cells: [first row, last row, first column, last column] */
    function box() {
      var v = at(), n = d.current, a = from || { n: n, c: cc }, b = Math.max(0, vis().indexOf(a.c));
      return [Math.min(a.n, n), Math.max(a.n, n), Math.min(b, v), Math.max(b, v)];
    }
    function rowsIn(a, b) { var out = []; for (var n = a; n <= b && n < d.items.length; n++) if (item(n).t === 'r') out.push(n); return out; }

    /* ---------- moving ---------- */
    function aside(v) {   /* sideways, from the widths the columns were given: nothing is measured */
      var x = vis(), col = x[v], a = 0, pin = [0, 0]; if (!t.hasAttribute('data-fixed')) return;
      if (col.pin) return;
      x.forEach(function (k, i) { if (i < v) a += k.is; if (k.pin) pin[k.pin === 'end' ? 1 : 0] += k.is; });
      var dir = rtl() ? -1 : 1, now = Math.abs(wrap.scrollLeft), room = wrap.clientWidth;
      var to = a - pin[0] < now ? a - pin[0] : a + col.is > now + room - pin[1] ? a + col.is - room + pin[1] : now;
      if (to !== now) wrap.scrollLeft = to * dir;
    }
    function go(n, v, keep, quiet) {
      var last = d.items.length - 1, was = d.current, before = cc; if (last < 0) return;
      n = Math.max(0, Math.min(last, n)); if (item(n).t === 'd') n += n > was ? 1 : -1; n = Math.max(0, Math.min(last, n)); if (item(n).t === 'd') n--;
      v = Math.max(0, Math.min(vis().length - 1, v));
      if (!keep) from = null; else if (!from) from = { n: was, c: before || cc };
      d.current = n; cc = vis()[v]; parked = false;
      aside(v); d.reveal(n);
      var el = target(n, v); if (!el) return;
      d.roving(); el.focus({ preventScroll: true });
      if (!t.hasAttribute('data-fixed')) el.scrollIntoView({ block: 'nearest' });
      mark(); tell();
      if (keep && !quiet) { var b = box(), h = rowsIn(b[0], b[1]).length, w = b[3] - b[2] + 1; S4.util.say(h * w > 1 ? W('{cells} selected, {rows} by {columns}', { cells: many(h * w, CELLS), rows: many(h, ROWS), columns: many(w, COLS) }) : W('1 cell selected')); }
    }
    d.go = function (n) {   /* from the header, the selection, or keepPlace: the same column, or the one whose header had the focus */
      var a = document.activeElement, th = a && a.closest('thead th'); if (th) cc = c.cols.filter(function (x) { return x.th === th; })[0] || cc;
      go(n, at());
    };
    d.keepPlace = function () { if (d.items.length) go(d.current, at()); else S4.util.land(); };
    d.roving = function () {
      if (!d._items || !d._items.length) return;
      var tr = d.row(Math.min(d.current, d.items.length - 1)) || d.top.nextElementSibling, el = tr && tr.dataset.n != null && target(+tr.dataset.n, at());
      if (!el || el === stop) { if (el && el.tabIndex) el.tabIndex = 0; d.tabRow = el || stop; return; }
      if (stop) stop.tabIndex = -1;
      el.tabIndex = 0; d.tabRow = stop = el;
    };
    /* a block of cells is one rounded shape: every drawn cell in it says which of its edges are the block's (cells.css) */
    function mark(to) {
      var next = new Map(), b = box(), lone = !from && b[0] === b[1] && b[2] === b[3];
      if (to != null) b[1] = Math.max(b[1], to);
      var corner = null, x = vis(), rows = d.items.length;
      if (rows) d.rendered.forEach(function (tr) {
        var n = +tr.dataset.n, it = item(n); if (n < b[0] || n > b[1] || !it || it.t !== 'r') return;
        for (var v = b[2]; v <= b[3]; v++) {
          var td = tr.cells[v]; if (!td || x[v].kind !== 'field') continue;
          var up = n > b[0] && item(n - 1).t === 'r', on = n < b[1] && item(n + 1).t === 'r';
          if (!lone || to != null) next.set(td, 'in' + (up ? '' : ' t') + (on ? '' : ' b') + (v > b[2] && x[v - 1].kind === 'field' ? '' : ' s') + (v < b[3] && x[v + 1].kind === 'field' ? '' : ' e'));
          if (n === b[1] && v === b[3]) corner = td;
        }
      });
      marked.forEach(function (w, td) { if (!next.has(td)) td.removeAttribute('data-s4-in'); });
      next.forEach(function (w, td) { if (td.getAttribute('data-s4-in') !== w) td.setAttribute('data-s4-in', w); });
      marked = next;
      var can = corner && !ed && t.hasAttribute('data-fixed') && edits(x[b[3]]) && (parked || t.contains(document.activeElement));
      if (can) { if (knob.parentNode !== corner) corner.appendChild(knob); } else if (knob.parentNode && !drag) knob.remove();
    }

    /* ---------- what a cell says, and what it draws ---------- */
    d.cellAttrs = function (x) { return ' tabindex="-1"' + (edits(x) ? '' : ' aria-readonly="true"'); };
    d.make = function (it, n) {
      var tr = P.make.call(d, it, n);
      if (it.t === 'r') { tr.removeAttribute('tabindex'); if (bad.size) dress(tr, tr.dataset.id); }
      return tr;
    };
    function dress(tr, id) {
      vis().forEach(function (x, v) {
        var b = typed(id, x), td = tr.cells[v]; if (!b || !td) return;
        td.textContent = b.text; td.setAttribute('aria-invalid', 'true');
      });
    }
    /* one row drawn again: only the cells that changed, so the others keep their focus */
    function redo(id) {
      var tr = d.rendered.get('r' + id), i = d.index[id]; if (!tr || i == null) return;
      var row = d.rows[i], name = d.name(row), old = tr._s4c, tmp = document.createElement('tr');
      tr._s4c = vis().map(function (x, v) {
        var h = d.cell(x, row, id, name), was = tr.cells[v];
        if (h !== old[v] || was.hasAttribute('aria-invalid') || typed(id, x)) {
          tmp.innerHTML = h; var td = tmp.firstChild, had = was.contains(document.activeElement), tab = was === stop || was.contains(stop);
          td.querySelectorAll('a[href], button, input').forEach(function (q) { q.tabIndex = -1; });
          if (ed && ed.input.parentNode === was) return old[v] = null;   /* being typed in: drawn when it is done */
          was.replaceWith(td);
          if (tab) { stop = null; d.roving(); }
          if (had) { var f = target(+tr.dataset.n, v); if (f) f.focus({ preventScroll: true }); }
        }
        return h;
      });
      if (d.opts.row) d.opts.row(tr, row);
      if (bad.size) dress(tr, id);
      delete d.known['r' + id];
    }
    function refresh(ids, fields) {
      ids.forEach(redo); d.schedule(); mark();
      if (fields && c.cols.some(function (x) { return fields[x.field] && x.th.hasAttribute('data-total'); })) {
        d.totals();
        if (d.groupBy) d.rendered.forEach(function (tr, k) { if (tr.matches('.s4-table-group')) { var g = P.make.call(d, item(+tr.dataset.n), +tr.dataset.n); tr.replaceWith(g); d.rendered.set(k, g); } });
      }
    }
    d.update = function (id, patch, silent) {
      var i = d.index[id = String(id)]; if (i == null) return;
      Object.assign(d.rows[i], patch); refresh([id], patch);
      if (!silent) S4.util.emit(t, 's4-change', { type: 'update', id: id, row: d.rows[i], patch: patch });
    };

    /* ---------- changing values: one place, one event and one step of the history, however many cells ---------- */
    function write(list, why) {
      var out = [], ids = new Set(), fields = {};
      list.forEach(function (x) {
        var id = String(x.id), row = d.rows[d.index[id]]; if (!row) return;
        if (bad.delete(id + '\n' + x.field)) ids.add(id);
        var was = row[x.field]; if (was === x.value || str(was) === str(x.value)) return;
        row[x.field] = x.value; fields[x.field] = true; ids.add(id);
        out.push({ id: id, field: x.field, value: x.value, previous: was, row: row });
      });
      var drawn = []; d.rendered.forEach(function (tr) { if (tr.dataset.id != null && ids.has(tr.dataset.id)) drawn.push(tr.dataset.id); });
      refresh(new Set(drawn), fields);
      return out;
    }
    function send(out, why) {
      var one = out.length === 1 ? out[0] : {};
      S4.util.emit(t, 's4-change', Object.assign({ type: 'edit', why: why, changes: out, undo: why === 'undo' }, one));
    }
    /* change(list, why, label, snack) -> what changed. list: [{ id, field, value }] */
    function change(list, why, label, snack) {
      var out = write(list); if (!out.length) return out;
      var again = function (kind) { return function () {
        var x = write(out.map(function (o) { return { id: o.id, field: o.field, value: kind === 'undo' ? o.previous : o.value }; }));
        if (x.length) send(x, kind); show(out, true);
      }; };
      var step = { label: label, undo: again('undo'), redo: again('redo'), el: t };
      if (!S4.undo.on) S4.undo.on = true;   /* a table worked in from the keyboard always has a way back */
      step = S4.undo.note(step, function () { send(out, why); });
      if (snack) S4.snackbar({ el: t, text: label, step: step, undo: step && step.undo });
      return out;
    }
    /* the cells a step touched, in view and selected; the focus follows only if it is in the table already, or nowhere */
    function show(list) {
      var x = vis(), first = list[0], a = document.activeElement, n = d.find('r' + first.id), v = x.findIndex(function (k) { return k.field === first.field; });
      if (n < 0 || v < 0) { S4.util.say(W(n < 0 ? 'The change is in a row the filter hides' : 'The change is in a column that is not shown')); return; }
      var end = list[list.length - 1], n2 = d.find('r' + end.id), v2 = Math.max.apply(null, list.map(function (o) { return x.findIndex(function (k) { return k.field === o.field; }); }));
      if (a === document.body || a === wrap || t.contains(a)) { go(n, v); if (list.length > 1 && n2 >= 0) { from = { n: n2, c: x[v2] }; mark(); } }
      else { d.current = n; cc = x[v]; from = null; d.reveal(n); d.roving(); mark(); }
    }

    /* ---------- typed text and values ---------- */
    function words(x, row) {   /* the text an edit starts from */
      var own = d.opts.text && d.opts.text[x.field], v = row[x.field];
      if (own) return str(own(v, row));
      return x.th.getAttribute('data-edit') === 'number' ? d.typed(v) : str(v);
    }
    function read(x, text, row) {
      text = String(text).trim();
      if (x.th.getAttribute('data-edit') === 'number' && !(d.opts.parse && d.opts.parse[x.field]) && text) {
        /* as the page's language and the column's own format write it: 1.234,5 in German, $1,240.00, 25%, a true minus */
        var f = x.th.getAttribute('data-format') || '', raw = text.replace(/\u2212/g, '-');
        if (/^currency/.test(f)) raw = raw.replace(/[A-Z]{0,3}\s?\p{Sc}|\b[A-Z]{3}\b/u, '');
        var pc = f === 'percent' && /[%٪]\s*$/.test(raw); if (pc) raw = raw.replace(/[%٪]/, '');
        var got = d.read(x, raw.trim(), row); if (pc && got.value != null) got.value = +(got.value / 100).toPrecision(12);
        return got;
      }
      try { return d.read(x, text, row); } catch (e) { return { refuse: e.message }; }
    }
    /* the words that say why a cell was refused stay on it, by it, for as long as it is the current one */
    function tell(words) {
      var n = d.current, id = idOf(n), b = cc && id != null && typed(id, cc), why = words || (b && b.why), v = at(), td = cellAt(n, v);
      if (!why || !td) { if (note) { var gone = note; note = null; gone.remove(); } return; }
      if (!note) {
        note = document.createElement('div'); note.className = 's4-tooltip s4-cell-note'; note.id = (t.id || 's4t') + '-note'; note.setAttribute('popover', 'manual');
        note.innerHTML = '<span class="s4-icon" data-icon="error"></span><span></span>'; document.body.appendChild(note); S4.util.wear(note, t); S4.init(note); note.showPopover();
      }
      note.lastChild.textContent = why; S4.position(note, td, { gap: 4 });
      (ed ? ed.input : td).setAttribute('aria-describedby', note.id);
    }

    /* ---------- editing one cell ---------- */
    function edit(text, all) {
      var n = d.current, id = idOf(n), v = at(), td = cellAt(n, v); if (id == null || !edits(cc) || !td) return false;
      var row = d.rows[item(n).i], b = typed(id, cc), start = b ? b.text : words(cc, row), input = document.createElement('input');
      input.className = 's4-cell-input'; input.autocomplete = 'off'; input.spellcheck = false; input.tabIndex = -1;
      if (cc.th.getAttribute('data-edit') === 'number') input.inputMode = 'decimal';
      input.setAttribute('aria-label', W('{a}, {b}', { a: cc.label, b: d.name(row) })); input.setAttribute('enterkeyhint', 'done');
      input.value = text != null ? text : start;
      ed = { id: id, c: cc, input: input, start: start }; from = null;
      input.addEventListener('keydown', typing); input.addEventListener('blur', left);
      input.addEventListener('input', function () { if (input.hasAttribute('aria-invalid')) { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); bad.delete(key(id, ed.c)); tell(); } });
      mark(); td.setAttribute('data-s4-editing', ''); td.appendChild(input);
      input.focus({ preventScroll: true });
      if (all) input.select(); else input.setSelectionRange(input.value.length, input.value.length);
      return true;
    }
    function close() {   /* the editor goes; the cell under it shows what is true */
      var e = ed, td = e.input.parentNode; ed = null; busy++;
      if (td) { td.removeAttribute('data-s4-editing'); e.input.remove(); }
      busy--;
      return e;
    }
    /* save(away): true when the value was taken (or nothing changed). A refusal keeps the editor open; away (the person has gone
       elsewhere) it closes, and the cell keeps what was typed and the words */
    function save(away) {
      var e = ed, text = e.input.value, id = e.id, row = d.rows[d.index[id]], b = row && typed(id, e.c);
      if (!row) { close(); if (text !== e.start) S4.snackbar({ text: W('The row is gone. “{text}” was not saved.', { text: text }), duration: 0, closable: true }); return true; }
      if (text === e.start && !b) { close(); redo(id); return true; }
      var got = read(e.c, text, row);
      if (got.refuse) {
        S4.util.say(got.refuse);
        if (!away) { e.input.setAttribute('aria-invalid', 'true'); tell(got.refuse); return false; }
        bad.set(key(id, e.c), { id: id, field: e.c.field, text: text, why: got.refuse }); close(); redo(id); return false;
      }
      close();
      var done = change([{ id: id, field: e.c.field, value: got.value }], 'type', W('{name} changed', { name: e.c.label }), touch);
      if (!done.length) redo(id);
      return true;
    }
    function left() { if (busy || !ed || document.activeElement === ed.input) return; save(true); run = null; tell(); mark(); }   /* the window lost the focus, not the field: still typing */
    /* the next cell that edits: along the row, then into the next one */
    function next(back) {
      var x = vis(), v = at(), n = d.current, s = back ? -1 : 1;
      if (!x.some(edits)) return;
      for (;;) {
        v += s;
        if (!x[v]) { var m = n + s; while (item(m) && item(m).t !== 'r') m += s; if (!item(m)) return; n = m; v = back ? x.length - 1 : 0; }
        if (edits(x[v])) { go(n, v); return; }
      }
    }
    function typing(e) {
      if (e.isComposing || e.keyCode === 229) return;
      var k = e.key;
      if (k === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        var x = close(); bad.delete(key(x.id, x.c)); redo(x.id); run = null; go(d.current, at());
      } else if (k === 'Enter' || k === 'Tab' || k === 'ArrowDown' || k === 'ArrowUp') {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        e.preventDefault(); e.stopPropagation();
        var was = run || cc; if (!save()) return;
        if (k === 'Tab') { run = was; next(e.shiftKey); return; }
        if (k === 'Enter') cc = was;
        run = null; step(k === 'ArrowUp' || (k === 'Enter' && e.shiftKey) ? -1 : 1);
      }
    }
    function step(s) { var n = d.current + s; while (item(n) && item(n).t !== 'r') n += s; go(item(n) ? n : d.current, at()); }

    /* ---------- several cells at once: empty, fill, copy, paste ---------- */
    function cellsOf(b) { return { rows: rowsIn(b[0], b[1]), cols: vis().slice(b[2], b[3] + 1).filter(function (x) { return x.kind === 'field'; }) }; }
    function clear() {
      var s = cellsOf(box()), list = [], no = '';
      s.cols.forEach(function (x) { s.rows.forEach(function (n) {
        if (!edits(x)) { no = no || W('{name} can’t be edited here', { name: x.label }); return; }
        var got = read(x, '', d.rows[item(n).i]); if (got.refuse) no = got.refuse; else list.push({ id: idOf(n), field: x.field, value: got.value });
      }); });
      if (no && !list.length) { S4.snackbar(no + (/[.!?。؟।]$/.test(no) ? '' : W('.^ends a sentence'))); return []; }
      return change(list, 'clear', many(list.length, /* words */ ['{n} cell emptied', '{n} cells emptied']), list.length > 1);
    }
    var FILLED = /* words */ ['{n} cell filled', '{n} cells filled'], PASTED = /* words */ ['{n} cell pasted', '{n} cells pasted'];
    function fill(b, src) {   /* the rows src, again and again, over the block's rows */
      var s = cellsOf(b), list = [], cols = s.cols.filter(edits);
      if (!cols.length) { S4.util.say(s.cols.length ? W('{name} can’t be edited here', { name: s.cols[0].label }) : W('Nothing to fill')); return []; }
      s.rows.forEach(function (n, i) { var r = d.rows[item(src[i % src.length]).i]; cols.forEach(function (x) { list.push({ id: idOf(n), field: x.field, value: r[x.field] }); }); });
      var out = change(list, 'fill', many(list.length, FILLED), list.length > 1);
      if (out.length) S4.util.say(many(out.length, FILLED));
      return out;
    }
    d.fill = function () {
      var b = box(), rows = rowsIn(b[0], b[1]); if (!rows.length) return [];
      if (rows.length > 1) return fill([rows[1], b[1], b[2], b[3]], [rows[0]]);
      var n = rows[0] - 1; while (item(n) && item(n).t !== 'r') n--;
      if (!item(n)) { S4.util.say(W('Nothing above to fill from')); return []; }
      return fill(b, [n]);
    };
    d.copy = function (asRows) {   /* true: the rows picked, whatever the block (the selection bar's Copy) */
      var b = box(), pick = (asRows === true || !from) && d.selected.size, x = vis(), n, rows, what;
      if (pick) { rows = d.selection().map(function (id) { return d.plain(d.rows[d.index[id]], true).filter(function (v) { return v !== null; }); }); what = many(n = rows.length, ROWS); }
      else { rows = rowsIn(b[0], b[1]).map(function (m) { return d.plain(d.rows[item(m).i]).slice(b[2], b[3] + 1).filter(function (v, i) { return x[b[2] + i].kind === 'field'; }); }); n = rows.length * (rows[0] || []).length; what = many(n, CELLS); }
      var lost = function (said) { return pick ? d.missed(said) : d.missed(said, b[2], b[3]); };   /* a copied row has its folded columns; what is left out is said */
      if (!rows.length || n === 0) return Promise.resolve(false);
      var text = toTSV(rows), td = cellAt(d.current, at());
      return Promise.resolve(S4.copy && S4.copy.write ? S4.copy.write(text, { rows: rows }) : S4.util.copy(text, { silent: true })).then(function (ok) {
        S4.util.say(ok === false ? W('Couldn’t copy') : lost(W('{name} copied', { name: what })));
        if (ok !== false) { if (td && S4.tooltip.show) S4.tooltip.show(td, W.title(lost(W('Copied {name}', { name: what }))), { icon: 'check' }); t.setAttribute('data-s4-copied', ''); setTimeout(function () { t.removeAttribute('data-s4-copied'); }, 1500); }
        S4.util.emit(t, 's4-copy', { text: text, ok: ok !== false, kind: pick ? 'rows' : n > 1 ? 'range' : 'cell' });
        return ok !== false;
      });
    };
    t._s4copy = { rows: function () { return d.copy(true); }, range: function () { return null; }, clear: function () {}, key: function () { return false; } };   /* S4.copy.rows and data-copy-selection */
    /* what a pasted block would do, before it does it */
    function plan(block) {
      var b = box(), x = vis(), H = block.length, W = Math.max.apply(null, block.map(function (r) { return r.length; }));
      while (x[b[2]] && x[b[2]].kind !== 'field') b[2]++;
      var rh = rowsIn(b[0], b[1]).length, rw = b[3] - b[2] + 1, h = from && rh % H === 0 ? Math.max(H, rh) : H, w = from && rw % W === 0 ? Math.max(W, rw) : W;
      var p = { ok: [], no: [], fixed: new Map(), cells: h * w, rows: 0, cols: 0, to: b }, cols = x.slice(b[2]).filter(function (k) { return k.kind === 'field'; }).slice(0, w), n = b[0];
      p.cols = w - cols.length;
      for (var i = 0; i < h; i++, n++) {
        while (item(n) && item(n).t !== 'r') n++;
        if (!item(n)) { p.rows = h - i; break; }
        var row = d.rows[item(n).i], id = idOf(n), now = null; b[1] = n;
        for (var j = 0; j < cols.length; j++) {
          var k = cols[j], text = str(block[i % H][j % W]);
          if (!edits(k)) { now = now || d.plain(row); if (text.trim() !== str(now[x.indexOf(k)])) p.fixed.set(k.label, (p.fixed.get(k.label) || 0) + 1); else p.cells--; continue; }
          var got = read(k, text, row);
          if (got.refuse) p.no.push({ id: id, c: k, text: text, why: got.refuse, name: d.name(row) }); else p.ok.push({ id: id, field: k.field, value: got.value });
        }
      }
      b[3] = Math.max(b[2], x.indexOf(cols[cols.length - 1]));
      return p;
    }
    d.paste = function (text) {
      if (text == null) return navigator.clipboard.readText().then(d.paste, function () { S4.snackbar(W('Couldn’t read the clipboard. Press {key} in the table.', { key: /Mac|iP/.test(navigator.platform) ? '⌘V' : W('Ctrl^key') + '+V' })); return []; });
      if (text === '') { S4.util.say(W('Nothing to paste')); return []; }
      var p = plan(fromTSV(text)), b = p.to, n = p.ok.length, fixed = 0, lines = [], over = [];
      p.fixed.forEach(function (k) { fixed += k; });
      from = null; d.current = b[0]; cc = vis()[b[2]];
      var done = function () {
        var out = change(p.ok, 'paste', many(n, PASTED), true);
        go(b[0], b[2]); if (b[1] > b[0] || b[3] > b[2]) { from = { n: b[1], c: vis()[b[3]] }; mark(); }
        S4.util.say(many(n, PASTED)); return out;
      };
      if (!p.no.length && !p.rows && !p.cols && !fixed) return done();
      p.no.slice(0, 4).forEach(function (o) { lines.push([W('{a}, {b}', { a: o.name, b: o.c.label }), W('“{text}”: {why}', { text: o.text, why: o.why })]); });
      if (p.no.length > 4) lines.push([W('And {n} more', { n: p.no.length - 4 }), '']);
      if (p.rows) over.push(many(p.rows, ROWS)); if (p.cols) over.push(many(p.cols, COLS));
      if (over.length) lines.push([S4.util.intl(t, 'ListFormat').format(over), W('past the end of the table')]);
      if (fixed) lines.push([Array.from(p.fixed.keys()).join(', '), W('can’t be edited here')]);
      if (!n) { S4.snackbar({ text: W('Nothing was pasted. {why}', { why: lines[0].filter(Boolean).join(': ') }), multiline: true }); go(b[0], b[2]); return []; }
      return ask(p, lines, done);
    };
    function ask(p, lines, done) {
      var b = p.to, n = p.ok.length, dlg = document.createElement('dialog'), id = (t.id || 's4t') + '-paste', h;
      go(b[0], b[2]); from = { n: b[1], c: vis()[b[3]] }; mark();
      p.no.forEach(function (o) { var tr = d.rendered.get('r' + o.id), td = tr && tr.cells[vis().indexOf(o.c)]; if (td) td.setAttribute('data-s4-refused', ''); });
      dlg.className = 's4-dialog s4-cell-paste'; dlg.setAttribute('aria-labelledby', id);
      dlg.innerHTML = '<h2 class="s4-dialog-headline" id="' + id + '"></h2><div class="s4-dialog-content"><dl></dl></div><div class="s4-dialog-actions"><button class="s4-button" data-variant="tonal" data-close="cancel" type="button">' + S4.util.esc(W('Cancel')) + '</button><button class="s4-button" data-variant="filled" data-close="paste" type="button"></button></div>';
      h = dlg.querySelector('h2'); h.textContent = W(['{n} cell of {total} can’t be pasted', '{n} cells of {total} can’t be pasted'], { n: p.cells - n, total: p.cells });
      dlg.querySelector('[data-close="paste"]').textContent = W(['Paste the Other Cell', 'Paste the Other {n}'], { n: n });
      lines.forEach(function (l) { var dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = l[0]; dd.textContent = l[1]; dlg.querySelector('dl').append(dt, dd); });
      document.body.appendChild(dlg); S4.util.wear(dlg, t); S4.init(dlg);
      return new Promise(function (yes) {
        dlg.addEventListener('s4-close', function (e) {
          t.querySelectorAll('[data-s4-refused]').forEach(function (td) { td.removeAttribute('data-s4-refused'); });
          setTimeout(function () { dlg.remove(); }, 1000);
          if (e.detail.value === 'paste') yes(done()); else { from = null; mark(); yes([]); }
        });
        S4.dialog.open(dlg, { anchor: cellAt(b[0], b[2]), around: function () {   /* the block, as far as it shows */
          var w = wrap.getBoundingClientRect(), a = cellAt(b[0], b[2]) || knob, z = cellAt(Math.min(b[1], d.last), b[3]) || a, p = a.getBoundingClientRect(), q = z.getBoundingClientRect();
          return new DOMRect(Math.max(w.left, Math.min(p.left, q.left)), p.top, Math.min(w.right, Math.max(p.right, q.right)) - Math.max(w.left, Math.min(p.left, q.left)), Math.min(w.bottom, innerHeight, q.bottom) - p.top);
        } });
      });
    }
    /* block({ id, field }, { id, field }): picks a block of cells from code; the focus stays where it is. block() lets it go */
    d.block = function (a, z) {
      from = null; var f = function (p) { return { n: d.find('r' + p.id), c: c.col(p.field) }; };
      if (a) { a = f(a); z = z ? f(z) : a; if (a.n < 0 || z.n < 0 || !a.c || !z.c) return; from = a; d.current = z.n; cc = z.c; d.roving(); }
      mark();
    };
    /* set([{ id, field, value }], label): the app's own change to many cells, one step of the history */
    d.set = function (list, label) { return change(list, 'set', label || many(list.length, /* words */ ['{n} cell changed', '{n} cells changed'])); };
    /* refuse(change, words): a value already taken comes back (a server said no): the value before it, what was typed and why */
    d.refuse = function (x, why) {
      var k = c.col(x.field), id = String(x.id), row = d.rows[d.index[id]]; if (!row || !k) return;
      var b = { id: id, field: x.field, text: x.text != null ? x.text : words(k, row), why: why };
      if ('previous' in x) row[x.field] = x.previous;
      bad.set(id + '\n' + x.field, b); var f = {}; f[x.field] = 1; refresh([id], f); S4.util.say(W('{name}: {why}', { name: W('{a}, {b}', { a: k.label, b: d.name(row) }), why: why }));
      if (idOf(d.current) === id && cc === k && !ed) tell();
    };
    d.cellNow = function () { var id = idOf(d.current); at(); return id == null ? null : { id: id, field: cc.field, row: d.rows[item(d.current).i], value: d.rows[item(d.current).i][cc.field] }; };
    Object.defineProperty(d, 'refused', { get: function () { return Array.from(bad.values()); } });

    /* ---------- the rows are drawn again (sorted, filtered, new data): the place, the block and what is being typed stay ---------- */
    function around(fn, args) {
      if (busy) return fn.apply(d, args);
      var due = d.due; d.due = false;   /* what is read here is the drawing on screen, not the one that waits (asking for that would come back here) */
      var a = document.activeElement, had = d.body.contains(a), typing = ed && a === ed.input, sel = typing && [ed.input.selectionStart, ed.input.selectionEnd], ends = from && [idOf(from.n), idOf(d._current), Math.abs(from.n - d._current)];
      d.due = due; busy++; try { fn.apply(d, args); } finally { busy--; }
      if (from) { var f = d.find('r' + ends[0]), z = d.find('r' + ends[1]); if (f < 0 || z < 0 || Math.abs(f - z) !== ends[2]) from = null; else from.n = f; }
      if (ed) {
        var n = d.find('r' + ed.id), v = vis().indexOf(ed.c), td = n >= 0 && v >= 0 && (cellAt(n, v) || (busy++, d.reveal(n), busy--, cellAt(n, v)));
        if (!td) { save(true); }
        else { if (ed.input.parentNode !== td) { td.setAttribute('data-s4-editing', ''); busy++; td.appendChild(ed.input); if (typing) { ed.input.focus({ preventScroll: true }); ed.input.setSelectionRange(sel[0], sel[1]); } busy--; } d.current = n; }
      } else if (had && !d.body.contains(document.activeElement)) back();
      if (!d.items.length) stop = null;
      mark(); if (note) tell(ed && note.lastChild.textContent);
    }
    /* the cell that had the focus is not drawn any more: scrolled far away, or its rows were replaced. The table's box keeps the
       keyboard, and the next key goes back to the cell */
    function back() {
      var el = d.items.length && target(d.current, at());
      if (el) { d.roving(); el.focus({ preventScroll: true }); } else if (d.items.length) { parked = true; wrap.tabIndex = -1; wrap.focus({ preventScroll: true }); } else S4.util.land();
    }
    d.draw = function () { around(P.draw, arguments); };
    d.redraw = function () { around(P.redraw, arguments); };
    d.put = function () { around(P.put, arguments); };

    /* ---------- keys ---------- */
    d.keys = function (e) {
      var a = document.activeElement, k = e.key, mod = e.ctrlKey || e.metaKey, tr;
      if (e.defaultPrevented || ed || !a) return;
      if (parked && a === wrap) { if (/^(Shift|Control|Meta|Alt)$/.test(k)) return; go(d.current, at()); a = document.activeElement; }
      tr = a.closest('tbody tr[data-n]'); if (!tr || !d.body.contains(tr) || (S4.util.typable(a) && a.type !== 'checkbox')) return;
      var n = +tr.dataset.n, it = item(n), td = a.closest('td, th'), last = d.items.length - 1, page = d.pageSize();
      if (it.t === 'd') { if (k === 'Escape') { e.preventDefault(); go(n - 1, at()); } else if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); go(k === 'ArrowUp' ? n - 1 : n + 1, at()); } return; }
      if (n !== d.current) d.current = n;
      if (td && it.t === 'r') cc = vis()[td.cellIndex];
      var v = at(), end = vis().length - 1, stay = function () { e.preventDefault(); };
      if (/^(Arrow|Page|Home|End|Escape)/.test(k)) run = null;
      if (e.altKey) return;
      if (it.t === 'g' && !/^(Arrow(Up|Down)|Page|Home|End|[cC]$)/.test(k)) { P.keys.call(d, e); return; }
      var side = k === (rtl() ? 'ArrowLeft' : 'ArrowRight') ? 1 : k === (rtl() ? 'ArrowRight' : 'ArrowLeft') ? -1 : 0;
      if (k === 'ArrowUp' && n === 0 && !e.shiftKey && !mod) { var h = cc.th.querySelector('.s4-table-sort, input, button'); d.headRove(h); if (d.headTo()) stay(); return; }
      if (k === 'ArrowDown' || k === 'ArrowUp') { stay(); go(mod ? (k === 'ArrowUp' ? 0 : last) : n + (k === 'ArrowDown' ? 1 : -1), v, e.shiftKey); return; }
      if (side) { stay(); go(n, mod ? (side > 0 ? end : 0) : v + side, e.shiftKey); return; }
      if (k === 'PageDown' || k === 'PageUp') { stay(); go(n + (k === 'PageDown' ? page : -page), v, e.shiftKey); return; }
      if (k === 'Home' || k === 'End') { stay(); go(mod ? (k === 'Home' ? 0 : last) : n, k === 'Home' ? 0 : end, e.shiftKey); return; }
      var q = k.toLowerCase();
      if (mod) {
        if (q === 'a') { stay(); if (d.multi()) d.sel.all('all'); else { go(last, end); from = { n: 0, c: vis()[0] }; mark(); } }
        else if (q === 'c' && !e.shiftKey) { stay(); d.copy(); }
        else if (q === 'x') { stay(); d.copy(); clear(); }
        else if (q === 'd') { stay(); d.fill(); }
        return;
      }
      if (k === 'Escape') { if (from) { stay(); e.stopPropagation(); go(n, v); } else if (a !== td) { stay(); e.stopPropagation(); td.focus({ preventScroll: true }); } else if (d.selected.size) d.sel.keydown(e, n); return; }
      if (k === ' ' && e.shiftKey && d.multi()) { stay(); d.sel.toggle(n, undefined, 'toggle'); return; }
      if (k === 'ContextMenu' || (k === 'F10' && e.shiftKey)) { var m = tr.querySelector('.s4-table-row-menu'); if (m) { stay(); m.click(); } return; }
      if (a !== td) return;   /* a control of the cell: Enter and Space are its own */
      if (k === 'Enter' || k === 'F2') { stay(); if (edit(null, k === 'Enter')) return; if (k === 'F2') return; var in1 = td.querySelector('a[href], button'); if (in1) in1.click(); else d.activate(tr); return; }
      if (k === 'Delete' || k === 'Backspace') { stay(); clear(); return; }
      if ((k.length === 1 || k === 'Process' || k === 'Dead') && !(k === ' ' && !edits(cc))) edit('');   /* the browser puts the key itself into the field, a word being composed too */
    };

    /* ---------- mouse and finger ---------- */
    var where = function (e) { var td = e.target.closest('tbody td'), tr = td && td.parentNode; return td && d.body.contains(tr) && item(+tr.dataset.n) && item(+tr.dataset.n).t === 'r' && !e.target.closest(CONTROL) && vis()[td.cellIndex].kind === 'field' ? { n: +tr.dataset.n, v: td.cellIndex, td: td } : null; };
    /* a drag over cells (a block), or of the handle (fill): the row and the column under the pointer from what is known already, and the
       table scrolls while the pointer is past its edge */
    function follow(e, fn, done) {
      var r = wrap.getBoundingClientRect(), x = e.clientX, y = e.clientY, raf = 0, head = d.headH || 0, dir = rtl() ? -1 : 1;
      drag = true;
      var look = function () {
        raf = 0; var dy = y < r.top + head ? y - r.top - head : y > r.bottom ? y - r.bottom : 0, dx = x < r.left ? x - r.left : x > r.right ? x - r.right : 0;
        if (dy) wrap.scrollTop += Math.max(-24, Math.min(24, dy)); if (dx) wrap.scrollLeft += Math.max(-24, Math.min(24, dx));
        d.offsets(); var top = wrap.scrollTop, n = d.at(Math.max(0, Math.min(y, r.bottom - 1) - r.top + top - head)), v = 0, left = 0, px = dir > 0 ? x - r.left + wrap.scrollLeft : r.right - x - wrap.scrollLeft;
        vis().some(function (k, i) { v = i; left += k.is; return left > px; });
        fn(n, v); if (dy || dx) raf = requestAnimationFrame(look);
      };
      var move = function (ev) { x = ev.clientX; y = ev.clientY; if (!raf) raf = requestAnimationFrame(look); };
      var ac = new AbortController(), o = { signal: ac.signal, capture: true }, finish = function (ok) { return function (ev) { if (ev.type === 'keydown' && ev.key !== 'Escape') return; if (ev.type === 'keydown') { ev.preventDefault(); ev.stopPropagation(); } else if (raf) { cancelAnimationFrame(raf); look(); cancelAnimationFrame(raf); } ac.abort(); drag = null; done(ok); }; };
      addEventListener('pointermove', move, o); addEventListener('pointerup', finish(true), o); addEventListener('pointercancel', finish(false), o); addEventListener('keydown', finish(false), o);
    }
    t.addEventListener('pointerdown', function (e) {
      touch = e.pointerType !== 'mouse';
      if (e.target === knob && !e.button) {
        e.preventDefault(); e.stopPropagation();
        var b = box(), to = b[1], src = rowsIn(b[0], b[1]);
        follow(e, function (n) { to = Math.max(b[1], n); mark(to); }, function (ok) {
          if (ok && to > b[1]) { fill([b[1] + 1, to, b[2], b[3]], src); go(b[0], b[2]); from = { n: to, c: vis()[b[3]] }; }
          mark(); if (!t.contains(document.activeElement)) back();
        });
        return;
      }
      var p = where(e); if (!p || touch || e.ctrlKey || e.metaKey) return;
      if (e.button) { var b2 = box(); if (e.button === 2 && !(p.n >= b2[0] && p.n <= b2[1] && p.v >= b2[2] && p.v <= b2[3])) go(p.n, p.v); return; }
      if (ed && ed.input.parentNode === p.td) return;
      go(p.n, p.v, e.shiftKey);
      if (t.hasAttribute('data-fixed')) follow(e, function (n, v) { if (n !== d.current || v !== at()) go(n, v, true, true); }, function () { mark(); });
    }, true);
    t.addEventListener('mousedown', function (e) { if (where(e) || e.target === knob) e.preventDefault(); });   /* the cell has the focus already, and a drag selects cells, not words */
    t.addEventListener('click', function (e) {
      if (e.target.closest('.s4-cell-input') || e.target === knob) { e.stopImmediatePropagation(); return; }
      var p = where(e); if (!p || e.ctrlKey || e.metaKey) return;
      if (!touch) { e.s4Handled = true; return; }   /* a mouse makes the cell current; rows are picked by their box, Shift+Space or Ctrl+click, and open with a double-click */
      if (!edits(vis()[p.v]) || d.selected.size) return;
      e.s4Handled = true; go(p.n, p.v); edit();   /* a tap on a cell that edits puts the cursor in it: the person's own tap (0049) */
    }, true);
    t.addEventListener('dblclick', function (e) { var p = where(e); if (!p || touch) return; e.stopImmediatePropagation(); if (!edit()) d.activate(p.td.parentNode); }, true);
    wrap.addEventListener('keydown', function (e) { if (parked && e.target === wrap) d.keys(e); });
    t.addEventListener('focusin', function (e) { if (e.target.closest('tbody')) parked = false; mark(); });
    t.addEventListener('focusout', function (e) { if (!busy && e.relatedTarget && !t.contains(e.relatedTarget)) { mark(); if (note && !ed) { note.remove(); note = null; } } });
    S4.util.live(t, function (signal) {
      var o = { signal: signal }, mine = function () { var a = document.activeElement; return !ed && a && ((a === wrap && parked) || (d.body.contains(a) && !(S4.util.typable(a) && a.type !== 'checkbox'))); };
      document.addEventListener('paste', function (e) { if (!mine()) return; e.preventDefault(); d.paste(e.clipboardData.getData('text/plain')); }, o);
      document.addEventListener('beforepaste', function (e) { if (mine()) e.preventDefault(); }, o);   /* Safari asks first whether a paste outside a field is wanted */
      document.addEventListener('pointerdown', function (e) { if (!t.contains(e.target) && from && !e.target.closest('button, a, .s4-menu, dialog')) { from = null; mark(); } }, o);
      return function () { if (note) { note.remove(); note = null; } };
    });

    /* ---------- the keys, said (decision 0067) ---------- */
    d.hint = function () {
      var many = d.multi();
      if (!t.hasAttribute('aria-description')) W.to(t, 'aria-description', many ? 'Arrow keys move between cells. In a cell that edits, type, or press Enter or F2: Enter saves and moves down, Tab moves on, Escape puts it back. Shift with the arrows selects cells; Ctrl+C copies, Ctrl+V pastes, Ctrl+D fills down, Delete empties, Ctrl+Z undoes. Shift+Space selects the row, Ctrl+A every row shown. Up from the first row reaches the column headers, Down returns.' : 'Arrow keys move between cells. In a cell that edits, type, or press Enter or F2: Enter saves and moves down, Tab moves on, Escape puts it back. Shift with the arrows selects cells; Ctrl+C copies, Ctrl+V pastes, Ctrl+D fills down, Delete empties, Ctrl+Z undoes. Up from the first row reaches the column headers, Down returns.');
      var had = d.under('.s4-table-hint'); P.hint.call(d);
      var h = d.under('.s4-table-hint'); if (h && h !== had) W.to(h, '', many ? 'Type to edit, Enter saves and moves down. Shift with the arrows selects cells, Ctrl+D fills down, Ctrl+Z undoes. Shift+Space selects the row. Up from the first row reaches the column headers.' : 'Type to edit, Enter saves and moves down. Shift with the arrows selects cells, Ctrl+D fills down, Ctrl+Z undoes. Up from the first row reaches the column headers.');
    };
  };
  S4.cells.parse = fromTSV;

  /* columns that fit a narrow window (data-fit-columns): a column of words is squeezed as far as its longest word, so its text goes on
     to a second line and no word is split; numbers, dates and drawn cells keep their width. What still does not fit folds by
     data-priority, and then the table scrolls with the column that names the row held in place */
  S4.tableFit = function (cols, room) {
    var d = cols.table._s4data, probe = document.createElement('canvas').getContext('2d'), fonts = {};
    var wide = function (words, el) { var s = getComputedStyle(el); probe.font = fonts[el.tagName] = fonts[el.tagName] || s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily; return words.reduce(function (m, w) { return Math.max(m, probe.measureText(w).width); }, 0); };
    if (!d || !d.sized) return;
    if (!cols.worded) {
      cols.worded = true; var pad = 36 - cols.slim();
      cols.cols.forEach(function (c) {
        c.word = 0; if (c.kind !== 'field' || c.th.matches('.num, .s4-num, [data-format], [data-edit="number"]') || (d.opts.cell && d.opts.cell[c.field])) return;
        var top = [];   /* the longest words of every row, by their letters; the widest of them is measured */
        d.rows.forEach(function (r) { str(r[c.field]).split(/\s+/).forEach(function (w) { if (top.length < 12 || w.length > top[11].length) { if (top.indexOf(w) < 0) { top.push(w); top.sort(function (a, b) { return b.length - a.length; }); top.length = Math.min(top.length, 12); } } }); });
        c.word = Math.ceil(Math.max(wide(top, cols.table), wide(c.label.split(/\s+/), c.th) + (c.th.hasAttribute('aria-sort') ? 24 : 0))) + pad;
      });
    }
    var need = 0; cols.cols.forEach(function (c) { c.least = c.word ? Math.min(c.word, c.width) : c.width; if (!c.hidden && !(c.prio && !c.keep)) need += c.least; });
    var first = cols.cols.filter(function (c) { return c.kind === 'field' && !c.hidden; })[0], hold = need > room + 1 && first && first.th.hasAttribute('data-primary');
    if (first && (hold ? !first.pin : first.held)) { first.held = hold; first.pin = hold ? 'start' : ''; cols.pinSort(); cols.headerOrder(); if (cols.onChange) cols.onChange('fold'); }
  };
  /* columns that are not on screen are never a secret: "2 Columns Hidden" stands under the table and opens the Columns menu (the app's
     own for this table, or one made here), where each can be shown again. It is a button in the Tab order after the table */
  S4.tableFit.more = function (d) {
    var t = d.table; if (!d.wrap || d.under('.s4-table-more')) return;
    if (!t.id) t.id = 's4t' + Math.random().toString(36).slice(2, 8);
    var menu = document.querySelector('.s4-menu[data-table-columns="#' + t.id + '"]'), b = document.createElement('button');
    if (!menu) { menu = document.createElement('div'); menu.className = 's4-menu'; menu.setAttribute('data-table-columns', '#' + t.id); d.W.to(menu, 'aria-label', 'Columns'); S4.util.stand(t, menu); }
    if (!menu.id) menu.id = t.id + '-columns';
    b.type = 'button'; b.className = 's4-button s4-table-more'; b.dataset.variant = 'text'; b.dataset.size = 'xs'; b.dataset.color = 'neutral'; b.setAttribute('data-menu', menu.id); b.hidden = true;
    if (d.wrap.dataset.when) b.dataset.when = d.wrap.dataset.when;
    b.innerHTML = '<span class="s4-button-label"></span><span class="s4-icon" data-icon="chevron-down"></span>';
    S4.util.stand(d.wrap, b, function () { d.wrap.after(b); S4.init(b.parentNode); });
    d.c.more = function () {
      var n = d.fields().filter(function (c) { return c.hidden || c.folded; }).length, words = d.W(['{n} Column Hidden', '{n} Columns Hidden'], { n: n });
      if (b.hidden !== !n) { if (!n) S4.util.release(b, t); b.hidden = !n; }
      if (n && b.firstChild.textContent !== words) b.firstChild.textContent = words;
    };
  };
  /* the room, shared: each column gives up the same part of what it can spare */
  S4.tableFit.share = function (vis, room) {
    var total = 0, spare = 0; vis.forEach(function (c) { total += c.width; spare += c.width - c.least; });
    var part = spare ? Math.min(1, (total - room) / spare) : 0;
    return vis.map(function (c) { return Math.max(c.least, Math.floor(c.width - (c.width - c.least) * part)); });
  };
})();
