#!/usr/bin/env node
/* Banned phrases (decision 0065): words that describe how Orion used to look, so the docs, the skill and the component
   pages never drift back to them. Records of the past (docs/decisions, docs/history, the issue log) and the packaged skill are left
   alone; everything a reader or Claude learns from today is checked.
   Usage: node scripts/check-words.mjs   (part of npm run check; exit 1 on a hit) */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SMALL, caseProblems as titleCase } from '../skill/orion/scripts/titlecase.mjs';
import { stripComments } from './packs.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
/* phrase -> what is true now */
const BANNED = [
  [/slides? from (the )?edge/i, 'nothing slides in from a screen edge: panels emerge out of their cause (decisions 0043, 0091)'],
  [/outlined buttons?/i, 'nothing is outlined: buttons are filled, tonal or text (decision 0023)'],
  [/thin outline/i, 'fields are filled, never outlined (decisions 0023, 0024)'],
  [/side rim/i, 'glass has no rim at all: one device-pixel line all round, only the content-facing edge on docked bars (decision 0088)'],
  [/outlined (chips?|text fields?|cards?)/i, 'nothing is outlined (decision 0023)'],
  [/drop for menus/i, 'menus fade in place (decision 0042)'],
  /* issue 110: the gallery and the button README still listed "outlined" as a look; these catch a variant list that names it */
  [/\b(filled|tonal|elevated),? (and |or )?outlined\b/i, 'nothing is outlined: name filled, tonal, elevated or text (decision 0023)'],
  [/\boutlined,? (and |or )?(elevated|text|filled)\b/i, 'nothing is outlined: name filled, tonal, elevated or text (decision 0023)'],
  [/\*\*outlined\*\*|<b>outlined<\/b>/i, 'nothing is outlined: the old variant name is only an alias (decision 0023)'],
  [/class="s4-(button|card)\b[^"]*"[^>]*data-variant="outlined"/, 'write the variant the markup means (elevated, tonal or text for a button, filled for a card); "outlined" is only an alias (decision 0023, migration 1.1.0-outlined)'],
  /* issue 165: the line took the glass's own text color in issue 141; the migration still called it neutral */
  [/neutral device-pixel (line|hairline)|one neutral (glass |device-pixel )?line|neutral line on every glass/i, 'the glass line is drawn in the glass\'s own text color (on-surface, a FAB\'s on-color), never a neutral, fixed white or ink line (decision 0088 as amended, issue 141)'],
  /* decision 0101: Orion leaves M3 Expressive's novelty shapes behind (round or rounded rectangle only) */
  [/\b(cookie|clover|sunny|flower|blob|burst|pentagon|gem)[- ](shape|shaped|polygon|avatar|crop|mask)\b|shape[- ]morph(ing)? (library|between)|expressive shape library|morphing (between )?(shapes|polygons)/i, 'Orion has no novelty shapes (cookie, clover, flower, blob): rounded rectangles and circles only (decision 0101)'],
  /* decision 0120: a question in markup (a dialog's headline, an inline confirm) asks about the thing and names its answers */
  [/s4-(dialog-headline|confirm-text)\b[^>]*>[^<]*\bare you sure\b/i, 'a question asks about the thing ("Delete this bill?"), never "Are you sure?"; what Undo can fix is done, then offers Undo (decisions 0047, 0120)'],
  [/data-(confirm-)?close="[^"]*"[^>]*>\s*(ok|okay|yes|no|sure|confirm)[.!]?\s*</i, 'a question\'s answers say what they do (Cancel, Delete, Discard, Allow), never OK, Yes or No (decisions 0064, 0120)'],
];
/* known-bad cases for the question rules (decision 0120): each must be caught, and the good answers must not be */
const QUESTION_BAD = ['<h2 class="s4-dialog-headline" id="x">Are you sure?</h2>', '<button class="s4-button" data-close="ok" type="button">OK</button>', '<button class="s4-button" data-confirm-close="">No</button>', '<button data-close="delete">Yes</button>'];
for (const bad of QUESTION_BAD) if (!BANNED.some(([re]) => re.test(bad))) { console.log(`check-words self-test: "${bad}" is not caught`); process.exit(1); }
if (['<h2 class="s4-dialog-headline">Delete this bill?</h2>', '<button data-close="cancel">Cancel</button><button data-close="delete">Delete</button>', '<button data-close="keep">Keep Notebook</button>'].some((ok) => BANNED.some(([re]) => re.test(ok)))) { console.log('check-words self-test: a named answer must not match'); process.exit(1); }
/* Decision 0103 (Orion is its own design language): the product is Orion, never "S4 Orion", and it is never described as another
   system. These are checked in every file a reader, Claude or an app sees, except records (decisions, history, releases, old
   changelog entries, migrations) and the exact lines allowed below. "M3" in a code symbol (M3Color, m3color.js) and the
   open-source Material Color Utilities credit are technical facts, not identity, and do not match. */
