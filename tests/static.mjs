#!/usr/bin/env node
/* The skill's scripts without a browser (round 138, GitHub #40: five sessions built apps with only the skill, in sandboxes
   with no Chromium, and the page checker gave them a stack trace and no findings). Node only; runs anywhere.
   1. check.mjs --static runs every check that needs no browser and reports it: known-bad tests/fixtures/bad-static.html
      (a hex color, an invented token, a direct clipboard call, an unknown class and icon read from the markup, a date field
      on the lean core without the inputs pack) fails with each message and exit 1; the known-good ok-lean-reading.html and
      ok-lean-packs.html pass with exit 0.
      What a page's scripts write is read too where the source leaves no doubt (bad-static-script.html), and a panel that closes before
      its form is checked is warned about (bad-panel-form.html; both round 159).
   2. With no browser here (no Playwright, or no Chromium it can start) check.mjs without --static prints the same static
      results, then one line naming the browser checks it skipped and what they need (no download is suggested), and exits
      1 on errors or 3 when the static half is clean. With a browser here it runs the browser pass instead (exit 0 or 1, the
      screenshots line). S4_EXPECT_NO_BROWSER=1 (CI's no-browser job) fails the test if a Chromium can be started.
   3. packs.mjs: data-icons (a week's icons, a switch's check) is not an icon set switch; an app's own data-today or
      data-stack or data-chart needs no pack; names in HTML, CSS and JavaScript comments count for nothing (a regular expression with
      quotes and slashes in it does not hide the code after it); <input type="date"> in a text field needs the inputs pack;
      packs come in the documented order (data before charts, commands before desktop); a website on the site bundle that
      uses a part the bundle lacks is told sites.md's answer (the full bundle) and the command exits 1.
      A language file needs the words pack and runs after it (round 156; known-bad tests/fixtures/bad-words-pack.html).
   4. upgrade.mjs --init records a named accent (seed: 'mono') given in the app's own script, or the brand file's seed; a
      website records "site", and pages on different bundles "mixed" with each page's bundle; the dry run lists an override
      whose issue is a note ("LOG.md item 14") or missing as not filed yet, never as issue 14, an "Orion issue:" comment with
      no number too, and reads "#12", 12 and Orion's issue URL as issue 12.
   5. the skill alone: its characters.mjs and brand.mjs run from a copy of the skill with nothing of the repo beside it.
   6. every script started wrongly (a file that is not there, a word it doesn't know, a value it can't use) says so in one line and exit 2;
      started through a link to the skill it works.
   Usage: node tests/static.mjs */
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, rmSync, copyFileSync, cpSync, symlinkSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { passwordAudit, markupAudit } from '../skill/orion/scripts/markup.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const scripts = join(root, 'skill/orion/scripts'), assets = join(root, 'skill/orion/assets'), fx = join(root, 'tests/fixtures');
const out = join(root, 'tests/out/static');
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const fails = [];
const expect = (ok, what) => { if (!ok) fails.push(what); console.log(`  ${ok ? '✓' : '✗'} ${what}`); };
const node = (args, opts = {}) => spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 300000, ...opts });
const check = (args) => node([join(scripts, 'check.mjs'), ...args, '--out', join(out, 'shots')]);

/* can a browser start here? (the checker's own way of finding one: browser.mjs) */
const { loadPlaywright, launchChromium } = await import(pathToFileURL(join(scripts, 'browser.mjs')).href);
let browserHere = false, why = 'Playwright is not installed';
{
  const pw = await loadPlaywright();
  if (pw) { try { const b = await launchChromium(pw.chromium); await b.close(); browserHere = true; why = 'a Chromium started'; } catch (e) { why = 'Playwright is installed but no Chromium starts (' + String(e.message).split('\n')[0].slice(0, 100) + ')'; } }
}
console.log(`browser here: ${browserHere ? 'yes' : 'no'} (${why})`);
if (process.env.S4_EXPECT_NO_BROWSER === '1') expect(!browserHere, 'this run has no browser, as the job means it to (S4_EXPECT_NO_BROWSER=1)');

