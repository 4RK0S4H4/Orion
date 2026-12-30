/* Shorter names for local variables in the .min.js files (round 148, decision 0138: to make room for the engine inside the
   core and site budgets; no dependency). It reads what scripts/minify.mjs wrote and renames parameters, var names and catch
   names to one or two letters, scope by scope; everything else stays: function names (so a profile or an error of a finished
   app still says paint() or edgesOf()), S4 (tools read what a file writes to S4.*), properties, globals, labels, strings. It knows the language Orion's scripts are written in
   (function and var; no let, const, class, arrow function, destructuring or template) and throws on anything else, so the
   build stops instead of guessing. The build compiles every output; tests/mangle.mjs runs the cases that go wrong easily, and
   rounds 148 and 156 parsed every bundle before and after with a full JavaScript parser: the same syntax trees, each name bound to the
   same declaration; only selectors in strings (tightSelector) and Orion's private marks (shortMarks) are written another way. */
const WORD = /[A-Za-z0-9_$\u0080-￿]/;
const RESERVED = new Set('this null true false new typeof void delete in of instanceof function class return var let const if else for while do switch case default break continue try catch finally throw yield await import export super with debugger enum arguments eval'.split(' '));
const NOT = new Set('let const class yield await import export super with debugger enum eval'.split(' '));
const VALUE = /^(return|typeof|instanceof|in|of|new|delete|void|throw|case)$/;   /* a { after one of these is an object */

/* tokens: { t, k (w word, n number, s string, r regular expression, p punctuator), at, nl: a line break before it } */
export function tokens(src) {
  const out = []; let i = 0, nl = false; const n = src.length;
  const regexAllowed = () => { const p = out[out.length - 1]; if (!p) return true; if (p.k === 'w') return VALUE.test(p.t) || p.t === 'else' || p.t === 'do'; if (p.k !== 'p') return false; return !/^(\)|\]|\}|\+\+|--)$/.test(p.t); };
  while (i < n) {
    const c = src[i], from = i;
    if (c === '\n') { nl = true; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 2; continue; }
    let k = 'p';
    if (c === '`') throw new Error('mangle: a template at ' + i);
    if (c === '"' || c === "'") { k = 's'; i++; while (src[i] !== c) { if (src[i] === '\\') i++; i++; } i++; }
    else if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1]))) { k = 'n'; while (i < n && (/[0-9A-Za-z.]/.test(src[i]) || (/[+-]/.test(src[i]) && /e/i.test(src[i - 1]) && !/^0x/i.test(src.slice(from, i))))) i++; }
    else if (WORD.test(c)) { k = 'w'; while (i < n && WORD.test(src[i])) i++; }
    else if (c === '/' && regexAllowed()) { k = 'r'; let cls = false; i++; while (src[i] !== '/' || cls) { if (src[i] === '\\') i++; else if (src[i] === '[') cls = true; else if (src[i] === ']') cls = false; i++; } i++; while (/[a-z]/.test(src[i] || '')) i++; }
    else { const m = src.slice(i, i + 4).match(/^(>>>=|\.\.\.|===|!==|\*\*=|<<=|>>=|>>>|\?\?=|&&=|\|\|=|=>|==|!=|<=|>=|&&|\|\||\?\?|\?\.(?!\d)|\+\+|--|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|<<|>>|\*\*|[\s\S])/)[0]; if (m === '=>' || m === '...') throw new Error('mangle: ' + m + ' at ' + i); i += m.length; }
    out.push({ t: src.slice(from, i), k, at: from, nl }); nl = false;
  }
  return out;
}

