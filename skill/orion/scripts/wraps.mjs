/* The four elements Orion used to add around a page's own markup, written into the markup (Orion 3.0, decision 0138): a script
   that moves what a page or a framework wrote breaks the framework's next change. upgrade.mjs uses it on an app's pages; on its own:
     node wraps.mjs [--write] page.html …      lists (or writes) what is missing
   - a .s4-table with no .s4-table-wrap around it                       <div class="s4-table-wrap"><table …>
   - a .s4-tab's bare words                                             <button class="s4-tab"><span class="s4-tab-label">Bills</span></button>
   - a .s4-slider[data-value="heading"]'s label, output, number field   <div class="s4-slider-head"><label>… <output>…</div><input type="range">
   - a .s4-tag-input's input                                            <div class="s4-tag-input-row"><input></div>
   HTML text in, HTML text out: only what is missing is added, the rest stays byte for byte. Markup inside a script is not read. */
import { writeFileSync } from 'node:fs';
import { started, words, quit, read } from './cli.mjs';

const VOID = new Set('area base br col embed hr img input link meta source track wbr'.split(' '));
/* a small tree with the place of every tag in the text; a tag left open ends where its parent does */
function tree(t) {
  const top = { tag: '', attr: {}, kids: [], from: 0, inner: 0, end: t.length, to: t.length }; let at = top;
  const re = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<[!?][^>]*>|<\/([a-zA-Z][\w:-]*)[^>]*>|<([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  for (let m; (m = re.exec(t));) {
    if (m[1]) {
      const tag = m[1].toLowerCase(); let x = at; while (x.up && x.tag !== tag) x = x.up;
      if (!x.up) continue;
      for (let y = at; y !== x; y = y.up) y.end = y.to = m.index;
      x.end = m.index; x.to = re.lastIndex; at = x.up;
    } else if (m[2]) {
      const tag = m[2].toLowerCase(), attr = {};
      for (const a of m[3].matchAll(/([^\s=/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g)) attr[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? '';
      const n = { tag, attr, up: at, kids: [], from: m.index, inner: re.lastIndex, end: re.lastIndex, to: re.lastIndex }; at.kids.push(n);
      if (/^(script|style|textarea|title)$/.test(tag)) { const e = t.slice(re.lastIndex).search(new RegExp(`</${tag}\\s*>`, 'i')); if (e >= 0) { n.end = re.lastIndex + e; re.lastIndex = n.to = t.indexOf('>', n.end) + 1; } }
      else if (!VOID.has(tag) && !/\/\s*$/.test(m[3])) { at = n; n.end = n.to = t.length; }
    }
  }
  return top;
}
const has = (n, c) => (' ' + (n.attr.class || '').replace(/\s+/g, ' ') + ' ').includes(` ${c} `);
const above = (n, c) => { for (let x = n.up; x; x = x.up) if (has(x, c)) return true; return false; };
const all = (n, out = []) => { for (const k of n.kids) { out.push(k); all(k, out); } return out; };
const typed = (n) => n.tag === 'input' && n.attr.type !== 'hidden';
const isNumber = (n) => n.tag === 'input' && (n.attr.type === 'number' || /^(numeric|decimal)$/.test(n.attr.inputmode || ''));

/* what is missing: [{ line, what, cuts: [[from, to, text]] }] */
function missing(t) {
  const out = [], line = (i) => t.slice(0, i).split('\n').length, put = (i, s) => [i, i, s];
  for (const n of all(tree(t))) {
    if (n.tag === 'table' && has(n, 's4-table') && !above(n, 's4-table-wrap')) out.push({ line: line(n.from), what: 's4-table-wrap', cuts: [put(n.from, '<div class="s4-table-wrap">'), put(n.to, '</div>')] });
    if (has(n, 's4-tab') && !all(n).some((k) => has(k, 's4-tab-label'))) {
      const cuts = []; let i = n.inner;
      for (const k of [...n.kids, { from: n.end, to: n.end }]) {
        const s = t.slice(i, k.from).replace(/<!--[\s\S]*?-->/g, (c) => ' '.repeat(c.length)), w = s.trim();
        if (w) { const a = i + s.indexOf(w); cuts.push(put(a, '<span class="s4-tab-label">'), put(a + w.length, '</span>')); }
        i = k.to;
      }
      if (cuts.length) out.push({ line: line(n.from), what: 's4-tab-label', cuts });
    }
    if (has(n, 's4-slider') && n.attr['data-value'] === 'heading' && !n.kids.some((k) => has(k, 's4-slider-head'))) {
      const label = n.kids.find((k) => k.tag === 'label'), value = [n.kids.find((k) => k.tag === 'output'), n.kids.find((k) => k.attr.type !== 'range' && isNumber(k))], move = [label, ...value].filter(Boolean);
      if (move.length) out.push({ line: line(n.from), what: 's4-slider-head', cuts: [put(n.inner, `<div class="s4-slider-head">${move.map((k) => t.slice(k.from, k.to)).join('')}</div>`), ...move.map((k) => [k.from, k.to, ''])] });
    }
    if (has(n, 's4-tag-input') && !n.kids.some((k) => has(k, 's4-tag-input-row'))) {
      const i = n.kids.find(typed); if (i) out.push({ line: line(i.from), what: 's4-tag-input-row', cuts: [put(i.from, '<div class="s4-tag-input-row">'), put(i.to, '</div>')] });
    }
  }
  return out;
}
/* -> { text, added: [{ line, what }] } */
export function wraps(t) {
  if (!/\bs4-(table|tab|slider|tag-input)\b/.test(t)) return { text: t, added: [] };
  const added = missing(t); let text = t;
  /* from the end, so earlier places stay right; at one place an end goes before a start */
  added.flatMap((a) => a.cuts).map((c, i) => [...c, i]).sort((a, b) => b[0] - a[0] || b[1] - a[1] || (a[2].startsWith('</') ? 1 : 0) - (b[2].startsWith('</') ? 1 : 0) || b[3] - a[3]).forEach(([a, b, s]) => { text = text.slice(0, a) + s + text.slice(b); });
  return { text, added: added.map(({ line, what }) => ({ line, what })) };
}

if (started(import.meta.url)) {
  const usage = 'Usage: node wraps.mjs page.html [more.html] [--write]', { has, rest } = words(usage, { flags: ['--write'] }), write = has('--write'); let n = 0;
  if (!rest.length) quit(usage);
  for (const [f, t] of rest.map((f) => [f, read(f)])) {
    const r = wraps(t); n += r.added.length;
    r.added.forEach((a) => console.log(`${f}:${a.line}  ${write ? 'wrote' : 'needs'} ${a.what}`));
    if (write && r.added.length) writeFileSync(f, r.text);
  }
  if (n && !write) process.exitCode = 1;
}
