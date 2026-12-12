/* The held switch knob (decision 0097). Shared by the page checker (check.mjs) and the suite. Runs in Node with a Playwright page:

     const problems = await switchAudit(page);

   For each shown switch (up to two, one off and one on when the page has both) it presses and holds the mouse on it, lets the
   knob settle, then releases and samples every frame until the travel ends (data-s4-moving), and fails:
     - a knob that is not the on size (3/4 of its track's height) while it is touched or travelling, or that changes size
       between frames, by more than half a pixel (size);
     - a knob that is solid while it is touched or travelling, where glass is on (solid while moving);
     - a knob that is glass at rest (glass at rest);
   Where glass is solid (reduced transparency, forced colors, data-glass="off") the knob is solid all the time and only its size
   is held to. It toggles each switch twice, so every one ends as it started. */

function mark() {
  const out = [], seen = new Set();
  for (const s of document.querySelectorAll('.s4-switch')) {
    const i = s.querySelector(':scope > input'), h = s.querySelector('.s4-switch-handle');
    if (!i || i.disabled || !h || !s.getClientRects().length || !s.checkVisibility() || s.closest('[hidden], [inert], dialog:not([open])')) continue;
    const r = s.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) continue;
    const key = i.checked ? 'on' : 'off'; if (seen.has(key)) continue;
    seen.add(key); s.setAttribute('data-s4-switch-audit', String(out.length)); out.push(key);
    if (out.length >= 2) break;
  }
  return out.length;
}
const sampler = () => {
  const s = document.querySelector('[data-s4-switch-audit].s4-switch.s4-audit-now') || document.querySelector('.s4-audit-now'), h = s.querySelector('.s4-switch-handle'), t = s.querySelector('.s4-switch-track');
  window.__swk = []; const t0 = performance.now();
  const tick = () => { const r = h.getBoundingClientRect(), cs = getComputedStyle(h, '::before');
    window.__swk.push({ held: s.matches(':active') || s.hasAttribute('data-s4-moving'), w: r.width, th: t.getBoundingClientRect().height, o: parseFloat(cs.opacity), blur: /blur\((?!0px)/.test(cs.backdropFilter || cs.webkitBackdropFilter || ''), show: cs.display !== 'none' });
    if (performance.now() - t0 < 2600) requestAnimationFrame(tick); else window.__swkDone = true; };
  window.__swkDone = false; requestAnimationFrame(tick);
};
export async function switchAudit(page) {
  const n = await page.evaluate(mark), out = [];
  for (let k = 0; k < n; k++) {
    const sel = `[data-s4-switch-audit="${k}"]`, name = await page.evaluate((s) => { const e = document.querySelector(s); return (e.textContent || e.querySelector('input').getAttribute('aria-label') || 'switch').trim().slice(0, 30); }, sel);
    for (let pass = 0; pass < 2; pass++) {   /* there and back */
      try {
        await page.evaluate((s) => { const e = document.querySelector(s); e.scrollIntoView({ block: 'center' }); e.classList.add('s4-audit-now'); }, sel);
        const box = await page.locator(`${sel} .s4-switch-track`).boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down(); await page.waitForTimeout(600);
        await page.evaluate(sampler);
        await page.waitForTimeout(150); await page.mouse.up();
        await page.waitForFunction(() => window.__swkDone, null, { timeout: 5000 });
        const fr = await page.evaluate(() => window.__swk);
        await page.evaluate((s) => document.querySelector(s).classList.remove('s4-audit-now'), sel);
        const held = fr.filter((f) => f.held), rest = fr.filter((f) => !f.held), glassOn = held.some((f) => f.blur);
        const sizes = held.map((f) => f.w), want = held.length ? held[0].th * 3 / 4 : 0, dir = pass ? 'off' : 'on';
        if (held.length && (Math.max(...sizes) - Math.min(...sizes) > 0.5 || Math.abs(sizes[0] - want) > 0.5))
          out.push(`the knob of "${name}" is not one size while it is touched or travelling (${Math.min(...sizes).toFixed(1)} to ${Math.max(...sizes).toFixed(1)}px, the on size is ${want.toFixed(1)}px): from press to arrival it stays the on size, and shrinks only when it has settled (decision 0097) (size)`);
        if (glassOn && held.some((f) => f.o < 0.99)) out.push(`the knob of "${name}" is solid for part of its travel (${(Math.min(...held.map((f) => f.o))).toFixed(2)} glass): it is glass from the press until it arrives (decision 0097) (solid while moving)`);
        if (glassOn && rest.length && rest.some((f) => f.o > 0.01 && f.show) && rest.slice(-10).some((f) => f.o > 0.01)) out.push(`the knob of "${name}" is still glass at rest: it turns solid when it settles (decision 0097) (glass at rest)`);
        void dir;
      } catch (e) { out.push(`the switch "${name}" could not be audited: ${String(e.message).split('\n')[0].slice(0, 100)}`); break; }
    }
    await page.mouse.move(0, 0);
  }
  await page.evaluate(() => document.querySelectorAll('[data-s4-switch-audit]').forEach((e) => e.removeAttribute('data-s4-switch-audit')));
  return out;
}
