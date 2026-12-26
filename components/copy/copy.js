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
   After copying, only the box's icon moves: it shrinks and pops to a check and back, calmer (Shrink and Pop, decision 0099
   amended 2026-12-16; the box does not flash); a polite live region says what was copied. Focus a box and Ctrl/Cmd+C copies it, only while nothing is
   selected on the page, so copying selected text is never taken over. Rows and ranges go as TSV (text/plain) and as an
   HTML table (text/html), so they paste as a table in Excel, Google Sheets and Numbers. The clipboard is S4.util.copy only
   (decision 0073). Events: s4-copy { text, ok, kind } on what was copied ('box', 'field', 'all', 'cell', 'range', 'rows'). */
(function () {
  'use strict';
  var S4 = window.S4;
  if (!S4 || S4.copy) return;
  var HOLD = 1800;   /* how long the check stays, as on the code block's Copy */
  var uid = 0;
  var esc = S4.util.esc;
  var icon = function (n) { return '<span class="s4-icon" data-icon="' + n + '" aria-hidden="true"></span>'; };
  var trim = function (t) { return String(t == null ? '' : t).trim(); };
  var real = function (v) { return v != null; };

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
    var C = window.ClipboardItem; o.silent = o.silent !== false;
    if (o.html && C) {
      try { o.items = [new C({ 'text/plain': new Blob([String(text)], { type: 'text/plain' }), 'text/html': new Blob([o.html], { type: 'text/html' }) })]; } catch (e) { /* the text alone */ }
    }
    return S4.util.copy(text, o);
  }
  /* what an element copies: a box's value (or its data-copy-value), a field's value, a cell's text */
  function text(el) {
    if (!el) return '';
    if (el.hasAttribute('data-copy-value')) return el.getAttribute('data-copy-value');
    var c = el.matches('input, textarea, select') ? el : el.matches('.s4-text-field') && el.querySelector('input, textarea, select');
    if (c) return c.tagName === 'SELECT' ? (c.selectedOptions[0] ? trim(c.selectedOptions[0].textContent) : '') : c.value;
    var v = el.querySelector('.s4-copy-value') || el;
    return trim(v.getClientRects().length ? v.innerText : v.textContent);
  }
  function labelOf(el) {
    var l = el.querySelector('.s4-copy-label') || (el.matches('.s4-text-field') && el.querySelector('label'));
    return l ? trim(l.textContent) : '';
  }

  /* ---------- feedback: a check (the icon pops), and the words in the live region; no flash on a box (a table's fill is its own) ---------- */
  function check(el) {
    var i = el.querySelector('.s4-icon'); if (!i) return;
    var rest = i._s4rest || (i._s4rest = i.getAttribute('data-icon') || 'copy');
    i.setAttribute('data-s4-pop', ''); S4.icon.set(i, 'check'); clearTimeout(el._s4check);   /* Shrink and Pop (copy.css) */
    el._s4check = setTimeout(function () { i.setAttribute('data-s4-pop', 'back'); S4.icon.set(i, rest); }, HOLD);
  }
  /* a labelled button (Copy All) says it: its words cross-fade to "Copied" and back */
  function said(b) {
    check(b);
    var l = b.querySelector('.s4-button-label'), t = l ? null : [].filter.call(b.childNodes, function (n) { return n.nodeType === 3 && trim(n.nodeValue); })[0];
    if (!l && !t) return;
    /* loose text stays the page's own node, empty while a label of ours says the word beside it; it comes back after */
    if (t) { l = S4.util.own(document.createElement('span')); l.className = 's4-button-label'; l.textContent = l._s4rest = trim(t.nodeValue); t.after(l); t.nodeValue = ''; }
    if (!l._s4text) l._s4text = t;
    if (!l._s4rest) l._s4rest = l.textContent;
    S4.transition.swap(l, S4.util.words(b)('Copied')); clearTimeout(b._s4said);
    b._s4said = setTimeout(function () {
      S4.transition.swap(l, l._s4rest);
      if (l._s4text) b._s4said = setTimeout(function () {   /* once the words have crossed over */
        if (!l._s4text.nodeValue) l._s4text.nodeValue = l._s4rest;   /* unless the app wrote to it meanwhile */
        l.remove();
      }, HOLD);
    }, HOLD);
  }
  function say(t) { if (S4.util.say) S4.util.say(t); }
  /* copy(el, text, { kind, what, rows, html, fill }) -> Promise<ok>: write it, then answer on el (a table: fill) */
  function copy(el, t, o) {
    o = o || {}; var W = S4.util.words(el);
    return write(t, { rows: o.rows, html: o.html }).then(function (ok) {
      if (ok) { if (o.fill) o.fill(el); if (o.check !== false) (o.said ? said : check)(el); }
      say(o.what && ok ? W('{name} copied', { name: o.what }) : W(ok ? 'Copied' : 'Couldn’t copy. Select the text and copy it yourself.'));
      S4.util.emit(el, 's4-copy', { text: o.rows ? toTSV(o.rows) : t, ok: ok, kind: o.kind || 'box' });
      return ok;
    });
  }

  /* ---------- Copy All: one format by default, another by attribute, a menu of formats only as a rare opt-in ---------- */
  var vals = function (f) { return f.map(function (x) { return x[1]; }); };
  var FORMATS = {
    lines: { label: /* words */ 'Values, One per Line', make: function (f) { return vals(f).join('\n'); } },
    labels: { label: /* words */ 'Label: Value Lines', make: function (f) { return f.map(function (x) { return (x[0] ? x[0] + ': ' : '') + x[1]; }).join('\n'); } },
    row: { label: /* words */ 'One Spreadsheet Row', make: function (f) { return toTSV([vals(f)]); }, rows: true }
  };
  /* the [label, value] pairs of a form, a list or any container, in order: copy boxes and text fields (never a password) */
  function fields(root) {
    return [].filter.call(root.querySelectorAll('.s4-copy, .s4-text-field'), function (el) {
      var c = el.matches('.s4-text-field') && el.querySelector('input, textarea, select');
      return el.matches('.s4-copy') ? !el.closest('.s4-text-field') : S4.util.typable(c) && !/^(password|hidden|file|reset|color)$/.test(c.type);
    }).map(function (el) { return [labelOf(el), text(el)]; });
  }
  function all(root, format) {
    var f = FORMATS[format] || FORMATS.lines, pairs = fields(root);
    return { text: f.make(pairs), rows: f.rows ? [vals(pairs)] : null };
  }
  function targetOf(b) {
    var sel = b.getAttribute('data-copy-all');
    return (sel && document.querySelector(sel)) || b.closest('form, .s4-copy-list, fieldset, section') || document.body;
  }
  function copyAll(b, format) {
    var a = all(targetOf(b), format);
    return copy(b, a.text, { rows: a.rows, kind: 'all', what: S4.util.words(b)('All^copied'), said: true });
  }

  /* ---------- generated text ---------- */
  function pick(set, n) { var a = new Uint32Array(n), s = ''; crypto.getRandomValues(a); for (var i = 0; i < n; i++) s += set.charAt(a[i] % set.length); return s; }
  var GEN = {
    password: function (n) { return pick('ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!#$%&*+?', n || 16); },
    id: function () { return crypto.randomUUID ? crypto.randomUUID() : pick('0123456789abcdef', 32).replace(/^(.{8})(.{4}).(.{3}).(.{3})/, '$1-$2-4$3-a$4-'); },
    code: function () { return pick('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 12).replace(/(.{4})(?=.)/g, '$1-'); }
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
  /* a long unbroken value (a link, an ID) wraps between its parts, after / . - _ ? & = # and @, never inside a word: when
     it is wired, and again whenever its text is written (New, a swap's fading words, an app's own script; before the next paint) */
  function breaks(v) {
    v = v && (v.querySelector(':scope > .s4-swap > span') || v);
    if (!v || v.children.length || !/[\/.\-_?&=#@]\S{8}/.test(v.textContent)) return;
    /* the text is cut first and each piece escaped after, so a break never lands inside an escape's own & and ; (GitHub #58) */
    v.innerHTML = esc(v.textContent.replace(/([\/.\-_?&=#@]+)(?=\S)/g, '$1\0')).replace(/\0/g, '<wbr>');
  }
  function wireBox(box) {
    if (!box.querySelector(':scope > .s4-icon')) box.insertAdjacentHTML('beforeend', icon('copy'));
    /* its name says what it does: "Copy Order Number, A-20418-77" (the words a person sees, with the verb) */
    if (!box.querySelector(':scope > .s4-visually-hidden')) box.insertAdjacentHTML('afterbegin', '<span class="s4-visually-hidden"></span>');
    if (!box.querySelector(':scope > .s4-visually-hidden').textContent) S4.util.words(box).to(box.querySelector(':scope > .s4-visually-hidden'), '', 'Copy ^before its name');
    var v = box.querySelector('.s4-copy-value');
    breaks(v); if (v) new MutationObserver(function () { breaks(v); }).observe(v, { childList: true, subtree: true });
    var g = box.getAttribute('data-generate'); if (g && GEN[g] && !trim(text(box))) renew(box);
  }
  function wireField(f) {
    var c = f.querySelector('input, textarea'); if (!c) return;
    var lab = f.querySelector('label'), name = labelOf(f), W = S4.util.words(f);
    var b = S4.util.own(document.createElement('button'));
    b.type = 'button'; b.className = 's4-icon-button s4-copy-field'; S4.util.words(f, function () { name = labelOf(f) || W('Value'); b.setAttribute('aria-label', W('Copy {name}', { name: name })); }); b.innerHTML = icon('copy');
    (lab && c.compareDocumentPosition(lab) & 4 ? lab : c).after(b);
    /* the button keeps its place while the field is empty (nothing shifts or re-wraps when it shows), out of reach and unseen */
    var sync = function () {
      var off = !c.value;
      b.toggleAttribute('data-s4-empty', off); b.tabIndex = off ? -1 : 0;
      if (off) b.setAttribute('aria-hidden', 'true'); else b.removeAttribute('aria-hidden');
    };
    sync();
    c.addEventListener('input', sync); c.addEventListener('change', sync);
    S4.util.follow(c, sync);
    f._s4copySync = sync;
    b.addEventListener('click', function () { if (c.value) copy(b, c.value, { kind: 'field', what: name }); });
  }
  function wireAll(b) {
    var list = b.getAttribute('data-copy-formats');
    if (list == null) { b.addEventListener('click', function () { copyAll(b, b.getAttribute('data-copy-format')); }); return; }
    /* the rare opt-in: a menu of formats (data-copy-formats="lines labels row", or empty for all three) */
    var keys = (trim(list) ? list.split(/[\s,]+/) : Object.keys(FORMATS)).filter(function (k) { return FORMATS[k]; });
    var m = S4.util.own(document.createElement('div'));
    m.className = 's4-menu'; m.id = 's4-copy-menu-' + (++uid); S4.util.words(b).to(m, 'aria-label', 'Copy All As');
    S4.util.words(b, function (W) { m.innerHTML = keys.map(function (k) { return '<button class="s4-menu-item" type="button" data-value="' + k + '">' + esc(W(FORMATS[k].label)) + '</button>'; }).join(''); });
    b.after(m); b.setAttribute('data-menu', m.id);
    if (!b.querySelector('[data-icon="chevron-down"]')) b.insertAdjacentHTML('beforeend', icon('chevron-down'));   /* one button that opens a menu */
    m.addEventListener('s4-select', function (e) { copyAll(b, e.detail.value); });
  }

  /* ---------- tables (opt-in): a cell, a range of cells, the selected rows ---------- */
  /* the Copied pill (owner, 2026-12-14): the tooltip (core: glass, 0042 and 0097; it emerges from what was copied, above it,
     below where there is no room), with a check, one at a time; it leaves with the fill after 1.5s (the tooltip's own) */
  var INTERACTIVE = 'a, button, input, select, textarea, label, summary, [contenteditable], [data-check], [data-row-expand], [data-row-actions]';
  function wireTable(table) {
    if (table.hasAttribute('data-cells')) return;   /* the cells pack copies cells, blocks and selected rows itself (decision 0146) */
    table.setAttribute('data-s4-copies', ''); table.parentNode.setAttribute('data-s4-copy-host', '');   /* where its shapes go: a stack of its own (copy.css; a mark, not :has(), so no restyle looks for it, GitHub #34) */
    var cells = table.hasAttribute('data-copy-cells') || table.hasAttribute('data-copy-range'), ranges = table.hasAttribute('data-copy-range');
    var data = function () { return table._s4data; }, W = S4.util.words(table);
    var CELLS = /* words */ ['{n} cell', '{n} cells'], ROWS = /* words */ ['{n} row', '{n} rows'];
    var lost = function (what, a, b) { return data() ? data().missed(what, a, b) : what; };   /* a copied row has the columns folded to fit; what the person hid is said */
    var bodyRows = function () { return [].filter.call(table.querySelectorAll('tbody tr'), function (tr) { return !tr.matches('.s4-table-spacer, .s4-table-detail, .s4-table-group') && tr.closest('table') === table; }); };
    /* a row's place: its view index in a data table (data-n), its order in the body otherwise */
    var rowIndex = function (tr) { return data() ? +tr.dataset.n : bodyRows().indexOf(tr); };
    var rowAt = function (n) { return data() ? data().row(n) : bodyRows()[n] || null; };
    var isData = function (td) { return td && td.tagName === 'TD' && td.closest('tbody') && td.closest('table') === table && !td.matches('[data-check], [data-row-expand], [data-row-actions], [colspan]') && !td.closest('.s4-table-spacer, .s4-table-detail, .s4-table-group'); };
    var at = function (td) { return { r: rowIndex(td.parentNode), c: td.cellIndex }; };
    var cellAt = function (p) { var tr = rowAt(p.r); var td = tr && tr.cells[p.c]; return isData(td) ? td : null; };
    var range = null, anchor = null;   /* { r, c } */
    /* the range's rows and columns: [first row, last row, first column, last column] */
    var box = function () { var a = range.a, f = range.f; return [Math.min(a.r, f.r), Math.max(a.r, f.r), Math.min(a.c, f.c), Math.max(a.c, f.c)]; };
    /* the plain text of row n's value cells c0..c1: a data table reads its data (rows not drawn too), a static table its cells */
    function rowText(n, c0, c1) {
      var d = data(), tr;
      if (d) { var it = d.items[n]; return it && it.t === 'r' ? d.plain(d.rows[it.i]).slice(c0, c1 + 1).filter(real) : null; }
      tr = rowAt(n);
      return tr && [].slice.call(tr.cells, c0, c1 + 1).filter(isData).map(text);
    }
    /* the shapes (owner, 2026-12-14): a range, and a copied range or rows, are one rounded layer over their cells, inside the
       grid lines (copy.css), measured from the cells' boxes: cells that touch make one box, so rows apart get one each. Placed
       by translate from where the layer rests (right-to-left too); measured again as the table resizes or the layout changes.
       One cell's hover, flash and keyboard ring are the cell's own rounded layer (copy.css) */
    var shapes = {}, held;
    function draw(kind, q, blink) {
      var list = shapes[kind] || (shapes[kind] = []), out = [], tds = q.nodeType ? [q] : table.querySelectorAll(q);
      [].map.call(tds, function (td) { return td.getBoundingClientRect(); }).sort(function (x, y) { return x.top - y.top; }).forEach(function (r) {
        var p = out[out.length - 1];
        if (p && r.top - p[3] < 2) out[out.length - 1] = [Math.min(p[0], r.left), p[1], Math.max(p[2], r.right), Math.max(p[3], r.bottom)];
        else out.push([r.left, r.top, r.right, r.bottom]);
      });
      var off = function (el) { el.removeAttribute('data-s4-on'); };
      out.forEach(function (x, i) {
        var el = list[i];
        if (!el) { el = list[i] = document.createElement('span'); el.className = 's4-copy-shape' + (blink ? ' s4-copy-flash' : ''); table.parentNode.appendChild(el); }
        el.style.inlineSize = x[2] - x[0] + 'px'; el.style.blockSize = x[3] - x[1] + 'px'; el.style.translate = '';
        var o = el.getBoundingClientRect();
        el.style.translate = x[0] - o.left + 'px ' + (x[1] - o.top) + 'px';
        el.setAttribute('data-s4-on', '');
      });
      list.slice(out.length).forEach(off);
      /* a copy: what went fills in the stronger neutral (under its text) and the Copied pill says it; both leave together */
      if (blink && out.length) {
        clearTimeout(held);
        held = setTimeout(function () { list.forEach(off); table.removeAttribute('data-s4-copied'); }, 1500);
        S4.tooltip.show(list[0], blink, { icon: 'check' });
      }
    }
    function paint() {
      table.querySelectorAll('td[data-s4-in-range]').forEach(function (td) { td.removeAttribute('data-s4-in-range'); });
      if (range) {
        var b = box();
        [].forEach.call(table.querySelectorAll('tbody td'), function (td) { if (!isData(td)) return; var p = at(td); if (p.r >= b[0] && p.r <= b[1] && p.c >= b[2] && p.c <= b[3]) td.setAttribute('data-s4-in-range', ''); });
      }
      draw('range', 'td[data-s4-in-range]');
    }
    new ResizeObserver(paint).observe(table);
    S4.util.onLayoutChange(paint, table);
    function rangeRows() {
      var b = box(), out = [];
      for (var n = b[0]; n <= b[1]; n++) { var row = rowText(n, b[2], b[3]); if (row) out.push(row); }
      return out;
    }
    function setRange(f, quiet) {
      if (!anchor) anchor = f;
      range = { a: anchor, f: f };
      paint();
      if (!quiet) { var b = box(), n = b[1] - b[0] + 1, m = b[3] - b[2] + 1; say(n * m === 1 ? W('1 cell selected') : W('{cells} selected, {rows} by {columns}', { cells: W(CELLS, { n: n * m }), rows: W(ROWS, { n: n }), columns: W(['{n} column', '{n} columns'], { n: m }) })); }
    }
    function clearRange() { if (!range) return false; range = null; paint(); return true; }
    /* a data table draws rows as they scroll: their cells take focus and the range stays painted */
    new MutationObserver(function () { if (cells) mark(); if (range) paint(); }).observe(table, { childList: true, subtree: true });
    /* the selected rows, in the table's order, as plain text (the columns that hold values) */
    function selectedRows() {
      var d = data();
      if (d) return d.selection().map(function (id) { var r = d.rows[d.index[id]]; return r ? d.plain(r, true).filter(real) : null; }).filter(Boolean);
      return bodyRows().filter(function (tr) { var b = tr.querySelector('[data-check] input[type="checkbox"]'); return b && b.checked; }).map(function (tr) { return rowText(bodyRows().indexOf(tr), 0, tr.cells.length - 1); });
    }
    /* a cell, a range or rows: copy, then fill what went and the pill says it (words); the live region says "<what> copied" */
    function done(el, rows, q, kind, what, words, chk) {
      return copy(el, rows ? null : text(el), { rows: rows, kind: kind, what: what, check: !!chk, fill: function () { table.setAttribute('data-s4-copied', kind); draw('flash', q, words); } });
    }
    function copyCell(td) { return done(td, null, td, 'cell', headerOf(td), W('Copied')); }
    function headerOf(td) { var h = table.tHead; h = h && h.rows[h.rows.length - 1]; h = h && h.cells[td.cellIndex]; return h ? trim(h.textContent) : ''; }
    function copyRange() {
      var rows = rangeRows(), n = rows.length * (rows[0] ? rows[0].length : 0);
      var q = box();
      return done(table, rows, 'td[data-s4-in-range]', 'range', lost(W(CELLS, { n: n }), q[2], q[3]), lost(W.title(W('Copied {name}', { name: W(CELLS, { n: n }) })), q[2], q[3]));   /* more than one cell (key, below) */
    }
    function copyRows(el) {
      var rows = selectedRows(), n = rows.length; if (!n) { say(W('No rows selected')); return Promise.resolve(false); }
      /* the picked rows that are drawn fill, as one shape where they touch */
      return done(el || table, rows, '[aria-selected="true"] > td, :has(> [data-check] :checked) > td', 'rows', lost(W(ROWS, { n: n })), lost(W.title(W('Copied {name}', { name: W(ROWS, { n: n }) }))), el && el !== table);
    }
    /* a Copy action outside a selection bar shows only while rows are picked (a bar shows and hides itself) */
    var actions = [].filter.call(document.querySelectorAll('[data-copy-selection]'), function (b) { var v = b.getAttribute('data-copy-selection'); return v && !b.closest('.s4-selection-bar') && document.querySelector(v) === table; });
    var syncActions = function () { var n = selectedRows().length; actions.forEach(function (b) { b.hidden = !n; }); };
    if (actions.length) { syncActions(); table.addEventListener('s4-change', syncActions); table.addEventListener('change', function () { setTimeout(syncActions); }); }

    /* Ctrl/Cmd+C in the table (only while no text is selected): the range, else the selected rows, else the focused cell */
    table._s4copy = { rows: copyRows, range: function () { return range ? rangeRows() : null; }, clear: clearRange, key: function () {
      if (range && (range.a.r !== range.f.r || range.a.c !== range.f.c)) { copyRange(); return true; }
      var a = document.activeElement;
      if (cells && isData(a)) copyCell(a);
      else if (data() ? data().selected.size : selectedRows().length) copyRows(table);
      else return false;
      return true;
    } };
    if (!cells) return;

    /* the cells take focus with the arrow keys (one Tab stop stays the row's; a cell is -1) */
    function mark() { [].forEach.call(table.querySelectorAll('tbody td'), function (td) { if (isData(td) && !td.hasAttribute('tabindex')) td.tabIndex = -1; }); }
    mark();
    var desc, tail; S4.util.words(table, function () {   /* after what the table says of itself, in whichever language that now is */
      desc = table.getAttribute('aria-description') || ''; if (tail) desc = desc.replace(tail, '').trim();
      tail = W(ranges ? 'Right enters the cells; a click or Enter copies a cell; Shift with the arrows, Shift+click or a drag selects cells; Ctrl+C copies.' : 'Right enters the cells; a click or Enter copies a cell; Ctrl+C copies.');
      table.setAttribute('aria-description', (desc ? desc + ' ' : '') + tail);
    });

    /* mouse and touch. A plain click or tap on a value cell copies it; a click that ends a text selection, a drag across
       cells (a range), a modifier (Ctrl/Cmd: rows; Shift: the range, or rows without data-copy-range) or a control in the
       cell does not. The row is then not selected or opened by that click (it opens by its link, Enter or a double-click). */
    var down = null, dragged = false;
    table.addEventListener('pointerdown', function (e) {
      var td = e.target.closest && e.target.closest('td'); dragged = false;
      if (!isData(td) || e.button || e.target.closest(INTERACTIVE)) { down = null; return; }
      down = { td: td, type: e.pointerType };
      if (ranges && e.shiftKey && anchor) { e.preventDefault(); setRange(at(td)); dragged = true; }
    });
    if (ranges) table.addEventListener('pointermove', function (e) {
      if (!down || down.type !== 'mouse' || !(e.buttons & 1)) return;
      var td = document.elementFromPoint(e.clientX, e.clientY); td = td && td.closest('td');
      if (!isData(td) || (td === down.td && !dragged)) return;
      if (!dragged) { dragged = true; anchor = at(down.td); table.setAttribute('data-s4-ranging', ''); var s = getSelection(); if (s) s.removeAllRanges(); }
      setRange(at(td), true);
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
    function go(p) {
      var td = cellAt(p);
      if (!td && data()) { data().go(p.r); td = cellAt(p); }
      if (!td) return null;
      td.focus({ preventScroll: true }); td.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      return td;
    }
    function step(p, dr, dc, tr) {
      var n = { r: p.r + dr, c: p.c };
      if (dc) { var row = tr || rowAt(p.r), c = p.c + dc; while (row && row.cells[c] && !isData(row.cells[c])) c += dc; if (!row || !row.cells[c]) return null; n.c = c; }
      return n;
    }
    table.addEventListener('keydown', function (e) {
      var a = document.activeElement, k = e.key, rtl = S4.util.rtl(table);
      var fwd = k === (rtl ? 'ArrowLeft' : 'ArrowRight'), back = k === (rtl ? 'ArrowRight' : 'ArrowLeft');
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
    S4.util.live(table, function (signal) {
      document.addEventListener('pointerdown', function (e) { if (range && !table.contains(e.target)) clearRange(); }, { signal: signal });
      document.addEventListener('pointerup', function () {
        if (table.hasAttribute('data-s4-ranging')) { table.removeAttribute('data-s4-ranging'); if (range) setRange(range.f); }
      }, { signal: signal });
    });
  }

  /* Ctrl/Cmd+C on a focused copy box or in a table that copies: never while text is selected, never in a field */
  document.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || (e.key !== 'c' && e.key !== 'C')) return;
    var s = getSelection(); if (s && !s.isCollapsed && String(s)) return;
    var a = document.activeElement; if (!a || !a.closest || S4.util.typable(a)) return;
    var box = a.closest('.s4-copy');
    if (box) { e.preventDefault(); S4.copy.copy(box); return; }
    var t = a.closest('table.s4-table');
    if (t && t._s4copy && t._s4copy.key()) e.preventDefault();
  });
  /* one listener for every box, New and selection Copy, so boxes added later work too */
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.s4-copy, [data-copy-new], [data-copy-selection]'); if (!t || t.disabled) return;
    if (t.matches('.s4-copy')) { S4.copy.copy(t); return; }
    if (t.hasAttribute('data-copy-new')) { var box = boxFor(t); if (box) renew(box); return; }
    var sel = t.getAttribute('data-copy-selection'), bar = t.closest('.s4-selection-bar');
    var table = (sel && document.querySelector(sel)) || (bar && bar.id && document.querySelector('table[data-selection-bar="#' + bar.id + '"]'));
    if (table && table._s4copy) table._s4copy.rows(t);
  });

  S4.copy = {
    text: text, toTSV: toTSV, toHTML: toHTML, write: write, set: set, formats: FORMATS,
    /* copy an element's value with the box's answer (check, the live region) */
    copy: function (el, value) { return copy(el, value == null ? text(el) : value, { what: labelOf(el) }); },
    /* the text of a form or list in a format ('lines', 'labels', 'row') */
    all: function (root, format) { return all(root, format).text; },
    /* a box's generator: fn() returns its next value; New (or S4.copy.renew) calls it */
    generate: function (box, fn) { box._s4gen = fn; if (!trim(text(box))) renew(box); },
    renew: renew,
    /* the selected rows of a table with data-copy-cells, -range or -rows, as TSV and an HTML table */
    rows: function (table) { return table && table._s4copy ? table._s4copy.rows(table) : Promise.resolve(false); }
  };

  S4.register('copy', '.s4-copy', wireBox);
  S4.register('copy', '.s4-text-field[data-copy]', wireField);
  S4.register('copy', '[data-copy-all]', wireAll);
  S4.register('copy', 'table.s4-table[data-copy-cells], table.s4-table[data-copy-range], table.s4-table[data-copy-rows]', wireTable);
})();
