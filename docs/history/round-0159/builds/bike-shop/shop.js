/* Tinker Street Cycles: one screen for a two-stand bike shop. Everything is kept in this browser (localStorage), nothing is sent.
   A bike is in one place at a time: 'line' (waiting its turn), 'stand' (being worked on), 'parts', 'ready', 'gone' (picked up). */
S4.theme.restore('bikeshop-theme', { mode: 'system', corners: 'soft', headings: 'tight', energy: 'calm' }, { only: ['mode'] });

var KEY = 'bikeshop-data', B = SHOP_BIKE, app = document.querySelector('.s4-app');
var HOUR = 36e5, DAY = 24 * HOUR;
function $(id) { return document.getElementById(id); }
function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function copy(o) { return JSON.parse(JSON.stringify(o)); }

/* ---------- days and times, as the shop says them ---------- */
function dayStart(t, add) { var d = new Date(t); d.setHours(0, 0, 0, 0); if (add) d.setDate(d.getDate() + add); return d.getTime(); }
function at(add, h, m) { var d = new Date(dayStart(Date.now(), add)); d.setHours(h, m || 0); return d.getTime(); }
function clock(t) { return new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(':00', '').replace(/\s/g, '\u00a0'); }
function dayWord(t) {
  var n = Math.round((dayStart(t) - dayStart(Date.now())) / DAY);
  if (n === 0) return 'today'; if (n === 1) return 'tomorrow'; if (n === -1) return 'yesterday';
  return new Date(t).toLocaleDateString('en-US', n > 1 && n < 7 ? { weekday: 'long' } : { weekday: 'short', month: 'short', day: 'numeric' });
}
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function when(t) { var w = dayWord(t); return w === 'today' ? clock(t) : cap(w) + ', ' + clock(t); }
function iso(t) { var d = new Date(t); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function hhmm(t) { var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
function stamp(day, time) { var a = day.split('-'), b = time.split(':'); return new Date(+a[0], a[1] - 1, +a[2], +b[0], +b[1]).getTime(); }

/* ---------- made-up bikes, promised around the hour the page is first opened ---------- */
function examples() {
  var now = Date.now(), half = Math.ceil(now / (HOUR / 2)) * (HOUR / 2), T = function (h) { return Math.max(at(0, 0, 30), Math.min(at(0, 23, 30), half + h * HOUR)); };
  var list = [
    ['Hannah Lee', '555-0118', 'Trek FX 2', 'city', 'blue', 'Front brake rubs, new pads', T(-1), 0, 'ready'],
    ['Gus Albright', '555-0164', 'Woom 4', 'kids', 'pink', 'Flat, back wheel', T(-0.5) - 60000 * 15, null, 'line'],
    ['Tomás Rivera', '555-0131', 'Brompton', 'folding', 'orange', 'Gears slip in second', T(1), 1, 'stand'],
    ['Priya Nair', '555-0142', 'Surly Cross-Check', 'road', 'green', 'Bottom bracket creaks, true the back wheel', T(2.5), 0, 'stand'],
    ['Walt Jankowski', '555-0109', 'Rockhopper', 'mountain', 'plain', 'New chain and cassette', T(3), 1, 'parts', '8-speed cassette', at(0, 12)],
    ['Mei Tanaka', '555-0187', 'Tern Cargo Bike', 'cargo', 'yellow', 'Brakes squeal with the kids on board', T(3.5), 0, 'line'],
    ['Oluwaseun Adeyemi-Carrington', '555-0156', 'Cannondale Synapse', 'road', 'teal', 'Tune-up before Saturday’s ride', at(1, 17), null, 'line'],
    ['Bea Novak', '555-0193', 'Old Raleigh Three-Speed', 'city', 'plain', 'Bent wheel, wants to know if it’s worth it', at(2, 12), 1, 'line'],
    ['Ruth Feldman', '555-0125', 'Aventon Level', 'electric', 'blue', 'Back brake won’t bite', at(3, 17), 0, 'parts', 'Brake rotor, 180 mm', at(2, 12)],
    ['Cal Dunleavy', '555-0170', 'Kona Process', 'mountain', 'orange', 'Safety check', at(1, 12), 1, 'ready'],
    ['Marcus Webb', '555-0113', 'Bianchi', 'road', 'teal', 'New bar tape and cables', at(-6, 17), 0, 'gone'],
    ['Priya Nair', '555-0142', 'Surly Cross-Check', 'road', 'green', 'Flat, front wheel', at(-40, 12), 1, 'gone'],
    ['Ines Duarte', '', 'Specialized Sirrus', 'city', 'pink', 'Tune-up', at(-9, 12), 0, 'gone']
  ];
  return list.map(function (r, i) {
    var b = { id: 'b' + (401 + i), tag: 401 + i, name: r[0], phone: r[1], bike: r[2], kind: r[3], paint: r[4], job: r[5], due: r[6], who: r[7], at: r[8], part: r[9] || '', partDue: r[10] || null, log: [] };
    var day = r[8] === 'gone' ? r[6] - 2 * DAY : at(-1 - i % 2, 9 + i % 6, i * 7 % 60);
    b.log.push({ t: day, w: 'Taken in' });
    if (b.at === 'stand') b.log.push({ t: Math.min(now, now - (i % 3 + 1) * 20 * 60000), w: 'On the stand', m: b.who });
    if (b.at === 'parts') b.log.push({ t: day + 2 * HOUR, w: 'Waiting for ' + lower(b.part) });
    if (b.at === 'ready') b.log.push({ t: day + 5 * HOUR, w: 'Finished', m: b.who });
    if (b.at === 'gone') b.log.push({ t: r[6] - HOUR, w: 'Finished', m: b.who }, { t: r[6], w: 'Picked up' });
    return b;
  });
}
function lower(s) { return /^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; }

/* ---------- keeping it ---------- */
var db = null;
function load() {
  var raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
  if (raw && Array.isArray(raw.bikes) && raw.shop) return raw;
  return { shop: { name: 'Tinker Street Cycles', stands: ['Marta', 'Dev'] }, bikes: examples() };
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); $('not-saving').hidden = true; } catch (e) { $('not-saving').hidden = false; } }
db = load();