/* every scope with what it declares, and every name used with the scope it is used in */
export function analyze(src) {
  const T = tokens(src), scopes = [], refs = [];
  const scope = (parent, fn) => { const s = { parent, fn, names: new Map(), id: scopes.length }; scopes.push(s); return s; };
  const top = scope(null, true); let cur = top;
  const declare = (s, name, keep) => { if (RESERVED.has(name)) throw new Error('mangle: a name the language uses: ' + name); if (!s.names.has(name)) s.names.set(name, { name, keep: !!keep || s === top || name === 'S4', n: 0 }); else if (keep) s.names.get(name).keep = true; };
  const fnOf = (s) => { while (!s.fn) s = s.parent; return s; };
  const stack = [];   /* { c: '{' block, 'o' object, '(' or '[', back: the scope to return to, vars: a var statement runs at this depth */
  let vars = null, want = false, casing = [], next = null, said = true;   /* next: the scope the coming { opens */
  const start = (i) => { const p = T[i - 1]; return !p || T[i].nl && !(p.k === 'p' && !/^[)\]}]$/.test(p.t)) || (p.k === 'p' && (p.t === ';' || (p.t === '{' && !T[i - 1].obj) || (p.t === '}' && !T[i - 1].obj) || p.t === ')' || p.casing)) || (p.k === 'w' && (p.t === 'else' || p.t === 'do')); };
  for (let i = 0; i < T.length; i++) {
    const x = T[i], p = T[i - 1], q = T[i + 1], box = stack[stack.length - 1];
    if (vars && vars.depth === stack.length && x.nl && !want && start(i)) vars = null;   /* a var statement a line break ended */
    if (x.k === 'p') {
      if (vars && want && vars.depth === stack.length) throw new Error('mangle: a var that is not a name at ' + x.at);
      if (x.t === '{') {
        const obj = !next && !(!p || p.casing || (p.k === 'p' ? /^[;{)}]$/.test(p.t) && !p.obj || p.t === ')' : p.k === 'w' && /^(else|do|try|finally)$/.test(p.t)));
        x.obj = obj; stack.push({ c: obj ? 'o' : '{', back: cur, vars, value: obj || !said }); said = true; vars = null; if (next) { cur = next; next = null; }
      } else if (x.t === '(' || x.t === '[') { stack.push({ c: x.t, back: cur, vars }); vars = null; }
      else if (/^[)\]}]$/.test(x.t)) { const b = stack.pop(); if (!b) throw new Error('mangle: unbalanced at ' + x.at); x.obj = b.c === 'o'; x.value = b.value; if (x.t === '}') cur = b.back; vars = b.vars; if (b.keepScope) next = b.keepScope; }
      else if (x.t === ';') { if (vars && vars.depth === stack.length) vars = null; }
      else if (x.t === ',') { if (vars && vars.depth === stack.length) want = true; }
      else if (x.t === ':') { if (casing.length && casing[casing.length - 1] === stack.length) { casing.pop(); x.casing = true; } }
      continue;
    }
    if (x.k !== 'w') continue;
    if (p && (p.t === '.' || p.t === '?.') && p.k === 'p') continue;   /* a property */
    if (box && box.c === 'o' && p.k === 'p' && (p.t === '{' || p.t === ',')) {   /* a key */
      if (q.t === ':') { q.key = true; continue; }
      if (q.t !== ',' && q.t !== '}') throw new Error('mangle: a method or accessor in an object: ' + x.t);
      refs.push({ i, scope: cur, short: true }); continue;
    }
    if (NOT.has(x.t)) throw new Error('mangle: ' + x.t);
    if (x.t === 'function') {
      const st = start(i), f = x.scope = scope(cur, true); let j = i + 1;
      if (T[j].k === 'w') { declare(st ? fnOf(cur) : f, T[j].t, true); refs.push({ i: j, scope: st ? cur : f }); j++; }
      if (T[j].t !== '(') throw new Error('mangle: a function at ' + x.at);
      for (j++; T[j].t !== ')'; j++) if (T[j].k === 'w') { declare(f, T[j].t); f.names.get(T[j].t).par = 1; refs.push({ i: j, scope: f }); } else if (T[j].t !== ',') throw new Error('mangle: a parameter that is not a name at ' + T[j].at);
      next = f; said = st; i = j; T[j].fn = true; continue;
    }
    if (x.t === 'catch') { if (q.t !== '(') continue; const s = scope(cur, false); declare(s, T[i + 2].t); refs.push({ i: i + 2, scope: s }); next = s; i += 3; continue; }
    if (x.t === 'var') { vars = { depth: stack.length }; want = true; continue; }
    if (x.t === 'case' || x.t === 'default') { casing.push(stack.length); continue; }
    if (RESERVED.has(x.t)) { if (vars && want && vars.depth === stack.length) throw new Error('mangle: a name the language uses: ' + x.t); if ((x.t === 'in' || x.t === 'of') && vars && vars.depth === stack.length) vars = null; continue; }
    if (vars && want && vars.depth === stack.length) {
      if (q && !(q.nl || /^[=,;)}]$/.test(q.t) || q.t === 'in' || q.t === 'of')) throw new Error('mangle: not a var name: ' + x.t + ' at ' + x.at);
      declare(fnOf(cur), x.t); want = false;
    } else if (q && q.t === ':' && start(i) && (!box || box.c === '{')) continue;   /* a label */
    else if (p && (p.t === 'break' || p.t === 'continue') && !x.nl) continue;
    refs.push({ i, scope: cur });
  }
  if (stack.length) throw new Error('mangle: unbalanced');
  for (const r of refs) { let s = r.scope; while (s && !s.names.has(T[r.i].t)) s = s.parent; r.in = s; r.def = s ? s.names.get(T[r.i].t) : null; if (r.def) r.def.n++; }
  return { T, scopes, refs };
}

