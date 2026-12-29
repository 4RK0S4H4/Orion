/* Workspace (decision 0147): several panes in one window, in rows and columns, for work that keeps all of them in view.
     <div class="s4-workspace" id="desk" data-workspace-key="desk" data-arrange='{ "row": ["queue", { "column": ["map", "log"] }, "detail"] }'>
       <section class="s4-workspace-pane" data-pane="queue" aria-label="Queue" data-priority="2" data-min="240 160" data-size="320">…</section> …
     </div>
   A pane: data-pane its name (needed), aria-label its title, data-tab-icon, data-min="width height" the smallest size it is still useful at
   (280 160), data-priority 1 to 5 (3) how early it gives way (the highest first), data-size what it takes along its row or column
   (none: it shares what is left), data-place="bottom" (a log, a console: under everything, at the full width), data-closable="false".
   What does not fit becomes a tab in its neighbour, never a sliver, and comes back when there is room: what the person arranged is not
   touched by a narrow window. Under 600 wide all of them are tabs of one pane.
   The panes never leave the page or get rebuilt: they are placed over the workspace, so scroll, selection and typed text stay.
   Dividers are the split's (.s4-split-grip), tabs the document tabs (.s4-doc-tabs).
   With data-can-split a pane can be there twice: Split makes another with options.split.
   Everything is a command first (S4.commands: pane.split-right, pane.split-down, pane.next, pane.previous, pane.move-left …, pane.join,
   pane.bigger, pane.smaller, pane.only, pane.bottom, pane.close, pane.reopen, pane.show.<name>, arrange.save, arrange.rename, arrange.forget, arrange.reset,
   arrange.load.<name>), on the pane last used. S4.workspace.menu is their list for a menu bar's menu; it stays up to date. Dragging a tab does
   the same. F6 walks the panes in reading order.
   var w = S4.workspace(el, { arrangements: { Night: {…} }, split: function (name) { return a new pane element } });
     w.arrangement() -> plain data; w.arrange(data); w.save(name), w.load(name), w.rename(a, b), w.forget(name), w.names(), w.reset()
     w.open(name, { beside, side }), w.close(name), w.show(name) (and puts the focus there), w.move(name, side, beside), w.resize(name, px),
     w.bottom(on), w.only(name), w.add(element, { beside, side }), w.remove(name), w.panes(), w.current()
   side: 'left', 'right', 'up', 'down' or 'in' (a tab of it). Data that names panes which are gone, twice or never is taken for what is left of it.
   Event: s4-arrange { why, arrangement } on the workspace after every change a person or the app made. */
