/* Orion's minifier (no dependencies), used by scripts/build.mjs for every .min file.
   CSS: comments and spare whitespace out; no space after a declaration's colon, after a comma, around > and ~, before
   !important; strings are untouched; spaces around + and - stay (calc() needs them).
   JS: a small tokenizer (strings, template literals with ${} inside, regular expressions, comments) that keeps every line
   break, so automatic semicolon insertion is exactly as in the source, and inside a line keeps a space only where two tokens
   would otherwise join (two words, + +, - -, a slash before / or *, a number before a dot). Issue 109 checked it by parsing
   the source and the output of every bundle with a full JavaScript parser: the same syntax tree; the build compiles every
   output too (node:vm), so a tokenizer mistake can never ship. A semicolon right before } is dropped (round 0070); a line break after ), ], } or a quoted string before a word goes
   wherever the script still compiles (round 0072). Round 108 (to make room, decision 0107): true and false become !0 and !1
   (the same values; never after a dot or before a colon, dot, bracket or parenthesis), a double-quoted string with no '
   and no escape is single-quoted (gzip finds more repeats), and { name: name } is written { name }; the syntax tree then
   differs only in those literals and shorthand properties, and the build still compiles every output.
   Round 148 (to make room, decision 0138): local variables get one or two letters (scripts/mangle.mjs); function names stay.
   Round 114 (to make room, decision 0114): back-to-back var statements in one block are one statement (var a = 1, b = 2);
   checked then with a full parser on every bundle: the syntax trees are the same once sibling var statements are joined.
   CSS (round 108): no spaces round * and / in a value, nor round + between selectors; an attribute value that is a plain
   name loses its quotes ([data-theme=dark]). Round 125: outline:none is written outline:0 and the background shorthand's
   transparent is none (both set the same values). Round 131 (to make room, decision 0127): a linear() easing whose stops are
   evenly spaced (the springs: 0, then 2.5%, 5%, ... 97.5%, 1) loses its percentages; CSS Easing places stops without an input
   evenly between their neighbours, the first at 0% and the last at 100%, so it is the same curve (tests/regress.mjs samples
   both). A linear() with any other spacing is left as written. Round 153: back-to-back @media, @container or @supports blocks
   with the same condition are one block; so are two rules in a row with the same selector, or with the same declarations; ::before and ::after
   take one colon (the same boxes), and a width or height condition loses its spaces. */
import { Script } from 'node:vm';
import { mangle } from './mangle.mjs';

/* Orion's private properties (--_name) that only its own stylesheets mention are written --_0, --_1, ... --_0a in the .min files, one
   list for every bundle so the packs of a lean app agree (round 153). keep: text of everything else that may read or set one (the
   scripts, the checkers, the READMEs); a name found there stays. A digit after --_ is never written by hand, so an app's own
   --_x cannot meet one */
