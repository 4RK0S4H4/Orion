/* What Orion says (decision 0150): reads a component script and answers two questions about every string in it.
     asked   the words it asks for: W('Sort Ascending'), W(['{n} Row', '{n} Rows'], { n: 3 }), W.to(node, 'aria-label', 'Close'), and what
             stands behind the mark, "/" + "* words *" + "/" 'Charcoal' (a string, a list or a table of them) when a script keeps its words apart
     loud    words written where a person sees, hears or hovers them, or that read like words anywhere else, without being asked for
   What it can't know: one small word kept in a variable and shown from there (var noun = 'items').
   The words function is always called W (W, this.W, self.W, or S4.util.words(el)(…) on the spot): that is how it is known here.
   It also holds the rules a language file keeps (faultsIn), what the build writes to components/words/en.json (reference), and the
   made-up language of the tests (pseudo). Used by scripts/build.mjs and scripts/check-language.mjs. No dependencies. */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { tokens } from './mangle.mjs';

const MARK = /\/\* words \*\//g;
const HEX = /^#[0-9a-f]{3,8}$/i;
const LETTER = /\p{L}/u;
/* the text of a string literal */
const read = (t) => t.slice(1, -1).replace(/\\(?:u\{([0-9a-f]+)\}|u([0-9a-f]{4})|x([0-9a-f]{2})|([\s\S]))/gi, (m, a, b, c, d) => (a || b || c ? String.fromCodePoint(parseInt(a || b || c, 16)) : { n: '\n', t: '\t', r: '\r', 0: '\0', b: '\b', f: '\f', v: '\v', '\n': '' }[d] ?? d));
export const slots = (t) => [...new Set([...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))];
const bare = (key) => key.split('^')[0];
/* '{n}' and '{n} / {limit}' and '↵' hold no word: a language may set them its own way and need not */
export const wordless = (key) => !LETTER.test(bare(key).replace(/\{\w+\}/g, ''));

/* ---------- where a string is shown, titled or announced ---------- */
const SHOWN = { attr: /^(aria-(label|description|roledescription|valuetext|placeholder)|title|placeholder|alt|data-(tooltip|msg-[\w-]+|label[\w-]*|placeholder|noun|empty[\w-]*))$/,
  prop: /^(textContent|innerText|title|placeholder|alt|ariaLabel|ariaDescription|ariaRoleDescription|ariaValueText|ariaPlaceholder|tooltip|msg[A-Z]\w*|label)$/,
  html: /^(innerHTML|outerHTML)$/,
  call: /^(esc|say|announce|snackbar|setCustomValidity|createTextNode|alert|confirm|prompt|Option|roll|append|prepend|replaceChildren|insertAdjacentText)$/,
  key: /^(label|title|text|message|action|tooltip|placeholder|description|hint|paletteLabel|group|keywords|name)$/ };
