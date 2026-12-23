#!/usr/bin/env node
/* Round 142's probe (GitHub #37; it ran in CI on a throwaway branch, kept as the record): which selector forms Chromium's
   ::-webkit-scrollbar parts honour, at rest, with the pointer on the scroller and on the thumb itself, before Orion writes them
   for every scroller. Classic scrollbars (--hide-scrollbars dropped), 1x, light, white page. Each case is its own page.
   Prints PROBE <json> lines. node docs/history/round-0142/probe.mjs [--engine=chromium|webkit|firefox] */
import { createRequire } from 'node:module';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
let pw; try { pw = await import('playwright'); } catch { pw = createRequire(join(root, 'x.js'))('playwright'); }
const ENGINE = ((process.argv.find((a) => a.startsWith('--engine=')) || '').slice(9)) || 'chromium';
const browser = await pw[ENGINE].launch(ENGINE === 'chromium' ? { args: ['--disable-lcd-text'], ignoreDefaultArgs: ['--hide-scrollbars'] } : {});
console.log(ENGINE, browser.version());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ctx = await browser.newContext({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 1, colorScheme: 'light' });
const px = await ctx.newPage(); await px.setContent('<canvas width="40" height="40"></canvas>');
const read = async (buf) => px.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.querySelector('canvas').getContext('2d'); c.clearRect(0, 0, 40, 40); c.drawImage(i, 0, 0); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3)[0]; }, buf.toString('base64'));
const page = await ctx.newPage();

/* the shared pill: P(sel) gives the rules for a prefix written before each part */
const pill = (pre, hoverPre = pre) => `
  ${pre}::-webkit-scrollbar { width: 10px; height: 10px; background: transparent; }
  ${pre}::-webkit-scrollbar-button { display: none; }
  ${pre}::-webkit-scrollbar-track { background: transparent; }
  ${pre}::-webkit-scrollbar-corner { background: transparent; }
  ${pre}::-webkit-scrollbar-thumb { --p: inherit; background: var(--p); background-clip: padding-box; border: 2px solid transparent; border-radius: 9999px; min-block-size: 32px; }
  ${hoverPre}::-webkit-scrollbar-thumb:hover { background-color: #000; border-width: 1px; }`;
const CASES = {
  /* U: everything universal; the paint a registered color that does not inherit, the thumb pulls it with inherit; the scroller's
     own :hover sets it; a universal transition */
  U: `@property --p { syntax: '<color>'; inherits: false; initial-value: transparent; }
      ${pill('')} :where(*) { transition: --p 600ms linear; } :where(:hover) { --p: #808080; } :where([data-on]) { --p: #808080; }`,
  /* UI: as U, the color inherits (no inherit on the thumb needed) */
  UI: `@property --p { syntax: '<color>'; inherits: true; initial-value: transparent; }
      ${pill('').replace('--p: inherit; ', '')} :where(*) { --p: transparent; transition: --p 600ms linear; } :where(:hover) { --p: #808080; }`,
  /* N: the dial excluded by :where(:not(...)) on every part, the thumb's hover universal */
  N: `@property --p { syntax: '<color>'; inherits: false; initial-value: transparent; }
      ${pill(':where(:not([data-sb="system"], [data-sb="system"] *))', '')} :where(*) { transition: --p 600ms linear; } :where(:hover) { --p: #808080; }`,
  /* NN: as N, and the thumb's hover behind the same :not() */
  NN: `@property --p { syntax: '<color>'; inherits: false; initial-value: transparent; }
      ${pill(':where(:not([data-sb="system"], [data-sb="system"] *))')} :where(*) { transition: --p 600ms linear; } :where(:hover) { --p: #808080; }`,
  /* H: no registered color; the scroller's :hover on the thumb's own selector (instant) */
  H: `${pill('').replace('background: var(--p)', 'background: transparent')} :where(:hover)::-webkit-scrollbar-thumb { background-color: #808080; } ::-webkit-scrollbar-thumb:hover { background-color: #000; }`,
  /* T: as U, and the scroller has a transition of its own in a later rule (does it lose the fade?) */
  T: `@property --p { syntax: '<color>'; inherits: false; initial-value: transparent; }
      ${pill('')} :where(*) { transition: --p 600ms linear; } :where(:hover) { --p: #808080; } #s { transition: opacity 1s; }`,
  /* L: in a cascade layer, as Orion writes it, with the @property outside */
  L: `@property --p { syntax: '<color>'; inherits: false; initial-value: transparent; }
      @layer a, b; @layer a { ${pill('')} :where(*) { transition: --p 600ms linear; } :where(:hover) { --p: #808080; } }`,
  /* M: as L inside @media (hover: hover) and (forced-colors: none) */
  M: `@property --p { syntax: '<color>'; inherits: false; initial-value: transparent; }
      @layer a { @media (hover: hover) and (forced-colors: none) { ${pill('')} :where(*) { transition: --p 600ms linear; } :where(:hover) { --p: #808080; } } }`,
  /* F: the standard properties (Firefox's way; Chromium 121+ too): thin, a colour that fades */
  FO: `@supports not selector(::-webkit-scrollbar) { :where(*) { scrollbar-width: thin; scrollbar-color: transparent transparent; transition: scrollbar-color 600ms linear; } :where(:hover) { scrollbar-color: #808080 transparent; } }`,
  F: `#s, #in, html { scrollbar-width: thin; scrollbar-color: transparent transparent; transition: scrollbar-color 600ms linear; } #s:hover { scrollbar-color: #808080 transparent; }`,
};
const BODY = `<body style="margin:0;background:#fff">
  <div style="block-size:1400px;padding:40px;display:flex;gap:60px;align-items:start">
    <div id="s" style="inline-size:240px;block-size:300px;overflow:auto;background:#fff"><div style="block-size:900px;padding:20px">
      <div id="in" style="inline-size:150px;block-size:120px;overflow:auto;margin-block-start:40px"><div style="block-size:500px"></div></div></div></div>
    <div data-sb="system"><div id="sys" style="inline-size:240px;block-size:300px;overflow:auto;background:#fff"><div style="block-size:900px"></div></div></div>
    <div id="away" style="inline-size:200px;block-size:200px"></div>
  </div></body>`;
