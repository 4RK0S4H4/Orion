/* What a page's own scripts write (round 159): the s4- classes and icon names in the markup and attributes a script builds, read
   from its source for a run with no browser. An app draws most of its rows from a script, so the markup alone says little.
   Only what is certain is read, so a name found here is written whenever that line runs:
     markup      class="…" and data-icon="…" after a <tag in a string or a template literal, also joined with +
     attributes  el.className = '…', el.classList.add('…') and .toggle('…'), el.setAttribute('class' or 'data-icon', '…'),
                 el.dataset.icon = '…', S4.icon.set(el, '…')
     a choice    late ? 'a' : 'b' counts as both, where both are plain strings
     a helper    function icon(name) { return '<span class="s4-icon" data-icon="' + name + '"></span>'; } called as icon('add')
   A name put together from parts ('s4-' + kind, `s4-${kind}`), taken from data or changed afterwards (.replace) is left alone: only
   a browser knows it. Comments and regular expressions are skipped. No dependencies. */

const HOLE = /\uE000(\d+)\uE001/g, NAME = /^s4-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ID = '[A-Za-z_$][\\w$]*';

/* the code with every string and template literal taken out (\uE002n\uE003 stands for the nth) and its comments and regular expressions blank */
function lex(code) {
  const lits = [];
  const read = (i, until) => {   /* reads code from i to the closing } of a template's ${…} (until) or the end */
    let out = '', prev = '', depth = 0;
    while (i < code.length) {
      const c = code[i], d = code[i + 1];
      if (until && c === '}' && !depth) return [out, i + 1];
      if (c === '/' && d === '*') { const e = code.indexOf('*/', i + 2); i = e < 0 ? code.length : e + 2; out += ' '; continue; }
      if (c === '/' && d === '/') { const e = code.indexOf('\n', i); i = e < 0 ? code.length : e; continue; }
      if (c === '"' || c === "'") {
        let j = i + 1, s = '';
        while (j < code.length && code[j] !== c && code[j] !== '\n') { if (code[j] === '\\') { s += code[j + 1] === 'n' ? '\n' : code[j + 1] || ''; j += 2; } else s += code[j++]; }
        out += `\uE002${lits.push({ parts: [s], at: i }) - 1}\uE003`; i = j + 1; prev = c; continue;
      }
      if (c === '`') {
        const parts = ['']; let j = i + 1;
        const n = lits.push({ parts, at: i }) - 1;
        while (j < code.length && code[j] !== '`') {
          if (code[j] === '\\') { parts[parts.length - 1] += code[j + 1] || ''; j += 2; continue; }
          if (code[j] === '$' && code[j + 1] === '{') { const [inner, end] = read(j + 2, true); parts.push({ code: inner }, ''); j = end; continue; }
          parts[parts.length - 1] += code[j++];
        }
        out += `\uE002${n}\uE003`; i = j + 1; prev = c; continue;
      }
      if (c === '/' && (prev === '' || /[(,=:[!&|?{};+\-*%<>~^]/.test(prev) || /\b(return|typeof|case|in|of|void|delete|new)\s*$/.test(out.slice(-12)))) {
        let j = i + 1, set = false;
        while (j < code.length && code[j] !== '\n') { const x = code[j]; if (x === '\\') { j += 2; continue; } if (x === '[') set = true; else if (x === ']') set = false; else if (x === '/' && !set) break; j++; }
        if (code[j] === '/') { out += ' 0 '; i = j + 1; prev = '/'; continue; }
      }
      if (c === '{') depth++; else if (c === '}') depth--;
      out += c; if (!/\s/.test(c)) prev = c; i++;
    }
    return [out, i];
  };
  return { text: read(0, false)[0], lits };
}

const LIT = /\uE002(\d+)\uE003/;
const CHOICE = new RegExp(`^(?:[^?:]*\\?\\s*\\uE002\\d+\\uE003\\s*:\\s*)+\\uE002\\d+\\uE003$`);

export function writtenParts(code) {
  const { text, lits } = lex(code), out = [], seen = new Set(), holes = [];
  const lineOf = (at) => code.slice(0, at).split('\n').length;
  const add = (kind, name, at) => { const k = kind + ' ' + name; if (!seen.has(k)) { seen.add(k); out.push({ kind, name, line: lineOf(at) }); } };
  const bare = (s) => { let t = s.trim(); while (/^\([\s\S]*\)$/.test(t) && close(t, 0) === t.length - 1) t = t.slice(1, -1).trim(); return t; };
  function close(t, i) { let d = 0; for (let j = i; j < t.length; j++) { if ('([{'.includes(t[j])) d++; else if (')]}'.includes(t[j]) && !--d) return j; } return t.length; }
  const whole = (n) => (lits[n].parts.length === 1 ? lits[n].parts[0] : null);
  /* what an expression can come to, when every way out is a plain string; else null */
  const values = (expr) => {
    const t = bare(expr); let m;
    if ((m = new RegExp(`^${LIT.source}$`).exec(t))) { const w = whole(+m[1]); return w === null ? null : [w]; }
    if (!CHOICE.test(t)) return null;
    /* the strings that are answers: after each ? or :, not the ones a condition compares with */
    const all = [...t.matchAll(/[?:]\s*\uE002(\d+)\uE003/g)].map((x) => whole(+x[1]));
    return all.includes(null) ? null : all;
  };
  const hole = (expr) => `\uE000${holes.push({ expr: bare(expr), values: values(expr) }) - 1}\uE001`;
  const lit = (n) => lits[n].parts.map((p) => (typeof p === 'string' ? p : hole(p.code))).join('');

  /* a run: a literal and what is joined to it with +, as one string with holes */
  const runs = [], scan = (t) => {
    let i = 0;
    while (i < t.length) {
      const m = LIT.exec(t.slice(i)); if (!m) return;
      const start = i + m.index, first = +m[1]; let s = lit(first), j = start + m[0].length;
      const joined = /[^+]\+\s*$/.test(t.slice(0, start)) || /\+=\s*$/.test(t.slice(0, start));
      if (joined) s = hole('?') + s;
      let changed = false;
      const after = () => /^\s*(\.|\[|\()/.test(t.slice(j));
      if (after()) changed = true;
      const inner = [];
      while (!changed) {
        const p = /^\s*\+(?![+=])\s*/.exec(t.slice(j)); if (!p) break;
        j += p[0].length;
        let k = j, d = 0;
        for (; k < t.length; k++) { const c = t[k]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d) break; d--; } else if (!d && (/[,;?:]/.test(c) || (c === '+' && k > j) || (c === '\n' && /^\s*(var|let|const|return|if|for|\}|[A-Za-z_$][\w$.]*\s*(=|\())/.test(t.slice(k)) && t.slice(j, k).trim()))) break; }
        const e = t.slice(j, k), one = new RegExp(`^\\s*${LIT.source}\\s*$`).exec(e);
        if (one) s += lit(+one[1]); else { s += hole(e); inner.push(e); }
        j = k;
      }
      runs.push({ s, at: lits[first].at, start, end: j, t, changed });
      inner.forEach(scan);
      i = Math.max(j, start + m[0].length);
    }
  };
  scan(text);
  for (const l of lits) for (const p of l.parts) if (typeof p !== 'string') scan(p.code);

  /* the names of one attribute's value that are certain */
  const names = (value) => {
    const hs = [...value.matchAll(HOLE)].map((m) => holes[+m[1]].values);
    if (hs.every(Boolean) && hs.reduce((n, v) => n * v.length, 1) <= 32) {
      let all = [''], i = 0, last = 0;
      for (const m of value.matchAll(HOLE)) { const before = value.slice(last, m.index); all = all.flatMap((x) => hs[i].map((v) => x + before + v)); last = m.index + m[0].length; i++; }
      return all.flatMap((x) => (x + value.slice(last)).split(/\s+/));
    }
    return value.split(/\s+/).flatMap((x) => { const one = /^\uE000(\d+)\uE001$/.exec(x); return one ? (holes[+one[1]].values || []).flatMap((v) => v.split(/\s+/)) : x.includes('\uE000') ? [] : [x]; });
  };
  const say = (kind, value, at) => { for (const n of names(value)) if (kind === 'class' ? NAME.test(n) : /^[a-z0-9][a-z0-9-]*$/.test(n)) add(kind, n, at); };

  const helpers = [];
  for (const r of runs) {
    if (r.changed) continue;
    for (const m of r.s.matchAll(/\s(class|data-icon)=(["'])([^"']*)\2/g)) {
      if (!/<[a-z][\w-]*[^<]*$/i.test(r.s.slice(0, m.index))) continue;
      say(m[1] === 'class' ? 'class' : 'icon', m[3], r.at);
      const only = m[1] === 'data-icon' && /^\uE000(\d+)\uE001$/.exec(m[3]);
      if (only && !holes[+only[1]].values && new RegExp(`^${ID}$`).test(holes[+only[1]].expr)) helpers.push({ param: holes[+only[1]].expr, at: r.at });
    }
  }
  /* attributes set by name; the value is the run that starts there */
  const runAt = (i) => runs.find((r) => r.t === text && r.start === i && !r.changed);
  const set = (re, kind) => { for (const m of text.matchAll(re)) {
    const i = m.index + m[0].length, r = runAt(i);
    if (r && /^\s*([;,)\]}]|\n|$)/.test(text.slice(r.end)) ) { say(kind, r.s, r.at); continue; }
    const end = /[;\n]/.exec(text.slice(i)), e = text.slice(i, end ? i + end.index : undefined).replace(/\)\s*$/, ''), v = values(e);
    if (v) v.forEach((x) => say(kind, x, m.index && lits[+LIT.exec(e)[1]].at));
  } };
  set(/\.className\s*\+?=(?!=)\s*/g, 'class');
  set(/\.dataset\.icon\s*=(?!=)\s*/g, 'icon');
  set(new RegExp(`\\bS4\\.icon\\.set\\(\\s*[^,()]*(?:\\([^()]*\\)[^,()]*)*,\\s*`, 'g'), 'icon');
  for (const m of text.matchAll(/\.setAttribute\(\s*(?=\uE002)/g)) {
    const i = m.index + m[0].length, a = LIT.exec(text.slice(i)), what = whole(+a[1]); if (what !== 'class' && what !== 'data-icon') continue;
    const comma = /^\s*,\s*/.exec(text.slice(i + a[0].length)); if (!comma) continue;
    const from = i + a[0].length + comma[0].length, r = runAt(from), kind = what === 'class' ? 'class' : 'icon';
    if (r && /^\s*\)/.test(text.slice(r.end))) { say(kind, r.s, r.at); continue; }
    const v = values(text.slice(from, close('(' + text.slice(from), 0) + from - 1)); if (v) v.forEach((x) => say(kind, x, lits[+a[1]].at));
  }
  for (const m of text.matchAll(/\.classList\.(add|toggle)\(\s*((?:\uE002\d+\uE003\s*,?\s*)+)/g)) {
    const ls = [...m[2].matchAll(/\uE002(\d+)\uE003/g)].slice(0, m[1] === 'toggle' ? 1 : undefined), more = /^\s*[+.]/.test(text.slice(m.index + m[0].length));
    ls.forEach((x, i) => { const w = whole(+x[1]); if (w !== null && !(more && i === ls.length - 1)) say('class', w, lits[+x[1]].at); });
  }
  /* an icon helper: the nearest function before the markup that takes that parameter; defined once in this file, and called with a plain string */
  for (const h of helpers) {
    const pos = text.indexOf(`\uE002${lits.findIndex((l) => l.at === h.at)}\uE003`); if (pos < 0) continue;
    let best = null;
    for (const re of [new RegExp(`\\bfunction\\s+(${ID})\\s*\\(([^()]*)\\)`, 'g'), new RegExp(`\\b(${ID})\\s*=\\s*(?:function\\s*)?\\(([^()]*)\\)\\s*(?:=>)?`, 'g'), new RegExp(`\\b(${ID})\\s*=\\s*(${ID})\\s*=>`, 'g')])
      for (const m of text.matchAll(re)) if (m.index < pos && (!best || m.index > best.index)) best = { index: m.index, name: m[1], params: m[2].split(',').map((x) => x.replace(/=[\s\S]*/, '').trim()), end: m.index + m[0].length };
    if (!best || !best.params.includes(h.param)) continue;
    const body = /^\s*\{/.exec(text.slice(best.end)); if (body && close(text, best.end + body[0].length - 1) < pos) continue;
    const esc = best.name.replace(/\$/g, '\\$');
    if ((text.match(new RegExp(`(?:\\bfunction\\s+${esc}\\s*\\(|(?<![\\w$.])${esc}\\s*=(?!=))`, 'g')) || []).length !== 1) continue;
    const k = best.params.indexOf(h.param), all = [text, ...lits.flatMap((l) => l.parts.filter((p) => typeof p !== 'string').map((p) => p.code))];
    for (const t of all) for (const m of t.matchAll(new RegExp(`(?<![\\w$.])${esc}\\s*\\(`, 'g'))) {
      if (t === text && m.index <= best.end && m.index >= best.index) continue;
      const open = m.index + m[0].length - 1, args = []; let d = 0, cur = '';
      for (const c of t.slice(open + 1, close(t, open))) { if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; if (c === ',' && !d) { args.push(cur); cur = ''; } else cur += c; }
      args.push(cur);
      const v = args[k] === undefined ? null : values(args[k]); if (v) v.forEach((x) => say('icon', x, lits[+LIT.exec(args[k])[1]].at));
    }
  }
  return out;
}
