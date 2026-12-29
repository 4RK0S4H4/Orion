#!/usr/bin/env node
/* check:logical (decision 0150): a stylesheet that names left or right does not turn round in Arabic or Hebrew. In components/ and in the
   templates' own <style> this fails:
     - a side by name: left:, right:, margin-left, padding-right, border-left…, a corner by name (border-top-left-radius), text-align: left
     - a side by its place in a list: padding, margin, inset or border-width of four values whose second and fourth differ, a border-radius
       whose left and right corners differ
   Write the logical name (margin-inline-start, padding-inline: start end, inset-inline). What is meant to stay put says so: a line with a
   :dir() rule, both sides of one thing (left: 0 with right: 0; left: 50%; an env(safe-area-inset-left)), or a comment "physical: why" on
   the line. The script knows its own known-bad lines and stops if it misses one. */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const words = (v) => { const out = []; let deep = 0, w = ''; for (const c of v.trim() + ' ') { if (c === '(') deep++; if (c === ')') deep--; if (/\s/.test(c) && !deep) { if (w) out.push(w); w = ''; } else w += c; } return out; };
export function physical(css) {
  const out = [], at = (i) => css.slice(0, i).split('\n').length, lines = css.split('\n');
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/"[^"\n]*"|'[^'\n]*'/g, (m) => m[0] + ' '.repeat(m.length - 2) + m[0]);
  for (const r of bare.matchAll(/([^{};]*)\{([^{}]*)\}/g)) {
    const sel = r[1], from = r.index + r[1].length + 1, list = [...r[2].matchAll(/([\w-]+)\s*:\s*([^;]+)/g)];
    const has = (p) => (list.find((d) => d[1] === p) || [])[2];
    for (const d of list) {
      const p = d[1], v = d[2].trim(), n = at(from + d.index), whole = lines.slice(n - 1, n - 1 + d[0].split('\n').length).join(' ');
      if (/:dir\(/.test(sel) || /physical:/.test(whole) || /safe-area-inset-(left|right)/.test(v)) continue;
      const w = words(v.replace(/\s*!important/, ''));
      let why = '';
      if (/^(left|right)$/.test(p) && v !== 'auto' && v !== '50%' && (has('left') || '').trim() !== (has('right') || '-').trim()) why = p;
      else if (/^(margin|padding|scroll-margin|scroll-padding)-(left|right)$|^border-(left|right)(-|$)|^border-(top|bottom)-(left|right)-radius$/.test(p)) why = p;
      else if (/^(text-align|float|clear)$/.test(p) && /^(left|right)$/.test(v)) why = `${p}: ${v}`;
      else if (/^(padding|margin|inset|border-width|scroll-padding|scroll-margin)$/.test(p) && w.length === 4 && w[1] !== w[3]) why = `${p} with one value for the right (${w[1]}) and another for the left (${w[3]})`;
      else if (p === 'border-radius' && !/\//.test(v.replace(/\([^()]*(\([^()]*\))*[^()]*\)/g, '')) && ((w.length === 4 && !(w[0] === w[1] && w[2] === w[3])) || w.length === 2 || w.length === 3)) why = 'border-radius whose left and right corners differ';
      if (why) out.push([n, sel.trim().replace(/\s+/g, ' ').slice(-70), why]);
    }
  }
  return out;
}
const BAD = ['.a{padding:0 4px 0 8px}', '.a{margin-left:4px}', '.a{left:0;top:0}', '.a{text-align:right}', '.a{border-radius:4px 0 0 4px}', '.a{border-top-left-radius:0}', '.a{inset:0 auto 0 0}', '.a{padding:0 var(--x) 0 calc(var(--y) * 2)}'];
const GOOD = ['.a{padding:0 4px;padding-inline:8px 4px}', '.a{left:0;right:0}', '.a{left:50%}', '.a:dir(rtl){inset:0 auto 0 0}', '.a{border-radius:4px 4px 0 0}', '.a{left:0} /* physical: moved by a script */', '.a{padding-left:max(4px,env(safe-area-inset-left,0px))}'];
for (const b of BAD) if (!physical(b).length) { console.error(`check-logical self-test: misses ${b}`); process.exit(1); }
for (const g of GOOD) if (physical(g).length) { console.error(`check-logical self-test: flags ${g}`); process.exit(1); }

let hits = 0, files = 0;
const look = (f, css, plus = 0) => { files++; for (const [n, sel, why] of physical(css)) { hits++; console.error(`${f}:${n + plus}: ${sel} { ${why} }`); } };
for (const d of readdirSync(join(root, 'components'))) { const f = `components/${d}`; if (d === '_example' || d === 'assets' || d.includes('.')) continue; for (const c of readdirSync(join(root, f))) if (c.endsWith('.css')) look(`${f}/${c}`, readFileSync(join(root, f, c), 'utf8')); }
for (const t of readdirSync(join(root, 'templates'))) if (t.endsWith('.html')) { const h = readFileSync(join(root, 'templates', t), 'utf8'); for (const m of h.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) look(`templates/${t}`, m[1], h.slice(0, m.index).split('\n').length - 1); }
if (hits) { console.error(`\n${hits} side(s) named left or right: write the logical property, or say why it stays put ("physical: …").`); process.exit(1); }
console.log(`check-logical: ${files} stylesheets, every side is named by the direction of the text`);
