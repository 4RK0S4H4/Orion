#!/usr/bin/env node
/* Every file the skill points to is in the skill (round 139, GitHub #40 item 4). Five fresh sessions built apps with only
   the packaged skill and hit links to files it does not ship: templates linking ../components/orion.extras.min.*, chat.html
   loading an icon file that was not copied, setup.md sending them to examples/installed-web-app, components.md to
   components/app/README.md. This check reads the skill as it is packaged (skill/orion without evals/, which the packager
   leaves out) and fails any pointer that does not resolve inside it:
   - templates/*.html: every src= and href= that is a local file. A template's assets are copied next to it, so a name
     resolves next to the template (another template, brand/<name>.css) or in assets/. Its first comment's file list too.
   - *.md: every Markdown link, and every `path` in backticks that starts with a folder name (references/, templates/,
     assets/, scripts/, migrations/, or the repo's examples/, components/, docs/, tests/). Fenced code is markup to copy, not
     a pointer, so it is skipped. A file only the repo has is written as a link to it on GitHub (scripts/build.mjs does that
     for the generated references), which this check leaves alone.
   - *.md: a paragraph whose backticks don't pair up, and a section named after its file (`patterns.md`, "Settings") that the file
     doesn't have (round 159).
   The proof that it fires is tests/fixtures/skill-links/ (a small skill with one broken pointer of each kind): it runs
   first, and the check fails if that fixture does not fail.
   Usage: node scripts/check-skill-links.mjs [skill-dir]   (default skill/orion; part of npm run check; exit 1 on a problem) */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\/|\.\/?$|\?)/i;   /* a URL, an anchor, a site-absolute route, the page's own folder */
const FOLDERS = /^(?:\.\.\/)*(?:references|templates|assets|scripts|migrations|examples|components|docs|tests)\/[\w./-]*$/;

function walk(dir, top, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { if (!(dir === top && name === 'evals') && name !== 'node_modules') walk(p, top, out); }
    else out.push(p);
  }
  return out;
}

const plain = (t) => t.replace(/[`*]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const headings = (p) => [...readFileSync(p, 'utf8').matchAll(/^#+ (.+)$|\*\*([^*]+)\*\*/gm)].map((m) => plain(m[1] || m[2]));
export function problems(skill) {
  skill = resolve(skill);
  const inside = (p) => { const r = resolve(p); return (r === skill || r.startsWith(skill + sep)) && existsSync(r); };
  const out = [];
  const files = walk(skill, skill);
  for (const f of files) {
    const rel = relative(skill, f).split(sep).join('/');
    if (/^templates\/[^/]+\.html$/.test(rel)) {
      const t = readFileSync(f, 'utf8');
      const at = (i) => t.slice(0, i).split('\n').length;
      const ok = (name) => inside(join(dirname(f), name)) || inside(join(skill, 'assets', name));
      for (const m of t.matchAll(/\b(?:src|href)="([^"]*)"/g)) {
        const u = m[1].split(/[?#]/)[0];
        if (!u || EXTERNAL.test(m[1]) || /[<>{}$]/.test(u)) continue;
        if (!ok(u)) out.push(`${rel}:${at(m.index)}: links ${m[1]}, which the skill does not ship (a template's files sit next to it or in assets/)`);
      }
      /* the first comment's "Copy next to it from the skill's assets/: a, b, c" list (scripts/build.mjs writes it) */
      const head = (t.match(/<!-- Orion template[^]*?-->/) || [''])[0];
      for (const n of new Set([...head.matchAll(/\b((?:(?:brand|characters)\/)?[\w-]+(?:\.[\w-]+)*\.(?:css|js|woff2))\b/g)].map((m) => m[1]))) if (!ok(n)) out.push(`${rel}: its first comment says to copy ${n}, which the skill does not ship`);
    } else if (rel.endsWith('.md')) {
      const t = readFileSync(f, 'utf8').split('\n');
      let fence = false, para = '', from = 0;
      /* a paragraph with a lost backtick turns the words after it into code; a section named after its file (`patterns.md`, "Settings") is there (round 159) */
      const close = () => {
        if ((para.match(/`+/g) || []).length % 2) out.push(`${rel}:${from}: a backtick without its other one`);
        for (const m of para.matchAll(/`((?:references\/)?[\w-]+\.md)`,\s+"([^"]+?),?"/g)) {
          const p = [join(dirname(f), m[1]), join(skill, 'references', m[1].replace('references/', ''))].find(inside);
          if (p && !headings(p).some((h) => h.startsWith(plain(m[2])))) out.push(`${rel}:${from}: names "${m[2].replace(/\s+/g, ' ')}" in ${m[1]}, which has no such heading or bold lead`);
        }
        para = '';
      };
      t.forEach((line, i) => {
        if (/^\s*(```|~~~)/.test(line)) { close(); fence = !fence; return; }
        if (fence) return;
        if (!line.trim() || /^\s*([-*|#]|\d+\.)/.test(line)) close();
        if (!line.trim()) return;
        if (!para) from = i + 1;
        para += line + '\n';
        const where = `${rel}:${i + 1}`;
        for (const m of line.matchAll(/\]\(([^)\s]+)\)/g)) {
          const u = m[1].split(/[?#]/)[0];
          if (!u || EXTERNAL.test(m[1])) continue;
          if (!inside(join(dirname(f), u))) out.push(`${where}: links ${m[1]}, which is not in the skill (link a file only the repo has to it on GitHub)`);
        }
        /* `path` in backticks that is not itself the text of a link */
        for (const m of line.matchAll(/`([^`\s]+)`(?!\]\()/g)) {
          const u = m[1].replace(/[),.:;]+$/, '');
          if (!FOLDERS.test(u) || /[<>*{}|]/.test(u) || line[m.index - 1] === '[') continue;
          if (!inside(join(skill, u)) && !inside(join(dirname(f), u))) out.push(`${where}: names ${u}, which is not in the skill (point to the skill's own file, or link the repo's on GitHub)`);
        }
      });
      close();
    }
  }
  return out;
}

const fixture = join(root, 'tests/fixtures/skill-links');
const want = JSON.parse(readFileSync(join(fixture, 'expect.json'), 'utf8'));
const got = problems(fixture);
const missed = want.filter((w) => !got.some((g) => g.startsWith(w)));
if (missed.length || got.length !== want.length) {
  console.error(`check-skill-links self-test: the known-bad skill in tests/fixtures/skill-links should give exactly ${want.length} problems; got ${got.length}.\n  missed: ${missed.join(', ') || 'none'}\n  ${got.join('\n  ')}`);
  process.exit(1);
}
const dir = process.argv[2] || join(root, 'skill/orion');
const bad = problems(dir);
if (bad.length) {
  console.error(`Skill links: ${bad.length} pointer(s) to files the packaged skill does not have (an app session with only the skill gets a 404 or a dead end):\n  ` + bad.join('\n  '));
  process.exit(1);
}
console.log(`Skill links: every file the skill's templates and references point to is in the skill (${walk(resolve(dir), resolve(dir)).length} files; the known-bad fixture gives its ${want.length} problems).`);