/* ---------- what a bike is called ---------- */
function bike(id) { return db.bikes.filter(function (b) { return b.id === id; })[0]; }
function man(i) { return db.shop.stands[i]; }
function first(b) { return b.name.trim().split(/\s+/)[0]; }
function thing(b) { return b.bike || B.kinds[b.kind].name; }
function named(b) { return first(b) + '’s ' + thing(b); }          /* Priya’s Surly Cross-Check */
function said(b) { return first(b) + '’s ' + (b.bike || B.kinds[b.kind].word); }   /* the same, inside a sentence */
function byDue(a, b) { return a.due - b.due || a.tag - b.tag; }
function where(place) { return db.bikes.filter(function (b) { return b.at === place; }).sort(byDue); }
function onStand(i) { return where('stand').filter(function (b) { return b.who === i; })[0]; }
function nextFor(i) { return where('line').filter(function (b) { return b.who === i || b.who === null; })[0]; }
function late(b) { return b.due < Date.now() && b.at !== 'ready' && b.at !== 'gone'; }
function status(b) {
  var w = { line: 'In Line', stand: 'With ' + man(b.who), parts: 'Needs Parts', ready: 'Ready', gone: 'Picked Up' }[b.at];
  var tone = { stand: 'primary', parts: 'warning', ready: 'success' }[b.at];
  if (late(b)) { tone = 'error'; w = 'Late · ' + (b.at === 'stand' ? man(b.who) : w); }
  return '<span class="s4-status"' + (tone ? ' data-tone="' + tone + '"' : '') + '>' + esc(w) + '</span>';
}