const IDENTITY = [
  [/S4 Orion/, 'the product is called Orion (decisions 0071, 0103); the s4 prefix is only a technical namespace (s4- classes, --s4- tokens, S4.theme)'],
  [/Material 3\b/i, 'Orion is its own design language, not Material 3 (decision 0103)'],
  [/\bM3 Expressive/i, 'Orion is its own design language, not M3 Expressive (decision 0103)'],
  [/\bM3E\b/, 'Orion is its own design language, not M3E (decision 0103)'],
  [/Material You/i, 'Orion is its own design language, not Material You (decision 0103)'],
  [/\bformerly\b[^.\n]{0,40}\bS4\b/i, 'do not present Orion as "formerly" anything outside records (decision 0103)'],
  [/Liquid Glass[- \u2013](inspired|like|style|look|effect)/i, 'Orion\'s glass is its own: very clear, on what floats (decisions 0004, 0103)'],
  [/Material Design|Google\/Android look/i, 'Orion is its own design language (decision 0103)'],
  [/\bs4-orion\b/i, 'the repo, the working branch (main), the skill and saved keys are Orion; s4-orion is an old name (decision 0103, owner 2026-12-15)'],
];
/* The one place the old names may stand outside records: the skill's legacy trigger clause, so apps made earlier still upgrade. */
const LEGACY_CLAUSE = 'an app that already uses Orion or the older S4 Orion or S4 Material skills';
/* known-bad cases: every one of these must be caught, or the check itself is broken (run on every `npm run check:words`) */
const SELF_TEST = ['Orion (formerly S4 Orion)', 'built on Material 3 Expressive', 'M3 Expressive buttons', 'the M3E look', 'Material You style', 'a Material 3 look', 'Material Design', 'a Google/Android look', 'push s4-orion', 'clear and Liquid Glass-inspired'];
for (const bad of SELF_TEST) if (!IDENTITY.some(([re]) => re.test(bad))) { console.log(`check-words self-test: "${bad}" is not caught`); process.exit(1); }
if (IDENTITY.some(([re]) => re.test('M3Color.scheme from m3color.js, Material Color Utilities (Apache 2.0)'))) { console.log('check-words self-test: the technical credit must not match'); process.exit(1); }
const SKIP_DIRS = new Set(['decisions', 'history', 'issues', 'reviews', 'dist', 'node_modules', 'out', 'img']);

function walk(dir, pick, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { if (!SKIP_DIRS.has(name)) walk(p, pick, out); }
    else if (pick(p)) out.push(p);
  }
  return out;
}
/* where the old names may still stand (decisions 0071, 0103): migrations (they quote what apps renamed), the changelog's released entries
   (1.2.0 and older; dated text stays as written), and the skill description's one legacy clause */
