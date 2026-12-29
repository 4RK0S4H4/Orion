#!/usr/bin/env node
/* npm run check:language (decision 0150): every word Orion shows, titles or announces is asked for, and every language file has them all.
     1. Reads every component script (scripts/language.mjs, with the tokens of scripts/mangle.mjs) and lists what it asks for. --list prints the
        list: the word, whether it is counted, what is put into it, the scripts that ask. components/words/en.json is the same list, built.
     2. Fails on a string that reaches a person without being asked for: what is given to textContent, aria-label, title, placeholder, a tooltip,
        S4.util.say, S4.snackbar, setCustomValidity or a message attribute; the text and the shown attributes of markup; and, wherever it stands, a
        string that reads like words (a capital and small letters, two words in a row, or one glued into a sentence: n + ' of ' + m). A key's name, a selector, what is only compared with and
        what goes to the console are none. ALLOWED below holds the rest, each with its reason; an entry nothing needs any more fails too.
     3. Reads every language file, components/words/<lang>.js: every word, none that is not asked for, every plural form that language chooses
        (Intl.PluralRules), everything that is put into a word and nothing else.
   It fails its own known-bad script and language files first (tests/fixtures/bad-language.js, and BAD below), so it can't go blind unseen.
     node scripts/check-language.mjs [--list] [file.js ...]   (files: only those of components/, such as table/table.js) */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { inspect, componentScripts, reference, languageFiles, faultsIn, formsOf, pseudo, slots } from './language.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), comp = join(root, 'components');
const LIST = process.argv.includes('--list'), only = process.argv.slice(2).filter((a) => a[0] !== '-');
const problems = [];

/* what reads like words and is none, or is not for the person who uses the app: script, the strings, why */
const ALLOWED = [
  ['code/code.js', ['JavaScript', 'TypeScript', 'Python', 'Shell', 'Bash', 'Diff', 'Text'], 'proper names: the languages and formats a code block is in'],
  ['core/color-kit.js', ['Primary', 'Secondary'], 'names of color roles, made into token names'],
  ['core/core.js', ['display flex-direction justify-content justify-items align-items'], 'a list of CSS properties'],
  ['core/core.js', ['" is not a value of that dial; use', 'or'], 'console messages for whoever builds the app'],
  ['commands/commands.js', ['Space', 'Return', 'Esc', 'Up', 'Down', 'Left', 'Right', 'CmdOrCtrl'], 'the names a desktop shell gives keys in its own menus (accelerators), the same in every language'],
  ['image-color/image-color.js', ['Deep Brown', 'Deep', 'Light', 'Muted'], 'the name a color keeps whoever reads it; say() takes it apart and asks for "Deep {name}"'],
  ['upload/upload.js', ['Files'], 'what the browser calls a drag that carries files'],
];