/* ---------- drawing: a part is written only when its words changed, and focus finds its way back ---------- */
function paint(el, html) {
  if (el._html === html) return;
  var a = document.activeElement, had = el.contains(a), key = had && a.dataset.key;
  if (had) S4.util.release(el, el.closest('section'));
  el.innerHTML = el._html = html;
  var back = key && el.querySelector('[data-key="' + key + '"]');
  if (back) back.focus({ preventScroll: true });
}
function list(box, rows, draw) {
  paint($(box), rows.map(draw).join(''));
  S4.states.set($(box).closest('.s4-states'), rows.length ? 'ready' : 'empty');
}
function opener(b, cls, words) { return '<button class="ts-open ' + cls + '" type="button" data-page-open="ticket" data-page-id="' + b.id + '" data-key="open-' + b.id + '">' + esc(words) + '</button>'; }
function act(b, what, words, attrs) { return '<button class="s4-button" type="button" data-act="' + what + '" data-id="' + b.id + '" data-key="' + what + '-' + b.id + '" ' + (attrs || 'data-variant="tonal"') + '>' + esc(words) + '</button>'; }
var QUIET = 'data-variant="text" data-color="neutral"';
function phone(b) { return b.phone ? '<a href="tel:' + esc(b.phone.replace(/[^\d+]/g, '')) + '" class="s4-num">' + esc(b.phone) + '</a>' : ''; }

function hangTag(b) {
  return '<li><button class="s4-card ts-hang" type="button" data-page-open="ticket" data-page-id="' + b.id + '" data-key="hang-' + b.id + '">' + B.hung(b.kind, b.paint) +
    '<span class="ts-tag"><span class="s4-title-small s4-emphasized s4-num">' + when(b.due) + '</span><span class="s4-body-small ts-tag-who">' + esc(named(b)) + '</span>' + status(b) + '</span></button></li>';
}
function slip(b, facts, acts) {
  return '<li class="ts-slip" data-id="' + b.id + '">' + B.side(b.kind, b.paint) + '<div class="ts-slip-words"><h3 class="s4-title-small">' + opener(b, '', named(b)) + '</h3>' +
    '<p class="s4-body-medium">' + esc(b.job) + '</p><p class="s4-body-small ts-quiet">' + facts + '</p>' + (late(b) ? '<div>' + status(b) + '</div>' : '') + '</div><div class="ts-slip-acts">' + acts + '</div></li>';
}
function promised(b) { return 'Promised for <span class="s4-num">' + (dayWord(b.due) === 'today' ? '' : dayWord(b.due) + ', ') + clock(b.due) + '</span>'; }
function drawStand(i) {
  var b = onStand(i), n = nextFor(i);
  $('stand-h-' + i).textContent = man(i) + '’s Stand';
  paint($('stand-' + i), b ?
    B.stand(b.kind, b.paint) + '<div class="ts-stand-words"><h3 class="s4-title-large">' + opener(b, '', named(b)) + '</h3><p class="s4-body-large">' + esc(b.job) + '</p><p class="s4-body-medium ts-quiet">' + promised(b) + '</p>' + (late(b) ? '<div>' + status(b) + '</div>' : '') +
      '<div class="s4-row">' + act(b, 'finish', 'Finished') + '<button class="s4-button" type="button" ' + QUIET + ' data-expand="part-' + i + '" data-key="part-' + b.id + '">Needs a Part</button></div></div>' :
    B.stand() + '<div class="ts-stand-words"><h3 class="s4-title-large">Stand Is Free</h3>' + (n ?
      '<p class="s4-body-large">Next in line is ' + esc(said(n)) + ': ' + esc(lower(n.job)) + '.</p><p class="s4-body-medium ts-quiet">' + promised(n) + '</p><div class="s4-row"><button class="s4-button" data-variant="tonal" type="button" data-act="start" data-id="' + n.id + '" data-stand="' + i + '" data-key="start-here">Start ' + esc(named(n)) + '</button></div>' :
      '<p class="s4-body-large">No bike in line for ' + esc(man(i)) + '.</p>') + '</div>');
}
function lead() {
  var end = dayStart(Date.now(), 1), today = dayStart(Date.now());
  var due = db.bikes.filter(function (b) { return b.at !== 'gone' && b.due < end && !(b.at === 'ready' && b.due < today); }).sort(byDue);
  var open = due.filter(function (b) { return b.at !== 'ready'; }), done = due.length - open.length, n = open[0], words;
  var title = due.length ? due.length + (due.length === 1 ? ' Bike' : ' Bikes') + ' Promised Today' : 'Nothing Promised Today';
  var place = n && { line: 'still in line', stand: 'on ' + man(n.who) + '’s stand', parts: 'waiting for a part' }[n.at];
  if (n) words = (done ? done + (done === 1 ? ' is' : ' are') + ' ready. ' : '') + (late(n) ? said(n) + ' was promised for ' : 'Next out is ' + said(n) + ', promised for ') + (dayWord(n.due) === 'today' ? '' : dayWord(n.due) + ', ') + clock(n.due) + (late(n) ? ' and is ' : ' and ') + place + '.';
  else if (due.length) words = due.length === 1 ? 'It’s ready to go home.' : 'Every one of them is ready to go home.';
  else {
    n = db.bikes.filter(function (b) { return b.at !== 'gone' && b.at !== 'ready'; }).sort(byDue)[0];
    words = n ? 'Next out is ' + said(n) + ', ' + dayWord(n.due) + ' at ' + clock(n.due) + '.' : 'A bike you take in shows up here.';
  }
  paint($('lead-day'), esc(new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })));
  paint($('lead-title'), title); paint($('lead-next'), esc(words));
  list('wall', due, hangTag);
}
function render() {
  document.title = db.shop.name;
  document.querySelector('[data-view="floor"]').dataset.title = db.shop.name;
  if (!S4.pages.current(app)) document.querySelector('.s4-app-bar-title').textContent = db.shop.name;
  lead(); drawStand(0); drawStand(1);
  list('parts', where('parts'), function (b) { return slip(b, esc(b.part) + (b.partDue ? ', due ' + esc(dayWord(b.partDue)) : ''), act(b, 'arrived', 'Part Is In')); });
  list('line', where('line'), function (b) { return slip(b, promised(b) + ' · ' + (b.who === null ? 'Whoever is free' : 'For ' + esc(man(b.who))), act(b, 'pick', 'Start', 'data-variant="tonal" aria-haspopup="menu"')); });
  list('ready', where('ready'), function (b) { return slip(b, (phone(b) ? 'Call ' + phone(b) : 'No phone number') + ' · Tag <span class="s4-num">' + b.tag + '</span>', act(b, 'collect', 'Picked Up')); });
  S4.states.set($('floor'), db.bikes.some(function (b) { return b.at !== 'gone'; }) ? 'ready' : 'empty');
  document.querySelectorAll('#start-menu .s4-menu-item, #t-who option[value="0"], #t-who option[value="1"], #in-who option[value="0"], #in-who option[value="1"]').forEach(function (o) {
    var i = +o.getAttribute('value');
    if (o.tagName === 'OPTION') { o.textContent = man(i); return; }
    o.querySelector('.s4-menu-item-text').firstChild.data = man(i) + '’s Stand';
    o.querySelector('.s4-menu-item-supporting').textContent = onStand(i) ? said(onStand(i)) + ' goes back in line' : 'Free now';
  });
  look(); ticket();
}

