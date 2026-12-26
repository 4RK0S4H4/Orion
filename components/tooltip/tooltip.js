/* Tooltips.
   Plain: [data-tooltip="text"]. Hover (after 500ms), keyboard focus, or a long press (shown for 1.5s). Hoverable and
   dismissible with Escape (WCAG 1.4.13). The tip is linked with aria-describedby, added to (not replacing) any existing ids.
   Rich: [data-rich-tooltip="id"] opens <div class="s4-rich-tooltip" id popover>: hover or focus shows it, click pins it
   (light dismiss closes it). */
(function () {
  var S4 = window.S4, tip = null, owner = null, showTimer = null, hideTimer = null, flagTimer = null, flag = null, uid = 0, met = new WeakSet();
  var DELAY = 350, LONG_PRESS = 1500;   /* 0042: a little quicker to appear; --s4-motion-hover-delay (motion.css) when set */
  function delay() { return parseFloat(S4.util.css('--s4-motion-hover-delay')) || DELAY; }
  function ensureTip() {
    if (tip && tip.isConnected) return tip;
    tip = document.createElement('div'); tip.className = 's4-tooltip'; tip.id = 's4-tooltip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true; tip.setAttribute('data-s4-skip', '');
    document.body.appendChild(tip);
    tip.addEventListener('pointerenter', function () { clearTimeout(hideTimer); });
    tip.addEventListener('pointerleave', function () { hide(); });
    return tip;
  }
  function describe(el, on) {
    var ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean).filter(function (x) { return x !== 's4-tooltip'; });
    if (on) ids.push('s4-tooltip');
    ids.length ? el.setAttribute('aria-describedby', ids.join(' ')) : el.removeAttribute('aria-describedby');
  }
  function show(el, words, o) {
    /* never over the button's own open menu or popup (an app-bar button's tip goes below it, right where the menu is) */
    if (el.getAttribute('aria-expanded') === 'true' || !el.isConnected || !(words || el.getAttribute('data-tooltip'))) return;   /* a tip taken off (a rail expanded) shows nothing */
    var t = ensureTip(), d = document.documentElement; clearTimeout(hideTimer); clearTimeout(flagTimer);
    if (owner && owner !== el) describe(owner, false);
    if (!met.has(el)) { met.add(el); S4.util.live(el, function () { return function () { if (owner === el) hide(true); }; }); }   /* taken out of the page while its tip shows */
    owner = el; t.textContent = ''; t.appendChild(document.createElement('span')).textContent = words || el.getAttribute('data-tooltip');   /* in an element: the glass emerges and its words fade (0091) */
    t.hidden = false; flag = o;
    if (o) { if (o.icon) { var i = document.createElement('span'); i.className = 's4-icon'; t.prepend(i); S4.icon.set(i, o.icon); } flagTimer = setTimeout(hide, o.ms || LONG_PRESS, 1); }
    else describe(el, true);
    var a = el.getBoundingClientRect(), r = t.getBoundingClientRect(), m = 8, gap = 4, rail = el.closest('.s4-nav-rail'), b, top, left;
    if (rail) {   /* in a rail: beside it, past its edge (the right in ltr, the left in rtl), centred on the item, never over the row above */
      b = rail.getBoundingClientRect(); top = a.top + a.height / 2 - r.height / 2;
      left = getComputedStyle(rail).direction === 'rtl' ? b.left - gap - r.width : b.right + gap;
    } else { top = a.top - gap - r.height < m ? a.bottom + gap : a.top - gap - r.height; left = a.left + a.width / 2 - r.width / 2; }
    t.style.top = Math.max(m, Math.min(top, d.clientHeight - m - r.height)) + 'px'; t.style.left = Math.max(m, Math.min(left, d.clientWidth - m - r.width)) + 'px';
    if (!(o && S4.motion.reduced())) S4.transition.emerge(t, { from: el });   /* out of what it names (0091); a word that answers an act comes and goes at once with reduced motion */
  }
  function hide(now) {
    clearTimeout(showTimer); clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      if (owner) { describe(owner, false); owner = null; }
      if (!tip || tip.hidden) return;
      if (flag && S4.motion.reduced()) { tip.hidden = true; return; }
      S4.transition.emerge(tip, { open: false }).then(function (done) { if (done && !owner) tip.hidden = true; });
    }, now ? 0 : 100);
  }
  /* after Escape no focus shows a tip until the next key: closing a menu gives the focus back to its button, whose tip came and
     went in the same moment, a flash of its words (decision 0144) */
  var esc;
  document.addEventListener('keydown', function (e) { esc = e.key === 'Escape'; if (esc && tip && !tip.hidden) hide(true); }, true);
  /* S4.tooltip.show(el, words, { icon, ms }): a short word that answers an act, from el, gone after ms (1.5s): the Copied
     pill of a table that copies (decision 0099). The one tooltip, so one at a time; the caller says it in the live region
     too (it does not describe el) */
  S4.tooltip = { show: function (el, words, o) { show(el, words, o || {}); }, hide: function () { hide(true); } };

  S4.register('tooltip', '[data-tooltip]', function (el) {
    var press = null;
    el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { clearTimeout(showTimer); showTimer = setTimeout(function () { show(el); }, delay()); } });
    el.addEventListener('pointerleave', function () { hide(); });
      el.addEventListener('focus', function () { if (!esc && el.matches(':focus-visible')) show(el); });
    el.addEventListener('blur', function () { hide(true); });
    el.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') press = setTimeout(function () { show(el); setTimeout(function () { hide(true); }, LONG_PRESS); }, delay()); });
    el.addEventListener('pointerup', function () { clearTimeout(press); });
    el.addEventListener('click', function () { hide(true); });
  });
  S4.register('tooltip', '[data-rich-tooltip]', function (anchor) {
    var rt = document.getElementById(anchor.dataset.richTooltip); if (!rt) return;
    if (!rt.hasAttribute('popover')) rt.setAttribute('popover', '');
    anchor.setAttribute('aria-expanded', 'false'); anchor.setAttribute('aria-controls', rt.id);
    var pinned = false, t = null;
    function open() { if (rt.matches(':popover-open')) return; rt.showPopover(); S4.position(rt, anchor, { gap: 4 }); anchor.setAttribute('aria-expanded', 'true'); S4.transition.emerge(rt, { from: anchor }); }
    function close() { if (!rt.matches(':popover-open')) return; rt.hidePopover(); anchor.setAttribute('aria-expanded', 'false'); pinned = false; }
    S4.util.live(anchor, function (signal) {   /* the tooltip can outlive its button, or serve the next one */
      var on = { signal: signal };
      rt.addEventListener('pointerenter', function () { clearTimeout(t); }, on);
      rt.addEventListener('pointerleave', function () { if (!pinned) t = setTimeout(close, 300); }, on);
      rt.addEventListener('s4-anchor-out', close, on);   /* core keeps it on its anchor while anything scrolls */
      rt.addEventListener('toggle', function (e) { if (e.newState === 'closed') { anchor.setAttribute('aria-expanded', 'false'); pinned = false; } }, on);
      return function () { clearTimeout(t); close(); };
    });
    anchor.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { clearTimeout(t); t = setTimeout(open, delay()); } });
    anchor.addEventListener('pointerleave', function () { clearTimeout(t); if (!pinned) t = setTimeout(close, 300); });
    anchor.addEventListener('focus', function () { if (!esc && anchor.matches(':focus-visible')) open(); });
    anchor.addEventListener('click', function (e) { e.preventDefault(); pinned = !pinned; pinned ? open() : close(); });
  });
})();
