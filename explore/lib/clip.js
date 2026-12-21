/* A recorded clip with a scrubber, for review labs whose subject the owner's phone cannot show live (round 135: classic desktop
   scrollbars, which an iPhone never draws). The frames are pictures taken in Chromium by a script (the round's notes say how);
   this shows one at a time under a slider you drag through them, with Play to run them at the pace they were taken.
     S4Clip.player({ frames: [{ src, cap, t }], w, h, label })  ->  <figure> to put in a card's Preview
   src: each frame's address; cap: what is happening in it; t: when it was taken, in ms from the first frame. Built from
   Orion's own parts (decision 0048): an icon button and a slider; the frames load when the clip comes near the screen. */
(function () {
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var uid = 0;
  function player(o) {
    var n = o.frames.length, at = 0, timer = 0, loaded = false, id = 'nc-clip-' + (++uid);
    var fig = el('figure', 'lab-clip');
    var view = el('img', 'lab-clip-view'); view.width = o.w; view.height = o.h; view.alt = o.label + ': ' + o.frames[0].cap; view.decoding = 'async';
    var cap = el('figcaption', 'lab-clip-cap'); cap.id = id + '-cap';
    var bar = el('div', 'lab-clip-bar');
    var play = el('button', 's4-icon-button', '<span class="s4-icon" data-icon="play"></span>'); play.type = 'button'; play.dataset.variant = 'tonal'; play.dataset.color = 'neutral'; play.setAttribute('aria-label', 'Play');
    var sl = el('div', 's4-slider'), input = el('input'); input.type = 'range'; input.min = '0'; input.max = String(n - 1); input.step = '1'; input.value = '0';
    input.setAttribute('aria-label', o.label + ', moment'); input.setAttribute('aria-describedby', cap.id); sl.appendChild(input);
    bar.appendChild(play); bar.appendChild(sl);
    fig.appendChild(view); fig.appendChild(bar); fig.appendChild(cap);
    var imgs = [];
    function load() { if (loaded) return; loaded = true; imgs = o.frames.map(function (f) { var i = new Image(); i.decoding = 'async'; i.src = f.src; return i; }); }
    function show(i) {
      at = Math.max(0, Math.min(n - 1, i)); load();
      view.src = o.frames[at].src; view.alt = o.label + ': ' + o.frames[at].cap;
      cap.textContent = (at + 1) + ' of ' + n + ': ' + o.frames[at].cap;
      if (String(input.value) !== String(at)) { input.value = String(at); input.dispatchEvent(new Event('input', { bubbles: true })); }
    }
    function icon(name, label) { var i = play.querySelector('.s4-icon'); if (window.S4 && S4.icon) S4.icon.set(i, name); else i.dataset.icon = name; play.setAttribute('aria-label', label); }
    function stop() { clearTimeout(timer); timer = 0; icon('play', 'Play'); }
    function step() {
      if (at >= n - 1) { stop(); return; }
      var gap = Math.max(40, (o.frames[at + 1].t || 0) - (o.frames[at].t || 0));   /* the pace they were taken at */
      timer = setTimeout(function () { show(at + 1); step(); }, gap);
    }
    play.addEventListener('click', function () {
      if (timer) { stop(); return; }
      if (at >= n - 1) show(0);
      icon('pause', 'Pause'); step();
    });
    input.addEventListener('input', function () { var v = +input.value; if (v !== at) { if (timer) stop(); show(v); } });
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { load(); io.disconnect(); } }, { rootMargin: '600px' }); io.observe(fig); } else load();
    view.src = o.frames[0].src; cap.textContent = '1 of ' + n + ': ' + o.frames[0].cap;
    return fig;
  }
  window.S4Clip = { player: player };
})();
