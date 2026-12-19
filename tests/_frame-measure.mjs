/* TEMPORARY (round 126): measures the Pay From fieldset in explore/selection-frame.html at 390, with the fix and with the
   removed lab rules put back, so the cause and the fix show in the CI log. Removed before the round is published. */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let pw; try { pw = await import('playwright'); } catch { pw = createRequire(join(root, 'x.js'))('playwright'); }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const server = createServer((req, res) => { const f = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); });
await new Promise((r) => server.listen(0, r));
const browser = await pw.chromium.launch();
const OLD = `@layer s4.components { :where(fieldset)[data-sel="radio"] { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s4-space-1) var(--s4-space-4); margin: 0; padding: 0; border: 0; min-inline-size: 0; } }`;
let bad = 0;
for (const [name, css] of [['fixed', ''], ['old lab rules put back', OLD]]) for (const theme of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const pg = await ctx.newPage();
  await pg.goto(`http://localhost:${server.address().port}/explore/selection-frame.html?s=pick&theme=${theme}`);
  if (css) await pg.addStyleTag({ content: css });
  await pg.waitForTimeout(300);
  const m = await pg.evaluate(() => {
    const r = (el) => { const b = el.getBoundingClientRect(); return [Math.round(b.left * 10) / 10, Math.round(b.width * 10) / 10]; };
    const fs = document.querySelector('fieldset[data-sel="radio"]'), cs = getComputedStyle(fs);
    return { switch: r(document.querySelector('[data-sel="switch"]')), checkbox: r(document.querySelector('[data-sel="checkbox"]')), fieldset: r(fs), legend: r(fs.querySelector('legend')),
      radios: [...fs.querySelectorAll('.s4-radio')].map(r), flex: `${cs.display} ${cs.flexDirection} align-items:${cs.alignItems}` };
  });
  const ok = m.radios.every(([l, w]) => Math.abs(l - m.fieldset[0]) < 0.6 && Math.abs(w - m.fieldset[1]) < 0.6) && Math.abs(m.fieldset[0] - m.switch[0]) < 0.6;
  console.log(`FRAME ${name} ${theme}: ${ok ? 'rows start at the left edge, full width' : 'rows NOT at the left edge'}; switch left ${m.switch[0]}, checkbox left ${m.checkbox[0]}, fieldset left ${m.fieldset[0]} width ${m.fieldset[1]}, legend left ${m.legend[0]}, radio rows [left, width] ${JSON.stringify(m.radios)}; fieldset ${m.flex}`);
  if (name === 'fixed' && !ok) bad++;
  if (name !== 'fixed' && ok) { console.log('FRAME the old rules no longer show the quirk: the cause is not proven'); bad++; }
  await ctx.close();
}
await browser.close(); server.close();
process.exit(bad ? 1 : 0);
