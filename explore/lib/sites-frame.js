/* One invented site of the lab "Sites That Can Be Anything" (round 154), drawn from its address:
     sites-frame.html?site=ash|blow|stool|firn &open= &edge= &follow= &reach= &page=shop&change= &at=<selector> &still=1
   The pictures are rendered for this lab (no photographs, no real places or people). Looks: sites/sites.css. */
(function () {
  'use strict';
  var q = new URLSearchParams(location.search), R = document.documentElement, B = document.body;
  var get = function (k, d) { return q.get(k) || d; };
  var site = get('site', 'ash'), reach = get('reach', 'own'), today = reach === 'today', page = get('page', '');
  var D = { ash: 'cover', blow: 'poster', stool: 'cover', firn: 'cover' };
  R.dataset.site = site; R.dataset.reach = reach;
  R.dataset.open = get('open', today ? 'split' : D[site]); R.dataset.edge = get('edge', today ? 'frame' : 'full'); R.dataset.follow = get('follow', today ? 'still' : 'hold');
  if (q.get('still')) R.dataset.stillFrame = '';
  var VER = q.get('v') ? '?v=' + q.get('v') : '', open = R.dataset.open, edge = R.dataset.edge;

  /* ---------- a brand is one set: color, face, corners, page ---------- */
  var SEED = { ash: '#ff5a1f', blow: '#7c4dff', stool: '#e23a1e', firn: null }, FACE = { ash: "'Grenze Gotisch', serif", blow: "'Anybody', sans-serif", stool: "'Young Serif', serif" };
  var COLORS = { tomato: '#e23a1e', butter: '#f2b705', sky: '#2f7fd6', moss: '#4d7a2f' };
  function brand(seed) {
    var t = { seed: seed, save: false, mode: 'light' };
    if (site === 'ash') t.mode = reach === 'own' ? 'dark' : 'light';
    if (site !== 'firn' && !today) t.display = FACE[site];
    if (reach === 'own') { t.surfaces = site === 'blow' || site === 'ash' ? 'neutral' : site === 'firn' ? undefined : 'tinted'; t.corners = { ash: 'firm', stool: 'round', blow: 'round' }[site]; }
    if ((site === 'ash' || site === 'stool') && reach === 'own') t.variant = 'vibrant';
    Object.keys(t).forEach(function (k) { if (t[k] == null) delete t[k]; });
    S4.theme(t);
  }

  /* ---------- pieces ---------- */
  var img = function (n, alt, extra) { return '<img src="sites/' + n + '.webp' + VER + '" alt="' + (alt || '') + '"' + (extra || '') + '>'; };
  var btn = function (label, o) { o = o || {}; return '<button class="s4-button" type="button" data-size="m"' + (o.v ? ' data-variant="' + o.v + '" data-color="neutral"' : '') + '>' + label + '</button>'; };
  var header = function (name, action, theme) { return '<header class="s4-site-header"' + (theme ? ' data-theme="' + theme + '" data-lead' : '') + '><div class="s4-site-bar"><a class="s4-site-logo" href="#top">' + name + '</a><div class="s4-site-actions">' + (action ? '<button class="s4-button" type="button" data-variant="text" data-color="neutral" data-keep>' + action + '</button>' : '') + '</div></div></header>'; };
  var split = function (kicker, title, lead, a, b, pic, alt, ratio) { return '<section class="sx-split" id="top"><div class="s4-hero-text"><p class="s4-kicker s4-eyebrow">' + kicker + '</p><h1 class="s4-hero-title">' + title + '</h1><p class="s4-site-lead">' + lead + '</p><div class="s4-site-actions-row" style="inline-size:100%"><button class="s4-button" data-size="m" type="button" style="flex:1 1 100%">' + a + '</button><button class="s4-button" data-size="m" data-variant="tonal" data-color="neutral" type="button" style="flex:1 1 100%">' + b + '</button></div></div><figure class="sx-frame" style="aspect-ratio:' + (ratio || '1') + '">' + img(pic, alt) + '</figure></section>'; };
  var pic = function (cls, n, alt, drift) { return '<figure class="' + cls + '"' + (drift ? ' data-drift' : '') + '>' + img(n, alt) + '</figure>'; };

  var S = {};
  /* ================= Ashpan: a fire kitchen ================= */
  S.ash = function () {
    var words = 'One fire, one pot, thirty seats.', over = open !== 'split';
    B.className = 's4-site' + (over ? ' sx-over' : '') + (open === 'poster' ? ' sx-named' : '');
    var fire = pic('ash-fire' + (edge === 'frame' ? ' sx-frame' : ''), 'embers', 'Oak embers, close up', 1), bowls = pic('ash-fire' + (edge === 'frame' ? ' sx-frame' : ''), 'bowls', 'Three bowls of soup on a dark table', 1);
    if (edge === 'frame') { fire = '<div class="sx-wrap">' + fire + '</div>'; bowls = '<div class="sx-wrap">' + bowls + '</div>'; }
    var first = open === 'cover' ? '<section class="sx-cover" id="top" data-theme="dark"><div class="sx-pic">' + img('pot', 'An iron pot hanging over a bed of embers') + '</div><div class="sx-words"><h1 class="sx-poster">Ashpan</h1><p class="sx-lead">' + words + '</p>' + btn('Book a Table') + '</div></section>'
      : open === 'poster' ? '<section id="top" style="padding-block-start:calc(var(--s4-size-top-app-bar) + var(--s4-space-6))"><div class="sx-wrap sx-stack" style="gap:var(--s4-space-6)"><h1 class="sx-poster ash-big">One<br>Fire</h1><p class="sx-lead">One pot, thirty seats, from seven.</p>' + btn('Book a Table') + '</div><figure style="aspect-ratio:1/1;margin-block-start:var(--s4-space-6);overflow:clip">' + img('pot', 'An iron pot hanging over a bed of embers', ' style="object-position:50% 42%"') + '</figure></section>'
      : split('A Fire Kitchen, Thirty Seats', 'One Fire, One Pot, One Long Table', 'We light the oak at noon. By seven it is embers, and that is when we cook.', 'Book a Table', 'See the Menu', 'pot', 'An iron pot hanging over a bed of embers', '4/5');
    return header('Ashpan', 'Menu', open === 'cover' ? 'dark' : '') + '<main id="main">' + first +
      '<section class="sx-pad"><p class="sx-title" data-arrive>We light the oak at noon. By seven it is only embers. That is when we cook.</p></section>' + fire +
      '<section class="sx-pad sx-stack" style="gap:var(--s4-space-10)"><h2 class="sx-title" data-arrive>Tonight</h2><dl class="ash-menu">' +
      [['Leeks Buried in Ash', '14', 'Peeled at the table. Brown butter, hazelnut.'], ['Three Soups', '16', 'Red pepper, squash, nettle.'], ['Hogget, Eleven Hours', '29', 'The shoulder, from the pot on the hook.'], ['Burnt Cream', '9', 'Burnt with a coal, not a torch.']].map(function (d) { return '<div data-arrive><dt>' + d[0] + '</dt><dd class="ash-price">' + d[1] + '</dd><dd class="sx-note">' + d[2] + '</dd></div>'; }).join('') + '</dl></section>' + bowls +
      '<section class="sx-pad sx-stack"><h2 class="sx-title" data-arrive>Come Hungry, Come at Seven</h2><dl class="ash-hours" data-arrive><dt>Tuesday to Saturday</dt><dd>From 7</dd><dt>Sunday</dt><dd>Noon to 4</dd><dt>Where</dt><dd>14 Kiln Lane, by the canal</dd></dl></section></main><footer class="sx-end"><p class="sx-note">Ashpan is an invented restaurant.</p></footer>';
  };
  /* ================= Blow In: a brass festival ================= */
  S.blow = function () {
    var over = open !== 'split'; B.className = 's4-site bl-ground' + (over ? ' sx-over' : '');
    var fit = function (t) { return '<span class="sx-fit">' + t + '</span>'; };
    var day = function (n, name, when, acts, extra) { return '<section class="bl-day bl-ground bl-' + n + '"><div class="bl-head"><h2 style="font:inherit">' + name + '</h2><span>' + when + '</span></div><ul class="bl-bands">' + acts.map(function (a) { return '<li data-arrive>' + fit(a) + '</li>'; }).join('') + '</ul>' + (extra || '') + '</section>'; };
    var first = open === 'split' ? split('June 5 to 7 · Skelly Harbour', 'Three Days of Brass by the Sea', 'Forty bands, two stages and one long parade along the harbour wall.', 'Get Tickets', 'See the Line-Up', 'horns-flat', 'Seven brass horn bells', '1')
      : '<section class="bl-open" id="top"><h1 class="sx-poster" aria-label="Blow In">' + fit('Blow') + fit('In') + '</h1><figure class="bl-horns">' + img('horns', 'Seven brass horn bells') + '</figure><div class="bl-when"><p>Three days of brass<br>June 5 to 7, Skelly Harbour</p>' + btn('Tickets') + '</div></section>';
    if (today) return header('Blow In', 'Tickets') + '<main id="main">' + first + '<section class="s4-site-section"><div class="s4-site-section-head"><h2 class="s4-site-title">The Line-Up</h2></div><ul class="s4-list" data-style="segmented">' + ['Tin Regatta', 'Nine Cousins', 'Hotel Fanfare', 'The Low Road'].map(function (n, i) { return '<li><div class="s4-list-item"><span class="s4-list-content"><span class="s4-list-headline">' + n + '</span><span class="s4-list-supporting">Friday, ' + (5 + i) + ' pm</span></span></div></li>'; }).join('') + '</ul></section></main>';
    return header('Blow In', 'Line-Up') + '<main id="main">' + first +
      day(2, 'Friday', 'From 5 pm', ['Tin Regatta', 'Low Road', 'Nine Cousins', 'Big Quiet']) + '<section class="bl-ground bl-2" style="overflow:clip">' + pic('bl-solo', 'horn', 'A coiled brass horn', 1) + '</section>' +
      day(3, 'Saturday', 'From noon', ['Hotel Fanfare', 'Salt & Valve', 'Oompa', 'The Tide Band']) +
      day(1, 'Sunday', 'The parade, 11 am', ['Everyone'], '<p class="sx-lead" style="font-weight:500">Bring anything you can blow into. We start at the lighthouse and stop when the wall runs out.</p>' + '<div class="bl-when" style="display:flex;justify-content:space-between;align-items:center"><p style="font-size:28px;font-weight:700">48 for all three</p>' + btn('Get Tickets', { v: 'tonal' }) + '</div>') +
      '</main><footer class="sx-end"><p>Blow In is an invented festival.</p></footer>';
  };
  /* ================= Threeleg: one stool ================= */
  var NAMES = [['tomato', 'Tomato'], ['butter', 'Butter'], ['sky', 'Sky'], ['moss', 'Moss']];
  S.stool = function () {
    if (page === 'shop') return shop();
    var over = open !== 'split'; B.className = 's4-site' + (over ? ' sx-over' : '');
    var pick = '<div class="s4-button-group" data-connected data-select="single" aria-label="Color">' + NAMES.map(function (n, i) { return '<button class="s4-button" type="button" value="' + n[0] + '" aria-pressed="' + !i + '">' + n[1] + '</button>'; }).join('') + '</div>';
    var first = over ? '<section class="sx-cover st-cover" id="top"><div class="sx-pic st-pic" id="st-pic">' + img('stool-tomato', 'A round red stool with three legs') + '</div><div class="sx-words" data-place="top"><h1 class="sx-poster">Threeleg</h1><p class="sx-lead">It never wobbles. That is the whole idea.</p></div><div class="sx-foot">' + pick + '<div class="st-order"><span class="st-price">£140</span>' + btn('Order the Stool') + '</div></div></section>'
      : split('Made in Aldery Since 1998', 'A Stool That Never Wobbles', 'Three legs always find the floor. Solid ash, one paint pot, four colors.', 'Order the Stool', 'See How It Is Made', 'stool-tomato', 'A round red stool with three legs', '1');
    return header('Threeleg', 'Shop') + '<main id="main">' + first +
      '<section class="sx-pad" style="padding-block-end:var(--s4-space-10)"><p class="sx-title" data-arrive>Four legs argue with the floor. Three never do.</p></section>' + made() +
      '<section class="sx-pad"><dl class="st-facts">' + [['Solid Ash', 'From one wood, forty miles away.'], ['No Screws', 'Each leg is wedged through the seat. You can see the ends.'], ['Sit, Stand, Stack', '45 cm high. Holds 200 kg, or one careful painter.']].map(function (f) { return '<div data-arrive><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>'; }).join('') + '</dl></section></main><footer class="sx-end"><p>Threeleg is an invented workshop.</p></footer>';
  };
  function made() {
    return '<section class="st-made" id="made">' + pic('st-a', 'stools', 'Four stools in a row: blue, red, green and yellow', 1) +
      '<div class="st-band sx-stack"><h2 class="sx-title">Painted in One Dip</h2><p class="sx-lead">Seat first, then the feet. What the paint does not reach stays wood.</p></div>' +
      pic('st-b', 'seat', 'The seat from above, the three leg ends showing', 1) + '<div class="st-say sx-stack" style="gap:var(--s4-space-3)"><h3 class="sx-title" style="font-size:' + (edge === 'layer' ? '24px' : '32px') + '">Wedged, Not Screwed</h3><p class="sx-lead">The three marks are the ends of the legs.</p></div></section>';
  }
  /* two pages of a shop: what happens between them */
  function shop() {
    B.className = 's4-site'; R.dataset.change = get('change', 'soft');
    return header('Threeleg', 'Basket') + '<main id="main"><div class="sh-page" id="sh-list"><h1 class="sx-title">Pick a Color</h1><ul class="sh-grid">' + NAMES.map(function (n) { return '<li><button class="sh-tile" type="button" value="' + n[0] + '">' + img('stool-' + n[0]) + '<span><b style="font-weight:inherit">' + n[1] + '</b><b style="font-weight:inherit">£140</b></span></button></li>'; }).join('') + '</ul></div>' +
      '<div class="sh-page sh-hero-page" id="sh-one" hidden><img class="sh-hero" src="sites/stool-tomato.webp' + VER + '" alt=""><div class="sx-stack"><h1 class="sx-title" id="sh-name">Tomato</h1><p class="sx-lead">Solid ash, one dip of paint, three legs that always find the floor.</p><div class="sx-row">' + btn('Add to Basket') + '<button class="s4-button" type="button" data-size="m" data-variant="tonal" data-color="neutral" id="sh-back">All Colors</button></div></div></div></main>';
  }
  /* ================= Firn: people who read old snow. Plain Orion: no color, Inter, no dial turned ================= */
  S.firn = function () {
    var over = open !== 'split'; B.className = 's4-site' + (over ? ' sx-over' : '');
    var first = over ? '<section class="sx-cover" id="top"><div class="sx-pic">' + img('snow', 'Wind-carved snow under a clear sky, the sun low') + '</div><div class="sx-words fi-words" data-place="top"><h1 class="sx-poster">Firn</h1><p class="sx-lead" style="font-weight:500">Snow that has seen a summer and stayed. We drill it, and read it.</p></div></section>'
      : split('The Firn Group', 'We Read Old Snow', 'Every winter leaves a layer. We drill down through them and read what each one kept.', 'Read the Latest Core', 'Meet the Group', 'snow', 'Wind-carved snow under a clear sky', '1');
    var STEPS = [['12', 'Last Winter to 1990', 'Still snow. You could blow a note through it: the air between the grains is the air outside.', 3], ['88', 'The Air Closes', 'The grains have grown together. From here down, every bubble is sealed.', 21], ['341', 'A Dark Line', 'A volcano. Three weeks of ash, thinner than a coin.', 55], ['1,120', 'A Warm Century', 'Clear bands: summers when the surface melted and froze again by night.', 72], ['2,406', 'The Bottom', 'Snow that fell on nobody. It took us four seasons to reach it.', 88]];
    return header('Firn', 'Papers') + '<main id="main">' + first +
      '<section class="sx-pad" style="padding-block-end:var(--s4-space-10)"><p class="sx-title" data-arrive>Every winter leaves a layer. Go down, and you go back.</p></section>' +
      '<section class="fi-story" id="story"><div class="fi-core">' + img('core', 'A tall core of ice, white at the top and blue at the bottom') + '</div><div class="fi-steps">' + STEPS.map(function (s) { return '<div class="fi-step" data-arrive><div class="fi-slice" style="--at:' + s[3] + '">' + img('core') + '</div><p class="fi-depth" style="color:var(--md-sys-color-on-surface);font-size:56px;line-height:.9">' + s[0] + '<small> m</small></p><h3>' + s[1] + '</h3><p>' + s[2] + '</p></div>'; }).join('') + '</div></section>' +
      '<section class="sx-pad sx-stack"><h2 class="sx-title" data-arrive>Papers</h2><ul class="s4-list" data-style="segmented" style="inline-size:100%">' + [['How Air Gets Trapped', 'With 88 measured cores'], ['Ash, Dated by Its Shape', 'Four volcanoes, one winter each'], ['A Century That Melted', 'What clear ice says about summer']].map(function (p) { return '<li><div class="s4-list-item"><span class="s4-list-content"><span class="s4-list-headline">' + p[0] + '</span><span class="s4-list-supporting">' + p[1] + '</span></span></div></li>'; }).join('') + '</ul></section></main><footer class="sx-end"><p>Firn is an invented research group.</p></footer>';
  };

  B.insertAdjacentHTML('afterbegin', S[site]()); brand(SEED[site]);
  if (window.S4 && S4.init) S4.init(document);

  /* poster lines: every line fills the width by the face's own width axis, then by size */
  function fitLines() {
    document.querySelectorAll('.sx-fit').forEach(function (s) {
      var w = s.parentElement.clientWidth, lo = 50, hi = 150; s.style.fontSize = '';
      for (var i = 0; i < 9; i++) { var m = (lo + hi) / 2; s.style.fontStretch = m + '%'; if (s.getBoundingClientRect().width > w) hi = m; else lo = m; }
      s.style.fontStretch = lo + '%'; var k = w / s.getBoundingClientRect().width; if (k < .995 || k > 1.02) s.style.fontSize = Math.min(k, 1.7) * parseFloat(getComputedStyle(s).fontSize) + 'px';
    });
  }
  /* the header wears the picture's side while it lies on it, and the page's own once it is glass */
  var head = document.querySelector('.s4-site-header[data-lead]');
  if (head && R.dataset.theme !== 'dark') new MutationObserver(function () { if (head.hasAttribute('data-scrolled')) head.removeAttribute('data-theme'); else head.dataset.theme = 'dark'; }).observe(head, { attributes: true, attributeFilter: ['data-scrolled'] });

  /* Threeleg: the whole page takes the color of the stool */
  var group = document.querySelector('.st-cover .s4-button-group');
  if (group) group.addEventListener('click', function (e) {
    var b = e.target.closest('button[value]'), box = document.getElementById('st-pic'); if (!b || box.dataset.now === b.value) return; box.dataset.now = b.value;
    var n = new Image(); n.alt = 'A round stool with three legs, ' + b.textContent; n.src = 'sites/stool-' + b.value + '.webp' + VER;
    n.decode().then(function () { if (box.dataset.now !== b.value) return; var old = [].slice.call(box.children); box.appendChild(n); brand(COLORS[b.value]); S4.motion.animate(n, [{ opacity: 0 }, { opacity: 1 }], 'slow-effects').finished.then(function () { old.forEach(function (o) { o.remove(); }); }); });
  });

  /* the shop: soft (the header stays, the page changes under it), travel (the picture comes along), plain (a cut) */
  if (page === 'shop') {
    var list = document.getElementById('sh-list'), one = document.getElementById('sh-one'), big = one.querySelector('.sh-hero'), at = 0, from = null;
    var fade = function (el, y) { S4.motion.animate(el, [{ opacity: 0, transform: y ? 'translateY(' + y + 'px)' : 'none' }, { opacity: 1, transform: 'none' }], 'spatial'); };
    var go = function (to, tile) {
      var how = R.dataset.change, still = S4.motion.reduced();
      if (to === 'one') {
        from = tile; var small = tile.querySelector('img'), a = small.getBoundingClientRect(); at = scrollY; big.src = small.src; document.getElementById('sh-name').textContent = tile.querySelector('b').textContent; brand(COLORS[tile.value]);
        list.hidden = true; one.hidden = false; scrollTo(0, 0);
        if (still || how === 'plain') return;
        if (how === 'soft') return fade(one, 24);
        var b = big.getBoundingClientRect(); S4.motion.animate(big, [{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + a.width / b.width + ')' }, { transform: 'none' }], 'spatial'); fade(one.lastElementChild, 24);
      } else {
        var s = big.getBoundingClientRect(); one.hidden = true; list.hidden = false; scrollTo(0, how === 'plain' ? 0 : at); if (still || how === 'plain') return;
        if (how === 'soft') return fade(list, -24);
        fade(list, 0); var t = from.querySelector('img'), e = t.getBoundingClientRect(); from.style.zIndex = 1; from.style.position = 'relative'; t.style.transformOrigin = '0 0';
        S4.motion.animate(t, [{ transform: 'translate(' + (s.left - e.left) + 'px,' + (s.top - e.top) + 'px) scale(' + s.width / e.width + ')' }, { transform: 'none' }], 'spatial').finished.then(function () { from.style.zIndex = ''; });
      }
    };
    list.addEventListener('click', function (e) { var t = e.target.closest('.sh-tile'); if (t) go('one', t); });
    document.getElementById('sh-back').onclick = function () { go('list'); };
  }

  /* a browser without scroll-driven animation (before Safari 26): the same three moves, set from the scroll position */
  if (!CSS.supports('animation-timeline: view()') && !matchMedia('(prefers-reduced-motion: reduce)').matches && R.dataset.follow !== 'still') {
    var set = [], add = function (sel, frames, range) { document.querySelectorAll(sel).forEach(function (el) { var a = el.animate(frames, { duration: 1000, fill: 'both' }); a.pause(); set.push([el, a, range]); }); };
    var hold = R.dataset.follow === 'hold';
    add('[data-arrive]', [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], function (el) { var r = el.getBoundingClientRect(); return (innerHeight - r.top) / ((innerHeight + r.height) * .26); });
    if (hold) add('.fi-core img', [{ transform: 'none' }, { transform: 'translateY(calc(-100% + 100svh))' }], function () { var r = document.getElementById('story').getBoundingClientRect(); return -r.top / (r.height - innerHeight); });
    if (hold) add('[data-drift] > img', [{ transform: 'scale(1.08)' }, { transform: 'none' }], function (el) { var r = el.parentElement.getBoundingClientRect(); return (innerHeight - r.top) / (innerHeight + r.height); });
    var run = function () { set.forEach(function (s) { s[1].currentTime = 1000 * Math.max(0, Math.min(1, s[2](s[0]))); }); }; addEventListener('scroll', run, { passive: true }); addEventListener('resize', run); run();
  }

  var place = function () { var el = q.get('at') && document.querySelector(q.get('at')); if (el) scrollTo(0, el.getBoundingClientRect().top + scrollY - (+q.get('up') || 0)); };
  var pics = [].map.call(document.images, function (i) { return i.getAttribute('src') && i.decode ? i.decode().catch(function () {}) : null; });
  Promise.all([document.fonts.ready].concat(FACE[site] && !today ? [document.fonts.load("700 40px " + FACE[site].split(',')[0])] : [], pics)).then(function () { fitLines(); addEventListener('resize', fitLines); place(); requestAnimationFrame(function () { R.dataset.ready = ''; }); });
  window.S4SiteFrame = { set: function (k, v) { R.dataset[k] = v; } };
})();
