/* Writing in a person's app (round 159). Used by upgrade.mjs:
     linkIn(root, rel)      why this place is not the app's own (a link on the way to it, or outside the folder), or ''
     writeAll(root, list)   all of it or none: [{ rel, data }, { rel, from }, { rel, remove: true }]
   Each file is written whole beside its place under a name that starts with a dot, and only when all of them are there is each moved into
   its place, which is one step for the file system: a full disk, a program that is stopped or a lost machine leaves the old file or the new one, never half
   of one. When a move fails, what was moved before it is put back. */
import { readFileSync, existsSync, lstatSync, accessSync, constants, openSync, writeSync, fsyncSync, closeSync, chmodSync, renameSync, unlinkSync, mkdirSync, rmdirSync } from 'node:fs';
import { join, dirname, basename, isAbsolute, sep } from 'node:path';

const at = (p) => lstatSync(p, { throwIfNoEntry: false });
export function linkIn(root, rel) {
  const parts = rel.split(/[\\/]/).filter((x) => x && x !== '.');
  if (isAbsolute(rel) || parts[0] === '..') return 'outside the app';
  for (let i = 1, st; i <= parts.length; i++) { st = at(join(root, ...parts.slice(0, i))); if (!st) return ''; if (st.isSymbolicLink()) return `${parts.slice(0, i).join('/')} is a link`; }
  return '';
}

function place(p, data, mode) {
  const tmp = join(dirname(p), `.${basename(p)}.orion-${process.pid}`), fd = openSync(tmp, 'wx');
  try {
    const b = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
    for (let i = 0; i < b.length;) i += writeSync(fd, b, i);
    fsyncSync(fd);
  } catch (e) { closeSync(fd); unlinkSync(tmp); throw e; }
  closeSync(fd); if (mode != null) chmodSync(tmp, mode);
  return tmp;
}

export function writeAll(root, list) {
  const ready = [], made = [], done = [];
  list = [...new Map(list.map((x) => [join(root, x.rel), x])).values()];   /* the same file twice (a pack for two pages) is written once */
  const drop = () => { for (const x of ready) if (x.tmp && existsSync(x.tmp)) unlinkSync(x.tmp); for (const d of made.reverse()) try { rmdirSync(d); } catch { /* holds something now */ } };
  let rel = '';
  try {
    for (const x of list) {
      rel = x.rel; const p = join(root, rel), why = linkIn(root, rel); if (why) throw new Error(why);
      const old = at(p); if (old && !old.isFile()) throw new Error('it is not a file');
      if (x.remove) { if (old) ready.push({ rel, p, old: readFileSync(p), mode: old.mode }); continue; }
      if (old) accessSync(p, constants.W_OK);
      for (let d = dirname(p), todo = []; ; d = dirname(d)) { if (existsSync(d)) { for (const n of todo.reverse()) { mkdirSync(n); made.push(n); } break; } todo.push(d); }
      const data = x.from ? readFileSync(x.from) : x.data;
      ready.push({ rel, p, old: old ? readFileSync(p) : null, mode: old ? old.mode : null, tmp: place(p, data, old ? old.mode : null) });
    }
    for (const x of ready) { rel = x.rel; if (x.tmp) renameSync(x.tmp, x.p); else unlinkSync(x.p); done.push(x); }
  } catch (e) {
    const stuck = [];
    for (const x of done.reverse()) try { if (x.old == null) unlinkSync(x.p); else renameSync(place(x.p, x.old, x.mode), x.p); } catch { stuck.push(x.rel); }
    drop();
    throw Object.assign(new Error(`${rel.split(sep).join('/')} could not be written (${String(e.message).split('\n')[0]}). ${stuck.length ? `Put these back from your last commit, they are new already: ${stuck.join(', ')}.` : 'Nothing was changed.'}`), { rel, stuck });
  }
}
