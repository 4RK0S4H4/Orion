#!/usr/bin/env node
/* Orion as modules, with no browser (decision 0151): they can be imported where there is no page (a server that renders) and touch nothing;
   the names in package.json's exports lead to files; every module holds the same script as the file it was made from; the types hold a
   strict TypeScript program (tests/fixtures/types.ts) and refuse what is wrong. Runs in the tokens job; the types need
   npm install --prefix tests/frameworks (S4_EXPECT_TYPES=1 fails without it). What the modules do in a page: tests/frameworks.mjs. */
import { readFileSync, readdirSync, existsSync, mkdtempSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), fails = [], say = (ok, what) => { console.log(`  ${ok ? '✓' : '✗'} ${what}`); if (!ok) fails.push(what); };
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')), C = join(root, 'components');

/* no page here: every module comes in, and nothing is put on the global object */
const before = new Set(Object.getOwnPropertyNames(globalThis)), all = [...readdirSync(C), ...readdirSync(join(C, 'assets')).map((f) => 'assets/' + f)].filter((f) => f.endsWith('.mjs'));
const mods = {}; for (const f of all) mods[f] = await import(join(C, f));
say(all.length > 25, `${all.length} modules are imported where there is no page`);
const left = Object.getOwnPropertyNames(globalThis).filter((n) => !before.has(n)); say(!left.length, `and leave nothing behind${left.length ? ': ' + left.join(', ') : ''}`);
const { S4 } = mods['orion.mjs']; let said = ''; try { S4.start(); } catch (e) { said = e.message; }
say(/needs a page/.test(said), `S4 used there says what is wrong ("${said}")`);
say(S4.then === undefined && await Promise.resolve(S4) === S4 && mods['orion.core.mjs'].S4 === S4 && mods['orion.data.mjs'].default === S4 && mods['orion.auto.mjs'].S4 === S4, 'it is one S4 in all of them, and no promise');

