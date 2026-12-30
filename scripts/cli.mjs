/* The command line of the scripts the skill ships (round 159). What a person mistypes is an error in one line, never a stack and never
   a run that did nothing and looks fine. The skill has a copy of this file.
     if (started(import.meta.url)) { … }        this file is the program: also through a link to the skill, which is how it is often installed
     const { has, get, rest } = words(usage, { flags: ['--check'], values: ['--out'] });
     const text = read('page.html');  const at = room('dir/out.css');  quit('…');      exit 2 with that line */
import { readFileSync, existsSync, statSync, realpathSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const quit = (why, code = 2) => { console.error(why); process.exit(code); };
export function started(url) { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(url)); } catch { return false; } }
export function words(usage, { flags = [], values = [], argv = process.argv.slice(2) } = {}) {
  const got = {}, rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help') { console.log(usage); process.exit(0); }
    if (flags.includes(a)) got[a] = true;
    else if (values.includes(a)) { const v = argv[++i]; if (v == null || v.startsWith('--')) quit(`${a} needs a value. ${usage}`); (got[a] ||= []).push(v); }
    else if (a.startsWith('--') && !flags.some((f) => f.endsWith('=') && a.startsWith(f))) quit(`${a} is no option here. ${usage}`);
    else if (!a.startsWith('--')) rest.push(a);
  }
  return { has: (k) => k in got, get: (k) => (got[k] ? got[k][got[k].length - 1] : undefined), all: (k) => got[k] || [], rest };
}
/* why a path is no file to read, or '' */
export const noFile = (p) => (!existsSync(resolve(p)) ? `there is no file ${p}` : statSync(resolve(p)).isDirectory() ? `${p} is a folder` : '');
export function read(p) { const why = noFile(p); if (why) quit(why); try { return readFileSync(resolve(p), 'utf8'); } catch (e) { return quit(`${p} cannot be read (${e.code || e.message})`); } }
export function folder(p) { if (!existsSync(resolve(p))) quit(`there is no folder ${p}`); if (!statSync(resolve(p)).isDirectory()) quit(`${p} is not a folder`); return resolve(p); }
/* the place of a file to write: its folder is there */
export function room(p) { folder(dirname(p)); if (existsSync(resolve(p)) && statSync(resolve(p)).isDirectory()) quit(`${p} is a folder`); return resolve(p); }
