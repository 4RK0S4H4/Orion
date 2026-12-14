/* Small Glass and Numbers lab (explore/review-glass-numbers.html). A lab, not Orion: nothing in components/ uses this.
   Q1 shows the five small glass pieces (slider chip, fast-index bubble, jump pill, chart readout, tooltip) as the real
   components on one phone; options B and C only change their size, shape and type in glass-numbers.css. Q2 shows numbers (stats, a
   table column, a total) in three styles. Glass is Orion's own (the components' own s4-glass numbers); nothing here sets a number of its own. */
(function () {
  'use strict';
  var uid = 0;
  var ic = function (n) { return '<span class="s4-icon" data-icon="' + n + '"></span>'; };
  function icons(root) { root.querySelectorAll('.s4-icon[data-icon]').forEach(function (i) { if (!i.querySelector('svg')) S4.icon.set(i, i.getAttribute('data-icon')); }); }
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); e.target._build(); } }); }, { rootMargin: '900px 0px' }) : null;
  function lazy(el, build) { var done = false; el._build = function () { if (done) return; done = true; build(); S4.init(el); icons(el); if (el._after) el._after(); }; if (io) io.observe(el); else el._build(); }

  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function scene(v, cls) {
    var r = rnd(7 + v * 13), h = '<svg class="gp-scene' + (cls ? ' ' + cls : '') + '" data-v="' + v + '" viewBox="0 0 360 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect class="s-sky" width="360" height="220"/>', i, x, y;
    if (v === 0) {   /* mountains over a lake */
      h += '<circle class="s-sun" cx="272" cy="52" r="22"/><path class="s-far" d="M0 120 L46 70 L84 104 L140 40 L206 112 L262 74 L320 108 L360 90 V150 H0Z"/><path class="s-snow" d="M140 40 L120 64 L134 60 L142 70 L152 58 L160 64Z M46 70 L34 84 L46 82 L54 90 L60 80Z"/>';
      h += '<path class="s-mid" d="M0 140 Q60 108 130 132 T270 124 L360 134 V170 H0Z"/>';
      for (i = 0; i < 26; i++) { x = 6 + i * 14 + r() * 6; y = 150 + r() * 10; h += '<path class="s-tree" d="M' + x.toFixed(1) + ' ' + (y + 12).toFixed(1) + ' l5 -16 l5 16z"/>'; }
      h += '<rect class="s-water" y="168" width="360" height="52"/>';
      for (i = 0; i < 9; i++) h += '<rect class="s-ripple" x="' + (r() * 280).toFixed(0) + '" y="' + (172 + i * 5.2).toFixed(1) + '" width="' + (30 + r() * 70).toFixed(0) + '" height="1.6" rx=".8"/>';
    } else if (v === 1) {   /* a city at dusk */
      h += '<circle class="s-sun" cx="70" cy="60" r="18"/>';
      for (i = 0; i < 14; i++) { var w = 18 + r() * 20, ht = 50 + r() * 100; x = i * 26 - 4; y = 220 - ht; h += '<rect class="s-bld s-b' + (i % 3) + '" x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" width="' + w.toFixed(0) + '" height="' + ht.toFixed(0) + '"/>';
        for (var wy = y + 8; wy < 212; wy += 11) for (var wx = x + 4; wx < x + w - 5; wx += 8) if (r() > .35) h += '<rect class="s-win" x="' + wx.toFixed(0) + '" y="' + wy.toFixed(0) + '" width="4" height="6" rx="1"/>'; }
    } else if (v === 2) {   /* a coast with boats */
      h += '<circle class="s-sun" cx="90" cy="56" r="26"/><rect class="s-water" y="104" width="360" height="116"/>';
      for (i = 0; i < 16; i++) h += '<path class="s-wave" d="M' + (r() * 330).toFixed(0) + ' ' + (112 + i * 7) + ' q8 -5 16 0 t16 0 t16 0" fill="none" stroke-width="2" stroke-linecap="round"/>';
      h += '<path class="s-far" d="M250 104 L290 60 L326 84 L360 56 V130 H250Z"/><path class="s-near" d="M0 220 L0 176 Q60 160 120 190 T220 200 V220Z"/>';
      [[150, 130, 1], [230, 150, .8], [60, 148, .7]].forEach(function (b) { h += '<g transform="translate(' + b[0] + ' ' + b[1] + ') scale(' + b[2] + ')"><path class="s-sail" d="M0 0 L0 -34 L22 -6Z"/><path class="s-hull" d="M-10 2 H28 L20 12 H-4Z"/></g>'; });
    } else {   /* farmland and a barn */
      h += '<circle class="s-sun" cx="300" cy="46" r="20"/><path class="s-far" d="M0 100 Q90 70 190 96 T360 90 V130 H0Z"/><path class="s-mid" d="M0 126 Q120 100 240 124 T360 118 V220 H0Z"/>';
      for (i = 0; i < 12; i++) h += '<path class="s-row" d="M' + (-20 + i * 36) + ' 220 L' + (150 + i * 4) + ' 128" fill="none" stroke-width="3"/>';
      h += '<rect class="s-barn" x="228" y="112" width="44" height="30"/><path class="s-roof" d="M222 112 L250 92 L278 112Z"/><rect class="s-door" x="242" y="124" width="16" height="18"/>';
      for (i = 0; i < 7; i++) { x = 20 + r() * 150; y = 134 + r() * 40; h += '<circle class="s-bush" cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + (6 + r() * 8).toFixed(0) + '"/>'; }
    }
    return h + '</svg>';
  }
  var PEOPLE = 'Aiko Mori,Amara Okafor,Bruno Costa,Beatriz Lima,Camille Roy,Chen Wei,Daniel Reyes,Dara Singh,Elena Petrova,Emil Berg,Farah Khan,Felix Wagner,Gita Rao,Gustavo Pena,Hana Sato,Hugo Alves,Ines Duarte,Ivan Kovac,Jonas Berg,Julia Moreau,Kenji Ono,Klara Novak,Lena Fischer,Luca Bianchi,Maya Chen,Mateo Silva,Nadia Aziz,Noah Park,Omar Haddad,Olivia Reed,Priya Nair,Pablo Ruiz,Quinn Avery,Rafa Mendes,Ravi Patel,Sofia Lund,Stefan Roth,Tomas Rey,Tara Quinn,Uma Desai,Vera Holm,Victor Lang,Wen Li,Xavier Dube,Yara Haas,Zoe Marsh'.split(',');

  /* a pair of phones, light and dark: spec.body(theme) -> html, spec.wire(phone, opt) after it is in the page */
  function pair(spec) {
    var pv = document.createElement('div'); pv.className = 'gp gp-pv';
    lazy(pv, function () {
      var row = document.createElement('div'); row.className = 'gp-pair';
      [['light', 'Light'], ['dark', 'Dark']].forEach(function (m) {
        var side = document.createElement('div'); side.className = 'gp-side';
        side.innerHTML = '<div class="gp-side-head"><span class="gp-cap">' + m[1] + '</span></div>';
        var dev = document.createElement('div'); dev.className = 'gp-device';
        var ph = document.createElement('div'); ph.className = 'gp-phone gs-phone'; ph.setAttribute('data-theme', m[0]); ph.setAttribute('data-opt', spec.opt); ph.style.setProperty('--gp-h', (spec.height || 700) + 'px');
        ph.innerHTML = spec.body(m[0]); dev.appendChild(ph); side.appendChild(dev); row.appendChild(side);
      });
      pv.appendChild(row);
      pv._after = function () { pv.querySelectorAll('.gs-phone').forEach(function (ph) { if (spec.wire) spec.wire(ph); }); };
      if (spec.note) { var n = document.createElement('p'); n.className = 'gp-note'; n.textContent = spec.note; pv.appendChild(n); }
    });
    return pv;
  }
  var TOP = function (title, actions) { return '<header class="s4-top-app-bar"><div class="s4-app-bar-title-group"><h3 class="s4-app-bar-title">' + title + '</h3></div><div class="s4-app-bar-actions">' + (actions || '') + '</div></header>'; };

  /* the global tooltip lives on <body>, so the option under the pointer is named there for glass-numbers.css */
  document.addEventListener('pointerover', function (e) { var p = e.target.closest && e.target.closest('.gs-phone'); if (p) document.body.setAttribute('data-gs-opt', p.getAttribute('data-opt')); });
  document.addEventListener('focusin', function (e) { var p = e.target.closest && e.target.closest('.gs-phone'); if (p) document.body.setAttribute('data-gs-opt', p.getAttribute('data-opt')); });

  /* ================= 1. the five small pieces on one screen ================= */
  function smallPhone() {
    return function () {
      var n = ++uid, letters = [], rows = '', seen = {}, id = 'gs' + n;
      PEOPLE.forEach(function (p, i) {
        var L = p[0];
        if (!seen[L]) { seen[L] = 1; letters.push(L); rows += '<li class="gp-sec" id="' + id + '-' + L + '" data-l="' + L + '">' + L + '</li>'; }
        var lead = i % 3 === 1 ? '<span class="gp-thumb">' + scene(i % 4) + '</span>' : '<span class="s4-avatar">' + p.split(' ').map(function (w) { return w[0]; }).join('') + '</span>';
        rows += '<li><div class="s4-list-item"><span class="s4-list-leading">' + lead + '</span><span class="s4-list-content"><span class="s4-list-headline">' + p + '</span><span class="s4-list-supporting">Last seen ' + (1 + (i * 7) % 28) + (1 + (i * 7) % 28 === 1 ? ' day ago' : ' days ago') + '</span></span></div></li>';
      });
      return TOP('Trip Crew', '<button class="s4-icon-button" type="button" aria-label="Share" data-tooltip="Share Trip">' + ic('share') + '</button><button class="s4-icon-button" type="button" aria-label="Filter" data-tooltip="Filter Crew">' + ic('filter') + '</button>') +
        '<div class="gp-scroll gs-scroll" id="' + id + '" data-top-id="' + id + '">' +
        '<figure class="gp-hero">' + scene(0) + '</figure>' +
        '<section class="gp-card gs-card"><div class="gs-card-head"><b>Daily Limit</b><small>Drag the handle</small></div><div class="s4-slider" data-label data-prefix="$"><input type="range" min="0" max="200" step="5" value="85" aria-label="Daily Limit"></div></section>' +
        '<section class="gp-card gs-card"><div class="gs-card-head"><b>Spending</b><small>Touch or hover the line</small></div><figure class="s4-chart" data-type="line" data-labels="Mon,Tue,Wed,Thu,Fri,Sat,Sun" data-values="84,120,96,150,132,188,142" data-format="currency:USD" data-name="Spending" data-no-table></figure></section>' +
        '<ul class="s4-list gp-list">' + rows + '</ul></div>' +
        '<div class="s4-index" role="group" aria-label="Jump to Letter">' + letters.map(function (L) { return '<a class="s4-index-letter" href="#' + id + '-' + L + '">' + L + '</a>'; }).join('') + '<span class="s4-index-bubble" aria-hidden="true"></span></div>' +
        '<button class="s4-jump-pill" type="button" data-contained data-place="top" hidden>' + ic('chevron-up') + '<span class="gs-pill-label">3 New Items</span></button>';
    };
  }
  function smallWire(ph) {
    var sc = ph.querySelector('.gs-scroll'), pill = ph.querySelector('.s4-jump-pill'), lab = pill.querySelector('.gs-pill-label'), top = true;
    setTimeout(function () { S4.jumpPill(pill, true); }, 300);
    sc.addEventListener('scroll', function () { var t = sc.scrollTop < 120; if (t !== top) { top = t; S4.transition.swap(lab, t ? '3 New Items' : 'Back to Top'); } }, { passive: true });
    pill.addEventListener('click', function () { sc.scrollTo({ top: 0, behavior: S4.motion.reduced() ? 'auto' : 'smooth' }); });
  }

  /* ================= 2. numbers ================= */
  var DESC = [['Groceries', 86.4], ['Train Pass', 54], ['Coffee Beans', 18.75], ['Museum Tickets', 62], ['Dinner Out', 118.5]];
  function fmt(n) { return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function parts(n) { var s = fmt(Math.abs(n)), i = s.indexOf('.'); return { int: s.slice(0, i), dec: s.slice(i) }; }
  /* a figure in the style of the option: A is one plain string; B and C split currency, whole part and decimals */
  function figure(opt, n, kind) {
    var p = parts(n); if (kind === 'balance') p.dec = '';
    if (opt === 'A') return '<span class="gs-fig" data-kind="' + kind + '"><span class="gs-whole">$' + p.int + p.dec + '</span></span>';
    return '<span class="gs-fig" data-kind="' + kind + '"><span class="gs-cur">$</span><span class="gs-whole">' + p.int + '</span><span class="gs-dec">' + p.dec + '</span></span>';
  }
  function setFig(opt, el, n) {
    var p = parts(n), w = el.querySelector('.gs-whole'), d = el.querySelector('.gs-dec'); if (el.getAttribute('data-kind') === 'balance') p.dec = '';
    if (opt === 'A') S4.transition.roll(w, '$' + p.int + p.dec); else { S4.transition.roll(w, p.int); S4.transition.roll(d, p.dec); }
  }
  function amountCell(opt, n) {
    var p = parts(n);
    return opt === 'A' ? '$' + p.int + p.dec : '<span class="gs-cur">$</span>' + p.int + '<span class="gs-dec">' + p.dec + '</span>';
  }
  function numbersPhone(opt) {
    return function () {
      var rows = DESC.map(function (r) { return '<tr><td>' + r[0] + '</td><td class="num s4-num">' + amountCell(opt, r[1]) + '</td></tr>'; }).join('');
      var mark = opt === 'C' ? '<span class="gs-mark s4-status" data-tone="primary" data-dir="up" role="img" aria-label="Up" hidden>' + ic('chevron-up') + '</span>' : '';
      var delta = opt === 'C' ? '<span class="gs-delta s4-status" data-tone="primary" aria-live="polite"></span>' : '';
      return TOP('Spending', '<button class="s4-icon-button" type="button" aria-label="Filter">' + ic('filter') + '</button>') +
        '<div class="gp-scroll gs-nums">' +
        '<div class="gs-stats">' +
          '<div class="gs-stat"><span class="gs-label">Balance</span>' + figure(opt, 6240, 'balance') + '</div>' +
          '<div class="gs-stat"><span class="gs-label">Expenses</span><span class="gs-fig" data-kind="count"><span class="gs-whole">24</span>' + (opt === 'A' ? '' : '<span class="gs-unit"> items</span>') + '</span></div>' +
          '<div class="gs-stat"><span class="gs-label-row"><span class="gs-label">Change</span>' + mark + '</span><span class="gs-fig" data-kind="pct"><span class="gs-whole">+11.7</span>' + (opt === 'A' ? '%' : '<span class="gs-unit">%</span>') + '</span></div>' +
        '</div>' +
        '<section class="gp-card gs-card gs-total"><span class="gs-label">This Month</span><div class="gs-total-row">' + figure(opt, 1284.5, 'total') + delta + '</div>' +
          '<button class="s4-button gs-add" type="button" data-variant="filled">Add Expense</button></section>' +
        '<section class="gp-card gs-card"><div class="s4-table-wrap" data-layout="scroll"><table class="s4-table" aria-label="Recent expenses"><thead><tr><th scope="col" data-primary>Recent</th><th scope="col" class="num">Amount</th></tr></thead><tbody>' + rows + '</tbody></table></div></section>' +
        '</div>';
    };
  }
  function numbersWire(opt) {
    return function (ph) {
      var st = { total: 1284.5, balance: 6240, count: 24, last: 1150, i: 0 }, adds = [42, 18.5, 120, 7.25, 63];
      var q = function (k) { return ph.querySelector('.gs-fig[data-kind="' + k + '"]'); };
      var tb = ph.querySelector('tbody'), delta = ph.querySelector('.gs-delta'), mark = ph.querySelector('.gs-mark'), t1, t2;
      ph.querySelector('.gs-add').addEventListener('click', function () {
        var a = adds[st.i++ % adds.length]; st.total += a; st.balance -= a; st.count++;
        var pct = (st.total - st.last) / st.last * 100;
        setFig(opt, q('total'), st.total); setFig(opt, q('balance'), st.balance);
        S4.transition.roll(q('count').querySelector('.gs-whole'), String(st.count));
        var pt = (pct >= 0 ? '+' : '') + pct.toFixed(1); S4.transition.roll(q('pct').querySelector('.gs-whole'), pt);
        var tr = document.createElement('tr'); tr.innerHTML = '<td>New Expense</td><td class="num s4-num">' + amountCell(opt, a) + '</td>'; tb.insertBefore(tr, tb.firstChild); if (tb.children.length > 6) tb.removeChild(tb.lastChild);
        if (delta) {   /* C: a short-lived delta and a standing mark */
          delta.textContent = '+$' + (a % 1 ? a.toFixed(2) : a); delta.setAttribute('data-show', ''); clearTimeout(t1); t1 = setTimeout(function () { delta.removeAttribute('data-show'); }, 2600);
          mark.hidden = false; mark.setAttribute('data-dir', pct >= 0 ? 'up' : 'down'); mark.setAttribute('aria-label', pct >= 0 ? 'Up' : 'Down');
        }
      });
    };
  }

  /* ================= the cards ================= */
  function put(id, list) { var g = document.getElementById(id); list.forEach(function (o) { g.appendChild(S4Review.card({ pick: o.pick, letter: o.letter, title: o.title, tag: o.tag, desc: o.desc, preview: o.preview })); }); }
  var NOTE1 = 'Hover the icons at the top (long-press on a phone) for the tooltip. Drag the slider handle, drag the letters at the edge, touch the chart line, and scroll for the pill.';
  put('g-small', [
    { pick: 'small:A', letter: 'A', title: 'Today', tag: 'Today', desc: 'Each piece as it is now: the slider chip and the letter bubble are 44 tall with their own widths, the jump pill is 48, the chart readout is a small two-line rounded box, the tooltip is a small box. They emerge and leave in their own ways.',
      preview: pair({ opt: 'A', body: smallPhone(), wire: smallWire, note: NOTE1 }) },
    { pick: 'small:B', letter: 'B', title: 'One Shape, Three Sizes', tag: 'New', desc: 'One pill shape and one hairline. Three heights: small 28 (tooltip), medium 36 (slider chip, letter bubble), large 44 (jump pill, chart readout). Each size has one type style. All of them Emerge from their cause with the same motion and leave the same way back.',
      preview: pair({ opt: 'B', body: smallPhone(), wire: smallWire, note: NOTE1 }) },
    { pick: 'small:C', letter: 'C', title: 'One Shape, One Size', tag: 'New', desc: 'Every piece is the same 36 tall pill with the same type; only its width changes with its words. The chart readout becomes one line (day and value). Same Emerge in and out.',
      preview: pair({ opt: 'C', body: smallPhone(), wire: smallWire, note: NOTE1 }) }
  ]);
  var NOTE2 = 'Tap Add Expense: the total, the balance, the count and the change roll.';
  put('g-nums', [
    { pick: 'numbers:A', letter: 'A', title: 'Today', tag: 'Today', desc: 'Figures as Orion sets them now: one string in the stat style, the amount column right-aligned with tabular numerals. Values roll when they change.',
      preview: pair({ opt: 'A', height: 720, body: numbersPhone('A'), wire: numbersWire('A'), note: NOTE2 }) },
    { pick: 'numbers:B', letter: 'B', title: 'Hero Figures', tag: 'New', desc: 'Big, tightly tracked Inter display figures with tabular numerals. The currency, the unit and the decimals are smaller and quieter (on-surface-variant). The whole part and the decimals roll separately with S4.transition.roll.',
      preview: pair({ opt: 'B', height: 720, body: numbersPhone('B'), wire: numbersWire('B'), note: NOTE2 }) },
    { pick: 'numbers:C', letter: 'C', title: 'Hero Figures With a Change Mark', tag: 'New', desc: 'As B, plus a small tinted up or down mark beside the change figure, and a short-lived delta (“+$42”) beside the total that fades about two seconds after it rolls.',
      preview: pair({ opt: 'C', height: 720, body: numbersPhone('C'), wire: numbersWire('C'), note: NOTE2 }) }
  ]);

  S4Review.page('glass-numbers');
  var more = document.getElementById('gn-more'), note = document.getElementById('rv-note');
  if (more && note) {
    more.value = note.value;
    more.addEventListener('input', function () { note.value = more.value; note.dispatchEvent(new Event('input')); });
    note.addEventListener('input', function (e) { if (e.isTrusted) more.value = note.value; });
  }
})();
