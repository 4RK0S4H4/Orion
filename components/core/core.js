/* Orion runtime core: window.S4.
   - S4.register(name, init): components register an init(root) that wires up every instance inside root. Inits run on
     DOMContentLoaded and again for anything added to the page later, so markup works without any app code.
   - S4.ready: a promise that resolves (with S4) once every component is set up. An app's own script at the end of <body>
     runs before that, so it reads a component's value at startup inside S4.ready.then(...) (decision 0133).
   - S4.motion: springs read from the tokens (so reduced motion is respected automatically) and an animate helper.
   - S4.icon: draws <span class="s4-icon" data-icon="name"> from the registry in assets/icons.js.
   - S4.theme: seed color, light/dark, contrast; optional saving.
   Components never hard-code durations, easings, colors or sizes: they read tokens. */
(function () {
  'use strict';
  if (window.S4 && window.S4.version) return;
  var root = document.documentElement;
  var S4 = window.S4 = { version: '2.3.0' };   /* written by scripts/build.mjs from package.json; never edit by hand */
  var me = document.currentScript || {}, scriptSrc = me.src || '';   /* as a module (scripts/modules.mjs) this is an object of the module's own */

  /* ---------- the engine: one pass over new markup, and an end for what leaves (decision 0138) ----------
     S4.register(name, selector, init): init(el) runs once for every element that matches, in the page at the start or added
     later (or given a data- attribute the selector names). An element that moves, or leaves and comes back, keeps what it has.
     What reaches outside el (a listener on document or window, an observer of something else, a node put elsewhere) belongs in
     S4.util.live(el, fn): fn(signal) runs now and each time el is back in the page, and signal is aborted when el leaves it
     (or at S4.destroy(el)); a function fn returns is called then too. An init that takes a signal itself, init(el, signal), is run
     that way as a whole: it is set up again on each return, so it gives the signal to its own listeners too.
     S4.register(name, init) is the older form: init(scope) runs for every element added, with S4.util.once.
     A batch of changes costs one pass: two queries of what was added, every init, then what they asked to measure (all
     reads, then all writes); what the inits add themselves is taken up in the same pass. */
  var defs = [], live = new Map(), links = new WeakMap(), owned = new WeakSet(), byClass = {}, cache = {}, attrs = [], ready = false, busy = false, back, go;
  S4.register = function (name, sel, init) {
    /* the same part of the same component twice is one file loaded twice (the full bundle beside a pack, or a page written again
       with its scripts): it is set up once, on whatever the page holds now */
    var d = init && defs.find(function (d) { return d.name === name && d.sel === sel; });
    if (d) { if (ready) { observe(); run([document], d); } return; }
    d = init ? { name: name, sel: sel, init: init, seen: new WeakSet(), at: defs.length } : { name: name, init: sel };
    defs.push(d);
    if (init) sel.split(/,\s*(?![^(]*\))/).forEach(function (part) {
      var m = part.split(/[\s>+~]+(?![^([]*[)\]])/).pop().match(/^[\w-]*\.([\w-]+)/), hit = { d: d, sel: part, all: m && part === '.' + m[1] };
      if (m && /^s4-/.test(m[1])) (byClass[m[1]] = byClass[m[1]] || []).push(hit); else attrs.push(hit);   /* an app's own class is asked for by its selector */
      (part.match(/\[data-[\w-]+/g) || []).forEach(function (a) { if (WATCH.indexOf(a = a.slice(1)) < 0) WATCH.push(a); });
    });
    cache = {}; if (ready) { observe(); run([document], d); }
  };
  var WATCH = ['data-icon', 'data-s4-skip'], SVG = 'http://www.w3.org/2000/svg';
  var mo = new MutationObserver(function (list) { run(changed(list)); });
  function observe() { mo.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: WATCH }); }
  /* what a batch of changes leaves to do: the outermost elements that were added, and the ones whose attribute changed ([el]) */
  function changed(list) {
    var added = new Set(), one = new Set(), gone, known = new Map(), out = [];
    list.forEach(function (m) {
      if (m.type === 'attributes') { if (m.attributeName === 'data-icon') drawIcon(m.target); else (m.attributeName === 'data-s4-skip' ? added : one).add(m.target); return; }   /* a part whose data-s4-skip is taken off is new to Orion: a framework has it now */
      gone = gone || m.removedNodes.length;
      m.addedNodes.forEach(function (n) { if (n.nodeType === 1 && n.namespaceURI !== SVG) added.add(n); });
    });
    /* what left the page and is not back at the end of the batch ends here */
    if (gone) { live.forEach(function (c, el) { if (!el.isConnected) end(el); }); S4.util.modal(); }
    var inside = function (p) {
      if (!known.has(p)) known.set(p, p ? added.has(p) || p.nodeType === 1 && p.hasAttribute('data-s4-skip') || inside(p.parentNode) : 0);
      return known.get(p);
    };
    added.forEach(function (n) { if (n.isConnected && !n.hasAttribute('data-s4-skip') && !inside(n.parentNode)) out.push(n); });
    one.forEach(function (n) { if (n.isConnected && !n.closest('[data-s4-skip]')) out.push([n]); });
    return out;
  }
  /* set up everything under roots (only d, when it is given), then whatever that added, until nothing is left */
  function run(roots, d) {
    if (busy) return pass(roots, d);
    busy = true;
    for (var n = 0; n < 50 && roots.length; n++) {
      pass(roots, d); d = 0;
      roots = changed(mo.takeRecords());
      if (!roots.length) { lookNow(); roots = changed(mo.takeRecords()); }
    }
    busy = false;
    if (back) { back = 0; if (S4.words) S4.words.again(); }   /* a part is in the page again: the words written once on it, in the language of where it stands now */
  }
  function pass(roots, only) {
    var one, jobs = [], icons = [], put = function (hit, el) { if (!only || hit.d === only) { (jobs[hit.d.at] = jobs[hit.d.at] || []).push(el); back = back || !one && !only && hit.d.seen.has(el); } };
    var classes = function (el) {
      var c = el.getAttribute('class'), hits = c && cache[c];
      if (!c) return;
      if (!hits) { hits = cache[c] = []; c.split(/\s+/).forEach(function (x) { if (x === 's4-icon') hits.icon = 1; if (byClass.hasOwnProperty(x)) hits.push.apply(hits, byClass[x]); }); }
      if (hits.icon) icons.push(el);
      hits.forEach(function (h) { if (h.all || el.matches(h.sel)) put(h, el); });
    };
    var named = function (el) { attrs.forEach(function (h) { if (el.matches(h.sel)) put(h, el); }); };
    var sel = attrs.map(function (h) { return h.sel; }).join();
    roots.forEach(function (el) {
      one = Array.isArray(el); if (one) el = el[0];
      if (el.nodeType === 1) { classes(el); named(el); }
      if (one || !el.firstElementChild) return;
      /* what Orion drew into markup that was copied after it ran, or came from a server that had run it: drawn again below */
      el.querySelectorAll('[data-s4-own]').forEach(function (n) { if (!owned.has(n)) n.remove(); });
      var skip = el.querySelector('[data-s4-skip]'), each = function (f) { return function (n) { if (!skip || !n.closest('[data-s4-skip]')) f(n); }; };
      el.querySelectorAll('[class*="s4-"]').forEach(each(classes));
      if (sel) el.querySelectorAll(sel).forEach(each(named));
    });
    (only ? [only] : defs).forEach(function (d) {
      if (d.seen) (jobs[d.at] || []).forEach(function (el) { start(d, el); });
      else roots.forEach(function (el) { if (el.nodeType) try { d.init(el); } catch (e) { console.error('S4 ' + d.name, e); } });
    });
    icons.forEach(drawIcon);
  }
  function start(d, el) {
    if (d.seen.has(el)) { resume(el); return; }
    d.seen.add(el);
    try { if (d.init.length > 1) link(el, function (signal) { return d.init(el, signal); }); else d.init(el); } catch (e) { console.error('S4 ' + d.name, e); }
  }
  /* S4.util.live: live holds the elements that reach outside themselves and are in the page; the links stay with the element */
  function link(el, fn) {
    if (!links.has(el)) links.set(el, []);
    links.get(el).push(fn);
    if (!live.has(el)) live.set(el, new AbortController());
    join(el, fn);
  }
  function join(el, fn) { var s = live.get(el).signal, undo = fn(s); if (typeof undo === 'function') s.addEventListener('abort', undo); }
  function resume(el) { if (links.has(el) && !live.has(el)) { live.set(el, new AbortController()); links.get(el).forEach(function (fn) { join(el, fn); }); } }
  function end(el) { var c = live.get(el); live.delete(el); c.abort(); }
  S4.init = function (scope) { run([scope || document]); };
  /* let go now of everything el and what is in it hold outside themselves, as when they leave the page (the observer does it by
     itself): for an app that keeps an element it took out, or empties one inside a shadow root. S4.init(el) picks it up again */
  S4.destroy = function (el) { live.forEach(function (c, x) { if (el.contains(x)) end(x); }); };
  S4.ready = new Promise(function (r) { go = r; });
  /* Orion starts by itself when the page is parsed. A framework that takes over markup a server wrote (hydration) must see it
     as it was written: <html data-s4-start="manual">, then S4.start() once it is done */
  S4.start = function () {
    if (ready) return S4.ready;
    ready = true; observe(); S4.init(document);
    /* the app's stamp (decision 0075): <meta name="orion" content="1.2.0"> says which Orion the markup was written for;
       loading another version's files is a half-done upgrade, so say so (the page checker fails S4: warnings) */
    var stamp = document.querySelector('meta[name="orion"]'), said = stamp && (stamp.getAttribute('content') || '').trim();
    if (said && said !== S4.version) console.warn('S4: this page is stamped Orion ' + said + ' (meta name="orion") but loads Orion ' + S4.version);
    go(S4); return S4.ready;
  };
  function boot() { if (root.getAttribute('data-s4-start') !== 'manual') S4.start(); }
  if (!me.hold) if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot);   /* hold: the module, which starts when it is asked */

  /* ---------- how focus arrived (issues 62, 64) ----------
     data-s4-focus on <html> is "pointer" when the last focus came from a tap or a click and "key" otherwise. A text input
     matches :focus-visible on a click as well, so things you type into read this: a tap shows their quiet state, the
     keyboard shows the full ring. Typing never changes it; only the next focus does. No script, no attribute: the ring. */
  /* The same listeners ship on their own as orion.input.min.js (components/core/input.js, GitHub #12) for apps that load no
     orion.js; whichever runs first installs them (window.__s4input), so a page that loads both never doubles them. */
  /* ---------- how the person is getting around (round 0061) ----------
     data-s4-input on <html>: "key" from the first navigating key press until the next tap or click, "pointer" after one,
     absent before either. A container focused only to hold the place (tabindex="-1", not a control) rings only while it is
     "key" (base.css): WebKit counts a script's focus after a tap as :focus-visible. */
  /* one set of listeners for both (round 0072 won its bytes back here: they were two sets, each with its own pointerdown) */
  var NAV_KEY = /^(Tab|Escape|Enter| |Arrow\w+|Home|End|PageUp|PageDown|F6)$/, lastPointer = -1e9;
  /* an attribute on <html> or el: written only when it changes, removed for no value */
  function put(k, v, el) { el = el || root; if (!v) el.removeAttribute(k); else if (el.getAttribute(k) !== v) el.setAttribute(k, v); }
  /* data-s4-focused: the same word on the element that has the focus and on what it is in, up to three deep (its checkbox, field,
     row: base.css draws the ring's fade by it). Once, when the task is done: a dialog that opens moves the focus three times, and a
     word written between two of them made the browser work out styles again (decision 0138) */
  var focused = [], due;
  function settle() {
    var v = root.getAttribute('data-s4-input'), el = document.activeElement, was = focused, i = due = 0; focused = [];
    if (v && el !== document.body) for (; el && i < 4; i++, el = el.parentElement) if (!i || /s4-/.test(el.className)) { focused.push(el); put('data-s4-focused', v, el); }
    was.forEach(function (e) { if (focused.indexOf(e) < 0) put('data-s4-focused', 0, e); });
  }
  function mark() { due = due || Promise.resolve().then(settle); }
  function ring(v) { put('data-s4-input', v); mark(); }
  if (!window.__s4input) {
    window.__s4input = 1;
    document.addEventListener('keydown', function (e) { if (NAV_KEY.test(e.key) || ((e.metaKey || e.ctrlKey) && e.key.length === 1)) ring('key'); }, true);
    document.addEventListener('pointerdown', function () { lastPointer = Date.now(); ring('pointer'); }, true);
    document.addEventListener('focusin', function (e) { put('data-s4-focus', Date.now() - lastPointer < 800 ? 'pointer' : 'key'); mark(); }, true);
    document.addEventListener('focusout', mark, true);
  }

  /* a modal dialog or panel locks the page behind it (decision 0127, base.css): data-s4-modal on <html> while one is open,
     "page", or "window" in a desktop window (which keeps no scrollbar room). Watched by the open attribute, so a dialog an app
     opens with its own showModal() locks too; not html:has(dialog:modal), which put the whole page under every :has() change
     and restyled about a hundred elements a tap (0126) */
  function modal(list) {
    if (list && !list.some(function (r) { return r.target.localName === 'dialog'; })) return;   /* a <details>: no need to search the page */
    var v = document.querySelector('dialog:modal') ? document.querySelector('body > .s4-app[data-window]') ? 'window' : 'page' : null;
    /* room is kept only for a scrollbar that takes some: a page too short to scroll has none, and keeping it moved the page 5 to 8px
       to the side behind the question (round 157). Asked once, as the first one opens */
    if (v === 'page' && !root.dataset.s4Modal && !document.querySelector('body > .s4-app') && innerWidth <= root.clientWidth) v = 'still';
    if (v !== 'page' || root.dataset.s4Modal !== 'still') put('data-s4-modal', v);
  }
  new MutationObserver(modal).observe(root, { attributes: true, subtree: true, attributeFilter: ['open'] });

  var layoutFns = [], layoutQueued = false;
  function layoutChanged(list) {
    if (list && list.some) list.forEach(function (r) { if (!r.target._s4of && /^(lang|dir)$/.test(r.attributeName)) spoken.add(r.target); });
    if (layoutQueued) return; layoutQueued = true;
    requestAnimationFrame(function () { layoutQueued = false; if (spoken.size) retell(); layoutFns.slice().forEach(function (f) { try { f(); } catch (e) { /* one script's failure never stops the rest */ } }); lookNow(); });
  }
  new MutationObserver(layoutChanged).observe(root, { attributes: true, subtree: true, attributeFilter: ['dir', 'lang', 'data-scale', 'data-density', 'data-headings', 'data-corners', 'data-type-display', 'data-type-text', 'data-type-display-weight'] });
  /* and when a face arrives (issue 200): Safari laid a FAB's label out in a narrower face first, measured it there, and
     kept the measure after Inter came */
  document.fonts.ready.then(layoutChanged); document.fonts.addEventListener('loadingdone', layoutChanged);

  /* ---------- read everything, then write everything (decision 0138) ----------
     S4.util.measure(look): look reads sizes and returns a function that writes. Every look asked for before the next frame runs
     at its start, when the page is still laid out as last drawn, then every write; so many parts cost one layout, not one
     each. Asked for while components are being set up, they run at the end of that pass. The same look asked for twice runs once; one a write asks for runs in the frame after. */
  var looks = [], looking = 0;
  function measure(look) { if (looks.indexOf(look) < 0) looks.push(look); if (!busy) looking = looking || requestAnimationFrame(lookNow); }
  function safe(f) { try { return f && f(); } catch (e) { console.error('S4', e); } }   /* one part's failure never stops the rest */
  function lookNow() { cancelAnimationFrame(looking); looking = 0; var l = looks; looks = []; l.map(safe).forEach(safe); if (looks.length) looking = looking || requestAnimationFrame(lookNow); }
  /* S4.util.placed(el, look, more): what a part draws from el's size (and from the sizes of the elements in more) is worked out
     after the layout that first shows it, whenever a size changes and when something no size shows changes (onLayoutChange).
     One observer for every part of the page: they all look, then they all write, before the frame is painted. */
  var sized = new WeakMap(), sizes = new ResizeObserver(function (list) {
    var l = new Set(); list.forEach(function (e) { sized.get(e.target).forEach(function (f) { l.add(f); }); }); Array.from(l).map(safe).forEach(safe);
  });
  function placed(el, look, more) {
    [el].concat(more || []).forEach(function (e) { if (!sized.has(e)) sized.set(e, new Set()); sized.get(e).add(look); sizes.observe(e); });
    S4.util.onLayoutChange(function () { measure(look); }, el);
  }

  /* S4.util.tracks(box, place, attrs, more): a highlight over what is picked in box (a pill, an ink). place(slide) reads and returns the
     writes. It slides when one of attrs changed and just follows a new size or other content; however much changed, once a frame,
     with every other part of the page (decision 0145: it used to lay the page out for each box). */
  function tracks(box, place, attrs, more) {
    var slide, seen, look = function () { var s = slide; slide = false; seen = true; return place(s); };
    /* before it has ever been placed there is nothing to slide from, and its first size places it (below) */
    new MutationObserver(function (r) { if (seen) { slide = slide || r.some(function (m) { return m.attributeName; }); measure(look); } }).observe(box, { attributes: true, attributeFilter: attrs, childList: true, characterData: true, subtree: true });
    placed(box, look, more);
    return look;
  }

  /* ---------- words and region (decision 0150) ----------
     Every word Orion writes is asked for by its English: var t = S4.util.words(el); t('Sort Ascending'); t('Remove {name}', { name: x });
     t(['{n} Row', '{n} Rows'], { n: 3 }): n is what is counted, unless by says another number chooses the form. The words pack answers in another
     language or in the app's own words (S4.words, components/words); without it the English is the answer. Two meanings of one English word are
     told apart after a ^ ('Open^verb'), which is never shown.
     t.to(node, attribute or '' for its text, English, values) writes one, and writes it again when the language or the words change.
     t.low(name) is a name as it stands inside a sentence, t.form({ one: …, other: … }, n) a noun of the app's own beside a number. S4.util.words(el, fn) runs fn(t) now and
     at each such change, for as long as el is in the page: for a part that draws itself. */
  var voices = new Map(), spoken = new Set(), made = {}, tag = {};   /* spoken: where the language, the direction or the words changed since the last frame */
  /* one step out: the element a part belongs to when it stands elsewhere in the page (S4.util.stand) */
  function outer(p) { return p._s4of || p.parentElement; }
  /* what the nearest element that has the attribute says; never the property, which on a form is its field of that name */
  function near(p, a) { for (var v; p && p.getAttribute && !(v = p.getAttribute(a)); p = outer(p)); return v; }
  /* the text runs from right to left where el stands, by the nearest dir: no style is asked for, so no layout (S4.util.rtl asks the style) */
  function right(el) { return /rtl/i.test(near(el, 'dir')); }
  /* the language of el, as Intl takes it: the nearest lang attribute; undefined (the reader's own) when there is none or it is no language */
  function locale(el) {
    var l = el && el.trim ? el : near(el, 'lang') || root.lang;
    if (!(l in tag)) try { tag[l] = Intl.getCanonicalLocales(l)[0]; } catch (e) { tag[l] = undefined; }
    return tag[l];
  }
  function english(el) { return /^en\b/.test(locale(el) || 'en'); }
  /* new Intl[kind] in the language of el (or a language itself), made once for each set of options. Dates are Gregorian in every language, as the date
     field and the month step through them, unless opts.calendar or the page's own lang (fa-u-ca-persian) asks for another */
  function intl(el, kind, opts) {
    var l = locale(el); if (kind === 'ListFormat' && english(el)) l = 'en-GB'; /* a, b and c: no comma before the and, as Orion writes */
    if (kind[0] === 'D' && !/-ca-/.test(l)) opts = Object.assign({ calendar: 'gregory' }, opts);
    var k = l + kind + JSON.stringify(opts), f = made[k], g;
    if (!f) { f = made[k] = new Intl[kind](l, opts); if (opts && /cur|unit/.test(opts.style)) { g = f.format; Object.defineProperty(f, 'format', { value: function (v) { return piece(l, g(v)); } }); } }
    return f;
  }
  /* a number and what belongs to it (a sign, a currency, a unit) as one piece in text that runs from right to left: the currency whole, to the left of the
     digits, as Arabic, Hebrew, Persian and Urdu have it ("US$ 29,100", never "$US 29,100"), and nothing round it pulled in. Intl's own marks do neither. In
     a language written from left to right it is the text as it was. The mark behind the isolate is for Safari, which looks for no order in a line of figures alone */
  function piece(el, t) {
    if (!RTL.test(locale(el))) return t;
    var first = /^\P{Nd}*[A-Z\p{Sc}]|^\S*[A-Z]\S*$/iu.test(t);   /* a currency that is written before the digits, or a unit that touches them (20°C): that piece runs from left to right */
    return (first ? '\u2066' : '\u2067\u200f') + t.replace(/\u200f/g, '').replace(first ? /\p{Nd}.*/u : /(?<=\s)[A-Z\p{Sc}].*/iu, '\u2068$&\u2069') + '\u2069';
  }
  var RTL = /^(ar|ckb|dv|fa|he|ps|sd|ug|ur|yi)\b/;
  /* a number a person typed, read strictly in the language of el, never coerced (decision 0076): a sign, digits, that language's decimal
     mark, its thousands mark only between whole groups ("1,234.5" is 1234.5 in English, "1.234,5" in German; "1,5" is refused in
     English, not 15), spaces ignored. "abc", "1e3", "12abc" and "" give NaN. marks(el) is [decimal mark, thousands mark, how long a group between two marks is] */
  function marks(el) {
    var p = intl(el, 'NumberFormat').formatToParts(1234567.8), at = function (k) { return p.filter(function (x) { return x.type === k; }).map(function (x) { return x.value; }); };
    return [at('decimal')[0] || '.', at('group')[0] || ',', (at('integer')[1] || '000').length];
  }
  function number(el, text) {
    var m = marks(el), t = S4.util.digits(text == null ? '' : text).replace(/\s/g, '').replace(/\u2212/g, '-');
    if (m[1].trim()) t = t.replace(/x/g, '?').split(m[1]).join('x');
    t = t.split(m[0]).join('.');
    return new RegExp('^[+-]?(\\d{1,3}(x\\d{' + m[2] + '})*x\\d{3}|\\d+)?(\\.\\d*)?$').test(t) && /\d/.test(t) ? +t.replace(/x/g, '') : NaN;
  }
  function form(x, n, l) { return x[intl(l, 'PluralRules').select(n)] || x.other; }
  function words(el, fn) {
    var t = function (en, v) {
      var x = S4.words && S4.words.find(el, en.trim ? en : en[1]) || [en.trim ? en.split('^')[0] : { one: en[0], other: en[1] }, 'en'], w = x[0];
      if (!w.trim) w = form(w, v.by == null ? v.n : v.by, x[1]);
      return v ? w.replace(/\{(\w+)\}/g, function (m, k) {
        var a = v[k]; if (a == null) return m;
        if (a.toFixed) a = intl(el, 'NumberFormat').format(a);
        return RTL.test(x[1]) ? '\u2068' + a + '\u2069' : a;   /* a name in another script keeps its own direction and moves nothing around it */
      }) : w;
    }, say = function () { fn(t); };
    t.to = function (node, a, en, v) {
      var w = t(en, v); if (S4.words) S4.words.worn(node, a, w, function () { t.to(node, a, en, v); });
      if (a) put(a, w, node); else if (node.textContent !== w) node.textContent = w;
    };
    t.form = function (x, n) { return form(x, n, locale(el)); };   /* the app's own noun: { one: 'row', other: 'rows' } and what else its language has */
    t.low = function (x) { return english(el) ? x.toLowerCase() : x; };   /* a name inside a sentence: small letters are an English habit (German nouns keep theirs) */
    t.title = function (x) { return english(el) ? x.replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); }) : x; };   /* Title Case is an English habit too */
    if (fn) link(el, function () { say(); voices.set(say, el); return function () { voices.delete(say); }; });
    return t;
  }
  /* the words of el, or of the page, have changed */
  function speak(el) { spoken.add(el || root); layoutChanged(); }
  /* the parts in what changed say their words again, and only they: a part that stands elsewhere counts where it belongs */
  function retell() {
    var l = spoken; spoken = new Set(); if (S4.words) S4.words.again();
    voices.forEach(function (el, say) { while (el && !l.has(el)) el = outer(el); if (el || l.has(root)) safe(say); });
  }
  /* a part of el that stands elsewhere in the page (a menu, a tip) has the lang and dir it would have had beside el, where those round it are others */
  function wear(node, el) {
    node._s4of = el;
    ['lang', 'dir'].forEach(function (a) {
      var v = near(el, a); put(a, v !== near(node.parentElement, a) && v, node);
    });
  }

  /* ---------- small utilities ---------- */
  var met = new WeakMap(), follows = new WeakMap();
  function native(el, k) { return Object.getOwnPropertyDescriptor(el.constructor.prototype, k); }
  function followed(el) { delete el._s4said; (follows.get(el) || []).forEach(function (f) { f(); }); }
  document.addEventListener('reset', function (e) { setTimeout(function () { [].forEach.call(e.target.elements || [], followed); }); });
  S4.util = {
    emit: function (el, name, detail) { el.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: detail })); },
    rtl: function (el) { return getComputedStyle(el).direction === 'rtl'; },
    /* text put into markup a script writes */
    esc: function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); },
    /* text a person typed, with its digits as computers read them: 0 to 9 for the Arabic, Hindi, Bengali, Myanmar, Thai, full-width ones and every other
       script's (they start at 6 in the scripts of India, at 0 elsewhere; Limbu's, which do neither, stay), no marks of direction. Every field that reads
       a number, a time or a code asks this first (round 156) */
    digits: function (t) { return String(t).replace(/[\u200e\u200f\u061c\u2066-\u2069]/g, '').replace(/(?=[٠-９])(?![᥆-᥏])\p{Nd}/gu, function (c) { c = c.charCodeAt(); return (c >> 8 > 8 && c < 3584 ? c - 6 : c) & 15; }); },
    css: function (name, el) { return getComputedStyle(el || root).getPropertyValue(name).trim(); },
    /* true for anything that brings up a keyboard. Decision 0049: a script never moves focus into one of these;
       only the person does, by tapping it (opening something with a key press is the one exception, see S4.palette) */
    typable: function (el) { return !!el && el.matches && el.matches('input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="range"]), textarea, select, [contenteditable]'); },
    /* Decision 0069: where focus lands when what held it goes away with nothing to give it back to: the main landmark on
       screen, made focusable, never <body> (a ring for the keyboard only, app.css). Returns it, or null with no main. */
    land: function () {
      var m = S4.util.all(document, 'main, [role="main"]').filter(function (x) { return x.getClientRects().length; })[0] || document.querySelector('.s4-view:not([hidden])');
      if (!m) return null;
      if (!m.hasAttribute('tabindex')) m.setAttribute('tabindex', '-1');
      m.focus({ preventScroll: true });
      return m;
    },
    /* Decision 0076: call BEFORE hiding or removing something that may hold focus: moves focus to `to`, else to main
       (land), so it never drops to <body>. Returns true when focus moved. */
    /* what held the focus was taken out of the page: back to the first of list that is on screen, else to main; never when the
       focus is somewhere already */
    back: function (list) {
      var a = document.activeElement; if (a && a !== document.body) return;
      var to = list.filter(function (x) { return x && x.isConnected && x.getClientRects().length && !x.closest('[hidden]'); })[0];
      if (to) to.focus({ preventScroll: true }); else S4.util.land();
    },
    release: function (box, to) {
      var a = document.activeElement;
      if (!box.contains(a)) return;
      if (to && !box.contains(to)) { to.tabIndex = to.tabIndex; to.focus(); }
      if (document.activeElement === a || document.activeElement === document.body) S4.util.land();
    },
    /* Decision 0073: the one way to put text on the clipboard. A promise of true or false that never rejects, with a
       snackbar: opts.done (default "Copied"), opts.fail (default says to copy it by hand), opts.silent for none. 0099:
       opts.items ([a ClipboardItem], from S4.copy.write) is written in place of the text. Nothing else writes to the
       clipboard (check:clipboard and the page checker), and no hidden field is selected. */
    copy: function (text, opts) {
      opts = opts || {};
      var say = function (ok) {
        if (opts.silent || !S4.snackbar) return ok;
        try { S4.snackbar(ok ? (opts.done || words()('Copied')) : (opts.fail || words()('Couldn\u2019t copy. Select the text and copy it yourself.'))); } catch (e) { /* the message is a courtesy */ }
        return ok;
      };
      /* a sandboxed frame throws on access; no clipboard, or one without write or writeText, throws on the call: all "false" */
      var p; try { p = navigator.clipboard[opts.items ? 'write' : 'writeText'](opts.items || String(text)); /*! s4-clipboard-helper */ } catch (e) { p = Promise.reject(e); }
      return Promise.resolve(p).then(function () { return say(true); }, function () { return say(false); });
    },
    /* Decision 0073 (issue 77): measure again when something no ResizeObserver sees changes (dir, language, a type or
       density dial, the theme, a loaded font); fn runs at most once a frame, after layout. */
    onLayoutChange: function (fn, el) {
      var on = function () { layoutFns.push(fn); return function () { layoutFns.splice(layoutFns.indexOf(fn), 1); }; };
      if (el) link(el, on); else on();
    },
    /* labels that change under a moving pill (0112, 0114): copies items' content (no ids) into layers; place(x, y) puts each on its item's box, laid out as the item is */
    inkCopies: function (layers, items) {
      var last, props = 'display flex-direction justify-content justify-items align-items text-align overflow-wrap row-gap column-gap padding-top padding-right padding-bottom padding-left font-family font-size font-weight line-height letter-spacing --s4-icon-size'.split(' ');
      return function (x, y, later) {
        /* every read first, then every write: one layout, not one per item (issue 24). With later it returns the writes, for S4.util.measure */
        var list = items(), h = list.map(function (b) { return '<span>' + b.innerHTML.replace(/ id="[^"]*"/g, '') + '</span>'; }).join('');
        var ats = list.map(function (o) {
          var r = o.getBoundingClientRect(), s = getComputedStyle(o), at = 'position:absolute;left:' + (r.left - x) + 'px;top:' + (r.top - y) + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
          props.forEach(function (p) { var v = s.getPropertyValue(p); if (v) at += ';' + p + ':' + v; });
          return r.width ? at : 'display:none';
        });
        var write = function () {
          if (h != last) layers.forEach(function (l) { l.innerHTML = last = h; });
          ats.forEach(function (at, i) { layers.forEach(function (l) { l.children[i].style.cssText = at; }); });
        };
        return later ? write : write();
      };
    },
    /* a moving window (base.css, issue #34): el slides and changes size by transform alone; returns the span that holds what it shows */
    win: function (el) { el.classList.add('s4-win'); el.innerHTML = '<s4-w1><s4-w2><s4-w3><s4-w4></s4-w4></s4-w3></s4-w2></s4-w1>'; return el.querySelector('s4-w4'); },
    /* the window's box (physical px, read before any write) and the translate of each of its parts (base.css); s is the
       largest side it moves in: its squares are twice that, so an overshoot never shows their edge. The outer square
       reaches only up and back (toward the inline start), where nothing scrolls */
    winAt: function (x, y, w, h, s, rtl) {
      s *= 2;
      var a = s - w, l = rtl ? 0 : a, d = rtl ? -a : a, t = function (n, x, y) { return ';--_w' + n + ':' + x + 'px ' + y + 'px'; };
      return '--_ws:' + s + 'px;--_wh:' + h + 'px;--_wy:' + y + 'px' + t(0, x - l, y + h - s) + t(1, d, 0) + t(2, 0, s - h) + t(3, -d, 0) + t(4, l - x, -y);
    },
    words: words,
    locale: locale,
    outer: outer,
    right: right,
    speak: speak,
    wear: wear,
    intl: intl,
    piece: piece,
    marks: marks,
    number: number,
    measure: measure,
    placed: placed,
    tracks: tracks,
    modal: modal,   /* called by the dialog script with showModal(), so the lock is part of the same style pass */
    live: link,
    /* app only: nothing a website's bundle holds asks for it (scripts/build.mjs) */
    /* observer for as long as signal lasts (one that watches only its own element needs none: it goes with the element) */
    hold: function (observer, signal) { signal.addEventListener('abort', function () { observer.disconnect(); }); return observer; },
    /* end of app only */
    /* a new element with its class; a button never submits a form it happens to stand in */
    el: function (tag, cls) { var e = document.createElement(tag); if (tag === 'button') e.type = 'button'; e.className = cls; return e; },
    /* a node the component made: a copy of the page's markup, or a server's, holds it too, without what made it work, and the
       pass that finds it there takes it out before the component makes its own */
    own: function (node) { node.setAttribute('data-s4-own', ''); owned.add(node); return node; },
    /* a node the component puts elsewhere on the page (its menu, its panel) is there for as long as el is: at the end of the
       body, or where put(node) puts it */
    stand: function (el, node, put) { S4.util.own(node); node._s4of = el; link(el, function () { if (put) put(node); else document.body.appendChild(node); return function () { node.remove(); }; }); words(el, function () { wear(node, el); }); },
    /* a control that draws more than the browser does (a slider's bubble, a date in words) follows its input however it changes:
       fn runs after el.value = x in the app's code (or el[prop] = x: a checkbox's checked) and after the form is reset. What Orion itself writes goes through
       put(el, x): fn does not run for it, and a framework that watches el.value sees a change, as when a person types */
    follow: function (el, fn, prop) {
      if (follows.has(el)) { if (follows.get(el).indexOf(fn) < 0) follows.get(el).push(fn); return; }
      follows.set(el, [fn]);
      (prop ? [prop] : ['value', 'valueAsNumber', 'valueAsDate', 'selectedIndex']).forEach(function (k) {
        var d = Object.getOwnPropertyDescriptor(el, k) || native(el, k);
        if (d && d.set) Object.defineProperty(el, k, { configurable: true, enumerable: true, get: function () { return d.get.call(el); }, set: function (v) { d.set.call(el, v); followed(el); } });
      });
    },
    put: function (el, v) { native(el, 'value').set.call(el, v); },
    /* 3.0: Orion adds no parent around what the page wrote; the page writes it. Without it a part works and looks plainer */
    bare: function (el, needs) { console.warn('S4: ' + (el.id ? '#' + el.id : '.' + el.classList[0]) + ' needs ' + needs + ' (Orion 3.0; upgrade.mjs writes it)'); },
    /* for the older S4.register(name, init(scope)): true the first time an element is met */
    once: function (el, key) { var k = met.get(el); if (!k) met.set(el, k = {}); return !k[key] && (k[key] = true); },
    all: function (scope, sel) { var out = [].slice.call(scope.querySelectorAll ? scope.querySelectorAll(sel) : []); if (scope.matches && scope.matches(sel)) out.unshift(scope); return out; }
  };

  /* ---------- placing ---------- */
  /* place popup next to anchor (menus, tooltips, pickers, anchored questions): below (or above if it doesn't fit), start- or end-aligned, kept inside the viewport */
  S4.position = function (popup, anchor, opts) {
    opts = opts || {};
    popup._s4pin = [anchor, opts];   /* kept attached while anything scrolls (below) */
    var gap = opts.gap != null ? opts.gap : 4, m = 8, a = anchor.getBoundingClientRect(), p = popup.getBoundingClientRect();
    /* a select's list hangs from the whole field, not from the text inside it: its start edge, its width, below its box
       (issue 193: it started 12px in, stuck out past the end) */
    var f = anchor._s4field && anchor._s4field.getBoundingClientRect();   /* text-field.js names the field */
    if (f) a = { left: f.left, right: f.right, top: a.top, bottom: a.bottom };
    var vw = root.clientWidth, vh = root.clientHeight;
    /* kept inside the screen, on whole device pixels: at a fraction the glass's one-pixel edge (0088) was drawn soft across two
       and turned crisp once Emerge let go, a late change (round 141) */
    var d = devicePixelRatio || 1, px = function (v) { return Math.round(v * d) / d + 'px'; };
    var put = function (x, y) { popup.style.left = px(Math.max(m, Math.min(x, vw - m - p.width))); popup.style.top = px(Math.max(m, Math.min(y, vh - m - p.height))); };
    var rtl = S4.util.rtl(anchor.nodeType === 1 ? anchor : root);   /* the anchor may be a plain rectangle (date picker) */
    if (opts.side) {   /* beside the anchor (a submenu): at its inline end, flipped to the other side when there is no room */
      var pad = opts.inset || 0;
      var x = (rtl ? a.left - gap - p.width >= m : a.right + gap + p.width > vw - m) ? a.left - gap - p.width : a.right + gap;
      put(x, a.top - pad);
      return 'top';
    }
    var below = a.bottom + gap + p.height <= vh - m || a.top - gap - p.height < m;
    var top = below ? a.bottom + gap : a.top - gap - p.height;
    /* start and end are inline: in right-to-left the start edge is the right one */
    var end = opts.align === 'end' || (opts.align !== 'start' && (rtl ? a.right - p.width < m : a.left + p.width > vw - m));
    var left = end !== rtl ? a.right - p.width : a.left;
    put(left, top);
    return below ? 'top' : 'bottom';
  };
  /* a floating layer stays attached to its anchor while the page or any scroller scrolls (issue 2026-12-15): placed again once a
     frame; when its anchor has left the screen it gets s4-anchor-out (a menu or a rich tip closes on it; a dialog just follows) */
  var refollow = function () {   /* scroll and resize events come once a frame at most */
    var sees = function (r, c) { return c.top <= r.bottom && c.bottom >= r.top && c.left <= r.right && c.right >= r.left; };
    document.querySelectorAll(':popover-open, dialog[open]').forEach(function (p) {
      var at = p._s4pin, r = at && at[0].getBoundingClientRect(), n = at && at[0].parentElement, ok = r && (!at[0].getClientRects || at[0].getClientRects().length) && sees(r, new DOMRect(0, 0, innerWidth, innerHeight));
      for (; ok && n; n = n.parentElement) ok = getComputedStyle(n).overflow === 'visible' || sees(r, n.getBoundingClientRect());   /* in the screen and in every scroller it sits in */
      if (r) ok ? S4.position(p, at[0], at[1]) : S4.util.emit(p, 's4-anchor-out');
    });
  };
  addEventListener('scroll', refollow, { capture: true, passive: true }); addEventListener('resize', refollow);
  /* Back is heard here first and handed to the open layer (dialog.js): the window calls its listeners in the order they were added in some
     browsers, capture or not, and pages and splits add theirs before dialogs do, so one Back closed a panel and the page under it (0089).
     A menu is no layer: it goes with what it hangs from, once that has left the screen */
  addEventListener('popstate', function (e) { if (S4.util._layer) S4.util._layer(e); setTimeout(refollow, 99); }, true);

  /* ---------- motion ---------- */
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  /* Orion's springs are --s4-motion-spring-*, the --md-sys-motion-spring-* */
  var SPRING_TOKEN = function (n) { return (token('--s4-motion-spring-' + n + '-duration') ? '--s4-motion-spring-' : '--md-sys-motion-spring-') + n; };
  /* a motion token's value, read once: reading a computed style makes the browser style the whole page first, and one click
     did it for every spring (0138). Read again after a theme change, a class, a style or a dial on <html>, a stylesheet that
     comes later, and per energy (motion.css: the one thing that changes a motion token in a region) */
  var tokens = {}, watch = new MutationObserver(forget);
  function forget() { tokens = {}; }
  watch.observe(root, { attributes: true, attributeFilter: ['class', 'style', 'data-motion', 'data-energy'] }); watch.observe(document.head, { childList: true, subtree: true, characterData: true });
  addEventListener('load', forget, true); reduce.addEventListener('change', forget);
  function token(name, el) {
    if (watch.takeRecords().length) forget();
    var e = (el || root).closest('[data-energy]'), k = name + (e ? e.getAttribute('data-energy') : '') + reduce.matches, v = tokens[k];
    if (v == null) { v = S4.util.css(name, el); if (document.readyState === 'complete') tokens[k] = v; }
    return v;
  }
  S4.motion = {
    token: token,
    /* { duration (ms), easing } for a spring name: fast-spatial, spatial, slow-spatial, fast-effects, effects, slow-effects, *-calm */
    spring: function (name) {
      var t = SPRING_TOKEN(name), d = parseFloat(token(t + '-duration')) || 0;
      if (!/effects/.test(name) && S4.motion.reduced()) d = 0;
      return { duration: d, easing: token(t) || 'ease' };
    },
    reduced: function () { return reduce.matches || root.dataset.motion === 'reduced'; },
    /* el.animate with a spring; resolves when done. opts may override fill, delay, direction. */
    animate: function (el, keyframes, name, opts) {
      var s = S4.motion.spring(name), o = { duration: s.duration, easing: s.easing, fill: 'both' };
      for (var k in opts) o[k] = opts[k];
      return el.animate(keyframes, o);
    }
  };

  /* ---------- icons ---------- */
  /* a page on the site icon set (icons-site.js, decision 0068) that asks for an icon outside it loads the full set file
     from the same folder once; the full set replaces the registry and every icon is drawn again */
  var fullIcons;
  /* a page whose policy lets in scripts by a nonce has one on its own script tags: the files Orion fetches carry it too (decision 0151) */
  function load(src, then, fail) { var s = document.createElement('script'), n = document.querySelector('script[nonce]'); if (n) s.nonce = n.nonce; s.src = src; s.onload = then; s.onerror = fail; document.head.appendChild(s); }
  function loadFullIcons(url) {
    if (fullIcons) return; fullIcons = 1;
    var pack = window.S4_ICONS;
    load(url, function () {   /* icons the app added with S4.icon.add stay (issue 109) */
      var r = window.S4_ICONS; if (r && pack && r !== pack) for (var k in pack.icons) if (!(k in r.icons)) r.icons[k] = pack.icons[k];
      pictures = {};
      drawIcons(document);
    }, function () { console.warn('S4: no full icon set at ' + url); });
  }
  /* each picture is parsed once and copied; el._s4icon is the name it shows */
  var pictures = {};
  function drawIcons(scope) { S4.util.all(scope, '.s4-icon[data-icon]').forEach(drawIcon); }
  /* the hinge, the lift and the turn of a chevron that bends (base.css): put on by script, since a page with a strict security policy
     ignores a style="" in markup that a script writes (decision 0151) */
  function arms(el) { var g = el.querySelector('[data-arms]'); if (g) g.getAttribute('data-arms').split(',').forEach(function (v, i) { g.style.setProperty(['--_o', '--_lift', '--_turn'][i], v); }); }
  function drawIcon(el) {
    var reg = window.S4_ICONS, name = el.getAttribute('data-icon'), p = pictures[name], body;
    if (!reg || name == null || el._s4icon === name || !el.classList.contains('s4-icon')) return;
    if (el.getAttribute('data-s4-drawn') === name && el.firstElementChild) { el._s4icon = name; arms(el); return; }   /* drawn in the markup a script wrote (table.js) */
    if (!p) {
      body = reg.icons[name];
      if (!body && reg.full) { loadFullIcons(reg.full); return; }   /* the site icon set lacks it: fetch the whole set once, then draw */
      if (!body) { console.warn('S4: unknown icon "' + name + '"'); return; }
      p = document.createElement('template'); p.innerHTML = '<svg viewBox="' + reg.viewBox + '" aria-hidden="true" focusable="false">' + body + '</svg>'; p = pictures[name] = p.content.firstChild; arms(p);
    }
    el.replaceChildren(p.cloneNode(true)); el._s4icon = name;
    if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-hidden')) el.setAttribute('aria-hidden', 'true');
  }
  S4.icon = {
    /* a drawn icon that changes cross-fades to the new one (decision 0093, S4.transition.swap); a chevron bends instead (--s4-bend) */
    set: function (el, name) { var r = window.S4_ICONS; if (S4.transition && r && r.icons[name] && el._s4icon && el._s4icon !== name) return S4.transition.swap(el, name); el.setAttribute('data-icon', name); drawIcons(el); },
    /* switch the whole page to another built-in set: S4.icon.use('phosphor-duotone', { save: 'app-key' }); S4.icon.use() returns the active set */
    use: function (id, opts) {
      var reg = window.S4_ICONS; if (!reg) return;
      if (!id) return reg.set;
      var s = reg.sets && reg.sets[id]; if (!s) { console.warn('S4: unknown icon set "' + id + '"'); return reg.set; }
      reg.set = id; reg.viewBox = s.viewBox; reg.icons = s.icons; reg.credit = s.credit;
      pictures = {}; S4.util.all(document, '.s4-icon').forEach(function (el) { delete el._s4icon; });
      drawIcons(document);
      if (opts && opts.save) { try { localStorage.setItem(opts.save, id); } catch (e) {} }
      S4.util.emit(document, 's4-icon-set', { set: id });
      return id;
    },
    restore: function (key) { try { S4.icon.use(localStorage.getItem(key)); } catch (e) {} },
    sets: function () { var r = window.S4_ICONS || {}; return Object.keys(r.sets || {}).map(function (k) { return { id: k, label: r.sets[k].label }; }); },
    add: function (map) { window.S4_ICONS = window.S4_ICONS || { viewBox: '0 0 24 24', icons: {} }; for (var k in map) window.S4_ICONS.icons[k] = map[k]; pictures = {}; drawIcons(document); },
    names: function () { return Object.keys((window.S4_ICONS || {}).icons || {}); }
  };

  /* ---------- theme ----------
     S4.theme({ seed: '#0b57d0', variant: 'vibrant', surfaces: 'neutral'|'tinted', mode: 'system'|'light'|'dark', contrast: 0|0.5|1, save: 'app-key' })
     plus the brand dials (corners, gray, page, display, text, displayWeight, energy, scale, headings), density and the app
     defaults (buttons, cards, lists, rail): S4.theme.keys names the attribute each writes, S4.theme.dials the values.
     Monochrome (no seed) uses the roles already in tokens.css. A seed generates every role with Material Color
     Utilities (m3color.js, loaded on demand) for light and dark, written in the same zero-specificity blocks as
     tokens.css, so device dark mode and high contrast keep working. */
  /* Decision 0045: Orion takes any color as its accent (S4.theme({ seed: '#0b57d0' }) or a named one from
     S4.theme.accents, e.g. 'blue'); 'mono' (black and white) is one choice among them, not the rule. */
  var state = { seed: null, variant: 'auto', mode: 'system', contrast: 0, surfaces: 'neutral' };
  /* m3color.js sits next to orion.js (skill assets) or in components/assets/ (repo); <script data-m3color="..."> overrides. */
  var m3src = (me.dataset || {}).m3color ||
    (scriptSrc.indexOf('/components/') >= 0 ? scriptSrc.slice(0, scriptSrc.indexOf('/components/')) + '/components/assets/m3color.js'
                                           : scriptSrc.replace(/[^/]*$/, '') + 'm3color.js');
  /* one request however many calls arrive before it loads (issue 107: two theme calls fetched it twice) */
  var colorWaiting = null;
  function loadColor(cb) {
    if (window.M3Color) return cb();
    if (colorWaiting) return colorWaiting.push(cb);
    colorWaiting = [cb];
    load(m3src, function () { var w = colorWaiting; colorWaiting = null; w.forEach(function (f) { f(); }); },
      function () { colorWaiting = null; console.error('S4: could not load ' + m3src + ' (see data-m3color)'); });
  }
  /* the color engine's other half, what it writes to the page, ships inside m3color.js, which loads only when a color is asked for: its source
     is components/core/color-kit.js (rounds 0071 and 158, so the core runtime stays small) */
  function K() { return window.S4ColorKit; }
  /* Brand files (decision 0063): a page linking the CSS scripts/brand.mjs wrote paints its brand on the first frame; it
     names its schemes in --s4-brand ("seed/variant/surfaces"), and a matching seed generates nothing. Medium contrast
     (0.5) is not in the file and is generated. */
  function brandFile() {
    if (!state.seed || (state.contrast > 0 && state.contrast < 1)) return false;
    var names = S4.util.css('--s4-brand').replace(/["']/g, '').toLowerCase().split(/\s+/);
    var asked = state.variantSet && state.variant !== 'auto' ? state.variant : 'auto';
    return names.indexOf(String(state.seed).toLowerCase() + '/' + asked + '/' + (state.surfaces === 'tinted' ? 'tinted' : 'neutral')) >= 0;
  }
  /* Visitor-picked colors (decision 0063): with a save key, the generated scheme is kept under key + ':color', and the
     head snippet in the skill puts it back before the first paint (a color the visitor picked cannot be in a brand file). */
  function cacheColor(css) {
    if (!S4.theme.key) return;
    try { if (css) localStorage.setItem(S4.theme.key + ':color', css); else localStorage.removeItem(S4.theme.key + ':color'); } catch (e) {}
  }
  function writeColor() {
    /* the <style> a page's head put there before the first paint has done its work; so has the sheet it made (S4_PAINTED), which the engine writes on */
    var id = 's4-dynamic-color', el = document.getElementById(id), done = function (css) { if (el) el.remove(); if (K()) K().sheet(id, css); else if (window.S4_PAINTED) window.S4_PAINTED.replaceSync(''); cacheColor(css); writeScoped(); metaThemeColor(); S4.util.emit(document, 's4-theme', S4.theme()); };
    if (!state.seed || brandFile()) return done('');
    if (!window.M3Color) return loadColor(writeColor);   /* asked again once it is there: another color, or none, may have been picked meanwhile */
    done(K().page().pageCss(state, state.contrast));
  }
  /* Scoped accents (issue 52): data-accent="blue | #0b57d0" on any element (optional data-accent-variant and
     data-surfaces="tinted"), or S4.theme({ seed, variant, surfaces }, element). Each distinct scheme is written once,
     keyed by data-s4-accent-id; contrast follows the page. */
  function writeScoped() {
    var nodes = S4.util.all(document, '[data-accent]:not(html)');
    if (nodes.length || K()) loadColor(function () { K().scoped(nodes, state.contrast); });
  }
  function metaThemeColor() {
    requestAnimationFrame(function () {
      var m = document.querySelector('meta[name="theme-color"]:not([media])');
      if (!m) { m = document.head.appendChild(document.createElement('meta')); m.name = 'theme-color'; }
      m.content = S4.util.css('background-color', document.body);   /* the page's own tone (0143) */
    });
  }
  var FACES = 'serif|rounded|mono|system|geometric|humanist';
  function face(v) { return !v || FACES.split('|').indexOf(v) >= 0; }   /* one Orion names, or none */
  var TYPE = 'inter|' + FACES + '|custom';   /* a typeface: a preset name, or any font-family ("custom") */
  /* [its key in S4.theme, its values, the one that is there without it when that is not the first, its attribute when it is not data- and the key, the property a typeface of one's own goes in] */
  var BRAND = [
    ['corners', 'round|soft|firm'],
    ['gray', 'pure|warm|cool'],
    ['page', 'plain|soft', null],   /* no value: an app is soft, a website plain (brand.css, 0143) */
    ['display', TYPE, , 'type-display', 'brand'],
    ['text', TYPE, , 'type-text', 'plain'],
    ['displayWeight', 'semibold|regular|medium', , 'type-display-weight'],   /* regular, medium: for a display face lighter than Inter (decision 0060) */
    ['energy', 'calm|standard|lively', 'standard'],   /* motion energy: calm, standard, lively (motion.css, motion.js) */
    ['scale', 'default|compact|large'],   /* type and spacing together: compact, default, large (scale.css, decision 0066) */
    ['headings', 'default|tight|editorial'],   /* heading style: default, tight, editorial (brand.css, decision 0066) */
    /* issue 108: every dial S4.theme.dials lists is a key of S4.theme (decision 0076 (6)); density and the app defaults were
       only attributes, so S4.theme({ density: 'roomy' }) did nothing and said nothing */
    ['density', 'comfortable|compact|auto|roomy'],   /* comfortable, compact, auto, roomy (density.css; roomy for content sites) */
    ['buttons', 'filled|tonal'],   /* app defaults (defaults.css, decision 0056): the unmarked variant */
    ['cards', 'filled|elevated', 'elevated'],
    ['lists', 'plain|segmented'],
    ['rail', 'auto|expanded|collapsed'],
    ['scrollbar', 'orion|system']   /* system: the browser's own scrollbars in a region (decision 0134) */
  ].map(function (d) { var v = d[1].split('|'); return { key: d[0], attr: 'data-' + (d[3] || d[0]), base: d[2] === undefined ? v[0] : d[2], prop: d[4] && '--md-ref-typeface-' + d[4], v: v }; });
  /* Dial values (decision 0067): each dial takes a short list of values; S4.theme warns on any other and writes nothing;
     the same list audits markup (S4.theme.audit, the page checker). A typeface may be any font-family ("custom"). */
  var COLOR = ['mode', 'seed', 'variant', 'surfaces'];
  var DIALS = {
    'data-theme': ['light', 'dark', 'system'],
    'data-contrast': ['standard', 'medium', 'high'],
    'data-surfaces': ['neutral', 'tinted'],
    'data-accent-variant': ['auto', 'tonal', 'vibrant', 'fidelity', 'expressive', 'content', 'neutral', 'monochrome', 'rainbow', 'fruit-salad']
  };
  BRAND.forEach(function (d) { DIALS[d.attr] = d.v; });   /* and each brand dial's values, in the same order */
  function sayList(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1]; }
  function dialMsg(attr, v) {
    var ok = DIALS[attr];
    if (!ok || v == null || v === '' || ok.indexOf(v) >= 0) return null;
    return 'S4: ' + attr + '="' + v + '" is not a value of that dial; use ' + sayList(ok) + '.';
  }
  var warned = {};
  function warnOnce(msg) { if (!warned[msg]) { warned[msg] = 1; console.warn(msg); } }
  function ownPage(n) { return n.matches('.s4-subpage, [data-title]'); }   /* data-page on a page is its id, not the dial */
  /* false, with a warning, for a value that is not on the dial's list: the caller leaves the attribute alone */
  function dialOk(attr, key, v) {
    if (v == null || v === '' || v === false) return true;
    var ok = DIALS[attr]; if (!ok || ok.indexOf(String(v)) >= 0) return true;
    warnOnce('S4: theme ' + key + ' "' + v + '" ignored (not written); use ' + sayList(ok) + '.');
    return false;
  }
  /* roomy density is for content sites only (decision 0056): on an app (an .s4-app in the page, or a body that is not
     body.s4-site) S4.theme({ density: 'roomy' }) warns and writes nothing (round 0068, issue 164). Before <body> exists
     nothing can tell, so it is taken. */
  function onSite(el) {
    var b = document.body;
    return !b || !(el ? el.closest('.s4-app') : document.querySelector('.s4-app')) && b.matches('.s4-site');
  }
  /* a typeface dial also takes a font-family value, so it is never checked as a preset */
  function brandOk(d, v, el) {
    if (d.key === 'density' && v === 'roomy' && !onSite(el)) { warnOnce('S4: theme density "roomy" ignored (not written); roomy is for body.s4-site.'); return false; }
    return d.prop ? true : dialOk(d.attr, d.key, v);
  }
  /* save (decisions 0067, 0081): a storage key ('app-theme'), true (keep saving under the key in use) or false or null
     (this change is not saved). Anything else (save: 'yes', save: 1) warns and the change is not saved (issue 164). */
  function saveOk(v) {
    if (v == null || typeof v === 'boolean' || (/^[a-z][\w.:-]*$/i.test(v) && !/^(yes|no|true|false|on|off)$/i.test(v))) return true;
    warnOnce('S4: theme save "' + v + '" ignored (not saved); use a storage key, true or false.');
    return false;
  }
  /* S4.theme never fails silently (issue 108): a seed that is not a color, a surfaces value off its list and a key S4.theme
     does not know each warn, say what is expected, and change nothing. A seed is #rrggbb or a name in S4.theme.accents;
     null, '' or 'mono' goes back to monochrome. */
  var HEX = /^#[0-9a-f]{6}$/i;
  function seedOk(v) {
    if (v == null || v === '' || v === false) return true;
    if (typeof v === 'string' && (HEX.test(v) || S4.theme.accents[v.toLowerCase()])) return true;
    warnOnce('S4: theme seed "' + v + '" ignored (not written); use a color as #rrggbb or an accent name: ' + sayList(Object.keys(S4.theme.accents)) + '.');
    return false;
  }
  var HINT = { accent: 'seed', color: 'seed', theme: 'mode', icons: 'S4.icon.use(…)', iconSet: 'S4.icon.use(…)', font: 'display or text', typeface: 'display or text', shape: 'corners', motion: 'energy' };
  function keysOk(opts, el) {
    var known = COLOR.concat(BRAND.map(function (d) { return d.key; }));
    Object.keys(opts).forEach(function (k) {
      if (!el && (k === 'contrast' || k === 'save')) return;
      if (known.indexOf(k) >= 0) return;
      warnOnce(el && (k === 'contrast' || k === 'save')
        ? 'S4: theme ' + k + ' is page-wide; call S4.theme({ ' + k + ': … }) without an element (ignored).'
        : 'S4: theme key "' + k + '" ignored; ' + (HINT[k] ? 'use ' + HINT[k] + ' instead. ' : '') + 'S4.theme takes ' + sayList(known.concat(el ? [] : ['contrast', 'save'])) + '.');
      delete opts[k];
    });
    if ('seed' in opts && !seedOk(opts.seed)) delete opts.seed;
    [['mode', 'data-theme'], ['variant', 'data-accent-variant'], ['surfaces', 'data-surfaces']].forEach(function (p) { if (p[0] in opts && !dialOk(p[1], p[0], opts[p[0]])) delete opts[p[0]]; });
    return opts;
  }
  var DIAL = Object.keys(DIALS), ANY = '[' + DIAL.join('],[') + ']';
  function auditOne(n) { return DIAL.map(function (a) { return n.hasAttribute(a) && !(a === 'data-page' && ownPage(n)) && dialMsg(a, n.getAttribute(a)); }).filter(Boolean); }
  function auditDials(scope) {
    var out = new Set(); (scope || document).querySelectorAll(ANY).forEach(function (n) { auditOne(n).forEach(function (m) { out.add(m); }); });
    return Array.from(out);
  }
  /* S4.theme(opts, element): the same dials on one container (issue 52). Nothing is saved; the attributes are the state.
     A key set to null or '' removes the attribute (the container follows the page again); a default value ('round',
     'pure', 'inter', mode 'light') is written, so the container goes back to stock Orion inside a branded page. */
  function themeElement(el, opts) {
    var attr = function (name, v) { put(name, v !== 'system' && v, el); };
    if (opts) {
      opts = keysOk(Object.assign({}, opts), el);
      COLOR.forEach(function (k) { if (k in opts) attr(S4.theme.keys[k], k === 'surfaces' && opts[k] !== 'tinted' ? null : opts[k]); });
      BRAND.forEach(function (d) {
        if (!(d.key in opts)) return;
        var v = opts[d.key];
        if (!brandOk(d, v, el)) return;
        if (!d.prop || v === d.base || face(v)) { attr(d.attr, v); if (d.prop) el.style.removeProperty(d.prop); return; }
        attr(d.attr, 'custom'); el.style.setProperty(d.prop, v);
      });
      if ('seed' in opts || 'variant' in opts || 'surfaces' in opts) writeScoped();
      S4.util.emit(el, 's4-theme', themeElement(el));
    }
    var o = {};
    COLOR.forEach(function (k) { o[k] = el.getAttribute(S4.theme.keys[k]) || null; });
    BRAND.forEach(function (d) { var v = el.getAttribute(d.attr); o[d.key] = v === 'custom' ? el.style.getPropertyValue(d.prop).trim() : v; });
    return o;
  }
  S4.theme = function (opts, el) {
    if (el && el !== root) return themeElement(el, opts);
    if (!opts) { var o = { seed: state.seed, variant: state.variantSet ? state.variant : 'auto', mode: state.mode, contrast: state.contrast, surfaces: state.surfaces }; BRAND.forEach(function (d) { o[d.key] = state[d.key] || d.base || (onSite() ? 'plain' : 'soft'); }); return o; }
    var colorChanged = false;
    opts = keysOk(Object.assign({}, opts));   /* a value off the dial's list, a seed that is no color and an unknown key are dropped, with a warning, never written (decisions 0067, 0076; issue 108) */
    /* the dial's own words (S4.theme.dials) are accepted too (decision 0076) */
    var cw = DIALS['data-contrast'].indexOf(opts.contrast); if (cw >= 0) opts.contrast = cw / 2;
    if (opts.contrast !== '' && opts.contrast != null && !(+opts.contrast >= 0 && +opts.contrast <= 1)) { warnOnce('S4: theme contrast "' + opts.contrast + '" ignored (not written); use standard, medium or high.'); delete opts.contrast; }
    BRAND.forEach(function (d) { if (d.key in opts && !brandOk(d, opts[d.key])) delete opts[d.key]; });
    var saveBad = 'save' in opts && !saveOk(opts.save);
    if ('seed' in opts) {
      var seed = opts.seed && S4.theme.accents[String(opts.seed).toLowerCase()] || opts.seed;
      state.seed = seed && String(seed).toLowerCase() !== '#000000' ? seed : null; colorChanged = true;
    }
    if (opts.variant) { state.variant = opts.variant; state.variantSet = opts.variant !== 'auto'; colorChanged = true; }
    if (opts.surfaces) { state.surfaces = opts.surfaces === 'tinted' ? 'tinted' : 'neutral'; colorChanged = true; }
    if (opts.mode) { state.mode = opts.mode; put('data-theme', opts.mode !== 'system' && opts.mode); }
    if ('contrast' in opts) {
      state.contrast = +opts.contrast || 0; colorChanged = true;
      put('data-contrast', DIALS['data-contrast'][state.contrast >= 1 ? 2 : state.contrast >= .5 ? 1 : 0]);
    }
    /* Brand dials (decision 0055): corners, gray temperature, page tone and typefaces are attributes on <html>
       (base/brand.css, base/gray.css). A typeface is a preset name (serif, rounded, mono, system) or a font-family
       value; null or 'inter' / 'round' / 'pure' goes back to the default. */
    BRAND.forEach(function (d) {
      if (!(d.key in opts)) return;
      var v = opts[d.key]; if (v === d.base || !v) v = null;
      state[d.key] = v;
      if (!d.prop) return put(d.attr, v);
      var preset = face(v);
      put(d.attr, v && (preset ? v : 'custom'));
      if (preset) root.style.removeProperty(d.prop); else root.style.setProperty(d.prop, v);
    });
    if (colorChanged) { writeColor(); writeScoped(); } else { metaThemeColor(); S4.util.emit(document, 's4-theme', S4.theme()); }
    var key = saveBad || opts.save === false || opts.save === null ? null : typeof opts.save === 'string' ? opts.save : S4.theme.key;
    if (key) { S4.theme.key = key; save(key); }
    return S4.theme();
  };
  /* the dials written in the page's own markup (<html data-energy="calm">) are the starting state, so a saved theme
     and S4.theme() report them instead of the default */
  BRAND.forEach(function (d) {
    var v = root.getAttribute(d.attr); if (!v || v === d.base) return;
    state[d.key] = v === 'custom' && d.prop ? (root.style.getPropertyValue(d.prop).trim() || null) : v;
  });
  S4.theme.dials = DIALS;
  /* which attribute each S4.theme key writes (issue 108): every dial in S4.theme.dials has a key, and only these keys exist */
  S4.theme.keys = { mode: 'data-theme', contrast: 'data-contrast', surfaces: 'data-surfaces', variant: 'data-accent-variant', seed: 'data-accent' };
  BRAND.forEach(function (d) { S4.theme.keys[d.key] = d.attr; });
  S4.theme.audit = auditDials;   /* the dial attributes in the page whose value is not on the list, as messages (the page checker fails them) */
  S4.register('dial-values', ANY, function (el) { auditOne(el).forEach(warnOnce); });
  new MutationObserver(function (list) {
    list.forEach(function (m) { if (m.attributeName === 'data-page' && ownPage(m.target)) return; var msg = dialMsg(m.attributeName, m.target.getAttribute(m.attributeName)); if (msg) warnOnce(msg); });
  }).observe(root, { attributes: true, subtree: true, attributeFilter: Object.keys(DIALS) });
  S4.theme.accents = { mono: '#000000', blue: '#0b57d0', indigo: '#4f46e5', violet: '#7c3aed', pink: '#c2185b', red: '#c62828', orange: '#d9480f', amber: '#b26a00', green: '#2e7d32', teal: '#00796b' };
  /* Apply a saved theme (or the defaults on a first visit) and keep saving changes under key. Returns true if one was saved. */
  /* opts.only (decision 0060): the keys the visitor owns, e.g. { only: ['mode'] }. Only those are read
     from the saved theme and only those are saved; every other key comes from defaults on every visit, so a branded app
     keeps its fixed brand (and never writes it into a key other pages share) while the visitor's light or dark choice
     is remembered. Dials written on <html> in markup are already the starting state, so defaults need not repeat them. */
  S4.theme.restore = function (key, defaults, opts) {
    var saved = read(key), only = opts && opts.only ? [].concat(opts.only) : null;
    S4.theme.key = key; S4.theme.only = only;
    var o = Object.assign({}, only ? defaults : saved || defaults);
    if (only && saved) only.forEach(function (n) { if (n in saved) o[n] = saved[n]; });
    S4.theme(o);
    return !!saved;
  };
  function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
  function save(key) {
    var t = S4.theme(), only = S4.theme.only;
    if (only) { var o = read(key) || {}; only.forEach(function (n) { o[n] = t[n]; }); t = o; }   /* other keys in a shared save stay as they were */
    try { localStorage.setItem(key, JSON.stringify(t)); } catch (e) {}
  }
  /* the variant a seed gets when none is named (see AUTO_VARIANT); needs m3color.js, so it answers null until that has loaded (it said 'vibrant', right or wrong, until round 159) */
  S4.theme.variantFor = function (seed) {
    return window.M3Color && seed ? K().page().variantFor(seed) : null;
  };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', metaThemeColor);
  /* One event for every control (decision 0151): s4-change, whose detail.value is what the control holds now. The browser's own
     controls say it here, on their .s4- element, when they say change; a field that reads its value another way (a number, a time, a
     date) leaves how in _s4tell, or 0 when it says it by itself. Such a field writes what was typed again in its own form as the change
     comes (1200 becomes 1,200), and a browser may send another change for that, so a value it has said is not said twice until the app
     writes one (followed). A row's checkbox does not: its table says what is picked. */
  document.addEventListener('change', function (e) {
    var i = e.target, l = i.closest('.s4-checkbox, .s4-radio, .s4-switch, .s4-text-field'), tell = l && l._s4tell, d;
    if (l && tell !== 0 && !i.closest('[data-check]')) {
      d = tell ? tell() : { value: i.type === 'checkbox' ? i.checked : i.type === 'select-multiple' ? S4.util.all(i, 'option:checked').map(function (o) { return o.value; }) : i.value };
      if (!tell || d.value !== i._s4said) { i._s4said = d.value; S4.util.emit(l, 's4-change', d); }
    }
    /* 0100: data-s4-moving keeps a switch knob the on size and color until its travel ends */
    l = i.closest('.s4-switch');
    /* by the clock, not finished promises (WebKit settles them late, issue 210); the knob turns to its off look as the spring's tail starts */
    if (l) { l.dataset.s4Moving = ''; clearTimeout(l._m); l._m = setTimeout(function () { delete l.dataset.s4Moving; }, S4.motion.spring('ink').duration * .7); }
  });
  /* declarative scoped accents: data-accent on any element added to the page, and (decision 0060) a data-accent,
     data-accent-variant or data-surfaces changed later with setAttribute, so a region's color follows its markup */
  S4.register('scoped-accent', '[data-accent]:not(html)', function () { scopedLater(); });
  var scopedQueued = false;
  function scopedLater() { if (!scopedQueued) { scopedQueued = true; Promise.resolve().then(function () { scopedQueued = false; writeScoped(); }); } }
  new MutationObserver(function (list) {
    var hit = false;
    list.forEach(function (m) {
      if (m.target === root) return;
      hit = true;
      if (!m.target.hasAttribute('data-accent')) m.target.removeAttribute('data-s4-accent-id');
    });
    if (hit) scopedLater();
  }).observe(root, { attributes: true, subtree: true, attributeFilter: ['data-accent', 'data-accent-variant', 'data-surfaces'] });
})();