const IDENTITY_OK = (rel, line, lines, i) => rel.startsWith('tests/fixtures/upgrade/') || rel === 'skill/orion/scripts/upgrade.mjs' || rel.startsWith('migrations/') || rel.startsWith('skill/orion/migrations/') || (rel === 'CHANGELOG.md' && i >= lines.findIndex((l) => /^## \[1\.2\.0\]/.test(l))) || (rel === 'skill/orion/SKILL.md' && /^description: /.test(line) && line.includes(LEGACY_CLAUSE) && !IDENTITY.some(([re]) => re.test(line.replace(LEGACY_CLAUSE, ''))));
const files = [
  ...walk(join(root, 'docs'), (p) => /\.(md|html)$/.test(p)),
  ...walk(join(root, 'skill'), (p) => /\.(md|mjs|html)$/.test(p)),
  ...walk(join(root, '.claude'), (p) => /\.md$/.test(p)),
  ...walk(join(root, 'migrations'), (p) => /\.json$/.test(p)),   /* upgrade.mjs quotes them to apps (issue 165) */
].filter((p) => !p.endsWith('check-words.mjs'));
/* the component reference pages, their READMEs and the gallery describe today's look too (issue 110) */
files.push(...walk(join(root, 'components'), (p) => /\/README\.md$/.test(p) || /components\/([^/]+)\/\1\.html$/.test(p) || /components\/(index\.html|CONVENTIONS\.md)$/.test(p)),
  ...walk(join(root, 'templates'), (p) => /\.html$/.test(p)), join(root, 'demo/index.html'));
/* the product name is checked in more places than the old-look phrases (labs and templates may show old looks on purpose) */
const nameFiles = [
  ...['README.md', 'CHANGELOG.md', 'CLAUDE.md', 'package.json', 'index.html'].map((f) => join(root, f)),
  ...walk(join(root, 'templates'), (p) => /\.html$/.test(p)),
  ...walk(join(root, 'demo'), (p) => /\.(html|js|md)$/.test(p)),
  ...walk(join(root, 'explore'), (p) => /\.(html|js)$/.test(p)),
  ...walk(join(root, 'examples'), (p) => /\.(html|md)$/.test(p)),
  ...walk(join(root, 'tests'), (p) => /\.(md|html)$/.test(p)),
  ...walk(join(root, 'components'), (p) => /\/README\.md$/.test(p) || /components\/([^/]+)\/\1\.html$/.test(p) || /components\/README\.md$/.test(p)),
].filter((p) => !p.endsWith('check-words.mjs') && !files.includes(p));

/* identity (0103) is checked wider: tokens, sources of the components, scripts, the issue forms, the notices */
const identityFiles = [...new Set([...files, ...nameFiles,
  ...walk(join(root, 'tokens'), (p) => /tokens\/(src\/[^/]+\.tokens\.json|README\.md|index\.html)$/.test(p)),
  ...walk(join(root, 'components'), (p) => /\.(css|js)$/.test(p) && !/\/assets\/|orion[.-]|\/orion\.|m3color|gray\.css/.test(p)),
  ...walk(join(root, 'scripts'), (p) => /\.mjs$/.test(p)),
  ...walk(join(root, '.github'), (p) => /\.(md|ya?ml)$/.test(p)),
  ...['NOTICE.md', 'package.json', 'orion.json'].map((f) => join(root, f)),
].filter((p) => existsSync(p) && !p.endsWith('check-words.mjs')))];

let hits = 0;
for (const f of identityFiles) {
  const rel = relative(root, f);
  const lines = readFileSync(f, 'utf8').split('\n');
  lines.forEach((line, i) => {
    for (const [re, now] of IDENTITY) {
      const m = re.exec(line);
      /* the review labs in explore/ are dated records of how the language was chosen; they may compare against other systems, but never use the old name */
      if (rel.startsWith('explore/') && re.source !== 'S4 Orion' && !/s4-orion/.test(re.source)) continue;
      if (m && !IDENTITY_OK(rel, line, lines, i)) { hits++; console.log(`${rel}:${i + 1}: "${m[0]}": ${now}`); }
    }
  });
}
for (const f of files) {
  const lines = readFileSync(f, 'utf8').split('\n');
  lines.forEach((line, i) => {
    for (const [re, now] of BANNED) {
      const m = re.exec(line);
      if (m) { hits++; console.log(`${relative(root, f)}:${i + 1}: "${m[0]}": ${now}`); }
    }
  });
}
/* Title Case on the component pages (writing.md, decision 0120; GitHub #38): a label capitalises every word except a, an, the,
   and, but, or, nor and the short prepositions in its middle, which stay lowercase unless they belong to the verb before them
   (Sign In, Set Up). Two ways to miss it are caught: a small word capitalised in the middle of any label ("Parts Of A Whole",
   "Mark As Paid"), and a heading in sentence case ("Single open"). A label that ends in . ? ! : is a sentence or a question
   and is left alone, so is a label of one word or of more than nine (that is text, not a label). */
/* one list, shared with the page checker (skill/orion/scripts/titlecase.mjs), and it must be writing.md's list word for word */
{
  const doc = readFileSync(join(root, 'docs/foundations/writing.md'), 'utf8').replace(/\s+/g, ' ');
  const m = /except in the middle of a label: \*\*a, an, the; and, but, or, nor; and short prepositions\*\* \(([^)]*)\)/.exec(doc);
  const listed = m ? ['a', 'an', 'the', 'and', 'but', 'or', 'nor', ...m[1].split(/,\s*/)] : [];
  if (!m || listed.join(' ') !== SMALL.join(' ')) { console.log(`check-words: the Title Case small words in skill/orion/scripts/titlecase.mjs (${SMALL.join(' ')}) are not the list in docs/foundations/writing.md (${listed.join(' ') || 'not found'}); make them one list`); process.exit(1); }
}
const caseProblems = (text, heading) => titleCase(text, { lower: heading, max: 9 });
function labelsIn(html) {
  const src = html.replace(/<(script|style|code|pre)\b[\s\S]*?<\/\1>/g, '');
  const out = [], clean = (raw) => raw.replace(/<span[^>]*class="[^"]*s4-badge[^"]*"[^>]*>[^<]*<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();
  for (const m of src.matchAll(/<(h[1-4]|summary|button|th|label)\b[^>]*>([\s\S]*?)<\/\1>/g)) out.push([clean(m[2]), /^(h|s)/.test(m[1])]);
  for (const m of src.matchAll(/<(span|div|p|a|figcaption)\b[^>]*class="[^"]*\bs4-(?:[a-z-]+-title|nav-label|tab-label|chip-label)\b[^"]*"[^>]*>([^<]*)<\/\1>/g)) out.push([clean(m[2]), m[1] === 'figcaption']);
  return out;
}
const CASE_BAD = [['Done so far', true], ['Add To a List', true], ['Parts Of A Whole', true], ['Drag To Reorder', true], ['On A Colored Surface', true], ['Mark As Paid', false], ['Empty And Full', true], ['A Heading With an Action', true], ['Single open', true]];
const CASE_OK = [['Catch Up on Mail', true], ['Title, A to Z', true], ['Sort Z to A', true], ['Sign In and Sign Up', true], ['Continue to Payment', true], ['What It Runs On', true], ['Set Up Your Bar', false], ['No Letters Yet', true], ['Where should we send the tickets?', true], ['I approve this payment', false]];
for (const [t, h] of CASE_BAD) if (!caseProblems(t, h).length) { console.log(`check-words self-test: Title Case misses "${t}"`); process.exit(1); }
for (const [t, h] of CASE_OK) if (caseProblems(t, h).length) { console.log(`check-words self-test: Title Case flags "${t}"`); process.exit(1); }
/* the words Orion's own scripts write (a placeholder, a menu label, a tooltip: GitHub #44's palette said "Search Or Run A
   Command"): every string in a component's script, its text and its attributes, small words only (a string can be a sentence) */
function labelsInScript(js) {
  const out = [];
  for (const m of stripComments(js).matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"/g)) for (const t of (m[1] ?? m[2]).split(/<[^<>]*?(?:placeholder|aria-label|data-tooltip|title)="|<[^<>]*>|["<>]/)) out.push([t.trim(), false]);
  return out;
}
{ const said = labelsInScript(`/* 'Not A Label' */ x = '<input type="search" placeholder="Search Or Run A Command" aria-label="Search or run a command">';`).filter(([t]) => caseProblems(t, false).length).map((x) => x[0]);
  if (said.join() !== 'Search Or Run A Command') { console.log(`check-words self-test: the words a script writes: found ${JSON.stringify(said)}`); process.exit(1); } }
const casePages = walk(join(root, 'components'), (p) => /components\/([^/]+)\/\1\.html$/.test(p) || /components\/(index|base\/themes)\.html$/.test(p));
const appPages = ['templates', 'demo', 'examples'].flatMap((d) => walk(join(root, d), (p) => p.endsWith('.html')));   /* pages with names of their own: small words only */
const caseScripts = [...walk(join(root, 'components'), (p) => /components\/[^/]+\/[a-z0-9-]+\.js$/.test(p) && !/components\/assets\//.test(p)), ...walk(join(root, 'demo'), (p) => /demo\/(?!orion|icons|m3color)[a-z0-9-]+\.js$/.test(p))];
const labels = [...casePages.map((f) => [f, labelsIn]), ...appPages.map((f) => [f, (x) => [...labelsIn(x), ...[...x.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => labelsInScript(m[1]))].map(([t]) => [t, false])]), ...caseScripts.map((f) => [f, labelsInScript])];
const NAMES = ['Paper Moon Over Leith', 'Day Out to Gull Rock', 'Money In and Out'];   /* a photo and an outing in the templates; writing.md's own example of a word doing another job, in the dashboard; "The" is in names there too (Quests / The Lighthouse) */
for (const [f, read] of labels) for (const [text, heading] of read(readFileSync(f, 'utf8'))) for (const why of caseProblems(text, heading)) {
  if (appPages.includes(f) && (/^"The"/.test(why) || NAMES.includes(text))) continue;
  hits++; console.log(`${relative(root, f)}: "${text}": ${why} (writing.md, decision 0120)`);
}

if (hits) { console.log(`\n${hits} banned phrase(s) or labels not in Title Case: fix the text (decisions and history are exempt).`); process.exit(1); }
console.log(`Words: ${identityFiles.length} files, no banned phrases.`);
