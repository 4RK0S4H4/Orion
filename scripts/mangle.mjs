/* Shorter names for local variables in the .min.js files (round 148, decision 0138: to make room for the engine inside the
   core and site budgets; no dependency). It reads what scripts/minify.mjs wrote and renames parameters, var names and catch
   names to one or two letters, scope by scope; everything else stays: function names (so a profile or an error of a finished
   app still says paint() or edgesOf()), S4 (tools read what a file writes to S4.*), properties, globals, labels, strings. It knows the language Orion's scripts are written in
   (function and var; no let, const, class, arrow function, destructuring or template) and throws on anything else, so the
   build stops instead of guessing. The build compiles every output; tests/mangle.mjs runs the cases that go wrong easily, and
   round 148 parsed every bundle before and after with a full JavaScript parser: the same syntax trees, each name bound to the
   same declaration. */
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
  const declare = (s, name, keep) => { if (!s.names.has(name)) s.names.set(name, { name, keep: !!keep || s === top || name === 'S4', n: 0 }); else if (keep) s.names.get(name).keep = true; };
  const fnOf = (s) => { while (!s.fn) s = s.parent; return s; };
  const stack = [];   /* { c: '{' block, 'o' object, '(' or '[', back: the scope to return to, vars: a var statement runs at this depth */
  let vars = null, want = false, casing = [], next = null;   /* next: the scope the coming { opens */
  const start = (i) => { const p = T[i - 1]; return !p || T[i].nl && !(p.k === 'p' && !/^[)\]}]$/.test(p.t)) || (p.k === 'p' && (p.t === ';' || (p.t === '{' && !T[i - 1].obj) || (p.t === '}' && !T[i - 1].obj) || p.t === ')' || p.casing)) || (p.k === 'w' && (p.t === 'else' || p.t === 'do')); };
  for (let i = 0; i < T.length; i++) {
    const x = T[i], p = T[i - 1], q = T[i + 1], box = stack[stack.length - 1];
    if (vars && vars.depth === stack.length && x.nl && !want && start(i)) vars = null;   /* a var statement a line break ended */
    if (x.k === 'p') {
      if (vars && want && vars.depth === stack.length) throw new Error('mangle: a var that is not a name at ' + x.at);
      if (x.t === '{') {
        const obj = !next && !(!p || p.casing || (p.k === 'p' ? /^[;{)}]$/.test(p.t) && !p.obj || p.t === ')' : p.k === 'w' && /^(else|do|try|finally)$/.test(p.t)));
        x.obj = obj; stack.push({ c: obj ? 'o' : '{', back: cur, vars }); vars = null; if (next) { cur = next; next = null; }
      } else if (x.t === '(' || x.t === '[') { stack.push({ c: x.t, back: cur, vars }); vars = null; }
      else if (/^[)\]}]$/.test(x.t)) { const b = stack.pop(); if (!b) throw new Error('mangle: unbalanced at ' + x.at); x.obj = b.c === 'o'; if (x.t === '}') cur = b.back; vars = b.vars; if (b.keepScope) next = b.keepScope; }
      else if (x.t === ';') { if (vars && vars.depth === stack.length) vars = null; }
      else if (x.t === ',') { if (vars && vars.depth === stack.length) want = true; }
      else if (x.t === ':') { if (casing.length && casing[casing.length - 1] === stack.length) { casing.pop(); x.casing = true; } }
      continue;
    }
    if (x.k !== 'w') continue;
    if (p && (p.t === '.' || p.t === '?.') && p.k === 'p') continue;   /* a property */
    if (box && box.c === 'o' && p.k === 'p' && (p.t === '{' || p.t === ',')) {   /* a key */
      if (q.t === ':') continue;
      if (q.t !== ',' && q.t !== '}') throw new Error('mangle: a method or accessor in an object: ' + x.t);
      refs.push({ i, scope: cur, short: true }); continue;
    }
    if (NOT.has(x.t)) throw new Error('mangle: ' + x.t);
    if (x.t === 'function') {
      const st = start(i), f = scope(cur, true); let j = i + 1;
      if (T[j].k === 'w') { declare(st ? fnOf(cur) : f, T[j].t, true); refs.push({ i: j, scope: st ? cur : f }); j++; }
      if (T[j].t !== '(') throw new Error('mangle: a function at ' + x.at);
      for (j++; T[j].t !== ')'; j++) if (T[j].k === 'w') { declare(f, T[j].t); refs.push({ i: j, scope: f }); } else if (T[j].t !== ',') throw new Error('mangle: a parameter that is not a name at ' + T[j].at);
      next = f; i = j; T[j].fn = true; continue;
    }
    if (x.t === 'catch') { if (q.t !== '(') continue; const s = scope(cur, false); declare(s, T[i + 2].t); refs.push({ i: i + 2, scope: s }); next = s; i += 3; continue; }
    if (x.t === 'var') { vars = { depth: stack.length }; want = true; continue; }
    if (x.t === 'case' || x.t === 'default') { casing.push(stack.length); continue; }
    if (RESERVED.has(x.t)) { if ((x.t === 'in' || x.t === 'of') && vars && vars.depth === stack.length) vars = null; continue; }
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

const LETTERS = 'etnriaoscludpfhmvgybwxkEATNRIOSCLUDPFHMVGYBWX_$jqzKJQZ', nameAt = (i) => (i < LETTERS.length ? LETTERS[i] : LETTERS[(i / LETTERS.length | 0) - 1] + LETTERS[i % LETTERS.length]);
export function mangle(src) {
  const { T, scopes, refs } = analyze(src), taken = new Map(scopes.map((s) => [s, new Set()]));
  /* a scope may not use a name that it, or a scope inside it, reads from outside: noted as each outer scope is named */
  const uses = new Map();
  for (const r of refs) { if (r.def && !r.def.keep) { (uses.get(r.def) || uses.set(r.def, new Set()).get(r.def)).add(r.scope); continue; } for (let s = r.scope; s && (!r.in || s !== r.in.parent); s = s.parent) taken.get(s).add(T[r.i].t); }
  for (const s of scopes) {
    const no = taken.get(s); let at = 0;
    for (const d of [...s.names.values()].filter((d) => !d.keep).sort((a, b) => b.n - a.n)) {
      do d.to = nameAt(at++); while (no.has(d.to) || RESERVED.has(d.to));
      for (const u of uses.get(d) || []) for (let k = u; k !== s; k = k.parent) taken.get(k).add(d.to);
    }
  }
  let out = '', from = 0;
  for (const r of refs.sort((a, b) => a.i - b.i)) { const x = T[r.i]; if (!r.def || !r.def.to || r.def.to === x.t) continue; out += src.slice(from, x.at) + (r.short ? x.t + ':' : '') + r.def.to; from = x.at + x.t.length; }
  return out + src.slice(from);
}
