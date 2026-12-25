#!/usr/bin/env node
/* Every spring a script can name resolves to a real, non-zero duration with reduced motion off (decision 0098). Part of npm run check.
   S4.motion.spring(name) picks Orion's own token (--s4-motion-spring-<name>) or M3's (--md-sys-motion-spring-<name>); a name it
   picked the wrong prefix for read as 0ms and silently landed whatever used it at once (S4.transition.chase on 'follow', 0096).
   Here core.js's own SPRING_TOKEN runs against tokens/tokens.css: every spring the tokens define must resolve to its own token with
   a duration above 0, and every name a component script passes to S4.motion.spring / S4.transition.duration / S4.motion.animate
   must be one of them. The proof that it fires is tests/fixtures/bad-spring-token.js (core's old picker): run with --self-test.
   Usage: node scripts/check-springs.mjs [core.js] [--self-test]. No dependencies. */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/* check(coreSource) -> problems: runs the SPRING_TOKEN written in coreSource against the tokens */
export function check(coreSource) {
  const problems = [];
  const css = readFileSync(join(root, 'tokens/tokens.css'), 'utf8'), dur = {};
  for (const m of css.matchAll(/(--(?:s4|md-sys)-motion-spring-[a-z-]+?)-duration:\s*([\d.]+)ms/g)) if (!(m[1] in dur)) dur[m[1]] = parseFloat(m[2]);   /* the first is the default; reduced motion comes later */
  const src = /((?:var S4_SPRINGS = [^\n]*\n\s*)?)var SPRING_TOKEN = (function[\s\S]*?);\n/.exec(coreSource);
  if (!src) return ['core.js: no SPRING_TOKEN to run'];
  const S4 = { util: { css: (n) => (n.replace(/-duration$/, '') + '-duration' === n && n.replace(/-duration$/, '') in dur ? dur[n.replace(/-duration$/, '')] + 'ms' : '') } };
  const pick = new Function('S4', 'token', `${src[1]} return ${src[2]};`)(S4, S4.util.css);
  const names = Object.keys(dur).map((k) => k.replace(/^--(s4|md-sys)-motion-spring-/, ''));
  for (const name of names) {
    const token = pick(name);
    if (!(token in dur) || !(dur[token] > 0)) problems.push(`spring "${name}" resolves to ${token}, which has no duration above 0ms: S4.motion.spring('${name}') would be instant with reduced motion off (decision 0098)`);
  }
  /* every name a component script asks for is a spring the tokens define */
  const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? (f === 'assets' ? [] : walk(p)) : /\.js$/.test(f) && !/(^orion\.|\.min\.|m3color)/.test(f) ? [p] : []; });
  for (const file of walk(join(root, 'components'))) {
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(/(?:motion\.spring|\bM\.spring|transition\.duration|\bduration|motion\.animate\([^;]*?,)\s*\(?\s*'([a-z-]+)'/g)) {
      if (!names.includes(m[1])) problems.push(`${file.slice(root.length + 1)}: names the spring "${m[1]}", which no token defines`);
    }
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const self = process.argv.includes('--self-test');
  const file = process.argv.slice(2).find((a) => !a.startsWith('--')) || join(root, 'components/core/core.js');
  const problems = check(readFileSync(file, 'utf8'));
  if (self) {
    const bad = check(readFileSync(join(root, 'tests/fixtures/bad-spring-token.js'), 'utf8'));
    if (!bad.some((p) => /spring "follow" resolves to --md-sys-motion-spring-follow/.test(p))) problems.push('the known-bad picker (tests/fixtures/bad-spring-token.js) did not fail the check');
  }
  if (problems.length) { console.error(problems.map((p) => '  x ' + p).join('\n')); process.exit(1); }
  console.log('Springs: every spring name resolves to a token with a duration above 0' + (self ? '; the known-bad picker fails it' : ''));
}