/* the names of the package */
const at = async (n) => { try { return import.meta.resolve(n); } catch (e) { return ''; } };
for (const [n, f] of Object.entries({ orion: 'orion.mjs', 'orion/auto': 'orion.auto.mjs', 'orion/core': 'orion.core.mjs', 'orion/packs/charts': 'orion.charts.mjs', 'orion/packs/scene': 'orion.scene.mjs', 'orion/css/scene': 'orion.scene.min.css', 'orion/words/de': 'orion.words.de.mjs', 'orion/icons/solar': 'assets/icons-solar.mjs', 'orion/css': 'orion.min.css', 'orion/css/core': 'orion.core.min.css', 'orion/components/assets/m3color.js': 'assets/m3color.js' })) {
  const to = (await at(n)).replace(/^file:\/\//, ''); say(to === join(C, f) && existsSync(to), `${n} is components/${f}`);
}
say(pkg.private === true, 'the package stays private');

/* the same scripts: what is inside is the script file, but for what it asks of its own tag */
for (const [m, j] of [['orion.mjs', 'orion.min.js'], ['orion.core.mjs', 'orion.core.min.js'], ['orion.data.mjs', 'orion.data.min.js'], ['orion.scene.mjs', 'orion.scene.min.js'], ['orion.words.de.mjs', 'orion.words.de.min.js']])
  say(readFileSync(join(C, m), 'utf8').includes(readFileSync(join(C, j), 'utf8').replaceAll('document.currentScript', 'orionTag').trimEnd()), `${m} holds ${j}`);

/* TypeScript, for the types below */
const tsc = join(root, 'tests/frameworks/node_modules/typescript/bin/tsc'), check = (file, ...more) => { const r = spawnSync(process.execPath, [tsc, '--noEmit', '--strict', '--target', 'es2023', '--lib', 'es2023,dom,dom.iterable,dom.asynciterable', '--types', '', ...more, file], { encoding: 'utf8' }); return r.status ? '\n' + (r.stdout + r.stderr).split('\n').slice(0, 12).join('\n') : ''; };
/* an app that has the skill's files makes them itself */
const dir = mkdtempSync(join(tmpdir(), 's4-modules-')), A = join(root, 'skill/orion/assets');
try {
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}'); for (const f of ['orion.core.min.js', 'orion.data.min.js', 'icons-app.js', 'icons-solar.js', 'packs.json']) copyFileSync(join(A, f), join(dir, f));
  const r = spawnSync(process.execPath, [join(root, 'skill/orion/scripts/modules.mjs'), dir], { encoding: 'utf8' }), made = await import(join(dir, 'orion.data.mjs')).then(() => true, (e) => e.message);
  say(r.status === 0 && made === true && existsSync(join(dir, 'orion.d.ts')) && existsSync(join(dir, 'icons-app.mjs')) && !existsSync(join(dir, 'orion.mjs')), `modules.mjs writes them beside an app's own copies (${r.stdout.trim() || r.stderr.trim()}${made === true ? '' : '; ' + made})`);
  /* the types come with them, for each file by its path, and again after an upgrade */
  const lacks = readdirSync(dir).filter((f) => f.endsWith('.mjs') && !existsSync(join(dir, f.replace(/\.mjs$/, '.d.mts')))), now = readFileSync(join(dir, 'orion.d.ts'), 'utf8');
  for (const f of ['orion.d.ts', 'orion.core.d.mts', 'orion.core.mjs']) writeFileSync(join(dir, f), 'export const old = 1;\n');
  spawnSync(process.execPath, [join(root, 'skill/orion/scripts/modules.mjs'), dir]); say(!lacks.length && readFileSync(join(dir, 'orion.d.ts'), 'utf8') === now && ['orion.core.d.mts', 'orion.core.mjs'].every((f) => !/old = 1/.test(readFileSync(join(dir, f), 'utf8'))), `with types beside each${lacks.length ? ', but for ' + lacks.join(', ') : ''}, and a second run writes all of it again`);
  if (existsSync(tsc)) {
    writeFileSync(join(dir, 'app.mts'), `import { S4, type S4Change } from './orion.core.mjs';\nimport again from './orion.data.mjs';\nimport './icons-app.mjs';\nS4.start().then((o) => o.version.trim());\nagain.theme({ mode: 'dark' });\nconst size = (e: S4Change<'slider'>): number => e.detail.value;\n// @ts-expect-error a mode that is not one\nS4.theme({ mode: 'dim' });\nwindow.addEventListener('s4-theme', (e) => e.detail.mode);\nexport { size };\n`);
    const bad = check(join(dir, 'app.mts'), '--module', 'esnext', '--moduleResolution', 'bundler') + check(join(dir, 'app.mts'), '--module', 'nodenext', '--moduleResolution', 'nodenext'); say(!bad, `a strict program imports the copied files by their path, for a bundler and for Node${bad}`);
  }
} finally { rmSync(dir, { recursive: true, force: true }); }

/* the types */
if (existsSync(tsc)) {
  const bad = check(join(root, 'tests/fixtures/types.ts'), '--module', 'esnext', '--moduleResolution', 'bundler'); say(!bad, `orion.d.ts holds a strict program, and refuses what is wrong in it${bad}`);
  /* a name that goes with 4.0 is crossed out where it is used */
  const dts = readFileSync(join(C, 'orion.d.ts'), 'utf8'), gone = ['pressed', 'seed', 'files', 'wrap', 'shown', 'date'].filter((n) => !new RegExp(`@deprecated [^*]*\\*/ ${n}: (?!any)`).test(dts)); say(!gone.length, `the names that go with 4.0 are marked so${gone.length ? ', but not ' + gone.join(', ') : ''}`);
} else if (process.env.S4_EXPECT_TYPES) say(false, 'TypeScript is not installed: npm install --prefix tests/frameworks');
else console.log('  - the types: not checked here (npm install --prefix tests/frameworks)');

console.log(fails.length ? `\nmodules: ${fails.length} failed` : '\nmodules: ok'); process.exit(fails.length ? 1 : 0);