const out = {};
for (const [k, css] of Object.entries(CASES)) {
  if (ENGINE !== 'chromium' && !['U', 'F', 'FO', 'L'].includes(k)) continue;
  await page.setContent(`<!doctype html><html><head><style>${css}</style></head>${BODY}</html>`);
  await page.mouse.move(700, 600); await sleep(900);
  const geo = await page.evaluate(() => { const g = (id) => { const e = document.getElementById(id), r = e.getBoundingClientRect(); return { x: r.right, y: r.top, bar: e.offsetWidth - e.clientWidth, h: r.height }; }; return { s: g('s'), in: g('in'), sys: g('sys'), root: innerWidth - document.documentElement.clientWidth }; });
  console.log('GEO '+k+' '+JSON.stringify(geo));
  const at = async (x, y) => { try { return await read(await page.screenshot({ clip: { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)), width: 1, height: 1 } })); } catch (e) { return 'err'; } };
  const tx = geo.s.x - geo.s.bar / 2, ty = geo.s.y + 30;   /* the thumb's middle near the top */
  const cornerY = geo.s.y + 2;                               /* inside the 2px inset: the pill's rounded end leaves it clear */
  const r = { case: k, bars: { s: geo.s.bar, in: geo.in.bar, sys: geo.sys.bar, root: geo.root } };
  r.rest = await at(tx, ty);
  r.rootRest = await at(900 - geo.root / 2, 40);
  /* pointer on the scroller (not the thumb): the fade in, sampled */
  await page.mouse.move(geo.s.x - 120, geo.s.y + 250); const t0 = Date.now(); r.fadeIn = [];
  while (Date.now() - t0 < 1100) { r.fadeIn.push([Date.now() - t0, await at(tx, ty)]); await sleep(90); }
  r.onScroller = await at(tx, ty);
  r.innerWhileOuterHover = await at(geo.in.x - geo.in.bar / 2, geo.in.y + 20);
  r.edgeWhileHover = await at(tx, cornerY);
  /* the pointer on the thumb itself */
  await page.mouse.move(tx - 1, ty); await page.mouse.move(tx, ty, { steps: 3 }); await sleep(200); await page.mouse.move(tx, ty + 1); await sleep(200);
  r.onThumb = await at(tx, ty + 6); r.onThumbEdge = await at(tx, cornerY); r.onThumbSide = await at(geo.s.x - 1, ty + 6);
  /* and away again: the fade out */
  await page.mouse.move(700, 600); const t1 = Date.now(); r.fadeOut = [];
  while (Date.now() - t1 < 1100) { r.fadeOut.push([Date.now() - t1, await at(tx, ty)]); await sleep(90); }
  /* an attribute turns it on (as "while it scrolls"), pointer away */
  if (k === 'U') { await page.evaluate(() => document.getElementById('s').setAttribute('data-on', '')); await sleep(900); r.attrOn = await at(tx, ty); }
  /* the system region (the dial) */
  r.sysThumb = await at(geo.sys.x - geo.sys.bar / 2, geo.sys.y + 40);
  const mid = (s) => s.filter(([, v]) => v > 140 && v < 245).length;
  r.fades = { in: mid(r.fadeIn), out: mid(r.fadeOut) };
  out[k] = r;
  console.log('PROBE ' + JSON.stringify(r));
}
/* ::selection: Chromium's paint of a selection rule on the root and on a descendant */
await page.setContent(`<!doctype html><html><head><style>::selection{background:#00ff00;color:#000}</style></head><body style="margin:0;background:#fff"><p id="p" style="font-size:40px;margin:20px">Selected words here</p></body></html>`);
await page.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.getElementById('p')); getSelection().addRange(r); });
await sleep(200);
const sel = await page.screenshot({ clip: { x: 22, y: 25, width: 1, height: 1 } });
console.log('PROBE-SELECTION ' + JSON.stringify({ g: await px.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.querySelector('canvas').getContext('2d'); c.drawImage(i, 0, 0); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); }, sel.toString('base64')) }));
await browser.close();