(function () {
  var S4 = window.S4, all = new Map(), last = null, clock = 0, uid = 0, GAP = 8, menu = [], PANE = '.s4-workspace-pane';
  function words(v, a, b) { v = String(v || '').split(/\s+/).map(parseFloat); return [v[0] > 0 ? v[0] : a, v[1] > 0 ? v[1] : b]; }
  function leaves(n) { return n.c ? [].concat.apply([], n.c.map(leaves)) : [n]; }
  function sum(l) { return l.reduce(function (a, b) { return a + b; }, 0); }

  function Workspace(el) {
    var w = this; w.el = el; w.W = S4.util.words(el); w.pane = new Map(); w.used = {}; w.bars = new Map(); w.grips = []; w.gone = []; w.sets = {}; w.home = {};
    w.key = el.dataset.workspaceKey;
    el.querySelectorAll(':scope > ' + PANE).forEach(function (p) { w.know(p); });
    var first; try { first = JSON.parse(el.dataset.arrange || 'null'); } catch (e) { console.error('S4.workspace: data-arrange', e); }
    w.start = first;
    w.kept = {}; try { w.kept = w.key && JSON.parse(localStorage.getItem('s4-workspace:' + w.key)) || {}; } catch (e) {}
    w.sets = Object.assign({}, w.kept.sets);
    w.read(el._s4plan || w.kept.last || first); delete el._s4plan;
    if (w.root) { var top = leaves(w.root).sort(function (a, b) { return w.rank(a.a) - w.rank(b.a); })[0]; w.used[top.a] = 1; clock = clock || 1; }   /* until someone works in one, the most important is the current one */
    w.drop = S4.util.own(document.createElement('div')); w.drop.className = 's4-workspace-drop'; w.drop.hidden = true; el.append(w.drop);
  }
  Workspace.prototype = {
    know: function (p) {
      var id = p.dataset.pane || (p.dataset.pane = p.id || 'pane-' + (++uid)); if (!p.id) p.id = 's4-pane-' + (++uid);
      this.pane.set(id, p);
      return id;
    },
    title: function (id) { return this.pane.get(id).getAttribute('aria-label') || id; },
    rank: function (id) { return +this.pane.get(id).dataset.priority || 3; },
    /* ---------- what the person arranged: a tree. A leaf { t: [names], a: the one on top }, a split { d: 'row' | 'column', c: [nodes] };
       s: a size in px that is kept, w: a share of what is left, b: the bottom, x: put away ---------- */
    leaf: function (t) { var s = +this.pane.get(t[0]).dataset.size, low = this.pane.get(t[0]).dataset.place === 'bottom'; return { t: t, a: t[0], s: s || (low ? 200 : 0), b: low }; },
    plain: function (n) {
      var w = this, o = n.c ? {} : { tabs: n.t.slice() }; if (n.c) o[n.d] = n.c.map(function (c) { return w.plain(c); });
      if (n.t && n.a !== n.t[0]) o.show = n.a; if (n.s) o.size = Math.round(n.s); else if (n.w && n.w !== 1) o.share = Math.round(n.w * 1000) / 1000;
      if (n.b) o.bottom = true; if (n.x) o.away = true; return o;
    },
    arrangement: function () { var o = this.plain(this.root); o.closed = this.gone.map(function (g) { return g.id; }); return o; },
    /* from data: what it names that is not here, or names twice, is left out; a pane it has never heard of goes to its own place */
    read: function (j) {
      var w = this, seen = {}, num = function (v) { return v > 0 && isFinite(v) ? +v : 0; };
      var take = function (v, deep) {
        if (typeof v === 'string') v = { tabs: [v], own: 1 }; if (!v || typeof v !== 'object' || deep > 9) return null;
        var d = Array.isArray(v.row) ? 'row' : 'column', n;
        if (Array.isArray(v[d])) { n = { d: d, c: v[d].map(function (x) { return take(x, deep + 1); }).filter(Boolean) }; if (!n.c.length) return null; }
        else {
          var t = (Array.isArray(v.tabs) ? v.tabs : []).filter(function (id) { return w.pane.has(id) && !seen[id] && (seen[id] = 1); }); if (!t.length) return null;
          n = w.leaf(t); if (t.indexOf(v.show) >= 0) n.a = v.show; if (!v.own) { n.b = false; n.s = 0; }   /* a name alone takes the pane's own size and place; an object says them */
        }
        if (num(v.size)) n.s = num(v.size); if (num(v.share)) n.w = num(v.share); if (v.bottom === true) n.b = true; if (v.away === true) n.x = true;
        return n;
      };
      w.root = tidy(take(j, 0)); w.gone = [];
      var shut = j && Array.isArray(j.closed) ? j.closed : [], rest = [];
      w.pane.forEach(function (p, id) { if (seen[id]) return; if (w.root && shut.indexOf(id) >= 0) w.gone.push({ id: id }); else rest.push(id); });
      if (!w.root) { var top = rest.filter(function (id) { return w.pane.get(id).dataset.place !== 'bottom'; }); if (!top.length) top = rest; w.root = tidy({ d: 'row', c: top.map(function (id) { return w.leaf([id]); }) }); rest = rest.filter(function (id) { return top.indexOf(id) < 0; }); }
      rest.forEach(function (id) { w.put(id); });
      if (w.root && !leaves(shown(w.root) || { t: [] })[0].t.length) leaves(w.root).forEach(function (n) { n.x = 0; });
    },
    at: function (id) { var hit = null, go = function (n, p) { if (n.t ? n.t.indexOf(id) >= 0 : 0) hit = { n: n, p: p }; else if (n.c) n.c.forEach(function (c) { go(c, n); }); }; if (this.root) go(this.root); return hit; },
    out: function (id) { var h = this.at(id); if (!h) return; h.n.t.splice(h.n.t.indexOf(id), 1); if (h.n.a === id) h.n.a = this.best(h.n.t); this.root = tidy(this.root); },
    best: function (t) { var u = this.used; return t.reduce(function (a, b) { return (u[b] || 0) > (u[a] || 0) ? b : a; }, t[0]); },
    low: function () { return !this.root || !this.root.c ? null : this.root.c.filter(function (n) { return n.b; })[0]; },
    /* a pane into the tree: beside a node (n), over the whole workspace (n is null), or on its own terms */
    put: function (id, side, n, index) {
      var w = this, p = w.pane.get(id), leaf;
      if (!side) {
        var low = p.dataset.place === 'bottom' && w.low(); if (p.dataset.place === 'bottom' && !low) return w.put(id, 'down', null);
        n = low ? leaves(low)[0] : leaves(w.root).filter(function (x) { return !x.b; }).sort(function (a, b) { return w.rank(a.a) - w.rank(b.a); })[0] || leaves(w.root)[0]; side = 'in';
      }
      if (side === 'in') { n.t.splice(index == null ? n.t.length : index, 0, id); n.a = id; return; }
      leaf = w.leaf([id]); if (!w.root) { w.root = leaf; return; }
      var d = side === 'up' || side === 'down' ? 'column' : 'row', before = side === 'up' || (d === 'row' && (side === 'left') !== w.rtl()), all = !n, low = w.low(), i;
      if (all) {   /* along the whole edge; the bottom stays under everything */
        n = w.root; if (low && !leaf.b) { if (d === 'row') { if (n.c.length > 2) n.c = [{ d: 'column', c: n.c.filter(function (c) { return c !== low; }) }, low]; n = n.c[0]; } else if (!before) { n.c.splice(n.c.indexOf(low), 0, leaf); return; } }
        if (n.d === d) { n.c.splice(before ? 0 : n.c.length, 0, leaf); return; }
      } else leaf.b = false, leaf.s = 0;
      var up = parent(w.root, n);
      if (!all && up && up.d === d) {   /* beside a pane: it gives half of what it has */
        if (n.s) leaf.s = n.s = n.s / 2; else leaf.w = n.w = (n.w || 1) / 2;
        i = up.c.indexOf(n); up.c.splice(before ? i : i + 1, 0, leaf); return;
      }
      var box = { d: d, c: before ? [leaf, n] : [n, leaf], s: n.s, w: n.w, b: !all && n.b }; if (up) up.c[up.c.indexOf(n)] = box; else w.root = box;
      n.s = n.w = 0; n.b = false;
    },
    rtl: function () { return S4.util.rtl(this.el); },
    /* ---------- what fits: a copy of the tree, in which the least important become tabs of their neighbour ---------- */
    min: function (n) {
      var w = this, k = n.d === 'row' ? 0 : 1, m;
      if (n.c) { m = n.c.map(function (c) { return w.min(c); }); return [0, 1].map(function (i) { var l = m.map(function (x) { return x[i]; }); return i === k ? sum(l) + GAP * (l.length - 1) : Math.max.apply(0, l); }); }
      m = n.t.map(function (id) { return words(w.pane.get(id).dataset.min, 280, 160); });
      return [0, 1].map(function (i) { return Math.max.apply(0, m.map(function (x) { return x[i] * w.em; })) + (i ? w.barH : 0); });
    },
    imp: function (n) { var w = this; return Math.min.apply(0, leaves(n).map(function (l) { return Math.min.apply(0, l.t.map(function (id) { return w.rank(id); })); })); },
    fold: function (n, i) {   /* child i of a split becomes tabs of the more important of its neighbours */
      var w = this, c = n.c[i], a = n.c[i - 1], b = n.c[i + 1], to = !a || (b && w.imp(b) < w.imp(a)) ? b : a;
      var host = leaves(to).sort(function (x, y) { return w.imp(x) - w.imp(y); })[0], t = [].concat.apply([], leaves(c).map(function (l) { return l.t; }));
      host.a = [host.a].concat(leaves(c).map(function (l) { return l.a; })).reduce(function (x, y) { return (w.used[y] || 0) > (w.used[x] || 0) ? y : x; });
      host.t = to === a ? host.t.concat(t) : t.concat(host.t);
      n.c.splice(i, 1); if (n.c.length === 1) { var only = n.c[0], o = n.o; delete n.c; delete n.d; Object.assign(n, only, { o: o }); }
    },
    fit: function (W, H) {
      var w = this, n = shown(w.root), room = [W, H];
      if (w.one && w.at(w.one)) { var h = w.at(w.one).n; n = { t: h.t, a: h.a, k: h, o: h }; }
      var phone = w.phone = W < 600 * Math.max(1, w.em), m, x, list, go = function (n, axis) {
        if (!n.c) return; var m = n.c.map(function (c) { return w.min(c)[axis]; }), top = Math.max.apply(0, m), along = (n.d === 'row') === !axis;
        n.c.forEach(function (c, i) { if (along) list.push({ n: n, i: i, c: c }); if (along || m[i] === top) go(c, axis); });
      };
      while (n.c) {
        m = w.min(n); x = m[0] > room[0] ? 0 : m[1] > room[1] ? 1 : -1; if (x < 0 && !phone) break;
        list = []; go(n, Math.max(x, 0)); if (!list.length) go(n, 1);
        list.sort(function (a, b) { return w.imp(b.c) - w.imp(a.c) || leaves(a.c).length - leaves(b.c).length || b.i - a.i; });
        w.fold(list[0].n, list[0].i);
      }
      return n;
    },
    /* the sizes of a split's children along it: kept sizes first, the rest shared, nobody under its smallest */
    share: function (n, room) {
      var w = this, k = n.d === 'row' ? 0 : 1, min = n.c.map(function (c) { return w.min(c)[k]; }), left = room - GAP * (n.c.length - 1);
      var flex = n.c.map(function (c) { return !c.o.s; }), size; if (flex.indexOf(true) < 0) flex[n.c.reduce(function (a, c, i) { return w.imp(c) < w.imp(n.c[a]) ? i : a; }, 0)] = true;
      size = n.c.map(function (c, i) { return flex[i] ? 0 : Math.max(min[i], c.o.s); });
      var need = sum(min.filter(function (m, i) { return flex[i]; })), over = sum(size) + need - left, slack = sum(size.map(function (s, i) { return flex[i] ? 0 : s - min[i]; }));
      if (over > 0 && slack > 0) size = size.map(function (s, i) { return flex[i] ? 0 : s - (s - min[i]) * Math.min(1, over / slack); });
      var rest = left - sum(size), open = flex.slice(), again = true;
      while (again) {
        again = false; var ws = sum(n.c.map(function (c, i) { return open[i] ? c.o.w || 1 : 0; })), r = rest - sum(size.filter(function (s, i) { return flex[i] && !open[i]; }));
        for (var i = 0; i < n.c.length; i++) if (open[i]) { size[i] = r * (n.c[i].o.w || 1) / ws; if (size[i] < min[i]) { size[i] = min[i]; open[i] = false; again = true; break; } }
        if (open.indexOf(true) < 0) break;
      }
      var at = 0, was = 0; return size.map(function (s) { at += s; var v = Math.round(at) - was; was = Math.round(at); return v; });
    },
    /* ---------- on the screen ---------- */
    set: function (el, x, y, W, H) {
      var was = el._s4box, now = [x, y, W, H].join(); if (was === now) return; el._s4box = now;
      var s = el.style; s.insetInlineStart = x + 'px'; s.insetBlockStart = y + 'px'; s.inlineSize = W + 'px'; if (H) s.blockSize = H + 'px';
    },
    place: function (n, x, y, W, H) {
      var w = this; n.r = [x, y, W, H];
      if (n.c) {
        var row = n.d === 'row', sizes = n.z || w.share(n, row ? W : H), at = row ? x : y; n.z = sizes;
        n.c.forEach(function (c, i) {
          if (row) w.place(c, at, y, sizes[i], H); else w.place(c, x, at, W, sizes[i]);
          at += sizes[i]; if (i < n.c.length - 1) { var g = n.g[i]; if (row) w.set(g, at, y, GAP, H); else w.set(g, x, at, W, GAP); at += GAP; }
        });
        return;
      }
      w.set(n.bar, x, y, W);
      n.t.forEach(function (id) { var p = w.pane.get(id); if (id === n.a || !p._s4box) w.set(p, x, y + w.barH, W, Math.max(0, H - w.barH)); });   /* one behind keeps the box it had */
    },
    bar: function (n) {
      var w = this, bar = w.bars.get(n.k); if (bar) return bar;
      bar = S4.util.own(document.createElement('div')); bar.className = 's4-doc-tabs'; bar.dataset.keys = 'on';
      bar.innerHTML = '<div class="s4-doc-tabs-list" role="tablist"></div><button class="s4-icon-button s4-workspace-more" type="button" data-menu="s4-pane-menu"><span class="s4-icon" data-icon="more"></span></button>';
      w.W.to(bar.firstChild, 'aria-label', 'Panes'); w.W.to(bar.lastChild, 'aria-label', 'Pane Actions'); w.el.append(bar); S4.init(bar); bar.firstChild.removeAttribute('data-reorder');   /* a tab is dragged to other panes too: the workspace's own drag */
      bar.addEventListener('s4-change', function (e) { var id = e.detail.panel && e.detail.panel.dataset.pane; if (e.target === bar && id && !w.busy) { w.touch(id); w.draw(); w.tell('show'); } });
      bar.addEventListener('s4-close', function (e) { if (e.target !== bar) return; e.preventDefault(); w.close(e.detail.panel.dataset.pane); });
      bar.addEventListener('keydown', function (e) {   /* the document tabs' own keys for moving a tab, on the arrangement */
        if (!(e.key === 'PageUp' || e.key === 'PageDown') || !e.shiftKey || !(e.ctrlKey || e.metaKey)) return; e.preventDefault(); e.stopPropagation();
        var id = w.current(), h = w.at(id), i = h.n.t.indexOf(id), to = i + (e.key === 'PageUp' ? -1 : 1); if (to >= 0 && to < h.n.t.length) { h.n.t.splice(to, 0, h.n.t.splice(i, 1)[0]); w.draw(); w.tell('move'); }
      }, true);
      w.bars.set(n.k, bar);
      return bar;
    },
    tab: function (id, bar) {
      var w = this, p = w.pane.get(id), t = p._s4tab;
      if (!t) {
        t = p._s4tab = S4.docTabs.add(bar, { label: w.title(id), icon: p.dataset.tabIcon, panel: p.id, select: false });
        t.dataset.contextMenu = 's4-pane-menu'; if (p.dataset.closable === 'false') t.setAttribute('data-s4-stays', '');
      }
      return t;
    },
    /* everything in reading order: the panes as arranged, each group's tabs before it, the dividers between */
    order: function (view) {
      var w = this, el = w.el, ids = [].concat.apply([], leaves(w.root).map(function (l) { return l.t; })), prev = null;
      ids.map(function (id) { return w.pane.get(id); }).forEach(function (p) {
        if (prev && !(prev.compareDocumentPosition(p) & 4)) shift(el, p, prev.nextSibling, !w.drawn); prev = p;
      });
      leaves(view).forEach(function (l) {
        var top = l.t.map(function (id) { return w.pane.get(id); }).sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; })[0];
        if (l.bar.nextElementSibling !== top) shift(el, l.bar, top, !w.drawn);
      });
      (function go(n) { if (!n.c) return n.bar; var first = null; n.c.forEach(function (c, i) { var b = go(c); if (i) { var g = n.g[i - 1]; if (g.nextElementSibling !== b) el.insertBefore(g, b); } else first = b; }); return first; })(view);
    },
    draw: function () {
      var w = this, el = w.el, W = el.clientWidth, H = el.clientHeight; if (!W || !w.root) return;
      w.em = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
      var one = w.bars.values().next().value; if (!w.barH) w.barH = 48; if (one) w.barH = one.offsetHeight;
      var view = w.view = w.fit(W, H), ls = leaves(view), keep = new Set(), count = 0, held = document.activeElement;
      w.busy = true; el.setAttribute('data-s4-placed', '');
      ls.forEach(function (l) {
        var bar = l.bar = w.bar(l), list = bar.firstChild, at = list.firstChild; keep.add(l.k); bar.removeAttribute('data-empty');
        l.t.forEach(function (id) { var t = w.tab(id, bar); if (t === at) at = at.nextSibling; else list.insertBefore(t, at); });
      });
      w.bars.forEach(function (bar, k) { if (!keep.has(k)) { w.bars.delete(k); S4.destroy(bar); bar.remove(); } });
      ls.forEach(function (l) { var t = w.pane.get(l.a)._s4tab; if (S4.docTabs.current(l.bar) !== t) S4.docTabs.select(t); });
      (function go(n) { if (!n.c) return; n.g = n.c.slice(1).map(function (c, i) { var g = w.grips[count] || (w.grips[count] = w.grip()); count++; g._s4at = [n, i]; g.setAttribute('aria-orientation', n.d === 'row' ? 'vertical' : 'horizontal'); g.setAttribute('aria-label', w.W('Resize {name} and {other}', { name: w.title(leaves(n.c[i])[0].a), other: w.title(leaves(c)[0].a) })); return g; }); n.c.forEach(go); })(view);
      w.grips.splice(count).forEach(function (g) { S4.util.release(g); g.remove(); });
      if (one = ls[0].bar.offsetHeight) w.barH = one;
      w.order(view); w.place(view, 0, 0, W, H); w.values();
      var top = new Set(ls.map(function (l) { return l.a; }));
      w.pane.forEach(function (p, id) { p.toggleAttribute('data-s4-away', !top.has(id)); });
      if (held !== document.activeElement && held && held.isConnected && el.contains(held)) held.focus({ preventScroll: true });
      w.busy = false; w.drawn = true; w.mark();
    },
    values: function () { var f = S4.util.intl(this.el, 'NumberFormat', { style: 'percent' }); this.grips.forEach(function (g) { var n = g._s4at[0], i = g._s4at[1], a = n.z[i], v = Math.round(100 * a / (a + n.z[i + 1])); g.setAttribute('aria-valuenow', v); g.setAttribute('aria-valuetext', f.format(v / 100)); }); },
    mark: function () {
      var w = this, id = w.current(), a = document.activeElement;   /* what has the focus beside the panes is in one, for F6: its tabs, a divider */
      /* a menu is opened from a pane and goes back to it: the pane keeps its mark meanwhile. Pressing the pane's own button with a mouse gives it none */
      var menu = a.closest('.s4-menu'), press = a.matches('.s4-workspace-more:not(:focus-visible)');
      leaves(w.view).forEach(function (l) { l.bar.toggleAttribute('data-s4-current', l.a === id); if (!menu) l.bar.toggleAttribute('data-s4-in', !press && l.bar.contains(a) || w.pane.get(l.a).contains(a)); if (l.bar.contains(a)) a._s4in = w.pane.get(l.a); });
      if (a._s4at) a._s4in = w.pane.get(leaves(a._s4at[0].c[a._s4at[1]])[0].a);
    },
    current: function () { return this.best(leaves(this.view).map(function (l) { return l.a; })); },
    touch: function (id) { this.used[id] = ++clock; var h = this.at(id); if (h) h.n.a = id; last = this; },
    tell: function (why, quiet) {
      var w = this, a = w.arrangement(); if (!/^(save|load|rename|forget|show)$/.test(why)) w.name = ''; if (w.key) try { localStorage.setItem('s4-workspace:' + w.key, JSON.stringify({ last: a, sets: w.sets })); } catch (e) {}
      if (!quiet) S4.util.emit(w.el, 's4-arrange', { why: why, arrangement: a }); commands();
    },
    /* ---------- dividers ---------- */
    grip: function () {
      var w = this, g = S4.util.own(document.createElement('div')); g.className = 's4-split-grip'; g.tabIndex = 0; g.setAttribute('role', 'separator'); w.el.append(g);
      g.addEventListener('pointerdown', function (e) {
        if (e.button) return; e.preventDefault(); g.setPointerCapture(e.pointerId); g.setAttribute('data-dragging', '');
        var n = g._s4at[0], i = g._s4at[1], row = n.d === 'row', rtl = w.rtl(), from = row ? e.clientX : e.clientY, first = n.z[i], now = from, frame = 0;
        var step = function () { frame = 0; w.push(n, i, first + (row && rtl ? from - now : now - from)); }, move = function (ev) { now = row ? ev.clientX : ev.clientY; if (!frame) frame = requestAnimationFrame(step); };
        var up = function () { if (frame) { cancelAnimationFrame(frame); step(); } g.removeEventListener('pointermove', move); g.removeEventListener('lostpointercapture', up); g.removeAttribute('data-dragging'); w.keep(n); w.values(); w.tell('resize'); };
        g.addEventListener('pointermove', move); g.addEventListener('lostpointercapture', up);
      });
      g.addEventListener('dblclick', function () { w.even(g); });
      g.addEventListener('keydown', function (e) {
        var n = g._s4at[0], i = g._s4at[1], row = n.d === 'row', by = e.shiftKey ? 64 : 16, k = { ArrowRight: row ? 1 : 0, ArrowLeft: row ? -1 : 0, ArrowDown: row ? 0 : 1, ArrowUp: row ? 0 : -1, Home: -1e5, End: 1e5 }[e.key];
        if (e.key === 'Enter') { e.preventDefault(); w.even(g); return; } if (!k) return;
        e.preventDefault(); if (row && w.rtl() && Math.abs(k) === 1) k = -k; w.push(n, i, n.z[i] + k * by); w.keep(n); w.values(); w.tell('resize');
      });
      return g;
    },
    /* the divider after child i goes to where child i is `to` long: only the two beside it change */
    push: function (n, i, to) {
      var k = n.d === 'row' ? 0 : 1, both = n.z[i] + n.z[i + 1], a = Math.min(both - this.min(n.c[i + 1])[k], Math.max(this.min(n.c[i])[k], Math.round(to))), r = n.r, w = this; if (a === n.z[i]) return;
      n.z[i] = a; n.z[i + 1] = both - a; var at = r[k] + sum(n.z.slice(0, i)) + GAP * i;
      [n.c[i], n.c[i + 1]].forEach(function (c, j) { clear(c); if (k) w.place(c, r[0], at, r[2], n.z[i + j]); else w.place(c, at, r[1], n.z[i + j], r[3]); at += n.z[i + j]; if (!j) { if (k) w.set(n.g[i], r[0], at, r[2], GAP); else w.set(n.g[i], at, r[1], GAP, r[3]); at += GAP; } });
    },
    keep: function (n) { n.c.forEach(function (c, i) { if (c.o.s) c.o.s = n.z[i]; else c.o.w = n.z[i] / 100; }); },
    even: function (g) { var n = g._s4at[0], i = g._s4at[1]; this.push(n, i, (n.z[i] + n.z[i + 1]) / 2); this.keep(n); this.values(); this.tell('resize'); },
    /* ---------- moves ---------- */
    change: function (why, id, say) { var w = this; w.draw(); w.tell(why); if (say) S4.util.say(say); if (id) S4.transition.enter(w.pane.get(id), 0); },
    group: function (id) { return leaves(this.view).filter(function (l) { return l.t.indexOf(id) >= 0; })[0]; },
    beside: function (id, side) {   /* the group next to a pane on that side of the screen */
      var g = this.group(id), r = g.r, rtl = this.rtl(), s = rtl && side === 'left' ? 'right' : rtl && side === 'right' ? 'left' : side, k = s === 'up' || s === 'down' ? 1 : 0, back = s === 'left' || s === 'up', best = null, most = 0;
      leaves(this.view).forEach(function (l) { var q = l.r, o = Math.min(r[1 - k] + r[3 - k], q[1 - k] + q[3 - k]) - Math.max(r[1 - k], q[1 - k]), by = back ? r[k] - q[k] - q[k + 2] : q[k] - r[k] - r[k + 2]; if (o > most && by >= 0 && by <= GAP) { most = o; best = l; } });
      return best;
    },
    move: function (id, side, beside, index) {
      var w = this; if (!w.at(id) || !side) return false; w.one = null;
      var from = w.at(id).n, to = beside === undefined ? null : beside && w.at(beside).n;
      if (beside === undefined) {   /* out of its tabs first, then past its neighbour, then along the whole edge */
        if (from.t.length > 1) to = from; else { var g = w.group(id).k === from && w.beside(id, side); to = g ? g.k : null; if (!g && !parent(w.root, from)) return false; }
      }
      if (to === from && from.t.length === 1) return false;
      if (side === 'in' && to !== from && w.group(id) && w.group(id).k === to) return false;   /* only folded into it for now: its own place stays */
      if (side === 'in' && to === from && index > from.t.indexOf(id)) index--;
      w.out(id); w.put(id, side, to, index); w.root = tidy(w.root); w.touch(id);
      w.change('move', id, w.W('{name} moved', { name: w.title(id) })); return true;
    },
    close: function (id) {
      var w = this, h = w.at(id); if (!h || w.pane.get(id).dataset.closable === 'false' || leaves(w.root).length === 1 && h.n.t.length === 1) return false;
      var g = w.group(id), had = w.pane.get(id).contains(document.activeElement) || (g && g.bar.contains(document.activeElement)), mates = h.n.t.filter(function (x) { return x !== id; }), sib = h.p && h.p.c[h.p.c.indexOf(h.n) ? h.p.c.indexOf(h.n) - 1 : 1];
      var near = mates[0] || (sib && leaves(sib)[0].a), i = h.p ? h.p.c.indexOf(h.n) : 0, first = (h.p && h.p.d === 'row') ? (i ? 'right' : 'left') : i ? 'down' : 'up'; if (h.p && h.p.d === 'row' && w.rtl()) first = first === 'left' ? 'right' : 'left';
      w.gone.push({ id: id, by: near, side: mates.length ? 'in' : first, s: h.n.s });
      if (w.one === id) w.one = null; w.out(id); if (had) held(w.pane.get(id)); w.wake(); w.draw(); w.pane.get(id)._s4tab.remove();
      if (had) w.group(near) ? w.pane.get(w.group(near).a)._s4tab.firstChild.focus({ preventScroll: true }) : w.land();
      w.tell('close'); S4.util.say(w.W('{name} closed', { name: w.title(id) })); return true;
    },
    wake: function () { if (!shown(this.root)) leaves(this.root).forEach(function (n) { n.x = 0; }), this.root.x = 0; },
    land: function () { this.pane.get(this.current())._s4tab.firstChild.focus({ preventScroll: true }); },
    open: function (id, at) {
      var w = this, g = w.gone.filter(function (x) { return x.id === id; })[0]; if (!w.pane.has(id)) return false;
      if (g) {
        w.gone.splice(w.gone.indexOf(g), 1); at = at || (g.by && w.at(g.by) ? { beside: g.by, side: g.side } : {});
        w.put(id, at.side || (at.beside ? 'right' : ''), at.beside ? w.at(at.beside).n : null); if (g.s && g.side !== 'in' && w.at(id)) w.at(id).n.s = g.s; w.root = tidy(w.root);
      }
      var h = w.at(id); (function up(n) { n.x = 0; n = parent(w.root, n); if (n) up(n); })(h.n); if (w.one && w.group(id) === undefined) w.one = null;
      w.touch(id); w.change(g ? 'open' : 'show', g && id, g && w.W('{name} opened', { name: w.title(id) })); return true;
    },
    show: function (id) { if (!this.open(id)) return false; S4.desktop.enter(this.pane.get(id)); return true; },
    only: function (id) { this.one = id && this.one !== id ? id : null; if (id) this.touch(id); this.draw(); commands(); },
    bottom: function (on) {
      var w = this, n = w.low(), was = !!n && !n.x; if (on === undefined) on = !was; if (on === was) return;
      if (n) { n.x = !on; w.wake(); }
      else w.pane.forEach(function (p, id) { if (p.dataset.place === 'bottom' && !w.at(id)) { w.gone = w.gone.filter(function (g) { return g.id !== id; }); w.put(id); } });
      w.root = tidy(w.root); var a = document.activeElement, lost = !on && leaves(n).some(function (l) { return l.t.some(function (id) { var p = w.pane.get(id); return p.contains(a) || p._s4tab.contains(a); }); });
      if (lost) leaves(n).forEach(function (l) { l.t.forEach(function (id) { w.used[id] = 0; }); });
      w.one = null; w.draw(); if (lost) w.land(); if (on && w.low()) S4.transition.enter(w.pane.get(leaves(w.low())[0].a), 0); w.tell('bottom');
    },
    resize: function (id, by) {   /* the nearest divider that has room to give, else the next one out */
      var w = this, n = w.group(id), up, i, was; if (!n) return false;
      while ((up = parent(w.view, n))) { i = up.c.indexOf(n); was = up.z[i]; if (i < up.c.length - 1) w.push(up, i, was + by); if (up.z[i] === was && i) w.push(up, i - 1, up.z[i - 1] - by); if (up.z[i] !== was) { w.keep(up); w.values(); w.tell('resize'); return true; } n = up; }
      return false;
    },
    add: function (el, at) { var w = this; el.classList.add('s4-workspace-pane'); if (el.parentNode !== w.el) w.el.append(el); S4.init(el); var id = w.know(el); if (w.at(id)) return id; w.gone.push({ id: id }); w.open(id, at); return id; },
    remove: function (id) { var w = this, p = w.pane.get(id); if (!p) return; if (w.at(id) && !w.close(id)) { p.dataset.closable = ''; if (!w.close(id)) return; } w.gone = w.gone.filter(function (g) { return g.id !== id; }); w.pane.delete(id); p.remove(); w.tell('remove'); },
    split: function (id, side) { var w = this, made = w.make && w.pane.get(id).hasAttribute('data-can-split') && w.make(id); if (made) return w.show(w.add(made, { beside: id, side: side })); return w.at(id).n.t.length > 1 && w.move(id, side); },
    panes: function () { var w = this, out = []; w.pane.forEach(function (p, id) { out.push({ id: id, title: w.title(id), element: p, open: !!w.at(id), shown: !p.hasAttribute('data-s4-away') }); }); return out; },
    /* ---------- arrangements by name ---------- */
    names: function () { return Object.keys(Object.assign({}, this.given, this.sets)); },
    save: function (name) { var n = 1; if (!name) while (this.names().indexOf(name = this.W('Arrangement {n}', { n: n })) >= 0 && n++ < 99); this.sets[name] = this.arrangement(); this.name = name; known = known && ' '; this.tell('save'); return name; },
    load: function (name) { var a = this.sets[name] || (this.given || {})[name]; if (!a) return false; this.name = name; this.arrange(a, 'load'); return true; },
    rename: function (a, b) { if (!this.sets[a] || !b) return false; if (a !== b) { this.sets[b] = this.sets[a]; delete this.sets[a]; } if (this.name === a) this.name = b; this.tell('rename'); return true; },
    forget: function (name) { delete this.sets[name]; if (this.name === name) this.name = ''; this.tell('forget'); },
    /* the name just given is a field above the current pane until Enter, Escape or a click elsewhere: the person asked for it with a key or a click, so the cursor is in it (0049) */
    ask: function (name) {
      var w = this, bar = w.group(w.current()).bar, a = document.activeElement, box = S4.util.own(document.createElement('div')), done; box.className = 's4-workspace-name';
      box.innerHTML = '<input class="s4-workspace-input" maxlength="40" autocomplete="off" enterkeyhint="done"><span class="s4-icon" data-icon="save"></span>'; bar.append(box); S4.init(box);
      var i = box.firstChild; w.W.to(i, 'aria-label', 'Arrangement Name'); i.value = name; i.focus({ preventScroll: true }); i.select();
      var end = function (keep) { if (done) return; done = true; var had = box.contains(document.activeElement), to = i.value.trim(); if (keep && to) w.rename(name, to); box.remove(); if (had) { if (a && a !== document.body && a.isConnected && a.getClientRects().length) a.focus({ preventScroll: true }); else w.land(); } if (keep) S4.util.say(w.W('{name} saved', { name: to || name })); };
      i.addEventListener('keydown', function (e) { if (e.isComposing) return; e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); end(true); } else if (e.key === 'Escape') { e.preventDefault(); end(false); } });
      i.addEventListener('blur', function () { end(true); });
    },
    arrange: function (data, why) {
      var w = this, a = document.activeElement, in0 = w.el.contains(a); w.one = null; w.read(data); w.pane.forEach(function (p, id) { if (!w.at(id)) { if (in0 && p.contains(a)) held(p); if (p._s4tab) p._s4tab.remove(); } });
      w.draw(); if (in0 && (!a.isConnected || a.closest('[data-s4-away]') || document.activeElement === document.body)) w.land(); w.tell(why || 'arrange');
    },
    reset: function () { this.arrange(this.start, 'reset'); },
    /* another language, or other words: the names the app gives its panes now, and the workspace's own */
    reword: function () { var w = this; w.pane.forEach(function (p, id) { if (p._s4tab) p._s4tab.querySelector('.s4-doc-tab-text').textContent = w.title(id); }); w.draw(); commands(); }
  };
  function held(p) { var a = document.activeElement; if (p.contains(a)) a.blur(); }
  function clear(n) { delete n.z; if (n.c) n.c.forEach(clear); }
  function parent(root, n) { var out = null; (function go(x) { if (x && x.c) x.c.forEach(function (c) { if (c === n) out = x; else go(c); }); })(root); return out; }
  /* no empty node, no split of one, no row in a row */
  function tidy(n) {
    if (!n || n.t) return n && n.t.length ? n : null;
    n.c = [].concat.apply([], n.c.map(tidy).filter(Boolean).map(function (c) { if (c.d !== n.d) return [c]; var all = sum(c.c.map(function (x) { return x.w || 1; })); return c.c.map(function (x) { if (!x.s) x.w = (x.w || 1) / all * (c.w || 1); return x; }); }));
    if (n.c.length > 1) return n; if (!n.c.length) return null;
    var c = n.c[0]; c.s = n.s; c.w = n.w; c.b = n.b; return c;
  }
  /* the copy that is drawn: without what is put away; o is the node a size belongs to, k the one its tabs do */
  function shown(n) {
    if (!n || n.x) return null; if (n.t) return { t: n.t.slice(), a: n.a, k: n, o: n };
    var c = n.c.map(shown).filter(Boolean); return c.length > 1 ? { d: n.d, c: c, o: n } : c.length ? Object.assign(c[0], { o: n }) : null;
  }
  /* put an element elsewhere without losing what is in it: moveBefore where the browser has it (Firefox's forgets the scroll), else its focus and selection by hand too */
  function shift(box, el, before, fresh) {
    var a = document.activeElement, mine = el.contains(a) && a, from = mine && 'selectionStart' in a ? [a.selectionStart, a.selectionEnd] : 0, was = [];
    if (!fresh) [el].concat([].slice.call(el.querySelectorAll('*'))).forEach(function (x) { if (x.scrollTop || x.scrollLeft) was.push([x, x.scrollTop, x.scrollLeft]); });
    if (box.moveBefore) box.moveBefore(el, before); else box.insertBefore(el, before);
    was.forEach(function (x) { if (x[0].scrollTop !== x[1]) x[0].scrollTop = x[1]; if (x[0].scrollLeft !== x[2]) x[0].scrollLeft = x[2]; });
    if (mine && document.activeElement !== mine) { mine.focus({ preventScroll: true }); if (from) try { mine.setSelectionRange(from[0], from[1]); } catch (e) {} }
  }

  /* ---------- commands: one set, for the workspace last used ---------- */
  function seen(w) { return w.el.isConnected && !/^0/.test(w.was); }   /* its size as last watched, so asking costs no layout */
  function use() { if (last && seen(last)) return last; last = null; all.forEach(function (w) { if (!last && seen(w)) last = w; }); return last; }
  function on(fn) { return function () { var w = use(); return !!w && !!w.view && fn(w, w.current()); }; }
  function cmd(id, label, run, can, more) { return Object.assign({ id: id, label: label, run: function (ctx) { var w = use(); if (!w) return; run(w, w.current(), ctx); later(function () { var a = document.activeElement; if ((a === document.body || a.closest('.s4-menu')) && w.el.isConnected && !document.querySelector('dialog[open]')) w.land(); }); }, enabled: on(can || function () { return true; }) }, more); }
  function many(w) { return leaves(w.view).length > 1; }
  function stacked(w, id) { return !w.phone && w.at(id).n.t.length > 1; }
  function mine(w) { return !!w.sets[w.name]; }
  function step(d) { return function (w, id) { var l = leaves(w.view), i = l.indexOf(w.group(id)); later(function () { w.show(l[(i + d + l.length) % l.length].a); }); }; }
  function later(fn) { setTimeout(fn); }   /* a menu gives the focus back first */
  var known = '';
  function commands() {
    var w = use(); if (!w) return; var W = w.W, sets = W('Arrangements'), search = W('layout workspace'), list = [], shows = [], loads = [], moves = [];
    /* words */ ['Split Right', 'Split Down'].forEach(function (l) { var s = l.slice(6).toLowerCase(); list.push(cmd('pane.split-' + s, W(l), function (w, id) { w.split(id, s); }, function (w, id) { return stacked(w, id) || !w.phone && !!w.make && w.pane.get(id).hasAttribute('data-can-split'); }, { shortcut: s === 'down' ? 'mod+shift+\\' : 'mod+\\', keywords: W('pane editor') })); });
    list.push(cmd('pane.next', W('Go to Next Pane'), step(1), many), cmd('pane.previous', W('Go to Previous Pane'), step(-1), many));
    /* words */ ['Move Pane Left', 'Move Pane Right', 'Move Pane Up', 'Move Pane Down'].forEach(function (l) { var s = l.slice(10).toLowerCase(); moves.push('pane.move-' + s); list.push(cmd('pane.move-' + s, W(l), function (w, id) { w.move(id, s); }, function (w, id) { return many(w) || stacked(w, id); })); });
    list.push(cmd('pane.join', W('Move into Next Pane'), function (w, id) { var l = leaves(w.view), g = l[(l.indexOf(w.group(id)) + 1) % l.length]; w.move(id, 'in', g.a); }, many, { keywords: W('tab stack join') }),
      cmd('pane.bigger', W('Make Pane Bigger'), function (w, id) { w.resize(id, 64); }, many), cmd('pane.smaller', W('Make Pane Smaller'), function (w, id) { w.resize(id, -64); }, many),
      cmd('pane.only', W('Show Only This Pane'), function (w, id) { w.only(id); }, function (w) { return !!w.one || many(w); }, { type: 'check', checked: on(function (w) { return !!w.one; }) }),
      cmd('pane.bottom', W('Bottom Pane'), function (w) { w.bottom(); }, function (w) { var some = !!w.low(); w.pane.forEach(function (p) { some = some || p.dataset.place === 'bottom'; }); return some; }, { type: 'check', shortcut: 'mod+j', checked: on(function (w) { return !!w.low() && !w.low().x; }), paletteLabel: function () { var b = use() && use().low(); return W(b && !b.x ? 'Hide Bottom Pane' : 'Show Bottom Pane'); } }),
      cmd('pane.close', W('Close Pane'), function (w, id) { w.close(id); }, function (w, id) { return w.pane.get(id).dataset.closable !== 'false' && (leaves(w.root).length > 1 || w.root.t.length > 1); }),
      cmd('pane.reopen', W('Reopen Closed Pane'), function (w) { var id = w.gone[w.gone.length - 1].id; later(function () { w.show(id); }); }, function (w) { return !!w.gone.length; }));
    w.pane.forEach(function (p, id) {
      shows.push('pane.show.' + id); list.push(cmd('pane.show.' + id, w.title(id), function (w, now, ctx) { if (w.at(id) && ctx && ctx.source && ctx.source.closest && ctx.source.closest('.s4-menu')) w.close(id); else later(function () { w.show(id); }); }, function (w) { return w.pane.has(id); }, { type: 'check', icon: p.dataset.tabIcon, checked: on(function (w) { return !!w.at(id); }), paletteLabel: function () { return W(w.at(id) ? 'Go to {name}' : 'Open {name}', { name: w.title(id) }); } }));
    });
    w.names().forEach(function (n) { loads.push('arrange.load.' + n); list.push(cmd('arrange.load.' + n, n, function (w) { w.load(n); }, null, { type: 'radio', group: sets, checked: on(function (w) { return w.name === n; }), paletteLabel: W('Arrange: {name}', { name: n }), keywords: search })); });
    list.push(cmd('arrange.save', W('Save Arrangement'), function (w) { var n = w.save(); later(function () { w.ask(n); }); }, null, { group: sets, keywords: search }),
      cmd('arrange.rename', W('Rename Arrangement'), function (w) { var n = w.name; later(function () { w.ask(n); }); }, mine, { group: sets }),
      cmd('arrange.forget', W('Delete Arrangement'), function (w) { var n = w.name, was = w.sets[n]; w.forget(n); S4.snackbar({ text: W('{name} deleted', { name: n }), el: w.el, undo: function () { w.sets[n] = was; w.name = n; w.tell('save'); } }); }, mine, { group: sets }), cmd('arrange.reset', W('Reset Arrangement'), function (w) { w.reset(); }, null, { group: sets, keywords: search }));
    var now = w.phone + list.map(function (c) { c.group = c.group || W('Panes'); return c.id + c.label; }).join(); if (now === known) { S4.commands.refresh(); return; }
    if (known) S4.commands.list().forEach(function (c) { if (/^(pane\.show|arrange\.load)\./.test(c.id) && now.indexOf(c.id) < 0) S4.commands.remove(c.id); }); known = now;
    var acts = ['pane.split-right', 'pane.split-down', '-', { label: W('Move Pane'), items: moves.concat('pane.join') }, 'pane.bigger', 'pane.smaller', 'pane.only', '-', 'pane.close'];
    menu.splice(0, menu.length, { label: W('Panes'), items: shows }, 'pane.bottom', '-');
    menu.push.apply(menu, acts.concat('pane.reopen', '-', 'pane.next', 'pane.previous', '-', { label: sets, items: loads.concat(loads.length ? '-' : [], 'arrange.save', 'arrange.rename', 'arrange.forget', '-', 'arrange.reset') }));
    S4.commands.add(list); S4.commands.menu('s4-pane-menu', w.phone ? shows.concat('-', 'pane.close') : acts);   /* one pane at a time: which, and no more */
  }

  /* ---------- a tab dragged: onto a pane's edge (beside it), its middle or its tabs (one of them), the workspace's own edge (along all of it) ---------- */
  function drag(w, id, e) {
    var now = null, box = w.el.getBoundingClientRect(), rtl = w.rtl(), tab = w.pane.get(id)._s4tab, held = e.pointerId; tab.setAttribute('data-s4-dragging', '');
    function at(ev) {
      var x = ev.clientX - box.left, y = ev.clientY - box.top; if (rtl) x = box.width - x; now = null;
      if (x < 0 || y < 0 || x > box.width || y > box.height) return show();
      var low = w.low(), edge = x < 12 ? 'left' : x > box.width - 12 ? 'right' : y > box.height - 12 ? 'down' : '', W = box.width, under = low && leaves(w.view).filter(function (l) { return leaves(low).indexOf(l.k) >= 0; })[0], floor = under ? under.r[1] - GAP : box.height;   /* the bottom pane stays under it */
      if (edge && many(w) && !leaves(w.view).some(function (l) { var r = l.r; return x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y < r[1] + w.barH; })) { now = { side: phys(edge), to: null, r: edge === 'down' ? [0, floor * 0.7, W, floor * 0.3] : [edge === 'left' ? 0 : W * 0.7, 0, W * 0.3, floor] }; return show(); }
      leaves(w.view).forEach(function (l) {
        var r = l.r, a = (x - r[0]) / r[2], b = (y - r[1]) / r[3]; if (a < 0 || b < 0 || a > 1 || b > 1) return;
        if (y - r[1] < w.barH) { var i = 0; l.t.forEach(function (t) { var q = w.pane.get(t)._s4tab.getBoundingClientRect(); if (rtl ? ev.clientX < q.left + q.width / 2 : ev.clientX > q.left + q.width / 2) i++; }); now = { side: 'in', to: l, i: i, r: [r[0], r[1], r[2], w.barH] }; return; }
        var d = [a, 1 - a, b, 1 - b], m = Math.min.apply(0, d), s = ['left', 'right', 'up', 'down'][d.indexOf(m)], half = [r[2] / 2, r[3] / 2];
        now = m > 0.25 ? { side: 'in', to: l, r: r } : { side: phys(s), to: l, r: s === 'left' ? [r[0], r[1], half[0], r[3]] : s === 'right' ? [r[0] + half[0], r[1], half[0], r[3]] : s === 'up' ? [r[0], r[1], r[2], half[1]] : [r[0], r[1] + half[1], r[2], half[1]] };
      });
      if (now && now.to && now.to.k.t.length === 1 && now.to.k.t[0] === id && now.to.t.length === 1) now = null;
      show();
    }
    function phys(s) { return rtl && s === 'left' ? 'right' : rtl && s === 'right' ? 'left' : s; }
    function show() { w.drop.hidden = !now; if (now) w.set(w.drop, now.r[0], now.r[1], now.r[2], now.r[3]); }
    function move(ev) { if (ev.pointerId === held) { ev.preventDefault(); at(ev); } }
    function end(ev) {
      if (ev.type === 'keydown') { if (ev.key !== 'Escape') return; ev.preventDefault(); ev.stopPropagation(); now = null; } else if (ev.pointerId !== held) return; else if (ev.type === 'pointercancel') now = null;
      ['pointermove', 'pointerup', 'pointercancel', 'keydown'].forEach(function (t) { window.removeEventListener(t, t === 'pointermove' ? move : end, true); }); window.removeEventListener('touchmove', stop, true);
      var go = now; now = null; show(); tab.removeAttribute('data-s4-dragging');
      window.addEventListener('click', eat, true); setTimeout(function () { window.removeEventListener('click', eat, true); });
      if (go) w.move(id, go.side, go.to ? go.to.a === id ? go.to.t.filter(function (t) { return t !== id; })[0] || id : go.to.a : null, go.i);
    }
    function eat(ev) { ev.preventDefault(); ev.stopPropagation(); } function stop(ev) { if (ev.cancelable) ev.preventDefault(); }
    window.addEventListener('pointermove', move, true); window.addEventListener('pointerup', end, true); window.addEventListener('pointercancel', end, true); window.addEventListener('keydown', end, true); window.addEventListener('touchmove', stop, { capture: true, passive: false }); at(e);
  }

  S4.workspace = function (el, o) {
    var w = all.get(el); if (!w) { S4.init(el); w = all.get(el); } if (!w || !o) return w;
    if (o.split) w.make = o.split; if (o.arrangements) w.given = o.arrangements; if (o.arrange) { w.start = o.arrange; if (!w.kept.last) { w.read(o.arrange); w.draw(); } } known = known && ' '; commands();
    return w;
  };
  S4.workspace.menu = menu;
  S4.register('workspace', '.s4-workspace', function (el, signal) {
    if (!el._s4worded) { el._s4worded = 1; S4.util.words(el, function () { var w = all.get(el); if (w && w.view) w.reword(); }); }
    var w = all.get(el) || new Workspace(el), on = { signal: signal }; all.set(el, w); if (!w.pane.size) return;
    el.setAttribute('data-s4-placed', '');   /* before it is measured: panes in place no longer hold it open */
    w.was = el.clientWidth + ',' + el.clientHeight; w.draw(); commands();
    S4.util.hold(new ResizeObserver(function () { if (el.clientWidth + ',' + el.clientHeight !== w.was) { w.was = el.clientWidth + ',' + el.clientHeight; w.draw(); commands(); } }), signal).observe(el);
    var here = function (e) { var p = e.target.closest && e.target.closest(PANE + ', .s4-doc-tabs'), id; if (w.busy) return; if (!p || p.parentNode !== el) { w.mark(); return; } id = p.dataset.pane || (leaves(w.view).filter(function (l) { return l.bar === p; })[0] || {}).a; if (id && w.at(id) && (last !== w || w.current() !== id)) { w.touch(id); S4.commands.refresh(); } w.mark(); };
    var main = el.closest('main, [role="main"]');   /* "Skip to Content", and whatever else lands on main, lands in the pane last used */
    if (main) main.addEventListener('focusin', function (e) { var p = e.target === main && w.pane.get(w.current()); if (p && el.getClientRects().length) S4.desktop.enter(p); }, on);
    el.addEventListener('focusout', function (e) { var to = e.relatedTarget; if (!el.contains(to) && !(to && to.closest('.s4-menu'))) w.bars.forEach(function (b) { b.removeAttribute('data-s4-in'); }); }, on);
    el.addEventListener('focusin', here, on); el.addEventListener('pointerdown', here, on);
    el.addEventListener('contextmenu', function (e) { var t = e.target.closest('.s4-doc-tab'); if (t && t.closest('.s4-doc-tabs').parentNode === el) S4.docTabs.select(t); }, { signal: signal, capture: true });
    el.addEventListener('pointerdown', function (e) {
      var t = !e.button && e.target.closest('.s4-doc-tab-label'); if (!t) return; t = t.parentNode; var id; w.pane.forEach(function (p, k) { if (p._s4tab === t) id = k; }); if (!id) return;
      /* a mouse drags at once; a finger holds first, so that the row of tabs still scrolls; the menu a longer hold opens ends it */
      var sx = e.clientX, sy = e.clientY, armed = e.pointerType === 'mouse', timer = armed || setTimeout(function () { armed = true; }, 350), stop = function (ev) { if (armed && ev.cancelable) ev.preventDefault(); };
      var off = function () { clearTimeout(timer); ['pointermove', 'pointerup', 'pointercancel'].forEach(function (k) { window.removeEventListener(k, k === 'pointermove' ? pre : off, true); }); window.removeEventListener('touchmove', stop, true); document.removeEventListener('s4-context', off); };
      var pre = function (ev) { if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 7) return; off(); if (armed) drag(w, id, ev); };
      window.addEventListener('pointermove', pre, true); window.addEventListener('pointerup', off, true); window.addEventListener('pointercancel', off, true); window.addEventListener('touchmove', stop, { capture: true, passive: false }); document.addEventListener('s4-context', off);
    }, on);
    return function () {   /* S4.destroy: the panes stand side by side as they were written, and what was arranged waits for S4.init */
      all.delete(el); if (last === w) last = null; el._s4plan = w.arrangement(); el.removeAttribute('data-s4-placed');
      w.bars.forEach(function (b) { S4.destroy(b); b.remove(); }); w.grips.forEach(function (g) { g.remove(); }); w.drop.remove();
      w.pane.forEach(function (p) { delete p._s4tab; delete p._s4box; p.removeAttribute('data-s4-away'); p.style.cssText = ''; });
    };
  });
})();
