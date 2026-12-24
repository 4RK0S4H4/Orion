(function () {
  'use strict';
  var F = window.Fathom, app = document.getElementById('app'), $ = function (id) { return document.getElementById(id); };
  S4.theme.restore('fathom-theme', { mode: 'system', seed: '#ff5a1f', variant: 'fidelity', display: '"Anybody", Inter, system-ui, sans-serif', energy: 'calm' }, { only: ['mode'] });
  S4.icon.add({ stop: '<rect x="5" y="5" width="14" height="14" rx="4" fill="currentColor"/>' });

  /* ---------- saved ---------- */
  var KEY = 'fathom-data', saved = { set: { sound: true, buzz: true, guide: true, awake: true }, units: 'm', approved: false, tables: {} };
  try { var old = JSON.parse(localStorage.getItem(KEY) || 'null'); if (old) { saved.units = old.units || 'm'; saved.approved = !!old.approved; saved.tables = old.tables || {}; saved.safe = old.safe; Object.assign(saved.set, old.set); } } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} }

  /* ---------- small words ---------- */
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function clock(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  var FORMAT = {};
  function day(iso, o) { var k = o ? JSON.stringify(o) : ''; return (FORMAT[k] || (FORMAT[k] = new Intl.DateTimeFormat('en-GB', o || { day: 'numeric', month: 'short' }))).format(new Date(iso + 'T12:00:00')); }
  function sub(s) { return esc(s).replace(/\b(CO|O)2\b/g, '$1<sub>2</sub>'); }
  var UNIT = { m: [1, 'm', 1, 'meters'], ft: [3.28084, 'ft', 0, 'feet'], fm: [0.546807, 'fm', 1, 'fathoms'] };
  function depth(m) { var u = UNIT[saved.units]; return (m * u[0]).toFixed(u[2]); }
  function depthU(m) { return depth(m) + '\u00a0' + UNIT[saved.units][1]; }
  function round(m) { var u = UNIT[saved.units]; return Math.round(m * u[0]) + '\u00a0' + u[1]; }

  /* ---------- pressure: how much air is left in a letter ----------
     Lung volume at depth d is 1 / (1 + d / 10) of what it was at the surface (Boyle). The face's width runs from 150 at the
     surface to its narrowest, 50, where a fifth of the air is left: 40 m. */
  function air(m) { return Math.max(50, Math.min(150, 150 - 125 * (1 - 1 / (1 + m / 10)))); }
  var W = [[50, .28, .15], [60, .35, .16], [67, .39, .17], [75, .45, .19], [87, .52, .2], [100, .61, .22], [125, .77, .26], [150, .94, .3]];   /* the advance of a digit and a colon, in ems, at each width */
  function advance(text, w) {
    var i = 1; while (i < W.length - 1 && W[i][0] < w) i++;
    var a = W[i - 1], b = W[i], k = (w - a[0]) / (b[0] - a[0]), d = a[1] + (b[1] - a[1]) * k, c = a[2] + (b[2] - a[2]) * k, sum = 0;
    for (var j = 0; j < text.length; j++) sum += /\d/.test(text[j]) ? d : c;
    return sum;
  }
  function setDepth(node, m, unit) {
    node.style.setProperty('--fm-w', air(m).toFixed(1));
    var t = depth(m); if (node.firstChild && node.firstChild.nodeType === 3) node.firstChild.data = t; else node.textContent = t;
    if (unit && !node.querySelector('small')) node.append(el('small', '', UNIT[saved.units][1]));
  }

  /* ---------- drawings ---------- */
  function shapePath(d, w, h, scale) {
    var s = d.shape, N = 24, p = 'M0 0';
    for (var i = 1; i < N; i++) { var t = s.end * i / N; p += 'L' + (w * i / N).toFixed(1) + ' ' + (h * s.at(t) / scale).toFixed(1); }
    return p + 'L' + w + ' 0Z';
  }
  function thumb(d) { return '<svg class="fm-shape fm-water" viewBox="0 0 56 40" aria-hidden="true" focusable="false"><path d="' + shapePath(d, 56, 40, 40) + '"/></svg>'; }
  function holds(box, list, o) {
    /* list: [{ hold, rest, first, got }]; every column hangs as deep as the hold was long */
    o = o || {}; var max = o.max || Math.max.apply(null, list.map(function (r) { return r.got || r.hold; })), h = '';
    list.forEach(function (r, i) {
      var len = r.got || r.hold;
      h += '<i style="--h:' + len + ';--d:' + (len / max).toFixed(3) + '">' + (o.live ? '<u></u>' : '') + (r.first && r.first < len ? '<s style="--from:' + (100 * r.first / len).toFixed(1) + '%"></s>' : '') + '</i>';
      if (i < list.length - 1) h += '<b style="--h:' + r.rest + '"></b>';
    });
    box.innerHTML = h;
  }

  /* ---------- the plan ---------- */
  function plan() {
    return F.plan.map(function (p) { var c = saved.approved && F.change[p.date]; return c ? Object.assign({}, p, c, { changed: true }) : p; });
  }
  function drawPlan() {
    var rows = plan().map(function (p) {
      var now = p.date === F.today, done = p.done || (now && saved.tables[F.today]);
      return '<li><div class="s4-list-item"><span class="s4-list-leading fm-plan-day s4-label-large">' + day(p.date, { weekday: 'short', day: 'numeric' }) + '</span><span class="s4-list-content"><span class="s4-list-headline">' + sub(p.what) +
        '</span><span class="s4-list-supporting">' + sub(p.more) + '</span></span><span class="s4-list-trailing">' + (done ? '<span class="s4-status">Done</span>' : now ? '<span class="s4-status">Today</span>' : p.changed ? '<span class="s4-status">Changed</span>' : '') + '</span></div></li>';
    });
    rows = rows.slice(2).join(''); $('plan-list').innerHTML = rows; $('side-plan').innerHTML = rows.replace(/<span class="s4-status">Changed<\/span>/g, '');   /* beside the coach the change is written out already */
  }

  /* ---------- today ---------- */
  var T = F.table, preview = T.rests.concat(0).map(function (r) { return { hold: T.hold, rest: r }; });
  function drawToday() {
    var done = saved.tables[F.today];
    if (done) {
      var total = done.rounds.reduce(function (a, r) { return a + r.got; }, 0), t = clock(total);
      $('today-num').textContent = t; $('today-num').style.setProperty('--fm-size', 'calc(100cqi / ' + advance(t, 150).toFixed(2) + ')');
      $('today-title').innerHTML = 'Table Done, ' + done.rounds.length + (done.rounds.length === 1 ? ' Hold' : ' Holds');
      $('today-text').textContent = 'That is how long you went without a breath today. Drink something, and leave the next hold for tomorrow.';
      holds($('today-holds'), done.rounds);
      $('today-rests').innerHTML = '<span class="fm-key"><i></i>From the first contraction on</span>';
      $('start').textContent = 'See the Rounds'; $('start').dataset.variant = 'tonal'; $('start').dataset.color = 'neutral'; $('free').hidden = true;
    } else holds($('today-holds'), preview);
  }
  function drawLast() {
    var d = F.days[F.days.length - 1], box = $('last-day');
    box.className = 'fm-last'; box.innerHTML = '<p class="s4-body-medium fm-quiet">' + day(d.date, { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + d.place + ' with ' + d.buddy + '. “' + esc(d.note) + '”</p>' +
      '<ul class="s4-list" data-style="segmented">' + d.dives.map(function (x) { return '<li>' + diveRow(x, 'button') + '</li>'; }).join('') + '</ul>';
  }
  function diveRow(x, as) {
    var inner = '<span class="s4-list-leading">' + thumb(x) + '</span><span class="s4-list-content"><span class="s4-list-headline">' + F.names[x.disc] + '</span><span class="s4-list-supporting s4-num">' + clock(x.time) + ' · ' + x.at + '</span></span>' +
      '<span class="s4-list-trailing"><span class="fm-press fm-dive-num" style="--fm-w:' + air(x.depth).toFixed(0) + '">' + depth(x.depth) + '<small>' + UNIT[saved.units][1] + '</small></span></span>';
    return as === 'button' ? '<button class="s4-list-item" type="button" data-dive="' + x.id + '">' + inner + '</button>'
      : '<div class="s4-list-item" role="option" aria-selected="false" data-split-open data-value="' + x.id + '">' + inner + '</div>';
  }

  /* ---------- dives ---------- */
  var list = $('dive-list'), split = $('dive-split'), current = null, filter = null;
  function drawDives() {
    var h = '', any = 0;
    F.days.slice().reverse().forEach(function (d) {
      var rows = d.dives.filter(function (x) { return !filter || (filter === 'deep' ? x.depth > 30 : x.disc === filter); }).slice().reverse();
      if (!rows.length) return; any += rows.length;
      h += '<li class="s4-list-subheader" role="presentation">' + day(d.date) + ', ' + d.place + '<span class="s4-list-subtotal">' + d.temp + ' °C</span></li>' + rows.map(function (x) { return '<li role="none">' + diveRow(x) + '</li>'; }).join('');
    });
    list.innerHTML = h; S4.states.set($('dive-states'), any ? 'ready' : 'empty'); mark();
  }
  /* under 840 the list stands alone, so no row is marked: Orion drops the fill of a marked row there, and a segmented row goes blank */
  function mark() { list.querySelectorAll('[role="option"]').forEach(function (o) { o.setAttribute('aria-selected', String(!!(wide.matches && current && o.dataset.value === current.id))); }); }
  function showDive(d) {
    current = d; split.dataset.detailTitle = day(d.date) + ', ' + depthU(d.depth);
    $('dive-title').textContent = F.names[d.disc] + ' to ' + depthU(d.depth);
    $('dive-sub').textContent = day(d.date, { weekday: 'long', day: 'numeric', month: 'long' }) + ' at ' + d.at + ', ' + d.place;
    $('dive-best').hidden = d !== F.best;
    var s = d.shape, idx = F.dives.indexOf(d);
    $('dive-stats').innerHTML = [['Down', s.down.toFixed(2) + ' <span class="fm-unit">m/s</span>'], ['Up', s.up.toFixed(2) + ' <span class="fm-unit">m/s</span>'], ['Dive Time', clock(d.time)], ['Bottom Temp', d.temp + ' <span class="fm-unit">°C</span>']].map(function (x) { return '<div class="s4-stat" data-size="small"><span class="s4-stat-label">' + x[0] + '</span><span class="s4-stat-value">' + x[1] + '</span></div>'; }).join('');
    var facts = [['Freefall', 'From ' + round(s.fall) + ', ' + Math.round(s.turnAt - s.fall / s.down) + ' seconds of it']];
    if (d.fill) facts.push(['Mouthfill', 'Taken at ' + round(d.fill) + ', with ' + Math.round(100 / (1 + d.fill / 10)) + '% of your air left']);
    facts.push(['Surface Rest Before', d.rest ? d.rest + ' min' : 'First dive of the day'], ['Watched By', d.buddy]);
    $('dive-note').hidden = !d.note; $('dive-note').textContent = d.note ? '“' + d.note + '”' : '';
    $('dive-facts').innerHTML = facts.map(function (f) { return '<div class="s4-dl-row"><dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('');
    drawLine(d); mark();
  }
  /* the line: the whole dive under one finger */
  var plot = $('line-plot'), you = el('i', 'fm-you'), lineT = 0, lineBox = { w: 0, h: 0 }, PAD = 34;
  function drawLine(d) {
    var w = plot.clientWidth || lineBox.w || 340, h = plot.clientHeight || lineBox.h || 340; lineBox = { w: w, h: h };
    var bottom = Math.max(20, Math.ceil(d.depth / 10) * 10), inner = w - PAD - 20, s = d.shape, H = h - 26;
    var pts = '', N = 90; for (var i = 0; i <= N; i++) { var t = s.end * i / N; pts += (i ? 'L' : 'M') + (20 + inner * i / N).toFixed(1) + ' ' + (10 + (H - 10) * s.at(t) / bottom).toFixed(1); }
    var g = ''; for (var m = 10; m <= bottom; m += 10) { var y = 10 + (H - 10) * m / bottom; g += '<path class="grid" d="M20 ' + y + 'H' + (w - PAD) + '"/><text x="' + (w - 10) + '" y="' + (y + 4) + '" text-anchor="end">' + Math.round(m * UNIT[saved.units][0]) + '</text>'; }
    plot.innerHTML = '<svg viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true" focusable="false"><path class="water" d="' + pts + 'Z"/>' + g + '<path class="path" d="' + pts + '"/></svg>';
    plot.append(you); plot._x = function (t) { return 20 + inner * t / s.end; }; plot._y = function (t) { return 10 + (H - 10) * s.at(t) / bottom; };
    plot.setAttribute('aria-valuemax', Math.round(s.end)); moveLine((s.turnAt + s.leave) / 2);
  }
  function moveLine(t) {
    var s = current.shape; lineT = t = Math.max(0, Math.min(s.end, t)); var m = s.at(t);
    you.style.transform = 'translate(' + plot._x(t).toFixed(1) + 'px,' + plot._y(t).toFixed(1) + 'px)';
    setDepth($('line-num'), m, true); $('line-time').textContent = clock(t);
    var word = t < s.fall / s.down * 0.98 ? 'Swimming down' : t < s.turnAt ? 'Freefall' : t <= s.leave ? 'At the turn' : m > 10 ? 'Swimming up' : m > 0.4 ? 'Buddy meets you' : 'First breath';
    if (t < 0.5) word = 'Last breath';
    $('line-word').textContent = word; plot.setAttribute('aria-valuenow', Math.round(t)); plot.setAttribute('aria-valuetext', depthU(m) + ' at ' + clock(t) + ', ' + word);
  }
  /* one finger, sideways: the reading follows it, and stays where it is let go */
  function scrub(node, at, step) {
    var frame = 0, x = 0;
    var go = function (e) { x = e.clientX; if (!frame) frame = requestAnimationFrame(function () { frame = 0; var b = node.getBoundingClientRect(); at((x - b.left) / b.width); }); };
    node.addEventListener('pointerdown', function (e) { if (e.button) return; node.setPointerCapture(e.pointerId); go(e); });
    node.addEventListener('pointermove', function (e) { if (node.hasPointerCapture(e.pointerId)) go(e); });
    node.addEventListener('keydown', function (e) { var k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5, Home: -1e4, End: 1e4 }[e.key]; if (k) { e.preventDefault(); step(k); } });
  }
  scrub(plot, function (k) { var w = plot.clientWidth; moveLine((k * w - 20) / (w - PAD - 20) * current.shape.end); }, function (n) { moveLine(lineT + n); });
  list.addEventListener('s4-change', function (e) { var d = F.dive(e.detail.value); if (d) showDive(d); });
  $('dive-filter').addEventListener('click', function () { var on = this.querySelector('[aria-pressed="true"]'); filter = on ? on.dataset.disc : null; drawDives(); });
  $('dive-clear').addEventListener('click', function () { var on = $('dive-filter').querySelector('[aria-pressed="true"]'); if (on) on.setAttribute('aria-pressed', 'false'); S4.util.release(this, list); filter = null; drawDives(); });
  function openDive(id) { var d = F.dive(id); showDive(d); S4.app.go(app, 'dives'); S4.split.open(split, true); }
  document.addEventListener('click', function (e) {
    var go = e.target.closest('[data-go]'), dv = e.target.closest('[data-dive]');
    if (go) S4.app.go(app, go.dataset.go);
    if (dv) { e.preventDefault(); openDive(dv.dataset.dive); }
  });
  $('dive-ask').addEventListener('click', function () { var d = current; S4.app.go(app, 'coach'); askCoach('What happened on the ' + depthU(d.depth) + ' dive on ' + day(d.date) + '?', d); });

  /* ---------- season ---------- */
  var hang = $('hang'), bars, at = F.dives.length - 1;
  function drawSeason() {
    setDepth($('best-num'), F.best.depth, true); $('best-title').textContent = 'Season Best';
    $('best-text').textContent = day(F.best.date, { day: 'numeric', month: 'long' }) + ', up from ' + depthU(18.2) + ' in April.';
    var top = 42, g = '';
    [[5, 'Red'], [10, 'Orange'], [20, 'Yellow'], [30, 'Green'], [40, 'Goal']].forEach(function (r) { var y = 100 * r[0] / top; g += '<line class="grid" x1="0" x2="100%" y1="' + y + '%" y2="' + y + '%"/><text x="100%" y="' + y + '%" dy="-5" text-anchor="end">' + round(r[0]) + '</text>'; });
    var last = '';
    hang.innerHTML = '<svg aria-hidden="true" focusable="false">' + g + '</svg><div class="fm-hang-bars">' + F.dives.map(function (d) { var m = d.date.slice(0, 7), nw = last && m !== last; last = m; return '<i style="--d:' + (d.depth / top).toFixed(3) + '"' + (nw ? ' data-new' : '') + (d === F.best ? ' data-best' : '') + '></i>'; }).join('') + '</div>';
    bars = hang.querySelectorAll('i'); hang.setAttribute('aria-valuemax', F.dives.length); pick(at);
    var months = F.statics.labels, sea = months.concat('Dec').map(function (_, i) { return F.dives.filter(function (d) { return +d.date.slice(5, 7) === i + 4; }); });
    $('hold-chart').dataset.labels = months.join(','); $('hold-chart').dataset.series = JSON.stringify([{ name: 'Whole Hold', values: F.statics.hold }, { name: 'First Contraction', values: F.statics.first }]);
    $('count-chart').dataset.labels = months.concat('Dec').join(','); $('count-chart').dataset.series = JSON.stringify(['CWTB', 'FIM', 'CNF'].map(function (k) { return { name: F.names[k], values: sea.map(function (l) { return l.filter(function (d) { return d.disc === k; }).length; }) }; }));
    var under = F.dives.reduce(function (a, d) { return a + d.time; }, 0);
    $('count-text').textContent = F.dives.length + ' dives on ' + F.days.length + ' days: ' + Math.round(under / 60) + ' minutes under water since April.';
    $('light').innerHTML = [[5, 'Red'], [10, 'Orange'], [20, 'Yellow'], [30, 'Green']].map(function (r) { var n = F.dives.filter(function (d) { return d.depth > r[0]; }).length; return '<li><span class="s4-label-large">' + r[1] + ', ' + round(r[0]) + '</span><span class="fm-light-bar" aria-hidden="true"><i style="--d:' + (n / F.dives.length).toFixed(3) + '"></i></span><span class="s4-body-medium s4-num">' + n + ' dives</span></li>'; }).join('');
  }
  function pick(i) {
    i = Math.max(0, Math.min(F.dives.length - 1, i)); if (bars[at]) delete bars[at].dataset.on; at = i; bars[i].dataset.on = '';
    var d = F.dives[i]; setDepth($('hang-num'), d.depth, true); $('hang-title').textContent = F.names[d.disc]; $('hang-sub').textContent = day(d.date) + ', ' + d.place;
    hang.setAttribute('aria-valuenow', i + 1); hang.setAttribute('aria-valuetext', F.names[d.disc] + ' to ' + depthU(d.depth) + ', ' + day(d.date));
  }
  scrub(hang, function (k) {
    var b = hang.getBoundingClientRect(), x = b.left + k * b.width, best = 0, gap = 1e9;
    for (var i = 0; i < bars.length; i++) { var r = bars[i].getBoundingClientRect(), g = Math.abs((r.left + r.right) / 2 - x); if (g < gap) { gap = g; best = i; } }
    if (best !== at) pick(best);
  }, function (n) { pick(at + n); });
  $('hang-open').addEventListener('click', function () { openDive(F.dives[at].id); });

  /* ---------- the hold ---------- */
  var SPEED = parseFloat((/[?&]speed=([\d.]+)/.exec(location.search) || [])[1]) || 1;
  var wet = $('wet'), stage = $('stage'), deep = $('deep'), rope = $('rope'), lung = $('lung'), red = $('lung-red'), dark = $('dark'), digits = $('digits'), bar = $('bar');
  var run = null, geo = { H: 0, y: 0, w: 0, room: 0 }, still = window.matchMedia('(prefers-reduced-motion: reduce)'), raf = 0, tick = 0, shown = {}, wake = null, audio = null;
  function secs() { return Date.now() / 1000 * SPEED; }
  function quiet() { return still.matches || document.documentElement.dataset.motion === 'reduced'; }
  function setup(kind) {
    var free = kind === 'free';
    run = { kind: kind, live: false, i: 0, phase: 'up', t0: 0, len: T.breathe, rounds: (free ? [{ hold: F.bestHold, rest: 0 }] : preview).map(function (r) { return { hold: r.hold, rest: r.rest, first: null, count: 0, got: 0 }; }) };
    stage.hidden = false; stage.dataset.kind = kind; $('result').hidden = true; document.querySelector('.fm-rounds').hidden = free;
    stage.dataset.phase = 'up'; $('mini').style.visibility = free ? 'hidden' : ''; holds($('mini'), run.rounds, { live: true }); drawRounds(); shown = {}; words(); measure(); frame();
  }
  /* what is written changes only when the phase does */
  function words() {
    var r = run.rounds[run.i], hold = run.phase === 'hold', free = run.kind === 'free';
    $('round').textContent = free ? 'Free Hold' : 'Round ' + (run.i + 1) + ' of ' + run.rounds.length;
    $('target').textContent = free ? 'Best ' + clock(r.hold) : hold ? 'Plate at ' + clock(r.hold) : 'Next Hold ' + clock(r.hold);
    var say = function (n, t) { if (n.textContent !== t) { if (n.offsetParent) S4.transition.swap(n, t); else n.textContent = t; } };
    say($('big'), hold ? 'Come Up' : run.live ? 'Go Under' : 'Breathe Up');
    $('end').hidden = hold || !run.live; $('hint').hidden = !hold && run.live;
    $('hint').textContent = hold ? 'Tap the water at each contraction' : 'Lie down. Two minutes of easy breathing, then the first hold.';
    $('tap').hidden = !hold; stage.dataset.phase = run.phase; soak();
  }
  /* the words are written twice, dry and wet; the wet ones ride inside the sea, so the waterline cuts through the digits */
  function soak() { wet.replaceChildren.apply(wet, [].map.call($('read').children, function (n) { var c = n.cloneNode(true); c.removeAttribute('id'); c.querySelectorAll('[id]').forEach(function (x) { x.removeAttribute('id'); }); c.removeAttribute('role'); return c; })); shown.sec = null; }
  function drawRounds() {
    $('rounds').innerHTML = run.rounds.map(function (r, i) {
      return '<li><div class="s4-list-item"' + (i === run.i && run.live ? ' aria-current="true"' : '') + '><span class="s4-list-leading s4-title-medium s4-num">' + (i + 1) + '</span><span class="s4-list-content"><span class="s4-list-headline s4-num">' + (r.got ? 'Held ' + clock(r.got) : 'Hold ' + clock(r.hold)) + '</span><span class="s4-list-supporting">' +
        (r.got ? (r.first ? 'First contraction at ' + clock(r.first) : 'No contractions') : r.rest ? 'Then rest ' + clock(r.rest) : 'Then you are done') + '</span></span><span class="s4-list-trailing">' + (r.got ? '<span class="s4-status">Done</span>' : '') + '</span></div></li>';
    }).join('');
  }
  function measure() {
    geo.H = stage.clientHeight; geo.w = $('read').clientWidth; var side = geo.H <= 480; geo.y = Math.round(geo.H * (side ? 0.72 : 0.5)); $('cue').classList.toggle('fm-water', !side);   /* on its side the guide is written on the page, not in the water */
    stage.style.setProperty('--fm-y', geo.y + 'px'); geo.room = geo.y - $('read').offsetTop - 76 - 8 - 24 - 24 - 12;
    var r = run.rounds[run.i], end = r.hold + 60, h = '';
    for (var s = 10; s <= end; s += 10) { if (Math.abs(s - r.hold) < 7) continue; h += '<i style="--at:' + fall(s).toFixed(0) + 'px"' + (s % 30 ? '' : ' data-big') + '></i>' + (s % 30 ? '' : '<span class="s4-label-large s4-num" style="--at:' + fall(s).toFixed(0) + 'px">' + clock(s) + '</span>'); }
    h += '<i data-plate style="--at:' + fall(r.hold).toFixed(0) + 'px"></i><span data-plate class="s4-title-medium" style="--at:' + fall(r.hold).toFixed(0) + 'px">' + (run.kind === 'free' ? 'Your Best, ' : '') + clock(r.hold) + '</span>';
    rope.style.setProperty('--fm-len', (fall(end) + geo.H).toFixed(0) + 'px'); rope.innerHTML = h; shown.sec = null;
  }
  /* how far the water has risen past you, t seconds into a hold: a duck dive, then a steady sink of 14 px a second */
  function fall(t) { return 14 * t + (quiet() ? geo.y + 60 : (geo.y + 60) * (1 - Math.exp(-t / 0.7))); }
  function frame() {
    if (!run) return;
    var hold = run.phase === 'hold', t = run.live ? secs() - run.t0 : 0, r = run.rounds[run.i], real = t / SPEED, sea, scale, y = geo.y, m = 0, sec, w;
    if (hold) {
      m = 40 * t / F.bestHold;                                   /* your best hold counts as 40 m of pressure */
      sea = Math.max(-40, geo.y - fall(SPEED > 1 ? Math.max(t, real * 3) : t)); scale = 0.16 + 0.84 / (1 + m / 4) + (run.kick && !quiet() ? 0.14 * Math.exp((run.kick - performance.now()) / 160) : 0);   /* a contraction kicks */
      w = air(m);
      sec = Math.floor(t);
      if (r.hold - sec === 10) cue('soon'); if (sec === r.hold) cue('plate');
    } else {
      var left = run.live ? run.len - t : run.len, breath = 0.45;
      if (run.live && saved.set.guide) { var c = (real % 10); breath = c < 4 ? 0.5 - 0.5 * Math.cos(Math.PI * c / 4) : 0.5 + 0.5 * Math.cos(Math.PI * (c - 4) / 6); say(c < 4 ? 'Breathe In' : 'Breathe Out'); }
      else say(run.live ? 'Breathe' : 'Breathe Up First');
      var lift = quiet() ? 0 : (breath - 0.45) * 28, home = geo.y - lift;
      var rise = run.i && !quiet() ? Math.exp(-real / 0.22) : 0;   /* coming up: the surface drops back to meet you */
      sea = home - (geo.y + 40) * rise; y = home; scale = 0.52 + 0.44 * breath; w = 150; sec = Math.ceil(left);
      if (run.live) { if (sec === 10) cue('soon'); if (sec <= 3 && sec > 0) cue('count' + sec); if (left <= 0) { under(); return; } }
    }
    deep.style.transform = 'translateY(' + sea.toFixed(1) + 'px)'; wet.style.transform = 'translateY(' + (-sea).toFixed(1) + 'px)';
    lung.style.transform = 'translateY(' + y.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
    if (hold) rope.style.transform = 'translateY(' + (-fall(t)).toFixed(1) + 'px)';
    if (shown.sec !== sec || shown.hold !== hold) {
      shown.sec = sec; shown.hold = hold; var text = clock(sec), size = Math.min(geo.w / advance(text, w), geo.room / 0.8, 460);
      [digits, wet.lastChild].forEach(function (n) { n.textContent = text; n.style.setProperty('--fm-w', w.toFixed(1)); n.style.setProperty('--fm-size', size.toFixed(1) + 'px'); });
      red.style.opacity = hold ? Math.exp(-m / 9).toFixed(3) : 1; dark.style.opacity = hold ? Math.min(0.92, m / 24).toFixed(3) : 0;
      if (hold) wet.children[1].children[run.i * 2].querySelectorAll('u').forEach(function (u) { u.style.transform = 'translateX(' + (Math.min(1, sec / r.hold) * 110 - 110).toFixed(1) + '%)'; });
      if (hold && run.kind === 'table' && sec === r.hold) S4.transition.swap($('hint'), 'That’s the plate. Come up when you like.');
      pill(hold, text);
    }
    var below = sea < 32; if (shown.below !== below) { shown.below = below; tint(below); }
    if (run.live && !document.hidden && open()) raf = requestAnimationFrame(frame);
  }
  function say(t) { if (shown.cue === t) return; shown.cue = t; if ($('cue-word').offsetParent && run.live) S4.transition.swap($('cue-word'), t); else $('cue-word').textContent = t; var r = run.rounds[run.i]; $('cue-more').textContent = run.live && saved.set.guide ? 'Four in, six out' : 'Until it feels easy'; }
  /* the words above the water take the sea's colors once it is over them, and so does the bar */
  function tint(under) {
    [bar, document.querySelector('.fm-rounds')].forEach(function (n) { n.classList.toggle('fm-water', under); if (under) n.dataset.theme = 'dark'; else delete n.dataset.theme; }); bar.classList.toggle('fm-bar-under', under);
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = under ? getComputedStyle(deep).getPropertyValue('--md-sys-color-inverse-primary') : S4.util.css('--md-sys-color-surface');
  }
  function open() { var p = S4.pages.current(app); return !!(p && p.name === 'hold'); }
  function under() { run.phase = 'hold'; run.t0 = secs(); cue('under'); words(); measure(); drawRounds(); S4.util.say('Hold'); cancelAnimationFrame(raf); frame(); }
  function up() {
    var r = run.rounds[run.i]; r.got = Math.max(1, Math.round(secs() - run.t0)); cue('up');
    var cols = $('mini').children, c = cols[run.i * 2]; if (c) c.firstChild.style.transform = 'none'; if (c && r.first) c.insertAdjacentHTML('beforeend', '<s style="--from:' + (100 * Math.min(1, r.first / r.got)).toFixed(0) + '%"></s>');
    if (run.i === run.rounds.length - 1) return finish();
    run.len = r.rest; run.i++; run.phase = 'up'; run.t0 = secs(); words(); measure(); drawRounds(); S4.util.say('Held ' + clock(r.got) + '. Rest ' + clock(r.rest)); cancelAnimationFrame(raf); frame();
  }
  function begin() { run.live = true; run.t0 = secs(); sound(); awake(true); clearInterval(tick); tick = setInterval(function () { if (run && run.live && (document.hidden || !open())) frame(); }, 500); words(); drawRounds(); frame(); }
  $('big').addEventListener('click', function () { if (!run.live) begin(); else if (run.phase === 'up') under(); else up(); });
  $('tap').addEventListener('click', function () {
    var r = run.rounds[run.i], t = Math.round(secs() - run.t0); r.count++; if (!r.first) r.first = Math.max(1, t);
    $('hint').textContent = r.count === 1 ? 'First contraction at ' + clock(t) : r.count + ' contractions, first at ' + clock(r.first); buzz(18); run.kick = performance.now();
  });
  $('end').addEventListener('click', function () { finish(); });
  function finish() {
    var got = run.rounds.filter(function (r) { return r.got; }), free = run.kind === 'free'; stop();
    if (!got.length) { run = null; S4.pages.back(app); return; }
    if (!free) { saved.tables[F.today] = { rounds: got }; save(); drawToday(); drawPlan(); }
    fill(got, free, run.rounds.length); tint(false); document.documentElement.classList.remove('fm-diving'); var box = $('result'); S4.util.release(stage, box); document.querySelector('.fm-rounds').hidden = true;
    S4.transition.sharedAxis(stage, box, 1, {}, function () { window.scrollTo({ top: 0, behavior: 'instant' }); });
    S4.reward.done($('done-mark')); S4.util.say($('result-title').textContent);
  }
  function fill(got, free, of) {
    var total = got.reduce(function (a, r) { return a + r.got; }, 0), firsts = got.filter(function (r) { return r.first; });
    $('result-title').textContent = free ? 'Held for ' + clock(total) : got.length === of ? 'Table Done' : got.length + ' of ' + of + ' Holds';
    $('result-text').textContent = (free ? '' : clock(total) + ' without a breath, in ' + got.length + (got.length === 1 ? ' hold. ' : ' holds. ')) + (firsts.length ? 'Your first contraction came at ' + clock(firsts[0].first) + (firsts.length > 1 ? ', and at ' + clock(firsts[firsts.length - 1].first) + ' in the last hold.' : '.') : 'You marked no contractions.');
    holds($('result-holds'), got.map(function (r) { return { hold: r.hold, rest: r.rest || 60, got: r.got, first: r.first }; }));
    $('result-rounds').innerHTML = got.map(function (r, i) { return '<li><div class="s4-list-item"><span class="s4-list-leading s4-title-medium s4-num">' + (i + 1) + '</span><span class="s4-list-content"><span class="s4-list-headline s4-num">Held ' + clock(r.got) + '</span><span class="s4-list-supporting">' + (r.first ? r.count + (r.count === 1 ? ' contraction' : ' contractions') + ', first at ' + clock(r.first) : 'No contractions') + '</span></span></div></li>'; }).join('');
    $('feel').querySelectorAll('.s4-chip').forEach(function (c) { c.setAttribute('aria-pressed', String(!free && c.value === (saved.tables[F.today] || {}).feel)); });
  }
  $('feel').addEventListener('click', function () { var on = this.querySelector('[aria-pressed="true"]'), t = saved.tables[F.today]; if (t) { t.feel = on ? on.value : null; save(); } });
  function stop() { cancelAnimationFrame(raf); clearInterval(tick); if (run) run.live = false; awake(false); live(false); }
  $('finish').addEventListener('click', function () { run = null; S4.pages.back(app); });

  /* the way back while it runs */
  var liveOn = false;
  function live(on) { if (on === liveOn) return; liveOn = on; var n = $('live'); if (on) n.hidden = false; S4.transition.emerge(n, { open: on, from: 'bottom' }).then(function (ok) { if (ok && !on) { n.hidden = true; if (S4.transition.restore) S4.transition.restore(n); } }); }
  function pill(hold, text) { if (!run || !run.live) return; live(!open()); $('live-word').textContent = hold ? 'Holding' : 'Round ' + (run.i + 1) + ' in'; $('live-time').textContent = text; }
  $('live-go').addEventListener('click', function () { S4.pages.open(app, 'hold', { title: run && run.kind === 'free' ? 'Free Hold' : 'CO₂ Table' }); });

  /* cues: a tone and a buzz, for closed eyes */
  function sound() { if (audio || !saved.set.sound) return; try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  function tone(f, d, v) { if (!audio || !saved.set.sound) return; var o = audio.createOscillator(), g = audio.createGain(), n = audio.currentTime; o.frequency.value = f; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v || 0.18, n + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, n + d); o.connect(g).connect(audio.destination); o.start(n); o.stop(n + d + 0.05); }
  function buzz(p) { if (saved.set.buzz && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} }
  function cue(k) {
    var id = run.i + run.phase + k; if (shown.last === id) return; shown.last = id;
    if (k === 'soon') { tone(330, 0.5, 0.1); buzz(30); } else if (/^count/.test(k)) tone(392, 0.16, 0.12);
    else if (k === 'under') { tone(220, 1.4); buzz(120); } else if (k === 'plate') { tone(440, 0.9); setTimeout(function () { tone(660, 1.2); }, 180); buzz([60, 60, 120]); } else if (k === 'up') { tone(523, 0.9); buzz(60); }
  }
  function awake(on) { if (!on) { if (wake) wake.release().catch(function () {}); wake = null; return; } if (saved.set.awake && navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { wake = w; }, function () {}); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && run && run.live) { awake(true); if (open()) { cancelAnimationFrame(raf); frame(); } } });

  var page = document.querySelector('[data-page="hold"]'), wantFree = false;
  $('free').addEventListener('click', function () { wantFree = true; S4.pages.open(app, 'hold', { title: 'Free Hold' }); });
  page.addEventListener('s4-open', function () {
    var done = saved.tables[F.today];
    if (!(run && run.live) && done && !wantFree) { run = null; fill(done.rounds, false, preview.length); stage.hidden = true; document.querySelector('.fm-rounds').hidden = true; $('result').hidden = false; $('done-mark').dataset.done = ''; return; }
    if (!run || !run.live) { setup(wantFree ? 'free' : 'table'); wantFree = false; }
    document.documentElement.classList.toggle('fm-diving', !stage.hidden); live(false); requestAnimationFrame(function () { measure(); shown.below = null; cancelAnimationFrame(raf); frame(); });
  });
  page.addEventListener('s4-close', function () { document.documentElement.classList.remove('fm-diving'); tint(false); wet2(seas.size > 0); cancelAnimationFrame(raf); if (run && run.live) frame(); });
  new ResizeObserver(function () { if (run && open() && !stage.hidden && stage.clientHeight !== geo.H) { measure(); if (!run.live) frame(); } }).observe(stage);

  /* ---------- coach ---------- */
  var thread = $('thread'), box = $('ask'), send = $('send'), talking = null, pending = false;
  function near(date, m) { return F.find(date, m); }
  function link(d, text) { return { text: text, dive: d.id }; }
  var A = {
    stuck: function () {
      var a = near('2026-11-22', 38.1), b = near('2026-12-06', 38), c = near('2026-11-08', 38.4), e = near('2026-08-23', 33.5);
      return { parts: [
        ['It isn’t your breath, and it isn’t your legs. It’s how much air you have left to equalize with.'],
        ['Your last three days on the deep line all turned between 37.8 and 38.4 m. On ', link(a, '22 November'), ' and ', link(b, '6 December'), ' you wrote the same thing: ears shut, nothing left to push. You were back at the surface in 1:16, and you can hold for 4:12.'],
        ['You take your mouthfill at 24 m. Your lungs are down to 29% there, so it is a small one, and it runs out near 37. At 18 m you still have 36%. That is a quarter more air for the same work.'],
        ['The last time you filled at 22 m, on ', link(e, '23 August'), ', it held all the way to the plate. So I’d leave 40 m alone on Saturday, make the early fill a habit at 28 m, and try for 40 the week after. The change is written out below. It’s yours to make or leave.']
      ], sources: [c, a, b, e], propose: true };
    },
    breath: function () {
      var b = near('2026-12-06', 38);
      return { parts: [
        ['No. You have plenty in hand.'],
        ['Your longest dive this season took 1:19. Your longest dry hold is 4:12, and the first contraction comes at 2:44, so you were home well before your body would have complained. Even allowing for the work of finning, that is a wide margin.'],
        ['Keep the dry tables for calm, not for more minutes. What stops you is higher up: your ears. Look at the turn on ', link(b, '6 December'), '.']
      ], sources: [F.best, b] };
    },
    feel: function () {
      return { parts: [
        ['Soft for three rounds, work for three, and a proper argument in the last two.'],
        ['Last week your first contraction came at 1:41 in the first hold and 1:17 in the last. The hold never changes, only the rest does, so carbon dioxide builds up from round to round. If the last one starts before 1:10 today, stop there. You’ve had the benefit.'],
        ['One thing to watch: don’t breathe faster in the short rests. Same four in, six out. Big fast breaths hide the warning signs without giving you more oxygen.']
      ], sources: [] };
    },
    dive: function (d) {
      var s = d.shape, late = d.depth > 36 && d.fill;
      return { parts: [
        [late ? 'You ran out of air to equalize with, not out of breath.' : 'A clean one. Nothing here I’d fix first.'],
        ['You swam to ' + round(s.fall) + ', fell for ' + Math.round(s.turnAt - s.fall / s.down) + ' seconds and turned at ' + depthU(d.depth) + ' after ' + clock(s.turnAt) + '. The way up was ' + (s.up > s.down ? 'quicker than the way down, which is how it should look when there’s air to spare.' : 'a little slower than the way down. That’s normal for ' + F.names[d.disc].toLowerCase() + '.')],
        [late ? 'The mouthfill at ' + round(d.fill) + ' was a small one: ' + Math.round(100 / (1 + d.fill / 10)) + '% of your air was left. Fill earlier and the last three meters open up.' : 'If you want one thing to play with, let your arms go still two meters sooner and see whether the fall starts earlier.']
      ], sources: [d], propose: late && !saved.approved };
    },
    other: function () { return { parts: [['I can only answer from your log, and I don’t see enough there for that one. Try a dive, a dry hold or something in your plan.']], sources: [] }; }
  };
  function answerFor(q, d) {
    if (d) return A.dive(d);
    if (/stuck|38|40|deeper|ear|equali/i.test(q)) return A.stuck();
    if (/breath|hold.*limit|limit/i.test(q)) return A.breath();
    if (/table|today|feel/i.test(q)) return A.feel();
    return A.other();
  }
  /* the question goes to the top of the screen and the answer grows under it, so nothing moves while it is being read */
  function pin(me, li) { thread.querySelectorAll('.fm-room').forEach(function (n) { n.classList.remove('fm-room'); }); li.classList.add('fm-room'); window.scrollTo({ top: me.getBoundingClientRect().top + window.scrollY - bar.offsetHeight - 16, behavior: 'instant' }); }
  function sendIs(kind) { S4.icon.set(send.querySelector('.s4-icon'), kind === 'stop' ? 'stop' : 'send'); send.setAttribute('aria-label', kind === 'stop' ? 'Stop Answer' : 'Send'); send.dataset.variant = pending ? 'tonal' : 'filled'; }
  function askCoach(q, d) {
    q = q.trim(); if (!q) return; if (talking) talking.stop();
    var me = el('li', 's4-message'); me.dataset.from = 'me'; me.classList.add('fm-buoy'); me.append(el('p', '', q)); thread.append(me);
    $('asks').hidden = true;
    var a = answerFor(q, d), li = el('li', 's4-message fm-say'), prose = el('div', 's4-prose'), caret = el('i', 'fm-caret'); caret.setAttribute('aria-hidden', 'true'); li.append(prose); prose.append(el('p')); prose.lastChild.append('Reading your log ', caret); thread.append(li); pin(me, li); S4.transition.enter(me, 1);
    /* the answer arrives word by word; links arrive whole. A real coach streams the same parts from a server. */
    var queue = []; a.parts.forEach(function (p) { queue.push('p'); p.forEach(function (x) { if (typeof x === 'string') (x.match(/\S+\s*|\s+/g) || []).forEach(function (w) { queue.push({ w: w }); }); else queue.push(x); }); });
    var i = 0, p = null, timer = 0;
    function step() {
      var n = 0;
      if (!i) prose.textContent = '';
      while (i < queue.length && n < 2) { var x = queue[i++]; if (x === 'p') { p = el('p'); prose.append(p); continue; } n++; if (x.w) { caret.remove(); if (p.lastChild && p.lastChild.nodeType === 3) p.lastChild.data += x.w; else p.append(x.w); } else { var k = el('a', '', x.text); k.href = '#dives'; k.dataset.dive = x.dive; caret.remove(); p.append(k); } }
      p.append(caret);
      if (i < queue.length) timer = setTimeout(step, 55); else end(false);
    }
    function end(cut) {
      clearTimeout(timer); caret.remove(); talking = null;
      if (cut) { if (!i) prose.textContent = ''; prose.append(el('p', 'fm-quiet s4-body-medium', 'You stopped this answer.')); $('asks').hidden = false; }
      else { if (a.sources.length) sources(li, a.sources); li.classList.remove('fm-room'); if (a.propose && !saved.approved && !pending) propose(); else $('asks').hidden = false; S4.util.say(prose.textContent); }
      sendIs('send');
    }
    talking = { stop: function () { end(true); } }; sendIs('stop'); timer = setTimeout(step, 700);
  }
  function sources(li, dives) {
    var s = el('div', 'fm-sources'); s.innerHTML = '<h3 class="s4-group-title">From Your Log</h3><ul class="s4-list" data-style="segmented">' + dives.map(function (d) {
      return '<li><button class="s4-list-item" type="button" data-dive="' + d.id + '"><span class="s4-list-leading">' + thumb(d) + '</span><span class="s4-list-content"><span class="s4-list-headline">' + day(d.date, { day: 'numeric', month: 'long' }) + '</span><span class="s4-list-supporting">' + F.names[d.disc] + (d.fill ? ', filled at ' + round(d.fill) : '') + '</span></span><span class="s4-list-trailing"><span class="fm-press fm-dive-num" style="--fm-w:' + air(d.depth).toFixed(0) + '">' + depth(d.depth) + '<small>' + UNIT[saved.units][1] + '</small></span></span></button></li>'; }).join('') + '</ul>';
    li.append(s); S4.transition.reveal(s);
  }
  function propose() {
    pending = true; var li = el('li', 's4-message fm-proposal'); li.dataset.kind = 'card';
    li.innerHTML = '<section class="s4-pane" aria-labelledby="prop-h"><h3 class="s4-pane-title" id="prop-h">Move the 40 m Attempt a Week?</h3><p class="s4-pane-supporting">Three days change. Nothing moves until you say so.</p><ul class="fm-swap">' + F.plan.filter(function (p) { return F.change[p.date]; }).map(function (p) { var c = F.change[p.date]; return '<li><span class="s4-label-large">' + day(p.date, { weekday: 'short', day: 'numeric' }) + '</span><span><ins class="s4-title-small">' + c.what + '</ins><del class="s4-body-medium">' + p.what + '</del></span></li>'; }).join('') +
      '</ul><div class="s4-row fm-buoy"><button class="s4-button" type="button" data-answer="yes">Change My Plan</button><button class="s4-button" data-variant="text" data-color="neutral" type="button" data-answer="no">Keep It as It Is</button></div></section>';
    li.querySelector('h3').textContent = 'Move the 40 m Attempt'; thread.append(li); S4.transition.reveal(li);
    li.addEventListener('click', function (e) {
      var b = e.target.closest('[data-answer]'); if (!b) return; var yes = b.dataset.answer === 'yes', row = b.parentNode;
      pending = false; saved.approved = yes; save(); drawPlan(); sendIs('send');
      /* the answer stays in the card, and so does the way back: a snackbar would lie on the field you type in */
      var done = el('div', 's4-row fm-decided'), word = el('p', 's4-body-medium', yes ? 'Plan changed. Saturday is three dives to 28 m.' : 'Plan kept. Saturday is the 40 m attempt.'), undo = el('button', 's4-button', 'Undo');
      word.tabIndex = -1; undo.type = 'button'; undo.dataset.variant = 'tonal'; undo.dataset.color = 'neutral'; done.append(word, undo); row.after(done);
      S4.util.release(row, word); row.hidden = true; S4.transition.reveal(done); S4.util.say(word.textContent); $('asks').hidden = false;
      undo.addEventListener('click', function () { saved.approved = false; save(); drawPlan(); pending = true; sendIs('send'); row.hidden = false; S4.util.release(done, row.firstChild); done.remove(); });
    });
  }
  $('composer').addEventListener('submit', function (e) { e.preventDefault(); if (talking) return talking.stop(); askCoach(box.value); box.value = ''; box.dispatchEvent(new Event('input')); });
  box.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!talking) this.form.requestSubmit(); } });
  $('asks').addEventListener('click', function (e) { var c = e.target.closest('.s4-chip'); if (c) { S4.util.release($('asks'), thread.lastElementChild); askCoach(c.textContent); } });

  function drawWall() {
    var l = F.dives.filter(function (d) { return d.depth > 35 && d.disc === 'CWTB'; });
    $('wall').innerHTML = '<div class="fm-wall-bars" aria-hidden="true">' + l.map(function (d) { return '<i style="--d:' + (d.depth / 40).toFixed(3) + '"></i>'; }).join('') + '</div><div class="fm-wall-line" aria-hidden="true"></div><figcaption class="s4-label-large"><span>' + l.length + ' dives past ' + round(35) + '</span><span>' + round(40) + '</span></figcaption>';
    thread.querySelector('.s4-prose p').textContent = 'You’ve gone past ' + round(35) + ' nine times since September, and never deeper than ' + depthU(F.best.depth) + '.';
  }

  /* ---------- settings ---------- */
  document.querySelectorAll('[data-set]').forEach(function (n) { n.checked = saved.set[n.dataset.set]; n.addEventListener('change', function () { saved.set[n.dataset.set] = n.checked; save(); }); });
  var form = $('safe-form'); Object.keys(saved.safe || {}).forEach(function (k) { if (form.elements[k]) form.elements[k].value = saved.safe[k]; });
  form.addEventListener('s4-save', function (e) { saved.safe = e.detail.values; save(); e.detail.done(true); });
  function redraw() { ['line-num', 'hang-num', 'best-num'].forEach(function (id) { $(id).textContent = ''; }); drawLast(); drawDives(); showDive(current); drawSeason(); drawWall(); }
  $('units').addEventListener('s4-change', function () { var v = S4.buttonGroup.value(this); if (v && v !== saved.units) { saved.units = v; save(); redraw(); } });
  $('export').addEventListener('click', function () {
    var rows = [['date', 'time', 'place', 'discipline', 'depth_m', 'dive_time_s', 'water_c', 'buddy', 'note']].concat(F.dives.map(function (d) { return [d.date, d.at, d.place, F.names[d.disc], d.depth, d.time, d.temp, d.buddy, '"' + d.note.replace(/"/g, '""') + '"']; }));
    var a = el('a'); a.href = URL.createObjectURL(new Blob([rows.map(function (r) { return r.join(','); }).join('\n')], { type: 'text/csv' })); a.download = 'fathom-dives.csv'; a.click(); S4.snackbar('55 dives exported');
  });
  $('wipe').addEventListener('s4-close', function (e) { if (e.detail.value === 'reset') { try { localStorage.removeItem(KEY); } catch (x) {} location.hash = '#today'; location.reload(); } });

  /* the bar is glass over whatever is under it: over the sea it wears the sea's colors, over the page the page's */
  var seas = new Set(), eye = null;
  function watch() {
    if (eye) eye.disconnect(); seas.clear();
    eye = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) seas.add(e.target); else seas.delete(e.target); }); if (!open()) wet2(seas.size > 0); }, { rootMargin: '-32px 0px ' + (33 - window.innerHeight) + 'px 0px' });
    document.querySelectorAll('.fm-sea').forEach(function (n) { eye.observe(n); });
  }
  function wet2(on) { bar.classList.toggle('fm-water', on); if (on) bar.dataset.theme = 'dark'; else delete bar.dataset.theme; }
  watch(); window.addEventListener('resize', watch);

  /* on a phone the first screen's title is the wordmark; from 840 the rail carries it */
  var wide = window.matchMedia('(min-width: 840px)'), first = document.querySelector('[data-view="today"].s4-view');
  function name() { var was = first.dataset.title; first.dataset.title = wide.matches ? 'Today' : 'Fathom'; var h = document.querySelector('.s4-app-bar-title'); if (h.textContent === was) h.textContent = first.dataset.title; mark(); }
  wide.addEventListener('change', name);

  /* ---------- start ---------- */
  current = F.dives[F.dives.length - 2];
  drawToday(); drawPlan(); drawLast(); drawDives(); showDive(current); drawSeason(); drawWall(); name();
  S4.ready.then(function () { S4.buttonGroup.set($('units'), saved.units); });
  /* the line is drawn to its box, so it is drawn again when the box first shows or changes */
  new ResizeObserver(function () { if (plot.clientWidth && plot.clientWidth !== lineBox.w) { var t = lineT; drawLine(current); moveLine(t); } }).observe(plot);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
})();