/* what no person reads: a message for whoever builds the app */
const DEVELOPER = /^(warn|error|info|log|debug|trace|assert|warnOnce|bare|Error|TypeError|RangeError|SyntaxError)$/;
/* a call that takes a selector, a name of the platform or a part of one, never words */
const PLATFORM = /^(querySelector|querySelectorAll|matches|closest|matchMedia|intl|getModifierState|addEventListener|removeEventListener|getPropertyValue|setProperty|createElement|register|all|under|\$|supports)$/;
const KEYNAME = /^(Arrow(Up|Down|Left|Right)|Page(Up|Down)|Home|End|Enter|Escape|Tab|Delete|Backspace|ContextMenu|CapsLock|Alt|Shift|Control|Meta|Process|Dead)$/;
const TAGS = 'a|button|input|select|textarea|label|summary|dialog|section|fieldset|form|main|nav|ul|ol|li|table|thead|tbody|tfoot|tr|td|th|hr|p|span|div|svg|output';
const SELECTOR = new RegExp(`^(\\s*(:|\\.|#|\\[|(${TAGS})(?![\\w-]))[^,]*(,|$))+$`);
const CSS = /^\s*[}(@]|^:root\b|^[\w-]+\(|\bvar\(|^\s*(display|clip|visible|overflow)\b[ a-z-]*$/;
const PIECE = /^\s*(disabled|checked|hidden|required|readonly|open|inert|autofocus|multiple)\s*$/;
/* the words in a piece of markup: its text, and what its shown attributes say; a piece may start or stop inside a tag */
function saidIn(html) {
  const out = [], t = html;
  for (const m of t.matchAll(/([\w-]+)=("([^"<>]*)("|$)|'([^'<>]*)('|$))/g)) if (SHOWN.attr.test(m[1])) out.push(m[3] ?? m[5]);
  out.push(...t.replace(/<!--[\s\S]*?-->/g, '').replace(/^[^<>]*>/, '\0').replace(/<[^<>]*(>|$)/g, '\0').split('\0'));
  return out.map((x) => x.replace(/&(#?\w+);/g, ' ').trim()).filter((x) => LETTER.test(x));
}
/* a string that reads like words wherever it stands: a word with a capital, two words with a space between, or words round a {name} */
const reads = (t) => /^[^\p{L}\d]*\p{Lu}\p{Ll}+(?![\w-]*\()/u.test(t) || /\p{L}{2,}[,.:;?!…]?\s+\p{L}{2,}/u.test(t) || /\{\w+\}/.test(t) && LETTER.test(t.replace(/\{\w+\}/g, ''));
/* one small word with a space at its edge: n + ' of ' + m, a sentence put together that no other language could put in its own order */
const glued = (t) => / /.test(t) && /^[,.;:·(]? *\p{Ll}{2,}[,:]? *$/u.test(t) && !/\bpx\b/.test(t) && !PIECE.test(t);

export function inspect(src, file = '') {
  const T = tokens(src), pair = new Map(), up = [], open = [];   /* pair: a bracket and its other half; up: the bracket each token stands in */
  T.forEach((x, i) => { up[i] = open.length ? open[open.length - 1] : -1; if (x.k !== 'p') return; if (/^[([{]$/.test(x.t)) open.push(i); else if (/^[)\]}]$/.test(x.t)) { const o = open.pop(); pair.set(o, i); pair.set(i, o); up[i] = open.length ? open[open.length - 1] : -1; } });
  const p = (i, t) => T[i] && T[i].k === 'p' && T[i].t === t, w = (i, t) => T[i] && T[i].k === 'w' && (!t || T[i].t === t);
  const lineOf = (i) => src.slice(0, T[i].at).split('\n').length;
  const asked = [], loud = [], faults = [], dynamic = [], done = new Set(), names = new Set();   /* done: strings asked for; names: the names in a marked table, by which a script asks for what stands there */
  const fault = (i, why) => faults.push({ line: lineOf(i), why });

  /* the parts of a, b (up to, not with, b) between separators that stand at its own depth */
  const split = (a, b, seps) => { const out = []; let from = a; for (let i = a; i < b; i++) { if (T[i].k === 'p' && pair.get(i) > i) { i = pair.get(i); continue; } if (T[i].k === 'p' && seps.includes(T[i].t)) { out.push([from, i]); from = i + 1; } } out.push([from, b]); return out; };
  /* the values an expression can have: c ? a : b, a || b, (a) */
  function values(a, b) {
    while (p(a, '(') && pair.get(a) === b - 1) { a++; b--; }
    for (let i = a; i < b; i++) {
      if (T[i].k === 'p' && pair.get(i) > i) { i = pair.get(i); continue; }
      if (p(i, '?')) { let deep = 0, j = i + 1; for (; j < b; j++) { if (T[j].k === 'p' && pair.get(j) > j) { j = pair.get(j); continue; } if (p(j, '?')) deep++; if (p(j, ':') && !deep--) break; } return [...values(i + 1, j), ...values(j + 1, b)]; }
    }
    for (const s of ['||', '??']) { const parts = split(a, b, [s]); if (parts.length > 1) return parts.flatMap(([x, y]) => values(x, y)); }
    const and = split(a, b, ['&&']); if (and.length > 1) return values(...and.at(-1));
    return a < b ? [[a, b]] : [];
  }
  const args = (o) => (pair.get(o) === o + 1 ? [] : split(o + 1, pair.get(o), [',']));
  /* { n: count, name: x } as name -> what stands for it */
  const keysOf = (o) => new Map(args(o).map(([a, b]) => [T[a].k === 's' ? read(T[a].t) : T[a].t, p(a + 1, ':') ? src.slice(T[a + 2].at, T[b - 1].at + T[b - 1].t.length) : T[a].t]));
  /* what is put into a word: the names of { n: 3, name: x }, or of the last table called that before; null when it can't be read here */
  function given(a, b, at) {
    if (a == null) return new Map();
    if (p(a, '{') && pair.get(a) === b - 1) return keysOf(a);
    if (b - a === 1 && w(a)) for (let i = at; i > 0; i--) if (w(i, T[a].t) && p(i + 1, '=') && p(i + 2, '{')) { const more = keysOf(i + 2); for (let j = i; j < at; j++) if (w(j, T[a].t) && p(j + 1, '.') && w(j + 2) && p(j + 3, '=')) more.set(T[j + 2].t, ''); return more; }
    return null;
  }
  function ask(i, key, one, with_, counted) {
    if (!LETTER.test(key.replace(/\{\w+\}/g, '')) && !slots(key).length && !/[^\s\w]/.test(key)) return;
    const need = slots(key);
    if (one != null && slots(one).some((s) => !need.includes(s))) fault(i, `"${one}" and "${key}" are given different names`);
    if (with_) { for (const s of new Set([...need, ...(one ? slots(one) : [])])) if (!with_.has(s)) fault(i, `"${key}": {${s}} is not given`); if (counted && !with_.has('n') && !with_.has('by')) fault(i, `"${key}" is counted, and neither n nor by is given`); }
    if (/<\w|&\w+;/.test(key)) fault(i, `"${key}": a word holds no markup`);
    /* the name of the number that chooses the form: n, or the one that by repeats */
    const by = with_ && with_.get('by'), number = by != null ? need.find((s) => with_.get(s) === by) || 'n' : need.includes('n') && (!with_ || with_.has('n')) ? 'n' : null;
    asked.push({ key, one, counted, number, line: lineOf(i) });
  }
  /* what a W( … ) asks for */
  function call(a, b, with_, at) {
    for (const [x, y] of values(a, b)) {
      if (y - x === 1 && T[x].k === 's') { done.add(x); ask(x, read(T[x].t), null, with_, false); }
      else if (p(x, '[') && pair.get(x) === y - 1) {
        const f = args(x);
        if (f.length !== 2 || f.some(([c, d]) => d - c !== 1 || T[c].k !== 's')) { fault(x, 'a counted word is [one, more], two strings'); continue; }
        done.add(f[0][0]); done.add(f[1][0]); ask(x, read(T[f[1][0]].t), read(T[f[0][0]].t), with_, true);
      } else if (!done.has(x)) dynamic.push({ line: lineOf(at), what: src.slice(T[x].at, T[y - 1].at + T[y - 1].t.length).replace(/\s+/g, ' ').slice(0, 60) });
    }
  }
  /* a value behind the mark */
  function marked(i, end) {
    if (T[i].k === 's') { done.add(i); if (!HEX.test(read(T[i].t))) ask(i, read(T[i].t), null, null, false); return; }
    if (!p(i, '[') && !p(i, '{')) { fault(i, 'the mark /' + '* words */ stands before a string, a list or a table'); return; }
    const parts = args(i), list = p(i, '[');
    /* [one, more]: two strings that both hold what is counted */
    const pairOf = list && !p(pair.get(i) + 1, '[') && parts.length === 2 && parts.every(([a, b]) => b - a === 1 && T[a].k === 's' && slots(T[a].t).length);
    if (pairOf) { const [a, b] = parts.map(([x]) => x); done.add(a); done.add(b); ask(i, read(T[b].t), read(T[a].t), null, true); return; }
    for (const [a, b] of parts) { const from = list ? a : a + 2; if (!list) names.add(T[a].k === 's' ? read(T[a].t) : T[a].t); for (const [x, y] of values(from, b)) if (T[x].k === 's' && y - x === 1 || p(x, '[') || p(x, '{')) marked(x); }
  }
  for (const m of src.matchAll(MARK)) { const i = T.findIndex((x) => x.at > m.index); if (i > 0 && T[i - 1].at + T[i - 1].t.length <= m.index) marked(i); }

  const other = T.some((x, i) => w(i, 'function') && w(i + 1, 'W') || w(i, 'W') && p(i + 1, '=') && w(i + 2, 'function'));   /* a script with a W of its own (core/color-kit.js) */
  T.forEach((x, i) => {
    if (x.k !== 'w' || x.t !== 'words' && (x.t !== 'W' || other)) return;
    if (x.t === 'words' && w(i - 1, 'function')) return;
    let o = i + 1, to = false;
    if (x.t === 'words') {   /* S4.util.words(el)(…), S4.util.words(el).to(…), W = S4.util.words(el), S4.util.words(el, function (W) { … }) */
      if (!p(o, '(') || !(p(i - 1, '.') ? w(i - 2, 'util') : /core\.js$/.test(file))) return;
      const [, fn] = args(o), end = pair.get(o);
      if (fn && w(fn[0], 'function') && p(fn[0] + 1, '(') && w(fn[0] + 2) && T[fn[0] + 2].t !== 'W') fault(fn[0], `the words function is called ${T[fn[0] + 2].t} here: call it W`);
      const s = p(i - 1, '.') && w(i - 2, 'util') && p(i - 3, '.') && w(i - 4, 'S4') ? i - 4 : i;
      if (p(s - 1, '=') && w(s - 2) && T[s - 2].t !== 'W' && !p(end + 1, '(') && !p(end + 1, '.')) fault(i, `the words function is called ${T[s - 2].t} here: call it W`);
      o = end + 1;
    }
    if (p(o, '.')) { if (!w(o + 1, 'to')) return; to = true; o += 2; }
    if (!p(o, '(')) return;
    let A = args(o);
    if (!to && p(pair.get(o) + 1, '(') && (!A.length || A.length === 1 && T[A[0][0]].k !== 's' && !p(A[0][0], '['))) { o = pair.get(o) + 1; A = args(o); }   /* W(el)('…') */
    else if (!to && p(pair.get(o) + 1, '.') && w(pair.get(o) + 2, 'to') && p(pair.get(o) + 3, '(')) { to = true; o = pair.get(o) + 3; A = args(o); }
    const [k, v] = to ? A.slice(2) : A; if (!k) return;
    call(k[0], k[1], given(v && v[0], v && v[1], i), i);
  });

  /* ---------- every other string ---------- */
  const calleeOf = (o) => (p(o, '(') && w(o - 1) ? T[o - 1].t : p(o, '(') && p(o - 1, ')') ? null : null);
  /* a string as part of what an expression comes to: said + ' ' + 'word', c ? 'a' : 'b'. Up from the string to the call, name or key that takes it */
  function sink(i) {
    let a = i;
    const cmp = /^(===?|!==?|<|>|<=|>=|in|instanceof)$/;
    for (;;) {
      const o = up[a], lo = o < 0 ? 0 : o + 1; let j = a - 1, then = false, test = false;
      /* back along this depth to what this belongs to */
      for (; j >= lo; j--) {
        if (T[j].k === 'p' && /^[)\]}]$/.test(T[j].t)) { if (p(j, '}') && T[j + 1] && T[j + 1].nl) return null; j = pair.get(j); continue; }
        if (T[j].k === 'p' && T[j].t === '=' || T[j].t === '+=') {
          let n = j - 1; if (p(n, ']')) return null;
          const name = T[n].t, prop = p(n - 1, '.');
          return prop ? { to: name, kind: name === 'rel' ? 'platform' : SHOWN.html.test(name) ? 'html' : SHOWN.prop.test(name) || (w(n - 2, 'dataset') && SHOWN.attr.test('data-' + name.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()))) ? 'text' : null } : { to: name, kind: null };
        }
        if (T[j].t === ';' || T[j].t === ',' || T[j].t === 'return') break;
        if (p(j, ':') && p(o, '{')) break;
      }
      if (o < 0) return null;
      if (p(o, '{')) { let k = j; if (p(k, ':') && (w(k - 1) || T[k - 1].k === 's')) { const name = T[k - 1].k === 's' ? read(T[k - 1].t) : T[k - 1].t; return { to: name + ':', kind: T[k - 1].k === 's' ? (SHOWN.attr.test(name) ? 'text' : null) : SHOWN.key.test(name) ? 'key' : name === 'rel' ? 'platform' : null }; } return null; }
      if (p(o, '[')) return null;
      /* ( : of a call, or only brackets round a part */
      const f = o - 1;
      if (w(f) && !/^(if|while|for|switch|return|typeof|in|of|case|else|void)$/.test(T[f].t)) {
        const name = T[f].t, A = args(o), n = A.findIndex(([x, y]) => i >= x && i < y);
        if (DEVELOPER.test(name)) return { to: name, kind: 'developer' };
        if (PLATFORM.test(name)) return { to: name, kind: 'platform' };
        if (/^(setAttribute|to)$/.test(name) || (name === 'attr' && A.length > 2)) { const at = name === 'setAttribute' ? 0 : 1, an = A[at] && T[A[at][0]].k === 's' ? read(T[A[at][0]].t) : ''; return n > at && !(name === 'to' && names.has(read(T[i].t))) ? { to: an, kind: SHOWN.attr.test(an) ? 'text' : null } : { to: name, kind: 'platform' }; }
        if (name === 'insertAdjacentHTML') return { to: name, kind: n === 1 ? 'html' : 'platform' };
        if (SHOWN.call.test(name)) return { to: name + '()', kind: name === 'insertAdjacentText' && !n ? 'platform' : 'text' };
        return null;
      }
      if (w(f) && /^(if|while|for|switch)$/.test(T[f].t)) return null;
      if (p(f, ')') || p(f, ']')) return null;   /* (…)(…): a call of what was just made */
      a = o;   /* only brackets */
    }
  }
  T.forEach((x, i) => {
    if (x.k !== 's' || done.has(i)) return;
    const text = read(x.t); if (!LETTER.test(text)) return;
    const prev = T[i - 1], next = T[i + 1];
    if (prev && (prev.k === 'p' && /^(===?|!==?)$/.test(prev.t) || prev.t === 'case') || next && next.k === 'p' && (/^(===?|!==?)$/.test(next.t) || next.t === ':' && p(up[i], '{') && (p(i - 1, '{') || p(i - 1, ',')))) return;   /* compared with, or a key */
    if (next && w(i + 1, 'in')) return;
    if (p(i - 1, '[') && p(i + 1, ']') && T[i - 2] && (T[i - 2].k === 'w' || p(i - 2, ')') || p(i - 2, ']')) && !/^(return|case|in|of)$/.test(T[i - 2].t)) return;   /* x['name'] */
    if (text === 'use strict') return;
    const s = sink(i), kind = s && s.kind;
    if (kind === 'developer' || kind === 'platform') return;
    /* markup says what stands between its tags, wherever it is made */
    const markup = /<\/?[a-z]|\/>|">|^[^<]*>/i.test(text) && !/^\s*[>+~] /.test(text) && !SELECTOR.test(text.replace(/^[,\s]+|[>+~\s]+$/g, ''));
    const say = (what, why) => loud.push({ line: lineOf(i), text: what.replace(/\s+/g, ' ').trim(), why });
    if (kind === 'html' || markup) {
      const t = kind === 'html' && (PIECE.test(text) || !/[<>]/.test(text) && /="/.test(text)) ? '' : text;   /* 'class="' + x: a piece inside a tag */
      for (const h of saidIn(t)) say(h, kind === 'html' ? `written into ${s.to}` : 'written in markup');
      return;
    }
    if (kind === 'text') { if (!HEX.test(text) && !CSS.test(text) && !/^(true|false|polite|assertive)$/.test(text)) say(text, `goes to ${s.to}`); return; }
    if (KEYNAME.test(text) || SELECTOR.test(text) || CSS.test(text) || /^\s*[\w-]+(="[^"]*")?( [\w-]+="[^"]*"?)+$/.test(text)) return;
    if (reads(text)) say(text, s && s.to ? `reads like words, in ${s.to}` : 'reads like words');
    else if (glued(text)) say(text, 'is glued into a sentence');
  });
  return { asked, loud, faults, dynamic };
}

/* ---------- the whole of components/ ---------- */
/* every script that ships: a component's own, not the bundles, the vendored color engine, the example folder or the language files */
export function componentScripts(comp) {
  return readdirSync(comp, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== 'assets' && d.name[0] !== '_').flatMap((d) =>
    readdirSync(join(comp, d.name)).filter((f) => f.endsWith('.js') && !/\.vendor\.js$/.test(f) && (d.name !== 'words' || f === 'words.js')).map((f) => `${d.name}/${f}`)).sort();
}
const LANG = /^[a-z]{2,3}(-[A-Z][a-z]{3})?(-[A-Z]{2})?\.js$/;
export const languageFiles = (comp) => readdirSync(join(comp, 'words')).filter((f) => LANG.test(f)).sort().map((f) => f.slice(0, -3));
const byCode = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/* components/words/en.json: every word Orion asks for.
     counted       English has two forms of it, and one holds the other: a language file gives every form its language has
     number        the placeholder that chooses the form; a word with one that English does not count may still be given forms
     placeholders  what is put into it, in the order English has them; optional: no word in it, a language file need not hold it
     where         the scripts that ask; note: for whoever translates (components/words/notes.json, written by hand) */
export function reference(comp) {
  const all = new Map();
  for (const f of componentScripts(comp)) for (const a of inspect(readFileSync(join(comp, f), 'utf8'), f).asked) {
    const e = all.get(a.key) || all.set(a.key, { where: new Set() }).get(a.key);
    e.where.add(f); if (a.counted) { e.counted = true; e.one = a.one; } if (a.number) e.number = a.number;
  }
  const notes = JSON.parse(readFileSync(join(comp, 'words/notes.json'), 'utf8')), out = {};
  for (const [key, e] of [...all].sort((a, b) => byCode(a[0], b[0]))) {
    const n = notes[key] || {};
    out[key] = { counted: !!e.counted, ...(e.counted ? { one: e.one } : {}), ...(e.number ? { number: e.number } : {}), ...(n.fraction ? { fraction: true } : {}), placeholders: slots(key), ...(wordless(key) ? { optional: true } : {}), where: [...e.where].sort(), ...(n.trim || n.note ? { note: n.trim ? n : n.note } : {}) };
  }
  return out;
}
export const referenceText = (ref) => '{\n' + Object.entries(ref).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n';

/* ---------- a language file ---------- */
/* the plural forms a language chooses between for whole numbers (and for fractions, asked with fraction), each with the one number it stands
   for, or null when it stands for several: Arabic's two is only ever 2, so its sentence need not write the number */
const kinds = new Map();
export function formsOf(lang, fraction) {
  if (!kinds.has(lang)) {
    const rules = new Intl.PluralRules(lang), whole = new Map(), whole_ = [...Array(1001).keys(), 1e4, 1e5, 1e6, 2e6, 1e7, 1e9];
    for (const n of whole_) { const c = rules.select(n); whole.set(c, whole.has(c) ? null : n); }
    for (const n of [0.5, 1.5, 2.5, 0.1, 1.1]) { const c = rules.select(n); if (whole.has(c)) whole.set(c, null); }
    if (!whole.has('other')) whole.set('other', null);   /* what is said when a form is missing */
    kinds.set(lang, { whole, all: new Set([...whole.keys(), ...rules.resolvedOptions().pluralCategories]) });
  }
  const k = kinds.get(lang); return fraction ? new Map([...k.all].map((c) => [c, k.whole.has(c) ? k.whole.get(c) : null])) : k.whole;
}
/* what is wrong with a language file, in sentences; ref is reference() */
export function faultsIn(lang, src, ref) {
  const out = [], calls = [];
  const head = (/^\s*\/\*([\s\S]*?)\*\//.exec(src) || ['', ''])[1];
  if (!/not yet read by a native speaker|read by a native speaker:/i.test(head)) out.push('its first comment does not say "Not yet read by a native speaker" (or, once one has read it, "Read by a native speaker:" and when)');
  if (!Intl.PluralRules.supportedLocalesOf([lang]).length) out.push(`${lang} is not a language this Node knows the plural forms of`);
  try { new Function('S4', src)({ words: (...a) => calls.push(a) }); } catch (e) { return out.concat(`does not run: ${e.message}`); }
  if (calls.length !== 1 || calls[0][0] !== lang || calls[0][2] !== true || !calls[0][1] || calls[0].length !== 3) return out.concat(`is not one S4.words('${lang}', { … }, true)`);
  const map = calls[0][1];
  { /* a key written twice: the second would win without a word */
    const T = tokens(src), seen = new Set(); let depth = 0;
    T.forEach((x, i) => { if (x.k === 'p') { if (/^[({[]$/.test(x.t)) depth++; else if (/^[)}\]]$/.test(x.t)) depth--; } else if (depth === 2 && T[i + 1] && T[i + 1].t === ':' && /^[{,]$/.test(T[i - 1].t)) { const k = x.k === 's' ? read(x.t) : x.t; if (seen.has(k)) out.push(`"${k}" is there twice`); seen.add(k); } });
  }
  for (const key of Object.keys(map)) if (!Object.hasOwn(ref, key)) out.push(`"${key}" is no word Orion asks for`);
  for (const [key, r] of Object.entries(ref)) {
    const v = map[key], q = `"${key.length > 60 ? key.slice(0, 57) + '…' : key}"`;
    if (v == null) { if (!r.optional) out.push(`${q} is missing`); continue; }
    const need = formsOf(lang, r.fraction), one = typeof v === 'string';
    if (!one && (typeof v !== 'object' || Array.isArray(v))) { out.push(`${q} is neither a string nor an object of forms`); continue; }
    if (one && r.counted && need.size > 1) { out.push(`${q} is counted: ${lang} needs the forms ${[...need.keys()].join(', ')}`); continue; }
    if (!one && !r.number) { out.push(`${q} has forms, but nothing in it is counted`); continue; }
    if (!one) {
      for (const c of need.keys()) if (!Object.hasOwn(v, c)) out.push(`${q} lacks the form ${c}`);
      for (const c of Object.keys(v)) if (!need.has(c)) out.push(`${q} has a form ${c}, which ${lang} never chooses`);
    }
    for (const [c, t] of one ? [['', v]] : Object.entries(v)) {
      const at = c ? `${q}, ${c}` : q;
      if (typeof t !== 'string') { out.push(`${at} is not a string`); continue; }
      if (!t.trim()) { out.push(`${at} is empty`); continue; }
      if (t.includes('^')) out.push(`${at} holds a ^, which belongs to the key`);
      if (/<\/?\w|&\w+;/.test(t)) out.push(`${at} holds markup`);
      if (/^\s|\s$/.test(t) && !/^\s|\s$/.test(bare(key))) out.push(`${at} starts or ends with a space`);
      const has = slots(t);
      for (const s of has) if (!r.placeholders.includes(s) && !(r.counted && s === 'n')) out.push(`${at} has {${s}}, which it is not given`);
      /* the number itself may be left out of a form that stands for one number only */
      for (const s of r.placeholders) if (!has.includes(s) && !(c && s === r.number && need.get(c) != null)) out.push(`${at} lacks {${s}}`);
      if (/[{}]/.test(t.replace(/\{\w+\}/g, ''))) out.push(`${at} has a brace that is no placeholder`);
    }
  }
  return out;
}

/* ---------- a made-up language, for the tests ----------
   Every English word with accents, about 40% longer and in brackets: a word without them was never asked for, a missing bracket was
   cut off, and two pairs of brackets in one sentence were glued together. qps is a language no one speaks (the range kept for private use). */
const ACCENTS = Object.fromEntries('aåcçdđeégĝhĥiîjĵkķlļnñoörŕsštţuûwŵyýzžAÅCÇDĐEÉGĜHĤIÎJĴKĶLĻNÑOÖRŔSŠTŢUÛWŴYÝZŽ'.match(/../gu).map((x) => [x[0], x[1]]));
export function pseudo(text) {
  const words = text.split(/(\{\w+\})/).map((x) => (x[0] === '{' ? x : x.replace(/./gu, (c) => ACCENTS[c] || c))).join('');
  const more = Math.ceil(text.replace(/\{\w+\}/g, '').trim().length * 0.4), fill = 'öñé ţŵö ţĥŕéé föûŕ ';
  return `[${words.trimEnd()} ${fill.repeat(Math.ceil(more / fill.length)).slice(0, Math.max(1, more)).trim()}]${/\s$/.test(text) ? ' ' : ''}`;
}
export function pseudoSource(ref) {
  const line = ([k, r]) => ` ${JSON.stringify(k)}: ${r.counted ? JSON.stringify({ one: pseudo(r.one), other: pseudo(bare(k)) }) : JSON.stringify(pseudo(bare(k)))}`;
  return `/* GENERATED by scripts/build.mjs from components/words/en.json: a made-up language for tests only, never shipped. Load it after the words pack and set
   lang="qps": every word Orion writes shows accents and brackets and is about 40% longer (scripts/language.mjs, pseudo). */
S4.words('qps', {\n${Object.entries(ref).filter(([, r]) => !r.optional).map(line).join(',\n')}\n}, true);\n`;
}
