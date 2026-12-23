/* Fern & Fade booking flow. Everything the "server" does is mocked here: services, stylists and their diaries, holding a
   time, promo codes and the card. Nothing is sent anywhere. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'salon-booking-data';
  var usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  var TAX = 0.065, HOLD = 600, STEP_MIN = 30;

  /* ---------------- the salon's data ---------------- */
  var SERVICES = [
    { kind: 'Cut and Style', items: [
      { id: 'cut-long', name: 'Cut and Blow-Dry', note: 'Shoulder length and longer', price: 68, mins: 60 },
      { id: 'cut-short', name: 'Short Cut', note: 'Crops, bobs and fades', price: 48, mins: 45 },
      { id: 'cut-kids', name: 'Kids’ Cut', note: 'Under 12', price: 28, mins: 30 },
      { id: 'blowdry', name: 'Blow-Dry', note: 'Wash and finish', price: 42, mins: 45 }
    ] },
    { kind: 'Color', items: [
      { id: 'roots', name: 'Root Touch-Up', note: 'Up to 2 cm of regrowth', price: 85, mins: 75 },
      { id: 'color', name: 'All-Over Color', note: 'One shade, root to tip', price: 130, mins: 120 },
      { id: 'balayage', name: 'Balayage', note: 'Hand-painted lightening, with toner', price: 210, mins: 180 },
      { id: 'gloss', name: 'Gloss', note: 'Shine and tone between colors', price: 55, mins: 30 }
    ] },
    { kind: 'Treatments', items: [
      { id: 'deep', name: 'Deep Conditioning', note: 'With a scalp massage', price: 35, mins: 20 },
      { id: 'scalp', name: 'Scalp Detox', note: 'For an itchy or oily scalp', price: 40, mins: 30 }
    ] }
  ];
  var BY_ID = {}; SERVICES.forEach(function (g) { g.items.forEach(function (s) { BY_ID[s.id] = s; }); });

  var STYLISTS = [
    { id: 'maya', name: 'Maya Okafor', initials: 'MO', role: 'Senior Stylist, color', off: [3], cannot: [] },
    { id: 'theo', name: 'Theo Brandt', initials: 'TB', role: 'Stylist, short cuts and fades', off: [0], cannot: ['balayage', 'color'] },
    { id: 'ines', name: 'Inés Duarte', initials: 'ID', role: 'Senior Stylist, curly hair', off: [5], cannot: [] },
    { id: 'sam', name: 'Sam Lee', initials: 'SL', role: 'Junior Stylist', off: [2], cannot: ['balayage'] }
  ];
  var STYLIST = {}; STYLISTS.forEach(function (s) { STYLIST[s.id] = s; });

  /* opening hours by weekday (0 Sunday): [open, close] in minutes; Monday closed */
  var HOURS = { 0: [600, 960], 1: null, 2: [540, 1140], 3: [540, 1140], 4: [540, 1140], 5: [540, 1140], 6: [480, 1020] };
  var CLOSED = { '2026-12-25': 1, '2027-01-01': 1 };
  var CONTESTED = 660;   /* 11:00: someone else books it the moment you try to hold it (once per day and stylist) */

  /* ---------------- state, kept when you go back and across reloads (not the card) ---------------- */
  var state = { services: [], stylist: 'any', date: null, slot: null, promo: null };
  var held = null, holdLeft = HOLD, holdTimer = null, stolen = {}, contestedDone = {};
  try { var saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved && saved.v === 1) { state.services = (saved.services || []).filter(function (id) { return BY_ID[id]; }); state.stylist = STYLIST[saved.stylist] ? saved.stylist : 'any'; state.date = saved.date || null; state.promo = saved.promo || null; } } catch (e) {}
  function persist() {
    try {
      var details = S4.form.values($('sb-details-form'));
      localStorage.setItem(KEY, JSON.stringify({ v: 1, services: state.services, stylist: state.stylist, date: state.date, promo: state.promo, details: { first: details.first, last: details.last, email: details.email, phone: details.phone, notes: details.notes, reminder: details.reminder === 'yes' } }));
    } catch (e) {}
  }

  /* ---------------- small helpers ---------------- */
  function pad(n) { return String(n).padStart(2, '0'); }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function clock(m) { var h = Math.floor(m / 60), mm = m % 60, ap = h < 12 ? 'AM' : 'PM'; return ((h + 11) % 12 + 1) + ':' + pad(mm) + ' ' + ap; }
  function length(m) { var h = Math.floor(m / 60), r = m % 60; return (h ? h + (h === 1 ? ' hour' : ' hours') : '') + (h && r ? ' ' : '') + (r ? r + ' min' : ''); }
  function longDay(s) { return parse(s).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }); }
  function shortDay(s) { return parse(s).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function online() { return navigator.onLine !== false; }
  /* a small seeded random, so each stylist's diary is the same on every visit */
  function rand(seed) { var h = 2166136261; for (var i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); } return function () { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }

  var TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);
  var TODAY_ISO = iso(TODAY), LAST = new Date(TODAY); LAST.setDate(LAST.getDate() + 56);
  var NOW_MIN = new Date().getHours() * 60 + new Date().getMinutes();

  function picked() { return state.services.map(function (id) { return BY_ID[id]; }); }
  function minutes() { return picked().reduce(function (a, s) { return a + s.mins; }, 0); }
  function canDo(st) { return state.services.every(function (id) { return st.cannot.indexOf(id) < 0; }); }
  function team() { return state.stylist === 'any' ? STYLISTS.filter(canDo) : [STYLIST[state.stylist]]; }

  /* ---------------- the mock diary ---------------- */
  function busy(st, date) {
    var day = parse(date).getDay(), h = HOURS[day];
    if (!h || CLOSED[date] || st.off.indexOf(day) >= 0) return null;
    var r = rand(st.id + date), cells = {}, t = h[0];
    while (t < h[1]) {   /* appointments of 30 to 120 minutes, with gaps */
      if (r() < 0.42) { var len = STEP_MIN * (1 + Math.floor(r() * 4)); for (var k = t; k < t + len; k += STEP_MIN) cells[k] = 1; t += len; }
      else t += STEP_MIN;
    }
    (stolen[st.id + date] || []).forEach(function (s) { for (var k = s[0]; k < s[0] + s[1]; k += STEP_MIN) cells[k] = 1; });
    return { open: h[0], close: h[1], cells: cells };
  }
  function freeFor(st, date, start, mins) {
    var b = busy(st, date); if (!b || start < b.open || start + mins > b.close) return false;
    if (date === TODAY_ISO && start < NOW_MIN + 60) return false;
    for (var k = start; k < start + mins; k += STEP_MIN) if (b.cells[k - (k % STEP_MIN)]) return false;
    return true;
  }
  /* every start of the day, free or not; free names who can take it */
  function slots(date) {
    var day = parse(date).getDay(), h = HOURS[day], mins = Math.max(minutes(), STEP_MIN), out = [];
    if (!h || CLOSED[date]) return out;
    for (var t = h[0]; t + mins <= h[1]; t += STEP_MIN) {
      var who = team().filter(function (st) { return freeFor(st, date, t, mins); });
      out.push({ start: t, who: who.map(function (s) { return s.id; }) });
    }
    return out;
  }
  function dayOpen(date) {
    var d = parse(date); if (date < TODAY_ISO || d > LAST) return false;
    return slots(date).some(function (s) { return s.who.length; });
  }
  /* the "server": a little latency, and nothing works offline */
  function fetchData(what, ms) {
    return wait(ms || 350 + Math.random() * 300).then(function () { if (!online()) throw new Error('offline'); return what(); });
  }

  /* ---------------- steps (patterns.md, "One step at a time") ---------------- */
  var steps = [].slice.call(document.querySelectorAll('[data-step]')), dots = [].slice.call(document.querySelectorAll('#sb-stepper li')), at = 0, axis = {};
  function go(to) {
    if (to === at) return;
    S4.transition.sharedAxis(steps[at], steps[to], to > at ? 1 : -1, axis, function () { window.scrollTo({ top: 0, behavior: 'instant' }); });
    dots.forEach(function (d, i) {
      if (to > 4 || i < to) d.dataset.state = 'done'; else if (i === to) d.dataset.state = 'current'; else delete d.dataset.state;
      if (i === to) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
    });
    at = to;
    if (to === 1) stylistsLoad();
    if (to === 2) timeEnter();
    if (to === 4) review();
  }
  document.querySelectorAll('[data-prev]').forEach(function (b) { b.addEventListener('click', function () { go(at - 1); }); });
  function say(id, text, error) { var s = $(id); s.toggleAttribute('data-error', !!error); S4.transition.swap(s, text); }

  /* ---------------- step 1: services ---------------- */
  var servicesStates = $('sb-services-states');
  function servicesLoad() {
    S4.states.load(servicesStates, fetchData(function () { return SERVICES; }).then(function (d) { drawServices(); return d; })).catch(function () {});
  }
  servicesStates.addEventListener('s4-retry', servicesLoad);
  function drawServices() {
    $('sb-services').innerHTML = SERVICES.map(function (g, gi) {
      return '<div class="sb-service-group"><h3 class="s4-group-title" id="sb-g' + gi + '">' + esc(g.kind) + '</h3><ul class="s4-list" data-style="segmented" aria-labelledby="sb-g' + gi + '">' +
        g.items.map(function (s) {
          return '<li><label class="s4-list-item"><span class="s4-list-leading"><span class="s4-checkbox"><input type="checkbox" name="services" value="' + s.id + '"' + (state.services.indexOf(s.id) >= 0 ? ' checked' : '') + '><span class="s4-checkbox-box"></span></span></span>' +
            '<span class="s4-list-content"><span class="s4-list-headline">' + esc(s.name) + '</span><span class="s4-list-supporting">' + esc(s.note) + '</span></span>' +
            '<span class="s4-list-trailing sb-opt"><span class="sb-opt-price">' + usd.format(s.price) + '</span><span class="sb-opt-time">' + length(s.mins) + '</span></span></label></li>';
        }).join('') + '</ul></div>';
    }).join('');
  }
  $('sb-services').addEventListener('change', function (e) {
    if (!e.target.matches('input[name="services"]')) return;
    var order = []; SERVICES.forEach(function (g) { g.items.forEach(function (s) { order.push(s.id); }); });
    state.services = [].slice.call(document.querySelectorAll('#sb-services input:checked')).map(function (i) { return i.value; }).sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
    if (state.services.length) say('sb-services-status', state.services.length + (state.services.length === 1 ? ' service, ' : ' services, ') + length(minutes()));
    else say('sb-services-status', '');
    choicesChanged(); summary(); persist();
  });
  $('sb-services-form').addEventListener('s4-submit', function (e) {
    e.preventDefault();
    if (!state.services.length) { say('sb-services-status', 'Pick at least one service to go on.', true); return; }
    go(1);
  });

  /* ---------------- step 2: stylist ---------------- */
  var stylistStates = $('sb-stylist-states');
  function stylistsLoad() {
    if (S4.states.get(stylistStates) === 'ready') { drawStylists(); return; }
    S4.states.load(stylistStates, fetchData(function () { return STYLISTS; }).then(function (d) { drawStylists(); return d; })).catch(function () {});
  }
  stylistStates.addEventListener('s4-retry', stylistsLoad);
  function drawStylists() {
    if (state.stylist !== 'any' && !canDo(STYLIST[state.stylist])) {
      say('sb-stylist-status', STYLIST[state.stylist].name.split(' ')[0] + ' doesn’t do one of your services, so we switched to Anyone.');
      state.stylist = 'any'; persist();
    }
    var row = function (id, initials, name, line, ok) {
      var sel = state.stylist === id;
      return '<li role="none"><div class="s4-list-item" role="option" data-value="' + id + '" aria-selected="' + sel + '"' + (ok ? '' : ' aria-disabled="true"') + '>' +
        '<span class="s4-list-leading"><span class="s4-avatar"' + (id === 'any' ? '' : ' aria-hidden="true"') + '>' + (id === 'any' ? '<span class="s4-icon" data-icon="people"></span>' : initials) + '</span></span>' +
        '<span class="s4-list-content"><span class="s4-list-headline">' + esc(name) + '</span><span class="s4-list-supporting">' + esc(line) + '</span></span></div></li>';
    };
    var html = row('any', '', 'Anyone', 'The first stylist free at the time you pick', true);
    STYLISTS.forEach(function (st) {
      var ok = canDo(st), off = st.off.map(function (d) { return ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'][d]; }).join(', ');
      html += row(st.id, st.initials, st.name, ok ? st.role + ' · off ' + off : 'Doesn’t do ' + st.cannot.filter(function (c) { return state.services.indexOf(c) >= 0; }).map(function (c) { return BY_ID[c].name; }).join(' or '), ok);
    });
    $('sb-stylists').innerHTML = html;
  }
  $('sb-stylists').addEventListener('s4-change', function (e) {
    var v = e.detail.value; if (!v || (v !== 'any' && !canDo(STYLIST[v]))) return;
    state.stylist = v; say('sb-stylist-status', ''); choicesChanged(); summary(); persist();
  });
  $('sb-stylist-form').addEventListener('s4-submit', function (e) { e.preventDefault(); go(2); });

  /* when the services or the stylist change, a picked time may no longer fit: let go of it and say so on the time step */
  var lostNote = '';
  function choicesChanged() {
    if (state.slot && !(state.slot.who = whoFor(state.date, state.slot.start)).length) {
      lostNote = clock(state.slot.start) + ' no longer fits ' + length(minutes()) + (state.stylist === 'any' ? '' : ' with ' + STYLIST[state.stylist].name.split(' ')[0]) + ', so pick another time.';
      state.slot = null; release();
    } else if (held && state.slot && (held.mins !== minutes() || held.who.indexOf(held.stylist) < 0 || (state.stylist !== 'any' && held.stylist !== state.stylist))) release();
  }
  function whoFor(date, start) { var mins = Math.max(minutes(), STEP_MIN); return team().filter(function (st) { return freeFor(st, date, start, mins); }).map(function (s) { return s.id; }); }

  /* ---------------- step 3: the month and the times ---------------- */
  var view = (function () { var d = state.date && state.date >= TODAY_ISO ? parse(state.date) : TODAY; return { y: d.getFullYear(), m: d.getMonth() }; })();
  var gridBody = document.querySelector('#sb-grid tbody');
  function timeEnter() {
    $('sb-time-note').textContent = 'Your visit takes about ' + length(minutes()) + (state.stylist === 'any' ? ' with the first stylist free.' : ' with ' + STYLIST[state.stylist].name + '.') + ' In this demo, 11:00 AM is booked by someone else the moment you try to hold it.';
    if (state.date && !dayOpen(state.date)) { state.date = null; state.slot = null; }
    if (lostNote) { banner(lostNote); lostNote = ''; }
    grid(); slotsLoad();
  }
  function banner(text) { var b = $('sb-slot-banner'), was = b.hidden; $('sb-slot-banner-text').textContent = text; b.hidden = false; if (was) S4.transition.reveal(b, { open: true }); }
  function showBox(el) { if (!el.hidden) return; el.hidden = false; S4.transition.reveal(el, { open: true }); }
  function grid(dir) {
    var first = new Date(view.y, view.m, 1), html = '', d = new Date(first);
    d.setDate(1 - first.getDay());
    $('sb-month-title').textContent = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    $('sb-prev-month').disabled = view.y === TODAY.getFullYear() && view.m === TODAY.getMonth();
    $('sb-next-month').disabled = view.y === LAST.getFullYear() && view.m === LAST.getMonth();
    for (var w = 0; w < 6; w++) {
      html += '<tr>';
      for (var i = 0; i < 7; i++) {
        var s = iso(d), out = d.getMonth() !== view.m, open = !out && dayOpen(s), past = s < TODAY_ISO;
        var why = past ? 'past' : HOURS[d.getDay()] === null || CLOSED[s] ? 'closed' : d > LAST ? 'not open for booking yet' : open ? 'times free' : 'fully booked';
        var sel = s === state.date;
        html += '<td><button class="sb-day" type="button" data-date="' + s + '"' + (out ? ' data-outside aria-hidden="true" tabindex="-1"' : '') + (s === TODAY_ISO ? ' data-is-today' : '')   /* Orion issue (not filed yet; LOG.md item 19): not the month's own today attribute, which packs.mjs reads as the data pack */ +
          (open ? '' : ' disabled') + ' aria-pressed="' + sel + '" aria-label="' + longDay(s) + (s === TODAY_ISO ? ', today' : '') + ', ' + why + '" tabindex="-1">' + d.getDate() + '</button></td>';
        d.setDate(d.getDate() + 1);
      }
      html += '</tr>';
      if (d.getMonth() !== view.m) break;
    }
    gridBody.innerHTML = html;
    var f = state.date && gridBody.querySelector('[data-date="' + state.date + '"]:not(:disabled)') || gridBody.querySelector('.sb-day:not(:disabled):not([data-outside])');
    if (f) f.tabIndex = 0;
    if (dir) S4.transition.enter(gridBody, dir, { distance: 16 });
  }
  function shift(n) { var d = new Date(view.y, view.m + n, 1); view = { y: d.getFullYear(), m: d.getMonth() }; grid(n); }
  $('sb-prev-month').addEventListener('click', function () { shift(-1); });
  $('sb-next-month').addEventListener('click', function () { shift(1); });
  gridBody.addEventListener('click', function (e) {
    var b = e.target.closest('.sb-day'); if (!b || b.disabled) return;
    if (state.date === b.dataset.date) return;
    gridBody.querySelectorAll('.sb-day[aria-pressed="true"]').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); x.tabIndex = -1; });
    b.setAttribute('aria-pressed', 'true'); b.tabIndex = 0;
    state.date = b.dataset.date; state.slot = null; release(); say('sb-time-status', '');
    slotsLoad(); summary(); persist();
  });
  /* arrow keys walk the open days, Home and End the week, Page Up and Down the month */
  gridBody.addEventListener('keydown', function (e) {
    var b = e.target.closest('.sb-day'); if (!b) return;
    var step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], d = parse(b.dataset.date);
    if (e.key === 'Home') step = -d.getDay(); else if (e.key === 'End') step = 6 - d.getDay();
    if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); shift(e.key === 'PageUp' ? -1 : 1); var n = gridBody.querySelector('.sb-day:not(:disabled):not([data-outside])'); if (n) n.focus(); return; }
    if (step == null) return;
    e.preventDefault();
    for (var tries = 0; tries < 60; tries++) {
      d.setDate(d.getDate() + (step || 1)); var s = iso(d);
      if (s < TODAY_ISO || d > LAST) return;
      if (d.getMonth() !== view.m) { view = { y: d.getFullYear(), m: d.getMonth() }; grid(step > 0 ? 1 : -1); }
      var t = gridBody.querySelector('[data-date="' + s + '"]:not(:disabled)');
      if (t) { gridBody.querySelectorAll('.sb-day[tabindex="0"]').forEach(function (x) { x.tabIndex = -1; }); t.tabIndex = 0; t.focus(); return; }
      if (Math.abs(step) === 7 || e.key === 'Home' || e.key === 'End') step = step > 0 ? 1 : -1;   /* past a closed day, keep walking a day at a time */
    }
  });

  var slotStates = $('sb-slot-states');
  function slotsLoad() {
    if (!state.date) { $('sb-times-h').textContent = 'Times'; S4.states.set(slotStates, 'empty'); return; }
    $('sb-times-h').textContent = 'Times on ' + shortDay(state.date);
    var date = state.date;
    S4.states.load(slotStates, fetchData(function () { return slots(date); }, 300 + Math.random() * 200).then(function (list) { if (date === state.date) drawSlots(list); return list; })).catch(function () {});
  }
  slotStates.addEventListener('s4-retry', slotsLoad);
  function drawSlots(list) {
    var parts = [['Morning', 0, 720], ['Afternoon', 720, 1020], ['Evening', 1020, 1440]];
    $('sb-slots').innerHTML = parts.map(function (p) {
      var inPart = list.filter(function (s) { return s.start >= p[1] && s.start < p[2]; }); if (!inPart.length) return '';
      return '<div class="sb-slot-group"><p class="sb-slot-label" id="sb-p-' + p[0] + '">' + p[0] + '</p><div class="s4-chip-set" data-select="single" aria-labelledby="sb-p-' + p[0] + '">' +
        inPart.map(function (s) {
          var free = s.who.length, sel = state.slot && state.slot.start === s.start && free;
          return '<button class="s4-chip" data-type="filter" type="button" data-start="' + s.start + '" aria-pressed="' + !!sel + '"' + (free ? '' : ' disabled aria-label="' + clock(s.start) + ', taken"') + '>' + clock(s.start) + '</button>';
        }).join('') + '</div></div>';
    }).join('');
    if (state.slot && !list.some(function (s) { return s.start === state.slot.start && s.who.length; })) state.slot = null;
  }
  /* Orion issue (not filed yet; LOG.md item 10): one time across the morning, afternoon and evening sets. data-select="single"
     works per chip set, so the other sets are unpressed here */
  $('sb-slots').addEventListener('s4-change', function (e) {
    var chip = e.target.closest('.s4-chip'); if (!chip) return;
    if (!e.detail.pressed) { if (state.slot && state.slot.start === +chip.dataset.start) { state.slot = null; release(); summary(); } return; }
    $('sb-slots').querySelectorAll('.s4-chip[aria-pressed="true"]').forEach(function (c) { if (c !== chip) c.setAttribute('aria-pressed', 'false'); });
    var start = +chip.dataset.start;
    if (held && held.start !== start) release();
    state.slot = { start: start, who: whoFor(state.date, start) };
    say('sb-time-status', ''); summary();
  });
  /* Continue holds the time; 11:00 is snapped up by someone else the first time you try it (a slot taken just now) */
  $('sb-time-form').addEventListener('s4-submit', function (e) {
    e.preventDefault();
    if (!state.date) { say('sb-time-status', 'Pick a day on the calendar first.', true); return; }
    if (!state.slot) { say('sb-time-status', 'Pick a time for ' + shortDay(state.date) + '.', true); return; }
    if (held && held.date === state.date && held.start === state.slot.start) { go(3); return; }
    var btn = $('sb-time-next'), label = btn.textContent, slot = state.slot, date = state.date;
    btn.disabled = true; S4.transition.swap(btn, 'Holding Your Time…');
    hold(date, slot).then(function (h) {
      btn.disabled = false; S4.transition.swap(btn, label);
      held = h; startHold(); $('sb-slot-banner').hidden = true; summary(); go(3);
    }, function (err) {
      btn.disabled = false; S4.transition.swap(btn, label);
      if (err.message === 'offline') { say('sb-time-status', 'You’re offline, so we couldn’t hold that time. Try again when you’re back.', true); return; }
      state.slot = null; summary();
      banner('Someone just booked ' + clock(slot.start) + ' on ' + shortDay(date) + '. Pick another time; your services and stylist are kept.');
      drawSlots(slots(date));
      S4.states.set(slotStates, 'ready');
    });
  });
  function hold(date, slot) {
    return fetchData(function () {
      var who = whoFor(date, slot.start), mins = Math.max(minutes(), STEP_MIN);
      var first = who[0];
      if (!first) throw new Error('taken');
      if (slot.start === CONTESTED && !contestedDone[date]) {   /* the demo's "taken just now": every stylist free then loses it */
        contestedDone[date] = 1;
        who.forEach(function (id) { (stolen[id + date] = stolen[id + date] || []).push([slot.start, mins]); });
        throw new Error('taken');
      }
      return { date: date, start: slot.start, mins: mins, stylist: first, who: who };
    }, 700);
  }

  /* the hold: ten minutes, said in words and as a bar; when it runs out the time goes back and you pick again */
  function startHold() {
    clearInterval(holdTimer); holdLeft = HOLD; tick();
    showBox($('sb-hold'));
    holdTimer = setInterval(function () {
      holdLeft--; tick();
      if (holdLeft > 0) return;
      var t = clock(held.start); release(); state.slot = null; summary();
      if (at >= 2 && at <= 4) { lostNote = 'We held ' + t + ' for 10 minutes and then let it go. Pick a time again; everything else is kept.'; if (at === 2) { banner(lostNote); lostNote = ''; slotsLoad(); } else go(2); }
    }, 1000);
  }
  function tick() {
    $('sb-hold-left').textContent = Math.floor(holdLeft / 60) + ':' + pad(holdLeft % 60);
    $('sb-hold-bar').dataset.value = (holdLeft / HOLD).toFixed(3);
  }
  function release() { clearInterval(holdTimer); holdTimer = null; held = null; $('sb-hold').hidden = true; }

  /* ---------------- step 4: details ---------------- */
  var phone = $('sb-phone');
  phone.addEventListener('input', function () {
    var n = phone.value.replace(/\D/g, '').replace(/^1(?=\d{10})/, '');
    phone.setCustomValidity(n.length === 10 ? '' : 'Enter a 10-digit number, like (407) 555-0123.');
  });
  phone.dispatchEvent(new Event('input'));
  $('sb-details-form').addEventListener('input', persist);
  $('sb-details-form').addEventListener('change', persist);
  $('sb-details-form').addEventListener('s4-submit', function (e) { e.preventDefault(); persist(); go(4); });
  (function restoreDetails() {
    try {
      var d = (JSON.parse(localStorage.getItem(KEY) || 'null') || {}).details; if (!d) return;
      ['first', 'last', 'email', 'phone', 'notes'].forEach(function (k) { if (d[k]) $('sb-' + k).value = d[k]; });
      document.querySelector('#sb-details-form [name="reminder"]').checked = d.reminder !== false;
      phone.dispatchEvent(new Event('input'));
    } catch (e) {}
  })();

  /* ---------------- step 5: review, promo, pay ---------------- */
  var CODES = {
    WELCOME10: { text: '10% off your services', off: function (sub) { return Math.round(sub * 10) / 100; } },
    FRIEND15: { text: '$15 off a visit over $60', min: 60, off: function () { return 15; } },
    SUMMER25: { ended: 'August 31' }
  };
  function totals() {
    var sub = picked().reduce(function (a, s) { return a + s.price; }, 0), code = state.promo && CODES[state.promo], off = 0;
    if (code && code.off && sub >= (code.min || 0)) off = Math.min(sub, code.off(sub));
    var tax = Math.round((sub - off) * TAX * 100) / 100;
    return { sub: sub, off: off, tax: tax, total: Math.round((sub - off + tax) * 100) / 100 };
  }
  function whoName() {
    var id = held ? held.stylist : state.stylist === 'any' ? null : state.stylist;
    return id ? STYLIST[id].name : 'Anyone';
  }
  function review() {
    $('sb-r-services').textContent = picked().map(function (s) { return s.name; }).join(', ') + ' (' + length(minutes()) + ')';
    $('sb-r-stylist').textContent = whoName() + (state.stylist === 'any' && held ? ' (first free)' : '');
    $('sb-r-when').textContent = held ? shortDay(held.date) + ', ' + clock(held.start) + '–' + clock(held.start + held.mins) : '–';
    var v = S4.form.values($('sb-details-form'));
    $('sb-r-contact').textContent = (v.first || '') + ' ' + (v.last || '') + ', ' + (v.email || '');
    promoShown();
  }
  function promoShown() {
    var on = !!(state.promo && CODES[state.promo] && CODES[state.promo].off);
    $('sb-applied').hidden = !on; $('sb-promo-open').hidden = on;
    if (on) { $('sb-applied-code').textContent = state.promo; $('sb-applied-text').textContent = CODES[state.promo].text + (totals().off ? '' : ' (not on this visit: it needs $' + CODES[state.promo].min + ' or more)'); }
  }
  var code = $('sb-code');
  code.addEventListener('input', function () { code.setCustomValidity(''); });
  $('sb-promo-form').addEventListener('s4-submit', function (e) {
    e.preventDefault();
    var c = code.value.trim().toUpperCase().replace(/\s+/g, ''), k = CODES[c], f = code.closest('.s4-text-field');
    var msg = !k ? 'That code isn’t one of ours. Check the spelling, or book without it.' : k.ended ? 'That code ended on ' + k.ended + '.' : (k.min && totals().sub < k.min) ? 'That code needs a visit of $' + k.min + ' or more.' : '';
    if (msg) { code.setCustomValidity(msg); f.setAttribute('data-error', msg); return; }
    state.promo = c; persist(); summary(); promoShown();
    S4.expand.close('sb-promo', 'applied'); $('sb-promo-form').reset();
    S4.snackbar({ text: c + ' applied, ' + usd.format(totals().off) + ' off', action: 'Undo', onAction: removePromo });
  });
  function removePromo() { state.promo = null; persist(); summary(); promoShown(); }
  $('sb-promo-remove').addEventListener('click', function () {
    var was = state.promo; removePromo();
    S4.snackbar({ text: was + ' removed', action: 'Undo', onAction: function () { state.promo = was; persist(); summary(); promoShown(); } });
  });

  /* the card: spaces every four digits, a Luhn check, an expiry that has not passed */
  var card = $('sb-card'), exp = $('sb-exp');
  card.addEventListener('input', function () {
    var digits = card.value.replace(/\D/g, '').slice(0, 19), at0 = card.selectionStart === card.value.length;
    var nice = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
    if (nice !== card.value && at0) card.value = nice;
    card.setCustomValidity(digits.length >= 13 && !luhn(digits) ? 'That card number has a typo. Check the digits.' : '');
  });
  function luhn(n) { var s = 0, alt = false; for (var i = n.length - 1; i >= 0; i--) { var d = +n[i]; if (alt) { d *= 2; if (d > 9) d -= 9; } s += d; alt = !alt; } return s % 10 === 0; }
  exp.addEventListener('input', function (e) {
    var v = exp.value.replace(/[^\d]/g, '').slice(0, 4);
    if (e.inputType !== 'deleteContentBackward' && v.length >= 3) exp.value = v.slice(0, 2) + '/' + v.slice(2);
    var m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(exp.value), now = new Date();
    exp.setCustomValidity(m && new Date(2000 + +m[2], +m[1], 1) <= new Date(now.getFullYear(), now.getMonth(), 1) ? 'That card has expired. Use another card.' : '');
  });
  $('sb-pay-form').addEventListener('s4-submit', function (e) {
    e.preventDefault();
    if (!held) { lostNote = 'Your time is no longer held. Pick a time again; everything else is kept.'; go(2); return; }
    var btn = $('sb-pay-button'), digits = String(e.detail.values.card).replace(/\D/g, ''), t = totals();
    $('sb-declined').hidden = true; btn.disabled = true; S4.transition.swap(btn, 'Paying…');
    fetchData(function () { if (/0002$/.test(digits)) throw new Error('declined'); return true; }, 1100).then(function () {
      btn.disabled = false; S4.transition.swap(btn, 'Pay ' + usd.format(t.total));
      done(t, digits.slice(-4));
    }, function (err) {
      btn.disabled = false; S4.transition.swap(btn, 'Pay ' + usd.format(t.total));
      if (err.message === 'offline') { S4.snackbar({ text: 'You’re offline, so nothing was charged. Try again when you’re back.', multiline: true, closable: true }); return; }
      showBox($('sb-declined'));
      $('sb-declined').scrollIntoView({ block: 'center', behavior: S4.motion.reduced() ? 'auto' : 'smooth' });
    });
  });

  /* ---------------- done: the booking and a calendar entry ---------------- */
  function done(t, last4) {
    var h = held; clearInterval(holdTimer); holdTimer = null; $('sb-hold').hidden = true;
    var v = S4.form.values($('sb-details-form')), ref = 'FF-' + (10000 + Math.floor(rand(h.date + h.start + v.email)() * 89999));
    var names = picked().map(function (s) { return s.name; }).join(', '), who = STYLIST[h.stylist].name;
    $('sb-d-ref').textContent = ref;
    $('sb-d-when').textContent = longDay(h.date) + ', ' + clock(h.start) + '–' + clock(h.start + h.mins);
    $('sb-d-stylist').textContent = who;
    $('sb-d-services').textContent = names;
    $('sb-d-paid').textContent = usd.format(t.total) + ' · card ending ' + last4;
    $('sb-done-text').textContent = 'We sent your confirmation to ' + v.email + (v.reminder === 'yes' ? ' and will text a reminder the day before.' : '.');
    var start = h.date.replace(/-/g, '') + 'T' + pad(Math.floor(h.start / 60)) + pad(h.start % 60) + '00';
    var endM = h.start + h.mins, end = h.date.replace(/-/g, '') + 'T' + pad(Math.floor(endM / 60)) + pad(endM % 60) + '00';
    var what = names + ' with ' + who + '. Booking ' + ref + '. Free to cancel or move up to 24 hours before.';
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fern and Fade//Booking//EN', 'BEGIN:VEVENT', 'UID:' + ref + '@fernandfade.example', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
      'DTSTART:' + start, 'DTEND:' + end, 'SUMMARY:Fern & Fade: ' + names, 'LOCATION:Fern & Fade\\, 418 E Washington St\\, Orlando', 'DESCRIPTION:' + what.replace(/,/g, '\\,'), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    $('sb-ics').href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
    $('sb-gcal').href = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Fern & Fade: ' + names) + '&dates=' + start + '/' + end + '&details=' + encodeURIComponent(what) + '&location=' + encodeURIComponent('418 E Washington St, Orlando');
    try { localStorage.removeItem(KEY); } catch (e) {}
    go(5);
    setTimeout(function () { S4.reward.done($('sb-mark')); }, 250);
  }

  /* ---------------- the summary beside the steps ---------------- */
  var lastTotal = null;
  function summary() {
    var list = picked();
    $('sb-lines').innerHTML = list.length ? list.map(function (s) { return '<li><span>' + esc(s.name) + '<span class="sb-line-time">' + length(s.mins) + '</span></span><span>' + usd.format(s.price) + '</span></li>'; }).join('')
      : '<li data-note><span>No services yet</span><span></span></li>';
    var when = held ? shortDay(held.date) + ', ' + clock(held.start) : state.slot && state.date ? shortDay(state.date) + ', ' + clock(state.slot.start) : state.date ? shortDay(state.date) + ', no time yet' : 'No time picked yet';
    var with_ = held ? ' with ' + STYLIST[held.stylist].name : state.stylist !== 'any' ? ' with ' + STYLIST[state.stylist].name : '';
    S4.transition.swap($('sb-sum-when'), when + with_ + (list.length ? ' · ' + length(minutes()) : ''));
    var t = totals();
    S4.transition.roll($('sb-subtotal'), usd.format(t.sub));
    $('sb-discount-row').hidden = !t.off;
    if (t.off) { $('sb-discount-label').textContent = 'Promo ' + state.promo; S4.transition.roll($('sb-discount'), '−' + usd.format(t.off)); }
    S4.transition.roll($('sb-tax'), usd.format(t.tax));
    S4.transition.roll($('sb-total'), usd.format(t.total));
    if (lastTotal !== t.total) { S4.transition.swap($('sb-pay-button'), 'Pay ' + usd.format(t.total)); lastTotal = t.total; }
    $('sb-hold-slot').textContent = held ? clock(held.start) : 'your time';
  }

  /* go: draw what was kept, then load the first list */
  if (state.services.length) $('sb-services-status').textContent = state.services.length + (state.services.length === 1 ? ' service, ' : ' services, ') + length(minutes());
  summary();
  servicesLoad();
})();
