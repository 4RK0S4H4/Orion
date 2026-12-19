/* Steady: habits kept in localStorage under one key, written after each change */
(function () {
  var KEY = 'steady-data';
  var DAY = 864e5;
  var today = new Date(); today.setHours(0, 0, 0, 0);
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  var TODAY = iso(today);
  function load() {
    try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && Array.isArray(d.habits)) return d; } catch (e) { throw e; }
    var seed = { habits: [
      { id: 'h1', name: 'Drink Water', often: 'daily', done: [] },
      { id: 'h2', name: 'Read 10 Pages', often: 'daily', done: [] },
      { id: 'h3', name: 'Walk 20 Minutes', often: 'weekdays', done: [] }
    ] };
    for (var i = 1; i < 12; i++) { var d2 = iso(new Date(today - i * DAY)); if (i % 3) seed.habits[0].done.push(d2); if (i % 2) seed.habits[1].done.push(d2); }
    return seed;
  }
  var data;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { S4.snackbar('Couldn’t save on this device'); } }
  function streak(h) { var n = 0; for (var d = new Date(today); h.done.indexOf(iso(d)) >= 0; d = new Date(d - DAY)) n++; return n; }
  function rate(h) { var n = 0; for (var i = 0; i < 30; i++) if (h.done.indexOf(iso(new Date(today - i * DAY))) >= 0) n++; return n; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var todayList = document.getElementById('st-today-list');
  var progList = document.getElementById('st-progress-list');
  var tStates = document.getElementById('st-today-states');
  var pStates = document.getElementById('st-progress-states');

  function render() {
    var habits = data.habits, done = habits.filter(function (h) { return h.done.indexOf(TODAY) >= 0; }).length;
    todayList.innerHTML = habits.map(function (h) {
      var on = h.done.indexOf(TODAY) >= 0, s = streak(h);
      return '<li><label class="s4-list-item"><span class="s4-list-leading"><span class="s4-checkbox"><input type="checkbox" data-id="' + h.id + '"' + (on ? ' checked' : '') + '><span class="s4-checkbox-box"></span></span></span>' +
        '<span class="s4-list-content"><span class="s4-list-headline">' + esc(h.name) + '</span><span class="s4-list-supporting">' + (h.often === 'daily' ? 'Every day' : 'Weekdays') + '</span></span>' +
        '<span class="s4-list-trailing"><span class="st-streak">' + s + (s === 1 ? ' day' : ' days') + '</span></span></label></li>';
    }).join('');
    progList.innerHTML = habits.map(function (h) {
      var r = rate(h);
      return '<li><div class="s4-list-item"><span class="s4-list-content"><span class="s4-list-headline">' + esc(h.name) + '</span>' +
        '<span class="s4-list-supporting">Kept ' + r + ' of 30 days · best run ' + streak(h) + '</span>' +
        '<div class="s4-meter" data-value="' + r + '" data-max="30" aria-label="' + esc(h.name) + '" aria-valuetext="' + r + ' of 30 days"><div class="s4-meter-track"><i class="s4-meter-fill"></i></div></div></span>' +
        '<span class="s4-list-trailing"><button class="s4-icon-button" type="button" data-remove="' + h.id + '" aria-label="Remove ' + esc(h.name) + '" data-tooltip="Remove"><span class="s4-icon" data-icon="delete"></span></button></span></div></li>';
    }).join('');
    S4.states.set(tStates, habits.length ? 'ready' : 'empty');
    S4.states.set(pStates, habits.length ? 'ready' : 'empty');
    var ring = document.getElementById('st-ring');
    ring.setAttribute('data-value', habits.length ? (done / habits.length).toFixed(2) : 0);
    document.getElementById('st-ring-value').textContent = done + ' of ' + habits.length;
    document.getElementById('st-headline').textContent = !habits.length ? 'Start a habit' : done === habits.length ? 'All done today' : (habits.length - done) + ' to go today';
    document.getElementById('st-date').textContent = today.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
    document.getElementById('st-best').textContent = Math.max(0, ...habits.map(streak)) + ' days';
    var wk = 0, icons = {};
    for (var i = 0; i < 7; i++) { var d = iso(new Date(today - i * DAY)), n = habits.filter(function (h) { return h.done.indexOf(d) >= 0; }).length; wk += n; if (n) icons[d] = n === habits.length ? 'check' : 'timer'; }
    document.getElementById('st-week-done').textContent = wk;
    if (S4.month && S4.month.set) S4.month.set(document.getElementById('st-week'), { icons: icons });
  }

  function start() {
    try { data = load(); render(); } catch (e) { S4.states.set(tStates, 'error'); S4.states.set(pStates, 'error'); }
  }
  [tStates, pStates].forEach(function (el) { el.addEventListener('s4-retry', start); });

  todayList.addEventListener('change', function (e) {
    var id = e.target.getAttribute('data-id'); if (!id) return;
    var h = data.habits.find(function (x) { return x.id === id; });
    var at = h.done.indexOf(TODAY);
    if (e.target.checked && at < 0) h.done.push(TODAY); else if (!e.target.checked && at >= 0) h.done.splice(at, 1);
    save(); render();
  });

  progList.addEventListener('click', function (e) {
    var b = e.target.closest('[data-remove]'); if (!b) return;
    var i = data.habits.findIndex(function (x) { return x.id === b.getAttribute('data-remove'); });
    var gone = data.habits.splice(i, 1)[0];
    S4.util.release(b.closest('li'), progList);
    save(); render();
    S4.snackbar({ text: gone.name + ' removed', action: 'Undo', onAction: function () { data.habits.splice(i, 0, gone); save(); render(); } });
  });

  document.getElementById('st-save').addEventListener('click', function () {
    var form = document.getElementById('st-add-form');
    if (!S4.form.validate(form)) return;
    var name = document.getElementById('st-name').value.trim();
    var often = (document.querySelector('#st-often [aria-pressed="true"]') || {}).value || 'daily';
    data.habits.push({ id: 'h' + Date.now(), name: name, often: often, done: [] });
    save(); render();
    S4.sheet.close('st-add', 'save');
    form.reset();
    S4.snackbar(name + ' added');
  });

  document.getElementById('st-clear').addEventListener('s4-close', function (e) {
    if (e.detail && e.detail.value === 'clear') { data.habits = []; save(); render(); S4.snackbar('All habits cleared'); }
  });

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
  start();
})();
