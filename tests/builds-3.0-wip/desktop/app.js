/* Switchyard, the window: one state, five pictures of it (the wall, the timetable, the conflicts, one train, the log).
   Every change goes through change(), so every change is checked, redrawn everywhere, logged and undone the same way. */
(function () {
'use strict';
S4.theme.restore('switchyard-theme', { mode: 'system', seed: '#7fa391', surfaces: 'tinted', corners: 'firm', scale: 'compact', display: '"Martian Mono", ui-monospace, "SF Mono", Consolas, monospace', energy: 'calm', density: 'auto' }, { only: ['mode'] });

var $ = function (id) { return document.getElementById(id); };
var app = document.querySelector('.s4-app'), P = Sim.PLACES, hm = Sim.hm;
var START = 17 * 60 + 24.1, SHIFT_END = 22 * 60, LOOK = 60, SPEEDS = [1, 10, 60];
var day = Sim.start(2697, START), list = day.list, byId = {};
list.forEach(function (s, i) { byId[s.id] = s; s.n0 = i; });

var S = { now: START, speed: 1, ahead: 0, sel: null, clashes: [], open: null, version: 0, undo: [], redo: [], log: day.log.slice(), mine: {}, nextTrouble: START + 3.5 };
var base = { sim: START, real: performance.now() };
function clock() { return base.sim + (performance.now() - base.real) / 60000 * S.speed; }
/* words are changed inside their text node. textContent would swap the node, and two of Orion's table rules (tr:has(+ …),
   tr:has(> …)) make the browser restyle every cell of the timetable whenever any node anywhere comes or goes: 7 ms a time */
function text(el, t) { t = t === '' ? '\u200b' : String(t); var n = el.firstChild; if (!n) el.textContent = t; else if (n.data !== t) n.data = t; }
function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function mins(n) { return n + (n === 1 ? ' minute' : ' minutes'); }
function ends(s) { return P[s.stops[s.stops.length - 1].p].name; }
function begins(s) { return P[s.stops[0].p].name; }
function nextStop(s) { for (var i = 0; i < s.e.length; i++) if (s.e[i].d > S.now) return i; return -1; }
function lateNow(s) { var i = nextStop(s); return Sim.late(s, i < 0 ? s.e.length - 1 : i); }
function onLine(s) { return Sim.where(s, S.now) !== null; }

/* ================= the timetable ================= */
var COLS = [{ f: 'id', name: 'Train', w: 56 }, { f: 'to', name: 'To', w: 132, fill: true },
  { f: 'TBY', p: 'TBY' }, { f: 'KEB', p: 'KEB' }, { f: 'CWa', w: 60, p: 'CWR', part: 'a', code: 'CWR', sub: 'Arrives' }, { f: 'plat', name: 'Platform', code: 'Plat', w: 44 }, { f: 'CWd', w: 60, p: 'CWR', code: 'CWR', sub: 'Leaves' },
  { f: 'MAR', p: 'MAR' }, { f: 'OSD', p: 'OSD' }, { f: 'SLM', p: 'SLM' }, { f: 'HEX', p: 'HEX' }, { f: 'FGT', p: 'FGT' }, { f: 'YRD', p: 'YRD' }, { f: 'late', name: 'Late', code: 'Late', w: 46 }];
var COL = {}; COLS.forEach(function (c, i) { c.i = i; COL[c.f] = c; c.part = c.part || 'd'; c.edits = !!c.p || c.f === 'plat'; });
$('head').innerHTML = COLS.map(function (c) {
  var full = c.p ? P[c.p].name + (c.sub ? ', ' + c.sub : '') : c.name, short = c.f === 'CWa' ? 'CWR A' : c.f === 'CWd' ? 'CWR D' : c.code || c.p || c.name;
  return '<th scope="col" data-field="' + c.f + '" aria-sort="none"' + (c.f === 'id' ? ' data-pin data-primary' : '') + (c.fill ? ' data-fill' : '') + (c.p || c.f === 'late' || c.f === 'plat' ? ' class="s4-num"' : '') + '><button type="button" class="s4-table-sort" aria-label="' + full + '"' + (c.p || c.f === 'plat' ? ' data-tooltip="' + full + '"' : '') + '>' + short + '<span class="s4-icon" data-icon="chevron-down"></span></button></th>';
}).join('');

function colStop(s, c) { if (!c.p) return -1; var i = Sim.at(s, c.p); if (i < 0) return -1; if (c.f === 'CWa' && i === 0 || c.f === 'CWd' && i === s.stops.length - 1 && i > 0) return -1; return i; }
function value(s, c) { if (c.f === 'plat') return s.plat; var i = colStop(s, c); return i < 0 ? null : c.part === 'a' ? s.e[i].a : s.e[i].d; }
function printed(s, c) { if (c.f === 'plat') return s.planPlat; var i = colStop(s, c); return i < 0 ? null : c.part === 'a' ? s.stops[i].a : s.stops[i].d; }
function rowOf(s) { var r = s.row || (s.row = { id: s.id, to: ends(s), s: s }); COLS.forEach(function (c) { if (c.edits) r[c.f] = value(s, c); }); r.late = lateNow(s); return r; }
var bad = {};   /* what a conflict touches: id -> { field: true } */

var cells = {};
COLS.forEach(function (c) { if (c.p) cells[c.f] = function (v) { return hm(v); }; });
cells.to = function (v, r) { return esc(v) + '<span class="sy-kind s4-body-small">' + Sim.KINDS[r.s.kind].word + '</span>'; };
cells.late = function (v) { return v > 0 ? '+' + v : v < 0 ? '−' + -v : ''; };
cells.plat = function (v) { return String(v); };

function dress(tr, r) {   /* what a cell looks like is read from the state, never kept in the cell */
  var s = r.s, b = bad[s.id];
  for (var i = 0; i < COLS.length; i++) {
    var td = tr.cells[i], c = COLS[i]; if (!td) return;
    if (!td.dataset.c) { td.dataset.c = c.f; td.tabIndex = -1; }
    if (c.f === 'late') { flag(td, 'data-hot', r.late >= 3); continue; }
    if (!c.edits) { flag(td, 'data-past', !(s.e[s.e.length - 1].d > S.now)); continue; }
    var v = r[c.f];
    flag(td, 'data-past', c.f === 'plat' ? value(s, COL[s.dir === 'N' ? 'CWd' : 'CWa']) <= S.now : v != null && v <= S.now);
    var k = b && b[c.f] || ''; k = k && (k === S.open ? 'now' : 'later'); if ((td.dataset.bad || '') !== k) { if (k) td.dataset.bad = k; else delete td.dataset.bad; } flag(td, 'data-mine', !!(S.mine[s.id] && S.mine[s.id][c.f] && v !== printed(s, c)));
  }
}
function flag(el, name, on) { if (el.hasAttribute(name) !== on) el.toggleAttribute(name, on); }

var tableEl = $('grid'), wrap = $('wrap'), T = S4.table(tableEl, { id: 'id', noun: 'train', nouns: 'trains', cell: cells, row: dress });
T.setRows(list.map(rowOf));
(function () { var C = S4.tableColumns(tableEl); C.cols.forEach(function (c) { c.width = COL[c.field].w || 55; }); C.layout(); })();   /* a time is 36 wide; Orion's own floor for a column is 64, which folds the day off the screen */
function redrawRows() { T.rendered.forEach(function (tr, k) { var s = byId[k.slice(1)]; if (s) dress(tr, s.row); }); }

/* ---------- the cell the keyboard is on ---------- */
var cur = { id: null, c: COL.CWd }, editing = null, entryNo = false;
function cellOf(id, c) { var tr = T.rendered.get('r' + id); return tr && tr.cells[c.i]; }
function nearest(s, c, dir) {   /* the train may not call at this place: stay in the column, the cell is just empty */ return c; }
/* a key press has one style pass and one layout to spend: everything is read from what was measured earlier, then written,
   then focused, once. The inspector follows in the next frame. */
var seen = { top: 0, h: 0, spare: true, row: 28 };
wrap.addEventListener('scroll', function () { seen.top = wrap.scrollTop; }, { passive: true });
function measure() { var head = tableEl.tHead.offsetHeight; seen.head = head; seen.h = wrap.clientHeight; seen.spare = wrap.scrollWidth <= wrap.clientWidth; seen.top = wrap.scrollTop; }
new ResizeObserver(measure).observe(wrap);
function goto(n, c, focus) {
  n = Math.max(0, Math.min(T.items.length - 1, n)); var it = T.items[n]; if (!it) return;
  var s = T.rows[it.i].s, drawn = T.rendered.get('r' + s.id), y = T.offs[n], h = T.heights[n], top = seen.top, view = seen.h - seen.head;
  T.current = n; cur.id = s.id; cur.c = c;
  if (!drawn || !seen.h) { T.reveal(n); seen.top = wrap.scrollTop; }
  else { if (y < top) top = y; else if (y + h > top + view) top = Math.min(y + h - view, y); if (top !== seen.top) wrap.scrollTop = seen.top = top; T.roving(); }
  select(s.id); describe();
  var td = cellOf(s.id, c); if (td && focus !== false) { td.focus({ preventScroll: true }); if (!seen.spare) T.scrollCell(td); }
}
function curIndex() { var n = cur.id ? T.find('r' + cur.id) : -1; return n < 0 ? T.current : n; }
function toCome() { for (var i = 0; i < T.items.length; i++) { var s = T.rows[T.items[i].i].s; if (s.e[s.e.length - 1].d > S.now) return i; } return 0; }   /* the first one that still matters */
function atNow(focus) {   /* the first train that has not reached Coldwater */
  var n = 0; for (var i = 0; i < T.items.length; i++) if (T.rows[T.items[i].i].s.key >= S.now) { n = i; break; }
  T.offsets(); wrap.scrollTop = Math.max(0, T.offs[Math.max(0, n - 3)]); T.paint(); return n;
}

function parse(text, s, c) {
  var was = value(s, c), t = text.trim().replace(/−/g, '-'), m;
  if ((m = /^([+-])(\d{1,3})$/.exec(t))) return was + (m[1] === '+' ? 1 : -1) * +m[2];
  t = t.replace(/[:.\s]/g, ''); if (!/^\d{1,4}$/.test(t)) return NaN;
  var h, mm; if (t.length <= 2) { h = Math.floor(was / 60); mm = +t; } else { h = +t.slice(0, -2); mm = +t.slice(-2); }
  if (mm > 59 || h > 25) return NaN;
  var best = h * 60 + mm; [t.length <= 2 ? 60 : 720, 1440].forEach(function (step) { [-step, step].forEach(function (d) { if (Math.abs(h * 60 + mm + d - was) < Math.abs(best - was)) best = h * 60 + mm + d; }); });
  return best;
}
var told = '';   /* what the entry line said on its own; a result or a refusal stays until the next move */
function say(words, no) { entryNo = !!no; told = ''; var e = $('entry-say'); text(e, words); flag(e, 'data-no', !!no); if (no) S4.util.say(words); }
function describe() { describeCell(); told = $('entry-say').textContent; }
function describeCell() {
  var s = byId[cur.id], c = cur.c, at = $('entry-at'), keys = $('entry-keys'); if (!s) { say('Pick a cell and type.'); return; }
  text(at, s.id);
  if (c.f === 'plat') { say('Platform ' + s.plat + (s.plat !== s.planPlat ? ', planned ' + s.planPlat : '') + '. It can use ' + REACH(s) + '.'); text(keys, '1 to 5 changes it'); return; }
  var i = colStop(s, c); if (!c.p || i < 0) { say(c.p ? 'Doesn’t go to ' + P[c.p].name + '.' : begins(s) + ' to ' + ends(s)); text(keys, c.f === 'late' ? 'Counted from the times' : ''); return; }
  var v = value(s, c), pl = printed(s, c), w = c.part === 'a' ? 'Reaches ' : i === s.e.length - 1 ? 'Reaches ' : 'Leaves ';
  say((v <= S.now ? w.replace('Reaches', 'Reached').replace('Leaves', 'Left') : w) + P[c.p].name + ' ' + hm(v) + (v === pl ? ', as planned' : ', planned ' + hm(pl)));
  text(keys, v <= S.now ? '' : 'Type a time, or +3');
}
function REACH(s) { var r = Sim.REACH[s.dir]; return r.slice(0, -1).join(', ') + ' or ' + r[r.length - 1]; }

function startEdit(first) {
  var s = byId[cur.id], c = cur.c, td = cellOf(cur.id, c); if (!s || !td || editing) return;
  if (!c.edits || c.p && colStop(s, c) < 0) { say(c.p ? s.id + ' doesn’t go to ' + P[c.p].name + '.' : 'Times and platforms change here; this column follows them.', true); return; }
  if (value(s, c) <= S.now && c.p) { say(Sim.refuse(s, colStop(s, c), value(s, c), c.part, S.now), true); return; }
  var input = document.createElement('input'); input.className = 'sy-edit'; input.autocomplete = 'off'; input.inputMode = c.f === 'plat' ? 'numeric' : 'text';
  input.setAttribute('aria-label', s.id + ', ' + (c.p ? P[c.p].name : 'platform')); input.value = first != null ? first : c.p ? hm(value(s, c)) : String(s.plat);
  editing = { td: td, html: td.innerHTML, input: input }; td.textContent = ''; td.appendChild(input); td.setAttribute('data-editing', '');
  input.focus({ preventScroll: true }); if (first == null) input.select(); else input.setSelectionRange(9, 9);
}
function stopEdit() { if (!editing) return; var e = editing; editing = null; e.td.removeAttribute('data-editing'); if (e.td.isConnected) { e.td.innerHTML = e.html; } }
function commit() {   /* true when the cell took it (or nothing changed) */
  if (!editing) return true;
  var s = byId[cur.id], c = cur.c, text = editing.input.value, no;
  if (c.f === 'plat') { no = setPlat(s, +text, true); if (no) { say(no, true); return false; } stopEdit(); return true; }
  var v = parse(text, s, c);
  if (isNaN(v)) { say('A time is four digits, like 1731, or a change, like +3.', true); editing.input.setAttribute('aria-invalid', 'true'); return false; }
  stopEdit(); no = setTime(s, c, v); if (no) { startEdit(text); say(no, true); return false; }
  return true;
}
function setTime(s, c, v) {
  var i = colStop(s, c), was = value(s, c); if (v === was) return null;
  var no = Sim.refuse(s, i, v, c.part, S.now); if (no) return no;
  var before = lateNow(s);
  change(s, function () { Sim.push(s, i, v - was, c.part); }, s.id + ' at ' + P[c.p].name + ' ' + hm(was) + ' to ' + hm(v), c.f);
  var end = Sim.late(s, s.e.length - 1); say(P[c.p].name + ' ' + hm(value(s, c)) + '. ' + ends(s) + ' ' + hm(s.e[s.e.length - 1].d) + (end > 0 ? ', ' + mins(end) + ' late' : ', on time') + '. ' + S4.desktop.format('mod+z') + ' takes it back.');
  return null;
}
function setPlat(s, n) {
  if (n === s.plat) return null;
  if (!(n >= 1 && n <= 5)) return 'Coldwater has Platforms 1 to 5.';
  if (Sim.REACH[s.dir].indexOf(n) < 0) return s.id + ' can’t reach Platform ' + n + '. The points allow ' + REACH(s) + '.';
  var i = Sim.at(s, 'CWR'); if (i && s.e[i].a <= S.now + 1 || !i && s.e[0].d <= S.now + 3) return 'Too late: ' + s.id + ' is already in Platform ' + s.plat + ' or on its way in.';
  var was = s.plat; change(s, function () { s.plat = n; }, s.id + ' from Platform ' + was + ' to ' + n, 'plat');
  say('Platform ' + n + '. ' + S4.desktop.format('mod+z') + ' takes it back.'); return null;
}

/* the table owns the rows, the scroll and the header; this owns the cell: Orion's own keys move by rows and would lose the
   column on every Up and Down, so inside the body they are answered here first */
wrap.addEventListener('keydown', function (e) {
  if (!e.target.closest('tbody')) return;
  var k = e.key, n = curIndex(), c = cur.c, mod = e.ctrlKey || e.metaKey, move = null, page = T.pageSize();
  if (editing) {
    if (k === 'Enter') { stop(e); if (commit()) goto(nextIn(curIndex(), e.shiftKey ? -1 : 1, c), c); }
    else if (k === 'Tab') { stop(e); if (commit()) step(e.shiftKey ? -1 : 1, true); }
    else if (k === 'Escape') { stop(e); stopEdit(); goto(curIndex(), c); describe(); }
    else if (k === 'ArrowUp' || k === 'ArrowDown') { stop(e); if (commit()) goto(curIndex() + (k === 'ArrowDown' ? 1 : -1), c); }
    else if (!mod) e.stopPropagation();
    return;
  }
  if (e.altKey && (k === 'ArrowUp' || k === 'ArrowDown')) { stop(e); nudge(k === 'ArrowUp' ? 1 : -1); return; }
  if (e.altKey) return;
  if (k === 'ArrowDown') move = [mod ? T.items.length - 1 : n + 1, c]; else if (k === 'ArrowUp') { if (n === 0 && !mod) return; move = [mod ? 0 : n - 1, c]; }
  else if (k === 'PageDown') move = [n + page, c]; else if (k === 'PageUp') move = [n - page, c];
  else if (k === 'Home') move = [mod ? 0 : n, mod ? c : COLS[0]]; else if (k === 'End') move = [mod ? T.items.length - 1 : n, mod ? c : COLS[COLS.length - 1]];
  else if (k === 'ArrowRight') { stop(e); step(1, mod); return; } else if (k === 'ArrowLeft') { stop(e); step(-1, mod); return; }
  if (move) { stop(e); goto(move[0], move[1]); return; }
  if (mod) return;
  if (k === 'Enter' && !canType(byId[cur.id], c)) { stop(e); goto(nextIn(n, e.shiftKey ? -1 : 1, c), c); return; }
  if (k === 'Enter' || k === 'F2') { stop(e); startEdit(); return; }
  if (k === 'Delete' || k === 'Backspace') { stop(e); plan(); return; }
  if (/^[0-9+\-]$/.test(k)) { stop(e); if (c.f === 'plat') { var no = setPlat(byId[cur.id], +k); if (no) say(no, true); return; } startEdit(k); return; }
  if (k === 'Tab' && e.shiftKey && T.tabRow) { var tr = T.tabRow; tr.tabIndex = -1; setTimeout(function () { tr.tabIndex = 0; }); }   /* the row holds the table's one Tab stop: step over it on the way out */
}, true);
function stop(e) { e.preventDefault(); e.stopPropagation(); }
function canType(s, c) { return c.f === 'plat' || !!c.p && colStop(s, c) >= 0 && value(s, c) > S.now; }
/* Enter goes to the next train that has a time here still to change, not to an empty cell */
function nextIn(n, d, c) { for (var i = n + d; i >= 0 && i < T.items.length; i += d) if (canType(T.rows[T.items[i].i].s, c)) return i; return n; }
/* along the row; skipping lands only on cells this train has */
function step(d, skip) { var i = cur.c.i, s = byId[cur.id]; do { i += d; } while (skip && COLS[i] && (!COLS[i].edits || COLS[i].p && colStop(s, COLS[i]) < 0)); if (COLS[i]) goto(curIndex(), COLS[i]); else goto(curIndex(), cur.c); }
function nudge(d) { var s = byId[cur.id], c = cur.c; if (!s || !c.p || colStop(s, c) < 0) return; var no = setTime(s, c, value(s, c) + d); if (no) say(no, true); }
wrap.addEventListener('focusin', function (e) {
  if (editing) return; var tr = e.target.closest('tbody tr[data-id]'); if (!tr) return;
  if (e.target === tr) { cur.id = tr.dataset.id; goto(+tr.dataset.n, cur.c); }
});
wrap.addEventListener('focusout', function (e) { if (editing && e.target === editing.input) setTimeout(function () { if (editing && document.activeElement !== editing.input) { if (!commit()) { stopEdit(); describe(); } } }); });
wrap.addEventListener('mousedown', function (e) { var td = e.target.closest('tbody td[data-c]'); if (!td || editing && td.contains(editing.input)) return; e.preventDefault(); if (editing && !commit()) return; cur.id = td.parentNode.dataset.id; if (narrow()) return;   /* a phone's tap opens the train (below); moving the grid under the finger would lose the tap */
  goto(+td.parentNode.dataset.n, COL[td.dataset.c]); });
wrap.addEventListener('dblclick', function (e) { if (e.target.closest('tbody td')) startEdit(); });
wrap.addEventListener('click', function (e) { if (e.target.closest('tbody')) { e.stopPropagation(); var tr = e.target.closest('tr[data-id]'); if (narrow() && !editing && tr) { pick(tr.dataset.id); showTrain(); } } }, true);

/* ================= changing things ================= */
function change(s, act, text, field, quiet) {
  var before = Sim.snap(s), hadMine = Object.assign({}, S.mine[s.id]); act();
  if (field) (S.mine[s.id] = S.mine[s.id] || {})[field] = true;
  S.undo.push({ id: s.id, before: before, after: Sim.snap(s), text: text, field: field, hadMine: hadMine }); S.redo = [];
  if (!quiet) note('you', text);
  after(s);
}
/* the cell itself paints first; what follows from it (conflicts, the wall, the inspector, the log) comes in the next frame */
function after(s) { S.version++; T.update(s.id, rowOf(s), true); describe(); later(ripple); }
function ripple() { recount(); drawTrain(); drawWall(); drawLog(); S4.commands.refresh(); }
function undo() {
  if (editing) stopEdit();
  var u = S.undo.pop(); if (!u) return; var s = byId[u.id]; Sim.put(s, u.before); S.mine[u.id] = u.hadMine; S.redo.push(u);
  note('you', 'Took back: ' + u.text); after(s); say('Took back: ' + u.text + '.'); follow(s);
}
function redo() { var u = S.redo.pop(); if (!u) return; var s = byId[u.id]; Sim.put(s, u.after); if (u.field) (S.mine[u.id] = S.mine[u.id] || {})[u.field] = true; S.undo.push(u); note('you', u.text); after(s); say('Done again: ' + u.text + '.'); follow(s); }
function follow(s) { if (wrap.contains(document.activeElement)) { var n = T.find('r' + s.id); if (n >= 0) goto(n, cur.c); } else pick(s.id); }
function plan() {
  var s = byId[cur.id || S.sel]; if (!s) return; var i = nextStop(s); if (i < 0) return;
  var d = Sim.late(s, i), can = 0; if (!d && s.plat === s.planPlat) { say(s.id + ' is as planned.'); return; }
  while (d - can > 0 && !Sim.refuse(s, i, s.e[i].d - can - 1, 'd', S.now)) can++;
  if (d < 0) can = d;
  var move = s.plat !== s.planPlat && s.e[Sim.at(s, 'CWR')].a > S.now + 1;
  if (!can && !move) { say(s.id + ' can’t make up the ' + mins(d) + ' it has lost.', true); return; }
  change(s, function () { if (can) Sim.push(s, i, -can, 'd'); if (move) s.plat = s.planPlat; }, s.id + ' back toward the plan' + (can ? ', ' + mins(Math.abs(can)) : ''), null); delete S.mine[s.id]; redrawRows();
}

/* ================= conflicts ================= */
var FIELDS = { platform: function (c) { return [['plat'], ['plat']]; } };
function touches(c, s) { if (c.type === 'platform') return ['plat', s === c.x && s.dir !== 'S' ? 'CWd' : 'CWa']; var a = c.place; return a === 'CWR' ? [colStop(s, COL.CWa) >= 0 && c.to === 'CWR' ? 'CWa' : 'CWd'] : [a]; }
function title(c) { return c.type === 'platform' ? 'Platform ' + c.plat : c.type === 'single' ? 'One Track to ' + P[c.from === 'CWR' || c.from === 'FGT' ? c.from : c.to].name : P[c.place].name; }
function reason(c) {
  var x = c.x.id, y = c.y.id;
  if (c.type === 'platform') return y + ' arrives ' + hm(c.t) + '. ' + x + ' is there until ' + hm(c.x.e[Sim.at(c.x, 'CWR')].d) + '.';
  if (c.type === 'single') return x + ' and ' + y + ' are on the same track in opposite directions, ' + P[c.from].name + ' to ' + P[c.to].name + '.';
  var at = P[c.place].name, does = c.place === c.from ? 'leaves ' : 'reaches ';
  return c.need > Sim.GAP ? y + ' would catch ' + x + ' before ' + at + '.' : y + ' ' + does + at + (c.need === Sim.GAP ? ' in the same minute as ' : ' ' + mins(Sim.GAP - c.need) + ' behind ') + x + '. Trains need ' + Sim.GAP + '.';
}
function recount() {
  S.clashes = Sim.conflicts(list, S.now, S.now + LOOK); bad = {};
  S.clashes.forEach(function (c) { [c.x, c.y].forEach(function (s) { var b = bad[s.id] = bad[s.id] || {}; touches(c, s).forEach(function (f) { b[f] = b[f] || c.key; }); }); });
  if (!S.clashes.some(function (c) { return c.key === S.open; })) S.open = S.clashes.length ? S.clashes[0].key : null;
  redrawRows(); later(drawClashes);
}
/* the ways out are tried for real against every train, so they are worked out after the key press has painted */
var lateJobs = new Set();
function later(f) { if (lateJobs.has(f)) return; lateJobs.add(f); requestAnimationFrame(function () { setTimeout(function () { lateJobs.delete(f); f(); }); }); }
var waysFor = {};
function drawClashes() {
  var ul = $('clashes'), had = document.activeElement && document.activeElement.closest('.sy-clash'), hadKey = had && had.dataset.key, hadWay = document.activeElement && document.activeElement.dataset.way;
  $('clash-n').textContent = S.clashes.length || ''; $('nav-n').textContent = S.clashes.length; $('nav-n').hidden = !S.clashes.length;
  S4.states.set($('clash-states'), S.clashes.length ? 'ready' : 'empty');
  waysFor = {};
  ul.innerHTML = S.clashes.map(function (c, i) {
    var open = c.key === S.open, w = open ? waysFor[c.key] = Sim.ways(list, c, S.now, S.now + LOOK).slice(0, 3) : [];
    return '<li class="sy-clash" data-key="' + c.key + '"><button type="button" class="sy-clash-head" aria-expanded="' + open + '" aria-controls="cb-' + i + '"><span class="sy-clash-time sy-mono">' + hm(c.t) + '</span><span><span class="sy-clash-who sy-mono">' + c.x.id + ' ' + c.y.id + '</span> <span class="sy-clash-in s4-body-small">' + title(c) + '</span></span><span class="sy-clash-in s4-body-small" data-in></span></button>' +
      (open ? '<div class="sy-clash-body" id="cb-' + i + '"><p>' + reason(c) + '</p>' + w.map(function (x, k) {
        var n = x.fresh.length, l = Sim.late(x.s, x.s.e.length - 1);
        return '<div class="sy-way"><button type="button" class="s4-button" ' + (k ? 'data-variant="tonal" data-color="neutral"' : 'data-variant="filled"') + ' data-way="' + k + '">' + x.text + '<kbd class="s4-kbd">' + S4.desktop.format('alt+' + (k + 1)) + '</kbd></button><small class="s4-body-small sy-quiet">' + effect(x) + '</small></div>';
      }).join('') + (w.length ? '' : '<p class="sy-quiet">No single change clears this. Hold both trains in the timetable.</p>') + '<button type="button" class="s4-button" data-variant="text" data-color="neutral" data-size="s" data-see>See It on the Line at ' + hm(c.t) + '</button></div>' : '') + '</li>';
  }).join('');
  countdown(); drawRuler();
  if (hadKey) { var li = ul.querySelector('[data-key="' + hadKey + '"]') || ul.querySelector('.sy-clash'), to = li && (hadWay != null && li.querySelector('[data-way]') || li.querySelector('.sy-clash-head')); if (to) to.focus({ preventScroll: true }); else S4.util.land($('clash-pane')); }
  var sub = S.clashes.length ? S.clashes.length + (S.clashes.length === 1 ? ' conflict' : ' conflicts') : 'Clear for an hour'; if ($('phone-sub').textContent !== sub) $('phone-sub').textContent = sub;
}
function effect(w) {
  var s = w.s, a = Sim.snap(s), n; Sim.put(s, w.next); n = Sim.late(s, s.e.length - 1); var t = s.e[s.e.length - 1].d; Sim.put(s, a);
  return (n > 0 ? s.id + ' ends ' + n + ' min late. ' : s.id + ' ends on time. ') + (w.fresh.length ? 'Starts ' + (w.fresh.length === 1 ? 'one more, ' + hm(w.fresh[0].t) + '.' : w.fresh.length + ' more.') : w.gone > 1 ? 'Clears ' + w.gone + ' at once.' : 'Nothing else moves.');
}
function countdown() { var li = $('clashes').children; for (var i = 0; i < li.length; i++) { var c = S.clashes[i], e = li[i].querySelector('[data-in]'), t = c ? 'in ' + Math.max(0, Math.round(c.t - S.now)) + ' min' : ''; if (e) text(e, t); } }
function openClash(k, focus) { S.open = k; var c = clashOf(k); drawClashes(); redrawRows(); drawWall(); if (c) { pick(c.y.id, 'clash'); if (focus) { var h = $('clashes').querySelector('[data-key="' + k + '"] .sy-clash-head'); if (h) h.focus(); } } }
function clashOf(k) { return S.clashes.filter(function (c) { return c.key === k; })[0]; }
function take(k) {
  var c = clashOf(S.open), w = c && (waysFor[S.open] || [])[k]; if (!w) return;
  var s = w.s, n = S.clashes.length, field = /Platform/.test(w.text) ? 'plat' : null;
  if (S.ahead) look(0);
  change(s, function () { Sim.put(s, w.next); }, w.text.replace(/^Hold/, 'Held').replace(/^Move/, 'Moved').replace(' Min ', ' min ').replace(' to P', ' to p').replace(/platform/, 'Platform'), field);
  ripple(); pick(s.id);
  S4.snackbar({ text: S.undo[S.undo.length - 1].text + '. ' + (S.clashes.length ? S.clashes.length + ' to go' : 'Clear for an hour'), action: 'Undo', onAction: undo });
}
$('clashes').addEventListener('click', function (e) {
  var li = e.target.closest('.sy-clash'); if (!li) return; var way = e.target.closest('[data-way]');
  if (way) { take(+way.dataset.way); return; }
  if (e.target.closest('[data-see]')) { var c = clashOf(li.dataset.key); look(c.t - S.now); pick(c.y.id); if (narrow()) show('line'); return; }
  if (e.target.closest('.sy-clash-head')) openClash(li.dataset.key, true);
});
$('clashes').addEventListener('keydown', function (e) { var h = e.target.closest('.sy-clash-head'); if (!h || !/^Arrow(Up|Down)$/.test(e.key)) return; var all = [].slice.call($('clashes').querySelectorAll('.sy-clash-head')), n = all[all.indexOf(h) + (e.key === 'ArrowDown' ? 1 : -1)]; if (n) { e.preventDefault(); n.focus(); } });

/* ================= the wall ================= */
var svg = $('tracks'), box = { w: 0, h: 0, tall: false }, blocks = [], L = Sim.lanes;
function X(u, v) { return box.tall ? box.cx + v * box.k : u * box.w; }
function Y(u, v) { return box.tall ? u * box.h : box.cy + v * box.k; }
function def(id, pts, cap) { blocks.push({ id: id, pts: pts, el: null, lit: '' }); }
(function () {
  var T4 = L.THROAT, BR = L.BR, LP = L.LOOP;
  function run(l, v, a, b, n) { for (var i = 0; i < n; i++) def(l + '|' + (a + (b - a) * (i + 1) / n).toFixed(4), [[a + (b - a) * i / n, v], [a + (b - a) * (i + 1) / n, v]]); }
  [['E', -0.5], ['W', 0.5]].forEach(function (x) { run(x[0], x[1], 0, 0.165, 3); run(x[0], x[1], 0.165, T4[0], 2); run(x[0], x[1], T4[3], 0.655, 2); run(x[0], x[1], 0.655, 0.795, 3); run(x[0], x[1], 0.795, 1, 4); });
  [1, 2, 3, 4, 5].forEach(function (p) { var v = p - 3; (p <= 3 ? ['E'] : []).concat(p >= 3 ? ['W'] : []).forEach(function (d) { var m = d === 'E' ? -0.5 : 0.5; def('w' + d + p, [[T4[0], m], [T4[1], v]]); def('e' + d + p, [[T4[2], v], [T4[3], m]]); }); def('p' + p, [[T4[1], v], [T4[2], v]]); });
  def('eB1', [[T4[2], -2], [T4[3] + 0.005, BR]]); def('eB2', [[T4[2], -1], [0.54, -3.54]]);
  def('b1', [[T4[3] + 0.005, BR], [LP[0], BR]]); def('bN', [[LP[0], BR], [LP[1], BR - 0.5], [LP[2], BR - 0.5], [LP[3], BR]]); def('bS', [[LP[0], BR], [LP[1], BR + 0.5], [LP[2], BR + 0.5], [LP[3], BR]]); def('b2', [[LP[3], BR], [0.9, BR]]);
  def('y', [[0.575, -0.5], [0.6, 0.5], [0.65, 2.75]]); [0, 1, 2].forEach(function (i) { def('y' + i, i ? [[0.65 - 0.012 * (i ? 0 : 1), 2.75], [0.66 + i * 0.008, 2.75 + i * 0.85], [0.8, 2.75 + i * 0.85]] : [[0.65, 2.75], [0.8, 2.75]]); });
})();
var blockById = {}; blocks.forEach(function (b) { blockById[b.id] = b; });
var mains = { E: [], W: [] }; blocks.forEach(function (b) { var m = /^([EW])\|(.+)$/.exec(b.id); if (m) mains[m[1]].push([+m[2], b, b.pts[0][0]]); });
function blockAt(s, q) {
  var u = q.u, v = q.v, T4 = L.THROAT, d = s.dir;
  if (d === 'N' || d === 'S') { if (u <= T4[2]) return blockById['p' + s.plat]; if (u < T4[3] + 0.005) return blockById.eB1; if (u < L.LOOP[0]) return blockById.b1; if (u < L.LOOP[3]) return blockById['b' + d]; return blockById.b2; }
  if (v > 1 && u > 0.56) return u > 0.652 ? blockById['y' + (parseInt(s.id.slice(2), 10) % 3)] : blockById.y;
  if (u > T4[1] && u < T4[2]) return blockById['p' + s.plat];
  var key = (u >= T4[0] && u <= T4[1] ? 'w' : u >= T4[2] && u <= T4[3] ? 'e' : ''); if (key) return blockById[key + d + s.plat] || blockById['p' + s.plat];
  var m = mains[d]; for (var i = 0; i < m.length; i++) if (u >= m[i][2] && u <= m[i][0]) return m[i][1]; return null;
}
function layout() {
  var r = $('line').getBoundingClientRect(); if (!r.width) return; box.w = r.width; box.h = r.height; box.tall = r.height > r.width * 0.8;
  box.k = box.tall ? Math.min(26, r.width / 15.4) : 22; box.cy = 5.75 * 22; box.cx = r.width * 0.465;
  svg.setAttribute('viewBox', '0 0 ' + box.w + ' ' + box.h);
  var slabs = [1, 2, 3, 4, 5].map(function (p) { var v = p - 3, a = L.THROAT[1], b = L.THROAT[2], x = Math.min(X(a, v), X(b, v)), y = Math.min(Y(a, v), Y(b, v)); return box.tall ? '<rect class="sy-slab" x="' + (x - 10) + '" y="' + y + '" width="20" height="' + (b - a) * box.h + '" rx="6"/>' : '<rect class="sy-slab" x="' + x + '" y="' + (y - 10) + '" width="' + (b - a) * box.w + '" height="20" rx="7"/>'; }).join('');
  function d(pts) { var g = 1.6, n = pts.length, s = pts.map(function (q, i) { return [X(q[0], q[1]), Y(q[0], q[1])]; }); [[0, 1], [n - 1, n - 2]].forEach(function (z) { var a = s[z[0]], b = s[z[1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; s[z[0]] = [a[0] + (b[0] - a[0]) / l * g, a[1] + (b[1] - a[1]) / l * g]; }); return s.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(''); }
  function bump(u, v) { return box.tall ? 'M' + (X(u, v) - 7) + ' ' + Y(u, v) + 'h14' : 'M' + X(u, v) + ' ' + (Y(u, v) - 7) + 'v14'; }
  svg.innerHTML = slabs + blocks.map(function (b) { return '<path d="' + d(b.pts) + '"/>'; }).join('') + [[0.9, L.BR], [0.8, 2.75], [0.8, 3.6], [0.8, 4.45]].map(function (z) { return '<path class="sy-stop" d="' + bump(z[0], z[1]) + '"/>'; }).join('');
  var ps = svg.querySelectorAll('path'); blocks.forEach(function (b, i) { b.el = ps[i]; if (b.lit) b.el.setAttribute('data-lit', b.lit); });
  /* names stand beside the line, clear of every track a train can be on */
  var N = box.tall ? [['TBY', 0, 3.2], ['KEB', 0, 3.2], ['CWR', 0, 3.2], ['MAR', -0.04, 3.2], ['OSD', 0.05, 3.2], ['SLM', 0, 3.2], ['HEX', -0.085, -7], ['FGT', 0.025, -5.4]] : [['TBY', 0, 1.35], ['KEB', 0, 1.35], ['CWR', 0, 2.6], ['MAR', 0.012, 1.05], ['OSD', 0, 1.05], ['SLM', 0, 1.35], ['HEX', 0, -3.05], ['FGT', -0.01, -3.55], ['YRD', 0.05, 3.2]];
  $('marks').innerHTML = N.map(function (m) { var p = P[m[0]], u = p.u + m[1], x = box.tall ? box.cx + m[2] * box.k : Math.max(34, Math.min(box.w - 38, u * box.w)), y = box.tall ? u * box.h - 9 : Y(u, m[2]); return '<span class="s4-label-large' + (m[0] === 'CWR' ? ' s4-emphasized' : '') + '"' + (box.tall || m[0] === 'YRD' ? ' data-at="start"' : '') + ' style="left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px">' + p.name + '</span>'; }).join('') +
    [1, 2, 3, 4, 5].map(function (p) { var u = L.THROAT[1] + 0.012, v = p - 3; return '<span class="sy-pno sy-mono s4-label-medium" style="left:' + (box.tall ? X(0, v) : X(u, v)).toFixed(1) + 'px;top:' + (box.tall ? Y(L.THROAT[2] - 0.014, v) : Y(u, v)).toFixed(1) + 'px">' + p + '</span>'; }).join('');
  drawWall(); drawRuler();
}
var marks = {}, near = [], nearAt = -99;
function drawWall() {
  if (!box.w) return; var t = S.now + S.ahead;
  if (Math.abs(t - nearAt) > 1 || drawWall.v !== S.version) { near = list.filter(function (s) { return s.e[0].a < t + 6 && s.e[s.e.length - 1].d > t - 4; }); nearAt = t; drawWall.v = S.version; }
  var lit = {}, seen = {}, set = [], i;
  for (i = 0; i < near.length; i++) {
    var s = near[i], q = Sim.where(s, t, box.tall); if (!q) continue; seen[s.id] = 1;
    var clash = !!bad[s.id], b = blockAt(s, q), n = Sim.where(s, t + 1.4, box.tall), nb = n && blockAt(s, n);
    if (nb && nb !== b && !lit[nb.id]) lit[nb.id] = 'set'; if (b) lit[b.id] = clash || lit[b.id] === 'clash' ? 'clash' : 'on';
    var m = marks[s.id] || (marks[s.id] = mark(s)), x = X(q.u, q.v), y = Y(q.u, q.v), l = Sim.late(s, q.i);
    if (box.tall) { var out = q.u < 0.29 ? 1 : q.u < 0.335 ? (0.335 - q.u) / 0.045 : q.u < 0.505 ? 0 : q.u < 0.55 ? (q.u - 0.505) / 0.045 : 1; if (s.dir === 'N' || s.dir === 'S') out = q.u > 0.64 && q.u < 0.74 ? 0.35 : 0; x = Math.max(m.wide / 2 + 4, x + (s.dir === 'E' || s.dir === 'N' ? -1 : 1) * out * (m.wide / 2 + 2)); }
    /* two trains in one place is the thing to see: the second steps aside so both numbers can be read */
    for (var g = 0; g < set.length; g++) if (Math.abs(set[g][0] - x) < (set[g][2] + m.wide) / 2 && Math.abs(set[g][1] - y) < 16) { y = set[g][1] + (s.dir === 'E' || s.dir === 'N' ? -19 : 19); break; }
    set.push([x, y, m.wide]);
    var tf = 'translate(' + (x - m.wide / 2).toFixed(1) + 'px,' + (y - 9).toFixed(1) + 'px)'; if (m.tf !== tf) m.el.style.transform = m.tf = tf; m.x = x; m.y = y;
    var k = l >= 3 ? '+' + l : '', sig = k + clash + (S.sel === s.id);
    if (m.sig !== sig) { m.sig = sig; m.el.innerHTML = s.id + (k ? '<span>' + k + '</span>' : ''); flag(m.el, 'data-late', l >= 3); flag(m.el, 'data-clash', clash); m.el.setAttribute('aria-pressed', S.sel === s.id); m.el.setAttribute('aria-label', s.id + ', ' + Sim.KINDS[s.kind].word + ' to ' + ends(s) + (l > 0 ? ', ' + mins(l) + ' late' : ', on time') + (clash ? ', in conflict' : '')); m.wide = m.el.offsetWidth; }
  }
  for (var id in marks) if (!seen[id]) { if (document.activeElement === marks[id].el) S4.util.release(marks[id].el, $('line')); marks[id].el.remove(); delete marks[id]; }
  for (i = 0; i < blocks.length; i++) { var v = lit[blocks[i].id] || ''; if (blocks[i].lit !== v) { blocks[i].lit = v; if (v) blocks[i].el.setAttribute('data-lit', v); else blocks[i].el.removeAttribute('data-lit'); } }
  drawPins();
}
function mark(s) { var el = document.createElement('button'); el.type = 'button'; el.className = 'sy-train'; el.dataset.id = s.id; el.dataset.kind = s.kind; el.tabIndex = -1; $('trains').appendChild(el); return { el: el, wide: 44 }; }
var pinSig = '';
function drawPins() {   /* where the next conflicts will happen, on the track itself */
  var sig = S.version + '|' + S.clashes.map(function (c) { return c.key; }).join() + S.open + box.w + (S.ahead ? 1 : 0); if (sig === pinSig) return; pinSig = sig; var used = [];
  $('pins').innerHTML = S.ahead ? '' : S.clashes.slice(0, 6).map(function (c) {
    if (!box.tall && box.w < 760 && c.key !== S.open) return '';   /* a narrow window has room for one; the rest are on the ruler */
    var q = Sim.where(c.y, c.t, box.tall) || Sim.where(c.x, c.t, box.tall); if (!q) return ''; var up = c.y.dir === 'E' || c.y.dir === 'N', x = X(q.u, q.v), y = Y(q.u, q.v);
    var br = c.y.dir === 'N' || c.y.dir === 'S', dx = q.u > 0.88 ? -72 : 64, dy = 0;
    if (box.tall) { x = br && c.type !== 'platform' ? 36 : box.cx + 3.2 * box.k + 28; y = br && c.type !== 'platform' ? 0.77 * box.h : y + (c.type === 'platform' ? 8 : q.u > 0.9 ? -54 : 21); dx = 0; dy = q.u > 0.9 ? -21 : 21; }
    else if (c.type === 'platform') { x = X(0.478, 0); dx = 62; }                      /* in the platform, behind the train */
    else if (br) { y = Y(0, -2.72); x += 62; }                                         /* beside the names, off every track */
    else if (up) { y -= 21; } else { y = Y(0, 1.72); x += dx; }
    if (!box.tall) x = Math.max(34, Math.min(box.w - 34, x));
    while (used.some(function (z) { return Math.abs(z[0] - x) < 60 && Math.abs(z[1] - y) < 20; })) { x += dx; y += dy; } used.push([x, y]);
    return '<button type="button" class="sy-pin" data-key="' + c.key + '" aria-pressed="' + (c.key === S.open) + '" aria-label="Conflict at ' + hm(c.t) + ', ' + c.x.id + ' and ' + c.y.id + '" style="transform:translate(' + (x - 28).toFixed(0) + 'px,' + (y - 9).toFixed(0) + 'px)"><span class="s4-icon" data-icon="warning"></span>' + hm(c.t) + '</button>';
  }).join('');
}
$('pins').addEventListener('click', function (e) { var b = e.target.closest('.sy-pin'); if (!b) return; if (narrow()) show('clashes'); openClash(b.dataset.key, true); });
$('trains').addEventListener('click', function (e) { var b = e.target.closest('.sy-train'); if (!b) return; pick(b.dataset.id); if (narrow()) showTrain(); });
$('line').tabIndex = 0;
$('line').addEventListener('keydown', function (e) {
  var all = Object.keys(marks).map(function (k) { return marks[k]; }).sort(function (a, b) { return box.tall ? a.y - b.y : a.x - b.x; }); if (!all.length) return;
  var a = all.findIndex(function (m) { return m.el === document.activeElement; }), d = /^Arrow(Right|Down)$/.test(e.key) ? 1 : /^Arrow(Left|Up)$/.test(e.key) ? -1 : 0;
  if (!d) return; e.preventDefault(); var n = all[a < 0 ? (d > 0 ? 0 : all.length - 1) : Math.max(0, Math.min(all.length - 1, a + d))]; n.el.focus(); pick(n.el.dataset.id);
});

/* ---------- looking ahead ---------- */
var ahead = $('ahead');
function look(m) {
  S.ahead = Math.max(0, Math.min(LOOK, Math.round(m * 2) / 2)); if (+ahead.value !== S.ahead) { ahead.value = S.ahead; ahead.dispatchEvent(new Event('input', { bubbles: true })); }
  if (!S.ahead && document.activeElement === $('live-btn')) S4.util.release($('live-btn'), $('line'));
  ahead.setAttribute('aria-valuetext', S.ahead ? hm(S.now + S.ahead) + ', ' + Math.round(S.ahead) + ' minutes ahead' : 'Live'); $('live-btn').hidden = !S.ahead; S.wallNote = ''; drawClock(); drawWall();
}
ahead.addEventListener('input', function () { if (+ahead.value !== S.ahead) look(+ahead.value); });
function drawRuler() {
  var from = Math.ceil(S.now / 10) * 10, h = '', w = $('ticks').clientWidth || 1, step = w < 500 ? 20 : 10; from = Math.ceil(S.now / step) * step;
  for (var t = from; t < S.now + LOOK; t += step) h += '<span class="s4-label-small sy-mono" style="left:' + ((t - S.now) / LOOK * 100).toFixed(2) + '%">' + hm(t) + '</span>';
  $('ticks').innerHTML = h;
  $('ruler-pins').innerHTML = S.clashes.map(function (c) { return '<i' + (c.key === S.open ? ' data-open' : '') + ' style="left:' + ((c.t - S.now) / LOOK * 100).toFixed(2) + '%"></i>'; }).join('');
}
function drawClock() {
  var t = S.now + S.ahead, x = Sim.hms(t), c = $('clock'); if (!c.firstChild) c.innerHTML = '-<span>-</span>'; text(c, x.slice(0, 5)); text(c.lastChild, x.slice(5));
  var n = Object.keys(marks).length, w = S.ahead ? Math.round(S.ahead) + ' min ahead of now' : n + ' trains on the line'; if (S.wallNote !== w) { S.wallNote = w; text($('wall-note'), w); }
  text($('phone-clock'), x.slice(0, 5));
}

/* ================= one train ================= */
function select(id) {
  if (S.sel === id) return; var old = S.sel; S.sel = id; if (old) T.pick(old, false); T.pick(id, true); settle();
}
/* the grid paints first; the inspector and the wall follow once the key has settled, so a held arrow stays with the finger */
var settling = 0;
function settle() { clearTimeout(settling); settling = setTimeout(function () { drawTrain(); drawMarks(); }, 60); }
function drawMarks() { for (var k in marks) { var m = marks[k], on = k === S.sel; if ((m.el.getAttribute('aria-pressed') === 'true') !== on) { m.el.setAttribute('aria-pressed', on); m.sig = ''; } } }
function pick(id, from) {
  select(id);
  if (from !== 'grid') { cur.id = id; var n = T.find('r' + id); if (n >= 0) { T.current = n; T.reveal(n); T.roving(); T.pick(id, true); } }
  describe();
}
var CALL = '<li><i></i><span data-n></span><s class="sy-mono" data-p></s><b class="sy-mono" data-t></b></li>';
$('calls').innerHTML = CALL.repeat(6);
var calls = [].slice.call($('calls').children).map(function (li) { return { li: li, n: li.querySelector('[data-n]'), p: li.querySelector('[data-p]'), t: li.querySelector('[data-t]') }; });

function drawTrain() { later(drawGraph);   /* the same few elements every time, only their words change: it keeps up with a held arrow key */
  var s = byId[S.sel]; if (!s) return; var i, nx = nextStop(s), l = lateNow(s), st = $('train-status'), clash = !!bad[s.id];
  var off = l !== 0 || s.plat !== s.planPlat; if ($('to-plan').disabled === off) $('to-plan').disabled = !off;
  text($('train-id'), s.id); text($('train-route'), begins(s) + ' to ' + ends(s)); text($('train-made'), Sim.KINDS[s.kind].word + ', ' + s.cars + (s.kind === 'freight' ? ' wagons, ' : ' cars, ') + s.unit + ', ' + s.driver + ' driving');
  text(st, clash ? 'In Conflict' : nx < 0 ? 'Arrived' : l > 0 ? l + ' Min Late' : 'On Time'); st.dataset.tone = clash ? 'error' : l >= 3 && nx >= 0 ? 'warning' : ''; if (!st.dataset.tone) st.removeAttribute('data-tone');
  for (i = 0; i < calls.length; i++) { var c = calls[i], x = s.stops[i]; c.li.hidden = !x; c.li.style.display = x ? '' : 'none'; if (!x) continue; var e = s.e[i].d, p = x.d; text(c.n, P[x.p].name + (x.p === 'CWR' ? ', Platform ' + s.plat : '')); text(c.p, e !== p ? hm(p) : ''); text(c.t, hm(e)); flag(c.li, 'data-past', e <= S.now); flag(c.li, 'data-next', i === nx); }
  var can = nx >= 0 && nx < s.stops.length - 1; text($('hold-h'), can ? 'Hold at ' + P[s.stops[nx].p].name : 'Hold'); drawRound(s, nx < 0 ? s.stops.length - 1 : nx); $('holds').querySelectorAll('[data-hold]').forEach(function (b) { if (b.disabled === can) b.disabled = !can; });
  var pb = $('plats').querySelectorAll(':scope > .s4-button'); for (i = 0; i < 5; i++) { var off = Sim.REACH[s.dir].indexOf(i + 1) < 0; if (pb[i].disabled !== off) pb[i].disabled = off; }
  if (S4.buttonGroup.value($('plats')) !== String(s.plat)) S4.buttonGroup.set($('plats'), String(s.plat));
}
var roundEls = [].slice.call(document.querySelectorAll('.sy-near')).map(function (b) { return { b: b, id: b.querySelector('b'), gap: b.querySelector('.sy-near-gap') }; });
function drawRound(s, i) {   /* the trains either side of this one, on its own track at its next place */
  var p = s.stops[i].p, t = s.e[i].d, best = [null, null], gap = [999, 999];
  for (var k = Math.max(0, s.n0 - 40), n = Math.min(list.length, s.n0 + 40); k < n; k++) { var o = list[k], j; if (o === s || o.dir !== s.dir || (j = Sim.at(o, p)) < 0) continue; var d = o.e[j].d - t, w = d <= 0 ? 0 : 1; d = Math.abs(d); if (d < gap[w]) { gap[w] = d; best[w] = o; } }
  text($('round-h'), 'Same Way at ' + P[p].name);
  roundEls.forEach(function (r, w) { var o = best[w], far = !o || gap[w] > 90; r.b.dataset.id = far ? '' : o.id; if (r.b.disabled !== far) r.b.disabled = far; text(r.id, far ? 'None' : o.id); text(r.gap, far ? '' : gap[w] < 0.5 ? 'Same minute' : mins(Math.round(gap[w]))); });
}
/* a line for every train on the same route: where two cross in the wrong place, there is the conflict */
function drawGraph() {
  var box = $('graph'), r = box.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height), s = byId[S.sel]; if (!w || !s) return;
  var br = s.dir === 'N' || s.dir === 'S', places = br ? ['CWR', 'HEX', 'FGT'] : ['TBY', 'KEB', 'CWR', 'MAR', 'OSD', 'SLM'], L0 = 36, H = h - 20, from = Math.max(s.e[0].d - 8, Math.min(S.now, s.e[s.e.length - 1].d - 30)), to = from + 60;
  var u0 = P[places[0]].u, u1 = P[places[places.length - 1]].u; function y(p) { return 6 + (P[p === 'YRD' ? 'MAR' : p].u - u0) / (u1 - u0) * (H - 12); } function x(t) { return L0 + (t - from) / (to - from) * (w - L0); }
  var other = {}; S.clashes.forEach(function (c) { if (c.x === s) other[c.y.id] = 1; if (c.y === s) other[c.x.id] = 1; });
  function line(o, k) { var d = ''; o.stops.forEach(function (q, i) { if (br && places.indexOf(q.p) < 0) return; d += (d ? 'L' : 'M') + x(o.e[i].a).toFixed(1) + ' ' + y(q.p).toFixed(1) + 'L' + x(o.e[i].d).toFixed(1) + ' ' + y(q.p).toFixed(1); }); return '<path data-k="' + k + '" d="' + d + '"/>'; }
  var back = '', front = ''; list.forEach(function (o) { if (o === s || (o.dir === 'N' || o.dir === 'S') !== br || o.e[0].a > to || o.e[o.e.length - 1].d < from) return; if (other[o.id]) front += line(o, 'clash'); else back += line(o, ''); });
  box.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
  box.innerHTML = '<clipPath id="gc"><rect x="' + L0 + '" y="0" width="' + (w - L0) + '" height="' + H + '"/></clipPath><g clip-path="url(#gc)">' + places.map(function (p) { return '<path data-k="place" d="M' + L0 + ' ' + y(p).toFixed(1) + 'H' + w + '"/>'; }).join('') + back + front + line(s, 'this') + '</g>';
  var m = places.map(function (p) { return '<span data-k="place" class="s4-label-small" style="top:' + y(p).toFixed(1) + 'px">' + p + '</span>'; }).join(''); for (var t = Math.ceil((from + 3) / 15) * 15; t < to - 3; t += 15) m += '<span data-k="time" class="s4-label-small sy-mono" style="left:' + x(t).toFixed(1) + 'px">' + hm(t) + '</span>';
  $('graph-marks').innerHTML = m;
}
function hold(n) { var s = byId[S.sel], i = s ? nextStop(s) : -1; if (i < 0 || i >= s.stops.length - 1) return; var f = COLS.filter(function (c) { return c.p === s.stops[i].p && c.f !== 'CWa'; })[0].f; change(s, function () { Sim.push(s, i, n, 'd'); }, 'Held ' + s.id + ' ' + n + ' min at ' + P[s.stops[i].p].name, f); S4.snackbar({ text: S.undo[S.undo.length - 1].text, action: 'Undo', onAction: undo }); }
$('holds').addEventListener('click', function (e) { var b = e.target.closest('[data-hold]'); if (b) hold(+b.dataset.hold); });
$('round').addEventListener('click', function (e) { var b = e.target.closest('[data-near]'); if (b && b.dataset.id) pick(b.dataset.id); });
$('to-plan').addEventListener('click', function () { cur.id = S.sel; plan(); });
$('plats').addEventListener('s4-change', function (e) { var s = byId[S.sel], no = setPlat(s, +e.detail.value); if (no) { S4.buttonGroup.set($('plats'), String(s.plat)); S4.snackbar(no); say(no, true); } });

/* ================= the log ================= */
function note(kind, textIn, id) { S.log.push({ t: S.now, kind: kind, text: textIn, id: id }); later(drawLog); }
function lineOf(l) { return l.kind === 'delay' ? l.id + ' lost ' + l.by + ' min. ' + l.text + '.' : l.text + '.'; }
function drawLog() {
  var all = S.log, ol = $('log'), n = all.length;
  if (drawLog.n == null) { ol.innerHTML = all.slice().reverse().map(row).join(''); } else for (var i = drawLog.n; i < n; i++) ol.insertAdjacentHTML('afterbegin', row(all[i]));
  drawLog.n = n; text($('sb-last'), n ? hm(all[n - 1].t) + '  ' + lineOf(all[n - 1]) : '');
  function row(l) { return '<li class="s4-body-medium" data-kind="' + l.kind + '"><time class="sy-mono">' + hm(l.t) + '</time><span>' + esc(lineOf(l)) + '</span></li>'; }
}
function handover() {
  var mine = S.log.filter(function (l) { return l.kind === 'you'; }), t = 'Coldwater Area, handover at ' + hm(S.now) + '\n\n' + (S.clashes.length ? 'Still to sort out:\n' + S.clashes.map(function (c) { return '  ' + hm(c.t) + '  ' + title(c) + ': ' + reason(c); }).join('\n') : 'No conflicts in the next hour.') +
    '\n\nRunning late:\n' + (list.filter(function (s) { return onLine(s) && lateNow(s) >= 3; }).map(function (s) { return '  ' + s.id + ' to ' + ends(s) + ', ' + lateNow(s) + ' min'; }).join('\n') || '  Nothing over 3 minutes.') + '\n\nDone this shift:\n' + (mine.map(function (l) { return '  ' + hm(l.t) + '  ' + l.text; }).join('\n') || '  Nothing yet.');
  S4.util.copy(t, { done: 'Handover note copied', fail: 'Couldn’t copy the handover note' });
}

/* ================= finding ================= */
var FILTER = { clash: function (r) { return !!bad[r.id]; }, late: function (r) { return r.late >= 3 && r.s.e[r.s.e.length - 1].d > S.now; }, line: function (r) { return onLine(r.s); }, branch: function (r) { return r.s.kind === 'branch'; }, freight: function (r) { return r.s.kind === 'freight'; } };
var filterBy = null;
function setFilter(v) { filterBy = v || null; T.filter(filterBy ? FILTER[filterBy] : null); if (!filterBy) { atNow(); } else wrap.scrollTop = 0; T.paint(); redrawRows(); }
$('chips').addEventListener('click', function () { setTimeout(function () { var b = $('chips').querySelector('[aria-pressed="true"]'), v = b ? b.value : null; if (v !== filterBy) setFilter(v); }); });
$('find').addEventListener('input', function () { T.search(this.value, ['id', 'to']); if (!this.value) atNow(); else if (T.items.length) { T.offsets(); wrap.scrollTop = T.offs[toCome()]; T.paint(); } });
$('find').addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === 'ArrowDown') && T.items.length) { e.preventDefault(); goto(toCome(), cur.c); } });
$('clear-find').addEventListener('click', function () { $('find').value = ''; $('find').dispatchEvent(new Event('input', { bubbles: true })); $('chips').querySelectorAll('[aria-pressed="true"]').forEach(function (b) { b.click(); }); setTimeout(function () { goto(curIndex(), cur.c); }, 30); });

