import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { try { pw = createRequire(execSync('npm root -g') + '/x.js')('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/x.js')('playwright'); } }
const which = process.argv[2] || 'webkit', b = await pw[which].launch();
const N = ':not([hidden], [hidden] *)', IN = '{ --s: ; } .rail { --s: inherit; --t: var(--s); } .fab { --x: var(--t) red; background: var(--x, blue); }';
const V = {
  'A chained has, as built': `.app:has(> .rail > .fab, > .rail > * > .fab):has(.c .btn${N}) ${IN}`,
  'B one has': `.app:has(.c .btn${N}) ${IN}`,
  'C one has, no hidden *': `.app:has(.c .btn:not([hidden])) ${IN}`,
  'D has -> plain color var': `.app:has(.c .btn${N}) { --s: red; } .rail { --t: var(--s); } .fab { background: var(--t, blue); }`,
  'E no re-declare at the rail': `.app:has(.c .btn${N}) { --s: ; } .fab { --x: var(--s) red; background: var(--x, blue); }`,
  'F old: subject is the fab': `.app:has(.c .btn${N}) .rail .fab { background: red; } .fab { background: blue; }`,
  'G subject itself': `.app:has(.c .btn${N}) { background: red; } .fab { background: blue; }`,
  'H rail as a sibling': `.rail:has(~ .c .btn${N}) { background: red; }`,
  'I has -> var, app has inherited color': `.app:has(.c .btn${N}) { color: red; } .fab { background: currentColor; }`,
  'J D with ~ under initial at the children': `.app:has(.c .btn${N}) { --s: red; } .app > * { --s: initial; } .app > .rail { --s: inherit; } .fab { background: var(--s, blue); }`,
  'K A plus a rule on the app for hidden': `.app:has(> .rail > .fab, > .rail > * > .fab):has(.c .btn${N}) ${IN} .app:has(.c [hidden]) { --z: 1; }`,
};
for (const [k, css] of Object.entries(V)) for (const how of ['hidden on an ancestor', 'hidden on the button', 'button added']) {
  const p = await b.newPage(); await p.setContent(`<style>${css}</style><div class="app"><nav class="rail"><div><button class="fab">F</button></div></nav><main class="c"><div id="box" ${how[7] === 'o' && how.includes('anc') ? 'hidden' : ''}>${how === 'button added' ? '' : `<button class="btn" id="bt" ${how.includes('the button') ? 'hidden' : ''}>B</button>`}</div></main></div>`);
  const r = await p.evaluate(async (how) => {
    const f = () => ['.app', '.rail', '.fab'].map((s) => getComputedStyle(document.querySelector(s))).map((g) => g.backgroundColor.replace('rgba(0, 0, 0, 0)', '-').replace('rgb(255, 0, 0)', 'RED').replace('rgb(0, 0, 255)', 'blue')).join('/'), w = () => new Promise((r) => setTimeout(r, 60)), out = [f()];
    const on = (v) => { if (how === 'button added') { box.innerHTML = v ? '<button class="btn">B</button>' : ''; } else (how.includes('anc') ? box : bt).hidden = !v; };
    on(true); await w(); out.push(f()); on(false); await w(); out.push(f()); return out;
  }, how);
  console.log(`P| ${which} ${k} | ${how} | ${r.join(' -> ')}`); await p.close();
}
await b.close();
