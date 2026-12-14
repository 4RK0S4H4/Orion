/* Orion copy (decision 0099): values that are very easy to copy, for helper apps that move data from one app into another.
   The copy pack (orion.copy.min.css/js); the full bundle has it too.
     .s4-copy                      a copy box: label and value, the whole box is one button (tap, click, Enter, Space)
     .s4-text-field[data-copy]     a Copy button in the field's trailing slot, there once the field has text
     [data-copy-all="#form"]       Copy All: the values one per line; data-copy-format="labels|row" picks another single
                                   format; data-copy-formats (rare, opt-in) turns the button into a menu of the formats
     .s4-copy-list                 a batch: copy boxes in a list, with a Copy All
     [data-copy-new] beside a box  generated text: New makes another (data-generate="password|id|code" or S4.copy.generate)
     table.s4-table[data-copy-cells]   tap a body cell to copy it; selected rows copy with Ctrl/Cmd+C ([data-copy-rows] too)
     table.s4-table[data-copy-range]   a rectangle of cells: Shift+click, a drag across cells or Shift with the arrows
     [data-copy-selection="#table"]    a Copy action (in a selection bar) for the table's selected rows
   After copying, the box flashes once (its layer in and out on State) and its icon cross-fades to a check and back
   (S4.icon.set); a polite live region says what was copied. Focus a box and Ctrl/Cmd+C copies it, only while nothing is
   selected on the page, so copying selected text is never taken over. Rows and ranges go as TSV (text/plain) and as an
   HTML table (text/html), so they paste as a table in Excel, Google Sheets and Numbers. The clipboard is S4.util.copy only
   (decision 0073). Events: s4-copy { text, ok, kind } on what was copied ('box', 'field', 'all', 'cell', 'range', 'rows'). */
