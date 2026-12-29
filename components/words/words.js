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
  var said = new Map(), files = {}, worn = new WeakMap(), started;
  S4.ready.then(function () { started = 1; });
  S4.words = function () {
    var a = [].slice.call(arguments), el = a[0].nodeType ? a.shift() : root, l = a[0].trim ? S4.util.locale(a.shift()) : '*', to = a[1] ? files : said.get(el) || {};
    if (!a[1]) said.set(el, to);
    to[l] = Object.assign(to[l] || {}, a[0]);
    if (started) S4.util.speak();
  };
  /* what core asks: [the word or its forms, the language it is in, whether what is put into it needs its own direction]; nothing: English */
  S4.words.find = function (el, k) {
    var l = S4.util.locale(el), tags = [l, l && l.split('-')[0], '*'], w;
    var look = function (map) { return map && tags.some(function (x) { var v = map[x] && map[x][k]; if (v != null) { if (x === '*') x = l; w = [v, x, /^(ar|fa|he|ur)\b/.test(x)]; } return w; }); };
    for (var p = said.size && el; p && !look(said.get(p));) p = S4.util.outer(p);
    if (!w && !look(said.get(root))) look(files);
    return w;
  };
  /* a word written once on a node (t.to): written again when the words change, unless the app has written its own there since */
  S4.words.worn = function (node, a, w, again) { var o = worn.get(node) || {}; worn.set(node, o); o[a] = [w, again]; };
  S4.words.again = function () {
    document.querySelectorAll('*').forEach(function (n) { var o = worn.get(n); for (var a in o) if ((a ? n.getAttribute(a) : n.textContent) === o[a][0]) o[a][1](); });
  };
})();