const BAD = [
  [/✗ <style> #1: \.bs-note → color: #ff0000 \(use a --md-sys-color-\* role\)/, 'a hex color in the app\'s CSS'],
  [/✗ <style> #1: var\(--s4-made-up-gap\) is a token Orion does not define/, 'an invented token'],
  [/✗ <script> #1: calls clipboard\.writeText directly/, 'a direct clipboard call'],
  [/✗ unknown class \.s4-card-content on <div class="s4-card-content">: nothing in Orion or the page defines it/, 'an unknown class, read from the markup'],
  [/✗ unknown icon "chek" on <span class="s4-icon">: icons-app\.js and icons-solar\.js beside it have no icon of that name/, 'an unknown icon, read from the markup'],
  [/✗ lean bundle: the page uses <input type="date"> in a text field \(the date picker\) but does not link orion\.inputs\.min\.css/, 'a date field on the lean core without the inputs pack'],
];
const noDownload = (t) => !/npx playwright install|playwright install|Looks like Playwright|at launchChromium|triggerUncaughtException/.test(t);

/* ---------- 1. --static ---------- */
console.log('check.mjs --static: the checks that need no browser');
{
  const r = check([join(fx, 'bad-static.html'), '--static']);
  for (const [re, what] of BAD) expect(re.test(r.stdout), `bad-static.html: ${what} (exit ${r.status})`);
  expect(r.status === 1, `bad-static.html: errors exit 1 (exit ${r.status})`);
  expect(/^Static checks only \(--static\)\. Skipped: contrast as rendered/m.test(r.stdout) && noDownload(r.stdout + r.stderr), 'it says which browser checks were skipped, and suggests no download');
  { const l = check([join(fx, 'bad-lang-dir.html'), '--static']); expect(l.status === 1 && /the page is lang="ar" but stands left to right/.test(l.stdout), `bad-lang-dir.html: an Arabic page with no dir="rtl", read from the markup (decision 0150; exit ${l.status})`); }
  for (const f of ['ok-language.html', 'ok-lang-script.html', 'ok-lean-reading.html', 'ok-lean-packs.html']) {
    const g = check([join(fx, f), '--static']);
    expect(g.status === 0 && /✓ no problems found/.test(g.stdout), `${f}: clean, exit 0 (exit ${g.status}${g.status ? ': ' + g.stdout.split('\n').filter((l) => /^\s+[✗!]/.test(l)).slice(0, 3).join(' | ') : ''})`);
  }
  const d = check([join(fx, 'bad-lean-date.html'), '--static']);
  expect(d.status === 1 && /lean bundle: the page uses <input type="date">/.test(d.stdout), `bad-lean-date.html: the date field without the inputs pack fails (exit ${d.status})`);
}

{
  /* what the page's own scripts write (round 159): every name that is certain, and none that is not */
  const r = check([join(fx, 'bad-static-script.html'), '--static']), said = [...r.stdout.matchAll(/unknown (?:class \.|icon ")([\w-]+)"?, written by <script> #1, line \d+/g)].map((m) => m[1]).sort();
  const want = ['bad-dataset', 'bad-helper', 'bad-set', 's4-bad-added', 's4-bad-choice', 's4-bad-joined', 's4-bad-late', 's4-bad-template'];
  expect(r.status === 1 && said.join() === want.join(), `bad-static-script.html: ${want.length} class and icon names read from the script, none guessed (${said.join(', ')}; exit ${r.status})`);
  expect(!/maybe/.test(r.stdout), 'a name put together from parts, taken from data, changed afterwards, in a comment, a regular expression or a selector is left alone');
  /* and what Orion's own pages write from their scripts is clean */
  const pages = ['templates', 'demo', ...readdirSync(join(root, 'components')).map((d) => 'components/' + d)].filter((d) => statSync(join(root, d)).isDirectory()).flatMap((d) => readdirSync(join(root, d)).filter((f) => f.endsWith('.html')).map((f) => join(d, f)));
  const wrong = pages.flatMap((f) => markupAudit(join(root, f), readFileSync(join(root, f), 'utf8')).filter((x) => /, written by /.test(x.text)).map((x) => `${f}: ${x.text.slice(0, 90)}`));
  expect(!wrong.length, `${pages.length} templates and reference pages write no name Orion does not have${wrong.length ? ' (' + wrong.slice(0, 3).join(' | ') + ')' : ''}`);
}
{
  const r = check([join(fx, 'bad-panel-form.html'), '--static']), w = r.stdout.split('\n').filter((l) => /never checked/.test(l));
  expect(w.length === 2 && /Save Loose/.test(w[0]) && /Save Wrapped/.test(w[1]), `bad-panel-form.html: a panel that closes before its form is checked is warned about, the two right ones are not (${w.length})`);
}

{
  const r = check([join(fx, 'bad-password-get.html'), '--static']);
  expect(r.status === 1 && /the password field "Password" is in a form that is not method="post"/.test(r.stdout) && !/Posted Password/.test(r.stdout), `bad-password-get.html: a password that would land in the address fails, the posted one does not (decision 0148; exit ${r.status})`);
  /* and no page people start from or look at does it */
  const pages = ['templates', 'demo', ...readdirSync(join(root, 'examples')).map((d) => 'examples/' + d), ...readdirSync(join(root, 'components')).map((d) => 'components/' + d)].filter((d) => statSync(join(root, d)).isDirectory()).flatMap((d) => readdirSync(join(root, d)).filter((f) => f.endsWith('.html')).map((f) => d + '/' + f));
  const leaks = pages.filter((f) => passwordAudit(readFileSync(join(root, f), 'utf8')).length);
  expect(pages.length > 100 && !leaks.length, `${pages.length} templates, examples and reference pages: no password in an address${leaks.length ? ' (' + leaks.join(', ') + ')' : ''}`);
}

/* ---------- 2. without --static ---------- */
console.log(`check.mjs without --static, ${browserHere ? 'with' : 'with no'} browser here`);
{
  const r = check([join(fx, 'bad-static.html')]), g = check([join(fx, 'ok-lean-reading.html')]);
  if (!browserHere) {
    for (const [re, what] of BAD) expect(re.test(r.stdout), `bad-static.html: ${what}, reported before the browser line`);
    const line = r.stdout.split('\n').find((l) => /^Browser checks not run: /.test(l)) || '';
    console.log(`    the line: ${line.slice(0, 400)}${line.length > 400 ? ' …' : ''}`);
    expect(/^Browser checks not run: (Playwright is not installed|no Chromium could be started)/.test(line) && /Skipped: contrast as rendered[^\n]*the two screenshots/.test(line) && /--chromium=<path>/.test(line), 'one line says why, names the skipped browser checks and how to run them');
    expect(noDownload(r.stdout + r.stderr) && !r.stderr.trim(), `no stack trace and no download suggested (stderr: ${r.stderr.trim().slice(0, 120) || 'empty'})`);
    expect(r.status === 1, `errors in the static half still exit 1 (exit ${r.status})`);
    expect(g.status === 3 && /✓ no problems found/.test(g.stdout) && /^Browser checks not run: /m.test(g.stdout), `a clean static half with the browser checks not run exits 3, not 0 (exit ${g.status})`);
  } else {
    expect(!/Browser checks not run/.test(r.stdout + g.stdout) && /screenshots: /.test(g.stdout) && [0, 1].includes(g.status), `the browser pass runs (exit ${g.status}, screenshots line ${/screenshots: /.test(g.stdout) ? 'printed' : 'missing'})`);
    for (const [re, what] of BAD.filter(([, w]) => !/read from the markup/.test(w))) expect(re.test(r.stdout), `bad-static.html: ${what}, with the browser pass too`);
  }
}

/* ---------- 3. packs.mjs ---------- */
console.log('packs.mjs reads what a page uses');
{
  const lib = await import(pathToFileURL(join(scripts, 'packs.mjs')).href);
  const index = JSON.parse(readFileSync(join(assets, 'packs.json'), 'utf8'));
  const need = (src) => lib.needsOf(src, index).packs.join(',');
  expect(!lib.iconsOf('<div class="s4-month" data-week data-icons=\'{"2026-12-21":"check"}\'></div><script src="icons-app.js"></script>').problem, 'data-icons on a week strip is not an icon set switch: icons-app.js is right');
  expect(!lib.iconsOf('<label class="s4-switch" data-icons>On<input type="checkbox" role="switch"></label><script src="icons-app.js"></script>').problem, 'data-icons on a switch is not an icon set switch');
  expect(/never switches sets/.test(lib.iconsOf('<label class="s4-switch" data-icons></label><script src="icons.js"></script>').problem || ''), 'a page that only has data-icons and loads icons.js is still told to load icons-app.js');
  expect(lib.iconsOf('<script src="icons.js"></script><script>S4.icon.use("phosphor-duotone")</script>').problem === null, 'S4.icon.use still counts as switching sets');
  expect(need('<button class="ol-day" data-today>24</button>') === '', 'an app\'s own data-today needs no pack');
  expect(need('<div class="s4-month" data-today="2026-12-23"></div>') === 'data', 'data-today on .s4-month needs the data pack');
  expect(need('<p class="ol-tile" data-chart="mine"></p>') === '', 'an app\'s own data-chart needs no pack');
  expect(need('<div class="s4-chart" data-type="column"></div>') === 'charts', 'a chart needs the charts pack alone (decision 0140)');
  expect(need('<span class="s4-spark" data-values="1,2"></span>') === 'spark', 'a spark needs its own small pack, not the charts pack (decision 0140)');
  expect(need('<table class="s4-table"></table><div class="s4-selection-bar"></div>') === 'data', 'a table with a selection bar needs data alone: the bar is in both packs that show one (decision 0140)');
  expect(need('<div class="s4-code" data-lang="js"></div>') === 'code', 'code needs the code pack, not data (decision 0140)');
  expect(need('<html lang="de"><script src="orion.words.min.js"></script><script src="orion.words.de.min.js"></script>') === 'words', 'a language file needs the words pack, with no word of the app\'s own (decision 0150)');
  expect(need('<html lang="de"><script src="orion.words.min.js"></script>') === '', 'the words pack alone, with nothing said through it, is not used');
  expect(need('<style>/* .s4-rating */ .x{}</style>') === '', 'a class in a CSS comment counts for nothing');
  expect(need('<!-- <div class="s4-rating"></div> -->') === '', 'a class in an HTML comment counts for nothing');
  expect(need('<script>// s4-rating data-copy S4.table\n/* s4-board */ var a = 1;</script>') === '', 'names in JavaScript line and block comments count for nothing');
  expect(need(lib.script('// S4.palette\nvar x = "s4-rating";')) === 'inputs', 'an app\'s script file read as a script: its comment is skipped, its string counts');
  expect(need('<script>var u = "http://x.test/a"; el.innerHTML = \'<span class="s4-rating"></span>\';</script>') === 'inputs', 'a // inside a string is not a comment (the code after it still counts)');
  expect(need('<script>var re = /[\'"]\\/\\//; el.className = "s4-rating"; // s4-board</script>') === 'inputs', 'a regular expression with quotes and slashes does not hide the code after it');
  expect(need('<div class="s4-text-field"><label for="d">Due</label><input id="d" type="date"></div>') === 'inputs', '<input type="date"> in a text field needs the inputs pack');
  expect(need('<input type="date">') === '' && need('<input type="datetime-local" class="s4-text-field">') === '', 'a bare date input (not upgraded) and datetime-local do not');
  expect(need('<nav class="s4-menubar"></nav><script>S4.commands.register([])</script>') === 'commands,desktop', 'commands comes before desktop (packs.json order, as setup.md lists them)');
  /* another language (round 156, decision 0150) */
  const tag = (...files) => files.map((f) => (f.startsWith('defer ') ? `<script src="${f.slice(6)}" defer></script>` : f.startsWith('async ') ? `<script async src="${f.slice(6)}"></script>` : `<script src="${f}?v=1"></script>`)).join('\n'), words = (...files) => lib.wordsProblems(tag(...files));
  expect(need(tag('orion.words.de.min.js')) === 'words' && need('<script>S4.words({ Copied: "Done" })</script>') === 'words' && need('<script>load("orion.words." + lang + ".min.js")</script>') === 'words', 'a language file, S4.words and a script that loads a language file each need the words pack');
  expect(need(tag('orion.core.min.js', 'orion.words.min.js')) === '' && need('<!-- orion.words.de.min.js -->') === '', 'the pack itself, and a language file in a comment, need nothing');
  expect(!words('orion.core.min.js', 'orion.words.min.js', 'orion.words.de.min.js').length && !words('orion.min.js', 'orion.words.pt-BR.min.js').length && !words('orion.js', 'orion.words.de.min.js').length && !words('defer orion.site.min.js', 'defer orion.words.min.js', 'defer orion.words.fr.min.js').length, 'a language file after the words pack, or after the full bundle, is right');
  expect(/loads orion\.words\.de\.min\.js without orion\.words\.min\.js/.test(words('orion.core.min.js', 'orion.words.de.min.js').join()) && /without orion\.words\.min\.js/.test(words('defer orion.site.min.js', 'defer orion.words.de.min.js').join()), 'a language file without the pack is reported, on the lean core and on a site');
  expect(/runs orion\.words\.de\.min\.js before orion\.words\.min\.js/.test(words('orion.core.min.js', 'orion.words.de.min.js', 'orion.words.min.js').join()) && /before orion\.min\.js/.test(words('orion.words.de.min.js', 'orion.min.js').join()), 'and one before the pack or before the full bundle');
  expect(words('defer orion.words.min.js', 'orion.words.de.min.js').length === 1 && words('orion.words.min.js', 'async orion.words.de.min.js').length === 1, 'written after it, but run before it (the pack has defer, or the file is async)');
  expect(/calls S4\.words without/.test(lib.wordsProblems(tag('orion.site.min.js') + '<script>S4.words({ Menu: "Karte" })</script>').join()) && !lib.wordsProblems('<script>S4.words = f; S4.words({})</script>').length, 'S4.words on a page without the pack is reported; not on a page with Orion written into it');
  { const b = check([join(fx, 'bad-words-pack.html'), '--static']), c = node([join(scripts, 'packs.mjs'), join(fx, 'bad-words-pack.html')]);
    expect(b.status === 1 && /words: the page runs orion\.words\.de\.min\.js before orion\.words\.min\.js/.test(b.stdout), `bad-words-pack.html: the page checker says so (exit ${b.status})`);
    expect(c.status === 1 && /^WORDS: the page runs orion\.words\.de\.min\.js before/m.test(c.stderr) && /needs: core \+ words/.test(c.stdout), `and so does packs.mjs (exit ${c.status})`); }
  const p = node([join(scripts, 'packs.mjs'), join(fx, 'ok-lean-packs.html')]);
  expect(p.status === 0 && /orion\.data\.min\.css[^\n]*\n[^\n]*orion\.inputs\.min\.css/.test(p.stdout) && !/unused packs/.test(p.stdout), `ok-lean-packs.html: data then inputs, nothing unused (exit ${p.status})`);
  const q = node([join(scripts, 'packs.mjs'), join(fx, 'ok-lean-reading.html')]);
  expect(q.status === 0 && /^needs: core$/m.test(q.stdout), `ok-lean-reading.html: the core alone (exit ${q.status}: ${q.stdout.split('\n').find((l) => /^needs/.test(l))})`);
  const s = node([join(scripts, 'packs.mjs'), join(fx, 'bad-site-gap.html')]);
  expect(s.status === 1 && /it uses \.s4-rating, which the site bundle lacks: load orion\.min\.css and orion\.min\.js instead/.test(s.stdout) && !/<link rel="stylesheet" href="orion\.[a-z]+\.min\.css"> <script/.test(s.stdout), `bad-site-gap.html: sites.md's answer (the full bundle), no lean link tags, exit 1 (exit ${s.status})`);
  const t = node([join(scripts, 'packs.mjs'), join(root, 'templates/blog.html'), '--assets', join(root, 'components')]);
  expect(t.status === 0 && /the site bundle holds everything this page uses/.test(t.stdout), `templates/blog.html: the site bundle holds everything (exit ${t.status})`);
}

/* ---------- 4. upgrade.mjs --init and the overrides ---------- */
console.log('upgrade.mjs --init records the seed, the bundle and the overrides');
{
  const up = (dir, ...a) => node([join(scripts, 'upgrade.mjs'), dir, ...a]);
  const app = (name, files) => { const d = join(out, name); mkdirSync(d, { recursive: true }); for (const [f, t] of Object.entries(files)) { if (t === null) copyFileSync(join(assets, f), join(d, f)); else writeFileSync(join(d, f), t); } return d; };
  const head = (css) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="orion" content="${JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version}"><link rel="stylesheet" href="${css}"></head>`;
  const a1 = app('lean-mono', {
    'orion.core.min.css': null, 'orion.core.min.js': null, 'icons-app.js': null,
    'index.html': `${head('orion.core.min.css')}<body><div class="s4-app"></div><script src="icons-app.js"></script><script src="orion.core.min.js"></script><script src="app.js"></script>
<style>/* Orion issue: taller rows (not filed yet; LOG.md item 19) */ .ao-row { min-block-size: 56px; }</style></body></html>`,
    'app.js': "S4.theme.restore('ao-theme', { seed: 'mono', corners: 'soft' });\n",
    'orion.json': JSON.stringify({ overrides: [{ what: 'Pane height', where: 'app.css', issue: 'LOG.md item 14' }, { what: 'Row gap', issue: null }, { what: 'Chip edge', issue: 'https://github.com/4RK0S4H4/Orion/issues/12' }, { what: 'Menu width', issue: '#12' }, { what: 'Badge', issue: 12 }] }),
  });
  const i1 = up(a1, '--init'); const j1 = JSON.parse(readFileSync(join(a1, 'orion.json'), 'utf8'));
  expect(i1.status === 0 && j1.brand.seed === 'mono', `a named accent given in the app's own script is recorded (seed: ${JSON.stringify(j1.brand.seed)})`);
  expect(j1.load.bundle === 'lean' && !j1.load.byPage, `a lean app is "lean" (${j1.load.bundle})`);
  const dry = JSON.parse(up(a1, '--json').stdout || '{}'), ov = dry.overrides || [];
  const by = (w) => ov.find((o) => o.what.includes(w)) || {};
  expect(by('Pane height').issue === null && by('Pane height').filed === false && by('Row gap').filed === false, `an override whose issue is a note or missing is not filed yet, never issue 14 (${JSON.stringify(by('Pane height'))})`);
  expect(['Chip edge', 'Menu width', 'Badge'].every((w) => by(w).issue === 12), 'Orion\'s issue URL, "#12" and 12 all read as issue 12');
  expect(ov.some((o) => /index\.html:2/.test(o.where) && o.filed === false && /Orion issue: taller rows/.test(o.what)), 'an "Orion issue:" comment with no number is listed, not filed yet');
  const md = up(a1).stdout;
  expect(/Pane height \(not filed yet: "LOG\.md item 14"; keep it/.test(md) && !/issue 14/.test(md), 'the report says "not filed yet" and never "issue 14"');

  const a2 = app('site', {
    'orion.site.min.css': null, 'orion.site.min.js': null, 'icons-site.js': null,
    'brand.css': readFileSync(join(root, 'templates/brand', 'site.css'), 'utf8'),
    'index.html': `${head('orion.site.min.css')}<body class="s4-site"><link rel="stylesheet" href="brand.css"><script src="icons-site.js" defer></script><script src="orion.site.min.js" defer></script></body></html>`,
  });
  up(a2, '--init'); const j2 = JSON.parse(readFileSync(join(a2, 'orion.json'), 'utf8'));
  const brandSeed = (readFileSync(join(a2, 'brand.css'), 'utf8').match(/^\/\* Orion brand: (#[0-9a-fA-F]{6})/) || [])[1];
  expect(j2.load.bundle === 'site', `a website on the site bundle is "site", not "lean" (${j2.load.bundle})`);
  expect(brandSeed && j2.brand.seed === brandSeed, `with no seed in a script, the brand file's seed is recorded (${j2.brand.seed}, header ${brandSeed})`);
  writeFileSync(join(a2, 'events.html'), `${head('orion.core.min.css')}<body class="s4-site"><script src="icons-app.js"></script><script src="orion.core.min.js"></script></body></html>`);
  copyFileSync(join(assets, 'orion.core.min.css'), join(a2, 'orion.core.min.css')); copyFileSync(join(assets, 'orion.core.min.js'), join(a2, 'orion.core.min.js'));
  rmSync(join(a2, 'orion.json')); up(a2, '--init'); const j3 = JSON.parse(readFileSync(join(a2, 'orion.json'), 'utf8'));
  expect(j3.load.bundle === 'mixed' && j3.load.byPage && j3.load.byPage['index.html'] === 'site' && j3.load.byPage['events.html'] === 'lean', `pages on different bundles are "mixed", each page's named (${JSON.stringify(j3.load)})`);
}

/* ---------- 4b. what the texts show, run as it stands there (round 159) ---------- */
console.log('the colors, the ramp and the picker of patterns.md; a character in orion.json');
{
  const doc = readFileSync(join(root, 'skill/orion/references/patterns.md'), 'utf8'), part = doc.slice(doc.indexOf('## A drawing of your own'), doc.indexOf('## Saving data'));
  const css = [...part.matchAll(/```css\n([\s\S]*?)```/g)].map((m) => m[1]).join('\n'), page = (extra) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Own</title><link rel="stylesheet" href="orion.core.min.css"><style>${css}${extra}</style></head><body><main class="s4-content"><h1>Own</h1></main><script src="icons-app.js"></script><script src="orion.core.min.js"></script></body></html>`;
  const dir = join(out, 'own'); mkdirSync(dir, { recursive: true }); for (const f of ['orion.core.min.css', 'orion.core.min.js', 'icons-app.js']) copyFileSync(join(assets, f), join(dir, f));
  writeFileSync(join(dir, 'ok.html'), page('')); writeFileSync(join(dir, 'bad.html'), page('.ap-hull { fill: #b3261e; }'));
  const g = check([join(dir, 'ok.html'), '--static']), b = check([join(dir, 'bad.html'), '--static']);
  expect(css.length > 600 && g.status === 0 && /✓ no problems found/.test(g.stdout), `a thing's own colors as --_ properties, the hairline and the ramp pass as they are written there (exit ${g.status})`);
  expect(b.status === 1 && /\.ap-hull → fill: #b3261e/.test(b.stdout), `the same color written on a shape fails (exit ${b.status})`);

  /* a site with a character: --init records it, the upgrade writes a stale file again from its .json, packs.mjs names the files */
  const app = join(out, 'site-app'); mkdirSync(join(app, 'characters'), { recursive: true });
  for (const f of ['orion.site.min.css', 'orion.scene.min.css', 'orion.site.min.js', 'orion.scene.min.js', 'icons-site.js']) copyFileSync(join(assets, f), join(app, f));
  writeFileSync(join(app, 'characters/kiln.json'), JSON.stringify({ name: 'kiln', says: 'Two accents.', corners: 'soft', light: { seed: '#2f6b4f', accent: 'fidelity' }, dark: { seed: '#a3382a', accent: 'fidelity' } }));
  const made = node([join(scripts, 'characters.mjs'), join(app, 'characters/kiln.json'), '--out', join(app, 'characters')]), css1 = join(app, 'characters/kiln.css'), right = readFileSync(css1, 'utf8');
  writeFileSync(join(app, 'index.html'), '<!doctype html><html lang="en" data-character="kiln"><head><meta charset="utf-8"><meta name="orion" content="2.3.0"><title>Kiln</title><link rel="stylesheet" href="orion.site.min.css"><link rel="stylesheet" href="orion.scene.min.css"><link rel="stylesheet" href="characters/kiln.css"></head><body class="s4-site"><main id="main"><section class="s4-cover"><div class="s4-cover-words"><div class="s4-cover-head"><h1 class="s4-cover-title">Kiln</h1></div></div></section></main><script src="icons-site.js" defer></script><script src="orion.site.min.js" defer></script><script src="orion.scene.min.js" defer></script></body></html>');
  const band = (name) => (right.match(new RegExp(`:where\\(:root\\[data-character="kiln"\\]${name}\\)\\{[^}]*--md-sys-color-primary:(#[0-9a-f]{6})`)) || [])[1];
  expect(made.status === 0 && band(' \\[data-theme="dark"\\]') && band(' \\[data-theme="dark"\\]') === band('\\[data-theme="dark"\\]') && band(' \\[data-theme="light"\\]') === band(''), `a dark band on a light page has the character's own dark accent (${band(' \\[data-theme="dark"\\]')}), a light one its light accent`);
  const init = node([join(scripts, 'upgrade.mjs'), app, '--init']), rec = JSON.parse(readFileSync(join(app, 'orion.json'), 'utf8')).brand.character || {};
  expect(init.status === 0 && rec.name === 'kiln' && rec.file === 'characters/kiln.css' && rec.source === 'characters/kiln.json', `orion.json records the character, its file and what it is made from (${JSON.stringify(rec)})`);
  writeFileSync(css1, right.replace(/#[0-9a-f]{6}/, '#123456')); const up = node([join(scripts, 'upgrade.mjs'), app, '--source', join(root, 'skill/orion'), '--write', '--no-check']);
  expect(up.status === 0 && readFileSync(css1, 'utf8') === right, `the upgrade writes the character's file again from its .json (exit ${up.status}${up.status ? ': ' + (up.stderr || up.stdout).slice(-200) : ''})`);
  const pk = node([join(scripts, 'packs.mjs'), join(app, 'index.html')]);
  expect(pk.status === 0 && /orion\.scene\.min\.css, characters\/kiln\.css/.test(pk.stdout), `packs.mjs names the scene pack and the character (exit ${pk.status})`);
}

/* ---------- 5. the skill's own scripts, where only the skill is (round 159) ----------
   characters.mjs read a file the skill did not ship, so the written way to a character failed in every app; the repo has the file, so
   no test here saw it. The examples in characters.md are what a session copies: each is written from there. */
console.log('the skill alone: the examples of characters.md are proven and written');
{
  const alone = join(out, 'skill-alone'); mkdirSync(alone, { recursive: true });
  for (const d of ['scripts', 'assets']) cpSync(join(root, 'skill/orion', d), join(alone, d), { recursive: true });
  const said = [...readFileSync(join(root, 'skill/orion/references/characters.md'), 'utf8').matchAll(/```json\n([\s\S]*?)```/g)].map((m) => JSON.parse(m[1]));
  expect(said.length === 2, `two examples (${said.length})`);
  for (const c of said) {
    const f = join(alone, c.name + '.json'); writeFileSync(f, JSON.stringify(c));
    const r = node([join(alone, 'scripts/characters.mjs'), f, '--out', alone]), css = r.status === 0 ? readFileSync(join(alone, c.name + '.css'), 'utf8') : '';
    expect(r.status === 0 && css.includes(`data-character="${c.name}"`), `${c.name} is written (exit ${r.status}${r.status ? ': ' + (r.stderr || r.stdout).trim().split('\n').slice(0, 6).join(' ') : ''})`);
  }
  const b = node([join(alone, 'scripts/brand.mjs'), '--seed', '#a33a12', '--out', join(alone, 'brand.css')]);
  expect(b.status === 0, `brand.mjs writes a brand file (exit ${b.status})`);
}

/* ---------- 6. a wrong word on the command line is an error in one line (round 159) ----------
   check.mjs --static on a file that is not there said "no problems found" and exit 0. Each script the skill ships is started here as a person mistypes it:
   exit 2, one line that names what was wrong, no stack, nothing written. And started through a link to the skill (how it is often installed), where they did
   nothing at all and said so to nobody. */
console.log('the skill\'s scripts, started wrongly');
{
  const d = join(out, 'wrong'), S = (f) => join(scripts, f); mkdirSync(join(d, 'folder'), { recursive: true });
  writeFileSync(join(d, 'page.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>P</title></head><body><p>Hi</p></body></html>'); writeFileSync(join(d, 'broken.json'), '{ "name": '); writeFileSync(join(d, 'half.json'), '{ "name": "half" }'); writeFileSync(join(d, 'odd.json'), '{ "name": "odd", "light": "red", "dark": 7 }');
  const lone = (f, args, re) => { const before = readdirSync(d).join(), r = node([S(f), ...args], { cwd: d }), said = r.stderr.trim();
    expect(r.status === 2 && re.test(said) && said.split('\n').length === 1 && !/^\s+at |node:/m.test(said) && readdirSync(d).join() === before, `${f} ${args.join(' ')}: ${said.split('\n')[0].slice(0, 130) || 'says nothing'} (exit ${r.status})`); };
  for (const [f, page] of [['missing.html', 'there is no file missing.html'], ['folder', 'folder is a folder']]) { const r = node([S('check.mjs'), f, 'page.html', '--static'], { cwd: d }); expect(r.status === 1 && r.stdout.includes(page) && r.stdout.split(/\n(?=page\.html)/)[0].includes('✗') && /1 error\(s\)/.test(r.stdout), `check.mjs ${f} --static: an error, and the other page is still read (exit ${r.status})`); }
  { const r = node([S('check.mjs'), 'http://127.0.0.1:9/x.html', '--static'], { cwd: d }); expect(r.status === 1 && !/no problems found/.test(r.stdout) && /needs the browser/.test(r.stdout), `check.mjs <address> --static: nothing was read, so it is not clean (exit ${r.status})`); }
  { writeFileSync(join(d, 'lost.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>P</title><link rel="stylesheet" href="gone.css"></head><body><p>Hi</p><script src="gone.js"></script></body></html>'); const r = node([S('check.mjs'), 'lost.html', '--static'], { cwd: d }); expect(/gone\.css, which is not there/.test(r.stdout) && /gone\.js, which is not there/.test(r.stdout), 'check.mjs --static: a stylesheet and a script that are not there are named'); }
  lone('check.mjs', ['page.html', '--statik'], /--statik/); lone('check.mjs', ['page.html', '--out'], /--out/);
  lone('packs.mjs', [], /^Usage/); lone('packs.mjs', ['missing.html'], /there is no file missing\.html/); lone('packs.mjs', ['folder'], /folder is a folder/); lone('packs.mjs', ['page.html', '--assets', 'nowhere'], /packs\.json/);
  lone('inline.mjs', ['missing.html'], /there is no file missing\.html/); lone('inline.mjs', ['page.html', 'nowhere/out.html'], /no folder nowhere/); lone('inline.mjs', ['page.html', 'page.html'], /the page itself/);
  lone('brand.mjs', ['--seed', '#4c7a2a', '--variant', 'wow', '--out', 'b.css'], /--variant .*auto, .*fidelity.*not wow/); lone('brand.mjs', ['--seed', '#4c7a2a', '--surfaces', 'wow', '--out', 'b.css'], /--surfaces .*neutral, tinted.*not wow/);
  lone('brand.mjs', ['--seed', '#4c7a2a', '--varient', 'tonal', '--out', 'b.css'], /--varient/); lone('brand.mjs', ['--seed', 'leaf', '--out', 'b.css'], /--seed/); lone('brand.mjs', ['--seed', '#4c7a2a', '--out', 'nowhere/b.css'], /no folder nowhere/);
  lone('characters.mjs', ['missing.json', '--out', '.'], /there is no file missing\.json/); lone('characters.mjs', ['broken.json', '--out', '.'], /broken\.json is not valid JSON/); lone('characters.mjs', ['half.json', '--out', 'nowhere'], /no folder nowhere/);
  for (const f of ['half', 'odd']) { const r = node([S('characters.mjs'), f + '.json', '--out', '.'], { cwd: d }); expect(r.status === 1 && /not proven/.test(r.stderr) && !/^\s+at /m.test(r.stderr), `characters.mjs ${f}.json: says what it lacks (exit ${r.status}: ${r.stderr.trim().split('\n').slice(0, 2).join(' ').slice(0, 120)})`); }
  { const { VARIANTS, SURFACES } = await import('../scripts/brand.mjs'), core = readFileSync(join(root, 'components/core/core.js'), 'utf8'), list = (k) => (core.match(new RegExp(`'${k}': \\[([^\\]]+)\\]`)) || [, ''])[1].replace(/['\s]/g, '').split(',').sort().join();
    expect(list('data-accent-variant') === [...VARIANTS].sort().join() && SURFACES.length === 2, 'brand.mjs takes the variants S4.theme takes, no more and no fewer'); }
  lone('modules.mjs', ['nowhere'], /no folder nowhere/); lone('modules.mjs', ['folder'], /orion\.min\.js/);
  lone('wraps.mjs', ['missing.html', '--write'], /there is no file missing\.html/); lone('wraps.mjs', [], /^Usage/);
  lone('upgrade.mjs', ['folder', '--to'], /--to/); lone('upgrade.mjs', ['folder', '--wirte'], /--wirte/); lone('upgrade.mjs', ['folder', '--source', 'nowhere'], /nowhere/); lone('upgrade.mjs', ['folder', '--migrations', 'nowhere'], /nowhere/); lone('upgrade.mjs', ['missing'], /missing/);
  const link = join(out, 'linked-skill'); symlinkSync(join(root, 'skill/orion'), link, 'dir');
  for (const [f, args, re] of [['packs.mjs', ['page.html'], /needs: core/], ['brand.mjs', ['--seed', '#4c7a2a', '--out', 'linked.css'], /Wrote linked\.css/], ['characters.mjs', ['--check'], /every pair reads/], ['wraps.mjs', ['page.html'], null], ['wraps.mjs', [], /^Usage/], ['modules.mjs', [], /Usage/]]) { const r = node([join(link, 'scripts', f), ...args], { cwd: d }); if (re) expect(re.test(r.stdout + r.stderr), `${f} ${args[0] || 'with nothing'}, started through a link to the skill, does its work (${(r.stdout + r.stderr).trim().split('\n')[0].slice(0, 80) || 'says nothing'})`); }
}

if (fails.length) { console.error(`\n${fails.length} static proof(s) failed:\n  ${fails.join('\n  ')}`); process.exit(1); }
console.log('\nAll static proofs hold.');