let short = new Map();
export function shortNames(css, keep) {
  const NAME = /--_[a-zA-Z][\w-]*/g, kept = new Set(keep.match(NAME) || []), n = new Map();
  const parts = [...keep.matchAll(/(--_[\w-]*)['"`]\s*\+|(--_[\w-]*)\$\{/g)].map((m) => m[1] || m[2]);   /* a script that puts a name together ('--_w' + n) keeps every name that starts so */
  for (const [m] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(NAME)) if (!kept.has(m) && !parts.some((p) => m.startsWith(p))) n.set(m, (n.get(m) || 0) + 1);
  short = new Map([...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k], i) => [k, '--_' + (i < 10 ? i : Math.floor((i - 10) / 36) + ((i - 10) % 36).toString(36))]));
}
export function minCss(css) {
  const keep = [];
  css = css.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, (s) => `\u0000${keep.push(s) - 1}\u0000`);
  css = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/linear\(([^()]*)\)/g, evenLinear)
    .replace(/\s*([{};])\s*/g, '$1').replace(/;}/g, '}').replace(/,\s+(?=[^{}]*\{)/g, ',').trim()
    .replace(/: /g, ':').replace(/, /g, ',').replace(/\s*>\s*/g, '>').replace(/\s*~\s*/g, '~').replace(/ !important/g, '!important')
    .replace(/([\s:(,/]-?)0\.(\d)/g, '$1.$2')
    .replace(/([{;])([^{};]*)(?=[;}])/g, (m, a, d) => a + d.replace(/ ([*/]) /g, '$1'))
    .replace(/([^{};]*)(?=\{)/g, (sel) => (sel[0] === '@' ? sel : sel.replace(/ \+ /g, '+')))
    .replace(/([{;])outline:none(?=[;}!])/g, '$1outline:0').replace(/([{;])background:transparent(?=[;}!])/g, '$1background:none')
    .replace(/#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3(?![\w-])/gi, '#$1$2$3')
    .replace(/::(before|after)\b/g, ':$1').replace(/\((width|height) ([<>]=?) /g, '($1$2').replace(/@media \(/g, '@media(');   /* the same values, shorter (round 125) */
  css = css.replace(/--_[a-zA-Z][\w-]*/g, (m) => short.get(m) || m);
  return mergeRules(mergeSame(mergeLayers(css))).replace(/(=?)\u0000(\d+)\u0000(\]?)/g, (m, eq, i, end) => eq + (eq && end && /^["']-?[A-Za-z_][\w-]*["']$/.test(keep[+i]) ? keep[+i].slice(1, -1) : keep[+i]) + end);
}
/* linear(0, a 2.5%, b 5%, ..., 1) -> linear(0,a,b,...,1) when every stop sits exactly at i/n of the way (decision 0127) */
function evenLinear(m, inner) {
  const pts = inner.split(',').map((p) => p.trim().split(' ')), n = pts.length - 1;
  if (n < 2 || pts[0].length !== 1 || pts[n].length !== 1) return m;
  for (let i = 1; i < n; i++) if (pts[i].length !== 2 || !/^-?[\d.]+%$/.test(pts[i][1]) || Math.abs(parseFloat(pts[i][1]) - (100 * i) / n) > 1e-9) return m;
  return `linear(${pts.map((p) => p[0]).join(', ')})`;
}
/* back-to-back top-level blocks of the same layer (one per component file) become one block: the same rules, in the same
   order, in the same layer */
function mergeLayers(css) {
  const blocks = []; let depth = 0, start = 0, head = null;
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (c === '{') { if (depth === 0) head = css.slice(start, i); depth++; }
    else if (c === '}') { depth--; if (depth === 0) { blocks.push([head, css.slice(start + head.length + 1, i)]); start = i + 1; } if (depth < 0) return css; }
    else if (c === ';' && depth === 0) { blocks.push([css.slice(start, i + 1), null]); start = i + 1; }
  }
  if (depth !== 0 || css.slice(start).trim()) return css;
  const out = [];
  for (const b of blocks) {
    const prev = out[out.length - 1];
    if (prev && prev[1] != null && b[1] != null && /^@layer [\w.-]+$/.test(b[0]) && prev[0] === b[0]) prev[1] += b[1];
    else out.push([b[0], b[1]]);
  }
  return out.map(([h, body]) => (body == null ? h : `${h}{${body}}`)).join('');
}

/* inside a layer (or a condition), back-to-back blocks of the same @media, @container or @supports become one: the same rules, in
   the same order, under the same condition (round 153) */
function mergeSame(css) {
  const out = []; let depth = 0, start = 0, head = '';
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (c === '{') { if (depth++ === 0) { head = css.slice(start, i); start = i + 1; } }
    else if (c === '}') {
      if (--depth !== 0) continue;
      let body = css.slice(start, i); start = i + 1;
      if (/^@(media|container|supports|layer)\b/.test(head)) body = mergeSame(body);
      const prev = out[out.length - 1];
      if (prev && prev[0] === head && /^@(media|container|supports)\b/.test(head)) prev[1] += body; else out.push([head, body]);
    } else if (c === ';' && depth === 0) { out.push([css.slice(start, i + 1), null]); start = i + 1; }
  }
  if (depth !== 0) return css;
  return out.map(([h, b]) => (b === null ? h : `${h}{${b}}`)).join('') + css.slice(start);
}

/* two rules in a row: the same selector takes both bodies, in order; the same declarations take both selectors. A selector with a
   vendor's or a new pseudo-element or class is left alone, since a browser that does not know one part drops the whole list */
function mergeRules(css) {
  const known = (s) => !/::|:-|:(?:state|open|popover-open|user-)/.test(s), rule = /([{}])([^{}@;]+)\{([^{}]*)\}(?=([^{}@;]+)\{([^{}]*)\})/g;
  for (let m; (m = rule.exec(css));) {
    const [, open, a, one, b, two] = m, at = m.index, end = at + m[0].length + b.length + two.length + 2;
    const joined = a === b ? `${a}{${one}${one && two ? ';' : ''}${two}}` : one === two && known(a) && known(b) ? `${a},${b}{${one}}` : '';
    if (joined) css = css.slice(0, at) + open + joined + css.slice(end);
    rule.lastIndex = joined ? at : end - b.length - two.length - 3;
  }
  return css;
}

const WORD = /[A-Za-z0-9_$\\\u0080-￿]/;
const IDENT = /^[A-Za-z_$][\w$]*$/;
const RESERVED = /^(this|null|true|false|new|typeof|void|delete|in|of|instanceof|function|class|return|var|let|const|if|else|for|while|do|switch|case|default|break|continue|try|catch|finally|throw|yield|await|import|export|super|with|debugger|enum)$/;
const BEFORE_REGEX = /^(return|typeof|instanceof|in|of|new|delete|void|throw|case|do|else|yield|await)$/;
const PUNCT = /^(>>>=|\.\.\.|===|!==|\*\*=|<<=|>>=|>>>|\?\?=|&&=|\|\|=|=>|==|!=|<=|>=|&&|\|\||\?\?|\?\.|\+\+|--|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|<<|>>|\*\*|[\s\S])/;

/* one line-preserving pass over a script; throws on anything it cannot read (the build then fails) */
const JOIN = true;
const JOINS = /^(?:[;{,([=:?!~^&|<*%]|=>|&&|\|\||\?\?|===?|!==?|<=|>=|\+=|-=|\*=|%=|&=|\|=|\^=|<<|>>>?)$/;   /* a line that ends in one of these cannot end a statement: its line break goes (also a multi-line comment after it) */
export function squeezeJs(src, words = false) {
  let out = '', i = 0, last = '', lastKind = '', space = false;
  /* round 126: out holds only the last few KB; the rest moves to parts. Every look back (the last character, a { name: name }
     pair, trailing spaces) reaches a few characters, and reading a character of one long growing string copied it whole each
     time (11 of the build's 23 seconds). The output is the same, byte for byte. */
  const parts = [];
  /* round 114 (to make room, decision 0114): back-to-back var statements in one block become one (var a = 1; var b = 2 is
     var a = 1, b = 2: the same bindings, hoisted the same). Only a var that starts a statement in a block (after ;, { or }
     or at the start), joined to the next var only across its own ; at the same depth, on the same line (a line break could
     have been a semicolon), never in a for head or the body of an if, else, loop or case */
  let depth = 0, varAt = -1, varSemi = false;
  const hist = [];   /* the last tokens emitted, for { name: name } */
  const n = src.length;
  const regexAllowed = () => {
    if (!last) return true;
    if (BEFORE_REGEX.test(last)) return true;
    if (last === ')' || last === ']' || last === '}' || last === '++' || last === '--') return false;
    return /[(,=:[!&|?{};+\-*%<>~^]$/.test(last);
  };
  const emit = (t, kind) => {
    if (space && out.length) {
      const a = out[out.length - 1], b = t[0];
      if (a !== '\n' && ((WORD.test(a) && WORD.test(b)) || (a === '+' && b === '+') || (a === '-' && b === '-') || (a === '/' && (b === '/' || b === '*')) || (/[0-9]/.test(a) && b === '.'))) out += ' ';
    }
    /* round 0070: a semicolon just before } goes (automatic semicolon insertion puts it back, the same syntax tree); an
       empty statement there (if (a);}) would not compile, and the build would stop */
    if (t === '}' && last === ';' && out[out.length - 1] === ';') out = out.slice(0, -1);
    /* round 108: { name: name } is { name } (the same object); only a whole word after { or , and before , or } */
    if ((t === ',' || t === '}') && hist.length >= 4) {
      const [a, b, c, d] = hist.slice(-4);
      if ((a.t === '{' || a.t === ',') && a.k === 'p' && b.k === 'w' && c.t === ':' && d.k === 'w' && b.t === d.t && IDENT.test(b.t) && !RESERVED.test(b.t) && out.endsWith(b.t + ':' + d.t)) {
        out = out.slice(0, -(d.t.length + 1)); hist.splice(-2, 2);
      }
    }
    if (kind === 'w' && t === 'var' && varSemi && last === ';' && out.endsWith(';')) { out = out.slice(0, -1) + ','; varSemi = false; varAt = depth; space = false; last = ','; lastKind = 'p'; hist.push({ t: ',', k: 'p' }); if (hist.length > 6) hist.shift(); return; }
    if (kind === 'w' && t === 'var') { varAt = (last === '' || last === ';' || last === '{' || last === '}') && lastKind === 'p' || last === '' ? depth : -1; varSemi = false; }
    else if (varSemi) { varSemi = false; varAt = -1; }
    if (!kind && /^[([{]$/.test(t)) depth++;
    if (!kind && /^[)\]}]$/.test(t)) { depth--; if (depth < varAt) varAt = -1; }
    if (!kind && t === ';' && depth === varAt) { varSemi = true; varAt = -1; }
    space = false; out += t; last = t; lastKind = kind || 'p';
    if (out.length > 4096) { parts.push(out.slice(0, -1024)); out = out.slice(-1024); }
    hist.push({ t, k: lastKind }); if (hist.length > 6) hist.shift();
  };
  const skipString = (j, q) => { j++; while (j < n && src[j] !== q) { if (src[j] === '\\') j++; if (src[j] === '\n' && q !== '`') throw new Error('unterminated string at ' + j); j++; } return j; };
  while (i < n) {
    const c = src[i];
    if (c === '\n') {
      /* a line that ends in a punctuator no statement can end with joins the next one: no line break there can be a
         semicolon (never after ), ], }, ++, --, a word, a string, a template or a regular expression) */
      if (JOIN && lastKind === 'p' && JOINS.test(last)) { space = true; i++; continue; }
      /* a line that starts with ) ] } , : ? or a dot is the same script joined to the one before it (a statement cannot start there, and automatic semicolon insertion adds nothing before it) */
      if (JOIN && /^[ \t]*(?:[)\]},:?]|\.(?!\d))/.test(src.slice(i + 1, i + 12))) { i++; continue; }
      /* round 0072: ), ], } or a quoted string, then a line that starts with a word, join too. Where that line break stood
         for a semicolon (the word could not follow), the joined script does not compile and minJs squeezes it again without
         this; where it compiles, the syntax tree is the same (no restricted production follows these tokens) */
      if (words && ((lastKind === 'p' && /^[)\]}]$/.test(last)) || (lastKind === 's' && /^['"]/.test(last))) && /^[ \t]*[A-Za-z_$]/.test(src.slice(i + 1, i + 40))) { i++; continue; }
      out = out.replace(/[ \t]+$/, ''); if (out.length && out[out.length - 1] !== '\n') { out += '\n'; varAt = -1; varSemi = false; } space = false; i++; continue;
    }
    if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v') { space = true; i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); if (e < 0) throw new Error('unterminated comment at ' + i); if (src.slice(i, e).includes('\n') && !(JOIN && lastKind === 'p' && JOINS.test(last))) { if (out.length && out[out.length - 1] !== '\n') { out += '\n'; varAt = -1; varSemi = false; } space = false; } else space = true; i = e + 2; continue; }
    if (c === '"' || c === "'") {
      const j = skipString(i, c); let t = src.slice(i, j + 1);
      if (c === '"' && !/['\\]/.test(t)) t = "'" + t.slice(1, -1) + "'";   /* round 108: one quote style; only a string with no ' and no escape */
      emit(t, 's'); i = j + 1; continue;
    }
    if (c === '`') {
      /* a template literal, with ${ … } that may hold strings, braces and templates of their own */
      let j = i + 1; const stack = ['`'];
      while (j < n && stack.length) {
        const d = src[j], top = stack[stack.length - 1];
        if (top === '`') {
          if (d === '\\') { j += 2; continue; }
          if (d === '`') { stack.pop(); j++; continue; }
          if (d === '$' && src[j + 1] === '{') { stack.push('{'); j += 2; continue; }
          j++; continue;
        }
        if (d === '{') stack.push('{'); else if (d === '}') stack.pop(); else if (d === '`') stack.push('`');
        else if (d === '"' || d === "'") j = skipString(j, d);
        j++;
      }
      if (stack.length) throw new Error('unterminated template at ' + i);
      emit(src.slice(i, j), 's'); i = j; continue;
    }
    if (c === '/' && regexAllowed()) {
      let j = i + 1, cls = false;
      while (j < n) { const d = src[j]; if (d === '\\') { j += 2; continue; } if (d === '\n') throw new Error('regular expression across a line at ' + i); if (d === '[') cls = true; else if (d === ']') cls = false; else if (d === '/' && !cls) break; j++; }
      j++; while (j < n && /[a-z]/.test(src[j])) j++;
      emit(src.slice(i, j), 'r'); i = j; continue;
    }
    if (WORD.test(c)) {
      let j = i; while (j < n && WORD.test(src[j])) j++; if (/[0-9]/.test(c)) while (j < n && /[0-9.eE_xXa-fA-F]/.test(src[j])) j++;
      const w = src.slice(i, j);
      /* round 108: true and false are !0 and !1 (the same values), never as a property (after a dot) or a key, and never
         before a colon, dot, bracket or parenthesis */
      if ((w === 'true' || w === 'false') && last !== '.' && last !== '?.' && !/^[ \t]*[:.[(]/.test(src.slice(j, j + 8))) { emit(w === 'true' ? '!0' : '!1', 'p'); i = j; continue; }
      emit(w, 'w'); i = j; continue;
    }
    const m = src.slice(i, i + 4).match(PUNCT)[0];
    emit(m); i += m.length;
  }
  return (parts.join('') + out).replace(/\n+/g, '\n').replace(/^\n/, '');
}

export function minJs(src) { const out = mangle(squeeze(src)); new Script(out); return out; }   /* compiles, or the build stops here */
function squeeze(src) {
  try { const out = squeezeJs(src, true).trimEnd() + '\n'; new Script(out); return out; } catch (e) { /* a line break that was a semicolon: squeezed again below, keeping it */ }
  const out = squeezeJs(src).trimEnd() + '\n';
  new Script(out);
  return out;
}
