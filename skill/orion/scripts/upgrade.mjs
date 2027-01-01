#!/usr/bin/env node
/* Upgrade an app to a newer Orion (decision 0075). Dry run by default: it prints what it would do and changes nothing.
     node <skill>/scripts/upgrade.mjs <app-dir>                 dry run to the Orion this script ships with
     node <skill>/scripts/upgrade.mjs <app-dir> --write         do it, write orion-upgrade.md, run the page checker
     node <skill>/scripts/upgrade.mjs <app-dir> --init          only write orion.json (a new app, or one that has none)
   Options: --to <version> (default: the version of the Orion it reads), --source <dir> (an Orion repo checkout or an
   unpacked skill; default: this skill), --migrations <dir> (more migration files, repeatable), --report <file>,
   --no-check (skip the page checker), --json (print the result as JSON).
   What it does, in order:
   1. Finds the app's Orion version: orion.json, then <meta name="orion">, the banners of vendored Orion files and pinned
      release URLs; the oldest wins, so no migration is skipped. An app with none counts as 1.0.0 and is reported.
      And which code this copy ships: files that are not the release's they name are unreleased, and bring the next version's steps.
   2. Replaces vendored Orion files (orion*.css/js, icons, m3color, fonts, packs.json) with the new version's, and
      regenerates brand files from the seed in their header. URLs to Orion move to an exact release,
      https://4rk0s4h4.github.io/Orion/releases/<version>/<file>, never to a moving address; a version with no release is
      left alone and reported.
   3. Applies every mechanical migration between the two versions (migrations/<version>.json) across the app's HTML,
      CSS and JS, by context: a class only inside class="" and selectors and as a whole word in JS strings, a token only
      as a whole --name, an attribute only as an attribute, a value only on its attribute, an S4.* name only whole. Text
      that merely looks similar (s4-chip-set for s4-chip, a word in a paragraph) is never touched.
      Then writes the elements Orion used to add around the page's own markup into it (wraps.mjs; migrations with "wraps").
   4. Writes a removed token's old value where the app reads it (when its entry gives one), lists every removal it could
      not apply and every judgment item (a rule or behaviour to review) with its decision
      and the places in the app it concerns, links new packs a lean page now needs (read from its markup and the app's
      own scripts it loads and imports), and lists the app's own
      workarounds ("Orion issue #N" comments and orion.json overrides) whose issue is fixed in between. It never edits
      a workaround.
   5. Updates every page's <meta name="orion"> and orion.json, writes orion-upgrade.md, and runs the page checker on
      the app's pages when Playwright is installed.
   What it will not do (round 159): follow a link or write outside the app, touch a file that is not UTF-8, go on with an orion.json it
   can't read, leave a file half written (files.mjs), or call unreleased code a release. No dependencies. */
