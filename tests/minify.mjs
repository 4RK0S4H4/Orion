/* The order of declarations in the .min files (decision 0149). Order decides which of two declarations wins, so this holds that none
   can win that did not before, in any browser and any state:
   1. known-bad rules: a shorthand and its part, a fallback and the line above it, logical and physical, a prefixed name, an unknown one,
      a lost line; each swap is refused, and the order itself leaves each alone;
   2. every rule of the stylesheet, read before and after: the same lines, and in each family the same sequence;
   3. the families are right: what a browser says each property sets is set by no other family (each browser checks what it knows);
   4. a value written shorter, and a property under its older name (width for inline-size), is the same to the browser.
   In 2 also: rules with one head that stand apart become one only when nothing between them could meet theirs (round 156).
   2 also runs inside every build, which stops on it. Usage: node tests/minify.mjs [--browser=firefox|webkit] */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { FAMILIES, declarations, familyOf, gather, inOrder, lineUp, sameWinners, tight } from '../scripts/minify.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), which = (process.argv.find((a) => a.startsWith('--browser=')) || '=chromium').split('=')[1];
let pw; try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
let fails = 0; const expect = (ok, what, got) => { if (!ok) fails++; console.log(`  ${ok ? ' ok ' : 'FAIL'}  ${what}${ok || got === undefined ? '' : '  got: ' + JSON.stringify(got).slice(0, 600)}`); };

console.log('1. known-bad');
const BAD = ['padding:0;padding-left:4px', 'border:0;border-color:red', 'height:100vh;height:100dvh', 'margin-inline-start:1px;margin-left:2px', 'inline-size:1px;width:2px', 'top:0;inset:auto', '-webkit-mask:none;mask:none', '-webkit-backdrop-filter:none;backdrop-filter:blur(8px)',
  'border-radius:0;border-start-start-radius:4px', 'overflow:hidden;overflow-x:clip', 'background:red;background-color:color-mix(in srgb,red,blue)', 'flex:1;flex-basis:0', 'gap:0;row-gap:1px', 'place-items:center;align-items:end', 'transition:none;transition-delay:1s', 'animation:none;animation-timing-function:linear',
  'text-wrap:wrap;white-space:nowrap', 'container:a/size;container-type:normal', 'list-style:none;list-style-type:disc', '--a:1;--a:2', 'font:inherit;font-size:1px', 'font-size:1px;font:inherit', 'all:unset;color:red', 'grid:none;grid-area:a', 'made-up:1;color:red', 'padding:0!important;padding-left:4px'];
expect(BAD.every((b) => { const d = declarations(b); return sameWinners(d, [d[1], d[0]]); }), `${BAD.length} swaps that change a winner, all refused`, BAD.filter((b) => { const d = declarations(b); return !sameWinners(d, [d[1], d[0]]); }));
const kept = (b) => { const d = declarations('display:grid;' + b + ';color:blue'), a = declarations(inOrder('x{display:grid;' + b + ';color:blue}').slice(2, -1)), [x, y] = declarations(b); return a.length === d.length && a.indexOf(x) < a.indexOf(y); };
expect(BAD.every(kept), 'and the order leaves each as it was written, also between other lines', BAD.filter((b) => !kept(b)));
expect(sameWinners(['color:red', 'top:0'], ['color:red']) && !sameWinners(['color:red', 'top:0'], ['top:0', 'color:red']), 'a lost line is refused, two that cannot touch may change places');

console.log('2. the stylesheet');
const src = readFileSync(join(root, 'components/orion.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/("|')(?:\\.|(?!\1)[^\\])*\1/g, '"s"').replace(/\s+/g, ' ');
const rules = [...src.matchAll(/([^{};]*)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), declarations(m[2]).map((d) => d.trim()).filter(Boolean)]);
let moved = 0; const wrong = rules.filter(([s, d]) => { const o = declarations(inOrder(`x{${d.join(';')}}`).slice(2, -1)); if (o.join(';') !== d.join(';')) moved++; return sameWinners(d, o); });
expect(rules.length > 2500 && moved > 500 && !wrong.length, `${rules.length} rules, ${moved} with lines in another place, every winner the same`, wrong.map((w) => w[0]).slice(0, 5));
const names = new Set(rules.flatMap(([, d]) => d.map((x) => x.slice(0, x.indexOf(':')).trim())).filter((p) => !p.startsWith('--')));
console.log(`        left as written, being in no family: ${[...names].filter((p) => familyOf(p) === -1).join(', ')}`);
const APART = ['.a{color:red}.b{color:blue}.a{color:green}', '@media(hover:hover){.a{top:0}}.b{inset:auto}@media(hover:hover){.c{left:0}}', '.a{--x:1}.b{--x:2}.a{--x:3}', '.a{color:red}.b{made-up:1}.a{top:0}', '@layer x{.a{color:red}}@layer y{.b{top:0}}@layer x{.c{gap:0}}', '.a{color:red}@font-face{font-family:x}.a{top:0}'];
expect(APART.every((c) => gather(c) === c), `${APART.length} rules or blocks with one head that must stay apart do`, APART.filter((c) => gather(c) !== c));
expect(gather('.a{color:red}.b{top:0}.a{gap:0}') === '.a{color:red;gap:0}.b{top:0}' && gather('@media(hover:hover){.a{top:0}}.b{color:red}@media(hover:hover){.c{left:0}}') === '@media(hover:hover){.a{top:0}.c{left:0}}.b{color:red}', 'and two with nothing between them that could meet theirs become one');
expect([...lineUp('.a{color:red}.b{color:blue}').values()].join() !== [...lineUp('.b{color:blue}.a{color:red}').values()].join(), 'the build\'s own proof sees a line that changed places');
expect(inOrder('x{--md-sys-color-b:#222;--md-sys-color-a:#333;--md-sys-color-c:#222}') === 'x{--md-sys-color-b:#222;--md-sys-color-c:#222;--md-sys-color-a:#333}' && inOrder('x{--md-sys-color-b:#3;--md-sys-color-a:#2;--md-sys-color-b:#1}') === 'x{--md-sys-color-b:#3;--md-sys-color-a:#2;--md-sys-color-b:#1}', 'color roles stand by value, and as written when one is set twice');

