/* The lab "Sites That Can Be Anything" (round 154): the phones, the option cards and the full-size viewer of sites-3.html.
   Every phone is sites-frame.html at 390 wide on the live site bundle, scaled to its place. A phone far from the screen is taken
   out again, so a long page of live sites stays light on an iPhone. */
(function () {
  var VER = ((document.currentScript && document.currentScript.src) || '').replace(/^[^?]*/, '');   /* the build's stamp: a new lab never meets an old frame */
  function make(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* ---------- one phone ---------- */
  function src(look) { return 'sites-frame.html?' + new URLSearchParams(look) + (VER ? '&v=' + VER.replace(/^\?v=/, '') : ''); }
  function frame(look, title, onReady) {   /* always a new element: changing an iframe's address would add a step to Back */
    var f = make('iframe', 'sl-frame'); f.title = title; f.src = src(look);
    f.addEventListener('load', function () {
      var w = f.contentWindow, t = 0;
      (function wait() { if (!f.isConnected) return; if (w.document.documentElement.hasAttribute('data-ready') || t++ > 100) { f.setAttribute('data-ready', ''); if (onReady) onReady(w, f); } else setTimeout(wait, 50); })();
    });
    return f;
  }
  var near = new IntersectionObserver(function (es) { es.forEach(function (e) {
    var p = e.target; if (e.isIntersecting === !!p._frame) return;
    if (e.isIntersecting) { p._frame = frame(p._look, p._title, p._ready); if (p._name) p._frame.tabIndex = -1; p.insertBefore(p._frame, p.firstChild); } else { p._frame.remove(); p._frame = null; }
  }); }, { rootMargin: '1200px 0px' });
  var sizes = new ResizeObserver(function (es) { es.forEach(function (e) { e.target.style.setProperty('--sl-k', e.contentRect.width / 390); }); });
  /* o = { look, h, title, open(button)?, name?, ready(window)? }: with open it is a picture you tap, without it the site is live in place */
  function phone(o) {
    var p = o.into || make('div', 'sl-phone'); p._look = Object.assign(o.open ? { still: 1 } : {}, o.look); p._title = o.title; p._ready = o.ready; p._name = o.open && o.name;
    if (o.h) p.style.setProperty('--sl-h', o.h);
    if (o.open) { var b = make('button', 'sl-open'); b.type = 'button'; b.setAttribute('aria-label', o.name + ', Full Size'); b.onclick = function () { o.open(b); }; p.appendChild(b); }
    sizes.observe(p); near.observe(p); return p;
  }

  /* ---------- the viewer: one site at its real size, flipping between the options in place ---------- */
  var V = null;
  function viewer() {
    if (V) return V;
    var d = make('dialog', 's4-dialog sl-viewer'); d.setAttribute('data-fullscreen', ''); d.setAttribute('aria-labelledby', 'sl-vt');
    d.innerHTML = '<div class="sl-stage"></div><div class="sl-bar"><div class="sl-bar-row"><h2 class="sl-vt" id="sl-vt"></h2><button class="s4-button" data-variant="tonal" data-color="neutral" type="button" data-close>Back to the Lab</button></div><div class="sl-bar-row"><div class="sl-groupbox"></div><button class="s4-button rv-pick" type="button"></button></div></div>';
    document.body.appendChild(d);
    V = { d: d, stage: d.querySelector('.sl-stage'), title: d.querySelector('.sl-vt'), group: d.querySelector('.sl-groupbox'), pick: d.querySelector('.rv-pick') };
    d.addEventListener('s4-close', function () { V.stage.textContent = ''; });
    return V;
  }
  /* o = { from, at, list: [[key, label on the button, title, look, pick?]] } */
  function open(o) {
    var v = viewer(), now = o.at;
    var show = function (key) {
      var x = o.list.filter(function (i) { return i[0] === key; })[0]; now = key; v.title.textContent = x[2]; v.pick.hidden = !x[4];
      if (x[4]) { v.pick.dataset.pick = x[4]; v.pick.dataset.base = 'Pick ' + key; if (window.S4ReviewPage) S4ReviewPage.refresh(); }
      v.stage.textContent = ''; v.stage.appendChild(frame(x[3], x[2] + ', full size'));
    };
    v.group.innerHTML = '<div class="s4-button-group" data-connected data-select="single" aria-label="Show">' + o.list.map(function (i) { return '<button class="s4-button" type="button" aria-pressed="' + (i[0] === o.at) + '" data-l="' + i[0] + '">' + i[1] + '</button>'; }).join('') + '</div>';
    v.group.firstChild.addEventListener('click', function (e) { var b = e.target.closest('[data-l]'); if (b && b.dataset.l !== now) show(b.dataset.l); });
    /* a step of its own, so a swipe back closes the site and stays in the lab, at the place it was opened from */
    if (!open.step) { open.step = true; history.scrollRestoration = 'manual'; history.pushState(null, ''); addEventListener('pagehide', function () { history.scrollRestoration = 'auto'; }); }
    show(o.at); S4.dialog.open(v.d, { from: o.from });
  }

  /* ---------- four whole sites ---------- */
  var FOUR = [['ash', 'Ashpan', 'A Restaurant'], ['blow', 'Blow In', 'A Festival'], ['stool', 'Threeleg', 'A Small Maker'], ['firn', 'Firn', 'A Research Group']];
  var fourList = FOUR.map(function (s) { return [s[0], s[1], s[1] + ', ' + s[2], { site: s[0] }]; });
  FOUR.forEach(function (s, i) {   /* the four places are in the page, so nothing moves when they fill */
    phone({ into: document.querySelectorAll('#sl-four .sl-phone')[i], look: { site: s[0] }, title: s[1] + ', the first screen', name: s[1], open: function (b) { open({ from: b, at: s[0], list: fourList }); } });
  });

  /* ---------- the questions ---------- opts: letter, title, what it is, what you get, the cost, what it changes, 1 if it is today */
  var Q = [
    { id: 'open', look: { site: 'ash' }, opts: [
      ['A', 'One Picture, Edge to Edge', 'The picture fills the screen and the words lie on it.', 'the place or the thing itself, at once.', 'it needs one really good picture, with a calm spot for the words.', { open: 'cover' }],
      ['B', 'Giant Words', 'Two or three words as big as a poster, then the picture.', 'a strong opening even with a weak picture, or none.', 'only short words fit, and someone has to write them well.', { open: 'poster' }],
      ['C', 'Words, Then a Framed Picture', 'A heading, a sentence, two buttons and a picture in a rounded frame.', 'all a visitor needs on the first screen, with any picture.', 'every site opens the same way.', { open: 'split' }, 1]] },
    { id: 'edge', look: { site: 'stool', at: '#made', up: 64 }, h: 900, opts: [
      ['A', 'Edge to Edge', 'Big pictures and blocks of color fill the width. Small things keep their round corners.', 'pictures at their largest, and clear chapters.', 'less white space, so a poor picture shows.', { edge: 'full' }],
      ['B', 'Layered', 'Pictures and blocks overlap and hang off one side, like a magazine page.', 'the most designed look of the three.', 'each page is composed by hand, once for the phone and once for the computer.', { edge: 'layer' }],
      ['C', 'Everything in Rounded Frames', 'Every picture and block is a rounded card with space around it.', 'a tidy page with any picture, and nothing to arrange.', 'it reads more like an app than a place.', { edge: 'frame' }, 1]] },
    { id: 'follow', look: { site: 'firn', at: '#story', up: 290 }, live: 'scroll', h: 720, opts: [
      ['A', 'The Picture Holds', 'The ice stays beside you and moves down as you read. Words fade in, and big pictures drift a little.', 'a story you travel through.', 'it needs a picture made for it, and an older browser shows the still page.', { follow: 'hold' }],
      ['B', 'Things Arrive', 'Words and pictures fade in and rise a little as they arrive.', 'some life on any page, with nothing to prepare.', 'you have seen it on many sites.', { follow: 'arrive' }],
      ['C', 'Still', 'Nothing moves but the page.', 'the calmest page, and the quickest to read.', 'a long story has less to hold you.', { follow: 'still' }, 1]] },
    { id: 'change', look: { site: 'stool', page: 'shop' }, live: 'change', h: 720, opts: [
      ['A', 'A Soft Change', 'The bar at the top stays still and the new page settles in under it.', 'one place, not a pile of pages, on every link.', 'an older browser shows a plain load.', { change: 'soft' }],
      ['B', 'The Picture Comes Along', 'The picture you tapped grows into the next page.', 'you never lose sight of what you tapped.', 'only between pages that share a picture. Other links use A or C.', { change: 'travel' }],
      ['C', 'A Plain Load', 'The new page is simply there.', 'the quickest, and the same in every browser.', 'each page starts from nothing.', { change: 'plain' }, 1]] },
    { id: 'reach', three: 1, opts: [
      ['A', 'A Whole Character', 'A complete set with a name: typeface, color, corners and page, which may be dark, one flat color or the color of the product. You pick a set, not single switches.', 'businesses that look nothing alike.', 'each set is made and checked as one piece, so 3.0 starts with four: the sites at the top.', { reach: 'own' }],
      ['B', 'Its Own Typeface and Color', 'Big letters in the brand\u2019s own typeface, and its color on the button. The page stays Orion\u2019s white, or its black in the dark.', 'a clear voice on a familiar page.', 'further down, the sites grow alike again.', { reach: 'voice' }],
      ['C', 'One Color on Orion', 'Orion\u2019s typeface, layout and white page, with the brand\u2019s color on the button.', 'the quickest: no typeface to choose, no special pictures, and hard to get wrong.', 'different businesses look much alike.', { reach: 'today' }, 1]] }
  ];
  /* where each site is shown further down, for the last question */
  var DOWN = { own: { ash: ['.ash-menu', 170], blow: ['.bl-2', 64], stool: ['#made', 64] }, voice: { ash: ['.ash-menu', 170], blow: ['.bl-2', 64], stool: ['#made', 64] }, today: { ash: ['.ash-menu', 170], blow: ['.s4-site-section', 64], stool: ['#made', 64] } };

  /* a live phone you scroll: the slider under it scrolls it too, slowly, so a moment can be held for a picture */
  function drag(name) {
    var id = 'sl-d-' + name, box = make('div', 'sl-drag', '<div class="s4-slider"><input type="range" id="' + id + '" min="0" max="1000" value="0" aria-label="Scroll the Phone Above, Option ' + name + '"></div>'), input = box.querySelector('input'), w = null, mine = false;
    var room = function () { return Math.max(1, w.document.documentElement.scrollHeight - w.innerHeight); };
    input.addEventListener('input', function () { if (w && !mine) w.scrollTo(0, room() * input.value / 1000); });
    box.ready = function (win) {
      w = win; var tell = function () { var v = Math.round(1000 * w.scrollY / room()); if (Math.abs(v - input.value) < 2 || document.activeElement === input && input.matches(':active')) return; mine = true; input.value = v; input.dispatchEvent(new Event('input', { bubbles: true })); mine = false; };
      w.addEventListener('scroll', tell, { passive: true }); tell();
    };
    return box;
  }
  /* until it is tapped, a finger on the phone scrolls the lab, so a swipe down the page never gets caught in it; once the phone has left the screen it lets go again */
  var asleep = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) e.target._start.hidden = false; }); });
  function hold(p, name) {
    var b = p._start = make('button', 'sl-start', '<span class="s4-button" data-variant="tonal" data-color="neutral" data-size="s">Tap to Scroll Inside</span>'); b.type = 'button'; b.setAttribute('aria-label', 'Scroll Inside the Phone, Option ' + name);
    b.onclick = function () { if (!p._frame) return; p._frame.focus(); b.hidden = true; }; p.appendChild(b); asleep.observe(p);
  }
  Q.forEach(function (q) {
    var g = document.getElementById('g-' + q.id);
    var lookOf = function (o, more) { return Object.assign({}, q.look, more, o[5]); };
    var listFor = function (more) { return q.opts.map(function (o) { return [o[0], o[0], o[0] + '. ' + o[1], lookOf(o, more), q.id + ':' + o[0]]; }); };
    q.opts.forEach(function (o, i) {
      var pv = make('div', 'sl-preview'), show = function (from, more) { open({ from: from, at: o[0], list: listFor(more) }); };
      if (q.three) { var six = make('div', 'sl-case sl-six'); pv.appendChild(six); [0, 1].forEach(function (row) {
        var r = make('div', 'sl-three'); ['ash', 'blow', 'stool'].forEach(function (s) {
          var d = DOWN[o[5].reach][s], name = o[0] + ', ' + { ash: 'Ashpan', blow: 'Blow In', stool: 'Threeleg' }[s] + (row ? ', Further Down' : '');
          r.appendChild(phone({ look: lookOf(o, row ? { site: s, at: d[0], up: d[1] } : { site: s }), title: name, name: name, open: function (b) { show(b, { site: s }); } }));
        }); six.appendChild(r);
      }); }
      else if (q.live) {
        var bar = q.live === 'scroll' && drag(o[0]);
        var held = make('div', 'sl-case'); pv.appendChild(held); held.appendChild(phone({ look: lookOf(o), h: q.h, title: o[1] + ', live', ready: bar ? bar.ready : function (w) { if (window.S4Scrub) S4Scrub.watch(w); } })); if (bar) { hold(held.firstChild, o[0]); pv.appendChild(bar); }
      } else pv.appendChild(phone({ look: lookOf(o), h: q.h, title: o[1], name: o[0], open: function (b) { show(b); } }));
      var c = S4Review.card({ pick: q.id + ':' + o[0], letter: o[0], title: o[1], desc: o[2], recommended: i === 0, tag: o[6] ? 'As It Is Today' : '', preview: pv });
      [['You get:', o[3]], ['The cost:', o[4]]].forEach(function (l) { var line = make('small', 'sl-cost', '<b>' + l[0] + '</b> '); line.appendChild(document.createTextNode(l[1])); c.querySelector('.rv-titles').appendChild(line); });
      var big = make('button', 's4-icon-button sl-big', '<span class="s4-icon" data-icon="window-maximize"></span>'); big.type = 'button'; big.setAttribute('data-no-pick', ''); big.setAttribute('aria-label', 'See ' + o[0] + ' Full Size');
      big.onclick = function () { show(big, q.three ? { site: 'ash' } : null); }; c.querySelector('.rv-head').appendChild(big);
      g.appendChild(c);
    });
  });
  S4Review.page('sites-3');

  /* the scrubber shows only beside the question it is for, and Your Answers steps aside while a phone is under it */
  function aside() {
    var fab = document.querySelector('.rv-fab'), scrub = document.querySelector('.rv-scrub'), under = new Set(), io = null;
    if (scrub) { scrub.setAttribute('data-away', ''); new IntersectionObserver(function (es) { scrub.toggleAttribute('data-away', !es[es.length - 1].isIntersecting); }, { rootMargin: '-40% 0px -40% 0px' }).observe(document.getElementById('g-change')); }
    if (!fab) return;
    function watch() {
      var top = Math.max(0, Math.round(fab.getBoundingClientRect().top - 8)); if (io) io.disconnect(); under.clear();
      io = new IntersectionObserver(function (es) { es.forEach(function (e) { under[e.isIntersecting ? 'add' : 'delete'](e.target); }); fab.toggleAttribute('data-away', under.size > 0 && document.activeElement !== fab); }, { rootMargin: '-' + top + 'px 0px 0px 0px' });
      document.querySelectorAll('.sl-phone, .sl-drag, #g-change').forEach(function (p) { io.observe(p); });
    }
    watch(); addEventListener('resize', watch);
  }
  if (document.readyState === 'complete') aside(); else addEventListener('load', aside);
})();
