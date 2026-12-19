#!/usr/bin/env node
/* Orion bring-your-own heading face (round 0101, decision 0104). On tests/fixtures/ok-custom-face.html in Chromium:
   data-type-display="custom" with --md-ref-typeface-brand written after the app's own @font-face makes display roles use the
   face, text, labels and buttons stay Inter, the display tracking is zero (a face Inter's tracking was not tuned for), a
   scoped region can go back to a listed face, S4.theme.dials lists "custom", and the runtime path
   (S4.theme({ display })) does the same as the attributes. Usage: node tests/custom-face.mjs */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import * as Q from '../skill/orion/scripts/quiet.mjs';   /* waits on the page's own state, not fixed sleeps (issue #30) */

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  const file = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
let fails = 0;
const expect = (ok, what, got) => { console.log(`  ${ok ? 'ok' : 'FAIL'}  ${what}${ok ? '' : '  got: ' + String(JSON.stringify(got)).slice(0, 300)}`); if (!ok) fails++; };
const browser = await pw.chromium.launch();
const p = await (await browser.newContext({ viewport: { width: 390, height: 800 } })).newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
await Q.arm(p); await p.goto('http://127.0.0.1:' + server.address().port + '/tests/fixtures/ok-custom-face.html'); await Q.ready(p);
const fam = (id) => p.evaluate((i) => { const c = getComputedStyle(document.getElementById(i)); return { f: c.fontFamily, ls: c.letterSpacing }; }, id);
console.log('a custom display face');
const h = await fam('h'), t = await fam('t'), b = await fam('b'), h2 = await fam('h2');
expect(/^"?Brand Display"?/.test(h.f), 'the headline uses the face', h);
expect(h.ls === '0px' || h.ls === 'normal', 'display tracking is zero for a face Inter was not tuned for', h);
expect(/^"?Inter/.test(t.f) && /^"?Inter/.test(b.f), 'body text and a button stay Inter', [t, b]);
expect(!/Brand Display/.test(h2.f), 'a region set back to a listed face leaves the custom one', h2);
expect(await p.evaluate(() => document.fonts.check('700 32px "Brand Display"')), 'the face loaded from the app\'s own @font-face');
expect(await p.evaluate(() => S4.theme.dials['data-type-display'].includes('custom') || JSON.stringify(S4.theme.dials).includes('custom')), 'S4.theme.dials lists custom');
await p.evaluate(() => S4.theme({ display: '"Other Face", Inter, system-ui, sans-serif' }));
expect(/^"?Other Face/.test((await fam('h')).f), 'S4.theme({ display }) at run time sets the same face');
expect(await p.evaluate(() => document.documentElement.getAttribute('data-type-display') === 'custom'), 'and writes data-type-display="custom"');
expect(errs.length === 0, 'no console errors or warnings', errs);
await browser.close(); server.close();
console.log(fails ? `\n${fails} failed.` : '\nCustom face proofs passed.'); process.exit(fails ? 1 : 0);