/* ---------- 0. it still sees ---------- */
{
  const src = readFileSync(join(root, 'tests/fixtures/bad-language.js'), 'utf8'), r = inspect(src, 'bad-language.js');
  const hit = new Set([...r.loud, ...r.faults].map((x) => x.line));
  src.split('\n').forEach((l, i) => {
    if (/\/\* BAD \*\/$/.test(l) && !hit.has(i + 1)) problems.push(`self-test: tests/fixtures/bad-language.js:${i + 1} went by: ${l.trim()}`);
    if (/\/\* fine \*\/$/.test(l) && hit.has(i + 1)) problems.push(`self-test: tests/fixtures/bad-language.js:${i + 1} was stopped, and is fine: ${[...r.loud, ...r.faults].find((x) => x.line === i + 1).text}`);
  });
  const REF = { Close: { counted: false, placeholders: [] }, 'Remove {name}': { counted: false, placeholders: ['name'] }, '{n} Rows': { counted: true, one: '{n} Row', number: 'n', placeholders: ['n'] }, '{n} selected': { counted: false, number: 'n', placeholders: ['n'] }, '{n}': { counted: false, number: 'n', placeholders: ['n'], optional: true }, '{n} kg': { counted: true, one: '{n} kg', number: 'n', fraction: true, placeholders: ['n'] } };
  const file = (lang, change, head = 'Not yet read by a native speaker.') => {
    const map = { Close: 'x', 'Remove {name}': 'x {name}', '{n} selected': 'x {n}' };
    for (const k of ['{n} Rows', '{n} kg']) map[k] = Object.fromEntries([...formsOf(lang, k === '{n} kg').keys()].map((c) => [c, 'x {n}']));
    change(map); return [lang, `/* ${head} */\nS4.words('${lang}', ${JSON.stringify(map)}, true);`];
  };
  const GOOD = [file('de', () => {}), file('ar', (m) => { m['{n} Rows'].two = 'x'; }), file('ja', (m) => { m['{n} Rows'] = 'x {n}'; }), file('cs', () => {}), file('es', (m) => { m['{n} selected'] = { one: 'x {n}', many: 'x {n}', other: 'x {n}' }; }), file('de', (m) => { m['{n}'] = '{n}.'; })];
  const BAD = [
    ['a word missing', file('de', (m) => { delete m.Close; }), /"Close" is missing/],
    ['an unknown word', file('de', (m) => { m['Clsoe'] = 'x'; }), /"Clsoe" is no word/],
    ['a plural form missing', file('de', (m) => { delete m['{n} Rows'].one; }), /lacks the form one/],
    ['a form of large numbers missing', file('es', (m) => { delete m['{n} Rows'].many; }), /lacks the form many/],
    ['a form of Arabic missing', file('ar', (m) => { delete m['{n} Rows'].few; }), /lacks the form few/],
    ['a form only fractions choose missing', file('cs', (m) => { delete m['{n} kg'].many; }), /lacks the form many/],
    ['a form the language has not', file('ja', (m) => { m['{n} Rows'].one = 'x {n}'; }), /has a form one/],
    ['one string for a counted word', file('de', (m) => { m['{n} Rows'] = 'x {n}'; }), /is counted/],
    ['forms where nothing is counted', file('de', (m) => { m.Close = { one: 'x', other: 'x' }; }), /nothing in it is counted/],
    ['a placeholder left out', file('de', (m) => { m['Remove {name}'] = 'x'; }), /lacks \{name\}/],
    ['a placeholder in another language', file('de', (m) => { m['Remove {name}'] = 'x {Name}'; }), /has \{Name\}/],
    ['the number left out where a form stands for several', file('bn', (m) => { m['{n} Rows'].one = 'x'; }), /one lacks \{n\}/],
    ['an empty word', file('de', (m) => { m.Close = ' '; }), /is empty/],
    ['the mark of a key in a word', file('de', (m) => { m.Close = 'x^y'; }), /holds a \^/],
    ['markup', file('de', (m) => { m.Close = '<b>x</b>'; }), /holds markup/],
    ['no word on who read it', file('de', () => {}, 'German.'), /first comment/],
    ['another language than its name', ['fr', file('de', () => {})[1]], /is not one S4\.words\('fr'/],
    ['a word twice', ['de', file('de', () => {})[1].replace('"Close"', '"Close":"y","Close"')], /is there twice/],
  ];
  for (const [l, s] of GOOD) for (const f of faultsIn(l, s, REF)) problems.push(`self-test: a ${l} file that is fine was stopped: ${f}`);
  for (const [what, [l, s], want] of BAD) if (!faultsIn(l, s, REF).some((f) => want.test(f))) problems.push(`self-test: ${what} (${l}) went by: ${faultsIn(l, s, REF).join('; ') || 'nothing said'}`);
  const p = pseudo('Remove {name}'); if (slots(p).join() !== 'name' || /emove/.test(p) || p.length < 'Remove {name}'.length + 3) problems.push(`self-test: the made-up language says "${p}" for "Remove {name}"`);
}

/* ---------- 1 and 2. the scripts ---------- */
const files = componentScripts(comp).filter((f) => !only.length || only.includes(f)), used = new Set(), found = {};
for (const f of only) if (!files.includes(f)) problems.push(`no script components/${f}`);
for (const f of files) {
  const r = inspect(readFileSync(join(comp, f), 'utf8'), f), rows = [];
  for (const x of r.loud) { const a = ALLOWED.find(([g, list]) => g === f && list.some((t) => t === x.text || (t.length > 40 && x.text.startsWith(t)))); if (a) used.add(a[0] + a[2] + a[1].find((t) => t === x.text || x.text.startsWith(t))); else rows.push([x.line, `"${x.text.length > 90 ? x.text.slice(0, 87) + '…' : x.text}" ${x.why}`]); }
  for (const x of r.faults) rows.push([x.line, x.why]);
  if (rows.length) found[f] = rows.sort((a, b) => a[0] - b[0]);
}
if (!only.length) for (const [f, list, why] of ALLOWED) for (const t of list) if (!used.has(f + why + t)) problems.push(`ALLOWED: ${f} no longer writes "${t}"; take it off the list`);

/* ---------- 3. the languages ---------- */
const ref = reference(comp), langs = languageFiles(comp), counts = {};
for (const k of Object.keys(JSON.parse(readFileSync(join(comp, 'words/notes.json'), 'utf8')))) if (!ref[k]) problems.push(`components/words/notes.json: a note on "${k}", which nothing asks for`);
if (!only.length) for (const l of langs) {
  const faults = faultsIn(l, readFileSync(join(comp, 'words', l + '.js'), 'utf8'), ref); counts[l] = faults.length;
  for (const f of faults) problems.push(`components/words/${l}.js: ${f}`);
}

const keys = Object.entries(ref).filter(([, r]) => !only.length || r.where.some((w) => only.includes(w)));
if (LIST) for (const [k, r] of keys) console.log(`${JSON.stringify(k)}${r.counted ? ` counted (one: ${JSON.stringify(r.one)})` : ''}${r.placeholders.length ? ` {${r.placeholders.join('} {')}}` : ''}  ${r.where.join(', ')}`);
const n = Object.values(found).reduce((a, x) => a + x.length, 0);
for (const [f, rows] of Object.entries(found)) { console.log(`components/${f}: ${rows.length} to ask for (W('…'), or the mark of a table of words; decision 0150)`); for (const [l, why] of rows) console.log(`  :${l} ${why}`); }
for (const p of problems) console.log(p);
const sum = `${keys.length} words asked for in ${new Set(keys.flatMap(([, r]) => r.where)).size} scripts, ${keys.filter(([, r]) => r.counted).length} of them counted, ${keys.filter(([, r]) => r.note).length} with a note; ${ALLOWED.reduce((a, x) => a + x[1].length, 0)} strings allowed by name; languages: ${langs.join(', ') || 'none'}`;
if (n || problems.length) { console.error(`check-language: ${n} strings not asked for in ${Object.keys(found).length} scripts, ${problems.length} other faults. ${sum}`); process.exit(1); }
console.log(`Every word is asked for. ${sum}, complete.`);
