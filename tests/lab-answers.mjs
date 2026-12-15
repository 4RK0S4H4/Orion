#!/usr/bin/env node
/* A review lab's answers (round 0079): every option card on the page can be picked by a tap at 390 wide (touch), shows as picked, is
   saved, and Copy Answers names the option by its current label. It fails when a card's pick has no entry in explore/lib/questions.js
   (the lab and questions.js out of step: the owner's tap on E came out as A) and when a questions.js option has no card.
     node tests/lab-answers.mjs [explore/review-touch-glass.html ...]   (default: the Touch Glass, Glass Places, Glide Between Stops and Color Fit labs) */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let pw; try { pw = await import('playwright'); } catch { pw = createRequire(join(root, 'x.js'))('playwright'); }
const pages = process.argv.slice(2).filter((a) => !a.startsWith('--')); if (!pages.length) pages.push('explore/review-touch-glass.html', 'explore/review-glass-places.html', 'explore/review-stop-glide.html', 'explore/review-color-fit.html', 'explore/review-feel.html', 'explore/review-glass-numbers.html', 'explore/review-focus-fill.html', 'explore/review-app-pieces.html');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => { const f = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise((r) => server.listen(0, r));
const browser = await pw.chromium.launch();
let bad = 0; const fail = (m) => { bad++; console.log('FAIL', m); };
for (const rel of pages) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => fail(rel + ' page error: ' + e.message));
  await pg.goto(`http://localhost:${server.address().port}/${rel}`); await pg.waitForTimeout(600);
  const demo = await pg.evaluate(() => { const id = (S4_REVIEW_DEMOS.filter((d) => location.pathname.split('/').pop() === d.href.split('/').pop())[0] || {}).id; return S4_REVIEW_DEMOS.filter((d) => d.id === id)[0]; });
  if (!demo) { fail(rel + ': no entry in questions.js'); continue; }
  const picks = await pg.$$eval('.rv-card[data-pick]', (els) => els.map((e) => e.dataset.pick));
  const want = []; demo.questions.forEach((q) => q.options.forEach((o) => { if (o.v !== 'Other') want.push(q.id + ':' + o.v); }));
  picks.filter((p) => !want.includes(p)).forEach((p) => fail(`${rel}: card "${p}" has no option in questions.js`));
  want.filter((p) => !picks.includes(p)).forEach((p) => fail(`${rel}: option "${p}" in questions.js has no card`));
  for (const spec of picks) {
    const [qid, v] = [spec.slice(0, spec.indexOf(':')), spec.slice(spec.indexOf(':') + 1)];
    const q = demo.questions.find((x) => x.id === qid), o = q && q.options.find((x) => x.v === v); if (!o) continue;
    const card = pg.locator(`.rv-card[data-pick="${spec}"]`); await card.scrollIntoViewIfNeeded();
    await card.locator('.rv-head').tap(); await pg.waitForTimeout(150);
    if ((await card.getAttribute('aria-checked')) !== 'true') fail(`${rel}: tapping ${spec} did not select it`);
    await pg.locator('[data-copy-page]').scrollIntoViewIfNeeded(); await pg.locator('[data-copy-page]').tap(); await pg.waitForTimeout(250);
    const text = await pg.evaluate(() => navigator.clipboard.readText());
    const line = text.split('\n').find((l) => l.startsWith('- ' + q.label + ':')) || '';
    if (!line.includes(`${v} (${o.label})`)) fail(`${rel}: ${spec} copied as "${line}", wanted "${v} (${o.label})"`);
  }
  // saved: reload and the last pick of each question is still selected
  await pg.reload(); await pg.waitForTimeout(600);
  for (const q of demo.questions) { const n = await pg.locator(`.rv-card[data-pick^="${q.id}:"][aria-checked="true"]`).count(); if (n !== 1) fail(`${rel}: after reload question ${q.id} has ${n} picked cards`); }
  console.log(`${rel}: ${picks.length} option cards tapped, copied and reloaded`);
  await ctx.close();
}
await browser.close(); server.close();
process.exit(bad ? 1 : 0);