/* ================= the phone: one thing at a time ================= */
/* beside each other when there is room; one behind a tab when there is not */
var side = '';
function sides() {
  var w = app.clientWidth, v = w >= 1500 ? 'both' : w >= 840 ? 'tabs' : 'phone'; if (v === side) return; side = v;
  var log = v === 'tabs' && $('tab-log').getAttribute('aria-selected') === 'true';
  $('train-pane').hidden = v === 'tabs' && log; $('log-pane').hidden = v === 'tabs' && !log; later(drawGraph);
  var C = S4.tableColumns(tableEl), to = C.cols.filter(function (c) { return c.field === 'to'; })[0]; to.width = v === 'phone' ? 92 : 132; C.layout();
}
function narrow() { return app.clientWidth < 840; }
var NAMES = { line: 'Switchyard', clashes: 'Conflicts', trains: 'Timetable', log: 'Log', train: 'Train' };
function show(v, back) {
  if (v !== 'train') app.dataset.home = v; app.dataset.show = v; $('phone-back').hidden = v !== 'train'; $('phone-title').textContent = NAMES[v];
  $('nav').querySelectorAll('.s4-nav-item').forEach(function (b) { if (b.value === (app.dataset.home || 'line')) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (v === 'line') layout(); if (v === 'trains') { T.viewport = 0; if (back) T.reveal(T.current); else atNow(); T.paint(); }
  document.querySelector('.s4-app-body').scrollTop = 0;
}
function showTrain() { if (app.dataset.show === 'train') return; history.pushState({ train: 1 }, ''); show('train'); S4.util.land($('train-pane')); }
$('nav').addEventListener('click', function (e) { var b = e.target.closest('.s4-nav-item'); if (b) show(b.value); });
$('phone-back').addEventListener('click', function () { history.back(); });
window.addEventListener('popstate', function () { if (app.dataset.show === 'train') show(app.dataset.home || 'line', true); });

/* ================= everything the window can do, once ================= */
S4.commands.add([
  { id: 'file.handover', label: 'Copy Handover Note', group: 'Shift', icon: 'copy', shortcut: 'mod+shift+c', keywords: 'export report', run: handover },
  { id: 'edit.undo', label: 'Undo', group: 'Edit', icon: 'undo', shortcut: 'mod+z', enabled: function () { return !!S.undo.length; }, run: undo },
  { id: 'edit.redo', label: 'Redo', group: 'Edit', icon: 'redo', shortcut: 'mod+shift+z', enabled: function () { return !!S.redo.length; }, run: redo },
  { id: 'edit.cell', label: 'Change This Cell', group: 'Edit', icon: 'edit', shortcut: 'f2', enabled: function () { return !!cur.id; }, run: function () { goto(curIndex(), cur.c); startEdit(); } },
  { id: 'edit.plan', label: 'Back to Plan', group: 'Edit', enabled: function () { return !!S.sel; }, run: function () { cur.id = S.sel; plan(); } },
  { id: 'train.find', label: 'Find a Train', group: 'Train', icon: 'search', shortcut: 'mod+f', keywords: 'search number', run: function () { if (narrow()) show('trains'); $('find').focus(); $('find').select(); } },
  { id: 'train.next', label: 'Next Conflict', group: 'Train', icon: 'warning', shortcut: 'c', enabled: function () { return !!S.clashes.length; }, run: function () { if (narrow()) show('clashes'); var i = S.clashes.findIndex(function (c) { return c.key === S.open; }), here = document.activeElement.closest('.sy-clash'); openClash(S.clashes[here ? (i + 1) % S.clashes.length : Math.max(0, i)].key, true); } },
  { id: 'train.way1', label: 'Take the First Way Out', group: 'Train', icon: 'check', shortcut: 'alt+1', enabled: function () { return !!S.clashes.length; }, run: function () { take(0); } },
  { id: 'train.way2', label: 'Take the Second Way Out', group: 'Train', shortcut: 'alt+2', enabled: function () { return !!S.clashes.length; }, run: function () { take(1); } },
  { id: 'train.way3', label: 'Take the Third Way Out', group: 'Train', shortcut: 'alt+3', enabled: function () { return !!S.clashes.length; }, run: function () { take(2); } },
  { id: 'train.hold1', label: 'Hold 1 Min', group: 'Train', shortcut: 'h', enabled: function () { return !!S.sel; }, run: function () { hold(1); } },
  { id: 'train.hold5', label: 'Hold 5 Min', group: 'Train', shortcut: 'shift+h', enabled: function () { return !!S.sel; }, run: function () { hold(5); } },
  { id: 'view.grid', label: 'Go to the Timetable', group: 'View', icon: 'table', shortcut: 't', run: function () { if (narrow()) show('trains'); goto(curIndex(), cur.c); } },
  { id: 'view.now', label: 'Timetable from Now', group: 'View', icon: 'schedule', shortcut: 'n', run: function () { if (narrow()) show('trains'); goto(atNow(), cur.c); } },
  { id: 'view.ahead', label: 'Look 5 Min Further Ahead', group: 'View', icon: 'forward', shortcut: '.', run: function () { look(S.ahead + 5); } },
  { id: 'view.behind', label: 'Look 5 Min Less Ahead', group: 'View', icon: 'back', shortcut: ',', enabled: function () { return S.ahead > 0; }, run: function () { look(S.ahead - 5); } },
  { id: 'view.live', label: 'Back to Live', group: 'View', shortcut: 'l', enabled: function () { return S.ahead > 0; }, run: function () { look(0); } },
  { id: 'view.dark', label: 'Dark', group: 'View', type: 'check', icon: 'dark-mode', palette: false, checked: dark, run: function () { S4.theme({ mode: dark() ? 'light' : 'dark' }); } },
  { id: 'view.keys', label: 'Key Press Timing', group: 'View', type: 'check', paletteLabel: function () { return timing ? 'Hide Key Press Timing' : 'Show Key Press Timing'; }, checked: function () { return timing; }, run: function () { timing = !timing; $('sb-key').hidden = !timing; } }
].concat(SPEEDS.map(function (n) { return { id: 'speed.' + n, label: n === 1 ? 'Real Time' : 'Practice at ' + n + '×', group: 'Shift', type: 'radio', radio: 'speed', paletteLabel: n === 1 ? 'Run in Real Time' : 'Practice at ' + n + '×', checked: function () { return S.speed === n; }, run: function () { base = { sim: clock(), real: performance.now() }; S.speed = n; drawSpeed(); } }; })));
/* every train by name in the palette, as long as it is still to come */
S4.commands.add(list.map(function (s) { return { id: 'go.' + s.id, label: s.id + ' to ' + ends(s), group: 'Trains', keywords: Sim.KINDS[s.kind].word, enabled: function () { return s.e[s.e.length - 1].d > S.now; }, run: function () { if (narrow()) { pick(s.id); showTrain(); } else { var n = T.find('r' + s.id); if (n < 0) { $('clear-find').click(); n = T.find('r' + s.id); } goto(n, cur.c.edits && (cur.c.f === 'plat' || colStop(s, cur.c) >= 0) ? cur.c : COL.plat); } } }; }));
S4.commands.menu('app', [
  { label: 'Shift', items: ['file.handover', '-', 'speed.1', 'speed.10', 'speed.60'] }, { label: 'Edit', items: ['edit.undo', 'edit.redo', '-', 'edit.cell', 'edit.plan'] },
  { label: 'Train', items: ['train.find', '-', 'train.next', 'train.way1', 'train.way2', 'train.way3', '-', 'train.hold1', 'train.hold5'] },
  { label: 'View', items: ['view.grid', 'view.now', '-', 'view.ahead', 'view.behind', 'view.live', '-', 'view.dark', 'view.keys'] }]);
S4.commands.menu('speed-menu', ['speed.1', 'speed.10', 'speed.60']);
function dark() { var m = document.documentElement.dataset.theme; return m ? m === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; }
function drawSpeed() { text($('sb-speed'), S.speed === 1 ? 'Real Time' : 'Practice ' + S.speed + '×'); }
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.ahead && !e.defaultPrevented && !document.querySelector('dialog[open], .s4-menu:popover-open')) look(0); });