/* ---------- moving bikes: every step keeps the bikes as they were, so Undo puts back just those ---------- */
function put(was) {
  Object.keys(was).forEach(function (id) {
    var i = db.bikes.findIndex(function (b) { return b.id === id; }), b = was[id] && copy(was[id]);
    if (!b) { if (i >= 0) db.bikes.splice(i, 1); return; }
    if (b.at === 'stand') { var o = onStand(b.who); if (o && o.id !== id && !was[o.id]) o.at = 'line'; }   /* someone else has the stand by now */
    if (i >= 0) db.bikes[i] = b; else db.bikes.push(b);
  });
  save(); render();
  if (was[shown] && S4.pages.current(app)) fill(bike(shown));
}
function step(text, ids, change) {
  var before = {}, after = {};
  ids.forEach(function (id) { before[id] = bike(id) ? copy(bike(id)) : null; });
  change();
  ids.forEach(function (id) { after[id] = bike(id) ? copy(bike(id)) : null; });
  save(); render();
  S4.snackbar({ text: text, undo: function () { put(before); }, redo: function () { put(after); } });
}
function note(b, w, m) { b.log.push({ t: Date.now(), w: w, m: m == null ? null : m }); }
function start(id, i) {
  var b = bike(id), o = onStand(i);
  if (!b || o === b) return;
  step(said(b) + ' went on ' + man(i) + '’s stand' + (o ? '. ' + said(o) + ' went back in line.' : ''), o ? [id, o.id] : [id], function () {
    if (o) { o.at = 'line'; note(o, 'Back in line'); }
    b.at = 'stand'; b.who = i; b.part = ''; b.partDue = null; note(b, 'On the stand', i);
  });
}
var MOVES = {
  finish: function (b) { step(said(b) + ' is ready', [b.id], function () { b.at = 'ready'; note(b, 'Finished', b.who); }); },
  arrived: function (b) { step('Part in. ' + said(b) + ' is back in line.', [b.id], function () { note(b, cap(b.part || 'part') + ' came in'); b.at = 'line'; b.part = ''; b.partDue = null; }); },
  back: function (b) { step(said(b) + ' went back in line', [b.id], function () { b.at = 'line'; note(b, 'Back in line'); }); },
  collect: function (b) { step(said(b) + ' went home', [b.id], function () { b.at = 'gone'; note(b, 'Picked up'); }); },
  remove: function (b) { S4.pages.back(app); step('Ticket ' + b.tag + ' deleted', [b.id], function () { db.bikes.splice(db.bikes.indexOf(b), 1); }); }
};
var picking = null;
document.addEventListener('click', function (e) {
  var btn = e.target.closest('[data-act]'); if (!btn) return;
  var b = bike(btn.dataset.id), what = btn.dataset.act; if (!b) return;
  if (what === 'pick') { picking = b.id; S4.menu.open($('start-menu'), btn); }
  else if (what === 'start') start(b.id, +btn.dataset.stand);
  else MOVES[what](b);
});
$('start-menu').addEventListener('s4-select', function (e) { if (picking) start(picking, +e.detail.value); picking = null; });

