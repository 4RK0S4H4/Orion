/* The Look lab (round 147): the pictures, the option cards, the full-size viewer and the closing picture of review-look.html.
   A picture is one frame drawn at its own size and scaled to the card: look-frame.html (the lab's screens) or the real
   Desktop App template, both on the live bundle, changed only by look.css and look.js. */
(function () {
  var VER = ((document.currentScript && document.currentScript.src) || '').replace(/^[^?]*/, '');   /* the build's stamp: a new lab never meets an old frame */
  var RED = '#e11d2e', BLUE = 'blue', YELLOW = '#ffd400', VERMILION = '#e4572e';
  var ALL = { page: 'A', nav: 'A', fab: 'A', rows: 'A', icons: 'A', checks: 'A', window: 'A' };
  function make(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* ---------- one frame ---------- */
  function Frame(o) {   /* o = { scene | window: true, w, h, mode, accent, look, full, title } */
    var f = make('iframe', 'lk-frame'), self = { el: f, o: o, ready: false };
    f.title = o.title; f.tabIndex = o.full ? 0 : -1;
    self.src = function () {
      if (o.window) return '../templates/desktop-app.html' + VER;
      var q = new URLSearchParams(Object.assign({ scene: o.scene, mode: o.mode || 'both', accent: o.accent || 'none' }, o.full ? { full: 1 } : {}, o.look));
      return 'look-frame.html?' + q + (VER ? '&v=' + VER.replace(/^\?v=/, '') : '');
    };
    self.load = function () { if (!f.src) f.src = self.src(); };
    self.set = function (c) {   /* { look, mode, accent } in place */
      Object.assign(o, c); if (!self.ready) { if (f.src) f.src = self.src(); return; }
      var w = f.contentWindow; if (o.window) return paintWindow(w); if (w.S4LookFrame) w.S4LookFrame.set(c);
    };
    function paintWindow(w) {
      var d = w.document, r = d.documentElement; r.dataset.theme = o.mode; r.dataset.density = 'compact';   /* a mouse's sizes, on a phone too */
      d.dispatchEvent(new w.CustomEvent('s4-theme')); w.S4Look.apply(d, Object.assign({}, o.look, { page: null }), { seed: VERMILION });
    }
    f.addEventListener('load', function () {
      if (!f.src) return;
      var w = f.contentWindow, done = function () { self.ready = true; f.setAttribute('data-ready', ''); };
      if (!o.window) return done();
      var d = w.document, css = d.createElement('link'), n = 2, step = function () { if (!--n) { paintWindow(w); setTimeout(done, 60); } };
      css.rel = 'stylesheet'; css.href = new URL('look.css' + VER, location.href); css.onload = step; d.head.appendChild(css);
      (function next(list) { if (!list.length) return step(); var s = d.createElement('script'); s.src = new URL(list[0] + VER, location.href); s.onload = function () { next(list.slice(1)); }; d.head.appendChild(s); })(['lib/look-icons.js', 'lib/look.js']);
    });
    return self;
  }

  /* a picture: the frame scaled into its box, loaded as it comes near, a button over it that opens it full size */
  var near = 'IntersectionObserver' in window && new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { near.unobserve(e.target); e.target._frame.load(); } }); }, { rootMargin: '1400px 0px' });
  var sizes = new ResizeObserver(function (es) { es.forEach(function (e) { e.target.style.setProperty('--lk-k', e.contentRect.width / e.target._frame.o.w); }); });
  function picture(o, onOpen, name) {
    var box = make('div', 'lk-pic'), fr = Frame(o); box._frame = fr;
    box.style.setProperty('--lk-w', o.w); box.style.setProperty('--lk-h', o.h); box.appendChild(fr.el);
    if (onOpen) { var b = make('button', 'lk-open'); b.type = 'button'; b.setAttribute('aria-label', name + ', Full Size'); b.onclick = function () { onOpen(b); }; box.appendChild(b); }
    sizes.observe(box); if (near) near.observe(box); else fr.load();
    return box;
  }

  /* ---------- the questions ---------- */
  var HOME = { scene: 'home', w: 780, h: 690 };
  var Q = [   /* opts: letter, title, what it is, what it costs, what it changes, 1 if it is today */
    { id: 'page', pic: HOME, view: { scene: 'home' }, opts: [
      ['A', 'White on a Soft Page', 'White cards, rows and search on a pale gray page. In the dark they lift off the black.', 'every app’s page turns gray. Websites stay white.', { page: 'A' }],
      ['B', 'Gray on White', 'Gray cards on a white page.', 'the plainest cards are the heaviest thing on the screen.', {}, 1]] },
    { id: 'nav', min: 300, pic: { scene: 'nav', w: 360, h: 296, accent: RED }, view: { scene: 'home', accent: RED }, colors: 1, opts: [
      ['A', 'The Vivid Accent', 'Your color at full strength, with words in its own very light or very dark shade. New Note goes gray.', 'yellow turns olive in light, and red turns salmon in the dark.', { nav: 'A' }],
      ['B', 'The Quiet Accent', 'Your color dulled to maroon, slate or olive.', 'it never looks like your color, and two shades of it sit side by side.', {}, 1],
      ['C', 'Your Exact Color', 'The very color you picked, in light and in the dark, with words in its own lightest or darkest shade.', 'yellow stands out less from a light bar, and some reds go a touch deeper.', { nav: 'C' }]] },
    { id: 'fab', pic: { scene: 'fab', w: 780, h: 472, accent: BLUE }, view: { scene: 'home', accent: BLUE }, base: { nav: 'A' }, colors: 1, opts: [
      ['A', 'Solid', 'Black in light, white in the dark. The accent stays with the navigation.', 'it hides what is behind it and no longer wears your color.', { fab: 'A' }],
      ['B', 'See-Through Glass', 'Tinted glass that lets the list show through.', 'with no accent it is gray on gray and looks switched off.', {}, 1]] },
    { id: 'rows', min: 300, pic: { scene: 'rows', w: 740, h: 804, accent: BLUE }, view: { scene: 'rows', accent: BLUE }, colors: 1, opts: [
      ['A', 'Inverted When Open', 'The open row flips to dark, or to light in the dark. Picked rows get a light wash and their checkbox.', 'after the accent, it is the strongest thing on the screen.', { rows: 'A' }],
      ['B', 'A Soft Accent Tone', 'A light tone of your accent for both, or light gray without one.', 'a second patch of accent beside the navigation.', { rows: 'B' }],
      ['C', 'Mid Gray', 'One gray slab for both.', 'it looks disabled, and it muddies the red “Late 20m”.', {}, 1]] },
    { id: 'icons', pic: { scene: 'icons', w: 360, h: 330, mode: 'light' }, view: { scene: 'icons' }, opts: [
      ['A', 'One Voice', 'Line icons everywhere and a plain plus in buttons. Only the place you are in fills in.', 'every app’s icons get lighter, and we draw the few that have no line version.', { icons: 'A' }],
      ['B', 'Filled, Mixed', 'Two-tone filled icons with some lines among them.', 'solid, half gray and thin icons share one row.', {}, 1]] },
    { id: 'checks', min: 300, pic: { scene: 'checks', w: 360, h: 276 }, view: { scene: 'checks' }, opts: [
      ['A', 'A Thin Ring', 'Empty looks empty, and the chosen circle gets a dot.', 'it bends our rule that nothing is outlined, just for these two.', { checks: 'A' }],
      ['B', 'A Pale Patch', 'A soft patch with no ring.', 'hard to see in sunlight or with weak eyesight.', { checks: 'B' }],
      ['C', 'Solid Gray', 'Empty ones are filled gray.', 'they look half checked, or disabled.', {}, 1]] },
    { id: 'window', pic: { window: true, w: 1060, h: 690 }, view: { window: true, w: 1060, h: 690 }, both: 1, opts: [
      ['A', 'A Sheet in a Frame', 'The bars around it are one color, and the content is a rounded sheet inside them.', 'a sliver of width at the right edge.', { window: 'A' }],
      ['B', 'Square to the Edge', 'The content meets the bars with square corners.', 'the window reads as strips laid next to each other.', {}, 1]] }
  ];

  /* ---------- the viewer: one real screen, flipping between the options in place ---------- */
  var V = null;
  function viewer() {
    if (V) return V;
    var d = make('dialog', 's4-dialog lk-viewer'); d.setAttribute('data-fullscreen', ''); d.setAttribute('aria-labelledby', 'lk-vt');
    d.innerHTML = '<div class="lk-stagebox"></div><div class="lk-bar"><div class="lk-bar-row"><h2 class="lk-vt" id="lk-vt"></h2>' +
      '<button class="s4-icon-button" type="button" data-v="mode"></button><button class="s4-icon-button" type="button" data-v="color" aria-label="Next Accent"><span class="s4-icon" data-icon="highlight"></span></button><button class="s4-icon-button" type="button" data-close aria-label="Close"><span class="s4-icon" data-icon="close"></span></button></div>' +
      '<div class="lk-bar-row"><div class="lk-groupbox"></div><button class="s4-button rv-pick" type="button"></button></div></div>';
    document.body.appendChild(d);
    V = { d: d, box: d.querySelector('.lk-stagebox'), title: d.querySelector('.lk-vt'), group: d.querySelector('.lk-groupbox'), pick: d.querySelector('.rv-pick'), mode: d.querySelector('[data-v="mode"]'), color: d.querySelector('[data-v="color"]') };
    V.mode.onclick = function () { V.now.mode = V.now.mode === 'dark' ? 'light' : 'dark'; V.frame.set({ mode: V.now.mode }); modeIcon(); };
    V.color.onclick = function () { var c = [RED, BLUE, YELLOW, 'none']; V.now.accent = c[(c.indexOf(V.now.accent) + 1) % 4]; V.frame.set({ accent: V.now.accent }); };
    d.addEventListener('s4-close', function () { V.box.textContent = ''; V.frame = null; });
    new ResizeObserver(fit).observe(V.box);
    return V;
  }
  function modeIcon() { var dark = V.now.mode === 'dark'; V.mode.setAttribute('aria-label', dark ? 'Show It Light' : 'Show It Dark'); V.mode.innerHTML = '<span class="s4-icon" data-icon="' + (dark ? 'light-mode' : 'dark-mode') + '"></span>'; }
  function fit() {   /* a window is shown as tall as the room and slides sideways; a phone screen is the phone's own size */
    if (!V || !V.frame || !V.frame.o.window) return;
    var o = V.frame.o, k = Math.min(1, Math.max(V.box.clientHeight / o.h, V.box.clientWidth / o.w)); if (innerWidth > innerHeight) k = Math.min(1, V.box.clientHeight / o.h);
    V.pic.style.setProperty('--lk-k', k); V.pic.style.width = o.w * k + 'px'; V.pic.style.height = o.h * k + 'px';
  }
  /* o = { from, view, colors, list: [[letter, title, look, pick?]], at, mode } */
  function open(o) {
    var v = viewer(); v.now = { mode: o.mode || 'light', accent: o.view.accent || 'none', at: o.at };
    v.color.hidden = !o.colors; v.box.textContent = '';
    var show = function (l) {
      var x = o.list.filter(function (i) { return i[0] === l; })[0]; v.now.at = l; v.title.textContent = x[1];
      v.pick.hidden = !x[3]; if (x[3]) { v.pick.dataset.pick = x[3]; v.pick.dataset.base = 'Pick ' + l; if (window.S4ReviewPage) S4ReviewPage.refresh(); }
      return x;
    };
    var x = show(o.at);
    v.group.innerHTML = '<div class="s4-button-group" data-connected data-select="single" role="radiogroup" aria-label="Option">' + o.list.map(function (i) { return '<button class="s4-button" type="button" aria-pressed="' + (i[0] === o.at) + '" data-l="' + i[0] + '">' + i[0] + '</button>'; }).join('') + '</div>';
    v.group.firstChild.addEventListener('click', function (e) { var b = e.target.closest('[data-l]'); if (b && b.dataset.l !== v.now.at) v.frame.set({ look: show(b.dataset.l)[2] }); });
    v.frame = Frame(Object.assign({}, o.view, { mode: v.now.mode, look: x[2], full: true, title: 'The Option, Full Size' }));
    v.pic = make('div', 'lk-full' + (o.view.window ? ' lk-full-window' : '')); v.pic.appendChild(v.frame.el); v.box.appendChild(v.pic);
    if (o.view.window) { v.pic.style.setProperty('--lk-w', o.view.w); v.pic.style.setProperty('--lk-h', o.view.h); }
    if (!open.step) { open.step = true; history.pushState(null, ''); }   /* a step of its own, so a swipe back closes the picture and stays in the lab */
    modeIcon(); S4.dialog.open(v.d, { from: o.from }); v.frame.load(); requestAnimationFrame(fit);
  }

  /* ---------- the cards ---------- */
  Q.forEach(function (q) {
    var g = document.getElementById('g-' + q.id); if (q.min) g.style.setProperty('--rv-min', q.min + 'px');
    var list = q.opts.map(function (o) { return [o[0], o[0] + '. ' + o[1], Object.assign({}, q.base, o[4]), q.id + ':' + o[0]]; });
    q.opts.forEach(function (o, i) {
      var pv = make('div', 'lk-preview'), look = list[i][2];
      (q.both ? ['light', 'dark'] : [q.pic.mode]).forEach(function (m) {
        pv.appendChild(picture(Object.assign({}, q.pic, { mode: m, look: look, title: o[1] + (m ? ', ' + m : ', light and dark') }), function (b) { open({ from: b, view: q.view, colors: q.colors, list: list, at: o[0], mode: m }); }, o[0] + (m ? ', ' + m.replace(/^./, function (c) { return c.toUpperCase(); }) : '')));
      });
      var c = S4Review.card({ pick: q.id + ':' + o[0], letter: o[0], title: o[1], desc: o[2], recommended: i === 0, tag: o[5] ? 'As It Is Today' : '', preview: pv });
      var cost = make('small', 'lk-cost'); cost.innerHTML = '<b>The cost:</b> '; cost.appendChild(document.createTextNode(o[3])); c.querySelector('.rv-titles').appendChild(cost);
      /* the way to the full size, beside the name: the same as a tap on the picture */
      var big = make('button', 's4-icon-button lk-big', '<span class="s4-icon" data-icon="window-maximize"></span>'); big.type = 'button'; big.setAttribute('data-no-pick', ''); big.setAttribute('aria-label', 'See ' + o[0] + ' Full Size');
      big.onclick = function () { open({ from: big, view: q.view, colors: q.colors, list: list, at: o[0], mode: 'light' }); }; c.querySelector('.rv-head').appendChild(big);
      g.appendChild(c);
    });
  });

  /* the Your Answers button steps aside while a picture is where it would sit: a picture has a floating button of its own */
  function clear() {
    var fab = document.querySelector('.rv-fab'), io = null; if (!fab || !window.IntersectionObserver) return;
    function watch() {
      var under = new Set(), top = Math.max(0, Math.round(fab.getBoundingClientRect().top - 8)); if (io) io.disconnect();
      io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { under[e.isIntersecting ? 'add' : 'delete'](e.target); });
        fab.toggleAttribute('data-away', under.size > 0 && document.activeElement !== fab);
      }, { rootMargin: '-' + top + 'px 0px 0px 0px' });
      document.querySelectorAll('.lk-pic').forEach(function (p) { io.observe(p); });
    }
    if (document.readyState === 'complete') watch(); else addEventListener('load', watch);   /* once review.css has placed it */
    addEventListener('resize', watch);
  }

  /* ---------- the closing picture: everything together, following the answers ---------- */
  var sum = [], sumList = [['Together', 'Everything Together', ALL], ['Today', 'As It Is Today', {}]], box = document.getElementById('lk-sum');
  function sumFig(label, look, pics) {
    var f = make('figure', 'lk-fig'), cap = make('figcaption', 's4-title-small', label);
    f.appendChild(cap);
    pics.forEach(function (o) {
      var p = picture(Object.assign({}, o, { look: look, title: label + (o.window ? ', a desktop window, ' + o.mode : ', the Showcase home, light and dark') }), function (b) {
        open({ from: b, view: o.window ? { window: true, w: o.w, h: o.h } : { scene: 'home', accent: o.accent }, colors: !o.window, list: sumList, at: look === null || label === 'Today' ? 'Today' : 'Together', mode: o.mode });
      }, label + (o.window ? ', Window, ' + o.mode : ', Phone'));
      f.appendChild(p); if (label !== 'Today') sum.push(p._frame);
    });
    return f;
  }
  var PHONE = Object.assign({}, HOME, { accent: BLUE }), WIN = { window: true, w: 1060, h: 690 };
  [[PHONE], [Object.assign({ mode: 'light' }, WIN), Object.assign({ mode: 'dark' }, WIN)]].forEach(function (pics) {
    var row = make('div', 'lk-sumrow'); row.appendChild(sumFig('Today', {}, pics)); row.appendChild(sumFig('Together', ALL, pics)); box.appendChild(row);
  });
  function follow(answers) {
    var look = Object.assign({}, ALL), n = 0; Q.forEach(function (q) { var a = answers[q.id]; if (!a) return; if (a.v !== 'A') n++; look[q.id] = q.opts.filter(function (o) { return o[0] === a.v; }).map(function (o) { return o[4][q.id] || 'today'; })[0]; });
    var key = JSON.stringify(look); if (follow.key === key) return; var first = !follow.key; follow.key = key; sumList[0][2] = look;
    document.getElementById('lk-sum-note').textContent = n ? 'Together shows your answers, and the recommended option where you have not picked one yet.' : 'Together shows every recommended option. When you pick something else above, it follows.';
    if (first && key === JSON.stringify(ALL)) return; sum.forEach(function (f) { f.set({ look: look }); });
  }
  S4Review.page('look', { change: follow });
  clear();
})();