import { readFileSync, existsSync, readdirSync, statSync, lstatSync, realpathSync } from 'node:fs';
import { join, dirname, relative, resolve, basename, extname, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { isUtf8 } from 'node:buffer';
import { wraps } from './wraps.mjs';
import { elements, moveListeners, oldListeners } from './listeners.mjs';
import { linkIn, writeAll } from './files.mjs';
import { words, quit, folder } from './cli.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const usage = 'Usage: node upgrade.mjs <app-dir> [--to <version>] [--write] [--init] [--source <orion-dir>] [--migrations <dir>] [--report <file>] [--no-check] [--json]';
const cli = words(usage, { flags: ['--write', '--init', '--no-check', '--json'], values: ['--to', '--source', '--migrations', '--report'] }), flag = cli.has, opt = cli.get, opts = cli.all, appArg = cli.rest[0];
if (cli.rest.length !== 1) quit(usage);
const stop = (why) => { console.error(`upgrade: ${why}`); process.exit(2); };
const APP = existsSync(appArg) ? realpathSync(resolve(appArg)) : resolve(appArg), WRITE = flag('--write'), INIT = flag('--init');
if (!existsSync(APP) || !statSync(APP).isDirectory()) stop(`${APP} is not a folder`);

/* ---------- versions ---------- */
const VER = /^\d+\.\d+\.\d+$/;
const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
const BANNER = /^\/\* (?:S4 )?Orion (\d+\.\d+\.\d+) /;   /* "S4 " is the 1.0.0 banner */
const PAGES_BASE = 'https://4rk0s4h4.github.io/Orion/';
const EARLIEST = '1.0.0';

/* ---------- where the new Orion is: a repo checkout, an unpacked skill, or a test fixture with the same folders ---------- */
const SRC = opt('--source') ? folder(opt('--source')) : join(here, '..');
const pick = (...ps) => ps.map((p) => join(SRC, p)).find((p) => existsSync(p)) || null;
const src = {
  assets: pick('skill/orion/assets', 'assets'),
  migrations: pick('migrations'),
  releasesIndex: pick('releases/index.json', 'migrations/releases.json'),
  releasesDir: pick('releases'),
  decisions: pick('docs/decisions'),
  issues: pick('docs/issues/README.md'),
  checker: pick('skill/orion/scripts/check.mjs', 'scripts/check.mjs'),
  packs: pick('skill/orion/scripts/packs.mjs', 'scripts/packs.mjs'),
  brand: pick('skill/orion/scripts/brand.mjs', 'scripts/brand.mjs'),
  characters: pick('skill/orion/scripts/characters.mjs', 'scripts/characters.mjs'),
};
if (!src.assets) { console.error(`upgrade: no Orion assets in ${SRC} (expected skill/orion/assets or assets)`); process.exit(2); }
const versionOfText = (t) => ((t || '').match(BANNER) || [])[1] || null;
const srcVersion = ['orion.js', 'orion.core.min.js', 'orion.min.js', 'orion.css'].map((f) => join(src.assets, f)).filter(existsSync).map((f) => versionOfText(readFileSync(f, 'utf8').slice(0, 200))).find(Boolean);
if (!srcVersion) { console.error(`upgrade: cannot read the version of ${src.assets}`); process.exit(2); }
/* what code this is, not only its number (round 159): between two releases the files say the last release's number and hold more. Each
   release keeps the SHA-1 of its files, so files that are not that release's are unreleased code, and the migrations past the number
   are the ones it needs. An app that takes it keeps the number (it is what the files say), and orion.json says the rest */
const sha1 = (b) => createHash('sha1').update(b).digest('hex'), CODE = /^orion\..*min\.(css|js)$/;
const relIndex = src.releasesIndex ? readJson(src.releasesIndex) : { versions: {} }, releases = { ...relIndex, versions: relIndex.versions || {} };
function readJson(f) { try { return JSON.parse(readFileSync(f, 'utf8')); } catch (e) { return stop(`${f} cannot be read as JSON (${String(e.message).split('\n')[0]})`); } }
/* a file that is not the release's: another text, not only other line ends (a checkout may turn those) */
const differs = (v, name, buf) => { const s = releases.versions[v] && releases.versions[v].files[name]; return !!s && /^[0-9a-f]{40}$/.test(s) && sha1(buf) !== s && sha1(Buffer.from(buf.toString('latin1').replace(/\r\n/g, '\n'), 'latin1')) !== s; };
const codeFiles = readdirSync(src.assets).filter((f) => CODE.test(f)).sort();
const srcUnreleased = codeFiles.some((f) => differs(srcVersion, f, readFileSync(join(src.assets, f))));
const srcCode = srcUnreleased ? sha1(codeFiles.map((f) => sha1(readFileSync(join(src.assets, f)))).join()).slice(0, 10) : null;
const TO = opt('--to') || srcVersion;
if (!VER.test(TO)) { console.error(`upgrade: --to ${TO} is not a version (x.y.z); "latest" is the default`); process.exit(2); }

/* ---------- migrations ---------- */
const migrations = {};
for (const d of [src.migrations, ...opts('--migrations').map(folder)].filter(Boolean)) {
  for (const f of readdirSync(d).filter((f) => /^\d+\.\d+\.\d+\.json$/.test(f))) migrations[f.slice(0, -5)] = readJson(join(d, f));
}
/* every step of a migration has a name of its own, so an app that took unreleased code can say which it has had: the migration grows until
   its release, and a step is never applied twice */
const short = (...x) => sha1(JSON.stringify(x)).slice(0, 8);
const STEP = {
  renames: (r) => `${r.kind} ${r.from} to ${r.to}`,
  rewrites: (r) => `rewrite ${r.class} ${short(r.has, r.set, r.drop)}`,
  events: (r) => `event ${r.from} to ${r.to} ${short(r.detail, r.keeps, r.on)}`,
  removals: (r) => `removed ${r.kind} ${r.name}`,
  judgment: (r) => r.id,
};
const stepsOf = (m) => Object.entries(STEP).flatMap(([k, name]) => (m[k] || []).map(name)).concat(m.wraps ? ['wraps'] : []);
const without = (m, had) => ({ ...m, ...Object.fromEntries(Object.entries(STEP).map(([k, name]) => [k, (m[k] || []).filter((x) => !had.has(name(x)))])), wraps: !!m.wraps && !had.has('wraps') });

/* ---------- the app's files ---------- */
const TEXT_EXT = new Set(['.html', '.htm', '.css', '.scss', '.less', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.vue', '.svelte', '.astro', '.md']);
const MARKUP_EXT = new Set(['.html', '.htm', '.vue', '.svelte', '.astro']);
const CSS_EXT = new Set(['.css', '.scss', '.less']);
const SKIP = new Set(['node_modules', 'bower_components', 'vendor-cache']);
const skipped = [];   /* what was left alone and why: { path, why }, named in the report */
const orionJson = readRecord();
function readRecord() {
  const f = join(APP, 'orion.json'), st = lstatSync(f, { throwIfNoEntry: false }), fix = 'Mend it, or delete it and run --init for a new one. Nothing was written.';
  if (!st) return null;
  if (!st.isFile()) return stop(`orion.json is ${st.isSymbolicLink() ? 'a link' : 'not a file'}: the upgrade reads and writes only the app's own files. Put the file itself there. Nothing was written.`);
  const b = readFileSync(f); let j;
  if (!isUtf8(b)) return stop(`orion.json is not UTF-8. ${fix}`);
  try { j = JSON.parse(b.toString('utf8').replace(/^\uFEFF/, '')); } catch (e) { return stop(`orion.json is not valid JSON (${String(e.message).split('\n')[0]}). ${fix}`); }
  const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x), strings = (x) => Array.isArray(x) && x.every((y) => typeof y === 'string');
  if (!obj(j)) return stop(`orion.json does not hold an object. ${fix}`);
  const bad = [['orion', (x) => typeof x === 'string' && VER.test(x), 'a version such as "2.3.0"'], ['ignore', strings, 'a list of paths'], ['overrides', (x) => Array.isArray(x) && x.every(obj), 'a list of { what, where, issue }'], ['brand', obj, 'an object'],
    ['unreleased', (x) => obj(x) && strings(x.steps), 'what the upgrade wrote there, with its list "steps"']].filter(([k, ok]) => j[k] != null && !ok(j[k]));
  if (bad.length) return stop(`orion.json: ${bad.map(([k, , want]) => `"${k}" must be ${want}`).join('; ')}. ${fix}`);
  return j;
}
const ignore = (orionJson && orionJson.ignore) || [];
/* the app's own files only: a link is never followed, to read or to write (round 159), and a file that is not UTF-8 is not touched, since writing it back would lose its letters */
function walk(dir, out = []) {
  let names = []; try { names = readdirSync(dir); } catch { skipped.push({ path: relative(APP, dir).split(sep).join('/'), why: 'cannot be read' }); }
  for (const name of names) {
    const p = join(dir, name), rel = relative(APP, p).split(sep).join('/');
    if (name.startsWith('.') || SKIP.has(name) || ignore.some((g) => rel === g || rel.startsWith(g.replace(/\/?$/, '/')))) continue;
    const st = lstatSync(p, { throwIfNoEntry: false }); if (!st) continue;
    if (st.isSymbolicLink()) { skipped.push({ path: rel, why: 'a link' }); continue; }
    if (st.isDirectory()) { if (!existsSync(join(p, 'SKILL.md'))) walk(p, out); continue; }   /* a copy of a skill is not the app */
    if (!st.isFile() || rel === 'orion-upgrade.md') continue;   /* the last report is read where the new one is written; its old names are not the app's */
    if (TEXT_EXT.has(extname(name).toLowerCase())) {
      if (st.size >= 4e6) { skipped.push({ path: rel, why: 'over 4 MB' }); continue; }
      let b; try { b = readFileSync(p); } catch { skipped.push({ path: rel, why: 'cannot be read' }); continue; }
      if (!isUtf8(b) || b.includes(0)) { skipped.push({ path: rel, why: 'not UTF-8', uses: /orion|\bs4-|\bS4\./.test(b.toString('latin1').replace(/\0/g, '')) }); continue; }
    }
    if (st.size < 4e6) out.push(rel);
  }
  return out;
}
const all = walk(APP);
const read = (rel) => readFileSync(join(APP, rel), 'utf8');
const edits = {};   /* rel -> new text, written only with --write */
const textOf = (rel) => (rel in edits ? edits[rel] : read(rel));
const deletes = [], writesBin = [], put = (to, from) => { const why = linkIn(APP, to); if (why) report.blocked.push(`${to} was not written (${why}): copy ${basename(to)} there yourself`); else writesBin.push([to, from]); return !why; };   /* [to, from] copies of the new version's files; files renamed away */
const ORION_NAMES = /^(orion(\.[a-z]+)?(\.min)?\.(css|js)|orion\.words\.[\w-]+\.min\.js|icons(-[a-z-]+)?\.js|m3color\.js|inter-(variable|site|app)\.woff2|packs\.json)$/;
const isOrionText = (t) => BANNER.test(t) || /^\/\* (?:S4 )?Orion icons/.test(t) || /^window\.S4_ICONS\s*=/.test(t) || /^\{\s*"needs"\s*:/.test(t);
/* vendored Orion files: an Orion name and an Orion banner (fonts and m3color.js: an Orion name beside an Orion file) */
const vendored = [];
for (const rel of all) {
  const b = basename(rel);
  if (!ORION_NAMES.test(b)) continue;
  if (/\.(woff2)$/.test(b) || b === 'm3color.js') continue;
  if (isOrionText(read(rel).slice(0, 300))) vendored.push(rel);
}
const vendorDirs = new Set(vendored.map((r) => dirname(r)));
for (const rel of all) { const b = basename(rel); if ((/\.woff2$/.test(b) || b === 'm3color.js') && ORION_NAMES.test(b) && vendorDirs.has(dirname(rel))) vendored.push(rel); }
const brandFiles = all.filter((r) => r.endsWith('.css') && /^\/\* (?:S4 )?Orion brand: /.test(read(r).slice(0, 40)));
/* character files (decision 0148; recorded and written again since round 159): each names itself, and its .json stands beside it or anywhere in the app */
const characterFiles = all.filter((r) => r.endsWith('.css') && /^\/\* Orion character: /.test(read(r).slice(0, 40))).map((file) => {
  const name = read(file).match(/^\/\* Orion character: ([\w-]+)/)[1], isIt = (r) => { try { const j = JSON.parse(read(r)); return j.name === name && !!j.light && !!j.dark; } catch { return false; } };
  const near = dirname(file) === '.' ? `${name}.json` : `${dirname(file)}/${name}.json`, source = [near, ...all.filter((r) => basename(r) === `${name}.json` && r !== near)].find((r) => all.includes(r) && isIt(r)) || null;
  return { name, file, source };
});
const vendoredSet = new Set(vendored.concat(brandFiles, characterFiles.map((c) => c.file)));
const textFiles = all.filter((r) => TEXT_EXT.has(extname(r).toLowerCase()) && !vendoredSet.has(r));
const htmlFiles = textFiles.filter((r) => MARKUP_EXT.has(extname(r).toLowerCase()));

/* Orion URLs: Pages (old and new address), raw GitHub, jsDelivr; a path into components/, the skill's assets or a release */
const URL_RE = /https?:\/\/(?:4rk0s4h4\.github\.io\/(?:Orion|s4-orion)\/|github\.com\/4RK0S4H4\/(?:Orion|s4-orion)\/raw\/[^/\s"'`]+\/|raw\.githubusercontent\.com\/4RK0S4H4\/(?:Orion|s4-orion)\/[^/\s"'`]+\/|cdn\.jsdelivr\.net\/gh\/4RK0S4H4\/(?:Orion|s4-orion)@[^/\s"'`]+\/)(?:components\/(?:assets\/)?|skill\/(?:s4-)?orion\/assets\/|releases\/(\d+\.\d+\.\d+)\/)((?:characters\/)?[\w.-]+)/gi;
const pages = htmlFiles.filter((r) => { const t = read(r); return vendored.some((v) => t.includes(basename(v))) || new RegExp(URL_RE.source, 'i').test(t) || /<meta name="orion"/.test(t); });

/* ---------- what the app gets: this code, or a release ---------- */
const fromUrl = textFiles.some((r) => ctxOf(r) !== 'md' && new RegExp(URL_RE.source, 'i').test(read(r)));
/* unreleased code is for an app that keeps Orion's files: an address names a release, and its pages get that release's files */
const TAKES = srcUnreleased && !opt('--to') && !fromUrl;
const pending = srcUnreleased ? Object.keys(migrations).filter((v) => cmp(v, srcVersion) > 0).sort(cmp) : [], toward = pending[pending.length - 1] || null;
const full = { ...migrations };   /* the migrations as written; further on, migrations is without the steps the app has had */
const codeName = (v, t) => `${v} with unreleased ${t ? t + ' ' : ''}code`, GOAL = TAKES ? codeName(TO, toward) : TO;
const targetDir = TAKES || (TO === srcVersion && !srcUnreleased) ? src.assets : (src.releasesDir && existsSync(join(src.releasesDir, TO)) ? join(src.releasesDir, TO) : null);
const targetFiles = new Set(targetDir ? readdirSync(targetDir) : []);
if (vendored.length && !targetDir && !INIT) stop(srcUnreleased && TO === srcVersion
  ? `${SRC} is Orion ${codeName(srcVersion, toward)}, and has no copy of the released ${TO}. ${opt('--to') ? 'Leave --to out to take this code' : 'The app has Orion\'s files and also loads Orion from an address, which can only name a release: load every page from files to take this code'}, or use a checkout of the Orion repo as the source, with --to ${TO}.`
  : `the app vendors Orion files, and ${SRC} is Orion ${srcVersion} with no releases/${TO}/ to copy from; get Orion ${TO} first (references/upgrading.md)`);

/* ---------- 1. the app's version ---------- */
const found = [];
if (orionJson && VER.test(orionJson.orion || '')) found.push([orionJson.orion, 'orion.json']);
for (const r of pages) { const m = read(r).match(/<meta name="orion" content="(\d+\.\d+\.\d+)"/); if (m) found.push([m[1], `${r} (meta)`]); }
for (const r of vendored) { const v = /\.(css|js)$/.test(r) ? versionOfText(read(r).slice(0, 200)) : null; if (v) found.push([v, `${r} (banner)`]); }
for (const r of textFiles) for (const m of read(r).matchAll(URL_RE)) if (m[1]) found.push([m[1], `${r} (release URL)`]);
const FROM = found.length ? found.map((f) => f[0]).sort(cmp)[0] : EARLIEST;
const report = { app: APP, from: FROM, to: TO, write: WRITE, unreleased: TAKES ? { toward, code: srcCode } : null, versionsFound: found, assumed: !found.length, skipped, notes: [], files: {}, replaced: [], urls: [], blocked: [], removals: [], judgment: [], packs: [], overrides: [], stamps: [], check: null };

if (INIT) {
  const data = buildOrionJson(found.length ? FROM : srcVersion, (b) => b);   /* nothing is renamed by --init (round 125: newName is not set yet here) */
  /* an app made from this very code holds it: each Orion file is this copy's, or the app names no version and is written with this skill */
  const own = vendored.filter((v) => CODE.test(basename(v)) || /^orion\.(css|js)$/.test(basename(v)));
  if (TAKES && !data.unreleased && (own.length ? own.every((v) => existsSync(join(src.assets, basename(v))) && readFileSync(join(APP, v)).equals(readFileSync(join(src.assets, basename(v))))) : !found.length)) Object.assign(data, recordOf([]), { orion: srcVersion });
  save([{ rel: 'orion.json', data: JSON.stringify(ordered(data), null, 2) + '\n' }]);
  for (const x of skipped.filter((y) => y.uses)) console.error(`upgrade: ${x.path} was not read (${x.why}).`);
  console.log(`wrote orion.json (Orion ${data.unreleased ? codeName(data.orion, data.unreleased.toward) : data.orion}, ${data.load.files.length} vendored files, ${data.load.urls.length} URLs, ${data.pages.length} pages${found.length ? '' : '; no version found in the app, so it says the version of this skill'})`);
  process.exit(0);
}
if (cmp(FROM, TO) > 0) stop(`the app is already on Orion ${FROM}, newer than ${TO}`);
/* the app's own record of unreleased code: the steps it has had stay done, on newer unreleased code and on the release */
const had = orionJson && orionJson.unreleased ? orionJson.unreleased : null, hadSteps = new Set(had ? had.steps : []);
if (had && !TAKES && cmp(TO, FROM) <= 0) stop(`the app holds unreleased ${had.toward ? had.toward + ' ' : ''}code (orion.json), which is newer than Orion ${TO}. Wait for ${had.toward || 'the next release'}, or use the copy of Orion it came from. Nothing was written.`);
if (!had && vendored.some((v) => { const w = versionOfText(read(v).slice(0, 200)); return w && differs(w, basename(v), readFileSync(join(APP, v))); })) report.notes.push(`The app's Orion files are not the released ones of the version they name, and orion.json does not say what they are (unreleased code taken by hand, or files a build changed). Every step was looked at again; one that was done already finds nothing.`);
if (srcUnreleased && !TAKES && fromUrl && !opt('--to')) report.notes.push(`This copy of Orion is ${codeName(srcVersion, toward)}. The app loads Orion from an address, which names a release, so it gets the released ${TO}; it can move to ${toward || 'the next version'} once that is released.`);

const reached = Object.keys(migrations).filter((v) => cmp(v, FROM) > 0 && (cmp(v, TO) <= 0 || (TAKES && pending.includes(v)))).sort(cmp);
if (had) for (const v of reached) migrations[v] = without(full[v], hadSteps);
const steps = reached.filter((v) => !had || !stepsOf(full[v]).length || stepsOf(migrations[v]).length);
if (had && reached.length) { const kept = reached.flatMap((v) => stepsOf(full[v])).filter((x) => hadSteps.has(x)).length; if (kept) report.notes.push(`${kept} step${kept > 1 ? 's' : ''} of ${reached.join(', ')} ${kept > 1 ? 'are' : 'is'} done already: the app took them with unreleased code (orion.json). ${steps.length ? 'Below is what has come since.' : 'Nothing has come since.'}`); }
{ const known = new Set(Object.values(full).flatMap(stepsOf)), gone = [...hadSteps].filter((x) => !known.has(x)); if (gone.length) report.notes.push(`The app has had ${gone.length} step${gone.length > 1 ? 's' : ''} that this copy of Orion does not have: ${gone.slice(0, 8).join('; ')}${gone.length > 8 ? ' …' : ''}. Either this copy is older than the one before, or Orion took them back before the release: look at those places by hand.`); }
/* what orion.json says of unreleased code: which release it is on the way to, which code exactly, and every step the app has had */
function recordOf(list) { return { unreleased: { about: 'These files are newer than the version they name. "steps" is what the upgrade has done of the next one; leave it.', toward, code: srcCode, steps: [...new Set([...list, ...pending.flatMap((v) => stepsOf(full[v]))])] } }; }
function ordered({ about, orion, unreleased, ...rest }) { return { about, orion, ...(unreleased ? { unreleased } : {}), ...rest }; }
const gaps = [];
{ let at = FROM; for (const v of reached) { if (migrations[v].from && cmp(migrations[v].from, at) > 0) gaps.push(`${at} to ${migrations[v].from}`); at = v; } }
if (gaps.length) report.blocked.push(`no migration file covers ${gaps.join(', ')}; the upgrade may miss renames there`);

/* ---------- text editing by context ---------- */
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
/* split JavaScript into code and string-literal spans (comments count as code; template literals are strings) */
function jsSpans(t) {
  const out = []; let i = 0, start = 0;
  const push = (end, str) => { if (end > start) out.push({ s: t.slice(start, end), str }); start = end; };
  while (i < t.length) {
    const c = t[i], d = t[i + 1];
    if (c === '/' && d === '/') { const e = t.indexOf('\n', i); i = e < 0 ? t.length : e; continue; }
    if (c === '/' && d === '*') { const e = t.indexOf('*/', i + 2); i = e < 0 ? t.length : e + 2; continue; }
    if (c === '"' || c === "'" || c === '`') {
      push(i, false); let j = i + 1;
      while (j < t.length && t[j] !== c) { if (t[j] === '\\') j++; else if (c !== '`' && t[j] === '\n') break; j++; }
      i = Math.min(j + 1, t.length); push(i, true); continue;
    }
    i++;
  }
  push(t.length, false);
  return out;
}
const inStrings = (t, fn) => jsSpans(t).map((p) => (p.str ? fn(p.s) : p.s)).join('');
const inCode = (t, fn) => jsSpans(t).map((p) => (p.str ? p.s : fn(p.s))).join('');
/* split markup into markup, <style> and <script> (inline JavaScript only) */
function markupSpans(t) {
  const out = []; let last = 0;
  for (const m of t.matchAll(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)|(<script\b([^>]*)>)([\s\S]*?)(<\/script>)/gi)) {
    out.push({ s: t.slice(last, m.index), ctx: 'markup' });
    if (m[1]) { out.push({ s: m[1], ctx: 'markup' }, { s: m[2], ctx: 'css' }, { s: m[3], ctx: 'markup' }); }
    else { const js = !/\bsrc=/.test(m[5]) && !/type=["'](?!module|text\/javascript|application\/javascript)/i.test(m[5]); out.push({ s: m[4], ctx: 'markup' }, { s: m[6], ctx: js ? 'js' : 'data' }, { s: m[7], ctx: 'markup' }); }
    last = m.index + m[0].length;
  }
  out.push({ s: t.slice(last), ctx: 'markup' });
  return out;
}
const camel = (a) => a.replace(/^data-/, '').replace(/-([a-z])/g, (m, c) => c.toUpperCase());
const word = (n) => new RegExp(`(?<![\\w-])${esc(n)}(?![\\w-])`, 'g');
const splitValue = (v) => { const i = v.indexOf('='); return [v.slice(0, i), v.slice(i + 1)]; };
const apiName = (n) => (n.startsWith('S4.') ? n : 'S4.' + n);

/* one rename in one context; returns the new text */
function renameIn(text, ctx, r) {
  const { kind } = r;
  const inTags = (fn) => text.replace(/<[a-zA-Z][^>]*>/g, fn);   /* in markup a name lives in a tag (an attribute, style="", onclick=""), never in the words between */
  if (kind === 'token') return ctx === 'markup' ? inTags((t) => t.replace(word(r.from), r.to)) : text.replace(word(r.from), r.to);
  if (kind === 'api') {
    const re = new RegExp(`(?<![\\w$])${esc(apiName(r.from))}(?![\\w$])`, 'g');
    return ctx === 'css' || ctx === 'md' || ctx === 'data' ? text : ctx === 'markup' ? inTags((t) => t.replace(re, apiName(r.to))) : text.replace(re, apiName(r.to));
  }
  if (kind === 'url') return text.split(r.from).join(r.to);
  if (kind === 'skill') {
    const t = text.replace(new RegExp(`(?<=skills?/)${esc(r.from)}(?=/)`, 'g'), r.to).replace(new RegExp(`(?<![\\w-])${esc(r.from)}\\.skill\\b`, 'g'), `${r.to}.skill`);
    return ctx === 'md' ? t.replace(new RegExp(`(?<![\\w./-])${esc(r.from)}(?![\\w/-])`, 'g'), r.to) : t;   /* the bare name only in prose */
  }
  if (ctx === 'md' || ctx === 'data') return text;
  if (kind === 'file') return text.replace(new RegExp(`(?<=[/"'(=\\s]|^)${esc(r.from)}(?=[?#"'\`)\\s]|$)`, 'gm'), r.to);
  if (kind === 'class') {
    if (ctx === 'markup') return text.replace(/(\s(?:class|className)\s*=\s*)(["'])([^"']*)\2/g, (m, a, q, v) => a + q + v.replace(word(r.from), r.to) + q);
    if (ctx === 'css') return text.replace(new RegExp(`\\.${esc(r.from)}(?![\\w-])`, 'g'), '.' + r.to);
    return inStrings(text, (s) => s.replace(word(r.from), r.to));
  }
  if (kind === 'attr') {
    if (ctx === 'markup') return text.replace(/<[a-zA-Z][^>]*>/g, (tag) => tag.replace(new RegExp(`(\\s)${esc(r.from)}(?=[\\s=/>])`, 'g'), `$1${r.to}`));
    if (ctx === 'css') return text.replace(new RegExp(`\\[${esc(r.from)}(?=[\\]=~|^$*\\s])`, 'g'), '[' + r.to);
    return inCode(inStrings(text, (s) => s.replace(word(r.from), r.to)), (s) => s.replace(new RegExp(`\\bdataset\\.${camel(r.from)}\\b`, 'g'), `dataset.${camel(r.to)}`));
  }
  if (kind === 'value') {
    const [fa, fv] = splitValue(r.from), [ta, tv] = splitValue(r.to);
    const attrEq = new RegExp(`${esc(fa)}(\\s*=\\s*)(\\\\?["']?)${esc(fv)}\\2(?=[\\s\\]>/]|$)`, 'g');
    if (ctx === 'markup') return text.replace(/<[a-zA-Z][^>]*>/g, (tag) => tag.replace(new RegExp(`(\\s)${esc(fa)}(\\s*=\\s*)(["'])${esc(fv)}\\3`, 'g'), `$1${ta}$2$3${tv}$3`));
    if (ctx === 'css') return text.replace(new RegExp(`\\[${esc(fa)}=(["']?)${esc(fv)}\\1\\]`, 'g'), `[${ta}=$1${tv}$1]`);
    let out = inStrings(text, (s) => s.replace(attrEq, `${ta}$1$2${tv}$2`));
    out = out.replace(new RegExp(`(["'])${esc(fa)}\\1(\\s*,\\s*)(["'])${esc(fv)}\\3`, 'g'), `$1${ta}$1$2$3${tv}$3`);   /* setAttribute('data-x', 'v') */
    return out.replace(new RegExp(`(\\bdataset\\.)${camel(fa)}(\\s*={1,3}\\s*)(["'])${esc(fv)}\\3`, 'g'), `$1${camel(ta)}$2$3${tv}$3`);
  }
  if (kind === 'event') return ctx === 'js' ? inStrings(text, (s) => (s.slice(1, -1) === r.from ? s[0] + r.to + s[s.length - 1] : s)) : text.replace(new RegExp(`(["'])${esc(r.from)}\\1`, 'g'), `$1${r.to}$1`);
  if (kind === 'icon') {
    const t = text.replace(new RegExp(`(data-icon\\s*=\\s*\\\\?["'])${esc(r.from)}(?=\\\\?["'])`, 'g'), `$1${r.to}`);
    return ctx === 'js' ? t.replace(new RegExp(`(S4\\.icon\\.\\w+\\([^;\\n]*?["'])${esc(r.from)}(?=["'])`, 'g'), `$1${r.to}`) : t;
  }
  if (kind === 'pack') return text.replace(new RegExp(`(?<=orion\\.)${esc(r.from)}(?=\\.min\\.(css|js))`, 'g'), r.to);
  return text;
}
function ctxOf(rel) { const e = extname(rel).toLowerCase(); return e === '.md' ? 'md' : CSS_EXT.has(e) ? 'css' : MARKUP_EXT.has(e) ? 'markup' : 'js'; }
function applyAll(rel, text, fn) {
  const ctx = ctxOf(rel);
  if (ctx !== 'markup') return fn(text, ctx);
  return markupSpans(text).map((p) => fn(p.s, p.ctx)).join('');
}
/* a line of thousands of characters is squeezed code or data: it is read in overlapping pieces, or one pattern can take minutes on it */
const pieces = (l) => { if (l.length < 4000) return [l]; const p = []; for (let i = 0; i < l.length; i += 1500) p.push(l.slice(i, i + 2000)); return p; };
const linesWith = (text, re) => { const out = []; text.split('\n').forEach((l, i) => { if (pieces(l).some((p) => { re.lastIndex = 0; return re.test(p); })) out.push(i + 1); }); return out; };

/* a call and what is read right after it, over lines (find.after: { call, read }): from each call that stands as a
   statement, to its closing bracket and the two lines behind it, unless the read comes after a now(). The line of the read is given. Each step looks at a bounded piece of the text,
   so a file is read in one pass however long its lines are (decision 0144) */
const END = 20000, NEXT = 400;
function linesAfter(text, { call, read }) {
  const out = [], re = new RegExp(call, 'g'), want = new RegExp(read); let line = 1, at = 0;
  for (let m; (m = re.exec(text));) {
    const before = text.slice(Math.max(0, m.index - 200), m.index).split(/[;{}\n]/).pop();   /* the statement up to the call */
    if (/[=,?:\[\]&|!<>+*]|\b(return|const|let|var|throw|yield|new)\b/.test(before) || before.split('(').length !== before.split(')').length) continue;   /* its result is used: not a table's call */
    let i = m.index + m[0].length, depth = 1, q = ''; const stop = Math.min(text.length, i + END);   /* the call pattern ends with its opening bracket */
    for (; i < stop && depth; i++) { const c = text[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; } else if (c === '"' || c === "'" || c === '`') q = c; else if (c === '(' || c === '[' || c === '{') depth++; else if (c === ')' || c === ']' || c === '}') depth--; }
    if (depth || /^\s*[.[(]/.test(text.slice(i, i + 40))) continue;   /* not closed here, or its result is used (an array's own filter) */
    const next = text.slice(i, i + NEXT).split('\n').slice(0, 3).join('\n'), hit = want.exec(next); if (!hit || /\.now\(/.test(next.slice(0, hit.index))) continue;
    const pos = i + hit.index; if (pos < at) continue;
    for (let k = text.indexOf('\n', at); k >= 0 && k < pos; k = text.indexOf('\n', k + 1)) line++;
    at = pos; out.push(line);
  }
  return out;
}

/* the lines that still hear an event by an older name (find.listeners; listeners.mjs) */
function linesHeard(text, ctx, evs) {
  const out = []; let line = 1;
  for (const p of ctx === 'js' ? [{ s: text }] : ctx === 'markup' ? markupSpans(text) : []) { const n = (k) => p.s.slice(0, k).split('\n').length - 1; out.push(...oldListeners(p.s, evs, world).map((k) => line + n(k))); line += p.s.split('\n').length - 1; }
  return out;
}

/* ---------- 2..4. plan every change in memory ---------- */
const setText = (rel, t, why) => { if (t !== textOf(rel)) { edits[rel] = t; (report.files[rel] ||= new Set()).add(why); } };

/* mechanical renames, oldest version first */
const renames = steps.flatMap((v) => (migrations[v].renames || []).map((r) => ({ ...r, version: v })));
for (const rel of textFiles) for (const r of renames) {
  if (ctxOf(rel) === 'md' && !['skill', 'url'].includes(r.kind)) continue;
  const before = textOf(rel), after = applyAll(rel, before, (t, ctx) => renameIn(t, ctx, r));
  setText(rel, after, `${r.kind} ${r.from} → ${r.to} (${r.version}${r.decision ? ', decision ' + r.decision : ''})`);
}
/* rewrites (decision 0140): a tag of one component whose attributes change together. { class, has: { attr: value }, set: { attr:
   value }, drop: [attr] } finds every tag that has the class (and each attribute of has), in markup and in the markup a script
   writes, sets and drops. set.class replaces the class. Only that component's tags: an app's own attribute of the same name stays */
const ATTR = (a) => new RegExp(`\\s${esc(a)}(?:\\s*=\\s*(\\\\?["'])([\\s\\S]*?)\\1|\\s*=\\s*[^\\s"'>]+)?(?=[\\s/>])`);
function rewriteTags(text, r) {
  return text.replace(/<[a-zA-Z](?:"[^"]*"|'[^']*'|[^"'>])*>/g, (tag) => {
    const cls = tag.match(ATTR('class'));
    if (!cls || !word(r.class).test(cls[2] || '')) return tag;
    for (const [a, v] of Object.entries(r.has || {})) { const m = tag.match(ATTR(a)); if (!m || (m[2] == null ? m[0].split('=')[1] : m[2]) !== v) return tag; }
    let out = tag;
    for (const [a, v] of Object.entries(r.set || {})) out = a === 'class' ? out.replace(cls[0], cls[0].replace(word(r.class), v)) : ATTR(a).test(out) ? out.replace(ATTR(a), (m, q) => ` ${a}=${q || '"'}${v}${q || '"'}`) : out.replace(/^<[\w-]+/, `$& ${a}="${v}"`);
    for (const a of r.drop || []) out = out.replace(ATTR(a), '');
    return out;
  });
}
for (const v of steps) for (const r of migrations[v].rewrites || []) for (const rel of textFiles) {
  if (!['markup', 'js'].includes(ctxOf(rel))) continue;
  setText(rel, rewriteTags(textOf(rel), r), `${r.note} (${v}${r.decision ? ', decision ' + r.decision : ''})`);
}
/* events that got one shape (decision 0151): the listeners the app's own words are sure of (listeners.mjs); the rest are named by a judgment item */
const eventMoves = steps.flatMap((v) => (migrations[v].events || []).map((ev) => ({ ...ev, version: v }))), scripts = textFiles.filter((rel) => ['markup', 'js'].includes(ctxOf(rel)));
const hears = steps.some((v) => (migrations[v].judgment || []).some((j) => j.find && j.find.listeners));
const world = eventMoves.length || hears ? elements(scripts.map(textOf)) : null, appWords = eventMoves.length ? scripts.map(textOf) : [];
for (const ev of eventMoves) for (const rel of scripts) setText(rel, applyAll(rel, textOf(rel), (t, ctx) => (ctx === 'js' ? moveListeners(t, ev, world, appWords) : t)), `${ev.note} (${ev.version}${ev.decision ? ', decision ' + ev.decision : ''})`);
const fileRenames = renames.filter((r) => r.kind === 'file');
const newName = (b) => fileRenames.reduce((n, r) => (n === r.from ? r.to : n), b);

/* URLs to Orion: an exact release, never a moving address */
const rel_ = releases.versions && releases.versions[TO];
for (const rel of textFiles) {
  const before = textOf(rel);
  const after = before.replace(URL_RE, (m, pinned, file) => {
    let f = newName(file);
    if (rel_ && !rel_.files[f] && rel_.files[f.replace(/\.(css|js)$/, '.min.$1')]) f = f.replace(/\.(css|js)$/, '.min.$1');   /* releases keep the minified copy of the full bundle */
    if (!rel_) { report.blocked.push(`${rel}: ${m} stays: Orion ${TO} has no published release to pin to (releases/index.json); keep vendored files or upgrade to ${releases.latest || 'a released version'} with --to`); return m; }
    if (!rel_.files[f]) { report.blocked.push(`${rel}: ${m}: release ${TO} has no ${f}`); return m; }
    const url = `${PAGES_BASE}releases/${TO}/${f}`;
    if (url !== m) report.urls.push(`${rel}: ${m} → ${url}`);
    return url;
  });
  setText(rel, after, `Orion URLs pinned to releases/${TO}/`);
}

/* vendored files: the new version's copy, under its new name */
for (const rel of vendored) {
  const b = basename(rel), nb = newName(b);
  let from = targetFiles.has(nb) ? join(targetDir, nb) : null;
  if (!from) { report.removals.push({ kind: 'file', name: rel, what: `Orion ${TO} no longer ships ${nb}; remove it and its <link>/<script>, or see the migration notes`, where: [] }); continue; }
  const to = join(dirname(rel), nb).split(sep).join('/');
  const same = existsSync(join(APP, to)) && readFileSync(from).equals(readFileSync(join(APP, rel)));
  if (!same || nb !== b) if (put(to, from)) report.replaced.push(nb !== b ? `${rel} → ${to} (Orion ${TO})` : `${rel} (Orion ${GOAL})`);
  if (nb !== b) deletes.push(rel);
}
/* 3.0: the elements Orion added around a page's own markup are written in the markup (wraps.mjs) */
const wrapStep = steps.find((v) => migrations[v].wraps);
if (wrapStep) for (const rel of htmlFiles) {
  const { text, added } = wraps(textOf(rel));
  if (added.length) setText(rel, text, `written into the markup, where Orion used to add it: ${[...new Set(added.map((a) => a.what))].map((w) => `.${w} (${added.filter((a) => a.what === w).length})`).join(', ')}`);
}
/* brand files: written again from their seed by the new version's engine (decision 0063) */
let brandCss = null;
if (brandFiles.length && src.brand) ({ brandCss } = await import(pathToFileURL(src.brand).href));
for (const rel of brandFiles) {
  const m = read(rel).match(/^\/\* (?:S4 )?Orion brand: (#[0-9a-fA-F]{6}), variant (\w[\w-]*), (\w+) surfaces/);
  if (!m || !brandCss) { report.judgment.push({ id: 'brand-file', decision: '0063', title: `Regenerate ${rel}`, what: `Run node <skill>/scripts/brand.mjs with the app's seed, variant and surfaces and --out ${rel}.`, where: [] }); continue; }
  let css; try { css = brandCss({ seed: m[1], variant: m[2], surfaces: m[3] }); } catch (e) { report.judgment.push({ id: 'brand-file', decision: '0063', title: `Write ${rel} again`, what: `It could not be regenerated (${e.message}). Run node <skill>/scripts/brand.mjs with the seed the app means and --out ${rel}.`, where: [] }); continue; }
  if (css !== read(rel)) { edits[rel] = css; (report.files[rel] ||= new Set()).add(`brand file regenerated (${m[1]}, ${m[2]}, ${m[3]})`); }
}

/* character files: proven and written again from their .json by the new version; Orion's own four come from Orion */
for (const c of characterFiles) {
  const own = src.assets && join(src.assets, 'characters', c.name + '.json'), from = c.source ? read(c.source) : existsSync(own) ? readFileSync(own, 'utf8') : null;
  let css = null, why = 'its .json is not in the app';
  if (from && src.characters) try { css = (await import(pathToFileURL(src.characters).href)).characterCss(JSON.parse(from)); } catch (e) { why = String(e.message).split('\n').slice(0, 3).join(' '); }
  if (!css) report.judgment.push({ id: 'character-file', decision: '0148', title: `Write ${c.file} again`, what: `The character "${c.name}" could not be written by the new version: ${why}. Run node <skill>/scripts/characters.mjs ${c.name}.json --out ${dirname(c.file)} and link the result.`, where: [] });
  else if (css !== read(c.file)) { edits[c.file] = css; (report.files[c.file] ||= new Set()).add(`character file written again (${c.name}${c.source ? ', from ' + c.source : ''})`); }
}

/* removals: listed at every place the app still names them. A removed token whose entry gives the value it held
   ("value") is migrated first: each var(--name), with or without a fallback, becomes that value, so the app looks as it did
   (decision 0136: a minor may remove a name upgrade.mjs migrates); a declaration of the token stays listed, to do by hand */
const VAR_OF = (name) => new RegExp(`var\\(\\s*${esc(name)}\\s*(?:,(?:[^()]|\\([^()]*\\))*)?\\)`, 'g');
for (const v of steps) for (const r of migrations[v].removals || []) {
  if (r.kind === 'token' && r.value != null) for (const rel of textFiles) {
    if (ctxOf(rel) === 'md') continue;
    const before = textOf(rel), after = applyAll(rel, before, (t, ctx) => (ctx === 'markup' ? t.replace(/<[a-zA-Z][^>]*>/g, (tag) => tag.replace(VAR_OF(r.name), r.value)) : t.replace(VAR_OF(r.name), r.value)));
    setText(rel, after, `token ${r.name} removed: var() → ${r.value} (${v}${r.decision ? ', decision ' + r.decision : ''})`);
  }
  const re = r.kind === 'api' ? new RegExp(`${esc(apiName(r.name))}(?![\\w$])`) : r.kind === 'value' ? new RegExp(`${esc(splitValue(r.name)[0])}\\s*=\\s*\\\\?["']?${esc(splitValue(r.name)[1])}\\b`) : new RegExp(`(?<![\\w-])${esc(r.name)}(?![\\w-])`);
  const where = textFiles.flatMap((rel) => linesWith(textOf(rel), re).map((n) => `${rel}:${n}`));
  report.removals.push({ ...r, version: v, where });
}
/* judgment items, with the places they concern: searched in the app as it was and as renamed, so an item about an old
   name still finds the calls the renames above just moved (a rename keeps its line) */
for (const v of steps) for (const j of migrations[v].judgment || []) {
  const res = [].concat((j.find && j.find.classes || []).map((c) => new RegExp(`(?<![\\w-])${esc(c)}(?![\\w-])`)), (j.find && j.find.attrs || []).map((a) => new RegExp(`(?<![\\w-])${esc(a)}(?=[\\s=\\]"'>])`)), (j.find && j.find.text || []).map((t) => new RegExp(t)));
  const after = [].concat(j.find && j.find.after || []), heard = j.find && j.find.listeners ? full[v].events || [] : [];
  const where = res.length || after.length || heard.length ? textFiles.filter((rel) => ctxOf(rel) !== 'md' && !/\.min\.\w+$/.test(rel)).flatMap((rel) => { const ls = [...new Set([textOf(rel), read(rel)].flatMap((t) => res.flatMap((re) => linesWith(t, re)).concat(after.flatMap((a) => linesAfter(t, a)))).concat(heard.length ? linesHeard(textOf(rel), ctxOf(rel), heard) : []))].sort((a, b) => a - b); const most = heard.length ? ls.length : 6; return ls.length ? [`${rel}:${ls.slice(0, most).join(',')}${ls.length > most ? ` (+${ls.length - most})` : ''}`] : []; }) : [];
  report.judgment.push({ ...j, version: v, major: !!migrations[v].major, where });
}

/* lean pages: link the packs the markup now needs (decision 0069) */
if (src.packs && targetFiles.has('packs.json')) {
  const packsLib = await import(pathToFileURL(src.packs).href), { needsOf, linkedPacks } = packsLib, asScript = packsLib.script || ((t) => t);   /* a script file read as a script, so its comments count for nothing (round 138) */
  const index = JSON.parse(readFileSync(join(targetDir, 'packs.json'), 'utf8'));
  /* what a page uses is in its markup and in the app's own scripts it loads (a <script src>, and what those import), since
     an app often writes its markup from a script (decision 0122: a ring drawn by app.js needs the extras pack) */
  const local = new Set(textFiles);
  const scriptsOf = (rel) => {
    const seen = new Set(), todo = [rel];
    while (todo.length) {
      const f = todo.pop(), t = textOf(f);
      const refs = f === rel ? [...t.matchAll(/<script\b[^>]*\bsrc=["']?([^"'\s>]+)/gi)].map((m) => m[1]) : [];
      for (const m of t.matchAll(/(?:\bimport\b[^'"`;]*?\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']/g)) refs.push(m[1]);
      for (const r of refs) {
        if (/^[a-z]+:|^\/\//i.test(r)) continue;
        const to = join(r.startsWith('/') ? '' : dirname(f), r.split(/[?#]/)[0]).split(sep).join('/').replace(/^\//, '');
        if (local.has(to) && !seen.has(to)) { seen.add(to); todo.push(to); }
      }
    }
    return [...seen];
  };
  for (const rel of pages) {
    let t = textOf(rel);
    if (!/orion\.core\.min\.css/.test(t)) continue;
    const uses = () => [textOf(rel)].concat(scriptsOf(rel).map((f) => asScript(textOf(f)))).join('\n');
    const need = new Set(needsOf(uses(), index).packs); for (const p of [...need]) for (const n of (index.needs || {})[p] || []) need.add(n);
    const have = linkedPacks(t, index);
    for (const p of need) {
      if (have.has(p)) continue;
      const css = [...t.matchAll(/<link[^>]+href="([^"]*?)orion\.([a-z]+)\.min\.css([^"]*)"[^>]*>/g)].pop(), js = [...t.matchAll(/<script[^>]+src="([^"]*?)orion\.([a-z]+)\.min\.js([^"]*)"[^>]*><\/script>/g)].pop();
      if (!css || !js) { report.packs.push(`${rel}: needs the ${p} pack; link orion.${p}.min.css and .js after the others`); continue; }
      t = t.slice(0, css.index + css[0].length) + `\n${css[0].replace(`orion.${css[2]}.min.css`, `orion.${p}.min.css`)}` + t.slice(css.index + css[0].length);
      const js2 = [...t.matchAll(/<script[^>]+src="([^"]*?)orion\.([a-z]+)\.min\.js([^"]*)"[^>]*><\/script>/g)].pop();
      t = t.slice(0, js2.index + js2[0].length) + `\n${js2[0].replace(`orion.${js2[2]}.min.js`, `orion.${p}.min.js`)}` + t.slice(js2.index + js2[0].length);
      { const why = needsOf(uses(), index).why[p]; report.packs.push(`${rel}: linked the ${p} pack (${why ? why.slice(0, 3).join(', ') : 'needed'})`); }
      /* a script that names Orion's files one by one (a service worker's cache list) is not edited; it is named */
      for (const f of textFiles) if (ctxOf(f) === 'js' && /orion\.core\.min\.js/.test(textOf(f)) && !textOf(f).includes(`orion.${p}.min.`)) report.packs.push(`${f}: lists Orion's files (a cache list?); add orion.${p}.min.css and orion.${p}.min.js to it`);
      const dirRel = (css[1].startsWith('http') ? null : join(dirname(rel), css[1]).split(sep).join('/'));
      if (dirRel != null) for (const ext of ['css', 'js']) { const f = `orion.${p}.min.${ext}`; if (targetFiles.has(f)) put(join(dirRel, f).split(sep).join('/'), join(targetDir, f)); }
    }
    for (const p of have) if (p !== 'core' && !need.has(p)) report.packs.push(`${rel}: links the ${p} pack but uses nothing from it now; remove its two tags`);
    setText(rel, t, 'packs linked (decision 0069)');
  }
}

if (!targetFiles.has('packs.json') && pages.some((rel) => /orion\.core\.min\.css/.test(textOf(rel)))) report.notes.push(`The packs of the lean pages were not looked at: this copy has no released ${TO} to read them from. Run packs.mjs of a checkout of the Orion repo on them.`);

/* the app's own workarounds: listed, never edited */
const fixedIn = {};
for (const v of reached) for (const n of (migrations[v].fixed || []).concat(migrations[v].fixed_github || [])) fixedIn[n] = v;   /* an app's "Orion issue #N" names a GitHub issue since 1.3.0 (fixed_github) */
const overrideNotes = [];
/* an override's issue (round 138): a number, "#123", "issue 123" or Orion's issue URL; anything else (no issue, null, a note such
   as "LOG.md item 14") is a workaround not filed yet: it is listed, never matched to an issue by a number inside the note */
const issueNo = (v) => { if (typeof v === 'number' && Number.isInteger(v) && v > 0) return v; const m = String(v == null ? '' : v).trim().match(/^(?:#|issue\s*#?\s*)?(\d+)$|^https?:\/\/github\.com\/4RK0S4H4\/(?:Orion|s4-orion)\/issues\/(\d+)\/?$/i); return m ? Number(m[1] || m[2]) : null; };
for (const o of (orionJson && orionJson.overrides) || []) { const n = issueNo(o.issue); overrideNotes.push({ where: o.where ? `orion.json (${o.where})` : 'orion.json', what: o.what || o.note || JSON.stringify(o), issue: n, filed: !!n, ref: n ? null : o.issue || null, fixed: n ? fixedIn[n] || null : null }); }
for (const rel of textFiles.filter((r) => ctxOf(r) !== 'md')) {
  /* "Orion issue #123: …" (filed) anywhere on a line; "Orion issue: …" with no number (not filed yet) only in a comment */
  read(rel).split('\n').forEach((l, i) => {
    for (const m of l.matchAll(/\bOrion issue\b(?!s)\s*#?(\d+)?/gi)) {
      const what = (l.length > 140 ? l.slice(m.index, m.index + 140) : l).trim(), n = m[1] ? Number(m[1]) : null;
      if (n) overrideNotes.push({ where: `${rel}:${i + 1}`, what, issue: n, filed: true, fixed: fixedIn[n] || null });
      else if (/(\/\*|<!--|\/\/)/.test(l.slice(0, m.index))) overrideNotes.push({ where: `${rel}:${i + 1}`, what, issue: null, filed: false, fixed: null });
    }
  });
}
report.overrides = overrideNotes;

/* stamps */
for (const rel of pages) {
  const t = textOf(rel);
  let out;
  if (/<meta name="orion" content="[^"]*">/.test(t)) out = t.replace(/<meta name="orion" content="[^"]*">/, `<meta name="orion" content="${TO}">`);
  else if (/<meta charset[^>]*>/i.test(t)) out = t.replace(/(<meta charset[^>]*>)/i, `$1\n<meta name="orion" content="${TO}">`);
  else out = t.replace(/(<head[^>]*>)/i, `$1\n<meta name="orion" content="${TO}">`);
  if (out !== t) { report.stamps.push(rel); setText(rel, out, `stamp <meta name="orion" content="${TO}">`); }
}

/* ---------- orion.json ---------- */
function buildOrionJson(version, rename = newName) {
  const prev = orionJson || {};
  const urls = [...new Set(textFiles.flatMap((r) => [...textOf(r).matchAll(URL_RE)].map((m) => m[0])))].sort();
  const files = [...new Set(vendored.map((r) => join(dirname(r), rename(basename(r))).split(sep).join('/')).concat(writesBin.map((w) => w[0])))].sort();
  const linked = new Set();
  for (const r of pages) for (const m of textOf(r).matchAll(/orion\.([a-z]+)\.min\.css/g)) if (!['site'].includes(m[1])) linked.add(m[1]);
  /* the bundle each page loads (round 138): lean (orion.core.min.*), site (orion.site.min.*) or full (orion.css or orion.min.css);
     one word when every page agrees, else "mixed" with each page's in byPage (a website whose pages load different bundles) */
  const kindOf = (t) => { t = t.replace(/<!--[\s\S]*?-->/g, ''); return /orion\.core\.min\.(css|js)/.test(t) ? 'lean' : /orion\.site\.min\.(css|js)/.test(t) ? 'site' : /orion(\.min)?\.(css|js)\b/.test(t) ? 'full' : null; };
  const byPage = Object.fromEntries(pages.slice().sort().map((r) => [r, kindOf(textOf(r))]).filter(([, k]) => k));
  const kinds = [...new Set(Object.values(byPage))];
  const bundle = kinds.length === 1 ? kinds[0] : kinds.length > 1 ? 'mixed' : linked.has('core') ? 'lean' : files.concat(urls).some((f) => /orion\.site\.min/.test(f)) ? 'site' : 'full';
  /* the brand's seed (round 138): a hex color or a named accent ('mono', 'blue' …: S4.theme.accents) given to S4.theme or
     S4.theme.restore in a page or in the app's own scripts it loads; else the seed in the brand file's header */
  const SEED = /\bseed\s*:\s*(['"`])(#[0-9a-fA-F]{3,8}|[a-z][a-z-]*)\1/;
  const scriptTexts = pages.flatMap((r) => [...textOf(r).matchAll(/<script\b[^>]*\bsrc=["']?([^"'\s>]+)/gi)].map((m) => m[1]).filter((h) => !/^([a-z]+:)?\/\//i.test(h) && !/(^|\/)(orion|icons|m3color)[\w.-]*\.js$/.test(h.split('?')[0]))
    .map((h) => join(dirname(r), h.split(/[?#]/)[0]).split(sep).join('/')).filter((f) => all.includes(f)).map(textOf));
  const seedHit = pages.map(textOf).concat(scriptTexts).map((t) => (t.match(SEED) || [])[2]).find(Boolean);
  const brandSeed = brandFiles.length ? (read(brandFiles[0]).match(/^\/\* (?:S4 )?Orion brand: (#[0-9a-fA-F]{6})/) || [])[1] : null;
  const first = pages.map((r) => textOf(r)).find((t) => /<html/i.test(t)) || '';
  const htmlTag = (first.match(/<html\b[^>]*>/i) || [''])[0];
  const DIAL_ATTRS = ['data-theme', 'data-contrast', 'data-surfaces', 'data-accent-variant', 'data-corners', 'data-gray', 'data-page', 'data-type-display', 'data-type-text', 'data-type-display-weight', 'data-energy', 'data-scale', 'data-headings', 'data-density', 'data-buttons', 'data-cards', 'data-lists', 'data-rail', 'data-scrollbar'];
  const dials = {};
  for (const m of htmlTag.matchAll(/\s(data-[a-z-]+)="([^"]*)"/g)) if (DIAL_ATTRS.includes(m[1])) dials[m[1]] = m[2];
  const seed = seedHit || brandSeed || null;
  return {
    about: 'Orion app record (decision 0075). Kept by node <skill>/scripts/upgrade.mjs; edit "overrides" and "ignore" by hand.',
    orion: version,
    ...(INIT ? (prev.unreleased ? { unreleased: prev.unreleased } : {}) : TAKES ? recordOf([...hadSteps]) : {}),
    load: { files, urls, bundle, ...(bundle === 'mixed' ? { byPage } : {}) },
    packs: [...linked].filter((p) => p !== 'core').sort(),
    pages: pages.slice().sort(),
    brand: { ...(prev.brand || {}), seed: (prev.brand && prev.brand.seed) || seed, file: brandFiles[0] || (prev.brand && prev.brand.file) || null, dials: Object.keys(dials).length ? dials : (prev.brand && prev.brand.dials) || {}, ...(characterFiles.length ? { character: characterFiles.length === 1 ? characterFiles[0] : characterFiles } : {}) },
    overrides: prev.overrides || [],
    ignore: prev.ignore || [],
  };
}

/* ---------- 5. write, check, report ---------- */
const nextJson = buildOrionJson(TO);
const jsonText = JSON.stringify(nextJson, null, 2) + '\n';
if (!orionJson || JSON.stringify(orionJson) !== JSON.stringify(nextJson)) (report.files['orion.json'] ||= new Set()).add(orionJson ? (orionJson.orion === TO ? 'brought up to date' : `orion: ${orionJson.orion} → ${TO}`) + (TAKES ? `, unreleased ${toward || ''} code` : '') : 'created');

function decisionLink(d) {
  if (!/^\d{4}$/.test(String(d))) return String(d);
  const list = src.decisions ? readdirSync(src.decisions) : existsSync(join(SRC, 'migrations/decisions.json')) ? Object.values(JSON.parse(readFileSync(join(SRC, 'migrations/decisions.json'), 'utf8'))) : [];
  const f = list.find((x) => x.startsWith(d + '-'));
  return f ? `[${d}](${PAGES_BASE}docs/decisions/${f})` : d;
}
/* The report of the upgrade before (round 162): a new one took its place, and with it every item nobody had got to yet, the ticks and the
   notes. What is still open there, and is not in the new list, goes on in it with its notes; the rest stays as it was left, at the end. */
const REPORT = opt('--report') ? resolve(opt('--report')) : join(APP, 'orion-upgrade.md'), EARLIER = '<!-- orion: earlier reports, as they were left -->';
function lastReport() {
  const st = lstatSync(REPORT, { throwIfNoEntry: false }); if (!st || !st.isFile()) return null;   /* a link is not followed; the write says so */
  let b; try { b = readFileSync(REPORT); } catch { return null; }
  if (!isUtf8(b)) return { stuck: `${basename(REPORT)} is there already and is not UTF-8: move it away and run this again` };
  const [now, ...older] = b.toString('utf8').replace(/\r\n/g, '\n').split(EARLIER);
  const items = [], rest = [], keyOf = (l) => ((l.match(/^- \[.\] (\*\*.+?\*\* \(\d+\.\d+\.\d+)/) || [])[1] || l.replace(/^[-*+] \[.\] /, '')).trim(), was = (now.match(/^# Orion upgrade: (.+)$/m) || [, 'an earlier upgrade'])[1];
  let item = null, gap = [];
  for (const l of now.trimEnd().split('\n')) {
    const box = l.match(/^ {0,3}[-*+] \[([ xX])\] /);
    if (box) { rest.push(...gap); gap = []; item = { key: keyOf(l), line: l, open: box[1] === ' ', notes: [], at: rest.push(l) - 1 }; items.push(item); continue; }
    if (item && !l.trim()) { gap.push(l); continue; }
    if (item && (/^\s{2,}\S/.test(l) || (!gap.length && !/^(#|[-*+] |\d+\. |<)/.test(l)))) { item.notes.push(...gap, l); rest.push(...gap, l); gap = []; continue; }   /* a note under it */
    rest.push(...gap, l); gap = []; item = null;
  }
  return { was, items, rest, older: older.join(EARLIER).trim() };
}
const last = lastReport();
function withLast(text) {
  if (!last || last.stuck) return text;
  const lines = text.trimEnd().split('\n'), had_ = new Map(last.items.map((i) => [i.key, i])), open = [], rest = last.rest.slice(), key = (l) => (l.match(/^- \[ \] (\*\*.+?\*\* \(\d+\.\d+\.\d+)/) || [])[1];
  for (let n = lines.length; n--;) { const i = had_.get(key(lines[n])); if (!i) continue; i.listed = true; if (i.line.replace(/\[[xX]\]/, '[ ]') === lines[n]) lines[n] = i.line; lines.splice(n + 1, 0, ...i.notes); }   /* in both lists: one item, with its notes, and its tick if nothing about it is new */
  for (const i of last.items) if (i.open) { rest[i.at] = i.line.replace('[ ]', i.listed ? '(listed again above)' : '(still open, above)'); if (!i.listed) open.push(/ \*\(from the earlier upgrade, [^)]*\)\*$/.test(i.line) ? i.line : `${i.line} *(from the earlier upgrade, ${last.was.replace(/[()]/g, '')})*`, ...i.notes); }
  if (open.length) lines.splice(lines.findIndex((l) => l.startsWith("## The app's own workarounds")), 0, '### Still open from the earlier upgrade', '', 'Nobody ticked these off before this upgrade ran. Their places are as they were then.', '', ...open, '');
  return lines.concat('', EARLIER, '', '---', '', ...rest, ...(last.older ? ['', last.older.replace(/^---\s*/, '---\n\n')] : [])).join('\n') + '\n';
}
function markdown() {
  const L = [];
  L.push(`# Orion upgrade: ${had ? codeName(FROM, had.toward) : FROM} to ${GOAL}`, '');
  L.push(`App: \`${basename(APP)}\`. ${WRITE ? 'Applied' : 'Dry run (nothing changed; run again with --write)'} on ${new Date().toISOString().slice(0, 10)} by \`scripts/upgrade.mjs\` from ${relative(process.cwd(), SRC) || '.'} (Orion ${srcUnreleased ? codeName(srcVersion, toward) : srcVersion}).`, '');
  if (TAKES) L.push(`**This is not a release.** The files say ${TO}, because that is the last released number, and hold what is written of ${toward || 'the next version'} so far. \`orion.json\` says so under "unreleased", with every step the app has had, and the upgrade to the released ${toward || 'version'} goes on from there. For released files only, use a checkout of the Orion repo with \`--to ${TO}\`.`, '');
  for (const n of report.notes) L.push(n, '');
  if (report.assumed) L.push(`**No Orion version found** in the app (no orion.json, no <meta name="orion">, no banner or release URL): treated as ${EARLIEST}, the earliest, so every migration was applied. Check the result closely.`, '');
  else L.push(`Versions found: ${found.map(([v, w]) => `${v} (${w})`).join('; ')}. The oldest, ${FROM}, was used.`, '');
  const major = steps.filter((v) => migrations[v].major);
  if (major.length) L.push(`**Major version${major.length > 1 ? 's' : ''} ${major.join(', ')}: how things should look changed.** Redraw each screen in the new rules and keep every screen and element the app has (decision 0053, the app is the app): never drop one or swap it for the nearest stock component.`, '');
  L.push('## Steps', '');
  for (const v of steps) L.push(`- **${v}**${migrations[v].major ? ' (major' + (pending.includes(v) ? ', not released yet)' : ')') : pending.includes(v) ? ' (not released yet)' : ''}: ${migrations[v].summary}`);
  if (!steps.length) L.push('- Nothing between these versions.');
  if (skipped.length) { L.push('', '## Left alone', ''); for (const x of skipped.slice().sort((a, b) => !!b.uses - !!a.uses).slice(0, 40)) L.push(`- \`${x.path}\`: ${x.why}${x.uses ? '. **It names Orion parts and was not upgraded:** save it as UTF-8 and run this again' : ''}`); if (skipped.length > 40) L.push(`- and ${skipped.length - 40} more`); }
  if (report.blocked.length) { L.push('', '## Blocked: needs a decision', ''); for (const b of report.blocked) L.push(`- ${b}`); }
  L.push('', '## Changed files', '');
  const fs_ = Object.entries(report.files);
  if (!fs_.length && !report.replaced.length) L.push('- None.');
  for (const r of report.replaced) L.push(`- ${r}: replaced with the new version's file`);
  for (const [f, whys] of fs_) L.push(`- \`${f}\`: ${[...whys].join('; ')}`);
  for (const u of report.urls) L.push(`- URL ${u}`);
  for (const p of report.packs) L.push(`- ${p}`);
  L.push('', '## Removals to do by hand', '');
  /* issue 166: only a name the app uses is work to do; retired names it never wrote (the twelve glass tokens of 0088, still
     aliases) go on one line, so a small app's report does not ask it to remove what it does not have */
  const used = report.removals.filter((r) => r.where.length), unused = report.removals.filter((r) => !r.where.length);
  if (!used.length) L.push('- None in this app.');
  for (const r of used) L.push(`- [ ] **${r.kind} ${r.name}** (${r.version || TO}${r.decision ? ', decision ' + decisionLink(r.decision) : ''}): ${r.what}. Found at ${r.where.slice(0, 12).join(', ')}`);
  if (unused.length) L.push(`- Also retired, not used by this app (${unused.length}): ${unused.map((r) => '`' + r.name + '`').join(', ')}. Nothing to do; do not start using them.`);
  L.push('', '## Review (judgment items)', '', 'Each is a rule or behaviour that changed. Read the decision, look at the places listed (and the screens at 390 and 1280), and change the app where it no longer follows the rule. Tick each one off.', '');
  /* issue 110: list the items that matched something in the app, and items with no search (they always need a look); every
     item whose search found nothing goes on one line at the end, so a small app's report is not a page of "nothing matched" */
  const listed = report.judgment.filter((j) => j.where.length || !j.find), quiet = report.judgment.filter((j) => !j.where.length && j.find);
  if (!report.judgment.length) L.push('- None.');
  for (const j of listed) L.push(`- [ ] **${j.title}** (${j.version || TO}, decision ${decisionLink(j.decision)}): ${j.what}${j.where.length ? ` Places: ${j.where.join('; ')}.` : ''}`);
  if (quiet.length) L.push(`- ${listed.length ? 'Also changed, nothing' : 'Nothing'} in the app matched (${quiet.length}): ${quiet.map((j) => `${j.title} (${decisionLink(j.decision)})`).join('; ')}. Glance at the screens; the details are in the migration notes.`);
  L.push('', '## The app\'s own workarounds', '');
  if (!report.overrides.length) L.push('- None recorded (orion.json "overrides" and "Orion issue #N" or "Orion issue:" comments).');
  for (const o of report.overrides) L.push(`- ${o.where}: ${o.what}${o.fixed ? ` **Issue ${o.issue} is fixed in ${o.fixed}: this workaround may now be unnecessary. Try the page without it; remove it only if the page checker and the screens agree.**` : o.issue ? ` (issue ${o.issue}: not marked fixed between ${FROM} and ${TO}; keep it)` : ` (not filed yet${o.ref ? `: "${String(o.ref).slice(0, 60)}"` : ''}; keep it, and once it is filed, write its number: "Orion issue #N", or "issue" in orion.json)`}`);
  L.push('', '## Page checker', '');
  L.push(report.check ? report.check : WRITE ? 'Not run.' : 'Runs after --write.');
  L.push('', '## Then', '', '1. Work through every review item above.', '2. Run the page checker on every page and look at its screenshots (390 dark, 1280 light).', '3. Commit with a message naming the versions, e.g. "Update to Orion ' + GOAL + '".', '4. Anything broken in Orion itself: log it (SKILL.md, "Found a problem in Orion?"), and put the workaround in the app\'s own stylesheet with an "Orion issue #N" comment.');
  return withLast(L.join('\n') + '\n');
}

/* work that is not committed yet, in the app's own git: said before anything is written (round 159) */
function uncommitted() {
  const r = spawnSync('git', ['-C', APP, 'status', '--porcelain', '-z', '--', '.'], { encoding: 'utf8', timeout: 20000, maxBuffer: 1 << 26 });
  const l = r.status === 0 ? r.stdout.split('\0').filter((x) => /^.. \S/.test(x)).map((x) => x.slice(3)) : [];
  return l.length ? `${l.length} file${l.length > 1 ? 's' : ''} in the app ${l.length > 1 ? 'have' : 'has'} changes that are not committed (${l.slice(0, 4).join(', ')}${l.length > 4 ? ' …' : ''}). Commit them before you write, so that the upgrade can be told apart from them and undone.` : '';
}
function save(list) { try { writeAll(APP, list); } catch (e) { stop(e.message); } }
const CHANGES = Object.keys(report.files).length + report.replaced.length + writesBin.length + deletes.length > 0;
if (CHANGES) { const w = uncommitted(); if (w) { report.notes.unshift(w); if (WRITE) console.error(`upgrade: ${w}`); } }

if (WRITE && !CHANGES) { report.nothing = true; }
if (WRITE && CHANGES) {
  save([...Object.entries(edits).map(([rel, data]) => ({ rel, data })), ...writesBin.map(([rel, from]) => ({ rel, from })), ...deletes.map((rel) => ({ rel, remove: true })), { rel: 'orion.json', data: jsonText }]);   /* orion.json last: until it says so, the app has not had the steps */
  /* the page checker, when Playwright is there */
  if (!flag('--no-check') && src.checker && pages.length) {
    const out = join(tmpdir(), `orion-upgrade-check-${process.pid}`);
    const r = spawnSync(process.execPath, [src.checker, ...pages.map((p) => join(APP, p)), '--out', out], { encoding: 'utf8', timeout: 600000, cwd: APP });
    if (r.status === 2) report.check = 'The page checker did not run. Run it yourself: `node <skill>/scripts/check.mjs page.html`.';
    else {
      const problems = r.stdout.split('\n').filter((l) => /^\s+[✗!] /.test(l)).slice(0, 40);
      const summary = (r.stdout.trim().split('\n').filter((l) => /^\d+ error\(s\)/.test(l)).pop() || '').trim();
      const skipped = (r.stdout.split('\n').find((l) => /^Browser checks not run: /.test(l)) || '').split('. Skipped:')[0];
      report.check = `\`node check.mjs ${pages.join(' ')}\`: ${summary}${problems.length ? '\n\n' + problems.map((l) => '    ' + l.trim()).join('\n') : ''}${r.status === 3 || skipped ? `\n\nOnly the static checks ran (${skipped || 'no browser'}): run the checker where a Chromium is installed for the rest.` : `\n\nScreenshots: ${out}`}`;
      report.checkStatus = r.status;
    }
  }
}
if (WRITE && (CHANGES || opt('--report'))) {   /* a run that finds nothing to do leaves the last report, with its ticks, as it is */
  const reportFile = REPORT;
  try { if (last && last.stuck) throw new Error(last.stuck); writeAll(dirname(reportFile), [{ rel: basename(reportFile), data: markdown() }]); report.reportFile = reportFile; } catch (e) { report.reportWhy = `the report: ${e.message.replace(' Nothing was changed.', '')}`; }
}
const md = markdown();
if (flag('--json')) console.log(JSON.stringify({ ...report, files: Object.fromEntries(Object.entries(report.files).map(([k, v]) => [k, [...v]])) }, null, 1));
else if (report.nothing) console.log(`Nothing to do: the app is on Orion ${GOAL} already. Nothing was written.${report.notes.length ? '\n' + report.notes.join('\n') : ''}${skipped.some((x) => x.uses) ? `\nNot read: ${skipped.filter((x) => x.uses).map((x) => `${x.path} (${x.why})`).join(', ')}` : ''}`);
else { console.log(md); if (report.reportFile) console.log(`Report written to ${report.reportFile}.`); }
if (report.reportWhy) console.error(`upgrade: ${report.reportWhy}`);
process.exit(WRITE && report.checkStatus === 1 ? 1 : 0);
