/* Daybook: habits and spending, kept in this browser (patterns.md, "Saving data": one key per app, JSON, written after
   each change, reads wrapped in try/catch). Orion wires every component itself; this file only keeps the data and
   writes it into the page. */
(function () {
  'use strict';
  var KEY = 'daybook-data';
  var CATS = { food: 'Food', transport: 'Transport', shopping: 'Shopping', bills: 'Bills', fun: 'Fun', health: 'Health', other: 'Other' };
  var money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  var moneyShort = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- dates: local days as YYYY-MM-DD ---------- */
  function iso(d) { var m = d.getMonth() + 1, day = d.getDate(); return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day; }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return iso(d); }
  function today() { return iso(new Date()); }
  function dayName(s, opts) { return parse(s).toLocaleDateString('en-US', opts); }
  function dayLabel(s) {
    var t = today();
    if (s === t) return 'Today';
    if (s === addDays(t, -1)) return 'Yesterday';
    return dayName(s, { weekday: 'long', month: 'short', day: 'numeric' });
  }

  /* ---------- the data ---------- */
  function fresh() {
    var t = today();
    return { version: 1, habits: [
      { id: 'h1', name: 'Drink Water', created: t },
      { id: 'h2', name: 'Read 20 Minutes', created: t },
      { id: 'h3', name: 'Walk Outside', created: t }
    ], checks: {}, expenses: [] };
  }
  var data, storageOk = true;
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      data = raw ? JSON.parse(raw) : fresh();
      if (!data || !Array.isArray(data.habits) || !Array.isArray(data.expenses) || typeof data.checks !== 'object') data = fresh();
      storageOk = true;
    } catch (e) { data = data || fresh(); storageOk = false; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); storageOk = true; }
    catch (e) { storageOk = false; S4.snackbar({ text: 'Couldn’t save on this device. Storage may be full or blocked.', action: 'Retry', onAction: save, multiline: true }); }
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function isDone(id, day) { var c = data.checks[day]; return !!c && c.indexOf(id) >= 0; }
  function habitsOn(day) { return data.habits.filter(function (h) { return h.created <= day; }); }
  function allDone(day) { var hs = habitsOn(day); return hs.length > 0 && hs.every(function (h) { return isDone(h.id, day); }); }

  /* a streak counts back from today if today is done, else from yesterday (today is still open) */
  function streakOf(test) {
    var d = today(), n = 0;
    if (!test(d)) d = addDays(d, -1);
    for (var i = 0; i < 3660 && test(d); i++) { n++; d = addDays(d, -1); }
    return n;
  }
  function habitStreak(h) { return streakOf(function (d) { return isDone(h.id, d); }); }
  function bestStreak(h) {
    var best = 0, run = 0, d = h.created, t = today();
    for (var i = 0; i < 3660 && d <= t; i++) { if (isDone(h.id, d)) { run++; if (run > best) best = run; } else run = 0; d = addDays(d, 1); }
    return best;
  }
  function spentOn(day) { return data.expenses.reduce(function (s, e) { return e.date === day ? s + e.cents : s; }, 0); }
  function spentBetween(from, to) { return data.expenses.reduce(function (s, e) { return e.date >= from && e.date <= to ? s + e.cents : s; }, 0); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function init(el) { if (S4.init) S4.init(el); }

  /* ================= Today ================= */
  function habitRow(h) {
    var s = habitStreak(h), done = isDone(h.id, today());
    return '<li data-id="' + esc(h.id) + '"><label class="s4-list-item">' +
      '<span class="s4-list-leading"><span class="s4-checkbox"><input type="checkbox" data-habit="' + esc(h.id) + '"' + (done ? ' checked' : '') + '><span class="s4-checkbox-box"></span></span></span>' +
      '<span class="s4-list-content"><span class="s4-list-headline">' + esc(h.name) + '</span><span class="s4-list-supporting">' + streakWords(s, done) + '</span></span>' +
      '</label></li>';
  }
  function streakWords(s, done) {
    if (!s) return 'No streak yet';
    return s + (s === 1 ? ' day' : ' days') + ' in a row' + (done ? '' : '. Tick it to keep it going.');
  }
  function renderToday() {
    var t = today(), hs = data.habits, list = $('dy-habits');
    $('dy-today-date').textContent = dayName(t, { weekday: 'long', month: 'long', day: 'numeric' });
    if (!storageOk) { S4.states.set($('dy-habits-states'), 'error'); }
    else if (!hs.length) { S4.states.set($('dy-habits-states'), 'empty'); }
    else { list.innerHTML = hs.map(habitRow).join(''); init(list); S4.states.set($('dy-habits-states'), 'ready'); }
    renderLead(false);
    renderWeek();
  }
  function renderLead(celebrate) {
    var t = today(), hs = habitsOn(t), n = hs.filter(function (h) { return isDone(h.id, t); }).length;
    var ring = $('dy-ring'), total = hs.length;
    ring.setAttribute('data-value', total ? String(n / total) : '0');
    $('dy-ring-value').textContent = n + '/' + total;
    var streak = streakOf(allDone), complete = total > 0 && n === total;
    $('dy-streak-words').textContent = streak ? streak + '-Day Streak' : 'No Streak Yet';
    $('dy-today-kicker').textContent = total ? n + ' of ' + total + ' done' : 'Your day';
    var left = total - n;
    $('dy-lead-line').textContent = !total ? 'Add a habit to start a streak.'
      : complete ? 'Every habit done today. See you tomorrow.'
      : streak ? left + (left === 1 ? ' habit' : ' habits') + ' left to keep the streak going.'
      : 'Tick every habit today to start a streak.';
    var mark = $('dy-done');
    if (complete) { if (celebrate && S4.reward && S4.reward.done) S4.reward.done(mark); else mark.setAttribute('data-done', ''); }
    else mark.removeAttribute('data-done');
    mark.hidden = !complete;
  }
  function renderWeek() {
    var t = today(), icons = {}, d = addDays(t, -13);
    for (var i = 0; i < 14; i++) { if (allDone(d)) icons[d] = 'tick'; d = addDays(d, 1); }
    var el = $('dy-week');
    S4.month.set(el, { week: t, icons: icons, today: t });
  }
  document.addEventListener('change', function (e) {
    var box = e.target.closest && e.target.closest('input[data-habit]');
    if (!box) return;
    var id = box.getAttribute('data-habit'), t = today(), c = data.checks[t] || (data.checks[t] = []), at = c.indexOf(id);
    if (box.checked && at < 0) c.push(id);
    if (!box.checked && at >= 0) c.splice(at, 1);
    if (!c.length) delete data.checks[t];
    save();
    var h = data.habits.filter(function (x) { return x.id === id; })[0], row = box.closest('li');
    if (h && row) row.querySelector('.s4-list-supporting').textContent = streakWords(habitStreak(h), box.checked);
    renderLead(box.checked);
    renderWeek();
    renderInsights();
  });
  $('dy-habit-form').addEventListener('s4-submit', function (e) {
    e.preventDefault();
    var input = $('dy-habit-name'), name = input.value.trim().replace(/\s+/g, ' ');
    if (!name) return;
    data.habits.push({ id: uid(), name: name, created: today() });
    save();
    input.value = '';
    S4.expand.close('dy-add-habit', 'add');
    renderAll();
    S4.snackbar({ text: name + ' added', action: 'Undo', onAction: function () { data.habits.pop(); save(); renderAll(); } });
  });
  $('dy-empty-add-habit').addEventListener('click', function () { S4.expand.open('dy-add-habit', { from: this }); });

  /* ================= Spending ================= */
  function expenseRow(e) {
    var cat = CATS[e.category] ? e.category : 'other', title = e.note ? esc(e.note) : CATS[cat];
    return '<li data-id="' + esc(e.id) + '"><div class="s4-list-item">' +
      '<span class="s4-list-content"><span class="s4-list-headline">' + title + '</span><span class="s4-list-supporting"><span class="dy-cat" data-cat="' + cat + '"><span class="dy-cat-dot" aria-hidden="true"></span>' + CATS[cat] + '</span></span></span>' +
      '<span class="s4-list-trailing"><span class="s4-list-amount">' + money.format(e.cents / 100) + '</span>' +
      '<button class="s4-icon-button" type="button" data-delete="' + esc(e.id) + '" aria-label="Delete ' + esc(e.note || CATS[cat]) + ' Expense" data-tooltip="Delete"><span class="s4-icon" data-icon="delete"></span></button></span>' +
      '</div></li>';
  }
  var lastWeekCents = null;
  function renderSpending() {
    var list = $('dy-expenses'), states = $('dy-exp-states');
    if (!storageOk) S4.states.set(states, 'error');
    else if (!data.expenses.length) S4.states.set(states, 'empty');
    else {
      var sorted = data.expenses.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (b.added || 0) - (a.added || 0); });
      var html = '', day = null;
      sorted.forEach(function (e) {
        if (e.date !== day) { day = e.date; html += '<li class="s4-list-subheader">' + esc(dayLabel(day)) + ' <span class="s4-list-subtotal">' + money.format(spentOn(day) / 100) + '</span></li>'; }
        html += expenseRow(e);
      });
      list.innerHTML = html; init(list);
      S4.states.set(states, 'ready');
    }
    /* the week: the hero total and a column a day */
    var t = today(), from = addDays(t, -6), cents = spentBetween(from, t), labels = [], values = [], best = { v: 0, d: null };
    for (var i = 6; i >= 0; i--) { var d = addDays(t, -i), v = spentOn(d); labels.push(i === 0 ? 'Today' : dayName(d, { weekday: 'short' })); values.push(v / 100); if (v > best.v) best = { v: v, d: d }; }
    var hero = $('dy-week-total');
    if (lastWeekCents === null || !S4.amount) {
      var f = S4.amount ? S4.amount.format(cents / 100, { decimals: 2 }) : { whole: String(Math.floor(cents / 100)), dec: '.' + String(cents % 100).padStart(2, '0') };
      hero.querySelector('.s4-amount-whole').textContent = f.whole; hero.querySelector('.s4-amount-dec').textContent = f.dec;
    } else if (cents !== lastWeekCents) {
      var diff = cents - lastWeekCents;
      S4.amount.set(hero, cents / 100, { change: diff, delta: (diff > 0 ? '+' : '−') + money.format(Math.abs(diff) / 100), label: 'Spent this week' });
    }
    lastWeekCents = cents;
    var before = spentBetween(addDays(t, -13), addDays(t, -7));
    $('dy-week-meta').textContent = !cents ? 'Nothing spent in the last seven days.'
      : !before ? 'The last seven days. Nothing in the seven before.'
      : money.format(Math.abs(cents - before) / 100) + (cents >= before ? ' more' : ' less') + ' than the seven days before.';
    $('dy-week-chart-sub').textContent = best.d ? 'Most on ' + dayLabel(best.d) + ', ' + money.format(best.v / 100) + '.' : 'A column a day. Nothing spent yet.';
    S4.chart($('dy-week-chart'), { labels: labels, series: [{ name: 'Spent', values: values }] });
  }
  $('dy-expenses').addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-delete]');
    if (!btn) return;
    var id = btn.getAttribute('data-delete'), at = -1;
    data.expenses.forEach(function (e, i) { if (e.id === id) at = i; });
    if (at < 0) return;
    var gone = data.expenses.splice(at, 1)[0], li = btn.closest('li');
    var next = li && (li.nextElementSibling || li.previousElementSibling);
    var to = next && next.querySelector('[data-delete]');
    if (S4.util && S4.util.release) S4.util.release(li, to || $('dy-list-h').closest('section'));   /* focus never falls to body (decision 0076) */
    save(); renderSpending(); renderInsights();
    S4.snackbar({ text: 'Expense deleted', action: 'Undo', onAction: function () { data.expenses.splice(at, 0, gone); save(); renderSpending(); renderInsights(); } });
  });

  /* the panel: the date starts at today, the form says what is wrong when a field is left */
  var sheet = $('dy-add'), form = $('dy-add-form');
  sheet.addEventListener('s4-open', function () {
    var date = $('dy-date');
    date.max = today();
    if (!date.value) date.value = today();
  });
  form.addEventListener('s4-submit', function (e) {
    e.preventDefault();
    var amountField = $('dy-amount').closest('.s4-text-field');
    var cents = Math.round(parseFloat($('dy-amount').value.replace(',', '.')) * 100);
    if (!(cents > 0)) { amountField.setAttribute('data-error', 'Enter an amount above $0.00.'); return; }
    var date = $('dy-date').value || today();
    var item = { id: uid(), cents: cents, category: $('dy-cat').value || 'other', note: $('dy-note').value.trim(), date: date, added: Date.now() };
    data.expenses.push(item);
    save();
    S4.sheet.close('dy-add', 'save');
    form.reset();
    renderSpending(); renderInsights();
    S4.snackbar({ text: 'Expense added', action: 'Undo', onAction: function () {
      data.expenses = data.expenses.filter(function (x) { return x.id !== item.id; }); save(); renderSpending(); renderInsights();
    } });
  });

  /* ================= Insights ================= */
  function renderInsights() {
    var states = $('dy-ins-states'), t = today();
    if (!storageOk) { S4.states.set(states, 'error'); return; }
    var anyTicks = Object.keys(data.checks).length > 0;
    if (!data.expenses.length && !anyTicks) { S4.states.set(states, 'empty'); return; }
    S4.states.set(states, 'ready');

    var from = addDays(t, -29), spent = spentBetween(from, t), prev = spentBetween(addDays(t, -59), addDays(t, -30));
    $('dy-st-spent').textContent = moneyShort.format(spent / 100);
    $('dy-st-spent-meta').innerHTML = !prev ? 'Nothing in the 30 before'
      : '<span class="s4-status">' + (spent >= prev ? '+' : '−') + Math.round(Math.abs(spent - prev) / prev * 100) + '%</span>vs. the 30 before';
    $('dy-st-avg').textContent = money.format(spent / 100 / 30);

    /* habits: share of possible ticks in the last 30 days, per habit and overall */
    var possible = 0, ticked = 0, rows = [];
    data.habits.forEach(function (h) {
      var p = 0, k = 0, d = h.created > from ? h.created : from;
      for (var i = 0; i < 31 && d <= t; i++) { p++; if (isDone(h.id, d)) k++; d = addDays(d, 1); }
      possible += p; ticked += k; rows.push({ h: h, p: p, k: k, r: p ? k / p : 0, best: bestStreak(h) });
    });
    $('dy-st-kept').textContent = possible ? Math.round(ticked / possible * 100) + '%' : '0%';
    $('dy-st-kept-meta').textContent = possible ? ticked + ' of ' + possible + ' ticks' : 'No habits yet';
    var top = rows.slice().sort(function (a, b) { return b.best - a.best; })[0];
    $('dy-st-best').textContent = top ? String(top.best) : '0';
    $('dy-st-best-meta').textContent = top && top.best ? top.h.name + ', ' + (top.best === 1 ? 'one day' : 'days in a row') : 'Days in a row';

    /* where it went: five parts at most (the top four and Other) */
    var byCat = {};
    data.expenses.forEach(function (e) { if (e.date >= from && e.date <= t) byCat[e.category] = (byCat[e.category] || 0) + e.cents; });
    var cats = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; });
    var labels = [], values = [], other = 0;
    cats.forEach(function (c, i) { if (i < 4 && c !== 'other') { labels.push(CATS[c] || 'Other'); values.push(byCat[c] / 100); } else other += byCat[c]; });
    if (other) { labels.push('Other'); values.push(other / 100); }
    if (values.length) { S4.states.set($('dy-cat-states'), 'ready'); S4.chart($('dy-cat-chart'), { labels: labels, series: [{ name: 'Spent', values: values }] }); }
    else S4.states.set($('dy-cat-states'), 'empty');

    if (rows.length) { S4.states.set($('dy-kept-states'), 'ready'); S4.chart($('dy-kept-chart'), { labels: rows.map(function (r) { return r.h.name; }), series: [{ name: 'Days Kept', values: rows.map(function (r) { return Math.round(r.r * 1000) / 1000; }) }] }); }
    else S4.states.set($('dy-kept-states'), 'empty');

    /* what stands out, in sentences */
    var notes = [];
    if (cats.length) notes.push((CATS[cats[0]] || 'Other') + ' took the most: ' + money.format(byCat[cats[0]] / 100) + ', ' + Math.round(byCat[cats[0]] / spent * 100) + '% of the last 30 days.');
    if (spent && prev) notes.push('You spent ' + money.format(Math.abs(spent - prev) / 100) + (spent >= prev ? ' more' : ' less') + ' than in the 30 days before.');
    var kept = rows.filter(function (r) { return r.p; }).sort(function (a, b) { return b.r - a.r; });
    if (kept.length && kept[0].k) notes.push(kept[0].h.name + ' is your steadiest habit: ' + kept[0].k + ' of ' + kept[0].p + ' days.');
    if (kept.length > 1 && kept[kept.length - 1].r < kept[0].r) { var low = kept[kept.length - 1]; notes.push(low.h.name + ' slipped most: ' + low.k + ' of ' + low.p + ' days.'); }
    if (!notes.length) notes.push('Keep ticking and spending honestly; patterns show up after a few days.');
    $('dy-notes').innerHTML = notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('');
  }

  /* ================= Settings ================= */
  function renderManage() {
    var states = $('dy-manage-states'), list = $('dy-manage');
    if (!data.habits.length) { S4.states.set(states, 'empty'); return; }
    list.innerHTML = data.habits.map(function (h) {
      var b = bestStreak(h);
      return '<li data-id="' + esc(h.id) + '"><div class="s4-list-item"><span class="s4-list-content"><span class="s4-list-headline">' + esc(h.name) + '</span><span class="s4-list-supporting">Since ' + esc(dayName(h.created, { month: 'short', day: 'numeric' })) + (b ? ' · best streak ' + b + (b === 1 ? ' day' : ' days') : '') + '</span></span>' +
        '<span class="s4-list-trailing"><button class="s4-icon-button" type="button" data-remove="' + esc(h.id) + '" aria-label="Remove ' + esc(h.name) + '" data-tooltip="Remove"><span class="s4-icon" data-icon="delete"></span></button></span></div></li>';
    }).join('');
    init(list);
    S4.states.set(states, 'ready');
  }
  $('dy-manage').addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-remove]');
    if (!btn) return;
    var id = btn.getAttribute('data-remove'), at = -1;
    data.habits.forEach(function (h, i) { if (h.id === id) at = i; });
    if (at < 0) return;
    var gone = data.habits.splice(at, 1)[0], li = btn.closest('li');
    var next = li && (li.nextElementSibling || li.previousElementSibling);
    if (S4.util && S4.util.release) S4.util.release(li, (next && next.querySelector('[data-remove]')) || $('dy-manage-h').closest('section'));
    save(); renderAll();
    S4.snackbar({ text: gone.name + ' removed', action: 'Undo', onAction: function () { data.habits.splice(at, 0, gone); save(); renderAll(); } });
  });
  $('dy-export').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify({ app: 'Daybook', exported: new Date().toISOString(), data: data }, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'daybook-' + today() + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    S4.snackbar('Data exported to daybook-' + today() + '.json');
  });
  $('dy-erase').addEventListener('s4-close', function (e) {
    if (!e.detail || e.detail.value !== 'erase') return;
    data = { version: 1, habits: [], checks: {}, expenses: [] };
    lastWeekCents = null;
    save(); renderAll();
    S4.snackbar('All data erased');
  });

  /* ================= start ================= */
  function renderAll() { renderToday(); renderSpending(); renderInsights(); renderManage(); }
  document.querySelectorAll('.s4-states').forEach(function (el) { el.addEventListener('s4-retry', function () { load(); renderAll(); }); });
  /* a new day while the app stays open: draw it again when it comes back */
  var shown = today();
  document.addEventListener('visibilitychange', function () { if (!document.hidden && today() !== shown) { shown = today(); renderAll(); } });
  /* a chart drawn while its view was hidden has no size: draw the view's charts again when it opens (patterns.md, Build notes) */
  var app = document.querySelector('.s4-app');
  app.addEventListener('s4-change', function (e) {
    if (e.target !== app || !e.detail) return;
    if (e.detail.view === 'spending') renderSpending();
    if (e.detail.view === 'insights') renderInsights();
  });
  load();
  renderAll();

  /* offline: the app's own service worker (setup.md, "An app people install") */
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
