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
   take one colon (the same boxes), and a width or height condition loses its spaces. Round 155 (to make room, decision 0149): the
   declarations of a rule stand in one order, so gzip finds the same runs again and again. A line never passes another that could
   override it or be overridden by it (FAMILIES below), and the build stops if one did. */
import { Script } from 'node:vm';
import { mangle, shortMarks as marksOf } from './mangle.mjs';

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
export const shortMarks = (js, keep) => marksOf(squeezeJs(js), keep);   /* its private properties, the same way (scripts/mangle.mjs) */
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
    .replace(/::(before|after)\b/g, ':$1').replace(/\((width|height) ([<>]=?) /g, '($1$2').replace(/@media \(/g, '@media(').replace(/\(forced-colors:active\)/g, '(forced-colors)').replace(/\(prefers-reduced-motion:reduce\)/g, '(prefers-reduced-motion)');   /* on or off: the feature by its name alone asks the same (round 156) */   /* the same values, shorter (round 125) */
  css = css.replace(/--_[a-zA-Z][\w-]*/g, (m) => short.get(m) || m);
  const plain = mergeSame(mergeLayers(css)).replace(/\{([^{}]*)\}/g, (m, body) => '{' + declarations(body).map(tight).join(';') + '}'), ordered = proven(plain, inOrder(plain));
  return mergeRules(gather(ordered)).replace(/(=?)\u0000(\d+)\u0000(\]?)/g, (m, eq, i, end) => eq + (eq && end && /^["']-?[A-Za-z_][\w-]*["']$/.test(keep[+i]) ? keep[+i].slice(1, -1) : keep[+i]) + end);
}
/* One order for the declarations of a rule. Order decides which of two declarations wins, so a line may only pass another when neither can
   touch what the other sets, in any browser and any state. Each property is in one FAMILY below, with everything it can override, reset or
   stand in for: a shorthand and its parts, logical and physical, a prefixed name and its own, a line and the fallback above it. A family's
   lines keep the sequence they were written in, whole; so whichever lines a browser drops, the same one wins. A property that is in no
   family, or in two, leaves its rule as it was written. The families themselves stand in the order that gzips best (tests/minify.mjs holds
   all of this: known-bad rules, every rule of the stylesheet read again, and every family against what three browsers say a property sets). */
/* font, all, grid, columns and line-clamp are left out on purpose: they set what several families hold */
export const FAMILIES = `text-wrap white-space
appearance
font-variant-caps font-variant-ligatures font-variant-numeric
font-feature-settings
src
font-smoothing
content
table-layout
caret-color
font-weight
font-family
scroll-snap-type
font-size
line-height
letter-spacing
text-size-adjust
user-select user-drag
osx-font-smoothing
color
clip clip-path
rotate
scale
position
translate
clear
inset inset-block inset-block-start inset-block-end inset-inline inset-inline-start inset-inline-end top right bottom left
isolation
font-style
shape-rendering
order
tab-size
initial-value
scroll-margin-block
app-region
overflow-wrap
text-fill-color
overflow-anchor
text-align
z-index
outline outline-color outline-offset
flex flex-basis flex-direction flex-flow flex-grow flex-shrink flex-wrap
color-scheme
syntax
vertical-align
display
caption-side
grid-area grid-auto-columns grid-auto-flow grid-auto-rows grid-column grid-row grid-template grid-template-areas grid-template-columns grid-template-rows
align-content align-items align-self justify-content justify-items justify-self place-content place-items
gap row-gap column-gap
font-synthesis font-synthesis-small-caps
scroll-padding-block scroll-padding-block-start scroll-padding-block-end scroll-padding-inline
resize
box-sizing
direction
unicode-bidi
hyphens
hyphenate-limit-chars
vector-effect
width height inline-size block-size min-width min-height min-inline-size min-block-size max-width max-height max-inline-size max-block-size
text-underline-offset
object-fit
border-radius border-end-end-radius border-end-start-radius border-start-end-radius border-start-start-radius
mask mask-composite mask-image mask-position mask-repeat mask-size
font-display
transform-box
background background-clip background-color background-image background-position background-repeat background-size
list-style list-style-type
padding padding-block padding-block-start padding-block-end padding-inline padding-inline-start padding-inline-end padding-top padding-right padding-bottom padding-left
backdrop-filter
border-spacing
tap-highlight-color
inherits
aspect-ratio
border border-block border-block-end border-block-end-width border-block-start border-block-start-color border-color border-inline-color border-inline-end border-inline-end-width border-inline-start border-width
box-shadow
container container-name container-type
text-indent
margin margin-block margin-block-start margin-block-end margin-inline margin-inline-start margin-inline-end margin-top
forced-color-adjust
filter
border-collapse
opacity
float
fill
stroke stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-opacity stroke-width
transition transition-delay
transform-origin
transform
scroll-behavior
overscroll-behavior overscroll-behavior-x
text-decoration text-decoration-thickness
accent-color
scrollbar-width
scroll-snap-align
touch-action
animation animation-timing-function
fill-opacity
scrollbar-color
visibility
contain
pointer-events
overflow overflow-x overflow-y
break-after break-inside
will-change
text-overflow
scrollbar-gutter
cursor
text-transform
touch-callout`.split('\n').map((l) => l.split(' '));
const CUSTOM = 30.5;   /* where a rule's own custom properties stand among them; in the sequence they were written in */
const PLACE = new Map(); FAMILIES.forEach((f, i) => f.forEach((p) => PLACE.set(p, PLACE.has(p) ? -1 : i)));
/* its family's place; a custom property is a family by itself; -1 is one nothing is known about */
export function familyOf(p) { if (p.startsWith('--')) return p; const i = PLACE.get(p.replace(/^-(webkit|moz)-/, '')); return i == null ? -1 : i; }
export function declarations(body) {   /* 'a:b;c:d(;)' -> ['a:b', 'c:d(;)'] */
  const d = []; let deep = 0, from = 0;
  for (let i = 0; i <= body.length; i++) { const c = body[i]; if (c === '(') deep++; else if (c === ')') deep--; else if ((c === ';' && !deep) || i === body.length) { if (i > from) d.push(body.slice(from, i)); from = i + 1; } }
  return d;
}
/* in a value (never a custom property's, which a script may read, nor a selector) no space is needed after a closing bracket unless a + or - of
   its own follows, and -1 times something is that times -1, the way it is mostly written. A size along or across the line, and a side before
   or after it, is written by its older name: in horizontal writing, all that Orion draws, both names are one property in the cascade (round 156) */
const OLD = [[/^(m(?:in|ax)-)?inline-size:/, '$1width:'], [/^(m(?:in|ax)-)?block-size:/, '$1height:'], [/^(margin|padding)-block-start:/, '$1-top:'], [/^(margin|padding)-block-end:/, '$1-bottom:'], [/^inset-block-start:/, 'top:'], [/^inset-block-end:/, 'bottom:']];
export function tight(d) {
  const i = d.indexOf(':'); if (/^(--|animation)/.test(d)) return d;   /* an animation's pattern keeps its spaces: check:motion reads it as written */
  for (const [re, to] of OLD) if (re.test(d)) return tight(d.replace(re, to));
  return d.slice(0, i) + d.slice(i).replace(/\) (?=[a-z#\d.%\u0000]|-[\w-])/gi, ')').replace(/calc\(-1\*(var\(--[\w-]+\))\)/g, 'calc($1*-1)');
}
const nameOf = (x) => x.slice(0, x.indexOf(':')).trim();
export function inOrder(css) {
  return css.replace(/\{([^{}]*)\}/g, (m, body) => {
    const d = declarations(body), f = d.map((x) => familyOf(nameOf(x)));
    if (d.length < 2 || f.includes(-1)) return m;
    const at = f.map((x) => (typeof x === 'string' ? CUSTOM : x)), out = d.map((x, i) => i).sort((a, b) => at[a] - at[b] || a - b).map((i) => d[i]);
    return '{' + LIKE.reduce(byValue, out).join(';') + '}';
  });
}
/* the color roles, the type scale, the corners and the syntax colors of a rule, each a long run of lines that cannot meet, stand by what they are set to, so equal
   values are neighbours (round 156); a name set twice leaves its run as it was written */
const LIKE = ['--md-sys-color-', '--md-sys-typescale-', '--md-sys-shape-', '--s4-syntax-'];
function byValue(d, start) {
  const run = d.filter((x) => x.startsWith(start)); if (run.length < 3 || new Set(run.map(nameOf)).size !== run.length) return d;
  const key = (x) => x.slice(x.indexOf(':')) + x; run.sort((a, b) => (key(a) < key(b) ? -1 : 1));
  return d.map((x) => (x.startsWith(start) ? run.shift() : x));
}
/* what must hold for one rule before and after: the same lines, and every family's in the same sequence. Says what does not */
export function sameWinners(before, after) {
  const by = (list) => { const o = new Map(); for (const x of list) { const f = familyOf(nameOf(x)), k = f === -1 ? 'unknown' : f; o.set(k, [...(o.get(k) || []), x]); } return o; };
  if (before.some((x) => familyOf(nameOf(x)) === -1) && before.join(';') !== after.join(';')) return 'a rule with an unknown property was moved around: ' + before.join(';');
  const a = by(before), b = by(after); if (before.length !== after.length || a.size !== b.size) return 'lines were lost or added: ' + before.join(';');
  for (const [k, v] of a) if (v.join(';') !== (b.get(k) || []).join(';')) return `${v.join('; ')} became ${(b.get(k) || []).join('; ')}`;
  return '';
}
/* the build stops on any of these (minCss runs it on every stylesheet it writes) */
function proven(before, after) {
  const read = (css) => [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].map((m) => [m[1], declarations(m[2])]), a = read(before), b = read(after);
  if (a.length !== b.length) throw new Error('minify: the order of declarations changed the number of rules');
  a.forEach(([sel, d], i) => { const why = sel !== b[i][0] ? 'the rules changed places' : sameWinners(d, b[i][1]); if (why) throw new Error(`minify: ${sel.trim()}: ${why}`); });
  return after;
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
   vendor's or a new pseudo-element or class is left alone, since a browser that does not know one part drops the whole list; so :dir() is only
   joined to another with :dir() */
function mergeRules(css) {
  const known = (s) => !/::|:-|:(?:state|open|popover-open|user-)/.test(s), sided = (s) => s.includes(':dir('), rule = /([{}])([^{}@;]+)\{([^{}]*)\}(?=([^{}@;]+)\{([^{}]*)\})/g;
  for (let m; (m = rule.exec(css));) {
    const [, open, a, one, b, two] = m, at = m.index, end = at + m[0].length + b.length + two.length + 2;
    const joined = a === b ? `${a}{${one}${one && two ? ';' : ''}${two}}` : one === two && known(a) && known(b) && sided(a) === sided(b) ? `${a},${b}{${one}}` : '';
    if (joined) css = css.slice(0, at) + open + joined + css.slice(end);
    rule.lastIndex = joined ? at : end - b.length - two.length - 3;
  }
  return css;
}

/* round 156 (to make room, decision 0150): two blocks of the same @media, @container or @supports, or two rules with the same selector, that
   stand apart in one block become one where the later of them can move up: when no rule between sets anything of the families it sets, so
   no winner changes (the same test the order of declarations rests on). The build then reads both stylesheets again, family by family:
   every line that could meet another in the cascade stands in the sequence it had */
const still = (n) => /^@(keyframes|property)\b/.test(n.head || ''), wall = (n) => n.raw || (n.head[0] === '@' && !/^@(media|container|supports|layer)\b/.test(n.head));
function nodes(css) {
  const out = []; let i = 0;
  while (i < css.length) {
    let j = i; while (j < css.length && css[j] !== '{' && css[j] !== ';') j++;
    if (css[j] !== '{') { out.push({ raw: css.slice(i, j + 1) }); i = j + 1; continue; }
    let k = j + 1; for (let deep = 1; deep; k++) if (css[k] === '{') deep++; else if (css[k] === '}') deep--;
    const n = { head: css.slice(i, j), body: css.slice(j + 1, k - 1) }; if (/^@(media|container|supports|layer)\b/.test(n.head)) n.kids = nodes(n.body);
    out.push(n); i = k;
  }
  return out;
}
const write = (list) => list.map((n) => n.raw || `${n.head}{${n.kids ? write(n.kids) : n.body}}`).join('');
function sets(n) {
  if (n.sets) return n.sets;
  const to = new Set(); if (wall(n)) to.add(-1); else if (n.kids) n.kids.forEach((k) => sets(k).forEach((x) => to.add(x))); else for (const d of declarations(n.body)) to.add(familyOf(nameOf(d)));
  return (n.sets = to);
}
function gatherIn(list) {
  for (const n of list) if (n.kids) n.kids = gatherIn(n.kids);
  const left = new Map(); for (const n of list) if (n.head) left.set(n.head, (left.get(n.head) || 0) + 1);   /* how many of a head are still to come */
  for (let i = 0; i < list.length; i++) {
    if (list[i] && list[i].head) left.set(list[i].head, left.get(list[i].head) - 1);
    if (!list[i] || still(list[i]) || wall(list[i]) || !left.get(list[i].head)) continue;
    const passed = new Set();
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j]; if (!b || still(b)) continue; if (wall(b)) break;
      const f = sets(b);
      if (a.head === b.head && !a.kids === !b.kids && !/^@layer/.test(a.head) && !f.has(-1) && !passed.has(-1) && ![...f].some((x) => passed.has(x))) {
        if (a.kids) a.kids = gatherIn([...a.kids, ...b.kids]); else a.body += (a.body && b.body ? ';' : '') + b.body;
        a.sets = null; list[j] = null; left.set(b.head, left.get(b.head) - 1); if (!left.get(b.head)) break;
      } else f.forEach((x) => passed.add(x));
    }
  }
  return list.filter(Boolean);
}
/* what each family's lines are, in sequence, with the conditions and the selector each stands under */
export function lineUp(css) {
  const by = new Map(), put = (k, x) => { if (!by.has(k)) by.set(k, []); by.get(k).push(x); }, walk = (list, under) => { for (const n of list) { if (n.raw || wall(n) || still(n)) put('as it is', under + write([n])); else if (n.kids) walk(n.kids, `${under}${n.head} / `); else for (const d of declarations(n.body)) put(familyOf(nameOf(d)), `${under}${n.head} {${d}}`); } };
  walk(nodes(css), ''); return by;
}
export function gather(css) {
  const out = write(gatherIn(nodes(css))), a = lineUp(css), b = lineUp(out);
  for (const k of new Set([...a.keys(), ...b.keys()])) if ((a.get(k) || []).join('\n') !== (b.get(k) || []).join('\n')) throw new Error(`minify: gathering changed what wins in ${k}: ${(a.get(k) || []).find((x, i) => x !== (b.get(k) || [])[i])}`);
  return out;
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
