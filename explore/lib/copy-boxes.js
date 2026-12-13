/* Copy Boxes lab (explore/review-copy-boxes.html): every option is a working demo. A lab, not Orion: nothing in
   components/ uses this. The clipboard is S4.util.copy only (decision 0073); what changes on a person's action
   cross-fades (S4.transition.swap, S4.icon.set) or rolls (S4.transition.roll) (decision 0093). Each demo says "Copied"
   in a polite live region (or Orion's snackbar, which says it itself), and the lab shows what went to the clipboard
   under each demo. Nothing puts the cursor in a field from a script. */
(function () {
  'use strict';
  var uid = 0;
  var MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
  var MOD = MAC ? '⌘' : 'Ctrl';
  var CHECK_MS = 1800;   /* how long a check stays, as on the code block's Copy */
  function id(p) { return 'cb-' + p + '-' + (++uid); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ic(n) { return '<span class="s4-icon" data-icon="' + n + '" aria-hidden="true"></span>'; }
  function keys() { return '<span class="s4-keys">' + [].slice.call(arguments).map(function (k) { return '<kbd class="s4-kbd">' + esc(k) + '</kbd>'; }).join('') + '</span>'; }
  function iconBtn(icon, label, extra) { return '<button class="s4-icon-button" type="button" aria-label="' + esc(label) + '"' + (extra || '') + '>' + ic(icon) + '</button>'; }
  function btn(label, opts) {
    opts = opts || {};
    return '<button class="s4-button" type="button"' + (opts.variant ? ' data-variant="' + opts.variant + '"' : '') + (opts.neutral ? ' data-color="neutral"' : '') + (opts.size ? ' data-size="' + opts.size + '"' : '') + (opts.attrs || '') + '>' +
      (opts.icon ? ic(opts.icon) : '') + '<span class="cb-blabel">' + esc(label) + '</span></button>';
  }
  function drawIcons(root) { root.querySelectorAll('.s4-icon[data-icon]').forEach(function (i) { if (!i.dataset.s4Drawn) S4.icon.set(i, i.getAttribute('data-icon')); }); }

  /* ---------- the data: one shop's day (realistic, made up) ---------- */
  var ORDER = { no: 'A-20418-77', track: '1Z 4F9 W82 03 1184 2296', link: 'https://track.example.com/1Z4F9W820311842296', addr: 'Dana Whitfield, 418 Alder Lane, Apt 3, Portland, OR 97214', sku: 'WB-1042-BLK-L', email: 'dana.whitfield@example.com' };
  var ORDERS = [
    { no: 'A-20418-77', track: '1Z 4F9 W82 03 1184 2296', sku: 'WB-1042-BLK-L', email: 'dana.whitfield@example.com' },
    { no: 'A-20419-02', track: '1Z 4F9 W82 03 7720 5513', sku: 'TS-2210-NVY-M', email: 'li.mendez@example.com' },
    { no: 'A-20420-15', track: '1Z 4F9 W82 03 0458 9901', sku: 'CP-0081-GRN', email: 'r.okafor@example.org' }
  ];
  var TABLE = [
    ['A-20431', 'WB-1042-BLK-L', '2', 'li.mendez@example.com', 'Austin, TX'],
    ['A-20432', 'TS-2210-NVY-M', '1', 'r.okafor@example.org', 'Columbus, OH'],
    ['A-20433', 'CP-0081-GRN', '4', 'mia.tanaka@example.com', 'Seattle, WA'],
    ['A-20434', 'BK-7730-BRN', '1', 'j.alvarez@example.net', 'Miami, FL'],
    ['A-20435', 'WB-1042-RED-S', '3', 'sam.becker@example.com', 'Denver, CO'],
    ['A-20436', 'HT-0450-GRY', '1', 'priya.n@example.com', 'Raleigh, NC']
  ];
  var TABLE_HEAD = ['Order', 'SKU', 'Qty', 'Email', 'Ship To'];
  var BATCH = [
    ['A-20431', '1Z 4F9 W82 03 1184 2296'], ['A-20432', '1Z 4F9 W82 03 7720 5513'], ['A-20433', '1Z 4F9 W82 03 0458 9901'], ['A-20434', '1Z 4F9 W82 03 6612 0347'],
    ['A-20435', '1Z 4F9 W82 03 2290 7718'], ['A-20436', '1Z 4F9 W82 03 9035 4462'], ['A-20437', '1Z 4F9 W82 03 5177 8820'], ['A-20438', '1Z 4F9 W82 03 3364 1209']
  ];
  var SAMPLE = 'A-20441\tWB-1042-BLK-L\tli.mendez@example.com\nA-20442\tTS-2210-NVY-M\tr.okafor@example.org\nA-20443\tCP-0081-GRN\tmia.tanaka@example.com\nA-20444\tBK-7730-BRN\tj.alvarez@example.net';

  /* ---------- the preview: frames, a live region, and the lab's "On the Clipboard" line ---------- */
  function frame(kind, title, body, actions) {
    return '<div class="cb-side"' + (kind === 'desk' ? ' data-desk' : '') + '><span class="cb-cap">' + (kind === 'desk' ? 'Desktop' : 'Phone') + '</span>' +
      '<div class="cb-device' + (kind === 'desk' ? ' cb-scrollx' : '') + '">' +
      '<div class="cb-' + kind + '"' + (kind === 'desk' ? ' tabindex="-1"' : '') + '><header class="s4-top-app-bar"><div class="s4-app-bar-title-group"><h3 class="s4-app-bar-title">' + esc(title) + '</h3></div>' +
      (actions ? '<div class="s4-app-bar-actions">' + actions + '</div>' : '') + '</header><div class="cb-body">' + body + '</div></div></div></div>';
  }
  /* frames: [{ kind, title, body, actions, wire(frameEl, pv) }] */
  function preview(frames, note) {
    var pv = document.createElement('div'); pv.className = 'cb-pv';
    pv.innerHTML = '<div class="cb-frames">' + frames.map(function (f) { return frame(f.kind, f.title, f.body, f.actions); }).join('') + '</div>' +
      '<div class="cb-said"><span class="cb-cap">On the Clipboard (lab only)</span><pre>Nothing copied yet.</pre></div>' +
      (note ? '<p class="cb-hint">' + esc(note) + '</p>' : '') +
      '<span class="s4-visually-hidden" role="status" aria-live="polite"></span>';
    var els = pv.querySelectorAll('.cb-phone, .cb-desk');
    frames.forEach(function (f, i) { if (f.wire) f.wire(els[i], pv); });
    drawIcons(pv);   /* S4.init runs once the card is in the page (menus find their buttons by id) */
    return pv;
  }

  /* copy(pv, text, { say, snack }) -> Promise<ok>. The one path to the clipboard (S4.util.copy). */
  function copy(pv, text, o) {
    o = o || {};
    var p = o.snack ? S4.util.copy(text, { done: o.say || 'Copied' }) : S4.util.copy(text, { silent: true });
    return p.then(function (ok) {
      var live = pv.querySelector('[role="status"]'), pre = pv.querySelector('.cb-said pre');
      if (!o.snack) { live.textContent = ''; setTimeout(function () { live.textContent = ok ? (o.say || 'Copied') : 'Couldn’t copy. Select the text and copy it yourself.'; }, 30); }
      var shown = String(text).replace(/\t/g, '  ⇥  ');
      S4.transition.swap(pre, ok ? shown : 'This browser refused the clipboard. It would have copied:\n' + shown);
      return ok;
    });
  }
  /* the copy button's own answer: the icon cross-fades to a check and back (today's code block) */
  function check(button, keep) {
    var i = button.querySelector('.s4-icon'); if (!i) return;
    S4.icon.set(i, 'check'); clearTimeout(button._cbT);
    if (!keep) button._cbT = setTimeout(function () { S4.icon.set(i, i.dataset.cbRest || 'copy'); }, CHECK_MS);
  }
  function uncheck(button) { var i = button.querySelector('.s4-icon'); clearTimeout(button._cbT); if (i) S4.icon.set(i, i.dataset.cbRest || 'copy'); }
  /* a labelled button says it: its words cross-fade to "Copied" and back */
  function said(button, word) {
    var l = button.querySelector('.cb-blabel'); if (!l) return check(button);
    if (!l.dataset.rest) l.dataset.rest = l.textContent;
    check(button);
    S4.transition.swap(l, word || 'Copied'); clearTimeout(button._cbL);
    button._cbL = setTimeout(function () { S4.transition.swap(l, l.dataset.rest); }, CHECK_MS);
  }
  /* a flash: the box's state layer in and out (State) */
  function flash(el) { el.setAttribute('data-flash', ''); clearTimeout(el._cbF); el._cbF = setTimeout(function () { el.removeAttribute('data-flash'); }, 240); }
  function lines(rows) { return rows.map(function (r) { return r.join('\t'); }).join('\n'); }

  /* ================= 1. The plain copy box ================= */
  var BOX_FIELDS = [['Order Number', ORDER.no, ''], ['Tracking Link', ORDER.link, ' data-mono'], ['Ship To', ORDER.addr, '']];
  function boxA() {
    return '<p class="cb-text">Your order shipped today.</p><ul class="cb-card">' + BOX_FIELDS.map(function (f) {
      return '<li class="cb-row"><span class="cb-row-text"><span class="cb-label">' + f[0] + '</span><span class="cb-value"' + f[2] + '>' + esc(f[1]) + '</span></span>' + iconBtn('copy', 'Copy ' + f[0], ' data-copy="' + esc(f[1]) + '" data-what="' + f[0] + '"') + '</li>';
    }).join('') + '</ul>';
  }
  function boxB() {
    return '<p class="cb-text">Your order shipped today. Tap a box to copy it.</p>' + BOX_FIELDS.map(function (f) {
      return '<button class="cb-tap" type="button" data-copy="' + esc(f[1]) + '" data-what="' + f[0] + '" aria-label="Copy ' + f[0] + ', ' + esc(f[1]) + '"><span class="cb-row-text"><span class="cb-label">' + f[0] + '</span><span class="cb-value"' + f[2] + '>' + esc(f[1]) + '</span></span>' + ic('copy') + '</button>';
    }).join('');
  }
  function chip(f) { return '<button class="cb-chip" type="button" data-copy="' + esc(f[1]) + '" data-what="' + f[0] + '" aria-label="Copy ' + f[0] + ', ' + esc(f[1]) + '"><span class="cb-chip-text">' + esc(f[1]) + '</span>' + ic('copy') + '</button>'; }
  function boxC() {
    return '<p class="cb-text">Your order ' + chip(BOX_FIELDS[0]) + ' left the warehouse today. Follow it at ' + chip(BOX_FIELDS[1]) + '. It goes to ' + chip(BOX_FIELDS[2]) + '.</p><p class="cb-hint">Each value in the sentence is a chip: tap it to copy.</p>';
  }
  function boxD() {
    return '<p class="cb-text">Your order shipped today.</p>' + BOX_FIELDS.map(function (f) {
      var vid = id('v');
      return '<div class="cb-lwrap"><span class="cb-label" id="' + vid + '-l">' + f[0] + '</span><div class="cb-lbox"><span class="cb-value"' + f[2] + ' id="' + vid + '">' + esc(f[1]) + '</span>' + iconBtn('copy', 'Copy ' + f[0], ' data-copy="' + esc(f[1]) + '" data-what="' + f[0] + '"') + '</div></div>';
    }).join('');
  }
  /* any [data-copy] in a frame copies its value with today's check */
  function wireCopy(fr, pv) {
    fr.addEventListener('click', function (e) {
      var b = e.target.closest('[data-copy]'); if (!b || !fr.contains(b)) return;
      copy(pv, b.getAttribute('data-copy'), { say: (b.dataset.what || '') + ' copied' }).then(function (ok) { if (ok) check(b); });
    });
  }

  /* ================= 2. Feedback after copying ================= */
  var FB_FIELDS = [['Order Number', 'no'], ['Tracking Number', 'track'], ['SKU', 'sku'], ['Customer Email', 'email']];
  function fbBody() {
    return '<ul class="cb-card">' + FB_FIELDS.map(function (f) {
      var v = ORDERS[0][f[1]];
      return '<li class="cb-row cb-flashable" data-key="' + f[1] + '"><span class="cb-row-text"><span class="cb-label">' + f[0] + '<span class="cb-mark"></span></span><span class="cb-value">' + esc(v) + '</span></span>' +
        iconBtn('copy', 'Copy ' + f[0], ' data-what="' + f[0] + '"') + '</li>';
    }).join('') + '</ul><div class="cb-acts"><span class="cb-hint cb-progress">Order <span class="cb-n">1</span> of 3</span>' + btn('Next Order', { variant: 'tonal', neutral: true, icon: 'forward', attrs: ' data-next' }) + '</div>';
  }
  function fbWire(mode) {
    return function (fr, pv) {
      var at = 0;
      fr.addEventListener('click', function (e) {
        var b = e.target.closest('.cb-row .s4-icon-button'); if (b) {
          var row = b.closest('.cb-row'), v = row.querySelector('.cb-value').textContent, what = b.dataset.what;
          copy(pv, v, { say: what + ' copied', snack: mode === 'C' }).then(function (ok) {
            if (!ok) return;
            if (mode === 'A') check(b);
            if (mode === 'B') { flash(row); check(b); }
            if (mode === 'D') { check(b, true); row.setAttribute('data-copied', ''); S4.transition.swap(row.querySelector('.cb-mark'), ' · Copied'); }
          });
          return;
        }
        if (e.target.closest('[data-next]')) {
          at = (at + 1) % ORDERS.length;
          S4.transition.roll(fr.querySelector('.cb-n'), String(at + 1));
          fr.querySelectorAll('.cb-row').forEach(function (row) {
            S4.transition.swap(row.querySelector('.cb-value'), ORDERS[at][row.dataset.key]);
            if (mode === 'D' && row.hasAttribute('data-copied')) { row.removeAttribute('data-copied'); S4.transition.swap(row.querySelector('.cb-mark'), ''); uncheck(row.querySelector('.s4-icon-button')); }
          });
        }
      });
    };
  }

  /* ================= 3. Fields you type in ================= */
  function field(fid, label, value, trailing, multi) {
    var ctl = multi ? '<textarea id="' + fid + '" rows="2">' + esc(value) + '</textarea>' : '<input id="' + fid + '" value="' + esc(value) + '"' + (/Email/.test(label) ? ' type="email" inputmode="email"' : '') + '>';
    return '<div class="s4-text-field">' + ctl + '<label for="' + fid + '">' + esc(label) + '</label>' + (trailing || '') + '</div>';
  }
  var FIELDS = [['Customer Email', ORDER.email, false], ['RMA Number', '', false], ['Notes', 'Strap torn at the buckle. Customer wants a replacement, not a refund. Ship by Friday.', true]];
  function fieldsBody(mode) {
    return '<div class="cb-form">' + FIELDS.map(function (f) {
      var fid = id('f'), tr = '';
      if (mode === 'A' || mode === 'B') tr = iconBtn('copy', 'Copy ' + f[0], ' data-copy-field="' + fid + '" data-what="' + f[0] + '"' + (f[1] ? '' : (mode === 'A' ? ' disabled' : ' hidden')));
      var out = field(fid, f[0], f[1], tr, f[2]);
      if (mode === 'C' && f[2]) out += '<div class="cb-under"><span class="cb-hint cb-count">' + f[1].length + ' characters</span>' + btn('Copy Notes', { variant: 'tonal', neutral: true, icon: 'copy', size: 's', attrs: ' data-copy-field="' + fid + '" data-what="Notes"' }) + '</div>';
      return out;
    }).join('') + '</div><p class="cb-hint">' + (mode === 'A' ? 'The button is there even when the field is empty (and then it is off).' : mode === 'B' ? 'Type in RMA Number: its Copy button shows once it has text.' : 'Short fields have no button (select and copy as usual); long text gets a Copy button below it.') + '</p>';
  }
  function fieldsWire(mode) {
    return function (fr, pv) {
      fr.addEventListener('click', function (e) {
        var b = e.target.closest('[data-copy-field]'); if (!b) return;
        var c = document.getElementById(b.dataset.copyField);
        if (!c.value) return;
        copy(pv, c.value, { say: b.dataset.what + ' copied' }).then(function (ok) { if (ok) { if (b.querySelector('.cb-blabel')) said(b); else check(b); } });
      });
      /* typing is instant (decision 0093): the button follows each keystroke */
      fr.addEventListener('input', function (e) {
        var c = e.target, b = fr.querySelector('[data-copy-field="' + c.id + '"]'); if (!b) return;
        if (mode === 'A') b.disabled = !c.value;
        if (mode === 'B') b.hidden = !c.value;
        var n = b.closest('.cb-under'); if (n) n.querySelector('.cb-count').textContent = c.value.length + ' characters';
      });
    };
  }

  /* ================= 4. Copy All Fields ================= */
  var FORM = [['Customer', 'Dana Whitfield'], ['Email', ORDER.email], ['Order Number', ORDER.no], ['SKU', ORDER.sku], ['Qty', '1'], ['Reason', 'Damaged in transit']];
  var FORMATS = {
    lines: function (f) { return f.map(function (x) { return x[1]; }).join('\n'); },
    labels: function (f) { return f.map(function (x) { return x[0] + ': ' + x[1]; }).join('\n'); },
    row: function (f) { return f.map(function (x) { return x[1]; }).join('\t'); }
  };
  function formBody(mode) {
    var mid = id('m');
    var fields = '<div class="cb-form">' + FORM.map(function (f) { return field(id('f'), f[0], f[1], '', false); }).join('') + '</div>';
    if (mode === 'D') {
      return fields + '<div class="cb-acts">' + btn('Copy All', { icon: 'copy', attrs: ' data-menu="' + mid + '"' }) + '</div>' +
        '<div class="s4-menu" id="' + mid + '" aria-label="Copy All">' +
        '<button class="s4-menu-item" type="button" data-fmt="lines">' + ic('list') + 'Values, One per Line</button>' +
        '<button class="s4-menu-item" type="button" data-fmt="labels">' + ic('document') + 'Label: Value Lines</button>' +
        '<button class="s4-menu-item" type="button" data-fmt="row">' + ic('table') + 'One Spreadsheet Row</button></div>';
    }
    return fields + '<div class="cb-acts">' + btn('Copy All', { icon: 'copy', attrs: ' data-fmt="' + ({ A: 'lines', B: 'labels', C: 'row' })[mode] + '"' }) + '</div>';
  }
  function formWire(fr, pv) {
    function values() { return [].map.call(fr.querySelectorAll('.s4-text-field'), function (t) { return [t.querySelector('label').textContent, t.querySelector('input').value]; }); }
    fr.addEventListener('click', function (e) {
      var b = e.target.closest('.s4-button[data-fmt]'); if (!b) return;
      copy(pv, FORMATS[b.dataset.fmt](values()), { say: 'All fields copied' }).then(function (ok) { if (ok) said(b); });
    });
    var m = fr.querySelector('.s4-menu');
    if (m) m.addEventListener('s4-select', function (e) {
      var fmt = e.detail.item.dataset.fmt, b = fr.querySelector('[data-menu]');
      copy(pv, FORMATS[fmt](values()), { say: 'All fields copied' }).then(function (ok) { if (ok) said(b); });
    });
  }

  /* ================= 5. Copying from a table ================= */
  function colText(c, head) { return (head ? [TABLE_HEAD[c]] : []).concat(TABLE.map(function (r) { return r[c]; })).join('\n'); }
  function tableBody(mode) {
    var cm = id('m'), rm = id('m'), sm = id('m'), num = function (c) { return c === 2 ? ' class="s4-num"' : ''; };
    var head = TABLE_HEAD.map(function (h, c) {
      var inner = esc(h);
      if (mode === 'A') inner = '<span class="cb-th">' + esc(h) + iconBtn('more-vert', h + ' Column Menu', ' data-size="xs" data-menu="' + cm + '" data-col="' + c + '"') + '</span>';
      if (mode === 'B') inner = '<span class="cb-th">' + esc(h) + iconBtn('copy', 'Copy ' + h + ' Column', ' data-size="xs" data-col-copy="' + c + '"') + '</span>';
      if (mode === 'D') inner = '<button class="cb-cell" type="button" data-col-copy="' + c + '" aria-label="Copy ' + h + ' Column">' + esc(h) + '</button>';
      return '<th scope="col"' + num(c) + (mode === 'D' ? ' class="cb-has-cell' + (c === 2 ? ' s4-num' : '') + '"' : '') + '>' + inner + '</th>';
    }).join('');
    var rows = TABLE.map(function (r, i) {
      var cells = r.map(function (v, c) {
        if (mode === 'D') return '<td class="cb-has-cell' + (c === 2 ? ' s4-num' : '') + '"><button class="cb-cell" type="button" data-cell="' + i + ',' + c + '" aria-label="Copy ' + TABLE_HEAD[c] + ' ' + esc(v) + '">' + esc(v) + '</button></td>';
        return '<td' + num(c) + '>' + esc(v) + '</td>';
      }).join('');
      var lead = mode === 'C' ? '<td data-check><label class="s4-checkbox"><input type="checkbox" aria-label="Select Order ' + r[0] + '" data-row="' + i + '"><span class="s4-checkbox-box"></span></label></td>' : '';
      var end = mode === 'A' ? '<td>' + iconBtn('more-vert', 'Row Menu, Order ' + r[0], ' data-size="xs" data-menu="' + rm + '" data-row="' + i + '"') + '</td>'
        : (mode === 'B' || mode === 'D') ? '<td>' + iconBtn('copy', 'Copy Row, Order ' + r[0], ' data-size="xs" data-row-copy="' + i + '"') + '</td>' : '';
      return '<tr>' + lead + cells + end + '</tr>';
    }).join('');
    var leadH = mode === 'C' ? '<th scope="col" data-check><label class="s4-checkbox"><input type="checkbox" aria-label="Select All Orders"><span class="s4-checkbox-box"></span></label></th>' : '';
    var endH = mode === 'C' ? '' : '<th scope="col"><span class="s4-visually-hidden">Row</span></th>';
    var bar = mode === 'C' ? '<div class="cb-selbar" hidden><span class="cb-selbar-count"><span class="cb-sel-n">0</span> Selected</span>' +
      btn('Copy Rows', { variant: 'text', neutral: true, icon: 'copy', size: 's', attrs: ' data-copy-rows' }) +
      btn('Copy a Column', { variant: 'text', neutral: true, icon: 'columns', size: 's', attrs: ' data-menu="' + sm + '"' }) +
      iconBtn('close', 'Clear Selection', ' data-clear') + '</div>' : '';
    var menus = '';
    if (mode === 'A') menus = '<div class="s4-menu" id="' + cm + '" aria-label="Column"><button class="s4-menu-item" type="button" data-act="col">' + ic('copy') + 'Copy Column</button><button class="s4-menu-item" type="button" data-act="colh">' + ic('copy') + 'Copy Column With Header</button><hr class="s4-menu-divider"><button class="s4-menu-item" type="button" data-act="sort">' + ic('sort') + 'Sort Ascending</button></div>' +
      '<div class="s4-menu" id="' + rm + '" aria-label="Row" data-align="end"><button class="s4-menu-item" type="button" data-act="row">' + ic('copy') + 'Copy Row</button><button class="s4-menu-item" type="button" data-act="rowh">' + ic('table') + 'Copy Row With Headers</button></div>';
    if (mode === 'C') menus = '<div class="s4-menu" id="' + sm + '" aria-label="Copy a Column">' + TABLE_HEAD.map(function (h, c) { return '<button class="s4-menu-item" type="button" data-col="' + c + '">' + esc(h) + '</button>'; }).join('') + '</div>';
    var hint = { A: 'Open a column’s menu (the dots in its header) or a row’s menu (the dots at its end).', B: 'Tap the copy icon in a header for the column, at a row’s end for the row.', C: 'Tick rows, then copy them, or just one of their columns.', D: 'Tap any cell to copy it, a header for its column, the icon at a row’s end for the row.' }[mode];
    return '<div class="cb-table-head"><p class="cb-h">Today’s Orders</p><span class="cb-hint">' + hint + '</span></div>' + bar +
      '<div class="s4-table-wrap"><table class="s4-table cb-tbl"><thead><tr>' + leadH + head + endH + '</tr></thead><tbody>' + rows + '</tbody></table></div>' + menus;
  }
  function tableWire(mode) {
    return function (fr, pv) {
      fr.addEventListener('click', function (e) {
        var t = e.target;
        var b = t.closest('[data-col-copy]'); if (b) { var c = +b.dataset.colCopy; copy(pv, colText(c), { say: TABLE_HEAD[c] + ' column copied' }).then(function (ok) { if (ok) { if (b.classList.contains('cb-cell')) flash(b); else check(b); } }); return; }
        b = t.closest('[data-row-copy]'); if (b) { var r = TABLE[+b.dataset.rowCopy]; copy(pv, r.join('\t'), { say: 'Row copied' }).then(function (ok) { if (ok) check(b); }); return; }
        b = t.closest('[data-cell]'); if (b) { var rc = b.dataset.cell.split(','), v = TABLE[+rc[0]][+rc[1]]; copy(pv, v, { say: TABLE_HEAD[+rc[1]] + ' copied' }).then(function (ok) { if (ok) flash(b); }); return; }
        b = t.closest('[data-copy-rows]'); if (b) { copy(pv, lines(selected()), { say: 'Rows copied' }).then(function (ok) { if (ok) said(b); }); return; }
        if (t.closest('[data-clear]')) { fr.querySelectorAll('.cb-tbl input[type="checkbox"]').forEach(function (x) { if (x.checked) x.click(); }); var all = fr.querySelector('thead input'); if (all) { all.checked = false; all.indeterminate = false; } sync(); }
      });
      function selected() { return [].filter.call(fr.querySelectorAll('tbody input[data-row]'), function (x) { return x.checked; }).map(function (x) { return TABLE[+x.dataset.row]; }); }
      var bar = fr.querySelector('.cb-selbar');
      function sync() {
        if (!bar) return;
        var n = selected().length;
        bar.hidden = !n;
        S4.transition.roll(bar.querySelector('.cb-sel-n'), String(n));
      }
      if (bar) { fr.addEventListener('change', function () { setTimeout(sync, 0); }); fr.addEventListener('s4-change', function () { setTimeout(sync, 0); }); }
      fr.querySelectorAll('.s4-menu').forEach(function (m) {
        m.addEventListener('s4-select', function (e) {
          var it = e.detail.item, a = m._s4anchor, act = it.dataset.act;
          if (act === 'col' || act === 'colh') { var c = +a.dataset.col; copy(pv, colText(c, act === 'colh'), { say: TABLE_HEAD[c] + ' column copied' }).then(function (ok) { if (ok) check(a); }); }
          else if (act === 'row' || act === 'rowh') { var r = TABLE[+a.dataset.row]; copy(pv, (act === 'rowh' ? TABLE_HEAD.join('\t') + '\n' : '') + r.join('\t'), { say: 'Row copied' }).then(function (ok) { if (ok) check(a); }); }
          else if (act === 'sort') { /* not part of the question: the menu keeps its usual neighbours */ }
          else if (it.dataset.col != null) { var cc = +it.dataset.col; copy(pv, selected().map(function (r) { return r[cc]; }).join('\n'), { say: TABLE_HEAD[cc] + ' copied' }).then(function (ok) { if (ok) said(a); }); }
        });
      });
    };
  }

  /* ================= 6. Batch helper ================= */
  function batchList(mode) {
    return '<ul class="cb-card">' + BATCH.map(function (b, i) {
      return '<li class="cb-row" data-lead data-i="' + i + '"' + (mode === 'B' && i === 0 ? ' data-now' : '') + '><span class="cb-row-lead">' + (mode === 'B' ? '<span class="cb-step">' + (i + 1) + '</span>' : (i + 1)) + '</span><span class="cb-row-text"><span class="cb-label">Order ' + b[0] + '</span><span class="cb-value">' + b[1] + '</span></span>' +
        iconBtn('copy', 'Copy Tracking Number, Order ' + b[0], ' data-i="' + i + '"') + '</li>';
    }).join('') + '</ul>';
  }
  function batchBody(mode) {
    if (mode === 'A') return '<div class="cb-acts"><span class="cb-h cb-grow">8 Tracking Numbers</span>' + btn('Copy All', { icon: 'copy', attrs: ' data-all' }) + '</div>' + batchList('A') + '<p class="cb-hint">Copy All puts them one per line, ready to paste into a column.</p>';
    if (mode === 'B') return '<div class="cb-next"><span class="cb-label">Next: Order <span class="cb-next-no">' + BATCH[0][0] + '</span></span><p class="cb-next-value">' + BATCH[0][1] + '</p>' +
      btn('Copy Next', { size: 'l', icon: 'copy', attrs: ' data-next' }) +
      '<div class="cb-acts"><span class="cb-hint cb-progress cb-grow"><span class="cb-done-n">0</span> of 8 Copied</span>' + btn('Back One', { variant: 'text', neutral: true, size: 's', attrs: ' data-back' }) + btn('Start Over', { variant: 'text', neutral: true, size: 's', attrs: ' data-restart' }) + '</div></div>' + batchList('B');
    var fid = id('f');
    return '<div class="s4-text-field"><textarea id="' + fid + '" rows="3" data-paste></textarea><label for="' + fid + '">Paste Rows</label><div class="s4-text-field-supporting">From a spreadsheet, a list or an email: one row per line, cells split by tabs or commas.</div></div>' +
      '<div class="cb-acts">' + btn('Use Sample', { variant: 'tonal', neutral: true, size: 's', icon: 'document', attrs: ' data-sample' }) + btn('Clear', { variant: 'text', neutral: true, size: 's', attrs: ' data-clear' }) + '</div>' +
      '<div class="cb-grid" data-grid hidden></div><p class="cb-hint" data-grid-hint>Paste some rows, or use the sample. Then tap a cell to copy it; copied cells dim, so you know where you are.</p>';
  }
  function batchWire(mode) {
    return function (fr, pv) {
      var pos = 0, done = {};
      function setNext() {
        var nv = fr.querySelector('.cb-next-value'), no = fr.querySelector('.cb-next-no'), b = fr.querySelector('[data-next]');
        fr.querySelectorAll('.cb-row').forEach(function (r) { r.toggleAttribute('data-now', +r.dataset.i === pos); r.toggleAttribute('data-done', !!done[r.dataset.i]); });
        S4.transition.roll(fr.querySelector('.cb-done-n'), String(Object.keys(done).length));
        if (pos >= BATCH.length) { S4.transition.swap(nv, 'All 8 copied.'); S4.transition.swap(no, '—'); b.disabled = true; return; }
        b.disabled = false; S4.transition.swap(nv, BATCH[pos][1]); S4.transition.swap(no, BATCH[pos][0]);
      }
      function mark(i) {
        done[i] = true;
        var r = fr.querySelector('.cb-row[data-i="' + i + '"]'); if (!r) return;
        var s = r.querySelector('.cb-row-lead');
        if (mode === 'B' && !s.querySelector('.s4-icon')) { s.innerHTML = ic('check'); drawIcons(s); }
      }
      function unmark(i) { delete done[i]; var r = fr.querySelector('.cb-row[data-i="' + i + '"]'); if (r) { var s = r.querySelector('.cb-row-lead'); S4.transition.swap(s, String(i + 1)); } }
      fr.addEventListener('click', function (e) {
        var t = e.target, b;
        if ((b = t.closest('.cb-row .s4-icon-button'))) {
          var i = +b.dataset.i;
          copy(pv, BATCH[i][1], { say: 'Tracking number copied' }).then(function (ok) { if (!ok) return; check(b); if (mode === 'B') { mark(i); if (i === pos) pos++; setNext(); } });
          return;
        }
        if ((b = t.closest('[data-all]'))) { copy(pv, BATCH.map(function (x) { return x[1]; }).join('\n'), { say: 'All 8 copied' }).then(function (ok) { if (ok) said(b); }); return; }
        if ((b = t.closest('[data-next]'))) {
          var at = pos; if (at >= BATCH.length) return;
          copy(pv, BATCH[at][1], { say: 'Order ' + BATCH[at][0] + ' copied' }).then(function (ok) { if (!ok) return; said(b); mark(at); pos = at + 1; setNext(); });
          return;
        }
        if (t.closest('[data-back]')) { if (pos > 0) { pos--; unmark(pos); setNext(); } return; }
        if (t.closest('[data-restart]')) { Object.keys(done).forEach(function (k) { unmark(+k); }); done = {}; pos = 0; setNext(); return; }
        if (t.closest('[data-sample]')) { var ta = fr.querySelector('[data-paste]'); ta.value = SAMPLE; ta.dispatchEvent(new Event('input', { bubbles: true })); return; }
        if (t.closest('.s4-button[data-clear]')) { var tb = fr.querySelector('[data-paste]'); tb.value = ''; tb.dispatchEvent(new Event('input', { bubbles: true })); return; }
        if ((b = t.closest('.cb-grid .cb-cell'))) { copy(pv, b.textContent, { say: 'Copied' }).then(function (ok) { if (ok) { flash(b); b.setAttribute('data-done', ''); } }); return; }
        if ((b = t.closest('.cb-grid [data-col]'))) { var c = +b.dataset.col, vals = [].map.call(fr.querySelectorAll('.cb-grid .cb-cell[data-c="' + c + '"]'), function (x) { return x.textContent; }); copy(pv, vals.join('\n'), { say: 'Column copied' }).then(function (ok) { if (ok) check(b); }); }
      });
      /* typing and pasting split at once: what follows each keystroke is instant (decision 0093) */
      fr.addEventListener('input', function (e) {
        if (!e.target.matches('[data-paste]')) return;
        var rows = e.target.value.split(/\r?\n/).filter(function (l) { return l.trim(); }).map(function (l) { return (/\t/.test(l) ? l.split('\t') : /,/.test(l) ? l.split(/\s*,\s*/) : [l]).map(function (c) { return c.trim(); }); });
        var cols = rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0), g = fr.querySelector('[data-grid]');
        g.hidden = !rows.length; fr.querySelector('[data-grid-hint]').hidden = !!rows.length;
        g.style.setProperty('--cb-cols', cols || 1);
        var h = '';
        for (var c = 0; c < cols; c++) h += '<div class="cb-grid-head">Column ' + (c + 1) + iconBtn('copy', 'Copy Column ' + (c + 1), ' data-size="xs" data-col="' + c + '"') + '</div>';
        rows.forEach(function (r) { for (var c = 0; c < cols; c++) h += '<button class="cb-cell" type="button" data-c="' + c + '">' + esc(r[c] || '') + '</button>'; });
        g.innerHTML = h; S4.init(g); drawIcons(g);
      });
    };
  }

  /* ================= 7. Keyboard for batch work (desktop) ================= */
  function keysBody(mode) {
    var focus = mode === 'A' || mode === 'D', num = mode === 'B' || mode === 'D', next = mode === 'C' || mode === 'D';
    var boxes = BATCH.slice(0, 6).map(function (b, i) {
      return '<button class="cb-tap" type="button" data-k="' + i + '" aria-label="Copy Tracking Number, Order ' + b[0] + '"' + (num ? ' aria-keyshortcuts="' + (i + 1) + '"' : '') + '><span class="cb-row-text"><span class="cb-label">Order ' + b[0] + '</span><span class="cb-value">' + b[1] + '</span></span>' +
        '<span class="cb-acts">' + (num ? '<span class="cb-keys">' + keys(String(i + 1)) + '</span>' : '') + (focus ? '<span class="cb-keys" data-on-focus>' + keys(MOD, 'C') + '</span>' : '') + ic('copy') + '</span></button>';
    }).join('');
    var nextBox = next ? '<div class="cb-next"><span class="cb-label">Next: Order <span class="cb-next-no">' + BATCH[0][0] + '</span></span><p class="cb-next-value">' + BATCH[0][1] + '</p><div class="cb-acts">' +
      btn('Copy Next', { icon: 'copy', attrs: ' data-next aria-keyshortcuts="N"' }) + '<span class="cb-keys">' + keys('N') + '</span><span class="cb-hint cb-progress cb-grow"><span class="cb-done-n">0</span> of 6 Copied</span>' +
      btn('Start Over', { variant: 'text', neutral: true, size: 's', attrs: ' data-restart' }) + '</div></div>' : '';
    var how = [focus ? 'Tab to a box, then ' + MOD + ' C (or Enter)' : '', num ? 'press 1 to 6 to copy that box' : '', next ? 'press N for the next one' : ''].filter(Boolean).join('; ');
    return '<p class="cb-hint">Click anywhere in this window, then: ' + esc(how) + '.</p>' + nextBox + '<div class="cb-kgrid">' + boxes + '</div>';
  }
  function keysWire(mode) {
    var focus = mode === 'A' || mode === 'D', num = mode === 'B' || mode === 'D', next = mode === 'C' || mode === 'D';
    return function (fr, pv) {
      var pos = 0;
      if (focus) fr.setAttribute('data-focus-hint', '');
      function copyBox(i) {
        var b = fr.querySelector('[data-k="' + i + '"]'); if (!b) return;
        copy(pv, BATCH[i][1], { say: 'Order ' + BATCH[i][0] + ' copied' }).then(function (ok) { if (ok) { flash(b); check(b); } });
      }
      function copyNext() {
        if (pos >= 6) return;
        var at = pos, b = fr.querySelector('[data-next]');
        copy(pv, BATCH[at][1], { say: 'Order ' + BATCH[at][0] + ' copied' }).then(function (ok) {
          if (!ok) return; said(b); pos = at + 1;
          S4.transition.roll(fr.querySelector('.cb-done-n'), String(pos));
          var k = fr.querySelector('[data-k="' + at + '"]'); if (k) flash(k);
          S4.transition.swap(fr.querySelector('.cb-next-value'), pos < 6 ? BATCH[pos][1] : 'All 6 copied.');
          S4.transition.swap(fr.querySelector('.cb-next-no'), pos < 6 ? BATCH[pos][0] : '—');
          b.disabled = pos >= 6;
        });
      }
      fr.addEventListener('click', function (e) {
        var b = e.target.closest('[data-k]'); if (b) { copyBox(+b.dataset.k); return; }
        if (e.target.closest('[data-next]')) { copyNext(); return; }
        if (e.target.closest('[data-restart]')) { pos = 0; S4.transition.roll(fr.querySelector('.cb-done-n'), '0'); S4.transition.swap(fr.querySelector('.cb-next-value'), BATCH[0][1]); S4.transition.swap(fr.querySelector('.cb-next-no'), BATCH[0][0]); fr.querySelector('[data-next]').disabled = false; }
      });
      fr.addEventListener('keydown', function (e) {
        if (e.target.matches('input, textarea, select, [contenteditable]')) return;
        var mod = MAC ? e.metaKey : e.ctrlKey;
        if (focus && mod && !e.shiftKey && !e.altKey && (e.key === 'c' || e.key === 'C')) {
          var k = e.target.closest && e.target.closest('[data-k]');
          var sel = window.getSelection && String(window.getSelection());
          if (k && !sel) { e.preventDefault(); copyBox(+k.dataset.k); }
          return;
        }
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (num && /^[1-6]$/.test(e.key)) { e.preventDefault(); copyBox(+e.key - 1); return; }
        if (next && (e.key === 'n' || e.key === 'N') && !e.shiftKey) { e.preventDefault(); copyNext(); }
      });
    };
  }

  /* ================= 8. Generated text ================= */
  function rand(n) { var a = new Uint32Array(n); (window.crypto || window.msCrypto).getRandomValues(a); return a; }
  function pick(set, n) { var r = rand(n), s = ''; for (var i = 0; i < n; i++) s += set.charAt(r[i] % set.length); return s; }
  var GEN = {
    password: { label: 'Password', make: function (len) { return pick('ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!#$%&*+?', len || 16); }, more: 'Make It Longer' },
    uuid: { label: 'Customer ID', make: function () { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); var h = pick('0123456789abcdef', 32); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-a' + h.slice(17, 20) + '-' + h.slice(20); }, more: 'Copy Without Dashes' },
    coupon: { label: 'Coupon Code', make: function () { var s = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return 'WELCOME-' + pick(s, 4) + '-' + pick(s, 4); }, more: 'Copy Without Dashes' }
  };
  function randBody(mode) {
    var rows = Object.keys(GEN).map(function (k) {
      var g = GEN[k], v = g.make(), mid = id('m');
      var tools = mode === 'A' ? iconBtn('refresh', 'New ' + g.label, ' data-new') + iconBtn('copy', 'Copy ' + g.label, ' data-gcopy')
        : mode === 'B' ? iconBtn('copy', 'Copy ' + g.label, ' data-gcopy') + iconBtn('more-vert', g.label + ' Menu', ' data-menu="' + mid + '"') +
          '<div class="s4-menu" id="' + mid + '" aria-label="' + g.label + '" data-align="end"><button class="s4-menu-item" type="button" data-act="new">' + ic('refresh') + 'Make a New One</button><button class="s4-menu-item" type="button" data-act="more">' + ic(k === 'password' ? 'plus' : 'copy') + g.more + '</button></div>'
        : iconBtn('copy', 'Copy ' + g.label + ', Then Make a New One', ' data-gcopy');
      return '<li class="cb-row" data-gen="' + k + '"><span class="cb-row-text"><span class="cb-label">' + g.label + '<span class="cb-mark"></span></span><span class="cb-value" data-mono>' + esc(v) + '</span></span><span class="cb-acts">' + tools + '</span></li>';
    }).join('');
    return '<p class="cb-text">Set up a new wholesale customer.</p><ul class="cb-card">' + rows + '</ul><p class="cb-hint">' +
      { A: 'The arrows make a new one; the value cross-fades. Copy is beside it.', B: 'Copy is the only button; a new one, and other ways to copy, are in the menu.', C: 'Each copy takes the value and puts a fresh one in its place, for making many in a row.' }[mode] + '</p>';
  }
  function randWire(mode) {
    return function (fr, pv) {
      function renew(row, len) { var g = GEN[row.dataset.gen]; S4.transition.swap(row.querySelector('.cb-value'), g.make(len)); }
      fr.addEventListener('click', function (e) {
        var row = e.target.closest('.cb-row'); if (!row) return;
        var b;
        if ((b = e.target.closest('[data-new]'))) { renew(row); return; }
        if ((b = e.target.closest('[data-gcopy]'))) {
          var v = row.querySelector('.cb-value').textContent, g = GEN[row.dataset.gen];
          copy(pv, v, { say: g.label + ' copied' + (mode === 'C' ? ', a new one is ready' : '') }).then(function (ok) {
            if (!ok) return; check(b);
            if (mode === 'C') { setTimeout(function () { renew(row); }, 500); var m = row.querySelector('.cb-mark'); S4.transition.swap(m, ' · Copied, New One Ready'); clearTimeout(row._cbM); row._cbM = setTimeout(function () { S4.transition.swap(m, ''); }, 2400); }
          });
        }
      });
      fr.querySelectorAll('.s4-menu').forEach(function (m) {
        m.addEventListener('s4-select', function (e) {
          var row = m._s4anchor.closest('.cb-row'), act = e.detail.item.dataset.act, k = row.dataset.gen;
          if (act === 'new') renew(row);
          else if (k === 'password') renew(row, 24);
          else { var v = row.querySelector('.cb-value').textContent.replace(/-/g, ''); copy(pv, v, { say: GEN[k].label + ' copied' }).then(function (ok) { if (ok) check(row.querySelector('[data-gcopy]')); }); }
        });
      });
    };
  }

  /* ================= the cards ================= */
  function put(gid, list) { var g = document.getElementById(gid); list.forEach(function (o) { var c = S4Review.card({ pick: o.pick, letter: o.letter, title: o.title, tag: o.tag, desc: o.desc, preview: o.preview }); g.appendChild(c); S4.init(c); drawIcons(c); }); }
  function phone(title, body, wire) { return { kind: 'phone', title: title, body: body, wire: wire }; }
  function desk(title, body, wire) { return { kind: 'desk', title: title, body: body, wire: wire }; }

  put('g-box', [
    { pick: 'box:A', letter: 'A', title: 'Value Row, Copy Button at the End', desc: 'Each value is a row in a card: its name, the value, and a copy icon button at the end. Tapping the value itself does nothing, so you can still select part of it.', preview: preview([phone('Order Shipped', boxA(), wireCopy)]) },
    { pick: 'box:B', letter: 'B', title: 'The Whole Box Copies', desc: 'The box is one big button: tap anywhere on it to copy. The biggest target and the fastest in a batch; you can’t select part of the value.', preview: preview([phone('Order Shipped', boxB(), wireCopy)]) },
    { pick: 'box:C', letter: 'C', title: 'Copy Chip in the Text', desc: 'Values sit inside a sentence as small chips with a copy icon. Good for messages, receipts and help text where a value appears once.', preview: preview([phone('Order Shipped', boxC(), wireCopy)]) },
    { pick: 'box:D', letter: 'D', title: 'Labelled Box', desc: 'Looks like a read-only text field: the label above, the value in a filled box (the field’s own fill and corners), copy at its end. Reads as “a value you can take”.', preview: preview([phone('Order Shipped', boxD(), wireCopy)]) }
  ]);
  put('g-feedback', [
    { pick: 'feedback:A', letter: 'A', title: 'A Check for a Moment (Today)', tag: 'Today', desc: 'As the code block’s Copy does today: the icon cross-fades to a check for about two seconds, then back. A screen reader hears “Copied”.', preview: preview([phone('Shipment', fbBody(), fbWire('A'))]) },
    { pick: 'feedback:B', letter: 'B', title: 'A Flash and a Check', desc: 'The same check, and the whole row flashes once (its state layer in and out), so you see which row went even out of the corner of your eye.', preview: preview([phone('Shipment', fbBody(), fbWire('B'))]) },
    { pick: 'feedback:C', letter: 'C', title: 'A Copied Snackbar', desc: 'Orion’s own snackbar (glass, from the bottom edge) says “Tracking number copied”. The icon doesn’t change. Clear, but it covers the bottom of the screen for four seconds.', preview: preview([phone('Shipment', fbBody(), fbWire('C'))]) },
    { pick: 'feedback:D', letter: 'D', title: 'Stays Marked Until It Changes', tag: 'For Batches', desc: 'The check stays and the row says “Copied” quietly, until its value changes. Press Next Order: the values cross-fade and the marks clear. You always know what you have already pasted.', preview: preview([phone('Shipment', fbBody(), fbWire('D'))]) }
  ]);
  put('g-fields', [
    { pick: 'fields:A', letter: 'A', title: 'Copy Always in the Field', desc: 'A copy icon button at the end of every field, there even when it is empty (then it is off). Predictable: the button is always in the same place.', preview: preview([phone('New Return', fieldsBody('A'), fieldsWire('A'))]) },
    { pick: 'fields:B', letter: 'B', title: 'Copy Once There Is Text', desc: 'The same button, shown only once the field has text. Quieter when the form is empty; nothing to press that does nothing.', preview: preview([phone('New Return', fieldsBody('B'), fieldsWire('B'))]) },
    { pick: 'fields:C', letter: 'C', title: 'Only Long Text, a Button Below', desc: 'Single-line fields have no button (select and copy as usual). A text area gets a Copy button under it, beside its length.', preview: preview([phone('New Return', fieldsBody('C'), fieldsWire('C'))]) }
  ]);
  put('g-formall', [
    { pick: 'formall:A', letter: 'A', title: 'Values, One per Line', desc: 'Just the values, each on its own line. Pastes into a column of a spreadsheet, or a notes field.', preview: preview([phone('Return Details', formBody('A'), formWire)]) },
    { pick: 'formall:B', letter: 'B', title: 'Label: Value Lines', desc: '“Customer: Dana Whitfield”, one per line. Reads well pasted into an email, a chat or a ticket.', preview: preview([phone('Return Details', formBody('B'), formWire)]) },
    { pick: 'formall:C', letter: 'C', title: 'One Spreadsheet Row', desc: 'The values separated by tabs, so pasting into Excel or Sheets fills one row, a cell per field. Built for logging batches.', preview: preview([phone('Return Details', formBody('C'), formWire)]) },
    { pick: 'formall:D', letter: 'D', title: 'A Menu With All Three', desc: 'Copy All opens a short menu: Values, One per Line; Label: Value Lines; One Spreadsheet Row. One more tap, every format.', preview: preview([phone('Return Details', formBody('D'), formWire)]) }
  ]);
  put('g-table', [
    { pick: 'table:A', letter: 'A', title: 'In the Column Menu', desc: 'Each header has a menu: Copy Column, Copy Column With Header (beside the table’s other column actions). Each row has a menu with Copy Row and Copy Row With Headers. Tidy; two taps.', preview: preview([desk('Orders', tableBody('A'), tableWire('A'))]) },
    { pick: 'table:B', letter: 'B', title: 'Copy Icon in Each Header', desc: 'A copy icon beside every column name copies the column in one tap; one at each row’s end copies the row. Fast, busier.', preview: preview([desk('Orders', tableBody('B'), tableWire('B'))]) },
    { pick: 'table:C', letter: 'C', title: 'Select, Then Copy', desc: 'Tick rows; the selection bar offers Copy Rows (tab-separated, one row per line) and Copy a Column (just that column of the ticked rows). Nothing extra in the table at rest.', preview: preview([desk('Orders', tableBody('C'), tableWire('C'))]) },
    { pick: 'table:D', letter: 'D', title: 'Tap Any Cell', desc: 'Every cell is a copy box: tap it and it flashes. The header name copies its column; the icon at a row’s end copies the row. The fastest for picking values one by one.', preview: preview([desk('Orders', tableBody('D'), tableWire('D'))]) }
  ]);
  put('g-batch', [
    { pick: 'batch:A', letter: 'A', title: 'List With Copy All', desc: 'The batch as a list: copy any one, or Copy All (one per line). Simple; you keep your own place.', preview: preview([phone('Batch 14', batchBody('A'), batchWire('A')), desk('Batch 14: Carrier Labels', batchBody('A'), batchWire('A'))]) },
    { pick: 'batch:B', letter: 'B', title: 'Copy Next Queue', tag: 'For Batches', desc: 'One big Copy Next: each press copies the next value and ticks it off, so you can go back and forth between two apps pasting one at a time. Back One and Start Over if you slip.', preview: preview([phone('Batch 14', batchBody('B'), batchWire('B')), desk('Batch 14: Carrier Labels', batchBody('B'), batchWire('B'))]) },
    { pick: 'batch:C', letter: 'C', title: 'Paste In, Copy Out', desc: 'Paste rows from anywhere (a spreadsheet, an email); they split into cells you copy one by one, or a whole column. Copied cells dim. Press Use Sample to try it.', preview: preview([phone('Batch 14', batchBody('C'), batchWire('C')), desk('Batch 14: Paste and Copy', batchBody('C'), batchWire('C'))]) }
  ]);
  put('g-keys', [
    { pick: 'keys:A', letter: 'A', title: 'Focus a Box, Then ' + MOD + ' C', desc: 'Tab to a box (or click it) and press ' + MOD + ' C, as you would for selected text. The hint shows on the box that has the keyboard focus.', preview: preview([desk('Batch 14: Carrier Labels', keysBody('A'), keysWire('A'))], 'On a phone: no hints and no keys; tap the box.') },
    { pick: 'keys:B', letter: 'B', title: 'Number Keys Copy Box 1 to 9', desc: 'Each box wears its number; press 1 to 9 to copy that box without moving the mouse. Works only while the cursor is not in a text field.', preview: preview([desk('Batch 14: Carrier Labels', keysBody('B'), keysWire('B'))], 'On a phone: no numbers shown.') },
    { pick: 'keys:C', letter: 'C', title: 'One Key for Copy Next', desc: 'N copies the next value and ticks it off (the queue from question 6). One key, any order of apps. Not ' + MOD + ' Shift C: browsers keep that one for their own tools.', preview: preview([desk('Batch 14: Carrier Labels', keysBody('C'), keysWire('C'))], 'On a phone: the Copy Next button, no key hint.') },
    { pick: 'keys:D', letter: 'D', title: 'All Three', desc: 'Focus and ' + MOD + ' C, number keys and N for next, together. The most power, the most hints on screen.', preview: preview([desk('Batch 14: Carrier Labels', keysBody('D'), keysWire('D'))]) }
  ]);
  put('g-random', [
    { pick: 'random:A', letter: 'A', title: 'New Beside Copy', desc: 'Two icon buttons at the end of each value: make a new one, copy it. One tap for either.', preview: preview([phone('New Customer', randBody('A'), randWire('A'))]) },
    { pick: 'random:B', letter: 'B', title: 'New in a Menu', desc: 'Copy is the one button; Make a New One and the other ways to copy (without dashes, longer) are in the menu beside it. Harder to make a new one by mistake.', preview: preview([phone('New Customer', randBody('B'), randWire('B'))]) },
    { pick: 'random:C', letter: 'C', title: 'A New One After Each Copy', desc: 'Copying takes the value and a fresh one cross-fades in. For making many in a row (one code per customer); the one you copied is gone from the screen.', preview: preview([phone('New Customer', randBody('C'), randWire('C'))]) }
  ]);

  S4Review.page('copy-boxes');

  /* the last question's notes are the page's notes: what is typed here is saved and copied with the answers */
  var more = document.getElementById('cb-more'), note = document.getElementById('rv-note');
  if (more && note) {
    more.value = note.value;
    more.addEventListener('input', function () { note.value = more.value; note.dispatchEvent(new Event('input')); });
    note.addEventListener('input', function (e) { if (e.isTrusted) more.value = note.value; });
  }
})();
