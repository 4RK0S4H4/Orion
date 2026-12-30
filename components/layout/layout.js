/* Layout behaviour (canonical layouts).
   - [data-split-open] inside an .s4-split: activating it sets data-open on the split (under 840 the detail replaces the
     list). [data-split-back] clears it. Both fire s4-toggle { open } on the split.
   - Under 840 opening goes one level in like a page (decision 0050): the top app bar shows Back and the split's
     data-detail-title (read again when it changes while open), the bottom navigation steps aside, and the phone's Back
     gesture returns to the list.
   - S4.split.open(split, true|false) does the same from code (e.g. after a listbox s4-change).
   - data-resizable on a split (decision 0051): from 840 a grip sits between the panes. Drag it, or focus it and use the
     arrow keys (Home and End for the limits); double-click or Enter collapses the side pane and brings it back.
     data-resize-key="name" remembers the width and the collapsed state in this browser. Fires s4-resize { size, collapsed }.
     S4.split.resize(split, px) and S4.split.collapse(split, true|false) do it from code. */
(function () {
  function narrow(split) {
    var app = split.closest('.s4-app');
    return (app ? app.clientWidth : window.innerWidth) < 840;
  }
  function set(split, on, fromHistory) {
    if (!split || split.hasAttribute('data-open') === !!on) return;
    var app = split.closest('.s4-app');
    /* inside an app, closing on a phone is "Back": the page stack closes it (and keeps the browser history in step) */
    if (!on && !fromHistory && narrow(split) && app && S4.pages && S4.pages.depth(app)) { S4.pages.back(app); return; }
    var at = document.activeElement, small = narrow(split), pane = split.querySelector(on ? '.s4-split-pane ~ .s4-split-pane' : '.s4-split-pane');
    /* the focus goes where the person goes: on what opens or closes it, it fell to <body> with the pane that hides (round 159) */
    var to = small && pane && !pane.contains(at) && (at === document.body || split.contains(at)) && (!on && split._s4from && split._s4from.isConnected ? split._s4from : pane);
    if (on) split._s4from = at === document.body ? 0 : at;
    split.toggleAttribute('data-open', !!on);
    if (!on) { split._s4title = null; split.removeAttribute('data-s4-back'); }
    if (small) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      /* a view switch: in from the side you're heading */
      if (pane) S4.transition.enter(pane, on ? 1 : -1);
      if (app && S4.pages) {
        /* inside an app: the same chrome and Back as a pushed page */
        if (on && !fromHistory) {
          split._s4title = S4.pages.sub(app, { title: split.getAttribute('data-detail-title') || '', close: function () { set(split, false, true); } });
          /* one Back: with the bar's on screen, the pane's own steps aside (round 159) */
          split.toggleAttribute('data-s4-back', [].some.call(app.querySelectorAll('.s4-app-bar-back'), function (b) { return b.getClientRects().length; }));
        }
      } else if (!fromHistory) {
        if (on) history.pushState({ s4split: true }, '');
        else if (history.state && history.state.s4split) { history.back(); }
      }
      if (to) { to.tabIndex = to.tabIndex; to.focus({ preventScroll: true }); }
    }
    S4.util.emit(split, 's4-toggle', { open: !!on });
  }
  /* ---------- resizable panes ---------- */
  var MIN = 200;
  function side(split) { return split.getAttribute('data-layout') === 'supporting' ? '--s4-split-support' : '--s4-split-list'; }
  function limits(split) { var w = split.getBoundingClientRect().width; return { min: Math.min(MIN, w / 3), max: Math.max(MIN, w * 0.6) }; }
  function store(split, v) { var k = split.getAttribute('data-resize-key'); if (!k) return; try { if (v === undefined) return JSON.parse(localStorage.getItem('s4-split:' + k) || 'null'); localStorage.setItem('s4-split:' + k, JSON.stringify(v)); } catch (e) {} return null; }
  function current(split) { var p = split.getAttribute('data-layout') === 'supporting' ? split.querySelector(':scope > .s4-split-pane:last-child') : split.querySelector(':scope > .s4-split-pane'); return p ? p.getBoundingClientRect().width : 0; }
  function sync(split) {
    var g = split.querySelector(':scope > .s4-split-grip'); if (!g) return;
    var l = limits(split), collapsed = split.hasAttribute('data-collapsed');
    g.setAttribute('aria-valuemin', Math.round(l.min)); g.setAttribute('aria-valuemax', Math.round(l.max));
    g.setAttribute('aria-valuenow', collapsed ? 0 : Math.round(current(split)));
    g.setAttribute('aria-valuetext', S4.util.words(split)(collapsed ? 'Collapsed' : '{n} pixels', { n: Math.round(current(split)) }));
  }
  function resize(split, px, quiet) {
    var l = limits(split), v = Math.round(Math.max(l.min, Math.min(l.max, px)));
    split.removeAttribute('data-collapsed');
    split.style.setProperty(side(split), v + 'px');
    sync(split);
    if (!quiet) { store(split, { size: v, collapsed: false }); S4.util.emit(split, 's4-resize', { size: v, collapsed: false }); }
  }
  function collapse(split, on) {
    on = on === undefined ? !split.hasAttribute('data-collapsed') : !!on;
    var size = on ? current(split) : null;
    if (on) split._s4size = size;
    split.toggleAttribute('data-collapsed', on);
    sync(split);
    store(split, { size: Math.round(split._s4size || current(split)), collapsed: on });
    S4.util.emit(split, 's4-resize', { size: on ? 0 : Math.round(current(split)), collapsed: on });
  }
  function resizable(split) {
    var panes = split.querySelectorAll(':scope > .s4-split-pane'); if (panes.length < 2) return;
    var g = S4.util.own(S4.util.el('div', 's4-split-grip')); g.tabIndex = 0;
    if (split.getAttribute('data-resize-label')) g.setAttribute('aria-label', split.getAttribute('data-resize-label')); else S4.util.words(split).to(g, 'aria-label', 'Resize panes');
    split.insertBefore(g, panes[1]);
    var saved = store(split);
    if (saved && saved.size) { split.style.setProperty(side(split), saved.size + 'px'); split._s4size = saved.size; if (saved.collapsed) split.setAttribute('data-collapsed', ''); }
    var supporting = split.getAttribute('data-layout') === 'supporting';
    S4.util.grip(g, function () {
      var rtl = S4.util.rtl(split);
      return function (ev) {
        var r = split.getBoundingClientRect(), fromStart = rtl ? r.right - ev.clientX : ev.clientX - r.left;
        resize(split, supporting ? r.width - fromStart : fromStart, true);
      };
    }, function () {
      if (!split.hasAttribute('data-collapsed')) { var v = Math.round(current(split)); store(split, { size: v, collapsed: false }); S4.util.emit(split, 's4-resize', { size: v, collapsed: false }); }
    });
    g.addEventListener('dblclick', function () { collapse(split); });
    g.addEventListener('keydown', function (e) {
      var rtl = S4.util.rtl(split), grow = (supporting ? -1 : 1) * (rtl ? -1 : 1), step = e.shiftKey ? 64 : 16, l = limits(split);
      if (e.key === 'ArrowRight') { e.preventDefault(); resize(split, current(split) + grow * step); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); resize(split, current(split) - grow * step); }
      else if (e.key === 'Home') { e.preventDefault(); resize(split, l.min); }
      else if (e.key === 'End') { e.preventDefault(); resize(split, l.max); }
      else if (e.key === 'Enter') { e.preventDefault(); collapse(split); }
    });
    sync(split);
    new ResizeObserver(function () { sync(split); }).observe(split);
  }

  S4.split = { open: function (split, on) { set(split, on !== false); }, resize: function (split, px) { resize(split, px); }, collapse: collapse };

  window.addEventListener('popstate', function () {
    document.querySelectorAll('.s4-split[data-open]').forEach(function (s) { if (narrow(s) && !(s.closest('.s4-app') && S4.pages)) set(s, false, true); });
  });

  S4.register('layout', '.s4-split', function (split) {
    if (split.hasAttribute('data-resizable')) resizable(split);
    /* the bar names the open item by data-detail-title, read again whenever it changes while open (decision 0133: an app
       that names it after the click that opened the split, or opens another item in place) */
    new MutationObserver(function () { if (split._s4title) split._s4title(split.getAttribute('data-detail-title')); }).observe(split, { attributes: true, attributeFilter: ['data-detail-title'] });
    split.addEventListener('click', function (e) {
      var t = e.target.closest('[data-split-open], [data-split-back]');
      if (!t || t.closest('.s4-split') !== split || t.matches('tr')) return;
      set(split, t.hasAttribute('data-split-open'));
    });
    /* a table's row opens when the table says so (a click, a double-click where a click picks, a tap, Enter), after the app has filled the detail */
    split.addEventListener('s4-select', function (e) { if (e.target.matches('tr[data-split-open]')) set(split, true); });   /* the row may be drawn again by then: it is not asked where it is */
  });
})();
