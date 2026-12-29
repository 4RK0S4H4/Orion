/* Words and languages (decision 0150, the words pack): replace any word Orion writes, for the page, for a language or for a part of the page.
   Every component asks S4.util.words for its words by their English (core.js); without this pack the answer is that English, with
   dates, numbers and sorting in the page's language all the same.
     S4.words({ 'Clear All': 'Start Over' })                       the app's own word, in every language
     S4.words('de', { 'Clear All': 'Alle löschen', '{n} Rows': { one: '{n} Zeile', other: '{n} Zeilen' } })
     S4.words(element, [language,] { … })                          only inside element
   A counted word is an object of the forms its language has (Intl.PluralRules: one, two, few, many, other, zero). A language file
   (orion.words.de.min.js) is S4.words('de', { … }, true): what the app says for that language always wins over it.
   The nearest region answers first, then the page, then the language file, then English; de-AT is asked before de.
   Words, and what was counted, dated and sorted with them, change on a live page when lang changes or S4.words is called again. */
(function () {
  var S4 = window.S4, root = document.documentElement; if (!S4 || S4.words) return;
  var said = new WeakMap(), any, files = {}, worn = new WeakMap(), refs = [], started;
  S4.ready.then(function () { started = 1; });
  S4.words = function () {
    var a = [].slice.call(arguments), el = a[0].nodeType ? a.shift() : root, l = a[0].trim ? S4.util.locale(a.shift()) : '*', to = a[1] ? files : said.get(el) || {};
    if (!a[1]) { said.set(el, to); any = 1; }
    to[l] = Object.assign(to[l] || {}, a[0]);
    if (started) S4.util.speak(el);
  };
  /* what core asks: [the word or its forms, the language it is in]; nothing: English */
  S4.words.find = function (el, k) {
    var l = S4.util.locale(el), tags = [], w, t = l; for (; t; t = t.replace(/-?[^-]+$/, '')) tags.push(t); tags.push('*');   /* zh-Hant-TW, zh-Hant, zh */
    var look = function (map) { return map && tags.some(function (x) { var v = map[x] && map[x][k]; if (v != null) { if (x === '*') x = l; w = [v, x]; } return w; }); };
    for (var p = any && el; p && !look(said.get(p));) p = S4.util.outer(p);
    if (!w && !look(said.get(root))) look(files);
    return w;
  };
  /* a word written once on a node (t.to): written again when the words change, unless the app has written its own there since */
  S4.words.worn = function (node, a, w, again) {
    var o = worn.get(node); if (!o) { worn.set(node, o = {}); if (refs.push(new WeakRef(node)) % 1e3 === 0) refs = refs.filter(function (r) { return r.deref(); }); }
    o[a] = [w, again];
  };
  /* every node that has one and is still held by someone, in the page or out of it for now; core.js asks again when a part comes back */
  S4.words.again = function () { refs = refs.filter(function (r) { var n = r.deref(), o = n && worn.get(n); for (var a in o) if ((a ? n.getAttribute(a) : n.textContent) === o[a][0]) o[a][1](); return n; }); };
})();