/* a part that is missing: asked for right under the bike it is for */
function partForm(key, whose) {
  var box = $('part-' + key);
  box.innerHTML = '<form class="s4-expand-body s4-form" method="post"><div class="s4-form-row"><div class="s4-text-field"><input id="pn-' + key + '" name="part" required data-msg-required="Name the part." autocomplete="off"><label for="pn-' + key + '">Which Part</label></div>' +
    '<div class="s4-text-field"><label for="pd-' + key + '">Due In (Optional)</label><input id="pd-' + key + '" name="due" type="date"></div></div>' +
    '<div class="s4-expand-actions"><button class="s4-button" data-variant="text" type="button" data-expand-close="cancel">Cancel</button><button class="s4-button" data-variant="tonal" type="submit">Set Aside</button></div></form>';
  box.firstChild.addEventListener('s4-submit', function (e) {
    e.preventDefault();
    var b = whose(), v = e.detail.values, form = this; if (!b) return;
    S4.expand.close('part-' + key, 'save');
    step(said(b) + ' is set aside for ' + lower(v.part), [b.id], function () { b.at = 'parts'; b.part = v.part.trim(); b.partDue = v.due ? stamp(v.due, '12:00') : null; note(b, 'Waiting for ' + lower(b.part)); });
    form.reset();
  });
}
partForm('0', function () { return onStand(0); }); partForm('1', function () { return onStand(1); }); partForm('ticket', function () { return bike(shown); });

