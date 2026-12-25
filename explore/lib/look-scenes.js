/* The Look lab (round 147): the screens look-frame.html draws, on the live Orion bundle. Home is the Showcase's own Home,
   the queue is the List and Detail template's (Relay), Board is the Showcase's toolbar and list; markup copied, trimmed to
   what a picture shows. ?scene=home|nav|fab|rows|icons|checks &mode=both|light|dark &accent=blue|#rrggbb|none &full=1 (one screen
   filling the frame, the viewer) and one letter per question (page=A&nav=C…; left out is today). S4LookFrame.set(…) changes
   any of them in place, which is how the viewer flips between options. */
(function () {
  var q = new URLSearchParams(location.search), root = document.documentElement;
  var state = { scene: q.get('scene') || 'home', mode: q.get('mode') || 'both', accent: q.get('accent') || 'none', full: q.get('full') === '1' };
  var look = {}; S4Look.KEYS.forEach(function (k) { if (q.get(k)) look[k] = q.get(k); });
  var ic = function (n) { return '<span class="s4-icon" data-icon="' + n + '"></span>'; };
  var btn = function (n, l, badge) { return '<button class="s4-icon-button" type="button" aria-label="' + l + '">' + (badge ? '<span class="s4-badge-host">' + ic(n) + '<span class="s4-badge">' + badge + '</span></span>' : ic(n)) + '</button>'; };
  var item = function (n, l, on) { return '<button type="button" class="s4-nav-item"' + (on ? ' aria-current="page"' : '') + '><span class="s4-nav-indicator">' + ic(n) + '</span><span class="s4-nav-label">' + l + '</span></button>'; };
  var DEST = [['home', 'Home'], ['columns', 'Board'], ['dashboard', 'Controls'], ['edit', 'Forms'], ['settings', 'Settings']];
  var items = function (cur, n) { return DEST.slice(0, n || 5).map(function (d) { return item(d[0], d[1], d[1] === cur); }).join(''); };
  var bar = function (title, acts) { return '<header class="s4-top-app-bar"><div class="s4-app-bar-title-group"><h1 class="s4-app-bar-title">' + title + '</h1></div><div class="s4-app-bar-actions">' + (acts || btn('search', 'Search') + btn('notifications', 'Notifications', 3) + btn('more-vert', 'More Options')) + '</div></header>'; };
  var row = function (av, h, s, st, tone) { return '<li><button class="s4-list-item" type="button"><span class="s4-list-leading"><span class="s4-avatar">' + av + '</span></span><span class="s4-list-content"><span class="s4-list-headline">' + h + '</span><span class="s4-list-supporting">' + s + '</span></span><span class="s4-list-trailing"><span class="s4-status"' + (tone ? ' data-tone="' + tone + '"' : '') + '>' + st + '</span></span></button></li>'; };
  var card = function (t, s) { return '<article class="s4-card" data-variant="filled"><div class="s4-card-body"><h3 class="s4-card-title">' + t + '</h3><p class="s4-card-supporting">' + s + '</p></div><div class="s4-card-actions"><button class="s4-button" data-variant="tonal" type="button" data-size="xs">Open</button></div></article>'; };
  var NOTES = [['MC', 'Design review notes', 'Maya Chen · Today', 'Shared', 'primary'], ['JW', 'Trip itinerary', 'Jonas Weber · Yesterday', 'Recent'], ['PN', 'Launch checklist', 'Priya Nair · Mon', 'Starred'], ['SO', 'Budget draft', 'Sam Ortiz · Sun', 'Recent'], ['LF', 'Photo album', 'Lena Fischer · Oct 28', 'Shared', 'primary']];
  var fab = '<button class="s4-fab" type="button" data-fixed>' + ic('add') + '<span class="s4-fab-label">New Note</span></button>';

  function home(m, accent) {
    return '<div class="lk-phone" data-theme="' + m + '"' + (accent && accent !== 'none' ? ' data-accent="' + accent + '"' : '') + '><div class="lk-scroll"><div class="s4-app"><div class="s4-app-body">' + bar('Home') +
      '<main class="s4-content"><div class="s4-stack"><div class="s4-search">' + ic('search') + '<input class="s4-search-input" type="search" placeholder="Search Notes" aria-label="Search notes"></div>' +
      '<div class="s4-chip-set">' + ['Recent', 'Shared', 'Starred'].map(function (c) { return '<button class="s4-chip" data-type="filter" aria-pressed="false" type="button"><span class="s4-chip-check"></span>' + c + '</button>'; }).join('') + '</div>' +
      '<div class="s4-grid lk-cards">' + card('Weekend Plans', 'Three things to finish before Saturday.') + card('Reading List', 'Nine articles saved from this week.') + '</div>' +
      '<div class="s4-section-head lk-head"><h2 class="s4-title-medium">This Week</h2><button class="s4-button" data-variant="text" data-color="neutral" type="button">See All 480 Notes</button></div>' +
      '<ul class="s4-list" data-style="segmented">' + NOTES.concat(NOTES.slice(1, 4)).map(function (n) { return row.apply(null, n); }).join('') + '</ul></div></main></div>' +
      '<nav class="s4-nav-bar" aria-label="Main">' + items('Home') + '</nav></div></div>' + fab + '</div>';
  }

  /* question 2: the selected destination in four accents, then a computer's rail with its action */
  var COLORS = ['#e11d2e', '#0b57d0', '#ffd400', 'none'];
  function nav(m) {
    var acc = function (c) { return c === 'none' ? '' : ' data-accent="' + c + '"'; };
    return '<div class="lk-swatches" data-theme="' + m + '">' + COLORS.map(function (c) { return '<div' + acc(c) + '><nav class="s4-nav-bar" aria-label="Main">' + items('Home', 1) + '</nav></div>'; }).join('') + '</div>';
  }
  function rail(m, accent) {
    return '<div class="lk-rail" data-theme="' + m + '"' + (accent && accent !== 'none' ? ' data-accent="' + accent + '"' : '') + '><nav class="s4-nav-rail" data-expanded aria-label="Main"><div class="s4-nav-rail-header"><button class="s4-fab" type="button">' + ic('add') + '<span class="s4-fab-label">New Note</span></button></div><div class="s4-nav-rail-items">' + items('Home', 1) + '</div></nav></div>';
  }

  /* question 4: Relay's queue beside the ticket that is open (issue 42), then a list with several rows picked. A picture shows
     the pair as a computer does, light over dark; the viewer's phone screen has the list alone. */
  function rows(m, accent, part) {
    var t = function (av, h, s, st, on) { return '<li role="none"><div class="s4-list-item" role="option" aria-selected="' + !!on + '" data-split-open><span class="s4-list-leading"><span class="s4-avatar">' + av + '</span></span><span class="s4-list-content"><span class="s4-list-headline">' + h + '</span><span class="s4-list-supporting">' + s + '</span></span><span class="s4-list-trailing">' + st + '</span></div></li>'; };
    var p = function (h, s, on) { return '<li role="none"><div class="s4-list-item" role="option" aria-selected="' + !!on + '"><span class="s4-list-leading"><label class="s4-checkbox"><input type="checkbox"' + (on ? ' checked' : '') + ' aria-label="' + h + '"><span class="s4-checkbox-box"></span></label></span><span class="s4-list-content"><span class="s4-list-headline">' + h + '</span></span><span class="s4-list-trailing">' + s + '</span></div></li>'; };
    var tone = function (n, w) { return '<span class="s4-status" data-tone="' + n + '">' + w + '</span>'; };
    var scope = 'data-theme="' + m + '"' + (accent && accent !== 'none' ? ' data-accent="' + accent + '"' : '');
    var queue = '<h2 class="s4-title-medium">My Queue</h2><ul class="s4-list" role="listbox" aria-label="Tickets">' +
      t('AR', 'Labels upside down', 'Ana Ribeiro', tone('warning', '1h 12m')) + t('GO', 'Charged twice', 'Grace Okafor', tone('error', 'Late 20m'), true) + t('MT', 'Delivery windows', 'Mei Tanaka', tone('info', 'Waiting')) + '</ul>';
    var picked = '<h2 class="s4-title-medium">2 Selected</h2><ul class="s4-list" role="listbox" aria-multiselectable="true" aria-label="Invoices">' + p('Invoice 1042', '$249.00', true) + p('Invoice 1043', '$79.00', true) + p('Invoice 1044', '$249.00') + '</ul>';
    var detail = '<section class="s4-pane lk-detail"><h2 class="s4-title-large">Charged twice</h2><p class="s4-body-medium">My card shows two charges of $249 for one order. Can you take one back?</p><div class="lk-tools"><button class="s4-button" type="button">Refund $249</button><button class="s4-button" data-variant="tonal" data-color="neutral" type="button">Reply</button></div></section>';
    if (part === 'split') return '<div class="lk-half lk-split" ' + scope + '><div class="lk-rows">' + queue + '</div>' + detail + '</div>';
    return '<div class="lk-half lk-rows" ' + scope + '>' + (part === 'picked' ? '' : queue) + picked + '</div>';
  }

  /* question 5: the Showcase's Board on a phone, icons at their real size */
  function icons(m, accent) {
    var chip = function (t) { return '<button class="s4-chip" data-type="input" type="button">' + t + '<span class="s4-chip-trailing">' + ic('close') + '</span></button>'; };
    var f = function (n, h, c) { return '<li><button class="s4-list-item" type="button"><span class="s4-list-leading">' + ic(n) + '</span><span class="s4-list-content"><span class="s4-list-headline">' + h + '</span></span><span class="s4-list-trailing">' + c + ic('chevron-right') + '</span></button></li>'; };
    return '<div class="lk-half lk-icons" data-theme="' + m + '"' + (accent && accent !== 'none' ? ' data-accent="' + accent + '"' : '') + '>' + bar('Board') +
      '<div class="lk-tools"><button class="s4-button" type="button">' + ic('add') + 'New Card</button><span class="lk-grow"></span>' + btn('filter', 'Filter') + btn('sort', 'Sort') + btn('bookmark', 'Saved Views') + btn('settings', 'Settings') + '</div>' +
      '<ul class="s4-list" data-style="segmented">' + f('folder', 'Work', 12) + f('calendar', 'This Week', 4) + '</ul>' +
      '<nav class="s4-nav-bar" aria-label="Main">' + items('Board') + '</nav></div>';
  }

  /* question 6: a real form, at real size */
  function checks(m, accent) {
    var c = function (l, on) { return '<label class="s4-checkbox"><input type="checkbox"' + (on ? ' checked' : '') + '><span class="s4-checkbox-box"></span>' + l + '</label>'; };
    var r = function (l, on) { return '<label class="s4-radio"><input type="radio" name="pay-' + m + '"' + (on ? ' checked' : '') + '><span class="s4-radio-ring"></span>' + l + '</label>'; };
    return '<div class="lk-half lk-checks" data-theme="' + m + '"' + (accent && accent !== 'none' ? ' data-accent="' + accent + '"' : '') + '><section class="s4-pane"><h2 class="s4-title-medium">Bring</h2><div>' + c('Passport', true) + c('Charger') + '</div><h2 class="s4-title-medium">Pay With</h2><div>' + r('Card', true) + r('Cash') + '</div></section></div>';
  }

  var FN = { home: home, rows: rows, icons: icons, checks: checks };
  function html() {
    var modes = state.mode === 'both' ? ['light', 'dark'] : [state.mode], a = state.accent;
    var pair = function (fn, acc) { return modes.map(function (m) { return fn(m, acc); }).join(''); };
    if (state.scene === 'nav') return pair(nav) + '<div class="lk-pair">' + pair(rail, a) + '</div>';
    if (state.scene === 'rows' && !state.full) return modes.map(function (m) { return rows(m, a, 'split'); }).join('') + '<div class="lk-pair">' + modes.map(function (m) { return rows(m, a, 'picked'); }).join('') + '</div>';
    if (state.scene === 'fab') return ['none', a].map(function (x) { return '<div class="lk-pair" data-crop>' + pair(home, x) + '</div>'; }).join('');
    return '<div class="lk-pair">' + pair(FN[state.scene] || home, a) + '</div>';
  }
  function draw() {
    root.setAttribute('data-look-scene', state.scene); root.toggleAttribute('data-look-full', state.full);
    if (state.mode !== 'both') root.setAttribute('data-theme', state.mode);
    var st = document.getElementById('stage'); st.inert = !state.full; st.innerHTML = html();
    S4.init(st);
    S4Look.apply(document, look);
    if (state.scene === 'fab') document.querySelectorAll('.lk-scroll').forEach(function (s) { s.scrollTop = 404; });
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.setAttribute('data-ready', ''); }); });
  }
  window.S4LookFrame = {
    state: state, look: look,
    /* { look: {…} } flips an option in place; { mode, accent, scene } draws again and keeps the scroll */
    set: function (o) {
      if (o.look) { S4Look.KEYS.forEach(function (k) { delete look[k]; }); Object.assign(look, o.look); }
      if (!('mode' in o || 'accent' in o || 'scene' in o)) return S4Look.apply(document, look);
      var s = document.querySelector('.lk-scroll'), y = s ? s.scrollTop : 0;
      Object.assign(state, o); delete state.look; draw(); s = document.querySelector('.lk-scroll'); if (s) s.scrollTop = y;
    }
  };
  draw();
})();
