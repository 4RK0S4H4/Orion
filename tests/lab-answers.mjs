#!/usr/bin/env node
/* A review lab's answers (round 0079): every option card on the page can be picked by a tap at 390 wide (touch), shows as picked, is
   saved, and Copy Answers names the option by its current label. It fails when a card's pick has no entry in explore/lib/questions.js
   (the lab and questions.js out of step: the owner's tap on E came out as A) and when a questions.js option has no card.
     node tests/lab-answers.mjs [explore/review-touch-glass.html ...]   (default: the Touch Glass, Glass Places, Glide Between Stops, Color Fit, The Look and later labs) */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import * as Q from '../skill/orion/scripts/quiet.mjs';   /* waits on the page's own state, not fixed sleeps (issue #30) */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let pw; try { pw = await import('playwright'); } catch { pw = createRequire(join(root, 'x.js'))('playwright'); }
const pages = process.argv.slice(2).filter((a) => !a.startsWith('--')); if (!pages.length) pages.push('explore/review-touch-glass.html', 'explore/review-glass-places.html', 'explore/review-stop-glide.html', 'explore/review-color-fit.html', 'explore/review-nav-selection.html', 'explore/review-look.html', 'explore/feel-content-first.html', 'explore/sites-3.html', 'explore/motion-3.html', 'explore/review-feel.html', 'explore/review-glass-numbers.html', 'explore/review-focus-fill.html', 'explore/review-app-pieces.html', 'explore/review-selection.html', 'explore/review-mono-selection.html', 'explore/native-chrome.html');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => { const f = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise((r) => server.listen(0, r));
const browser = await pw.chromium.launch();
let bad = 0; const fail = (m) => { bad++; console.log('FAIL', m); };
for (const rel of pages) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => fail(rel + ' page error: ' + e.message));
  await Q.arm(pg); await pg.goto(`http://localhost:${server.address().port}/${rel}`); await Q.ready(pg);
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
    await card.locator('.rv-head').tap(); await Q.quiet(pg);
    if ((await card.getAttribute('aria-checked')) !== 'true') fail(`${rel}: tapping ${spec} did not select it`);
    await pg.locator('[data-copy-page]').scrollIntoViewIfNeeded(); await pg.locator('[data-copy-page]').tap(); await Q.quiet(pg);
    const text = await pg.evaluate(() => navigator.clipboard.readText());
    const line = text.split('\n').find((l) => l.startsWith('- ' + q.label + ':')) || '';
    if (!line.includes(`${v} (${o.label})`)) fail(`${rel}: ${spec} copied as "${line}", wanted "${v} (${o.label})"`);
  }
  // every question has its own Notes field right under its option cards; what is typed is saved, copied under the answer and kept
  for (const q of demo.questions) {
    const nf = pg.locator(`.rv-qnote[data-qnote="${q.id}"] textarea`);
    if ((await nf.count()) !== 1) { fail(`${rel}: question ${q.id} has ${await nf.count()} Notes fields`); continue; }
    const under = await nf.evaluate((t, id) => { const g = t.closest('.rv-qnote').previousElementSibling; return !!g && (g.classList.contains('rv-group') || !!g.querySelector('.rv-opt')) && (!document.querySelector('.rv-card[data-pick^="' + id + ':"]') || g.classList.contains('rv-group')); }, q.id);
    if (!under) fail(`${rel}: question ${q.id}: the Notes field is not right under its options`);
    await nf.scrollIntoViewIfNeeded(); await nf.tap(); await nf.fill('note for ' + q.id); await Q.quiet(pg);
    await pg.locator('[data-copy-page]').scrollIntoViewIfNeeded(); await pg.locator('[data-copy-page]').tap(); await Q.quiet(pg);
    const lines = (await pg.evaluate(() => navigator.clipboard.readText())).split('\n'), at = lines.findIndex((l) => l.startsWith('- ' + q.label + ':'));
    if (at < 0 || lines[at + 1] !== '  Notes: note for ' + q.id) fail(`${rel}: ${q.id} note not copied right under its answer (got "${lines[at + 1]}")`);
  }
  // the button beside it copies every quiz answered so far (Orion's own Copy All once took it over and copied nothing)
  await pg.evaluate(() => navigator.clipboard.writeText('-'));
  const all = pg.locator('#answers [data-rv-copy-all]'); await all.scrollIntoViewIfNeeded(); await all.tap(); await Q.quiet(pg);
  const every = await pg.evaluate(() => navigator.clipboard.readText());
  if (!every.includes(demo.title + ':') || !every.includes('  Notes: note for ' + demo.questions[0].id)) fail(`${rel}: Copy All Quizzes copied "${every.slice(0, 60)}"`);
  // saved: reload and the last pick of each question is still selected
  await pg.reload(); await Q.ready(pg);
  for (const q of demo.questions) { const n = await pg.locator(`.rv-card[data-pick^="${q.id}:"][aria-checked="true"]`).count(); if (n !== 1) fail(`${rel}: after reload question ${q.id} has ${n} picked cards`); }
  for (const q of demo.questions) { const v = await pg.locator(`.rv-qnote[data-qnote="${q.id}"] textarea`).inputValue(); if (v !== 'note for ' + q.id) fail(`${rel}: after reload the note of ${q.id} is "${v}"`); }
  console.log(`${rel}: ${picks.length} option cards tapped, copied and reloaded`);
  await ctx.close();
}
await browser.close(); server.close();
process.exit(bad ? 1 : 0);