/* ---------- finding a customer: by name, phone, bike or tag, picked-up bikes too ---------- */
var query = '';
function plain(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function look() {
  var q = plain(query).trim(), on = !!q;
  $('found').hidden = !on; $('floor').hidden = on;
  if (!on) return;
  var digits = q.replace(/\D/g, ''), words = q.split(/\s+/);
  var hits = db.bikes.filter(function (b) {
    var hay = plain([b.name, b.bike, B.kinds[b.kind].name, b.tag, b.job].join(' '));
    return words.every(function (w) { return hay.indexOf(w) >= 0; }) || (digits.length > 2 && digits.length === q.replace(/[\s().+-]/g, '').length && b.phone.replace(/\D/g, '').indexOf(digits) >= 0);
  }).sort(function (a, b) { return (a.at === 'gone') - (b.at === 'gone') || b.due - a.due; });
  $('found-h').textContent = hits.length === 1 ? '1 Bike Found' : hits.length + ' Bikes Found';
  list('found-list', hits, foundRow);
}

function foundRow(b) {
  return '<li><button class="s4-list-item" type="button" data-page-open="ticket" data-page-id="' + b.id + '" data-key="found-' + b.id + '"><span class="s4-list-content"><span class="s4-list-headline">' + esc(b.name) + '</span><span class="s4-list-supporting">' + esc(thing(b)) + ' · Tag ' + b.tag + (b.phone ? ' · ' + esc(b.phone) : '') + '</span></span><span class="s4-list-trailing">' + status(b) + '</span></button></li>';
}
$('find').addEventListener('s4-change', function (e) { query = e.detail.value || ''; look(); if (query) S4.util.say($('found-h').textContent); });
$('found-clear').addEventListener('click', function () { document.querySelector('#find .s4-search-clear').click(); });

/* ---------- one ticket ---------- */
var shown = null;
var KIND_OPTIONS = Object.keys(B.kinds).map(function (k) { return '<option value="' + k + '">' + B.kinds[k].name + '</option>'; }).join('');
var PAINT_OPTIONS = Object.keys(B.paints).map(function (k) { return '<option value="' + k + '">' + B.paints[k].name + '</option>'; }).join('');
['t-kind', 'in-kind'].forEach(function (id) { $(id).innerHTML = KIND_OPTIONS; }); ['t-paint', 'in-paint'].forEach(function (id) { $(id).innerHTML = PAINT_OPTIONS; });
$('in-kind').value = 'city';

function ticket() {
  var b = bike(shown); if (!b) return;
  paint($('t-draw'), B.side(b.kind, b.paint));
  $('t-title').textContent = named(b);
  paint($('t-facts'), 'Tag <span class="s4-num">' + b.tag + '</span> · ' + esc(b.name) + (phone(b) ? ' · ' + phone(b) : ''));
  paint($('t-status'), status(b) + '<span class="s4-body-medium">' + (b.at === 'parts' ? esc(b.part) + (b.partDue ? ', due ' + esc(dayWord(b.partDue)) : '') : b.at === 'gone' ? 'Went home ' + esc(dayWord(b.log[b.log.length - 1].t)) : promised(b)) + '</span>');
  var FILL = 'data-variant="filled"', needs = '<button class="s4-button" type="button" ' + QUIET + ' data-expand="part-ticket" data-key="needs">Needs a Part</button>', acts;
  if (b.at === 'line') {
    var i = b.who === null ? (onStand(0) && !onStand(1) ? 1 : 0) : b.who;
    acts = [i, 1 - i].map(function (m, n) { return act(b, 'start', 'Start on ' + man(m) + '’s Stand', (n ? 'data-variant="tonal"' : FILL) + ' data-stand="' + m + '"').replace('data-key="start-', 'data-key="start-' + m + '-'); }).join('') + needs;
  } else if (b.at === 'stand') acts = act(b, 'finish', 'Finished', FILL) + needs + act(b, 'back', 'Put Back in Line', QUIET);
  else if (b.at === 'parts') acts = act(b, 'arrived', 'Part Is In', FILL);
  else if (b.at === 'ready') acts = act(b, 'collect', 'Picked Up', FILL) + act(b, 'back', 'Put Back in Line', QUIET);
  else acts = act(b, 'back', 'Take It In Again');
  paint($('t-acts'), acts + act(b, 'remove', 'Delete Ticket', QUIET));
  paint($('t-log'), b.log.slice().reverse().map(function (l) { return '<li><div class="s4-list-item"><span class="s4-list-content"><span class="s4-list-headline">' + esc(l.w) + (l.m == null ? '' : ', ' + esc(man(l.m))) + '</span></span><span class="s4-list-trailing">' + esc(when(l.t)) + '</span></div></li>'; }).join(''));
}
function fill(b) {
  $('t-job').value = b.job; $('t-name').value = b.name; $('t-phone').value = b.phone; $('t-bike').value = b.bike;
  $('t-kind').value = b.kind; $('t-paint').value = b.paint; $('t-who').value = b.who === null ? '' : String(b.who); $('t-day').value = iso(b.due);
  S4.ready.then(function () { S4.timeField.set($('t-time-field'), hhmm(b.due)); S4.datePicker.refresh($('t-day')); });
}
document.querySelector('[data-page="ticket"]').addEventListener('s4-open', function (e) {
  var b = bike(e.detail.id);
  if (!b) { e.preventDefault(); return; }
  shown = b.id; this.dataset.title = 'Tag ' + b.tag;
  $('part-ticket').hidden = true;
  fill(b);
  ticket();
});
$('t-form').addEventListener('s4-save', function (e) {
  var b = bike(shown), v = e.detail.values, before = {}, after = {}; if (!b) return;
  before[b.id] = copy(b);
  b.job = v.job.trim(); b.name = v.name.trim(); b.phone = v.phone.trim(); b.bike = v.bike.trim(); b.kind = v.kind; b.paint = v.paint;
  if (v.day && v.time) b.due = stamp(v.day, v.time);
  var who = v.who === '' ? null : +v.who;
  if (b.at !== 'stand') b.who = who;
  else if (who !== null && who !== b.who) { start(b.id, who); return; }   /* another stand: the bike moves there, and that has its Undo */
  $('t-who').value = b.who === null ? '' : String(b.who);
  save(); render();
  after[b.id] = copy(b);
  if (JSON.stringify(before) !== JSON.stringify(after)) S4.undo.add({ label: 'Ticket ' + b.tag + ' changed', undo: function () { put(before); }, redo: function () { put(after); } });
});

/* ---------- taking a bike in ---------- */
function drawIntake() { paint($('in-draw'), B.side($('in-kind').value, $('in-paint').value)); }
function setDue(t) { $('in-day').value = iso(t); S4.datePicker.refresh($('in-day')); S4.timeField.set($('in-time-field'), hhmm(t)); }
function quickDays() {
  paint($('in-days'), [0, 1, 2, 3].map(function (n) { var t = at(n, 17); return '<button class="s4-chip" data-type="suggestion" type="button" data-day="' + n + '">' + cap(dayWord(t)) + '</button>'; }).join(''));
}
$('in-days').addEventListener('click', function (e) {
  var c = e.target.closest('[data-day]'); if (!c) return;
  var n = +c.dataset.day, t = at(n, 17), now = Date.now();
  if (!n && t < now + HOUR) t = Math.min(at(0, 23, 30), Math.ceil((now + HOUR) / (HOUR / 2)) * (HOUR / 2));   /* late in the day: an hour from now */
  setDue(t); $('in-time-field').removeAttribute('data-error');
});
function people() {   /* everyone the shop has seen, once, with the bike they brought last */
  var seen = {};
  db.bikes.slice().sort(function (a, b) { return b.due - a.due; }).forEach(function (b) { var k = plain(b.name) + b.phone; if (!seen[k]) seen[k] = b; });
  return Object.keys(seen).map(function (k) { return seen[k]; });
}
$('in-name-field').addEventListener('s4-change', function (e) {
  var b = bike(e.detail.value); if (!b) return;
  S4.combobox.set(this, b.name); $('in-name').value = b.name;
  $('in-phone').value = b.phone; $('in-bike').value = b.bike; $('in-kind').value = b.kind; $('in-paint').value = b.paint; drawIntake();
});
$('in-form').addEventListener('change', drawIntake);
$('in-time-field').addEventListener('s4-change', function () { this.removeAttribute('data-error'); });
$('in-form').addEventListener('s4-submit', function (e) {
  e.preventDefault();
  var v = e.detail.values, jobs = [].map.call(document.querySelectorAll('#in-jobs [aria-pressed="true"]'), function (c) { return c.value; });
  var more = (v.more || '').trim(), due = v.day && v.time ? stamp(v.day, v.time) : NaN, ok = true;
  if (!jobs.length && !more) { $('in-more').closest('.s4-text-field').setAttribute('data-error', 'Tap a job above, or write what they said.'); ok = false; }
  if (!(due > Date.now())) { $('in-time-field').setAttribute('data-error', v.time ? 'That time has passed. Pick a later one.' : 'Pick a time.'); ok = false; }
  if (!ok) return;
  var job = jobs.map(function (j, i) { return i ? j.toLowerCase() : j; }).join(', ') + (jobs.length && more ? '. ' : '') + (jobs.length ? cap(more) : more);
  var tag = db.bikes.reduce(function (m, b) { return Math.max(m, b.tag); }, 400) + 1;
  var b = { id: 'b' + tag, tag: tag, name: v.name.trim(), phone: (v.phone || '').trim(), bike: (v.bike || '').trim(), kind: v.kind, paint: v.paint, job: job, due: due, who: v.who === '' ? null : +v.who, at: 'line', part: '', partDue: null, log: [] };
  note(b, 'Taken in');
  S4.sheet.close('intake', 'save');
  if (query) $('found-clear').click();
  step(said(b) + ' is in. Tie on tag ' + tag + '.', [b.id], function () { db.bikes.push(b); });
  resetIntake();
});
$('in-jobs').addEventListener('s4-change', function () { $('in-more').closest('.s4-text-field').removeAttribute('data-error'); });
$('in-more').addEventListener('input', function () { this.closest('.s4-text-field').removeAttribute('data-error'); });
function resetIntake() {
  $('in-form').reset(); S4.combobox.set($('in-name-field'), '');
  document.querySelectorAll('#in-jobs [aria-pressed]').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
  $('in-kind').value = 'city'; setDue(at(1, 17)); quickDays(); drawIntake();
}

/* ---------- the shop's own names, and the examples ---------- */
document.querySelector('[data-page="shop"]').addEventListener('s4-open', function () {
  $('s-shop').value = db.shop.name; $('s-m0').value = man(0); $('s-m1').value = man(1); count();
});
function count() {
  var n = db.bikes.length;
  $('s-count').textContent = (n === 1 ? '1 ticket is' : n + ' tickets are') + ' kept in this browser on this device. A phone and the shop computer each keep their own.';
  $('clear-all').hidden = !n; $('examples').hidden = !!n;
}
$('shop-form').addEventListener('s4-save', function (e) { var v = e.detail.values; db.shop = { name: v.shop.trim(), stands: [v.m0.trim(), v.m1.trim()] }; save(); render(); });
function swapAll(text, bikes) {
  var was = db.bikes, set = function (l) { db.bikes = l; save(); render(); count(); };
  S4.util.release($('clear-all').parentElement, $('s-data').closest('section'));
  set(bikes); S4.snackbar({ text: text, undo: function () { set(was); }, redo: function () { set(bikes); } });
}
$('clear-all').addEventListener('click', function () { swapAll('Every bike cleared', []); });
$('examples').addEventListener('click', function () { swapAll('Example bikes are back', examples()); });

/* ---------- starting up ---------- */
$('undo').addEventListener('click', function () { S4.undo(); });
document.addEventListener('s4-undo', function () { $('undo').disabled = !S4.undo.can; });
S4.commands.add([{ id: 'take-in', label: 'Take In a Bike', icon: 'add', shortcut: 'alt+n', run: function () { S4.sheet.open('intake'); } }]);
window.addEventListener('storage', function (e) { if (e.key === KEY && e.newValue) { db = load(); render(); } });   /* the same shop open in another tab */
render();
S4.ready.then(function () {
  S4.combobox.source($('in-name-field'), function (q) {
    var w = plain(q).trim();
    return Promise.resolve(people().filter(function (b) { return plain(b.name).indexOf(w) >= 0; }).slice(0, 6).map(function (b) { return { value: b.id, label: b.name, supporting: thing(b) + (b.phone ? ' · ' + b.phone : '') }; }));
  });
  resetIntake(); save();
  /* a promise turns late by itself: look again each minute, and write only what changed */
  if (!navigator.webdriver) setInterval(render, 60000);
});
