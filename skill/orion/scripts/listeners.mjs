/* The app's listeners for an event that got another name, or whose detail did (decision 0151), for upgrade.mjs. A migration's "events" entry:
     { from, to, detail: { old: new }, keeps: [names that stay], on: { old: [selectors of the control that says it] } }
   A listener is moved when the app's own words prove all of it, and otherwise left as it is and listed:
     - it is on the control itself: an id or a class in the app's words, looked up in its markup (never a holder, an app's own part, or a guess)
     - its handler is written there, and all it does with its event is read names of the detail (e.detail.pressed, or taken apart in the
       parameter or by const { pressed } = e.detail). Another object's .detail.pressed is the app's own data and is not touched
     - the app never sends that event by itself
   Reads the text as tokens would: comments, words and patterns are blanked first, so an apostrophe in a comment opens nothing. No dependencies. */
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');
const ID = '[A-Za-z_$][\\w$]*';

/* the same text, as long as it was, with what is no code as spaces: comments, what stands in quotes and in a regular expression. ${…} in a template is code */
export function blank(t) {
  const out = t.split(''), hide = (a, b) => { for (let k = a; k < b && k < out.length; k++) if (out[k] !== '\n') out[k] = ' '; }, holes = [];
  let i = 0, before = '';   /* the last code character or word: a slash after a value divides */
  const template = (from) => { let j = from; for (; j < t.length && t[j] !== '`'; j++) { if (t[j] === '\\') j++; else if (t[j] === '$' && t[j + 1] === '{') { hide(from, j); holes.push(0); i = j + 2; before = '{'; return; } } hide(from, j); i = j + 1; before = '`'; };
  while (i < t.length) {
    const c = t[i], d = t[i + 1];
    if (c === '/' && d === '/') { const e = t.indexOf('\n', i), z = e < 0 ? t.length : e; hide(i, z); i = z; }
    else if (c === '/' && d === '*') { const e = t.indexOf('*/', i + 2), z = e < 0 ? t.length : e + 2; hide(i, z); i = z; }
    else if (c === '"' || c === "'") { let j = i + 1; while (j < t.length && t[j] !== c && t[j] !== '\n') j += t[j] === '\\' ? 2 : 1; hide(i + 1, j); i = j + 1; before = c; }
    else if (c === '`') template(i + 1);
    else if (c === '/' && (/[(,=:[!&|?{};+\-*%~^<>]/.test(before) || !before || /^(?:return|typeof|case|in|of|do|else|void|delete)$/.test(before))) {
      let j = i + 1, set = false; while (j < t.length && t[j] !== '\n' && (set || t[j] !== '/')) { if (t[j] === '\\') j++; else if (t[j] === '[') set = true; else if (t[j] === ']') set = false; j++; }
      hide(i + 1, j); i = j + 1; before = '"';
    } else if (/[\w$]/.test(c)) { let j = i; while (j < t.length && /[\w$]/.test(t[j])) j++; before = t.slice(i, j); i = j; }
    else { if (holes.length) { if (c === '{') holes[holes.length - 1]++; else if (c === '}' && !holes[holes.length - 1]--) { holes.pop(); template(i + 1); continue; } } if (!/\s/.test(c)) before = c; i++; }
  }
  return out.join('');
}
/* from just inside a bracket to where it closes, and the commas on the way */
const REACH = 40000;
function inside(code, from) {
  const commas = []; let depth = 1, i = from;
  for (const stop = Math.min(code.length, from + REACH); i < stop; i++) { const c = code[i]; if (c === '(' || c === '[' || c === '{') depth++; else if (c === ')' || c === ']' || c === '}') { if (!--depth) return { end: i, commas }; } else if (c === ',' && depth === 1) commas.push(i); }
  return null;
}

/* the tags of the app, in its pages and in the markup its scripts write: what an id stands on */
export function elements(texts) {
  const ids = new Map(), all = texts.join('\n');
  for (const t of texts) for (const m of t.matchAll(/<[a-zA-Z](?:"[^"]*"|'[^']*'|[^"'<>]){0,4000}>/g)) { const id = m[0].match(/\sid\s*=\s*\\?["']([\w-]+)\\?["']/); if (id) ids.set(id[1], (ids.get(id[1]) || []).concat(m[0])); }
  const finds = new Map();   /* $('a') is looked up when the app's $ is getElementById or querySelector */
  return { ids, finder(name) {
    if (name === 'document.getElementById') return 'id'; if (name === 'document.querySelector') return 'css'; if (!new RegExp(`^${ID}$`).test(name)) return null;
    if (!finds.has(name)) { const made = [...all.matchAll(new RegExp(`(?:\\bfunction\\s+${esc(name)}\\s*\\(|(?<![\\w$.])${esc(name)}\\s*=(?!=))[^\\n]{0,100}`, 'g'))].map((m) => (/\.(getElementById|querySelector)\b(?!All)/.exec(m[0]) || [])[1]); finds.set(name, made.length && made.every((x) => x === made[0]) ? { getElementById: 'id', querySelector: 'css' }[made[0]] || null : null); }
    return finds.get(name);
  } };
}
const simple = (sel) => ({ classes: [...sel.matchAll(/\.([\w-]+)/g)].map((m) => m[1]), attrs: [...sel.matchAll(/\[([\w-]+)(?:=["']?([\w-]+)["']?)?\]/g)].map((m) => [m[1], m[2]]) });
const tagIs = (tag, sel) => { const s = simple(sel), cls = (tag.match(/\sclass(?:Name)?\s*=\s*\\?["']([^"']*)/) || ['', ''])[1].split(/\s+/); return s.classes.every((c) => cls.includes(c)) && s.attrs.every(([a, v]) => { const m = tag.match(new RegExp(`\\s${esc(a)}(?:\\s*=\\s*\\\\?["']([^"'\\\\]*))?(?=[\\s=/>"'\\\\])`)); return m && (v === undefined || m[1] === v); }); };
/* is what stands before .addEventListener one of these controls? Only when the app's words say so */
function control(text, code, end, sels, world, deep = 0) {
  const call = code.slice(Math.max(0, end - 200), end).match(new RegExp(`(?:^|[^\\w$.\\])])((?:document\\.)?${ID})\\(\\s*(["'\`])(\\s*)\\2\\s*\\)\\s*$`));
  if (call) {
    const how = world.finder(call[1]), at = end - call[0].length + call[0].indexOf(call[2]) + 1, said = text.slice(at, at + call[3].length).trim(); if (!how || !said) return false;
    const last = how === 'id' ? '#' + said : said.split(/[\s>+~]+/).pop(); if (how === 'css' && said.includes(',')) return false;
    const id = last.match(/#([\w-]+)/); if (id) { const tags = world.ids.get(id[1]) || []; return tags.length > 0 && tags.every((t) => sels.some((s) => tagIs(t, s))); }
    const has = simple(last); return !/:/.test(last) && sels.some((s) => { const want = simple(s); return want.classes.every((c) => has.classes.includes(c)) && want.attrs.every(([a, v]) => has.attrs.some(([b, w]) => a === b && (v === undefined || v === w))); });
  }
  const name = code.slice(Math.max(0, end - 80), end).match(new RegExp(`(?:^|[^\\w$.\\])\\s])\\s*(${ID})\\s*$|(?:^|\\n)\\s*(${ID})\\s*$`)), n = name && (name[1] || name[2]);
  if (!n || deep) return false;
  /* a name of the script's own, given once, and no parameter of a function */
  const given = [...code.matchAll(new RegExp(`(?<![\\w$.])${esc(n)}\\s*=(?![=>])\\s*`, 'g'))], first = given[0];
  if (given.length !== 1 || !/(?:\b(?:const|let|var)\s+|,\s*)$/.test(code.slice(Math.max(0, first.index - 40), first.index)) || binds(code, n, first.index)) return false;
  const from = first.index + first[0].length, stop = from + code.slice(from, from + 300).search(/\)\s*(?:[;,\n]|$)/) + 1;
  return stop > from && control(text, code, stop, sels, world, 1);
}
/* a function's parameter, a caught error or another declaration by this name (but the one that starts at skip) */
function binds(code, n, skip = -1) {
  const x = esc(n);
  if (new RegExp(`(?<![\\w$.])${x}\\s*=>|\\bcatch\\s*\\(\\s*${x}\\s*\\)|\\bfunction\\s+${x}\\b|\\b(?:class|import)\\s+${x}\\b`).test(code)) return true;
  for (const m of code.matchAll(new RegExp(`\\b(?:const|let|var)\\s+(?:${x}(?![\\w$])|[{[][^=;]*?(?<![\\w$.])${x}(?![\\w$])(?!\\s*:)[^=;]*?[}\\]]\\s*=)`, 'g'))) if (!(skip >= m.index && skip < m.index + m[0].length)) return true;
  for (const m of code.matchAll(/\(([^()]{0,400}(?:\([^()]{0,200}\)[^()]{0,200}){0,6})\)\s*(?:=>|:[^={;]{0,200}=>|\{)/g)) if (!/\b(?:if|while|for|switch|with)\s*$/.test(code.slice(Math.max(0, m.index - 12), m.index)) && new RegExp(`(?<![\\w$.])${x}(?![\\w$])(?!\\s*:)`).test(m[1])) return true;
  return false;
}

/* what a handler does with its event: { reads: Map(name -> [edits that rename it]), plain: nothing but that }, or null when it can't be told */
function use(code, from, to) {
  const s = code.slice(from, to), reads = new Map(), hit = (n, at, len, text) => reads.set(n, (reads.get(n) || []).concat({ at: from + at, len, text }));
  let head = s.match(new RegExp(`^\\s*(?:async\\s+)?(${ID})\\s*=>`)), params, at, bodyAt;
  if (head && head[1] !== 'async' && head[1] !== 'function') { params = head[1]; at = head[0].indexOf(params); bodyAt = head[0].length; }
  else { head = s.match(new RegExp(`^\\s*(?:async\\s*)?(?:function\\s*\\*?\\s*(?:${ID}\\s*)?)?\\(`)); const p = head && inside(s, head[0].length); if (!p) return null; at = head[0].length; params = s.slice(at, p.end); bodyAt = p.end + 1; if (p.commas.some((c) => s.slice(c + 1, p.end).trim())) return null; }
  const body = s.slice(bodyAt); let plain = true, one;
  if (!params.trim()) return { reads, plain: !/\barguments\b/.test(body) };
  /* { pressed }, { pressed: on }, { pressed = false }: names of the detail, taken apart */
  const apart = (inner, off) => { const p = inside(inner + '}', 0); if (!p || inner.includes('...')) return false; let a = 0; return p.commas.concat(inner.length).every((c) => { const part = inner.slice(a, c), m = part.match(new RegExp(`^(\\s*)(${ID})(\\s*:)?`)), start = off + a; a = c + 1; if (!part.trim()) return true; if (!m) return false; hit(m[2], start + m[1].length, m[2].length, (n) => (m[3] ? n : `${n}: ${m[2]}`)); return true; }); };
  /* every place that says base, which is e.detail or a detail of its own name */
  const follow = (n, isDetail) => {
    if (binds(body, n)) return false;
    for (const m of body.matchAll(new RegExp(`(?<![\\w$])${esc(n)}(?![\\w$])`, 'g'))) {
      const rest = body.slice(m.index + m[0].length), prev = body.slice(0, m.index).trimEnd();
      if (/(?:^|[^.])\.$/.test(prev)) continue;   /* another object's */
      if (/^\s*:(?!:)/.test(rest) && /[{,]\s*$/.test(prev)) continue;   /* a key of an object */
      const r = isDetail ? '' : '\\s*\\??\\.\\s*detail', name = rest.match(new RegExp(`^${r}\\s*(?:\\?\\.|\\.)\\s*(${ID})(?![\\w$])(?!\\s*=(?!=))`));
      if (name) { hit(name[1], bodyAt + m.index + m[0].length + name[0].length - name[1].length, name[1].length, (x) => x); continue; }
      const whole = rest.match(new RegExp(`^${r}\\s*(?=[;,\\n)}]|$)`)), took = whole && prev.match(/\b(?:const|let|var)\s*\{([^{}]*)\}\s*=\s*$/);
      if (took) { if (!apart(took[1], bodyAt + took.index + took[0].indexOf('{') + 1)) return false; continue; }
      if (!isDetail && /^\s*\??\.\s*(?:preventDefault|stopPropagation|stopImmediatePropagation)\s*\(/.test(rest)) continue;
      if (!isDetail && /^\s*\??\.\s*(?:target|currentTarget|type|timeStamp)\b/.test(rest)) { plain = false; continue; }
      return false;
    }
    return true;
  };
  if ((one = params.match(new RegExp(`^\\s*(${ID})\\s*(?::([\\s\\S]*))?,?\\s*$`)))) { if (one[2]) for (const m of one[2].matchAll(new RegExp(`(${ID})\\s*\\??:`, 'g'))) { hit(m[1], 0, 0, null); plain = false; } return follow(one[1], false) ? { reads, plain } : null; }
  if ((one = params.match(/^\s*\{\s*detail\s*\}\s*,?\s*$/))) return follow('detail', true) ? { reads, plain } : null;
  if ((one = params.match(/^(\s*\{\s*detail\s*:\s*\{)([^{}]*)\}\s*,?\s*\}\s*,?\s*$/))) return apart(one[2], at + one[1].length) ? { reads, plain } : null;
  return null;
}

/* every el.addEventListener('name', …) of these names: where, on what, and what its handler does */
function listeners(text, code, names) {
  const out = [];
  for (const m of code.matchAll(/(?:\?\.|\.)\s*addEventListener\s*\(\s*(["'`])(\s*)\1/g)) {
    const at = m.index + m[0].length - m[2].length - 1, name = text.slice(at, at + m[2].length); if (!names.includes(name)) continue;
    const open = code.indexOf('(', m.index) + 1, call = inside(code, open), first = call && call.commas[0]; let from = first + 1, to = call && (call.commas[1] || call.end), here = true;
    if (!call || first === undefined) { out.push({ name, at, end: m.index }); continue; }
    const said = code.slice(from, to).trim();
    if (new RegExp(`^${ID}$`).test(said)) {   /* a function by its name: read only to know whether it matters */
      here = false; const def = [...code.matchAll(new RegExp(`\\bfunction\\s+${esc(said)}\\s*\\(|(?<![\\w$.])${esc(said)}\\s*=(?!=)\\s*(?=(?:async\\b|function\\b|\\(|${ID}\\s*=>))`, 'g'))];
      if (def.length !== 1) { out.push({ name, at, end: m.index }); continue; }
      from = def[0].index + (/^function/.test(def[0][0]) ? 0 : def[0][0].length); const brace = code.indexOf('{', code.indexOf(')', from)), b = brace > 0 && inside(code, brace + 1), nl = code.indexOf('\n', from); to = b && (nl < 0 || nl > brace) ? b.end + 1 : nl < 0 ? code.length : nl;
    }
    out.push({ name, at, end: m.index, here, use: use(code, from, to) });
  }
  return out;
}
const sends = (text, name) => new RegExp(`(?:Event\\s*\\(\\s*|\\bemit\\s*\\([^)\\n]*?|\\bdispatch\\w*\\s*\\(\\s*|\\btrigger\\s*\\(\\s*)["'\`]${esc(name)}["'\`]`).test(text);

/* the text with the listeners moved that ev (a migration's entry) is sure of */
export function moveListeners(text, ev, world, app) {
  if (!text.includes(ev.from) || app.some((t) => sends(t, ev.from))) return text;
  const code = blank(text), edits = [];
  for (const l of listeners(text, code, [ev.from])) {
    if (!l.here || !l.use || !l.use.plain) continue;
    const names = [...l.use.reads.keys()], old = names.filter((n) => ev.detail[n]), same = ev.from === ev.to;
    if (same ? !old.length : names.some((n) => !ev.detail[n] && !(ev.keeps || []).includes(n)) || old.length > 1) continue;
    if (same && names.some((n) => old.length > 1 || n === ev.detail[old[0]])) continue;
    const sels = (old.length ? old : Object.keys(ev.detail)).flatMap((n) => (ev.on || {})[n] || []); if (!sels.length || !control(text, code, l.end, sels, world)) continue;
    if (!same) edits.push({ at: l.at, len: ev.from.length, text: ev.to });
    for (const n of old) for (const e of l.use.reads.get(n)) edits.push({ at: e.at, len: e.len, text: e.text(ev.detail[n]) });
  }
  let out = text; for (const e of edits.sort((a, b) => b.at - a.at)) out = out.slice(0, e.at) + e.text + out.slice(e.at + e.len);
  return out;
}
/* where the text still names an event of evs, as offsets: every listener that may read an old name or hear a control that no longer says it (its handler can't
   be read, or it reads nothing), and every other place the name is written (a constant, removeEventListener, a framework's @s4-toggle). A listener that plainly
   reads other names (a menu's value) is not one of them */
export function oldListeners(text, evs, world) {
  const names = [...new Set(evs.map((e) => e.from))], out = [], seen = new Set(), code = blank(text);
  for (const l of listeners(text, code, names)) {
    seen.add(l.at); const mine = evs.filter((e) => e.from === l.name), reads = l.use && [...l.use.reads.keys()], old = reads && mine.some((e) => reads.some((n) => e.detail[n]));
    const same = mine.some((e) => e.to === e.from), sels = evs.filter((e) => e.to === l.name).flatMap((e) => Object.values(e.on || {}).flat());
    if (reads && !old && (same ? control(text, code, l.end, sels, world) : reads.length)) continue;
    out.push(l.at);
  }
  for (const n of names) for (const m of text.matchAll(new RegExp(`(?:(?<![\\w-])|(?<=\\son))${esc(n)}(?![\\w-])`, 'g'))) if (!seen.has(m.index) && /["'`@:]$|\bon$/.test(text.slice(Math.max(0, m.index - 3), m.index)) && /^["'`=.]|^\s*=/.test(text.slice(m.index + n.length, m.index + n.length + 4))) out.push(m.index);
  return out.sort((a, b) => a - b);
}
