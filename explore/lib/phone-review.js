/* Phone review previews: the real demo app (demo/index.html) in 390px frames, restyled by a CSS string per option.
     S4Phones.strip([{ view: 'overview', theme: 'light' }, ...], css)  -> Element for S4Review.card({ preview })
   A screen may name its own page instead of the demo (src: 'selection-frame.html?…', relative to the lab), which sets its
   mode and option from its address, and a caption shown under its frame (caption: 'Light, blue accent').
   On the demo a screen may also set (round 133): seed (an accent name such as 'blue', or 'mono' for none; never saved),
   attrs ({ 'data-x': 'A' }) written on the frame's <html>, which a lab stylesheet imported by the css string scopes its
   drafts to, and at (a selector in the demo) to scroll that part of the view into the middle of the phone.
   Same-origin only (GitHub Pages or a local server), because the page injects the option's CSS into each frame. */
(function () {
  function apply(f) {
    var w, d;
    try { w = f.el.contentWindow; d = w.document; } catch (e) { return; }
    if (!d || !d.documentElement || !d.querySelector('.s4-nav-item')) return;
    if (f.own) return;   /* a page of its own sets its mode and option itself */
    var root = d.documentElement;
    /* a seed for this frame only: the demo's own saved theme (shared with the Showcase in this browser) is left alone */
    if (f.seed && !f.seeded && w.S4 && w.S4.theme) { f.seeded = true; w.S4.theme({ seed: f.seed === 'mono' ? '#000000' : f.seed, contrast: 0, surfaces: 'neutral', save: false }); }
    Object.keys(f.attrs || {}).forEach(function (k) { root.setAttribute(k, f.attrs[k]); });
    root.dataset.theme = f.theme;
    d.dispatchEvent(new w.CustomEvent('s4-theme'));
    if (!f.style) { f.style = d.createElement('style'); f.style.textContent = f.css || ''; d.head.appendChild(f.style); }
    var nav = d.querySelector('.s4-nav-item[data-view="' + f.view + '"]');
    if (nav && nav.getAttribute('aria-current') !== 'page') nav.click();
    scrollTo(f, w, d);
  }
  /* bring f.at to the middle of the phone by scrolling the frame's own scroller (never scrollIntoView, which would scroll the
     lab page too); again a little later, after the view has switched in */
  function scrollTo(f, w, d) {
    var t = f.at && d.querySelector(f.at); if (!t || !t.getClientRects().length) return;
    var s = t.parentElement;
    while (s && s !== d.body && s !== d.documentElement) { var o = w.getComputedStyle(s).overflowY; if ((o === 'auto' || o === 'scroll') && s.scrollHeight > s.clientHeight) break; s = s.parentElement; }
    if (!s || s === d.body || s === d.documentElement) s = d.scrollingElement;
    var r = t.getBoundingClientRect(), top = s === d.scrollingElement ? 0 : s.getBoundingClientRect().top, h = s === d.scrollingElement ? w.innerHeight : s.clientHeight;
    s.scrollTop += r.top - top - (h - r.height) / 2;
  }
  function strip(screens, css) {
    var wrap = document.createElement('div'); wrap.className = 'ph-strip';
    screens.forEach(function (s) {
      var el = document.createElement('iframe');
      el.className = 'ph-frame'; el.title = s.caption || (s.view + ' (' + s.theme + ')'); el.src = s.src || '../demo/index.html'; el.loading = 'lazy';
      var f = { el: el, css: css || '', view: s.view, theme: s.theme, own: !!s.src, seed: s.seed, attrs: s.attrs, at: s.at };
      el.addEventListener('load', function () {
        setTimeout(function () { apply(f); }, 250); setTimeout(function () { apply(f); }, 900);
        if (f.at) setTimeout(function () { try { scrollTo(f, el.contentWindow, el.contentWindow.document); } catch (e) {} }, 1800);
      });
      if (!s.caption) { wrap.appendChild(el); return; }
      var fig = document.createElement('figure'), cap = document.createElement('figcaption');
      fig.className = 'ph-fig'; cap.textContent = s.caption; fig.appendChild(el); fig.appendChild(cap); wrap.appendChild(fig);
    });
    return wrap;
  }
  window.S4Phones = { strip: strip };
})();