console.log('3. the families, asked of ' + which);
const all = FAMILIES.flat(); expect(new Set(all).size === all.length, 'each property is in one family');
const b = await pw[which].launch(), page = await b.newPage(); await page.setContent('<!doctype html><link rel="icon" href="data:,"><body>');
const sets = await page.evaluate((all) => Object.fromEntries(all.flatMap((p) => [p, '-webkit-' + p, '-moz-' + p]).map((p) => { const e = document.createElement('i'); e.style.setProperty(p, 'inherit'); return [p, [...e.style]]; }).filter((x) => x[1].length)), all);
const PHYS = [[/inline-size/, 'width'], [/block-size/, 'height'], [/block-start/, 'top'], [/block-end/, 'bottom'], [/inline-start/, 'left'], [/inline-end/, 'right'], [/^inset-/, ''], [/-start-start-/, '-top-left-'], [/-start-end-/, '-top-right-'], [/-end-start-/, '-bottom-left-'], [/-end-end-/, '-bottom-right-'], [/^overflow-inline/, 'overflow-x'], [/^overflow-block/, 'overflow-y'], [/^overscroll-behavior-inline/, 'overscroll-behavior-x'], [/^overscroll-behavior-block/, 'overscroll-behavior-y']];
const phys = (l) => PHYS.reduce((s, [r, to]) => s.replace(r, to), l.replace(/^-(webkit|moz)-/, ''));
const by = new Map(); for (const [p, l] of Object.entries(sets)) for (const x of l) { const k = phys(x); if (!by.has(k)) by.set(k, new Map()); by.get(k).set(familyOf(p), p); }
const shared = [...by].filter(([, f]) => f.size > 1).map(([l, f]) => l + ' is set by ' + [...f.values()].join(' and '));
expect(!shared.length && Object.keys(sets).length > 180, `${Object.keys(sets).length} names it knows set ${by.size} longhands, none from two families`, shared);

console.log('4. shorter values');
const pairs = [...new Set(rules.flatMap(([, d]) => d))].filter((d) => !d.startsWith('--')).map((d) => [d, tight(d.replace(/ \* /g, '*'))]).filter(([a, b]) => a !== b);
await page.addStyleTag({ content: readFileSync(join(root, 'components/orion.tokens.min.css'), 'utf8').replace(/@font-face\{[^}]*\}/g, '') });
const differ = await page.evaluate((pairs) => {   /* with Orion's own tokens; a component's private names get a color or a length */
  const box = document.createElement('div'), e = document.createElement('i'), top = getComputedStyle(document.documentElement); box.append(e); document.body.append(box);
  new Set(pairs.flatMap((p) => p[0].match(/--[\w-]+/g) || [])).forEach((n) => { if (!top.getPropertyValue(n)) box.style.setProperty(n, /bg|fg|color|outline|tint|fill|on-/.test(n) ? 'rgb(1 2 3)' : '7px'); });
  let real = 0; const plain = [...getComputedStyle(e)], base = plain.map((k) => getComputedStyle(e).getPropertyValue(k)).join(), read = (d) => { e.style.cssText = d; const c = getComputedStyle(e); return [...c].map((k) => c.getPropertyValue(k)).join(); };
  const out = pairs.filter(([a, b]) => { const x = read(a); if (x !== base) real++; return x !== read(b); }); return { real, out: out.map((x) => x[0]) };
}, pairs);
expect(pairs.length > 100 && differ.real > pairs.length / 2 && !differ.out.length, `${pairs.length} values, ${differ.real} of them to be seen on a plain element: the browser computes the same from both`, differ);
await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nall good'); process.exit(fails ? 1 : 0);
