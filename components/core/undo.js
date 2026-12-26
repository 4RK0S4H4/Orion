/* Orion runtime core, part three: one history of what was done (decision 0146). In the core pack and the full bundle, not the site's.
   The app and Orion's own parts write to the same history: a data table's edits, pastes and fills, a card or a row that was moved,
   every snackbar that offers Undo. mod+Z takes the last one back, mod+Shift+Z (and Ctrl+Y) does it again.
     <html data-undo>                      Orion's own parts write to it and the keys work. A table with data-cells turns it on by itself,
                                           and so does the first S4.undo.add(): a page that asks for none of these is as it was.
     S4.undo.add({ label: 'Order archived', undo: fn, redo: fn, el: element })  -> the step. label says what was done; el is where (a step
                                           made in a dialog is only taken back while that dialog is the one in front)
     S4.undo()                             takes the last step back; S4.undo(step) that one. false when there is nothing to take back
     S4.undo.redo()                        does it again. A step without a redo is gone once it is taken back, and so are the ones after it
     S4.undo.can, S4.undo.canRedo          the words of the step each would act on, or '' (for a menu's enabled())
     S4.undo.clear()                       forgets everything (another file was opened)
   undo and redo may return a promise: the next key press waits for it. One that throws or rejects says so and the step stays.
   Event on document: s4-undo { type: 'add' | 'undo' | 'redo' | 'clear', step }.
   The keys never act in a text field (its own undo is the browser's), nor when the app has its own mod+Z (a command or a
   data-shortcut, which the desktop pack runs): that one runs, and calls S4.undo(). */
(function () {
  'use strict';
  var S4 = window.S4, root = document.documentElement, done = [], undone = [], busy = null, on = false, acting = false, same = null, MAX = 200;
  if (!S4 || S4.undo) return;
  function drop(list, x) { var i = list.indexOf(x); if (i >= 0) list.splice(i, 1); return i >= 0; }
  function words(list) { var s = list[list.length - 1]; return s ? s.label : ''; }
  var was = '', W = S4.util.words();
  function tell(type, step) {
    S4.util.emit(document, 's4-undo', { type: type, step: step });
    var now = !done.length + '|' + !undone.length;
    if (now !== was) { was = now; if (S4.commands) S4.commands.refresh(); }   /* Undo and Redo in a menu: on or off */
  }
  function act(back, step) {
    if (busy) { busy.then(function () { act(back, step); }); return true; }
    var from = back ? done : undone, to = back ? undone : done, s = step || from[from.length - 1];
    if (!s || !drop(from, s)) { S4.util.say(W(back ? 'Nothing to undo' : 'Nothing to redo')); return false; }
    var ok = function () {
      busy = null;
      if (s.redo) to.push(s); else undone.length = 0;
      S4.util.say(W(back ? 'Undone: {name}' : 'Done again: {name}', { name: s.label })); tell(back ? 'undo' : 'redo', s);
    }, no = function (e) { busy = null; from.push(s); console.error(e); S4.snackbar(W(back ? 'Couldn’t undo: {name}' : 'Couldn’t redo: {name}', { name: s.label })); };
    acting = true;   /* what a step's own undo() sets off (a move, an edit, a snackbar) is not a new step */
    try { var r = (back ? s.undo : s.redo)(); acting = false; if (r && r.then) busy = r.then(ok, no); else ok(); } catch (e) { acting = false; no(e); }
    return true;
  }
  var undo = S4.undo = function (step) { return act(true, step); };
  undo.redo = function () { return act(false); };
  undo.add = function (s) {
    if (acting) return s;
    on = true; done.push(s); undone.length = 0; if (done.length > MAX) done.shift();
    if (!s.label) s.label = W('Change');
    tell('add', s); return s;
  };
  /* Orion's own parts: written only while the page keeps a history, and told inside it: a snackbar the app makes when it hears of the
     change ("Card moved", Undo) is that same step, never a second one */
  undo.note = function (s, told) {
    var step = same || (undo.on && !acting ? undo.add(s) : null), before = same;
    if (told) { same = step; try { told(); } finally { same = before; } }
    return step;
  };
  undo.clear = function () { done.length = undone.length = 0; tell('clear'); };
  undo.holds = function (s) { return done.indexOf(s) >= 0; };
  Object.defineProperties(undo, {
    on: { get: function () { return on || root.hasAttribute('data-undo'); }, set: function (v) { on = !!v; } },
    can: { get: function () { return words(done); } },
    canRedo: { get: function () { return words(undone); } }
  });
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey || !(e.ctrlKey || e.metaKey) || !undo.on) return;
    var k = e.key.toLowerCase(), back = k === 'z' && !e.shiftKey;
    if (k !== 'z' && (k !== 'y' || e.shiftKey || e.metaKey)) return;
    if (S4.util.typable(document.activeElement)) return;
    var keys = 'mod+' + (e.shiftKey ? 'shift+' : '') + k;
    if (S4.desktop && (document.querySelector('[data-shortcut="' + keys + '" i]') || (S4.commands && S4.commands.list().some(function (c) { return String(c.shortcut).toLowerCase() === keys; })))) return;
    e.preventDefault();   /* else the browser undoes the last typing of a field nobody is in */
    var s = (back ? done : undone).slice(-1)[0], open = Array.prototype.filter.call(document.querySelectorAll('dialog:modal'), function (d) { return !d._s4closing; }), top = open[open.length - 1];
    if (s && top && !(s.el && top.contains(s.el))) return;
    act(back);
  });
})();