/* ================= how it feels: a key press to the paint after it ================= */
var timing = false, took = []; window.switchyardKeys = took;
window.addEventListener('keydown', function (e) { if (!wrap.contains(e.target)) return; var t0 = e.timeStamp; requestAnimationFrame(function () { var ch = new MessageChannel(); ch.port1.onmessage = function () { took.push(performance.now() - t0); if (timing) { var l = took.slice(-20).sort(function (a, b) { return a - b; }); text($('sb-key'), 'Key to paint ' + Math.round(l[l.length >> 1]) + ' ms'); } }; ch.port2.postMessage(0); }); }, true);

/* ================= time ================= */
var lastMin = -1, lastSec = -1;
function trouble() {   /* the railway goes on: now and then a train loses a minute or two */
  if (S.now < S.nextTrouble) return; S.nextTrouble = S.now + 3 + day.rand() * 5;
  var on = list.filter(function (s) { var i = nextStop(s); return i > 0 && i < s.stops.length - 1 && s.e[i].a < S.now + 4; }); if (!on.length) return;
  var s = on[Math.floor(day.rand() * on.length)], i = nextStop(s), by = 1 + Math.floor(day.rand() * 2); Sim.push(s, i, by, 'd'); S.log.push({ t: S.now, kind: 'delay', id: s.id, by: by, text: Sim.WHY[Math.floor(day.rand() * Sim.WHY.length)] + ' at ' + P[s.stops[i].p].name }); drawLog(); S.version++; if (!editing || cur.id !== s.id) T.update(s.id, rowOf(s), true);
}
function signals(gone) {   /* a conflict nobody settled: the signals hold the second train, as they would */
  gone.forEach(function (c) { var s = c.y, i = nextStop(s); if (i < 0 || !Sim.clash(c.x, c.y)) return; Sim.push(s, i, c.need, 'd'); note('held', 'Signals held ' + s.id + ' for ' + c.need + ' min behind ' + c.x.id); S.version++; if (!editing || cur.id !== s.id) T.update(s.id, rowOf(s), true); });
}
function tick() {
  S.now = clock(); var sec = Math.floor(S.now * 60), min = Math.floor(S.now);
  if (sec !== lastSec) { lastSec = sec; drawClock(); }
  if (min !== lastMin && !editing) {
    lastMin = min; trouble(); signals(S.clashes.filter(function (c) { return c.t <= S.now; }));
    list.forEach(function (s) { if (s.e[0].a < S.now + 2 && s.e[s.e.length - 1].d > S.now - 3) { var l = s.row.late; if (lateNow(s) !== l) T.update(s.id, rowOf(s), true); } });
    var keys = S.clashes.map(function (c) { return c.key; }).join(); S.clashes = Sim.conflicts(list, S.now, S.now + LOOK);
    if (keys !== S.clashes.map(function (c) { return c.key; }).join()) recount(); else { redrawRows(); countdown(); drawRuler(); }
    drawTrain(); if (told && $('entry-say').textContent === told) describe(); var left = Math.max(0, SHIFT_END - min); text($('sb-shift'), 'Shift ends 22:00, ' + (left >= 60 ? Math.floor(left / 60) + ' h ' : '') + left % 60 + ' min left');
  }
  drawWall();
}
/* real time moves a train a pixel a second: ten drawings a second are smooth, and cost nothing over ten hours */
function run() { if (!document.hidden) tick(); if (S.speed === 1) setTimeout(run, 100); else requestAnimationFrame(run); }

S4.ready.then(function () {
  recount(); drawClashes(); drawLog(); drawSpeed(); layout(); atNow();
  var first = S.clashes[0]; cur.c = COL.CWd; pick(first ? first.y.id : list[0].id); atNow(); T.reveal(T.current);
  $('k-palette').textContent = S4.desktop.format('mod+k'); S4.commands.refresh();
  new ResizeObserver(layout).observe($('line')); new ResizeObserver(sides).observe(app); run();
});
/* asked for by the tests: where things stand, and a way to jump the clock */
window.switchyard = { S: S, look: look, take: take, goto: goto, T: T, cur: cur, COL: COL, byId: byId };
})();
