#!/usr/bin/env node
/* Orion's public API, read off a source tree (decision 0075).
   snapshot(read, list) -> { version, skill, classes, tokens, attrs, values, api, events, icons, files, packs }, where
   read(path) returns a file's text (or null) and list(dir) its entries, so the same code reads the working tree, a git
   tag (git show) or a release. "Public" is what docs/framework.md calls public: an s4- class a component README names
   and the stylesheet defines, every --s4-/--md- token in tokens.css and the public knobs, a data- attribute a README
   names and the code reads, the values of those attributes the stylesheet styles plus every dial value
   (S4.theme.dials), an S4.* function the docs name and the runtime defines, the events, icon names, the files the
   skill ships and the pack names.
   present(read, list) is the looser set of names the code still answers to (documented or not, aliases included):
   scripts/check-api.mjs fails a name in the last released snapshot that is not present and has no migration entry.
   Run: node scripts/api.mjs [--ref <git-ref>] prints a snapshot as JSON. No dependencies. */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const KINDS = ['classes', 'tokens', 'attrs', 'values', 'api', 'events', 'icons', 'files', 'packs', 'skill', 'table'];
/* the migration entry kind that covers each snapshot list */
export const KIND_OF = { classes: 'class', tokens: 'token', attrs: 'attr', values: 'value', api: 'api', events: 'event', icons: 'icon', files: 'file', packs: 'pack', skill: 'skill', table: 'api' };