(function () {
  'use strict';
  var S4 = window.S4;
  if (!S4 || S4.copy) return;
  var HOLD = 1800;   /* how long the check stays, as on the code block's Copy */
  var uid = 0;
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var icon = function (n) { return '<span class="s4-icon" data-icon="' + n + '" aria-hidden="true"></span>'; };
  var trim = function (t) { return String(t == null ? '' : t).replace(/^\s+|\s+$/g, ''); };

  /* ---------- the clipboard formats ---------- */
  /* one cell as Excel writes it: quoted (quotes doubled) when it holds a tab, a line break or a quote */
  function cell(v) { v = v == null ? '' : String(v); return /[\t\r\n"]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function toTSV(rows) { return rows.map(function (r) { return r.map(cell).join('\t'); }).join('\n'); }
  function toHTML(rows) {
    return '<table><tbody>' + rows.map(function (r) {
      return '<tr>' + r.map(function (v) { return '<td>' + esc(v == null ? '' : v).replace(/\r?\n/g, '<br>') + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table>';
  }
  /* write(text, { html, rows, silent, done, fail }) -> Promise<ok>: S4.util.copy, with text/html beside the text where the
     browser has ClipboardItem (rows: the TSV and the HTML table are made from them) */
  function write(text, o) {
    o = o || {};
    if (o.rows) { text = toTSV(o.rows); o.html = toHTML(o.rows); }
    var C = window.ClipboardItem, opts = { silent: o.silent !== false, done: o.done, fail: o.fail };
    if (o.html && C) {
      try { opts.items = [new C({ 'text/plain': new Blob([String(text)], { type: 'text/plain' }), 'text/html': new Blob([o.html], { type: 'text/html' }) })]; } catch (e) { /* the text alone */ }
    }
    return S4.util.copy(text, opts);
  }
  /* what an element copies: a box's value (or its data-copy-value), a field's value, a cell's text */
  function text(el) {
    if (!el) return '';
    if (el.hasAttribute('data-copy-value')) return el.getAttribute('data-copy-value');
    var c = el.matches('input, textarea, select') ? el : el.matches('.s4-text-field') && el.querySelector('input, textarea, select');
    if (c) return c.tagName === 'SELECT' ? (c.selectedOptions[0] ? trim(c.selectedOptions[0].textContent) : '') : c.value;
    var v = el.querySelector('.s4-copy-value');
    return trim((v || el).innerText != null && (v || el).getClientRects().length ? (v || el).innerText : (v || el).textContent);
  }
  function labelOf(el) {
    var l = el.querySelector('.s4-copy-label') || (el.matches('.s4-text-field') && el.querySelector('label'));
    return l ? trim(l.textContent) : '';
  }

  /* ---------- feedback: a flash, a check, and the words in the live region ---------- */
  function flash(el) {
    el.setAttribute('data-s4-flash', ''); clearTimeout(el._s4flash);
    el._s4flash = setTimeout(function () { el.removeAttribute('data-s4-flash'); }, (parseFloat(S4.util.css('--s4-motion-state', el)) || 0) + 60);
  }
  function check(el) {
    var i = el.querySelector('.s4-icon'); if (!i) return;
    var rest = i._s4rest || (i._s4rest = i.getAttribute('data-icon') || 'copy');
    S4.icon.set(i, 'check'); clearTimeout(el._s4check);
    el._s4check = setTimeout(function () { S4.icon.set(i, rest); }, HOLD);
  }
  /* a labelled button (Copy All) says it: its words cross-fade to "Copied" and back */
  function said(b) {
    check(b);
    var l = b.querySelector('.s4-button-label') || [].filter.call(b.childNodes, function (n) { return n.nodeType === 3 && trim(n.nodeValue); })[0];
    if (!l) return;
    if (l.nodeType === 3) { var s = document.createElement('span'); s.className = 's4-button-label'; s.textContent = trim(l.nodeValue); l.replaceWith(s); l = s; }
    if (!l._s4rest) l._s4rest = l.textContent;
    S4.transition.swap(l, 'Copied'); clearTimeout(b._s4said);
    b._s4said = setTimeout(function () { S4.transition.swap(l, l._s4rest); }, HOLD);
  }
  function say(t) { if (S4.util.say) S4.util.say(t); }
  /* copy(el, text, { kind, what, rows, html, show }) -> Promise<ok>: write it, then answer on el */
  function copy(el, t, o) {
    o = o || {};
    return write(t, { rows: o.rows, html: o.html }).then(function (ok) {
      if (ok) { if (o.show !== false) flash(el); if (o.check !== false) (o.said ? said : check)(el); }
      say(ok ? (o.what ? o.what + ' copied' : 'Copied') : 'Couldn’t copy. Select the text and copy it yourself.');
      S4.util.emit(el, 's4-copy', { text: o.rows ? toTSV(o.rows) : t, ok: ok, kind: o.kind || 'box' });
      return ok;
    });
  }

  /* ---------- Copy All: one format by default, another by attribute, a menu of formats only as a rare opt-in ---------- */
  var FORMATS = {
    lines: { label: 'Values, One per Line', make: function (f) { return f.map(function (x) { return x[1]; }).join('\n'); } },
    labels: { label: 'Label: Value Lines', make: function (f) { return f.map(function (x) { return (x[0] ? x[0] + ': ' : '') + x[1]; }).join('\n'); } },
    row: { label: 'One Spreadsheet Row', make: function (f) { return toTSV([f.map(function (x) { return x[1]; })]); }, rows: true }
  };
  /* the [label, value] pairs of a form, a list or any container, in order: copy boxes and text fields (never a password) */
  function fields(root) {
    return [].filter.call(root.querySelectorAll('.s4-copy, .s4-text-field'), function (el) {
      var c = el.matches('.s4-text-field') && el.querySelector('input, textarea, select');
      return el.matches('.s4-copy') ? !el.closest('.s4-text-field') : !!c && !/^(password|hidden|checkbox|radio|file|button|submit|reset|range|color)$/.test(c.type);
    }).map(function (el) { return [labelOf(el), text(el)]; });
  }
  function all(root, format) {
    var f = FORMATS[format] || FORMATS.lines, pairs = fields(root);
    return { text: f.make(pairs), rows: f.rows ? [pairs.map(function (x) { return x[1]; })] : null };
  }
  function targetOf(b) {
    var sel = b.getAttribute('data-copy-all');
    return (sel && document.querySelector(sel)) || b.closest('form, .s4-copy-list, fieldset, section') || document.body;
  }
  function copyAll(b, format) {
    var a = all(targetOf(b), format);
    return copy(b, a.text, { rows: a.rows, kind: 'all', what: 'All', said: true, show: false });
  }

  /* ---------- generated text ---------- */
  function pick(set, n) { var a = new Uint32Array(n), s = ''; crypto.getRandomValues(a); for (var i = 0; i < n; i++) s += set.charAt(a[i] % set.length); return s; }
  var GEN = {
    password: function (n) { return pick('ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!#$%&*+?', n || 16); },
    id: function () { if (crypto.randomUUID) return crypto.randomUUID(); var h = pick('0123456789abcdef', 32); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-a' + h.slice(17, 20) + '-' + h.slice(20); },
    code: function () { var s = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return pick(s, 4) + '-' + pick(s, 4) + '-' + pick(s, 4); }
  };
  /* a box's value changes: it cross-fades (S4.transition.swap) and any copied mark goes */
  function set(box, value) {
    var v = box.querySelector('.s4-copy-value') || box;
    box.removeAttribute('data-copy-value');
    S4.transition.swap(v, String(value));
    S4.util.emit(box, 's4-change', { value: String(value) });
  }
  function renew(box) {
    var fn = box._s4gen || GEN[box.getAttribute('data-generate')]; if (!fn) return;
    set(box, fn.call(box, +box.getAttribute('data-length') || undefined));
  }
  function boxFor(b) {
    var sel = b.getAttribute('data-copy-new');
    return (sel && document.querySelector(sel)) || (b.parentNode && b.parentNode.querySelector('.s4-copy'));
  }

  /* ---------- copy boxes, fields, Copy All, New ---------- */
  /* a long unbroken value (a link, an ID) wraps between its parts, after / . - _ ? & = # and @, never inside a word */
  function breaks(v) {
    if (!v || v.children.length || !/[\/.\-_?&=#@]\S{8}/.test(v.textContent)) return;
    v.innerHTML = esc(v.textContent).replace(/([\/.\-_?&=#@]+)(?=\S)/g, '$1<wbr>');
  }
  function wireBox(box) {
    if (!S4.util.once(box, 'copy')) return;
    if (!box.querySelector(':scope > .s4-icon')) box.insertAdjacentHTML('beforeend', icon('copy'));
    /* its name says what it does: "Copy Order Number, A-20418-77" (the words a person sees, with the verb) */
    if (!box.querySelector(':scope > .s4-visually-hidden')) box.insertAdjacentHTML('afterbegin', '<span class="s4-visually-hidden">Copy </span>');
    breaks(box.querySelector('.s4-copy-value'));
    var g = box.getAttribute('data-generate'); if (g && GEN[g] && !trim(text(box))) renew(box);
  }
  function wireField(f) {
    if (!S4.util.once(f, 'copy')) return;
    var c = f.querySelector('input, textarea'); if (!c) return;
    var lab = f.querySelector('label'), name = labelOf(f) || 'Value';
    var b = document.createElement('button');
    b.type = 'button'; b.className = 's4-icon-button s4-copy-field'; b.setAttribute('aria-label', 'Copy ' + name); b.innerHTML = icon('copy');
    (lab && c.compareDocumentPosition(lab) & 4 ? lab : c).after(b);
    /* the button keeps its place while the field is empty (nothing shifts or re-wraps when it shows), out of reach and unseen */
    var sync = function () {
      var off = !c.value;
      if (b.hasAttribute('data-s4-empty') === off) return;
      b.toggleAttribute('data-s4-empty', off); b.tabIndex = off ? -1 : 0;
      if (off) b.setAttribute('aria-hidden', 'true'); else b.removeAttribute('aria-hidden');
    };
    b.setAttribute('data-s4-empty', ''); b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); sync();
    c.addEventListener('input', sync); c.addEventListener('change', sync);
    var form = f.closest('form'); if (form) form.addEventListener('reset', function () { setTimeout(sync); });
    f._s4copySync = sync;
    b.addEventListener('click', function () { if (c.value) copy(b, c.value, { kind: 'field', what: name, show: false }); });
  }
  function wireAll(b) {
    if (!S4.util.once(b, 'copyAll')) return;
    var list = b.getAttribute('data-copy-formats');
    if (list == null) { b.addEventListener('click', function () { copyAll(b, b.getAttribute('data-copy-format')); }); return; }
    /* the rare opt-in: a menu of formats (data-copy-formats="lines labels row", or empty for all three) */
    var keys = (trim(list) ? list.split(/[\s,]+/) : Object.keys(FORMATS)).filter(function (k) { return FORMATS[k]; });
    var m = document.createElement('div');
    m.className = 's4-menu'; m.id = 's4-copy-menu-' + (++uid); m.setAttribute('aria-label', 'Copy All As');
    m.innerHTML = keys.map(function (k) { return '<button class="s4-menu-item" type="button" data-value="' + k + '">' + FORMATS[k].label + '</button>'; }).join('');
    b.after(m); b.setAttribute('data-menu', m.id);
    if (!b.querySelector('[data-icon="chevron-down"]')) b.insertAdjacentHTML('beforeend', icon('chevron-down'));   /* one button that opens a menu */
    m.addEventListener('s4-select', function (e) { copyAll(b, e.detail.value); });
    S4.init(b.parentNode);
  }

  /* ---------- tables (opt-in): a cell, a range of cells, the selected rows ---------- */
  var INTERACTIVE = 'a, button, input, select, textarea, label, summary, [contenteditable], [data-check], [data-row-expand], [data-row-actions]';
  function wireTable(table) {
    if (!S4.util.once(table, 'copy')) return;
    var cells = table.hasAttribute('data-copy-cells') || table.hasAttribute('data-copy-range'), ranges = table.hasAttribute('data-copy-range');
    var data = function () { return table._s4data; };
    var bodyRows = function () { return [].filter.call(table.querySelectorAll('tbody tr'), function (tr) { return !tr.matches('.s4-table-spacer, .s4-table-detail, .s4-table-group') && tr.closest('table') === table; }); };
    /* a row's place: its view index in a data table (data-n), its order in the body otherwise */
    var rowIndex = function (tr) { return data() ? +tr.dataset.n : bodyRows().indexOf(tr); };
    var rowAt = function (n) { if (data()) { var d = data(); return d.row(n); } return bodyRows()[n] || null; };
    var isData = function (td) { return td && td.tagName === 'TD' && td.closest('tbody') && td.closest('table') === table && !td.matches('[data-check], [data-row-expand], [data-row-actions], [colspan]') && !td.closest('.s4-table-detail, .s4-table-group, .s4-table-spacer'); };
    var at = function (td) { return { r: rowIndex(td.parentNode), c: td.cellIndex }; };
    var cellAt = function (p) { var tr = rowAt(p.r); var td = tr && tr.cells[p.c]; return isData(td) ? td : null; };
    var range = null, anchor = null;   /* { r, c } */
    /* the plain text of row n's value cells c0..c1: a data table reads its data (rows not drawn too), a static table its cells */
    function rowText(n, c0, c1) {
      var d = data(), out = [], c;
      if (d) { var it = d.items[n]; if (!it || it.t !== 'r') return null; var all = d.plain(d.rows[it.i]); for (c = c0; c <= Math.min(c1, all.length - 1); c++) if (all[c] != null) out.push(all[c]); return out; }
      var tr = rowAt(n); if (!tr) return null;
      for (c = c0; c <= Math.min(c1, tr.cells.length - 1); c++) if (isData(tr.cells[c])) out.push(text(tr.cells[c]));
      return out;
    }
    /* the shapes (owner, 2026-12-14): a range, and a copied range or rows, are one rounded layer over their cells, inside the
       grid lines (copy.css), measured from the cells' boxes: cells that touch make one box, so rows apart get one each. Placed
       by translate from where the layer rests (right-to-left too); measured again as the table resizes or the layout changes.
       One cell's hover, flash and keyboard ring are the cell's own rounded layer (copy.css) */
    var shapes = {};
    function draw(kind, q, blink) {
      var list = shapes[kind] || (shapes[kind] = []), out = [];
      [].map.call(table.querySelectorAll(q), function (td) { return td.getBoundingClientRect(); }).sort(function (x, y) { return x.top - y.top; }).forEach(function (r) {
        var p = out[out.length - 1];
        if (p && r.top - p[3] < 2) out[out.length - 1] = [Math.min(p[0], r.left), p[1], Math.max(p[2], r.right), Math.max(p[3], r.bottom)];
        else out.push([r.left, r.top, r.right, r.bottom]);
      });
      out.forEach(function (x, i) {
        var el = list[i];
        if (!el) { el = list[i] = document.createElement('span'); el.className = 's4-copy-shape'; table.parentNode.appendChild(el); }
        el.style.inlineSize = x[2] - x[0] + 'px'; el.style.blockSize = x[3] - x[1] + 'px'; el.style.translate = '';
        var o = el.getBoundingClientRect();
        el.style.translate = x[0] - o.left + 'px ' + (x[1] - o.top) + 'px';
        if (blink) flash(el); else el.setAttribute('data-s4-on', '');
      });
      list.slice(out.length).forEach(function (el) { el.removeAttribute('data-s4-on'); });
    }
    function paint() {
      table.querySelectorAll('td[data-s4-in-range]').forEach(function (td) { td.removeAttribute('data-s4-in-range'); });
      if (range) {
        var r0 = Math.min(range.a.r, range.f.r), r1 = Math.max(range.a.r, range.f.r), c0 = Math.min(range.a.c, range.f.c), c1 = Math.max(range.a.c, range.f.c);
        [].forEach.call(table.querySelectorAll('tbody td'), function (td) { if (!isData(td)) return; var p = at(td); if (p.r >= r0 && p.r <= r1 && p.c >= c0 && p.c <= c1) td.setAttribute('data-s4-in-range', ''); });
      }
      draw('range', 'td[data-s4-in-range]');
    }
    new ResizeObserver(paint).observe(table);
    S4.util.onLayoutChange(paint);
    function rangeRows() {
      var r0 = Math.min(range.a.r, range.f.r), r1 = Math.max(range.a.r, range.f.r), c0 = Math.min(range.a.c, range.f.c), c1 = Math.max(range.a.c, range.f.c), out = [];
      for (var n = r0; n <= r1; n++) { var row = rowText(n, c0, c1); if (row) out.push(row); }
      return out;
    }
    function setRange(f, quiet) {
      if (!anchor) anchor = f;
      range = { a: anchor, f: f };
      paint();
      if (!quiet) { var n = Math.abs(range.a.r - range.f.r) + 1, m = Math.abs(range.a.c - range.f.c) + 1; say(n * m === 1 ? '1 cell selected' : (n * m) + ' cells selected, ' + n + (n === 1 ? ' row' : ' rows') + ' by ' + m + (m === 1 ? ' column' : ' columns')); }
    }
    function clearRange() { if (!range) return false; range = null; paint(); return true; }
    /* a data table draws rows as they scroll: their cells take focus and the range stays painted */
    new MutationObserver(function () { if (cells) mark(); if (range) paint(); }).observe(table, { childList: true, subtree: true });
    /* the selected rows, in the table's order, as plain text (the columns that hold values) */
    function selectedRows() {
      var d = data();
      if (d) return d.selection().map(function (id) { var r = d.rows[d.index[id]]; return r ? d.plain(r).filter(function (v) { return v != null; }) : null; }).filter(Boolean);
      return bodyRows().filter(function (tr) { var b = tr.querySelector('[data-check] input[type="checkbox"]'); return b && b.checked; }).map(function (tr) { return rowText(bodyRows().indexOf(tr), 0, tr.cells.length - 1); });
    }
    function copyCell(td) {
      var th = headerOf(td);
      return copy(td, text(td), { kind: 'cell', what: th, check: false });
    }
    function headerOf(td) { var h = table.tHead && table.tHead.rows[table.tHead.rows.length - 1]; var th = h && h.cells[td.cellIndex]; return th ? trim(th.textContent) : ''; }
    function copyRange() {
      var rows = rangeRows(), n = rows.length * (rows[0] ? rows[0].length : 0);
      return write(null, { rows: rows }).then(function (ok) {
        if (ok) draw('flash', 'td[data-s4-in-range]', 1);
        say(ok ? (n === 1 ? 'Cell copied' : n + ' cells copied') : 'Couldn’t copy. Select the text and copy it yourself.');
        S4.util.emit(table, 's4-copy', { text: toTSV(rows), ok: ok, kind: 'range' });
        return ok;
      });
    }
    function copyRows(el) {
      var rows = selectedRows(); if (!rows.length) { say('No rows selected'); return Promise.resolve(false); }
      return write(null, { rows: rows }).then(function (ok) {
        if (ok && el && el !== table) check(el);
        /* the picked rows that are drawn flash, as one shape where they touch */
        if (ok) draw('flash', '[aria-selected="true"] > td, :has(> [data-check] :checked) > td', 1);
        say(ok ? (rows.length === 1 ? '1 row copied' : rows.length + ' rows copied') : 'Couldn’t copy. Select the text and copy it yourself.');
        S4.util.emit(el || table, 's4-copy', { text: toTSV(rows), ok: ok, kind: 'rows' });
        return ok;
      });
    }
    /* a Copy action outside a selection bar shows only while rows are picked (a bar shows and hides itself) */
    var actions = [].filter.call(document.querySelectorAll('[data-copy-selection]'), function (b) { var v = b.getAttribute('data-copy-selection'); return v && !b.closest('.s4-selection-bar') && document.querySelector(v) === table; });
    var syncActions = function () { var n = selectedRows().length; actions.forEach(function (b) { b.hidden = !n; }); };
    if (actions.length) { syncActions(); table.addEventListener('s4-change', syncActions); table.addEventListener('change', function () { setTimeout(syncActions); }); }
    table._s4copy = { rows: copyRows, range: function () { return range ? rangeRows() : null; }, clear: clearRange };

    /* Ctrl/Cmd+C in the table (only while no text is selected): the range, else the selected rows, else the focused cell */
    table._s4copy.key = function () {
      if (range && (range.a.r !== range.f.r || range.a.c !== range.f.c)) { copyRange(); return true; }
      var a = document.activeElement, sel = data() ? data().selected.size : selectedRows().length;
      if (sel && !(cells && isData(a))) { copyRows(table); return true; }
      if (cells && isData(a)) { copyCell(a); return true; }
      if (sel) { copyRows(table); return true; }
      return false;
    };
    if (!cells) return;

    /* the cells take focus with the arrow keys (one Tab stop stays the row's; a cell is -1) */
    function mark() { [].forEach.call(table.querySelectorAll('tbody td'), function (td) { if (isData(td) && !td.hasAttribute('tabindex')) td.tabIndex = -1; }); }
    mark();
    var desc = table.getAttribute('aria-description');
    table.setAttribute('aria-description', (desc ? desc + ' ' : '') + 'Right moves into the cells; a click or Enter on a cell copies it' + (ranges ? '; Shift with the arrows, Shift+click or a drag selects a range of cells' : '') + '; Ctrl+C copies.');

    /* mouse and touch. A plain click or tap on a value cell copies it; a click that ends a text selection, a drag across
       cells (a range), a modifier (Ctrl/Cmd: rows; Shift: the range, or rows without data-copy-range) or a control in the
       cell does not. The row is then not selected or opened by that click (it opens by its link, Enter or a double-click). */
    var down = null, dragged = false;
    table.addEventListener('pointerdown', function (e) {
      var td = e.target.closest && e.target.closest('td'); dragged = false;
      if (!isData(td) || e.button || e.target.closest(INTERACTIVE)) { down = null; return; }
      down = { td: td, x: e.clientX, y: e.clientY, type: e.pointerType };
      if (ranges && e.shiftKey && anchor) { e.preventDefault(); setRange(at(td)); dragged = true; }
    });
    if (ranges) table.addEventListener('pointermove', function (e) {
      if (!down || down.type !== 'mouse' || !(e.buttons & 1)) return;
      var td = document.elementFromPoint(e.clientX, e.clientY); td = td && td.closest('td');
      if (!isData(td) || (td === down.td && !dragged)) return;
      if (!dragged) { dragged = true; anchor = at(down.td); table.setAttribute('data-s4-ranging', ''); var s = getSelection(); if (s) s.removeAllRanges(); }
      setRange(at(td), true);
    });
    document.addEventListener('pointerup', function () {
      if (table.hasAttribute('data-s4-ranging')) { table.removeAttribute('data-s4-ranging'); if (range) setRange(range.f); }
    });
    table.addEventListener('click', function (e) {   /* capture: before table.js's own click */
      var td = e.target.closest('td');
      if (!isData(td) || e.target.closest(INTERACTIVE) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.shiftKey && !ranges) return;   /* Shift+click: the rows' range, as before */
      e.s4Handled = true;   /* table.js leaves this click alone: no row select, no open */
      if (dragged || e.shiftKey) { dragged = false; return; }
      var s = getSelection();
      if (s && !s.isCollapsed && String(s).trim() && table.contains(s.anchorNode)) return;   /* the end of a text selection */
      clearRange(); anchor = at(td);
      copyCell(td);
    }, true);

    /* keys on a cell (capture, before table.js): arrows move between cells, Shift with them selects a range, Enter copies,
       Escape clears the range and then goes back to the row */
    var dirOf = function () { return getComputedStyle(table).direction === 'rtl' ? -1 : 1; };
    function go(p) {
      var td = cellAt(p);
      if (!td && data()) { data().go(p.r); td = cellAt(p); }
      if (!td) return null;
      td.focus({ preventScroll: true }); if (td.scrollIntoView) td.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      return td;
    }
    function step(p, dr, dc, tr) {
      var n = { r: p.r + dr, c: p.c };
      if (dc) { var row = tr || rowAt(p.r), c = p.c + dc; while (row && row.cells[c] && !isData(row.cells[c])) c += dc; if (!row || !row.cells[c]) return null; n.c = c; }
      return n;
    }
    table.addEventListener('keydown', function (e) {
      var a = document.activeElement, k = e.key, dir = dirOf();
      var fwd = k === (dir > 0 ? 'ArrowRight' : 'ArrowLeft'), back = k === (dir > 0 ? 'ArrowLeft' : 'ArrowRight');
      var stop = function () { e.preventDefault(); e.stopPropagation(); };
      /* from the row itself, the forward arrow goes into its first value cell */
      if (a && a.matches && a.matches('tbody tr') && table.contains(a) && fwd && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
        var first = [].filter.call(a.cells, isData)[0]; if (first) { stop(); first.focus({ preventScroll: true }); } return;
      }
      if (!isData(a) || e.altKey) return;
      var p = at(a);
      if (k === 'Enter' && a.matches('[data-edit]')) return;   /* a cell that edits keeps Enter (table.js) */
      if (k === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) { stop(); clearRange(); anchor = p; copyCell(a); return; }
      if (k === 'Escape') { stop(); if (!clearRange()) a.parentNode.focus({ preventScroll: true }); return; }
      if (e.ctrlKey || e.metaKey) return;
      var to = null;
      if (k === 'ArrowUp' || k === 'ArrowDown') to = step(p, k === 'ArrowUp' ? -1 : 1, 0);
      else if (fwd || back) {
        to = step(p, 0, fwd ? 1 : -1, a.parentNode);
        if (!to && !e.shiftKey) {
          /* past the first value cell: the row; past the last: the row's next control (its menu, say), as table.js walks them */
          var ctl = back ? a.parentNode : [].slice.call(a.parentNode.cells, a.cellIndex + 1).map(function (td) { return td.querySelector('a[href], button, input, select, textarea'); }).filter(Boolean)[0];
          if (ctl) { stop(); clearRange(); ctl.focus({ preventScroll: true }); }
          return;
        }
      }
      else if (k === 'Home' || k === 'End') { var cs = [].filter.call(a.parentNode.cells, isData); to = at(k === 'Home' ? cs[0] : cs[cs.length - 1]); }
      else return;
      stop();
      if (!to || to.r < 0) return;
      if (!go(to)) return;
      if (e.shiftKey && ranges) { if (!anchor || !range) anchor = p; setRange(to); }
      else { clearRange(); anchor = to; }
    }, true);
    /* focus that leaves the table, or a click outside it, ends the range */
    document.addEventListener('pointerdown', function (e) { if (range && !table.contains(e.target)) clearRange(); });
  }

  /* Ctrl/Cmd+C on a focused copy box or in a table that copies: never while text is selected, never in a field */
  document.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || (e.key !== 'c' && e.key !== 'C')) return;
    var s = getSelection(); if (s && !s.isCollapsed && String(s)) return;
    var a = document.activeElement; if (!a || !a.closest || S4.util.typable(a)) return;
    var box = a.closest('.s4-copy');
    if (box) { e.preventDefault(); copy(box, text(box), { what: labelOf(box) }); return; }
    var t = a.closest('table.s4-table');
    if (t && t._s4copy && t._s4copy.key()) e.preventDefault();
  });
  /* one listener for every box, New and selection Copy, so boxes added later work too */
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.s4-copy, [data-copy-new], [data-copy-selection]'); if (!t || t.disabled) return;
    if (t.matches('.s4-copy')) { copy(t, text(t), { what: labelOf(t) }); return; }
    if (t.hasAttribute('data-copy-new')) { var box = boxFor(t); if (box) renew(box); return; }
    var sel = t.getAttribute('data-copy-selection'), bar = t.closest('.s4-selection-bar');
    var table = (sel && document.querySelector(sel)) || (bar && bar.id && document.querySelector('table[data-selection-bar="#' + bar.id + '"]'));
    if (table && table._s4copy) table._s4copy.rows(t);
  });

  S4.copy = {
    text: text, toTSV: toTSV, toHTML: toHTML, write: write, set: set, formats: FORMATS,
    /* copy an element's value with the box's answer (flash, check, the live region) */
    copy: function (el, value) { return copy(el, value == null ? text(el) : value, { what: labelOf(el) }); },
    /* the text of a form or list in a format ('lines', 'labels', 'row') */
    all: function (root, format) { return all(root, format).text; },
    /* a box's generator: fn() returns its next value; New (or S4.copy.renew) calls it */
    generate: function (box, fn) { box._s4gen = fn; if (!trim(text(box))) renew(box); },
    renew: renew,
    /* the selected rows of a table with data-copy-cells, -range or -rows, as TSV and an HTML table */
    rows: function (table) { return table && table._s4copy ? table._s4copy.rows(table) : Promise.resolve(false); }
  };

  S4.register('copy', function (scope) {
    S4.util.all(scope, '.s4-copy').forEach(wireBox);
    S4.util.all(scope, '.s4-text-field[data-copy]').forEach(wireField);
    S4.util.all(scope, '[data-copy-all]').forEach(wireAll);
    S4.util.all(scope, 'table.s4-table[data-copy-cells], table.s4-table[data-copy-range], table.s4-table[data-copy-rows]').forEach(wireTable);
  });
})();
