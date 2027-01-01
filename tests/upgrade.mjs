#!/usr/bin/env node
/* Upgrade proofs (decision 0075): "update to latest Orion" works with no guesswork, and a migration can't be forgotten.
   1. tests/fixtures/upgrade/app-1.0, a small app written against Orion 1.0.0 (old motion names, the old skill path and
      Pages address, an outlined button, an "Orion issue #70" workaround, no orion.json, no stamp), with the real 1.0.0
      files from releases/1.0.0 vendored, is upgraded to this repo's version: the dry run changes nothing; --write
      applies exactly the renames (every other byte is the same), replaces the vendored files with today's, writes the
      stamp and orion.json, lists the judgment items and the fixed workaround, and the page checker is clean. A second
      run finds nothing to do.
   1b. tests/fixtures/upgrade/app-2.0, written against 2.0.2 and calling S4.transition.follow, pop, rise and tip (removed in
      2.1.0), is upgraded: the four calls become S4.transition.emerge and nothing else changes, the report lists them,
      the page checker is clean, and clicking through the app runs every transition to the end; the same app on today's
      files without the upgrade throws on each old name.
   2. tests/fixtures/upgrade/app-2 (stamped 1.2.0, a URL and a vendored file) is upgraded to a synthetic future major
      version (tests/fixtures/upgrade/orion-3: one rename of every kind, a removal, a redraw) and must equal
      tests/fixtures/upgrade/app-2.expected byte for byte: look-alikes (s4-chip-set, a word in a paragraph,
      data-variant="elevated-ish", --s4-gap-large, window.S4.snackbarLog) are untouched; the URL pins to releases/3.0.0.
   3. An app with no version anywhere counts as 1.0.0 and says so; a URL is never pinned to a version with no release.
   4. scripts/check-api.mjs fails a public name that disappears without a migration entry and a rename to a missing
      name, and passes once the entry is there.
   5. 2.2.0's removal of --s4-motion-pattern-unfold-start-scale (GitHub #33): an app stamped 2.1.0 that read it has each
      var() rewritten to its old value, 0 (decision 0136), is told where it still declares it,
      the build no longer has it, and check-api fails without its migration entry.
   6. 2.2.0's extras pack (GitHub #29, decision 0122): tests/fixtures/upgrade/app-2.1-lean, a lean 2.1.0 app whose own module
      script draws a ring and a slider, is upgraded: the pack is linked after core and copied beside it, nothing else
      changes, the report names the service worker's cache list, the review lists the lines, the page checker is clean,
      and the ring and slider are drawn; the same app on today's core without the pack draws neither.
   6b. 3.0.0's one chart drawer (decision 0140): a 2.3.0 app's data-chart goes, its sparks become .s4-spark in markup and in
      a script, the charts, code and spark packs are linked, and an app's own data-chart is left alone.
   8. 3.0's four wrappers (decision 0138): written into a 2.3.0 app's page byte for byte, its scripts left alone and named.
   9. 3.0's one event (decision 0151): a listener moves only where the app's own words prove what it hears and reads; the app's own data stays,
      and every other listener for an older name is named, however it is written.
   Usage: node tests/upgrade.mjs (the checker part needs Playwright; without it that one assertion is skipped). */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, cpSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, relative } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fx = join(root, 'tests/fixtures/upgrade'), out = join(root, 'tests/out/upgrade');
const script = join(root, 'skill/orion/scripts/upgrade.mjs');
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
const fails = [];
const expect = (ok, what) => { if (!ok) fails.push(what); console.log(`  ${ok ? '✓' : '✗'} ${what}`); };
const run = (args, opts = {}) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', timeout: 600000, ...opts });
const hashDir = (d) => { const h = createHash('sha1'); const walk = (p) => { for (const n of readdirSync(p).sort()) { const f = join(p, n); if (statSync(f).isDirectory()) walk(f); else h.update(relative(d, f)).update(readFileSync(f)); } }; walk(d); return h.digest('hex'); };
const text = (p) => readFileSync(p, 'utf8');
const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });

/* ---------- 1. a 1.0.0 app to this version ---------- */
console.log(`a 1.0.0 app upgraded to ${version}`);
const app1 = join(out, 'app-1.0');
cpSync(join(fx, 'app-1.0'), app1, { recursive: true });
mkdirSync(join(app1, 'vendor'));
for (const f of ['orion.css', 'orion.js', 'icons.js', 'm3color.js', 'inter-variable.woff2']) cpSync(join(root, 'releases/1.0.0', f), join(app1, 'vendor', f));
const before = hashDir(app1);
const dry = run([app1, '--json']);
const dryR = JSON.parse(dry.stdout || '{}');
expect(dry.status === 0 && hashDir(app1) === before, 'the dry run changes nothing');
expect(dryR.from === '1.0.0' && !dryR.assumed && dryR.versionsFound.some(([v, w]) => v === '1.0.0' && /vendor\/orion\.css \(banner\)/.test(w)), 'the version comes from the vendored files\' 1.0.0 banners');
const wr = run([app1, '--write', '--json']);
const R = JSON.parse(wr.stdout || '{}');
expect(wr.status === 0, `--write exits 0 (exit ${wr.status}${wr.stderr ? ': ' + wr.stderr.trim().split('\n').pop() : ''})`);
const orig = (f) => text(join(fx, 'app-1.0', f));
const want = {
  /* 1.2.0 renamed drop and unfold to follow and slide to pop; 1.3.0 renames those to emerge (decision 0091) */
  'app.js': orig('app.js').replace('S4.transition.drop(', 'S4.transition.emerge(').replace('S4.transition.slide(', 'S4.transition.emerge(').replace('S4.transition.unfold(', 'S4.transition.emerge('),
  'README.md': orig('README.md').replace('skill/s4-orion/', 'skill/orion/').replace('`s4-orion.skill`', '`orion.skill`').replace('https://4rk0s4h4.github.io/s4-orion/', 'https://4rk0s4h4.github.io/Orion/').replace('https://github.com/4RK0S4H4/s4-orion', 'https://github.com/4RK0S4H4/Orion'),
  'index.html': orig('index.html').replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta name="orion" content="${version}">`),
  'app.css': orig('app.css'),
};
for (const [f, t] of Object.entries(want)) expect(text(join(app1, f)) === t, `${f}: exactly the expected renames and nothing else`);
expect(/S4\.transition\.dropdown is not an Orion name/.test(text(join(app1, 'app.js'))) && /\.s4-orion-crumbs/.test(text(join(app1, 'app.css'))), 'look-alikes (S4.transition.dropdown, .s4-orion-crumbs) untouched');
const assets = join(root, 'skill/orion/assets');
expect(['orion.css', 'orion.js', 'icons.js', 'm3color.js', 'inter-variable.woff2'].every((f) => readFileSync(join(app1, 'vendor', f)).equals(readFileSync(join(assets, f)))), `vendored files replaced with ${version}'s`);
const oj = JSON.parse(text(join(app1, 'orion.json')));
expect(oj.orion === version && oj.pages.join() === 'index.html' && oj.load.files.includes('vendor/orion.css') && oj.load.bundle === 'full', `orion.json says ${version}, the page and the vendored files`);
const md = existsSync(join(app1, 'orion-upgrade.md')) ? text(join(app1, 'orion-upgrade.md')) : '';
expect(/# Orion upgrade: 1\.0\.0 to /.test(md) && /\*\*1\.1\.0\*\*/.test(md) && /\*\*1\.2\.0\*\*/.test(md), 'the report lists both steps');
expect(/S4\.transition\.containerTransform is deprecated\*\* \(1\.2\.0, decision \[0046\]\([^)]+0046-one-motion-philosophy\.md\)\)[^\n]*Places: app\.js:11/.test(md), 'the report lists a judgment item with its decision link and place');
expect(/\*\*Nothing is outlined\*\*[^\n]*Places: index\.html:29/.test(md), 'the report finds the outlined button');
/* issue 110: the review lists only what matched (or has no search), and the rest on one line */
{
  const items = R.judgment || [], matched = items.filter((j) => j.where.length || !j.find), quiet = items.filter((j) => !j.where.length && j.find);
  const ticks = ((md.split('## Review (judgment items)')[1] || '').match(/^- \[ \] /gm) || []).length, line = md.split('\n').filter((l) => /^- Also changed, nothing in the app matched \(\d+\): /.test(l));
  expect(!/Nothing in the app matched the search/.test(md), 'no item says "nothing matched" on a line of its own');
  expect(ticks === matched.length && ticks < items.length, `only the ${matched.length} items that matched get a tick box (${ticks} of ${items.length})`);
  expect(line.length === 1 && line[0].includes(`(${quiet.length})`) && quiet.every((j) => line[0].includes(j.title)), `the ${quiet.length} unmatched items share one line that names each`);
}
/* issue 166: removals the app does not use are not work to do by hand; they share one line */
{
  const sec = (md.split('## Removals to do by hand')[1] || '').split('\n## ')[0];
  const unusedR = (R.removals || []).filter((r) => !r.where.length), line = sec.split('\n').filter((l) => /^- Also retired, not used by this app \(\d+\): /.test(l));
  expect(unusedR.some((r) => r.name === '--s4-glass-edge-width') && !/\*\*token --s4-glass-edge-width\*\*/.test(md), 'a retired glass token the app never wrote is not listed as a removal to do');
  expect(line.length === 1 && line[0].includes(`(${unusedR.length})`) && unusedR.every((r) => line[0].includes('`' + r.name + '`')), `the ${unusedR.length} retired names the app does not use share one line`);
  /* the one removal this app uses is containerTransform (gone in 1.3.0, decision 0091): only it is listed by hand */
  const byHand = sec.split('\n').filter((l) => /^- \[ \] \*\*/.test(l));
  expect(byHand.length === 1 && /\*\*api S4\.transition\.containerTransform\*\*/.test(byHand[0]), `only the removal the app uses is listed by hand (${byHand.length})`);
}
expect(/app\.css:6: [^\n]*Orion issue #70[^\n]*Issue 70 is fixed in 1\.2\.0: this workaround may now be unnecessary/.test(md), 'the report flags the workaround whose issue is fixed, and leaves it in place');
if (R.check && (/Playwright is not installed/.test(R.check) || R.checkStatus === 3)) console.log('  ! no browser here: only the page checker\'s static checks ran, so its part is skipped');
else expect(/0 error\(s\)/.test(R.check || '') && R.checkStatus === 0, `the page checker is clean after the upgrade (${(R.check || 'not run').split('\n')[0]})`);
const again = JSON.parse(run([app1, '--json']).stdout || '{}');
expect(again.from === version && Object.keys(again.files).length === 0 && again.replaced.length === 0, 'a second run finds nothing to do');

/* ---------- 1b. a 2.0.2 app calling the old motion names, removed in 2.1.0 (round 115) ---------- */
if (cmp(version, '2.1.0') >= 0) {
  console.log(`a 2.0.2 app calling S4.transition.follow, pop, rise and tip, upgraded to ${version}`);
  const app20 = join(out, 'app-2.0');
  cpSync(join(fx, 'app-2.0'), app20, { recursive: true });
  mkdirSync(join(app20, 'vendor'));
  const v20 = ['orion.min.css', 'orion.min.js', 'icons.js', 'inter-variable.woff2'];
  for (const f of v20) cpSync(join(root, 'releases/2.0.2', f), join(app20, 'vendor', f));
  const W = JSON.parse(run([app20, '--write', '--json']).stdout || '{}');
  const o20 = (f) => text(join(fx, 'app-2.0', f));
  expect(W.from === '2.0.2' && W.to === version, `upgrades 2.0.2 to ${version} (${W.from} to ${W.to})`);
  const js20 = o20('app.js').replace('S4.transition.follow(', 'S4.transition.emerge(').replace('S4.transition.pop(', 'S4.transition.emerge(').replace('S4.transition.rise(', 'S4.transition.emerge(').replace('S4.transition.tip(', 'S4.transition.emerge(');
  expect(text(join(app20, 'app.js')) === js20, 'app.js: the four old names renamed to S4.transition.emerge and nothing else (look-alikes untouched)');
  expect(text(join(app20, 'index.html')) === o20('index.html').replace('content="2.0.2"', `content="${version}"`), `index.html: only its stamp moves to ${version}`);
  expect(v20.every((f) => readFileSync(join(app20, 'vendor', f)).equals(readFileSync(join(root, 'skill/orion/assets', f)))), `vendored files replaced with ${version}'s`);
  expect(!/transition\.(follow|pop|rise|tip)\b/.test(text(join(app20, 'vendor/orion.min.js'))), `${version}'s runtime no longer has the old names (so the renames are needed)`);
  const md20 = existsSync(join(app20, 'orion-upgrade.md')) ? text(join(app20, 'orion-upgrade.md')) : '';
  expect(/\[ \] \*\*Calls to the old motion names now call Emerge\*\* \(2\.1\.0, decision \[0091\][^\n]*Places: app\.js:8,9,10,11/.test(md20), 'the report lists the judgment item at the four renamed calls (found in the app as it was)');
  if (W.check && (/Playwright is not installed/.test(W.check) || W.checkStatus === 3)) console.log('  ! Playwright is not installed: the page checker and the click-through are skipped');
  else {
    expect(/0 error\(s\)/.test(W.check || '') && W.checkStatus === 0, `the page checker is clean after the upgrade (${(W.check || 'not run').split('\n')[0]})`);
    /* the upgraded app works: each button shows its card and its transition finishes; the app as it was, on today's files, throws */
    const pw = await import('playwright').catch(() => null);
    if (pw) {
      const browser = await pw.chromium.launch();
      const clickAll = async (dir) => {
        const tab = await browser.newPage(), errors = [];
        tab.on('pageerror', (e) => errors.push(e.message));
        await tab.goto(pathToFileURL(join(dir, 'index.html')).href);
        for (const id of ['sort', 'details', 'notice', 'hint']) await tab.click('#show-' + id);
        await tab.waitForFunction(() => document.querySelectorAll('.s4-card[data-shown]').length === 4, null, { timeout: 5000 }).catch(() => {});
        const shown = await tab.evaluate(() => [...document.querySelectorAll('.s4-card')].map((c) => c.dataset.shown));
        await tab.close();
        return { errors, shown };
      };
      const after = await clickAll(app20);
      expect(!after.errors.length && after.shown.join() === 'true,true,true,true', `upgraded, every card shows and its Emerge finishes (${after.shown.join() || 'none'}${after.errors.length ? '; ' + after.errors[0] : ''})`);
      const stale = join(out, 'app-2.0-not-upgraded');
      cpSync(join(fx, 'app-2.0'), stale, { recursive: true }); mkdirSync(join(stale, 'vendor'));
      for (const f of v20) cpSync(join(root, 'skill/orion/assets', f), join(stale, 'vendor', f));
      const before20 = await clickAll(stale);
      expect(before20.errors.length === 4 && before20.errors.every((e) => /is not a function/.test(e)), `not upgraded, today's files throw on each old name (${before20.errors.length} errors), so the upgrade is what keeps it working`);
      await browser.close();
    }
  }
  const again20 = JSON.parse(run([app20, '--json']).stdout || '{}');
  expect(again20.from === version && Object.keys(again20.files).length === 0, 'a second run finds nothing to do');
}

/* ---------- 2. a synthetic future major version ---------- */
console.log('a 1.2.0 app upgraded to a synthetic 3.0.0');
const app2 = join(out, 'app-2');
cpSync(join(fx, 'app-2'), app2, { recursive: true });
const w2 = run([app2, '--source', join(fx, 'orion-3'), '--write', '--no-check', '--json']);
const R2 = JSON.parse(w2.stdout || '{}');
expect(w2.status === 0 && R2.from === '1.2.0' && R2.to === '3.0.0', 'upgrades 1.2.0 to 3.0.0');
for (const f of ['index.html', 'app.css', 'app.js', 'orion.json', 'vendor/orion.js']) expect(text(join(app2, f)) === text(join(fx, 'app-2.expected', f)), `${f} equals app-2.expected/${f}`);
const md2 = text(join(app2, 'orion-upgrade.md'));
expect(/\*\*Major version 3\.0\.0: how things should look changed\.\*\*[^\n]*decision 0053/.test(md2), 'a major version says to redraw and keep every screen (decision 0053)');
expect(/\*\*class s4-skeleton\*\*[^\n]*Found at index\.html:24/.test(md2), 'a removal is listed with its place, never applied');
expect(!/Also retired, not used by this app/.test(md2) || !/s4-skeleton`/.test(md2.split('Also retired')[1] || ''), 'a removal the app uses is not folded into the unused line');
expect(/\[ \] \*\*Cards are drawn flat\*\*[^\n]*Places: index\.html:25/.test(md2), 'the judgment item is listed with its place');
expect(/Issue 101 is fixed in 3\.0\.0/.test(md2) && /issue 7: not marked fixed/.test(md2), 'workarounds: the fixed one is flagged, the open one kept');

/* ---------- 3. no version; URLs never pin to an unpublished version ---------- */
console.log('an app with no version, loading Orion from an address');
const app3 = join(out, 'app-url');
mkdirSync(app3);
writeFileSync(join(app3, 'index.html'), '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Old</title>\n<link rel="stylesheet" href="https://4rk0s4h4.github.io/s4-orion/components/orion.css">\n</head>\n<body><main class="s4-content"><p>Hello</p></main>\n<script src="https://4rk0s4h4.github.io/s4-orion/components/orion.js"></script>\n</body>\n</html>\n');
const R3 = JSON.parse(run([app3, '--source', root, '--to', '1.1.0', '--json']).stdout || '{}');
expect(R3.assumed === true && R3.from === '1.0.0', 'no version anywhere: treated as 1.0.0 and reported');
expect(R3.urls.length === 2 && R3.urls.every((u) => /→ https:\/\/4rk0s4h4\.github\.io\/Orion\/releases\/1\.1\.0\/orion\.min\.(css|js)$/.test(u)), 'URLs pin to an exact release (releases/1.1.0, the minified copies)');
const released = JSON.parse(text(join(root, 'releases/index.json'))).versions;
if (!released[version]) {
  const R4 = JSON.parse(run([app3, '--source', root, '--json']).stdout || '{}');
  expect(R4.urls.length === 0 && R4.blocked.some((b) => /has no published release/.test(b)), `${version} is not released yet: URLs are left alone and the report says so`);
}

/* ---------- 4. migrations are complete ---------- */
console.log('check-api fails a public name that disappears without a migration');
const api = JSON.parse(text(join(root, 'releases/1.1.0/api.json')));
api.classes.push('s4-gone'); api.tokens.push('--s4-gone');
writeFileSync(join(out, 'api-gone.json'), JSON.stringify(api));
const ck = (args) => spawnSync(process.execPath, [join(root, 'scripts/check-api.mjs'), ...args], { encoding: 'utf8' });
const c1 = ck(['--base', join(out, 'api-gone.json')]);
expect(c1.status === 1 && /class s4-gone is in the 1\.1\.0 API but not in this build/.test(c1.stderr) && /token --s4-gone/.test(c1.stderr), 'a vanished class and token fail with their names');
const migs = join(out, 'migrations');
cpSync(join(root, 'migrations'), migs, { recursive: true });
const m12 = JSON.parse(text(join(migs, `${version}.json`)));
m12.removals.push({ kind: 'class', name: 's4-gone', what: 'nothing' }, { kind: 'token', name: '--s4-gone', what: 'nothing' });
writeFileSync(join(migs, `${version}.json`), JSON.stringify(m12));
const c2 = ck(['--base', join(out, 'api-gone.json'), '--migrations', migs]);
expect(c2.status === 0, `with removal entries in migrations/${version}.json it passes (exit ${c2.status} ${c2.stderr.trim().split('\n')[0] || ''})`);
m12.removals = m12.removals.filter((r) => !/gone$/.test(r.name)); m12.renames.push({ kind: 'class', from: 's4-gone', to: 's4-nowhere' }, { kind: 'token', from: '--s4-gone', to: '--s4-space-2' });
writeFileSync(join(migs, `${version}.json`), JSON.stringify(m12));
const c3 = ck(['--base', join(out, 'api-gone.json'), '--migrations', migs]);
expect(c3.status === 1 && /renames class s4-gone to s4-nowhere, which this build does not have/.test(c3.stderr) && !/token --s4-gone is in/.test(c3.stderr), 'a rename to a missing name fails; a rename to a real one passes');
m12.renames = m12.renames.filter((r) => !/gone/.test(r.from));
writeFileSync(join(migs, `${version}.json`), JSON.stringify(m12));
/* the skill's rename is in 1.2.0's file, whatever version this build is */
const m120 = JSON.parse(text(join(migs, '1.2.0.json')));
m120.renames = m120.renames.filter((r) => r.kind !== 'skill');
writeFileSync(join(migs, '1.2.0.json'), JSON.stringify(m120));
const c4 = ck(['--base', join(root, 'releases/1.1.0/api.json'), '--migrations', migs]);
expect(c4.status === 1 && /skill s4-orion is in the 1\.1\.0 API/.test(c4.stderr), 'the real 1.2.0 skill rename is required: dropping its entry fails');

/* a chain of renames (1.2.0 drop -> follow, then 1.3.0 and 2.1.0 follow -> emerge) holds only while a later link is there */
if (cmp(version, '2.1.0') >= 0) {
  const noFollow = (f) => { const m = JSON.parse(text(join(root, 'migrations', f))); return JSON.stringify({ ...m, renames: m.renames.filter((r) => r.from !== 'S4.transition.follow') }); };
  writeFileSync(join(migs, '1.2.0.json'), text(join(root, 'migrations/1.2.0.json')));
  writeFileSync(join(migs, '1.3.0.json'), noFollow('1.3.0.json')); writeFileSync(join(migs, '2.1.0.json'), noFollow('2.1.0.json'));
  const c5 = ck(['--base', join(root, 'releases/1.1.0/api.json'), '--migrations', migs]);
  expect(c5.status === 1 && /renames api S4\.transition\.drop to S4\.transition\.follow, which this build does not have/.test(c5.stderr), 'with no later rename of follow, 1.2.0\'s rename to follow points at a name that is gone');
  writeFileSync(join(migs, '1.3.0.json'), text(join(root, 'migrations/1.3.0.json')));
  const c6 = ck(['--base', join(root, 'releases/1.1.0/api.json'), '--migrations', migs]);
  expect(c6.status === 0, `with 1.3.0's the chain drop -> follow -> emerge passes (exit ${c6.status} ${c6.stderr.trim().split('\n')[0] || ''})`);
  writeFileSync(join(migs, '2.1.0.json'), text(join(root, 'migrations/2.1.0.json')));
}

/* ---------- 5. 2.2.0 removes the legacy token --s4-motion-pattern-unfold-start-scale (GitHub #33) ---------- */
if (cmp(version, '2.2.0') >= 0) {
  console.log('2.2.0 removes --s4-motion-pattern-unfold-start-scale');
  const tok = '--s4-motion-pattern-unfold-start-scale';
  const app5 = join(out, 'app-unfold');
  mkdirSync(app5);
  writeFileSync(join(app5, 'index.html'), '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="orion" content="2.1.0">\n<title>Menus</title>\n<link rel="stylesheet" href="app.css">\n</head>\n<body><main class="s4-content"><p>Hello</p></main></body>\n</html>\n');
  writeFileSync(join(app5, 'app.css'), `.quiet-menu {\n  scale: var(${tok});\n  translate: 0 calc(var(${tok}, 1) * 4px);\n}\n:root {\n  ${tok}: 0;\n}\n`);
  const R5 = JSON.parse(run([app5, '--no-check', '--json']).stdout || '{}');
  const rm = (R5.removals || []).find((r) => r.name === tok);
  expect(R5.from === '2.1.0' && rm && rm.version === '2.2.0' && rm.where.join() === 'app.css:6', `an app that declared the token is told where, the lines that read it are migrated (${rm ? rm.where.join(', ') || 'nowhere' : 'not listed'})`);
  /* decision 0136: a minor removes a name only when upgrade.mjs migrates it; the token's entry gives its old value, 0 */
  run([app5, '--no-check', '--write']);
  expect(text(join(app5, 'app.css')) === `.quiet-menu {\n  scale: 0;\n  translate: 0 calc(0 * 4px);\n}\n:root {\n  ${tok}: 0;\n}\n`, 'each var() that read it becomes its old value, 0, with or without a fallback; the declaration is left for the app (decision 0136)');
  expect(!text(join(root, 'tokens/tokens.css')).includes(tok) && !JSON.parse(text(join(root, 'components/api.json'))).tokens.includes(tok), 'the build no longer has it');
  /* pinned to 2.1.0's API: once 2.2.0 is released the default base is releases/2.2.0, which no longer has the token */
  const m22 = JSON.parse(text(join(root, 'migrations/2.2.0.json')));
  writeFileSync(join(migs, '2.2.0.json'), JSON.stringify({ ...m22, removals: m22.removals.filter((r) => r.name !== tok) }));
  const c7 = ck(['--base', join(root, 'releases/2.1.0/api.json'), '--migrations', migs]);
  expect(c7.status === 1 && c7.stderr.includes(`token ${tok} is in the 2.1.0 API but not in this build`), `dropping its 2.2.0 entry fails check-api (exit ${c7.status})`);
  writeFileSync(join(migs, '2.2.0.json'), text(join(root, 'migrations/2.2.0.json')));
  const c8 = ck(['--base', join(root, 'releases/2.1.0/api.json'), '--migrations', migs]);
  expect(c8.status === 0, `with it, check-api passes (exit ${c8.status} ${c8.stderr.trim().split('\n')[0] || ''})`);
}

/* ---------- 6. 2.2.0 moves rings, milestones, sliders, accordions, toolbars and rewards into the extras pack (GitHub #29) ---------- */
if (cmp(version, '2.2.0') >= 0) {
  console.log(`a lean 2.1.0 app whose own module script draws a ring and a slider, upgraded to ${version}`);
  const app6 = join(out, 'app-2.1-lean');
  const v21 = ['orion.core.min.css', 'orion.core.min.js', 'icons-app.js', 'icons-solar.js', 'inter-app.woff2', 'm3color.js'];
  const vendor = (dir, from) => { mkdirSync(join(dir, 'vendor')); for (const f of v21) cpSync(join(from, f), join(dir, 'vendor', f)); };
  cpSync(join(fx, 'app-2.1-lean'), app6, { recursive: true }); vendor(app6, join(root, 'releases/2.1.0'));
  const o6 = (f) => text(join(fx, 'app-2.1-lean', f));
  expect(!/s4-(ring|slider)\b/.test(o6('index.html')) && /s4-ring/.test(o6('draw.js')), 'the page\'s own markup names no ring or slider; the module its script imports draws them');
  const W6 = JSON.parse(run([app6, '--write', '--json']).stdout || '{}');
  expect(W6.from === '2.1.0' && W6.to === version, `upgrades 2.1.0 to ${version} (${W6.from} to ${W6.to})`);
  const html6 = o6('index.html').replace('content="2.1.0"', `content="${version}"`)
    .replace('<link rel="stylesheet" href="vendor/orion.core.min.css">', '<link rel="stylesheet" href="vendor/orion.core.min.css">\n<link rel="stylesheet" href="vendor/orion.extras.min.css">')
    .replace('<script src="vendor/orion.core.min.js"></script>', '<script src="vendor/orion.core.min.js"></script>\n<script src="vendor/orion.extras.min.js"></script>');
  expect(text(join(app6, 'index.html')) === html6, 'index.html: the extras pack linked after core (its stylesheet and its script), the stamp moved, nothing else');
  expect(['css', 'js'].every((x) => readFileSync(join(app6, `vendor/orion.extras.min.${x}`)).equals(readFileSync(join(root, `skill/orion/assets/orion.extras.min.${x}`)))), 'the pack\'s two files are copied beside the vendored core');
  expect(['app.js', 'draw.js', 'sw.js'].every((f) => text(join(app6, f)) === o6(f)), 'the app\'s scripts are untouched');
  expect((W6.packs || []).some((x) => /^index\.html: linked the extras pack \(.*\.s4-ring/.test(x)) && (W6.packs || []).some((x) => /^sw\.js: lists Orion's files .*orion\.extras\.min\.css/.test(x)), `the report says why the pack was linked and names the cache list to add it to (${(W6.packs || []).join(' | ')})`);
  const md6 = existsSync(join(app6, 'orion-upgrade.md')) ? text(join(app6, 'orion-upgrade.md')) : '';
  expect(/\[ \] \*\*Rings, milestones, sliders, accordions, toolbars and rewards are in the extras pack\*\* \(2\.2\.0, decision \[0122\][^\n]*Places: draw\.js:6,8/.test(md6), 'the review lists the extras pack item at the lines that draw them');
  if (W6.check && (/Playwright is not installed/.test(W6.check) || W6.checkStatus === 3)) console.log('  ! Playwright is not installed: the page checker and the drawing check are skipped');
  else {
    expect(/0 error\(s\)/.test(W6.check || '') && W6.checkStatus === 0, `the page checker is clean after the upgrade (${(W6.check || 'not run').split('\n')[0]})`);
    const pw = await import('playwright').catch(() => null);
    if (pw) {
      const { createServer } = await import('node:http');
      const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };
      const srv = createServer((req, res) => { const f = join(out, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!f.startsWith(out) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': MIME[f.slice(f.lastIndexOf('.'))] || 'application/octet-stream' }); res.end(readFileSync(f)); });
      await new Promise((r) => srv.listen(0, '127.0.0.1', r));
      const Q = await import(pathToFileURL(join(root, 'skill/orion/scripts/quiet.mjs')).href);
      const browser = await pw.chromium.launch();
      const drawn = async (dir) => {
        const tab = await browser.newPage(), errors = [];
        tab.on('pageerror', (e) => errors.push(e.message));
        await Q.arm(tab); await tab.goto(`http://127.0.0.1:${srv.address().port}/${relative(out, dir)}/index.html`); await Q.ready(tab);
        await Q.until(tab, () => !!document.querySelector('.s4-ring'));
        const got = await tab.evaluate(() => { const ring = document.querySelector('.s4-ring'), sl = document.querySelector('.s4-slider'); return { ringDrawn: !!(ring && ring.querySelector('svg')), ringRole: ring && ring.getAttribute('role'), sliderDrawn: !!(sl && sl.querySelector('.s4-slider-track')), ringWidth: ring ? Math.round(ring.getBoundingClientRect().width) : 0 }; });
        await tab.close();
        return { ...got, errors };
      };
      const after6 = await drawn(app6);
      expect(after6.ringDrawn && after6.ringRole === 'progressbar' && after6.sliderDrawn && after6.ringWidth > 0 && !after6.errors.length, `upgraded, the ring and the slider are drawn by the pack (${JSON.stringify(after6)})`);
      const stale6 = join(out, 'app-2.1-lean-not-upgraded');
      cpSync(join(fx, 'app-2.1-lean'), stale6, { recursive: true }); vendor(stale6, join(root, 'skill/orion/assets'));
      const before6 = await drawn(stale6);
      expect(!before6.ringDrawn && !before6.sliderDrawn, `not upgraded, today's core alone draws neither, so linking the pack is what keeps them working (${JSON.stringify(before6)})`);
      await browser.close(); srv.close();
    }
  }
  const again6 = JSON.parse(run([app6, '--no-check', '--json']).stdout || '{}');
  expect(again6.from === version && Object.keys(again6.files).length === 0 && !(again6.packs || []).some((x) => /linked/.test(x)), 'a second run finds nothing to do');
}

/* ---------- 6b. 3.0.0: one chart drawer, sparks of their own, code in its own pack (decision 0140) ---------- */
{
  console.log('a lean 2.3.0 app with charts, a spark and code, upgraded to 3.0.0');
  /* today's skill under the number 3.0.0, until the release gives it that number */
  const src3 = join(out, 'orion-3.0'), app3 = join(out, 'app-2.3-charts');
  cpSync(join(root, 'skill/orion'), src3, { recursive: true });
  for (const f of readdirSync(join(src3, 'assets')).filter((f) => /\.(css|js)$/.test(f))) { const p = join(src3, 'assets', f), t = text(p); if (t.slice(0, 200).includes(version)) writeFileSync(p, t.slice(0, 200).replace(version, '3.0.0') + t.slice(200)); }
  const page = (links, v, body) => `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="orion" content="${v}">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Books</title>\n${links.map((p) => `<link rel="stylesheet" href="vendor/orion.${p}.min.css">`).join('\n')}\n</head>\n<body>\n<main class="s4-content" id="m">\n${body}\n</main>\n${links.map((p) => `<script src="vendor/orion.${p}.min.js"></script>`).join('\n')}\n<script src="app.js"></script>\n</body>\n</html>\n`;
  const old = `<h1>Books</h1>
<p class="tile" data-chart="mine">Spending is lower.</p>
<figure class="s4-chart" data-chart data-type="column" data-labels="Jul,Aug" data-values="820,640"><figcaption class="s4-chart-title">Spending</figcaption></figure>
<figure class="s4-chart" data-chart data-type="spark" data-values="1,2,4" aria-label="Orders"></figure>
<div class="s4-code" data-lang="js" data-name="a.js"><pre><code>let a = 1;</code></pre></div>`;
  const js = `document.getElementById('m').insertAdjacentHTML('beforeend', '<figure class="s4-chart bk" data-type="spark" data-chart data-values="' + [3, 5].join() + '"></figure>');\n`;
  mkdirSync(join(app3, 'vendor'), { recursive: true });
  for (const f of ['orion.core', 'orion.data', 'orion.charts'].flatMap((n) => [`${n}.min.css`, `${n}.min.js`])) cpSync(join(root, 'releases/2.3.0', f), join(app3, 'vendor', f));
  writeFileSync(join(app3, 'index.html'), page(['core', 'data', 'charts'], '2.3.0', old)); writeFileSync(join(app3, 'app.js'), js); writeFileSync(join(app3, 'app.css'), '.bk { color: red; }\n.s4-window-controls { --_inset: 2px; }\n');
  /* squeezed code on one long line, as a PDF reader or a mock's data comes: it took minutes (round 153) */
  writeFileSync(join(app3, 'long.js'), 'a.filter(b(c)).d(e),'.repeat(20000) + 't.setRows(r);t.el.querySelector("tr")');
  /* a row read on the line after the call, or after a call that ends lines further down; and what is not one: a now() between, an array's own filter,
     a row read long after (round 152, decision 0144) */
  writeFileSync(join(app3, 'after.js'), ['t.setRows(rows);', 'const tr = t.el.querySelector("tbody tr");', '', 'S4.table(box).sort("date");', '', 'box.tBodies[0].focus();', '', 't.setRows([', '  { id: 1 },', '  { id: 2 }', ']);', 'use(t.table.rows[1]);',
    '', 't.group("month");', 't.now();', 'use(t.table.rows[1]);', '', 'const some = list.filter(Boolean);', 'use(t.table.rows[1]);', '', 'list.sort(by).forEach(f);', 'use(t.table.rows[1]);', '', 't.search("x");', 'a();', 'b();', 'use(t.table.rows[1]);'].join('\n'));
  writeFileSync(join(app3, 'long2.js'), 'a.filter(b(c)).d(e);t.sort(x);'.repeat(14000) + 't.setRows(r);\nt.el.querySelector("tr")'); const t0 = Date.now();
  const W = JSON.parse(run([app3, '--source', src3, '--write', '--no-check', '--json']).stdout || '{}');
  const long = (W.judgment || []).find((j) => j.id === '3.0.0-table-draws-once');
  expect(Date.now() - t0 < 20000 && !!long && ['long.js:1', 'long2.js:2'].every((w) => long.where.includes(w)), `lines of 400,000 characters are searched to their end, in seconds (${Date.now() - t0} ms, ${long && long.where.join(' ')})`);
  expect(!!long && long.where.includes('after.js:2,6,12'), `a row read on the lines after setRows, sort and a setRows of several lines is found, and nothing else is (${long && long.where.find((w) => /after/.test(w))})`);
  expect(W.from === '2.3.0' && W.to === '3.0.0', `upgrades 2.3.0 to 3.0.0 (${W.from} to ${W.to})`);
  const body = old.replace(/ data-chart data-type="column"/, ' data-type="column"').replace('class="s4-chart" data-chart data-type="spark"', 'class="s4-spark"'), got = text(join(app3, 'index.html'));
  expect(got.includes(body), 'data-chart leaves each chart (an app\'s own data-chart stays), and a spark becomes .s4-spark with its values and its name');
  expect(text(join(app3, 'app.js')) === js.replace('class="s4-chart bk" data-type="spark" data-chart', 'class="s4-spark bk"'), `so does the spark a script writes (${text(join(app3, 'app.js')).slice(50, 150)})`);
  const linked = [...got.matchAll(/orion\.([a-z]+)\.min\.js/g)].map((m) => m[1]);
  expect(['core', 'charts', 'code', 'spark'].every((p) => linked.includes(p) && existsSync(join(app3, `vendor/orion.${p}.min.css`))), `the code and spark packs are linked and copied beside the rest (${linked.join(', ')})`);
  expect((W.packs || []).some((x) => /links the data pack but uses nothing from it now/.test(x)), 'the report says the data pack has nothing left to do here');
  const md = existsSync(join(app3, 'orion-upgrade.md')) ? text(join(app3, 'orion-upgrade.md')) : '';
  expect(/Charts: missing values, dates and more than six series/.test(md) && /One chart, drawn by the charts pack/.test(md), 'the review says what to look at');
  const priv = (W.judgment || []).find((j) => j.id === '3.0.0-private-names');
  expect(!!priv && priv.where.join() === 'app.css:2', `an app rule on one of Orion's internal names, shortened in the .min.css files, is pointed at (${priv && priv.where})`, priv);
  const again = JSON.parse(run([app3, '--source', src3, '--no-check', '--json']).stdout || '{}');
  expect(again.from === '3.0.0' && Object.keys(again.files).length === 0, 'a second run finds nothing to do');
}

/* ---------- 7. --init on a new app made from the skill (round 125, GitHub #26: it threw before writing anything) ---------- */
{
  console.log('--init on a new lean app with the skill\'s files beside it');
  const app6 = join(out, 'app-init');
  cpSync(join(root, 'skill/orion/assets'), app6, { recursive: true });
  cpSync(join(root, 'skill/orion/templates/chat.html'), join(app6, 'index.html'));
  const r6 = run([app6, '--init']);
  const j6 = existsSync(join(app6, 'orion.json')) ? JSON.parse(text(join(app6, 'orion.json'))) : null;
  expect(r6.status === 0 && j6 && j6.orion === version, `it writes orion.json (exit ${r6.status}${r6.stderr ? ': ' + r6.stderr.trim().split('\n').slice(-1)[0] : ''})`);
  expect(j6 && ['orion.core.min.css', 'inter-app.woff2'].every((f) => j6.load.files.includes(f)), `it lists the vendored files, inter-app.woff2 too (${j6 ? j6.load.files.length : 0} files)`);
}

/* ---------- 8. 3.0's wrappers written into the markup (round 148, decision 0138) ---------- */
{
  console.log('a 2.3.0 app upgraded to 3.0.0: what Orion used to put around its markup is in the markup');
  const app8 = join(out, 'app-wraps'); mkdirSync(app8);
  const page = (t, tab, sl, tg) => `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="orion" content="VERSION">\n<title>Wraps</title>\n<link rel="stylesheet" href="orion.css">\n</head>\n<body>\n<main>\n${t}\n<div class="s4-tabs" role="tablist"><button class="s4-tab" role="tab" aria-selected="true">${tab}</button></div>\n<div class="s4-slider" data-value="heading">${sl}<input type="range" id="v"></div>\n<div class="s4-tag-input">${tg}</div>\n</main>\n<script src="orion.js"></script>\n<script src="app.js"></script>\n</body>\n</html>\n`;
  const table = '<table class="s4-table"><tr><td>One</td></tr></table>', lab = '<label for="v">Volume</label><output>4</output>', inp = '<input type="text" aria-label="Tags">';
  writeFileSync(join(app8, 'index.html'), page(table, 'Bills', lab, inp).replace('VERSION', '2.3.0'));
  const app = `el.innerHTML = '<table class="s4-table">' + rows + '</table>';\nif (el.dataset.s4Drawn) strip(el, 'data-s4drawn');\ninput.value = 4; input.dispatchEvent(new Event('input'));\n`;
  writeFileSync(join(app8, 'app.js'), app);
  const args = [app8, '--source', join(fx, 'orion-3'), '--migrations', join(root, 'migrations'), '--no-check', '--json'];
  const r8 = run([...args, '--write']), R8 = JSON.parse(r8.stdout || '{}'), got = text(join(app8, 'index.html'));
  const want8 = page(`<div class="s4-table-wrap">${table}</div>`, '<span class="s4-tab-label">Bills</span>', `<div class="s4-slider-head">${lab}</div>`, `<div class="s4-tag-input-row">${inp}</div>`).replace('VERSION', '3.0.0');
  expect(r8.status === 0 && got === want8, `the four wrappers are written and nothing else changes (exit ${r8.status}${got === want8 ? '' : `\n${got}`})`);
  expect(text(join(app8, 'app.js')) === app, 'a script that makes markup is left as it is');
  const at = (id) => ((R8.judgment || []).find((j) => j.id === `3.0.0-${id}`) || { where: [] }).where.map(String).join();
  expect(at('wrappers-in-markup') === 'app.js:1' && /app\.js:2/.test(at('no-setup-marks')) && /app\.js:3/.test(at('values-followed')), `and the report names its lines (${at('wrappers-in-markup')}; ${at('no-setup-marks')}; ${at('values-followed')})`);
  const again8 = JSON.parse(run(args).stdout || '{}');
  expect(Object.keys(again8.files || { x: 1 }).length === 0, 'a second run finds nothing to write');
}

/* ---------- 9. one event for every control (round 158, decision 0151) ---------- */
{
  console.log('a 2.3.0 app upgraded to 3.0.0: listeners the app\'s own words are sure of say s4-change and value, every other one is named');
  const app9 = join(out, 'app-events'); mkdirSync(app9);
  const page9 = (e, n) => `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="orion" content="VERSION"><title>Events</title></head><body>\n<button class="s4-icon-button" id="fav" data-toggle aria-label="Favorite"></button><div class="s4-month" id="cal"></div><div class="s4-upload" id="drop"></div><div class="s4-swatches" id="sw"></div>\n<div class="s4-toolbar" id="bar"></div><dialog class="s4-dialog" id="ask"></dialog><div class="uploader" id="mine"></div><details id="more"></details>\n<script>document.getElementById('fav').addEventListener('${e}', (e) => { save(e.detail.${n}); });</script></body></html>\n`;
  const rows = [   /* before, after ('' = left as it is), and the lines of it the report names */
    [`const $ = (id) => document.getElementById(id), month = $('cal');`, ''],
    [`$('fav').addEventListener("s4-toggle", function (e) { fav = e.detail.pressed; draw(')'); });`, `$('fav').addEventListener("s4-change", function (e) { fav = e.detail.value; draw(')'); });`],
    [`month.addEventListener('s4-select', (e) => { if (e.detail.date) day(e.detail.date, e.detail.marks); });`, `month.addEventListener('s4-change', (e) => { if (e.detail.value) day(e.detail.value, e.detail.marks); });`],
    [`$('drop').addEventListener('s4-change', ({ detail }) => send(detail.files));`, `$('drop').addEventListener('s4-change', ({ detail }) => send(detail.value));`],
    [`$('fav').addEventListener('s4-toggle', ({ detail: { pressed } }) => {\n  go(pressed);\n});`, `$('fav').addEventListener('s4-change', ({ detail: { value: pressed } }) => {\n  go(pressed);\n});`],
    [`$('sw').addEventListener('s4-change', (e) => {\n  // it's the color, don't lose it\n  const { seed } = e.detail;\n  paint(seed);\n});`, `$('sw').addEventListener('s4-change', (e) => {\n  // it's the color, don't lose it\n  const { value: seed } = e.detail;\n  paint(seed);\n});`],
    /* the app's own data has the same names */
    [`$('table').addEventListener('s4-select', (e) => bill(byId[e.detail.row.dataset.id].detail.date));`, ''], [`$('drop').addEventListener('s4-change', (e) => send(bill.detail.files, e.detail.files));`, `$('drop').addEventListener('s4-change', (e) => send(bill.detail.files, e.detail.value));`],
    [`$('fav').addEventListener('s4-toggle', () => { knob.addEventListener('turn', (k) => save(k.detail.pressed)); });`, `$('fav').addEventListener('s4-change', () => { knob.addEventListener('turn', (k) => save(k.detail.pressed)); });`],
    [`$('fav').addEventListener('s4-toggle', (e) => { save(e.detail.pressed); knob.addEventListener('turn', (e) => save(e.detail.pressed)); });`, '', [0]],
    /* not on the control itself, or nobody can tell */
    [`document.addEventListener('s4-toggle', (e) => go(e.detail.pressed));`, '', [0]], [`$('bar').addEventListener('s4-toggle', (e) => { n += e.detail.pressed; });`, '', [0]], [`$('ask').addEventListener('s4-change', (e) => { hue = e.detail.seed; });`, '', [0]],
    [`$('mine').addEventListener('s4-change', (e) => send(e.detail.files));`, '', [0]], [`other.addEventListener('s4-toggle', (e) => go(e.detail.pressed));`, '', [0]],
    [`$('bar').addEventListener('s4-toggle', (e) => {\n  const id = e.target.id;\n  go(id, e.detail.pressed);\n});`, '', [0]], [`$('bar').addEventListener(\n  's4-toggle',\n  (e) => go(e.detail.pressed));`, '', [1]],
    /* handlers by name, and the name in other places */
    [`function onFav(e) {\n  save(e.detail.pressed);   // the person's own\n}\n$('fav').addEventListener('s4-toggle', onFav);\n$('fav').removeEventListener('s4-toggle', onFav);`, '', [3, 4]], [`const EV = 's4-toggle'; $('fav').addEventListener(EV, onFav);`, '', [0]],
    /* other events of the same name */
    [`$('more').addEventListener('s4-toggle', (e) => wide(e.detail.open));`, ''], [`menu.addEventListener('s4-select', (e) => run(e.detail.value));`, ''], [`const pressed = x.detail.pressed;`, '']];
  const js = rows.map((r) => r[0]).join('\n') + '\n', want = rows.map((r) => r[1] || r[0]).join('\n') + '\n'; let line = 1; const named = rows.flatMap((r) => { const at = line; line += r[0].split('\n').length; return (r[2] || []).map((k) => at + k); });
  writeFileSync(join(app9, 'index.html'), page9('s4-toggle', 'pressed').replace('VERSION', '2.3.0')); writeFileSync(join(app9, 'app.js'), js);
  const args = [app9, '--source', join(fx, 'orion-3'), '--migrations', join(root, 'migrations'), '--no-check', '--json'], r9 = run([...args, '--write']), R9 = JSON.parse(r9.stdout || '{}'), got = text(join(app9, 'app.js')), moved = rows.filter((r) => r[1]).length;
  expect(r9.status === 0 && got === want, `${moved} listeners are moved, what is the app's own stays (exit ${r9.status}${got === want ? '' : `\n${got}`})`);
  expect(text(join(app9, 'index.html')) === page9('s4-change', 'value').replace('VERSION', '3.0.0'), 'one in the page too');
  const where = ((R9.judgment || []).find((j) => j.id === '3.0.0-one-change-event') || { where: [] }).where.join('; '); expect(where === `app.js:${named.join(',')}`, `the report names every one it left, and no other (${where}; expected ${named.join(',')})`);
  const sent = join(out, 'app-events-sent'); mkdirSync(sent); writeFileSync(join(sent, 'index.html'), page9('s4-toggle', 'pressed').replace('VERSION', '2.3.0')); writeFileSync(join(sent, 'knob.js'), `knob.dispatchEvent(new CustomEvent('s4-toggle', { detail: { pressed: true } }));\n`);
  const s9 = JSON.parse(run([sent, ...args.slice(1), '--write']).stdout || '{}'), at9 = ((s9.judgment || []).find((j) => j.id === '3.0.0-one-change-event') || { where: [] }).where.join('; ');
  expect(text(join(sent, 'index.html')) === page9('s4-toggle', 'pressed').replace('VERSION', '3.0.0') && /index\.html:5/.test(at9) && /knob\.js:1/.test(at9), `an app that sends the event itself keeps its listeners, and they are named (${at9})`);
  expect(Object.keys(JSON.parse(run(args).stdout || '{}').files || { x: 1 }).length === 0, 'a second run finds nothing to write');
}

console.log(fails.length ? `\n${fails.length} upgrade proof(s) failed.` : '\nAll upgrade proofs hold.');
process.exit(fails.length ? 1 : 0);