export const treeReader = (dir = root) => ({
  read: (p) => (existsSync(join(dir, p)) ? readFileSync(join(dir, p), 'utf8') : null),
  list: (d) => (existsSync(join(dir, d)) && statSync(join(dir, d)).isDirectory() ? readdirSync(join(dir, d)) : []),
});
export const gitReader = (ref, dir = root) => {
  const files = execFileSync('git', ['ls-tree', '-r', '--name-only', ref], { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(Boolean);
  return {
    read: (p) => (files.includes(p) ? execFileSync('git', ['show', `${ref}:${p}`], { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 28 }) : null),
    list: (d) => [...new Set(files.filter((f) => f.startsWith(d + '/')).map((f) => f.slice(d.length + 1).split('/')[0]))],
  };
};

const uniq = (a) => [...new Set(a)].sort();
const words = (t, re) => [...(t || '').matchAll(re)].map((m) => m[1]);

function sources({ read, list }) {
  const skill = list('skill').filter((d) => list(`skill/${d}`).includes('SKILL.md'))[0] || null;
  const css = read('components/orion.css') || '', js = read('components/orion.js') || '';
  const readmes = list('components').map((d) => read(`components/${d}/README.md`) || '').join('\n');
  const framework = read('docs/framework.md') || '';
  return { skill, css, js, readmes, framework, tokens: read('tokens/tokens.css') || '', icons: read('components/icons/names.json'), packs: read('components/packs.json'),
    assets: skill ? list(`skill/${skill}/assets`).filter((f) => !f.startsWith('.')) : [], core: read('components/core/core.js') || '' };
}

/* the dial lists, evaluated from core.js's own literal (S4.theme.dials), so a dial value is public the day it is listed */
function dials(core) {
  const m = core.match(/var DIALS = (\{[\s\S]*?\n\s*\});/);
  if (!m) return {};
  /* the brand dials carry their own values (v) since round 142; DIALS adds them in BRAND's order */
  const brand = (core.match(/var FACES = [\s\S]*?var BRAND = \[[\s\S]*?\n\s*\](\.map\(.*\))?;/) || ['var BRAND = [];'])[0];
  try { return vm.runInNewContext(`${brand} var D = (${m[1]}); BRAND.forEach(function (d) { if (d.v) D[d.attr] = d.v; }); D`, {}); } catch (e) { return {}; }
}
const cssClasses = (css) => uniq(words(css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\([^)]*\)|"[^"]*"|'[^']*'/g, ''), /\.(s4-[a-z0-9-]+)/g));
const cssValues = (css) => uniq(words(css, /\[(data-[a-z0-9-]+="[^"]*")\]/g).map((p) => p.replace('="', '=').slice(0, -1)));
const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

/* the members the code gives S4.a: the top-level keys of its object literal (S4.util = { copy: …, release: … }) and every
   S4.a.b = assignment, so a name defined either way is recorded (round 0076) */
function members(js, a) {
  const out = words(js, new RegExp(`\\bS4\\.${a}\\.([a-zA-Z]+)\\s*=[^=]`, 'g'));
  for (const m of js.matchAll(new RegExp(`\\bS4\\.${a}\\s*=\\s*\\{`, 'g'))) {
    let depth = 1, i = m.index + m[0].length, key = '', q = null, start = true;
    for (; i < js.length && depth; i++) {
      const c = js[i];
      if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
      if (c === '/' && js[i + 1] === '*') { i = js.indexOf('*/', i + 2) + 1; continue; }
      if (c === '/' && js[i + 1] === '/') { i = js.indexOf('\n', i); continue; }
      if (c === "'" || c === '"' || c === '`') { q = c; start = false; continue; }
      if ('{(['.includes(c)) { depth++; start = false; continue; }
      if ('})]'.includes(c)) { depth--; continue; }
      if (depth !== 1) continue;
      if (c === ',') { start = true; key = ''; continue; }
      if (!start) continue;
      if (/[A-Za-z0-9_$]/.test(c)) key += c;
      else if (c === ':' && key) { out.push(key); start = false; key = ''; }
      else if (!/\s/.test(c)) { start = false; key = ''; }
      else if (key && /[A-Za-z]/.test(js[i + 1] || '')) start = false;   /* "get x" or "async f": not a plain key */
    }
  }
  return uniq(out);
}
/* S4.a, S4.a.b, S4.a.b/c/d and S4.a.* as the docs write them (S4.a.* names every member the code gives S4.a) */
function docNames(text, js = '') {
  const out = [];
  for (const m of (text || '').matchAll(/\bS4\.([a-zA-Z]+)(?:\.([a-zA-Z][a-zA-Z/]*|\*))?/g)) {
    if (!m[2]) out.push(m[1]);
    else if (m[2] === '*') { out.push(m[1]); for (const b of members(js, m[1])) out.push(m[1] + '.' + b); }
    else for (const b of m[2].split('/')) if (b) out.push(m[1] + '.' + b);
  }
  return uniq(out);
}
function defines(js, name) {
  const [a, b] = name.split('.');
  const top = new RegExp(`\\bS4\\.${a}\\s*=[^=]|\\bS4\\s*=\\s*window\\.S4\\s*=\\s*\\{[^}]*\\b${a}\\s*:`).test(js);
  if (!b) return top || (a === 'version' && /version:\s*'/.test(js));
  if (!top) return false;
  return new RegExp(`\\bS4\\.${a}\\.${b}\\s*=[^=]|[{,\\s]${b}\\s*:\\s*[\\w(]|\\bfunction ${b}\\b`).test(js);
}

export function snapshot(reader) {
  const s = sources(reader);
  const D = dials(s.core);
  const docClasses = new Set(words(s.readmes, /\b(s4-[a-z0-9-]+)\b/g));
  const classes = cssClasses(s.css).filter((c) => docClasses.has(c));
  const knobs = words((s.framework.match(/\*\*Public knobs\*\*:[^\n]*(?:\n {2}[^\n]*)*/) || [''])[0], /`(--s4-[a-z0-9-]+)`/g);
  const tokens = uniq(words(s.tokens, /(--(?:s4|md)-[a-z0-9-]+)\s*:/g).concat(knobs));
  const codeAttrs = new Set(words(s.css + s.js, /\b(data-[a-z0-9-]+)/g).concat(words(s.js, /\bdataset\.([a-zA-Z]+)/g).map((x) => 'data-' + kebab(x))));
  const attrs = uniq(words(s.readmes + s.framework, /\b(data-[a-z0-9-]+)/g).filter((a) => codeAttrs.has(a)).concat(Object.keys(D)));
  const attrSet = new Set(attrs);
  const values = uniq(cssValues(s.css).filter((p) => attrSet.has(p.split('=')[0])).concat(Object.entries(D).flatMap(([a, vs]) => vs.map((v) => `${a}=${v}`))));
  const api = docNames(s.readmes + '\n' + s.framework, s.js).filter((n) => defines(s.js, n));
  const evLine = (s.framework.match(/\*\*Events\*\*[^\n]*/) || [''])[0];
  const events = uniq(words(evLine, /`(s4-[a-z-]+)`/g).filter((e) => s.js.includes(`'${e}'`) || s.js.includes(`"${e}"`)));
  let icons = [];
  try { const I = JSON.parse(s.icons); icons = Object.keys(I.sets[I.set].names).sort(); } catch (e) { /* none */ }
  let packs = [];
  try { packs = ['core', ...Object.keys(JSON.parse(s.packs).packs)].sort(); } catch (e) { /* before decision 0069 */ }
  const table = tableDocs(reader.read('components/table/README.md')).map((n) => 'table.' + n);
  const version = ((s.js.match(/^\/\* (?:S4 )?Orion (\d+\.\d+\.\d+) runtime/) || [])[1]) || null;
  const sig = signatures(reader);
  return { version, skill: s.skill ? [s.skill] : [], classes, tokens, attrs, values, api, events, icons, files: uniq(s.assets), packs, table, ...(sig ? { signatures: sig.api, types: sig.types, details: sig.events, renamedEvents: sig.renamed } : {}) };
}

/* ---------- what each name takes and gives, and what each event says (decision 0151) ----------
   components/signatures.json is written by hand, in TypeScript's words; the snapshot carries it, orion.d.ts is made from it, and
   signatureProblems holds it against the public list and the code, both ways */
export function signatures({ read }) { const t = read('components/signatures.json'); return t ? JSON.parse(t) : null; }
/* every event the scripts send: { event, from (the component's folder), keys (of the detail, when it is written as an object) } */
export function sentEvents({ read, list }) {
  const out = [];
  for (const dir of list('components')) for (const f of list(`components/${dir}`).filter((n) => n.endsWith('.js') && !/vendor/.test(n) && dir !== 'assets')) {
    const t = (read(`components/${dir}/${f}`) || '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of t.matchAll(/(?:\bemit\([^']*?|new CustomEvent\()'(s4-[a-z-]+)'(, *(?:Object\.assign\()?\{(?: bubbles: true, cancelable: true, detail: \{)?)?/g)) {
      const keys = []; let i = m.index + m[0].length, depth = 1, start = true;
      if (m[2]) for (let q = ''; i < t.length && depth; i++) {
        const c = t[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; continue; }
        if (c === "'" || c === '"') { q = c; continue; }
        if (start && depth === 1) { const k = /^\s*(\w+)\s*:/.exec(t.slice(i, i + 60)); if (k) keys.push(k[1]); start = false; }
        if ('{[('.includes(c)) depth++; else if ('}])'.includes(c)) depth--; else if (c === ',' && depth === 1) start = true;
      }
      out.push({ event: m[1], from: dir, keys: m[2] ? keys : null });
    }
    if (/_s4tell = function/.test(t)) out.push({ event: 's4-change', from: dir, keys: words((t.match(/_s4tell = function[\s\S]*?return (\{[\s\S]*?\});/) || [])[1], /[{,] (\w+):/g) });   /* what it tells core.js, which sends it */
  }
  return out;
}
/* the names a type has as members, through the names it is made of */
function membersOf(type, types, seen = new Set()) {
  const out = new Set([...type.matchAll(/(?:^|[{;,]\s*|readonly )(\w+)\??\s*[:(<]/g)].map((m) => m[1]));
  for (const [, n] of type.matchAll(/\b([A-Z]\w+)\b/g)) if (types[n] && !seen.has(n)) { seen.add(n); membersOf(types[n], types, seen).forEach((x) => out.add(x)); }
  return out;
}
export function signatureProblems(reader) {
  const sig = signatures(reader), snap = snapshot(reader), out = [], where = 'components/signatures.json'; if (!sig) return [`${where} is missing`];
  for (const n of snap.api) if (!(n in sig.api) && !(snap.api.some((x) => x.startsWith(n + '.')))) out.push(`S4.${n} is public and has no type: write it in ${where}`);
  for (const n of Object.keys(sig.api)) if (!snap.api.includes(n)) out.push(`${where} types S4.${n}, which is not public (docs/framework.md or a README names what is)`);
  const known = new Set(Object.keys(sig.types));
  const LIB = /^(Record|Partial|Array|Promise|Element|HTML\w*|Document|DocumentFragment|Node|File|FileList|Blob|Set|Animation|Keyframe\w*|PropertyIndexedKeyframes|KeyboardEvent|EventTarget|AbortSignal|DOMRect|Image\w+|Clipboard\w+|ReadableStream|AsyncIterable|Iterable|S4Api|T|[A-Z][a-z]+Format|PluralRules|Collator|DisplayNames)$/;
  for (const [n, t] of Object.entries({ ...sig.types, ...sig.api, ...Object.fromEntries(sig.events.map((e) => [e.event + ' of ' + e.from, e.detail])) })) for (const [, u] of t.replace(/'[^']*'/g, '').matchAll(/\b([A-Z]\w*)\b/g)) if (!known.has(u) && !LIB.test(u)) out.push(`${where}: ${n} uses the type ${u}, which is nowhere`);
  /* events, both ways */
  const sent = sentEvents(reader), old = (ev, from) => (sig.renamed || []).find((r) => r.event === ev && r.from.includes(from));
  for (const e of sent) {
    const says = sig.events.filter((x) => x.event === e.event && x.from === e.from), was = old(e.event, e.from);
    if (was && e.keys) { if (!e.keys.some((k) => k in was.detail)) out.push(`components/${e.from} sends ${e.event} { ${e.keys.join(', ')} }, not as ${where} remembers it ("renamed")`); continue; }
    if (!says.length) { out.push(`components/${e.from} sends ${e.event}, which ${where} does not say`); continue; }
    const has = new Set(says.flatMap((x) => [...membersOf(x.detail, sig.types)]));
    for (const k of e.keys || []) if (!has.has(k)) out.push(`components/${e.from} sends ${e.event} with "${k}", which ${where} does not say`);
    if (e.event === 's4-change' && e.keys && !e.keys.includes('value') && !e.keys.includes('type')) out.push(`components/${e.from} sends s4-change without a value: every s4-change says what the control holds now as detail.value (or, for a thing that changes in several ways, detail.type)`);
  }
  for (const e of sig.events) if (!sent.some((x) => x.event === e.event && x.from === e.from)) out.push(`${where} says components/${e.from} sends ${e.event}; nothing there does`);
  for (const e of snap.events) if (!sig.events.some((x) => x.event === e)) out.push(`the event ${e} is public and has no type: write it in ${where}`);
  /* the table's own list */
  const T = membersOf(sig.types.Table, {}), O = membersOf(sig.types.TableOptions, {}), C = membersOf(sig.types.TableColumns, {});
  for (const n of tableDocs(reader.read('components/table/README.md'))) {
    if (n.startsWith('s4-')) { if (n.includes(':') && !sig.types.TableChangeDetail.includes(`'${n.split(':')[1]}'`) && n !== 's4-change:columns') out.push(`TableChangeDetail in ${where} has no type for ${n}`); continue; }
    const [set, name, what] = n.startsWith('columns.') ? [C, n.slice(8, -2), 'TableColumns'] : n.endsWith(':') ? [O, n.slice(0, -1), 'TableOptions'] : [T, n.replace(/^\.|\(\)$/g, ''), 'Table'];
    if (!set.has(name)) out.push(`${what} in ${where} lacks ${name}, which a table has`);
  }
  return out;
}
/* every event with where it comes from and its detail, for docs/foundations/frameworks.md: one row for what says the same */
export function eventsTable(sig) {
  const rows = new Map(), cell = (t) => t.replace(/\|/g, '\\|');
  for (const e of sig.events) {
    const old = Object.entries(e.old || {}).map(([a, b]) => `\`${a}\` says the same as \`${b}\`, until 4.0`), says = [e.detail === '{}' || e.detail === 'undefined' ? '' : '`' + cell(e.detail) + '`', ...old, e.cancelable ? '`preventDefault()` stops it' : ''].filter(Boolean).join('; ');
    const key = e.event + says; if (rows.has(key)) rows.get(key).on.add(e.on); else rows.set(key, { event: e.event, on: new Set([e.on]), says });
  }
  for (const r of sig.renamed) rows.set('old' + r.event, { event: r.event, on: new Set([r.from.map((f) => (f === 'month' ? '.s4-month' : `.s4-${f}[data-toggle]`)).join(', ')]), says: `the older name, until 4.0: \`{ ${Object.keys(r.detail).join(', ')} }\` is \`${r.to}\`'s \`${Object.values(r.detail).join(', ')}\`` });
  const tick = (on) => [...on].map((s) => (/^[.[]\S*$|^[.[].*[\]\w]$/.test(s) && !/ with | the /.test(s) ? '`' + cell(s) + '`' : cell(s))).join(', ');
  return ['| Event | On | `event.detail` |', '|---|---|---|', ...[...rows.values()].map((r) => `| \`${r.event}\` | ${tick(r.on)} | ${r.says} |`)].join('\n');
}
/* orion.d.ts, from a snapshot (api.json) */
export function typesFile(api) {
  const L = [`/* Orion ${api.version}: the types of S4 and of every event. GENERATED by scripts/api.mjs from components/api.json, whose signatures are written in components/signatures.json. */`, ''];
  for (const [n, t] of Object.entries(api.types)) L.push(t.startsWith('{') && !/^\{[\s\S]*\} [|&] /.test(t) ? `export interface ${n} ${t}` : `export type ${n} = ${t};`);
  /* a name that goes with 4.0 is crossed out in an editor, with what says the same */
  const aged = (detail, old) => Object.entries(old || {}).reduce((d, [a, b]) => d.replace(new RegExp(`\\b${a}(?=\\??:)`), `/** @deprecated The older name of \`${b}\`, until 4.0. */ ${a}`), detail);
  L.push('', '/** One event for every control: `detail.value` is what it holds now. `ChangeDetails` says what else each one tells. */', 'export interface ChangeDetails {');
  const change = api.details.filter((e) => e.event === 's4-change'), done = new Set(), older = Object.assign({}, ...change.map((e) => e.old || {}));
  for (const e of change) for (const sel of e.on.split(/, (?=\.)/)) if (!done.has(sel) && done.add(sel)) L.push(`  /** ${e.on} */`, `  ${JSON.stringify(sel.startsWith('.s4-') ? sel.slice(4).replace(/[^\w-].*$/, '') + sel.replace(/^.*? with a (\w+).*$|^.*$/, (m, what) => (what ? '-' + what : '')) : 'listbox')}: ${aged(e.detail, e.old)};`);
  L.push('}', '/** What any control may say: the names of all of them, and no other. */', `export type AnyChange = { [K in Exclude<Names<ChangeDetails[keyof ChangeDetails]>, keyof OlderNames>]: any } & OlderNames;`, 'type Names<T> = T extends unknown ? keyof T : never;', `interface OlderNames { ${Object.keys(older).map((k) => aged(`${k}: any`, older)).join('; ')} }`,
    '/** `S4Change<\'slider\'>` is the event of a slider; without a name, any control\'s. */', "export type S4Change<K extends keyof ChangeDetails | 'any' = 'any'> = CustomEvent<K extends keyof ChangeDetails ? ChangeDetails[K] : AnyChange>;", '', '/** The other events, with the detail of each. */', 'export interface S4Events {', "  's4-change': S4Change;");
  const byName = new Map(), at = (n) => byName.get(n) || byName.set(n, new Set()).get(n); for (const e of api.details) if (e.event !== 's4-change') at(e.event).add(e.detail);
  for (const r of api.renamedEvents) at(r.event).add(aged(r.was, r.detail).replace(/`value`/g, "`s4-change`'s `value`"));
  for (const [n, set] of byName) { const all = [...set].filter((d) => d !== '{}' && d !== 'undefined'); L.push(`  /** ${[...new Set(api.details.filter((e) => e.event === n).map((e) => e.on))].join('; ').replace(/\*\//g, '')} */`, `  ${JSON.stringify(n)}: CustomEvent<${all.length > 1 ? 'Any<' + all.join(' & ') + '>' : all[0] || 'null'}>;`); }
  L.push('}', '/** An event that several parts send: each says some of these. */', 'type Any<T> = { [K in keyof T]-?: any };', '');
  const tree = {}; for (const [n, t] of Object.entries(api.signatures)) { const [a, b] = n.split('.'); const x = (tree[a] ||= { own: '', in: {} }); if (b) x.in[b] = t; else x.own = t; }
  L.push('export interface S4Api {');
  for (const [n, x] of Object.entries(tree).sort()) {
    const kids = Object.entries(x.in);
    if (!kids.length) { L.push(`  ${n}: ${x.own};`); continue; }
    L.push(`  ${n}: ${x.own ? x.own + ' & ' : ''}{`, ...kids.map(([k, t]) => `    ${k}: ${t};`), '  };');
  }
  L.push('}', '', '/** Orion. Importing it touches nothing; its first use in a page runs its scripts, and `S4.start()` sets the page up. */', 'export declare const S4: S4Api;', 'export default S4;', '',
    'declare global {', '  interface Window { S4: S4Api }', '  interface ElementEventMap extends S4Events {}', '  interface DocumentEventMap extends S4Events {}', '  interface WindowEventMap extends S4Events {}', '}', '');
  return L.join('\n');
}

/* A table's methods, options, events and columns: the one list in components/table/README.md, and what the code has (round 157).
   A method is named name(), an option name:, an event s4-change:type or s4-select, a property .name, a column's method columns.name().
   INTERNAL is every other member of the controller: a new one is documented or put here, never forgotten */
const INTERNAL = `spacer id input fields size ask compute draw lengths flip menuFor curKey keyOf find estimate announce skeletons schedule offsets at paint look heightsNow learn afresh put
  spacers renumber make missed name detailId cell hasTotals totals roving row go targets activate multi selectModel pageSize paintPick pick hiddenPicks syncAll
  selectionChanged focusSpot focusBack focusedRow keepPlace read commit wire hear keys scrollCell headTargets under hint headRove headTo headKeys columnMenus fillColMenu say
  cellAttrs columns.visible columns.fold columns.folded columns.pinSort columns.headerOrder columns.save columns.slim columns.min columns.layout columns.look columns.lay columns.pins columns.edges
  columns.style columns.place columns.grips columns.say columns.syncGrips columns.col columns.changed fmt typed typing`.split(/\s+/).map((n) => n + '()');
export function tableDocs(readme) {
  const sec = ((readme || '').split('### Every method, option and event')[1] || '').split('\n### ')[0], out = [];
  for (const block of sec.split('\n\n')) {
    const col = /^\| Column/.test(block);
    for (const line of block.split('\n').slice(2)) {
      const cell = (line.split('|')[1] || ''), ev = cell.match(/`(s4-[a-z-]+)`(?: `([a-z]+)`)?/);
      if (ev) out.push(ev[2] ? ev[1] + ':' + ev[2] : ev[1]);
      else for (const [, dot, name, end] of cell.matchAll(/`(\.?)([a-zA-Z]+)([(:]?)[^`]*`/g)) if (dot || end) out.push(dot ? dot + name : end === '(' ? (col ? 'columns.' : '') + name + '()' : name + ':');
    }
  }
  return uniq(out);
}
export function tableCode({ read }) {
  const strip = (t) => (t || '').replace(/\/\*[\s\S]*?\*\//g, ''), t = strip(read('components/table/table.js')), c = strip(read('components/cells/cells.js')), out = [];
  const part = (name) => { const a = t.indexOf(`  ${name}.prototype = {`); return a < 0 ? '' : t.slice(a, t.indexOf('\n  };', a)); };
  for (const [, n] of part('Data').matchAll(/^ {4}([a-zA-Z]+): function/gm)) out.push(n + '()');
  for (const [, n] of part('Columns').matchAll(/^ {4}([a-zA-Z]+): function/gm)) out.push('columns.' + n + '()');
  for (const [, n] of c.matchAll(/^ {4}d\.([a-zA-Z]+) = function/gm)) out.push(n + '()');
  for (const [, n] of c.matchAll(/defineProperty\(d, '([a-z]+)'/g)) out.push('.' + n);
  for (const n of ['rows', 'view', 'selected', 'current']) if (t.includes(`this.${n}`)) out.push('.' + n);
  for (const [, n] of (t + c).matchAll(/\b(?:this|self|d)\.opts\.([a-zA-Z]+)/g)) out.push(n + ':');
  for (const m of (t + c).matchAll(/emit\([^,]+, '(s4-(?:change|select|toggle|row-action))'(?:, (?:Object\.assign\()?\{ type: (?:'([a-z]+)')?)?/g)) if (m[1] !== 's4-change') out.push(m[1]); else if (m[2]) out.push(m[1] + ':' + m[2]);
  for (const [, n] of part('Columns').matchAll(/this\.changed\('([a-z]+)'\)/g)) out.push('s4-change:' + n);
  return uniq(out);
}
export function tableProblems(reader) {
  const docs = tableDocs(reader.read('components/table/README.md')), code = tableCode(reader), internal = new Set(INTERNAL);
  return docs.filter((n) => !code.includes(n)).map((n) => `components/table/README.md lists ${n}, which the table does not have`)
    .concat(code.filter((n) => !docs.includes(n) && !internal.has(n)).map((n) => `the table has ${n}, which the list "Every method, option and event" in components/table/README.md does not (write it there, or name it in INTERNAL in scripts/api.mjs)`));
}

/* what the code still answers to: every name above without the "documented" filter, aliases and old values included */
export function present(reader) {
  const s = sources(reader), snap = snapshot(reader), D = dials(s.core);
  const jsWords = new Set(words(s.js, /\b(s4-[a-z0-9-]+)\b/g));
  const out = { ...snap };
  out.classes = uniq(cssClasses(s.css).concat([...jsWords]));
  out.tokens = uniq(snap.tokens.concat(words(s.css, /(--(?:s4|md)-[a-z0-9-]+)\s*:/g)));
  out.attrs = uniq(words(s.css + s.js, /\b(data-[a-z0-9-]+)/g).concat(words(s.js, /\bdataset\.([a-zA-Z]+)/g).map((x) => 'data-' + kebab(x))));
  out.values = uniq(cssValues(s.css).concat(Object.entries(D).flatMap(([a, vs]) => vs.map((v) => `${a}=${v}`)), words(s.readmes, /\b(data-[a-z0-9-]+="[^"]*")/g).map((p) => p.replace('="', '=').slice(0, -1))));
  out.api = uniq(docNames(s.js + '\n' + s.readmes + '\n' + s.framework, s.js).filter((n) => defines(s.js, n)));
  out.table = tableCode(reader).map((n) => 'table.' + n);
  out.events = uniq(words(s.js, /['"](s4-[a-z-]+)['"]/g));
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--ref');
  const reader = i > 0 ? gitReader(process.argv[i + 1]) : treeReader();
  console.log(JSON.stringify(process.argv.includes('--present') ? present(reader) : snapshot(reader), null, 1));
}
