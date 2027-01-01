#!/usr/bin/env node
/* The upgrade in the app of someone who was not careful, and from a copy of Orion that is between two releases (round 159, decision 0152).
   1. Unreleased code: a copy of the skill whose files are not the last release's (made here, so it holds before and after any release), with a
      migration past its number. An app gets the code and its steps, orion.json says so, more code brings only the steps that are new,
      and the release that follows brings the rest and clears the record. A released copy is never put over it. An app that loads by
      address stays on releases.
   2. The skill as it is in this repo: a 2.2.1 app with a spark chart, by the script the skill ships. Its chart is a .s4-spark afterwards.
   3. Links, broken and looping ones and one out of the app; files that are not UTF-8; an orion.json that cannot be read; work that is not
      committed; a write that fails half way and a program that is killed.
   4. Twice in a row: the second run writes nothing, not even the report with its ticks.
   Usage: node tests/upgrade-safe.mjs [--script=<another upgrade.mjs>] (no browser) */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, cpSync, readdirSync, lstatSync, symlinkSync, readlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = join(root, 'tests/out/upgrade-safe'), skill = join(root, 'skill/orion');
const script = (process.argv.find((a) => a.startsWith('--script=')) || '').slice(9) || join(skill, 'scripts/upgrade.mjs');
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
const fails = [], say = (ok, what) => { if (!ok) fails.push(what); console.log(`  ${ok ? '✓' : '✗'} ${what}`); };
const run = (args, opts = {}) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', timeout: 600000, ...opts });
const text = (...p) => readFileSync(join(...p), 'utf8'), sha1 = (b) => createHash('sha1').update(b).digest('hex');
/* everything in a folder: names, bytes, where links point */
const all = (d) => { const o = {}; const walk = (p) => { for (const n of readdirSync(p).sort()) { if (n === '.git') continue; const f = join(p, n), st = lstatSync(f), r = relative(d, f); if (st.isSymbolicLink()) o[r] = '-> ' + readlinkSync(f); else if (st.isDirectory()) walk(f); else o[r] = sha1(readFileSync(f)); } }; walk(d); return o; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const app = (name, files) => { const d = join(out, name); for (const [f, t] of Object.entries(files)) { mkdirSync(dirname(join(d, f)), { recursive: true }); writeFileSync(join(d, f), t); } return d; };
const json = (r) => { try { return JSON.parse(r.stdout); } catch { return {}; } };
const plain = (r) => r.status === 2 && r.stderr.trim().split('\n').length === 1 && /^upgrade: /.test(r.stderr) && !/\n\s+at /.test(r.stderr);   /* one line that says it, and no stack */
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const page = (v, body, head = '<link rel="stylesheet" href="orion.min.css">') => `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="orion" content="${v}">\n<title>App</title>\n${head}\n</head>\n<body>\n<main class="s4-content">\n${body}\n</main>\n<script src="app.js"></script>\n</body>\n</html>\n`;

/* a copy of Orion: its files say `says`; `is` is the code (any words); released: the release list holds these very files */
function copy(name, { says, is, migrations = {}, releases = {} }) {
  const d = join(out, name), files = { 'orion.min.css': `/* Orion ${says} stylesheet, minified. */\n.x{--is:"${is}"}\n`, 'orion.min.js': `/* Orion ${says} runtime, minified. */\n"${is}";\n` };
  mkdirSync(join(d, 'assets'), { recursive: true }); mkdirSync(join(d, 'migrations'));
  for (const [f, t] of Object.entries(files)) writeFileSync(join(d, 'assets', f), t);
  for (const [v, m] of Object.entries(migrations)) writeFileSync(join(d, 'migrations', v + '.json'), JSON.stringify({ version: v, renames: [], removals: [], judgment: [], ...m }));
  writeFileSync(join(d, 'migrations/releases.json'), JSON.stringify({ latest: '7.0.0', versions: releases }));
  return { d, files, hashes: Object.fromEntries(Object.entries(files).map(([f, t]) => [f, sha1(t)])) };
}

console.log('a copy of Orion between two releases');
{
  const m7 = { from: '6.0.0', summary: 'Seven.', renames: [{ kind: 'class', from: 's4-six', to: 's4-seven' }] };
  const first = { from: '7.0.0', major: true, summary: 'Eight.', renames: [{ kind: 'class', from: 's4-one', to: 's4-uno' }], judgment: [{ id: '8.0.0-look', decision: '0001', title: 'Look at one', what: 'Look.', find: { classes: ['s4-uno'] } }] };
  /* what the next round adds: the old name comes back with another meaning, so a step done twice would show */
  const more = { ...first, renames: [...first.renames, { kind: 'class', from: 's4-two', to: 's4-due' }], judgment: [...first.judgment, { id: '8.0.0-more', decision: '0002', title: 'Look at two', what: 'Look again.', find: { classes: ['s4-due'] } }] };
  const seven = copy('orion-7', { says: '7.0.0', is: 'seven', migrations: { '7.0.0': m7 } }), sixR = { files: {} }, r7 = { files: { ...seven.hashes, 'characters/ember.css': sha1('') } };
  writeFileSync(join(seven.d, 'migrations/releases.json'), JSON.stringify({ latest: '7.0.0', versions: { '6.0.0': sixR, '7.0.0': r7 } }));
  const next = copy('orion-7-next', { says: '7.0.0', is: 'eight so far', migrations: { '7.0.0': m7, '8.0.0': first }, releases: { '7.0.0': r7 } });
  const later = copy('orion-7-later', { says: '7.0.0', is: 'eight, nearly', migrations: { '7.0.0': m7, '8.0.0': more }, releases: { '7.0.0': r7 } });
  const eight = copy('orion-8', { says: '8.0.0', is: 'eight', migrations: { '7.0.0': m7, '8.0.0': more } });
  writeFileSync(join(eight.d, 'migrations/releases.json'), JSON.stringify({ latest: '8.0.0', versions: { '7.0.0': r7, '8.0.0': { files: eight.hashes } } }));
  const files = { 'index.html': page('6.0.0', '<p class="s4-six s4-one s4-two">Hi</p>'), 'app.js': '1;\n', 'orion.min.css': '/* Orion 6.0.0 stylesheet, minified. */\n', 'orion.min.js': '/* Orion 6.0.0 runtime, minified. */\n' };
  const go = (d, from, ...more_) => { const r = run([d, '--source', from.d, '--write', '--no-check', '--json', ...more_]); return { r, R: json(r), page: text(d, 'index.html'), rec: existsSync(join(d, 'orion.json')) ? JSON.parse(text(d, 'orion.json')) : {}, md: existsSync(join(d, 'orion-upgrade.md')) ? text(d, 'orion-upgrade.md') : '' }; };
  const open_ = (t) => t.split('<!-- orion: earlier reports')[0], count = (t, w) => t.split(w).length - 1;
  const a = app('app-between', files), one = go(a, next);
  say(one.r.status === 0 && /class="s4-seven s4-uno s4-two"/.test(one.page) && text(a, 'orion.min.css') === next.files['orion.min.css'], `the app gets the code and the steps of both, the release and what is past it (${(one.page.match(/class="s4-[^c][^"]*"/) || [])[0]})`);
  say(/content="7\.0\.0"/.test(one.page) && one.rec.orion === '7.0.0', 'the page and orion.json keep the number the files say, so nothing disagrees');
  say(one.rec.unreleased && one.rec.unreleased.toward === '8.0.0' && /^[0-9a-f]{10}$/.test(one.rec.unreleased.code) && one.rec.unreleased.steps.includes('class s4-one to s4-uno') && one.rec.unreleased.steps.includes('8.0.0-look'), `orion.json says that it is unreleased 8.0.0 code, which, and what was done (${JSON.stringify(one.rec.unreleased)})`);
  say(/# Orion upgrade: 6\.0\.0 to 7\.0\.0 with unreleased 8\.0\.0 code/.test(one.md) && /This is not a release/.test(one.md) && /\*\*8\.0\.0\*\* \(major, not released yet\)/.test(one.md) && /Look at one/.test(one.md), 'the report says it too, and lists what to look at');
  /* the app goes on with the new code: it writes s4-one for something of its own */
  writeFileSync(join(a, 'index.html'), one.page.replace('Hi', '<b class="s4-one">Mine</b>')); writeFileSync(join(a, 'orion-upgrade.md'), one.md.replace('- [ ]', '- [x]'));
  const before = all(a), again = go(a, next);
  say(again.r.status === 0 && same(before, all(a)), `a second run writes nothing, and the ticks in the report stay (${Object.keys(before).filter((k) => all(a)[k] !== before[k]).join(', ') || 'no file changed'})`);
  const b = join(out, 'app-straight'); cpSync(a, b, { recursive: true });
  const two = go(a, later);
  say(/class="s4-one">Mine/.test(two.page) && /s4-seven s4-uno s4-due/.test(two.page), 'more unreleased code: only the step that is new is done, the others are not done twice');
  say(/Look at two/.test(two.md) && !/Look at one/.test(open_(two.md)) && /2 steps of 8\.0\.0 are done already/.test(two.md) && two.rec.unreleased.steps.length === 4, `its report lists only what has come since (${two.rec.unreleased && two.rec.unreleased.steps.length} steps on record)`);
  /* round 162: a new report took the place of the last, and the items nobody had got to were gone with it, with the ticks and the notes */
  {
    const c = app('app-open', files); go(c, next);
    writeFileSync(join(c, 'orion-upgrade.md'), text(c, 'orion-upgrade.md').replace(/(- \[ \] \*\*Look at one[^\n]*)/, '$1\n  Asked Ann about this one.\n- [x] **My own, done**\n- [ ] My own, to do').replace('## Changed files', 'A line of mine.\n\n## Changed files'));
    const n1 = go(c, later), o1 = open_(n1.md);
    say(/- \[ \] \*\*Look at two/.test(o1) && /### Still open from the earlier upgrade[^]*- \[ \] \*\*Look at one[^\n]*\*\(from the earlier upgrade, 6\.0\.0 to 7\.0\.0[^\n]*\)\*\n  Asked Ann about this one\.\n- \[ \] My own, to do/.test(o1), 'an item nobody ticked goes on in the next report, marked, with the note under it; so does one the person wrote');
    say(!/Look at one/.test(o1.split('### Still open')[0]) && /A line of mine\./.test(n1.md) && /- \[x\] \*\*My own, done/.test(n1.md) && count(n1.md, '- [ ] **Look at one') === 1 && !/My own, done/.test(o1), 'the ticks and every other note stay, in the earlier report at the end, and nothing is open twice');
    const n2 = go(c, eight), o2 = open_(n2.md);
    say(count(o2, '- [ ] **Look at one') === 1 && count(o2, 'from the earlier upgrade, 6.0.0') === 2 && /Look at two[^\n]*\*\(from the earlier upgrade, 7/.test(o2) && count(n2.md, 'A line of mine.') === 1 && count(n2.md, '<!-- orion: earlier reports') === 1 && count(n2.md, '# Orion upgrade: ') === 3, `a third upgrade carries both, each marked once, and keeps both reports (${count(n2.md, '# Orion upgrade: ')} in the file)`);
    const c0 = all(c); go(c, eight); say(same(c0, all(c)), 'and a run with nothing to do leaves it');
    /* the same steps again, from a copy that forgot them: a tick on the same item stays, an item is there once */
    writeFileSync(join(c, 'index.html'), files['index.html']); rmSync(join(c, 'orion.json')); writeFileSync(join(c, 'orion-upgrade.md'), n1.md.replace('- [ ] **Look at two', '- [x] **Look at two').replace(/\r?\n/g, '\r\n'));
    const n3 = open_(go(c, eight).md);
    say(/- \[x\] \*\*Look at two/.test(n3) && count(n3, 'Look at one') === 1 && /Look at one[^\n]*\n  Asked Ann/.test(n3), 'an item that comes again is there once, with its note, and its tick where nothing about it is new');
    const l1 = app('app-latin-report', { ...files }); writeFileSync(join(l1, 'orion-upgrade.md'), Buffer.from('caf\xe9 - [ ] mine', 'latin1')); const lr = go(l1, next);
    say(/orion-upgrade\.md is there already and is not UTF-8/.test(lr.r.stderr) && readFileSync(join(l1, 'orion-upgrade.md')).includes(0xe9), 'a report that is not UTF-8 is left as it is, and the run says so');
  }
  const back = go(a, seven);
  say(plain(back.r) && /unreleased 8\.0\.0 code/.test(back.r.stderr) && same(all(a), all(a)) && text(a, 'orion.min.css') === later.files['orion.min.css'], `the released 7.0.0 is not put over it (exit ${back.r.status}: ${back.r.stderr.trim().slice(0, 120)})`);
  const older = go(a, next);
  say(/1 step that this copy of Orion does not have: class s4-two to s4-due/.test(older.md) || /does not have: [^\n]*s4-two to s4-due/.test(older.md), 'a copy that knows less than the app has had is named');
  go(a, later);
  const rel = go(a, eight);
  say(rel.rec.orion === '8.0.0' && !rel.rec.unreleased && /content="8\.0\.0"/.test(rel.page) && /class="s4-one">Mine/.test(rel.page) && text(a, 'orion.min.css') === eight.files['orion.min.css'], `the release: the number moves, the record of unreleased code is gone, no step is done again (${rel.rec.orion})`);
  const beforeR = all(a); go(a, eight); say(same(beforeR, all(a)), 'and a run after it writes nothing');
  const s = go(b, eight);
  say(/s4-seven s4-uno s4-due/.test(s.page) && /class="s4-one">Mine/.test(s.page) && /Look at two/.test(s.md) && !/Look at one/.test(open_(s.md)), 'straight from the first unreleased code to the release: the one step that was missing, once');
  /* the released 7.0.0 is wanted, or the app loads by address */
  const to = go(app('app-to', files), next, '--to', '7.0.0');
  say(plain(to.r) && /no copy of the released 7\.0\.0/.test(to.r.stderr), `--to the released version from a copy that has not got it says so (${to.r.stderr.trim().slice(0, 140)})`);
  const u = go(app('app-address', { 'index.html': page('6.0.0', '<p class="s4-six s4-one">Hi</p>', '<link rel="stylesheet" href="https://4rk0s4h4.github.io/Orion/releases/6.0.0/orion.min.css">\n<link rel="stylesheet" href="https://4rk0s4h4.github.io/Orion/releases/6.0.0/characters/ember.css">'), 'app.js': '1;\n' }), next);
  say(/s4-seven s4-one/.test(u.page) && /releases\/7\.0\.0\/orion\.min\.css/.test(u.page) && !u.rec.unreleased && /The app loads Orion from an address/.test(u.md), 'an app that loads by address gets the release, and none of the steps past it');
  say(/releases\/7\.0\.0\/characters\/ember\.css/.test(u.page), `a character loaded by address moves with it (${(u.page.match(/releases\/[\d.]+\/characters[^"]*/) || [])[0]})`);
  /* a new app made from unreleased code */
  const n = app('app-new', { 'index.html': page('7.0.0', '<p>Hi</p>'), 'app.js': '1;\n', ...next.files }), init = run([n, '--source', next.d, '--init']), rec = JSON.parse(text(n, 'orion.json'));
  say(init.status === 0 && rec.unreleased && rec.unreleased.steps.length === 2 && /with unreleased 8\.0\.0 code/.test(init.stdout), `--init in an app made from it records it (${init.stdout.trim().slice(0, 70)})`);
  const o = app('app-old-init', { ...files, 'index.html': files['index.html'].replace('6.0.0', '7.0.0'), ...seven.files }); run([o, '--source', next.d, '--init']);
  say(!JSON.parse(text(o, 'orion.json')).unreleased, '--init in an app on the released files does not');
}

console.log(`the skill of this repo (${version}): a 2.2.1 app with a spark chart`);
{
  const a = app('app-spark', { 'index.html': page('2.2.1', '<figure class="s4-chart" data-chart data-type="spark" data-values="4,6,5,9" aria-label="Orders"></figure>', '<link rel="stylesheet" href="orion.min.css"><script src="orion.min.js" defer></script>'), 'app.js': 'addEventListener("s4-change", () => {});\n' });
  for (const f of ['orion.min.css', 'orion.min.js', 'icons.js', 'inter-variable.woff2']) cpSync(join(root, 'releases/2.2.1', f), join(a, f));
  const r = run([a, '--write', '--no-check', '--json']), R = json(r), md = existsSync(join(a, 'orion-upgrade.md')) ? text(a, 'orion-upgrade.md') : '', rec = JSON.parse(text(a, 'orion.json'));
  say(r.status === 0 && /<figure class="s4-spark" data-values="4,6,5,9"/.test(text(a, 'index.html')), `the chart is a spark of today's kind (${(text(a, 'index.html').match(/<figure[^>]*>/) || [])[0]})`);
  say(/\*\*3\.0\.0\*\*/.test(md) && /app\.js:1/.test(md), 'the report has 3.0.0\'s step and names the app\'s own listener');
  const shipped = JSON.parse(text(root, 'releases/index.json')).versions[version], isRelease = shipped && Object.entries(shipped.files).every(([f, s]) => !/^orion\..*min\./.test(f) || (existsSync(join(skill, 'assets', f)) && sha1(readFileSync(join(skill, 'assets', f))) === s));
  if (shipped && !isRelease) say(rec.unreleased && rec.unreleased.steps.length > 20 && R.unreleased, `orion.json says that ${version} holds unreleased ${rec.unreleased && rec.unreleased.toward} code (${rec.unreleased && rec.unreleased.steps.length} steps)`);
  else say(!rec.unreleased, `a released copy records no unreleased code`);
  const before = all(a); run([a, '--write', '--no-check']); say(same(before, all(a)), 'a second run writes nothing');
}

console.log('an app with links, other encodings and work that is not committed');
{
  const src = copy('orion-9', { says: '9.0.0', is: 'nine', migrations: { '9.0.0': { from: '8.0.0', summary: 'Nine.', renames: [{ kind: 'class', from: 's4-one', to: 's4-uno' }] } } });
  const go = (d, ...x) => run([d, '--source', src.d, '--no-check', ...x]);
  const files = { 'index.html': page('8.0.0', '<p class="s4-one">Hi</p>'), 'app.js': 'x = "s4-one";\n', 'orion.min.css': '/* Orion 8.0.0 stylesheet, minified. */\n', 'orion.min.js': '/* Orion 8.0.0 runtime, minified. */\n' };
  const outside = app('outside', { 'theirs.html': page('8.0.0', '<p class="s4-one">Theirs</p>'), 'theirs.css': '.s4-one { color: red }\n', 'orion.min.css': '/* Orion 8.0.0 stylesheet, minified. */\n' });
  const a = app('app-links', files);
  symlinkSync(outside, join(a, 'shared')); symlinkSync(join(outside, 'theirs.html'), join(a, 'theirs.html')); symlinkSync(join(out, 'nowhere'), join(a, 'gone.css')); symlinkSync('.', join(a, 'loop')); symlinkSync('self.js', join(a, 'self.js'));
  const o0 = all(outside), dry = go(a), r = go(a, '--write'), md = existsSync(join(a, 'orion-upgrade.md')) ? text(a, 'orion-upgrade.md') : '';
  say(dry.status === 0 && r.status === 0 && /s4-uno/.test(text(a, 'index.html')), `an app with links to a folder, a file, nothing and itself is upgraded (exit ${r.status}${r.status ? ': ' + r.stderr.trim().split('\n')[0] : ''})`);
  say(same(o0, all(outside)), 'what the links point to is not touched');
  say(['shared', 'theirs.html', 'gone.css', 'loop', 'self.js'].every((x) => md.includes(`\`${x}\`: a link`)), 'the report names every link it left alone');
  for (const f of ['orion.json', 'orion-upgrade.md']) {
    const l = app('app-link-' + f, files), t = join(outside, 'their-' + f); writeFileSync(t, '{}'); symlinkSync(t, join(l, f)); const b0 = all(l), w = go(l, '--write');
    say(text(outside, 'their-' + f) === '{}' && (f === 'orion.json' ? plain(w) && same(b0, all(l)) : w.status === 0 && /could not be written \(orion-upgrade\.md is a link\)/.test(w.stderr)), `${f} as a link is not written through (exit ${w.status}: ${w.stderr.trim().split('\n')[0].slice(0, 110)})`);
  }
  symlinkSync(a, join(out, 'app-by-link')); say(go(join(out, 'app-by-link')).status === 0, 'the app itself named by a link is fine');
  /* a page whose files stand above the app: nothing is written there */
  const lean = app('above/app', { 'index.html': page('8.0.0', '<p class="s4-one">Hi</p>', '<link rel="stylesheet" href="../orion.min.css">') }); writeFileSync(join(out, 'above/orion.min.css'), files['orion.min.css']); go(lean, '--write');
  say(text(out, 'above/orion.min.css') === files['orion.min.css'], 'a file above the app is not touched');

  const latin = Buffer.from(page('8.0.0', '<p class="s4-one">Café, 20 °C</p>').replace('utf-8', 'iso-8859-1'), 'latin1'), utf16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('.s4-one { color: red }', 'utf16le')]);
  const e = app('app-latin', { ...files, 'old.html': latin, 'notes.css': utf16, 'plain.md': Buffer.from('Caf\xe9', 'latin1'), 'bom.html': '\uFEFF' + page('8.0.0', '<p class="s4-one">é</p>') }), w = go(e, '--write'), em = text(e, 'orion-upgrade.md');
  say(w.status === 0 && readFileSync(join(e, 'old.html')).equals(latin) && readFileSync(join(e, 'notes.css')).equals(utf16) && /s4-uno/.test(text(e, 'index.html')), 'files in Latin-1 and UTF-16 keep every byte, the rest is upgraded');
  say(/`old\.html`: not UTF-8\. \*\*It names Orion parts and was not upgraded/.test(em) && /`notes\.css`: not UTF-8/.test(em) && /`plain\.md`: not UTF-8\n/.test(em), 'the report names them, and which of them still need the upgrade');
  say(text(e, 'bom.html').startsWith('\uFEFF<!doctype') && /class="s4-uno">é/.test(text(e, 'bom.html')), 'a UTF-8 file that starts with a mark keeps it');

  for (const [what, t] of [['cut off', '{ "orion": "8.0.0", '], ['a list', '[]'], ['nothing', ''], ['a version that is none', '{ "orion": "latest" }'], ['ignore as a word', '{ "orion": "8.0.0", "ignore": "dist" }'], ['overrides as an object', '{ "orion": "8.0.0", "overrides": {} }'], ['not UTF-8', Buffer.from('{ "orion": "8.0.0", "brand": { "seed": "\xe9" } }', 'latin1')]]) {
    const d = app('app-json', { ...files, 'orion.json': t }), b0 = all(d), r1 = go(d, '--write'), r2 = go(d, '--init');
    say(plain(r1) && plain(r2) && /orion\.json/.test(r1.stderr) && /Nothing was written/.test(r1.stderr) && same(b0, all(d)), `orion.json ${what}: said in a line, nothing written (exit ${r1.status}: ${r1.stderr.trim().split('\n')[0].slice(0, 120)})`);
  }

  const git = (d, ...x) => spawnSync('git', ['-C', d, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...x], { encoding: 'utf8' });
  const g = app('app-git', files); git(g, 'init', '-q'); git(g, 'add', '-A'); git(g, 'commit', '-qm', 'one');
  const clean = go(g); writeFileSync(join(g, 'app.js'), 'x = "s4-one"; y = 1;\n'); const dirtyDry = go(g), dirty = go(g, '--write');
  say(!/not committed/.test(clean.stdout + clean.stderr) && /1 file in the app has changes that are not committed \(app\.js\)/.test(dirtyDry.stdout) && /not committed \(app\.js\)/.test(dirty.stderr) && dirty.status === 0, 'work that is not committed is said in the plan and again before it writes; a clean app hears nothing');

  /* a write that fails: the biggest file does not fit (a limit on what the program may write), so nothing at all has changed */
  const big = { ...files, 'big.css': `.s4-one { color: red }\n${'/* long */\n'.repeat(60000)}` }, f = app('app-full', big), f0 = all(f);
  const full = spawnSync('bash', ['-c', 'trap "" XFSZ; ulimit -f 200; exec "$@"', 'x', process.execPath, script, f, '--source', src.d, '--no-check', '--write'], { encoding: 'utf8' });
  say(plain(full) && /big\.css could not be written/.test(full.stderr) && /Nothing was changed/.test(full.stderr) && same(f0, all(f)), `a disk that is full half way: no file has changed, none is left over (exit ${full.status}: ${full.stderr.trim().split('\n')[0].slice(0, 120)})`);
  /* and one that is killed while it writes: every file is the old one or the new one */
  const want = all((() => { const d = app('app-want', big); go(d, '--write'); return d; })());
  const k = app('app-killed', big), k0 = all(k); spawnSync('bash', ['-c', 'ulimit -c 0; ulimit -f 200; exec "$@"', 'x', process.execPath, script, k, '--source', src.d, '--no-check', '--write'], { encoding: 'utf8' });
  const k1 = all(k), half = Object.keys(k0).filter((x) => k1[x] !== k0[x] && k1[x] !== want[x]);
  say(!half.length, `a program killed while it writes leaves no file half written${half.length ? ' (' + half.join(', ') + ')' : ''}`);
}

if (fails.length) { console.error(`\n${fails.length} upgrade-safe proof(s) failed:\n- ${fails.join('\n- ')}`); process.exit(1); }
console.log('\nupgrade-safe: ok');