/* Orion's private marks on an element (el._s4key) are properties only its own scripts read: in the .min files they are _s4e, _s4t, ... one list for
   every bundle, so the packs of a lean app agree (round 156, to make room, as --_name in the stylesheets). src: every script of Orion with its
   comments out; keep: the text of everything else that may read one (pages, checkers, tests, READMEs). A name found there stays, and so does one
   that a script writes any other way than after a dot or as a key: in a string, or as a variable. A name put together from pieces ('_s4' + x) is
   one nobody can find: the build stops */
let marks = new Map();
export function shortMarks(src, keep = '') {
  const T = tokens(src), kept = new Set(keep.match(/\b_s4\w+/g) || []), n = new Map();
  T.forEach((x, i) => {
    if (x.k === 's' && /_s4\w*['"]$/.test(x.t) && (x.t.slice(1, -1) === '_s4' || T[i + 1]?.t === '+')) throw new Error('mangle: a private mark put together from pieces: ' + x.t);
    for (const m of x.t.match(/\b_s4\w+/g) || []) if (x.k === 'w' && T[i - 1] && marked(T, i)) n.set(m, (n.get(m) || 0) + 1); else kept.add(m);
  });
  let at = 0; const next = () => { let to; do to = '_s4' + nameAt(at++); while (kept.has(to) || n.has(to)); return to; };
  marks = new Map([...n].filter(([k]) => !kept.has(k)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k]) => [k, next()]));
  return marks;
}
const marked = (T, i) => (T[i - 1].k === 'p' && /^\??\.$/.test(T[i - 1].t)) || (T[i - 1].k === 'p' && /^[{,]$/.test(T[i - 1].t) && T[i + 1].t === ':');

/* a selector in a string says the same without the quotes round a plain name and the space after a comma (round 156): '.a, [role="tab"]' is
   '.a,[role=tab]'. Only a string that begins like one and is handed, where it stands, to something that reads a selector: a word a person reads, and
   one a script splits at ', ', is never touched. A value in quotes keeps what is in it, and a string with a quote left open stays as it is */
const SELECTOR = /^['"] *(?:, *)?(?:[.#[]|:[a-z]|\w+[.#[:,])[^<{}]*['"]$/, ASKS = /^(querySelector(All)?|matches|closest|all|register)$/;
const tightSelector = (t) => ((t.slice(1, -1).match(/["']/g) || []).length % 2 ? t : t.replace(/\[([\w-]+)([~|^$*]?=)"([A-Za-z_][\w-]*)"\]/g, '[$1$2$3]').replace(/(?<!^)(["']).*?\1(?!$)|([\w\])]), (?=[.[:])/g, (m, q, a) => (a ? a + ',' : m)));
/* the strings that stand in the brackets of one of ASKS: el.closest('.a, .b'), all(box, on ? '.a' : '.b' + x) */
function asked(T) {
  const at = new Set(), open = [];
  T.forEach((x, i) => {
    if (x.k === 'p' && /^[([{]$/.test(x.t)) open.push(x.t === '(' && T[i - 1]?.k === 'w' && ASKS.test(T[i - 1].t)); else if (x.k === 'p' && /^[)\]}]$/.test(x.t)) open.pop();
    else if (x.k === 's' && open[open.length - 1] && SELECTOR.test(x.t)) at.add(i);
  });
  return at;
}

/* the order was measured: of some 1,500 orders tried, the one that makes the full bundle's gzip smallest (0.2 KB; round 162). It says nothing by itself and may be tried again */
const LETTERS = 'etpwsadirlnocmfuygbhSxkCMOvTRINPULDFAHEVG_YjB$WXqzKJQZ', nameAt = (i) => (i < LETTERS.length ? LETTERS[i] : LETTERS[(i / LETTERS.length | 0) - 1] + LETTERS[i % LETTERS.length]);
export function mangle(src) {
  const { T, scopes, refs } = analyze(src), taken = new Map(scopes.map((s) => [s, new Set()]));
  /* a scope may not use a name that it, or a scope inside it, reads from outside: noted as each outer scope is named */
  const uses = new Map();
  for (const r of refs) { if (r.def && !r.def.keep) { (uses.get(r.def) || uses.set(r.def, new Set()).get(r.def)).add(r.scope); continue; } for (let s = r.scope; s && (!r.in || s !== r.in.parent); s = s.parent) taken.get(s).add(T[r.i].t); }
  for (const s of scopes) {
    const no = taken.get(s); let at = 0;   /* the names in the order they were declared, a var never one of the first four letters: so the first parameter is e nearly everywhere, the second t, and gzip finds the same function(e,t){ again and again (round 156: 2 KB of the full bundle) */
    for (const d of [...s.names.values()].filter((d) => !d.keep)) {
      if (!d.par && at < 4) at = 4; do d.to = nameAt(at++); while (no.has(d.to) || RESERVED.has(d.to));
      for (const u of uses.get(d) || []) for (let k = u; k !== s; k = k.parent) taken.get(k).add(d.to);
    }
  }
  const put = new Map();   /* token index -> what it becomes */
  for (const r of refs) { const x = T[r.i]; if (r.def && r.def.to && r.def.to !== x.t) put.set(r.i, (r.short ? x.t + ':' : '') + r.def.to); }
  for (const x of T) if (x.scope) { const s = x.scope, own = [...s.names.values()].map((d) => d.to || d.name); x.free = ['t', 'e', 'n', 'r'].find((n) => !taken.get(s).has(n) && !own.includes(n)); }   /* a name nothing in it reads */
  if (marks.size) T.forEach((x, i) => { if (x.k === 'w' && marks.has(x.t) && marked(T, i)) put.set(i, marks.get(x.t)); });
  arrows(T, put, made(T, refs));
  for (const i of asked(T)) { const to = tightSelector(T[i].t); if (to !== T[i].t) put.set(i, to); }
  dom(T, put);
  T.forEach((x, i) => { if (x.k === 'n' && /^0\.\d/.test(x.t)) put.set(i, x.t.slice(1)); });   /* 0.5 is .5 */
  let out = '', from = 0;
  T.forEach((x, i) => { out += (x.nl ? broken(T[i - 1], x) : x.tight ? '' : null) ?? src.slice(from, x.at); out += put.has(i) ? put.get(i) : x.t; from = x.at + x.t.length; });
  return out + src.slice(from);
}
/* Round 162 (to make room for 3.0): calls the page itself reads the same way.
   setAttribute writes whatever it is given as words, so 'true' is !0 and '0' is 0.
   el.setAttribute('tabindex', '-1') is el.tabIndex=-1, and list.appendChild(x) is list.append(x), where nothing asks for the answer: a statement of
   its own, from the start of the chain it stands on to its semicolon or brace. One whose answer is used, returned or gone on from stays.
   e.target.closest && e.target.closest(x) is e.target.closest?.(x): what has no closest answers undefined either way. Only where the whole
   answer is taken as it is (a sign or a property after it, or a ! before it, would belong to another part of it).
   v == null ? 0 : v and v != null ? v : 0 are v??0, for a name or a property of one, where the choice stands by itself and the other answer has no
   && || ? = or comma of its own (?? may not stand beside the first two). A catch whose name nothing reads has none */
function dom(T, put) {
  const from = new Map(), to = new Map(), open = [], is = (i, re) => T[i]?.k === 'p' && re.test(T[i].t);
  T.forEach((x, i) => { if (is(i, /^[([{]$/)) open.push(i); else if (is(i, /^[)\]}]$/)) { const o = open.pop(); from.set(i, o); to.set(o, i); } });
  /* the word at i, .name( … ), is called in a statement of its own */
  const alone = (i) => {
    const end = to.get(i + 1) + 1; if (!is(end, /^[;}]$/) || T[end].obj) return false;
    let j = i - 2;   /* back over a.b(c)[d] to the word it starts with */
    for (;;) { while (is(j, /^[)\]]$/)) j = from.get(j) - 1; if (T[j]?.k !== 'w') return false; if (!is(j - 1, /^\.$/)) break; j -= 2; }
    return is(j - 1, /^[;{}]$/) ? !T[j - 1].obj : is(j - 1, /^\)$/) ? /^(if|for|while)$/.test(T[from.get(j - 1) - 1]?.t) : T[j - 1]?.t === 'else';
  };
  /* the end of a.b.c from i, and whether the same words stand again at k */
  const chain = (i) => { if (T[i]?.k !== 'w' || RESERVED.has(T[i].t) && T[i].t !== 'this') return -1; while (is(i + 1, /^\.$/) && T[i + 2].k === 'w') i += 2; return i; };
  const same = (i, e, k) => { for (let n = 0; n <= e - i; n++) if (T[k + n]?.t !== T[i + n].t) return false; return !is(k + e - i + 1, /^(\.|\(|\[|\?\.)$/); };
  /* one plain answer from i: where it ends, or -1 */
  const answer = (i) => { const at = i; for (; !is(i, /^[),;:\]}]$/); i++) { if (!T[i] || i > at && T[i].nl || is(i, /^(&&|\|\||\?\??|=|[^=!<>]=|=>|\{)$/) || T[i].k === 'w' && T[i].t === 'function') return -1; if (is(i, /^[([]$/)) i = to.get(i); } return i > at ? i : -1; };
  T.forEach((x, i) => {
    if (x.t === 'catch' && x.k === 'w' && T[i + 1].t === '(' && !(T[i - 1].t === '.')) {
      const name = T[i + 2].t; let used = false; for (let k = i + 4; k < to.get(i + 4); k++) if (T[k].k === 'w' && T[k].t === name) used = true;
      if (!used) for (const k of [1, 2, 3]) put.set(i + k, ''); return;
    }
    if (x.k === 'w' && (is(i - 1, /^([=(,:[?]|=>)$/) || T[i - 1]?.t === 'return')) {
      const e = chain(i); if (e < 0 || !is(e + 1, /^[!=]=$/) || T[e + 2].t !== 'null' || !is(e + 3, /^\?$/)) return;
      const q = e + 4; let a, z;
      if (T[e + 1].t === '==') { a = q; z = answer(a); if (z < 0 || !is(z, /^:$/) || !same(i, e, z + 1) || !is(z + e - i + 2, /^[),;\]}]$/)) return; for (let k = e + 1; k < q; k++) put.set(k, k === q - 1 ? '??' : ''); for (let k = z; k <= z + e - i + 1; k++) put.set(k, ''); } 
      else { const c = q + e - i + 1; if (!same(i, e, q) || !is(c, /^:$/)) return; z = answer(c + 1); if (z < 0 || is(z, /^:$/)) return; for (let k = e + 1; k <= c; k++) put.set(k, k === c ? '??' : ''); }
    }
  });
  T.forEach((x, i) => {
    if (x.k !== 'w' || !is(i - 1, /^\.$/)) return;
    if (x.t === 'closest' && is(i + 1, /^&&$/)) {
      let j = i - 2; while (is(j - 1, /^\.$/) && T[j - 2].k === 'w') j -= 2;
      const n = i - j + 1;
      if (T[j].k !== 'w' || !(is(j - 1, /^(=|\(|,|;|:|&&|\|\|)$/) || T[j - 1]?.t === 'return')) return;
      for (let k = 0; k < n; k++) if (T[i + 2 + k]?.t !== T[j + k].t) return;
      if (!is(i + 2 + n, /^\($/) || !is(to.get(i + 2 + n) + 1, /^(\)|,|;|\}|&&|\|\|)$/)) return;
      for (let k = 0; k < n; k++) put.set(i + 2 + k, ''); put.set(i + 1, '?.'); return;
    }
    if (!is(i + 1, /^\($/)) return;
    if (x.t === 'setAttribute' && T[i + 2].k === 's' && is(i + 3, /^,$/) && T[i + 4].k === 's' && is(i + 5, /^\)$/)) {
      const v = T[i + 4].t.slice(1, -1), n = /^(-1|0|[1-9]\d?)$/.test(v);
      if (n && T[i + 2].t.slice(1, -1) === 'tabindex' && alone(i)) { put.set(i, 'tabIndex='); for (const k of [1, 2, 3, 5]) put.set(i + k, ''); }
      if (n || /^(true|false)$/.test(v)) put.set(i + 4, n ? v : v === 'true' ? '!0' : '!1');
    } else if (x.t === 'appendChild' && alone(i)) put.set(i, 'append');
  });
}

/* Round 156 (to make room, decision 0150): what a line break that is still there says by itself, or null where it has to stay. After the }
   of a block or a declared function it says nothing; after the } of a value (an object, a function that is one) before a word it is the
   semicolon the language puts there. Nor does it say anything after a + (unless another comes) or before : ? , ) and ]. */
function broken(p, x) {
  if (!p) return null;
  if (p.k === 'p' && p.t === '+' && !x.t.startsWith('+') || x.k === 'p' && /^[:?,)\]]$/.test(x.t)) return '';
  if (p.k !== 'p' || p.t !== '}' || x.k !== 'w' || /^(in|instanceof|of)$/.test(x.t)) return null;
  return p.value ? ';' : '';
}

/* what is made with new: an arrow cannot be. new a name: every function with no name that is put in that name (or a property of that name) stays one.
   A local name that gets none that can be seen (var P = pick(); new P()) stops the build, unless it is a function with a name of its own */
function made(T, refs) {
  const names = new Set(), whole = new Set(), of = new Map(refs.map((r) => [r.i, r.def]));
  T.forEach((x, i) => { if (x.k === 'w' && x.t === 'function' && T[i + 1].k === 'w') whole.add(T[i + 1].t); });
  T.forEach((x, i) => {
    if (x.k !== 'w' || x.t !== 'new' || T[i + 1].k !== 'w' || (T[i - 1]?.k === 'p' && /^\??\.$/.test(T[i - 1].t))) return;
    let j = i + 1; while (T[j + 1]?.t === '.') j += 2;
    const name = T[j].t, d = of.get(i + 1); names.add(name);
    if (j === i + 1 && d && !whole.has(name)) {
      const gets = T.flatMap((y, k) => (y.k === 'w' && y.t === name && T[k + 1]?.t === '=' ? [T[k + 2].t] : []));
      if (!gets.length || gets.some((t) => t !== 'function')) throw new Error('mangle: new ' + name + ': what it is cannot be seen, so it may have become an arrow');
    }
  });
  return names;
}

/* Round 156 (to make room, decision 0150): a function with no name that reads neither this nor arguments is written as an arrow, and one that
   only returns something as that something: function (x) { return x.id; } is x=>x.id. The same function to everyone who calls it: an arrow
   differs only in this, arguments, new and prototype, so one that has a name, is made with new, is called where it stands without brackets
   round it, or reads this or arguments (itself or in an arrow inside it) stays a function. One with no parameter is given one that nothing
   reads: t=> is shorter than ()=>, and gzip has seen it before (0.2 KB of the full bundle); only the function's length says 1. */
function arrows(T, put, made) {
  const close = new Map(), open = [];
  T.forEach((x, i) => { if (x.k !== 'p') return; if (/^[([{]$/.test(x.t)) open.push(i); else if (/^[)\]}]$/.test(x.t)) close.set(open.pop(), i); });
  const word = (i) => T[i] && T[i].k === 'w', is = (i, t) => T[i] && T[i].k === 'p' && T[i].t === t;
  for (let i = T.length - 1; i >= 0; i--) {   /* from the end, so what is inside is settled first */
    if (!word(i) || T[i].t !== 'function' || !is(i + 1, '(') || (i && T[i - 1].k === 'p' && /^\??\.$/.test(T[i - 1].t))) continue;
    const pe = close.get(i + 1), b = pe + 1, e = close.get(b), p = T[i - 1], q = T[e + 1];
    if (word(i - 1) && p.t !== 'return' || !p || q && q.k === 'p' && /^(\(|\[|\.|\?\.)$/.test(q.t)) continue;
    if (p.k === 'p' && /^[=:]$/.test(p.t) && made.has(T[i - 2].t)) continue;
    let own = true;
    for (let j = b; j < e && own; j++) { if (!word(j) || is(j - 1, '.') || is(j - 1, '?.')) continue; if (T[j].t === 'function' && !T[j].arrow) j = close.get(close.get(T[j + 1].t === '(' ? j + 1 : j + 2) + 1); else if (/^(this|arguments)$/.test(T[j].t)) own = false; }
    if (!own) {
      /* what stays a function and is a value by its name in an object, { draw: function () { … } }, is written as a method: { draw() { … } }.
         The same to everyone who calls it; only new could tell, and what is made with new is never kept in an object */
      if (p.key && q && /^[,}]$/.test(q.t)) { put.set(i - 1, ''); put.set(i, ''); }
      continue;
    }
    /* an arrow binds less than any operator: brackets round it beside one. A line break after it ends it only where what follows cannot go on: an
       operator on the next line does */
    const free = p.k === 'w' || /^([(,=:?[{};]|=>)$/.test(p.t), after = !q || (q.k === 'p' ? /^[),;\]}:]$/.test(q.t) || q.nl && /^(\{|!|~|\+\+|--)$/.test(q.t) : q.nl && !/^(in|instanceof|of)$/.test(q.t)), wrap = !(free && after);
    T[i].arrow = true;
    const none = pe - i === 2 && T[i].free, one = pe - i === 3 || none;   /* one parameter needs no brackets */
    put.set(i, wrap ? '(' : ''); if (one) put.set(i + 1, none || '');
    put.set(pe, one ? '=>' : ')=>');
    /* { return x } with nothing else in it */
    let bare = word(b + 1) && T[b + 1].t === 'return' && b + 2 < e;
    for (let j = b + 2; bare && j < e; j++) { if (T[j].nl || is(j, ';')) bare = false; if (T[j].k === 'p' && close.has(j)) j = close.get(j); }
    if (bare) {
      let comma = false; for (let j = b + 2; j < e; j++) { if (is(j, ',')) comma = true; if (T[j].k === 'p' && close.has(j)) j = close.get(j); }
      const round = comma || is(b + 2, '{');
      put.set(b, ''); put.set(b + 1, round ? '(' : ''); if (T[b + 2]) T[b + 2].tight = true; put.set(e, (round ? ')' : '') + (wrap ? ')' : ''));
    } else if (wrap) put.set(e, '})');
  }
}
