#!/usr/bin/env node
/* npm run check:docs (round 146): the files a session reads first stay short and true. docs/NEXT.md had grown to 925 lines
   and every session was told to read it. This holds the size of each instruction file, and fails a relative link or a
   named repo path in one that leads nowhere, an npm script that doesn't exist, and shouting (MUST, NEVER, CRITICAL), which
   current Claude models over-apply. The known-bad text at the end must fail each way. */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const scripts = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts;
/* lines, characters: about a page and a half for NEXT.md, and well under the 200 lines a CLAUDE.md is followed best at */
const LIMITS = { 'CLAUDE.md': [150, 11000], 'docs/NEXT.md': [120, 9000], 'docs/ROADMAP.md': [110, 8000], 'docs/plans/3.0.md': [110, 9500], 'skill/orion/SKILL.md': [250, 24000] };
const under = (dir) => readdirSync(join(root, dir)).flatMap((n) => { const p = join(dir, n); return statSync(join(root, p)).isDirectory() ? under(p) : p.endsWith('.md') ? [p] : []; });
const files = [...Object.keys(LIMITS), ...under('.claude')];
const FOLDERS = /^(\.claude|\.github|components|demo|docs|examples|explore|migrations|releases|scripts|skill|templates|tests|tokens)\//;

function problems(file, text) {
  const out = [], [maxLines, maxChars] = LIMITS[file] || [90, 7000];
  const lines = text.trimEnd().split('\n').length;
  if (lines > maxLines || text.length > maxChars) out.push(`${lines} lines, ${text.length} characters; the limit is ${maxLines} and ${maxChars}. Move the story to the CHANGELOG, a decision or docs/history, and replace what no longer holds`);
  const skill = file.startsWith('skill/orion/');
  for (const [, to] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?:|#|mailto:)/.test(to)) continue;
    const p = normalize(join(root, dirname(file), to.replace(/[#?].*$/, '')));
    if (!existsSync(p)) out.push(`the link to ${to} leads nowhere`);
  }
  if (!skill) for (const [, p] of text.matchAll(/`([^`\s]+)`/g)) {   /* a skill's paths are the skill's own (check:skill-links) */
    if (!FOLDERS.test(p) || /[*<>{}…]|NNNN|x\.y\.z|\.\.\./.test(p)) continue;
    if (!existsSync(join(root, p.replace(/[#?].*$/, '')))) out.push(`${p} doesn't exist`);
  }
  for (const [, s] of text.matchAll(/`?npm run ([a-z][a-z:-]*)/g)) if (!scripts[s]) out.push(`there is no npm script "${s}"`);
  for (const [, s] of text.matchAll(/`((?:test|check):[a-z-]+)`/g)) if (!scripts[s]) out.push(`there is no npm script "${s}"`);
  const loud = text.match(/\b(MUST|NEVER|ALWAYS|CRITICAL|IMPORTANT|DO NOT)\b/);
  if (loud) out.push(`"${loud[0]}" in capitals: say it plainly, with the reason`);
  return out;
}

const bad = [
  ['docs/NEXT.md', 'a\n'.repeat(130), /limit is/], ['CLAUDE.md', '[x](docs/PLAN.md)', /leads nowhere/], ['CLAUDE.md', 'see `docs/PLAN.md`', /doesn't exist/],
  ['CLAUDE.md', 'run `npm run nothing`', /no npm script/], ['CLAUDE.md', 'run `test:nothing`', /no npm script/], ['CLAUDE.md', 'You MUST build', /capitals/],
];
for (const [f, text, want] of bad) if (!problems(f, text).some((p) => want.test(p))) { console.error(`check-docs self-test: ${want} was not caught`); process.exit(1); }

let hits = 0;
for (const f of files) for (const p of problems(f, readFileSync(join(root, f), 'utf8'))) { hits++; console.log(`${f}: ${p}`); }
if (hits) { console.error(`check-docs: ${hits} problem(s)`); process.exit(1); }
console.log(`check-docs: ${files.length} instruction files are short, their links, paths and scripts exist (self-test: ${bad.length} known-bad texts caught)`);
