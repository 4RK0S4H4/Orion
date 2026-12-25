/* The switch knob speaks in color (decision 0100). Shared by the page checker (check.mjs) and the suite. Runs in Node with a
   Playwright page:

     const problems = await switchAudit(page);

   For each shown switch (up to two, one off and one on when the page has both) it presses and holds the mouse on it, lets the
   knob settle, releases, moves the pointer away and samples every frame until the travel ends (data-s4-moving), and fails:
     - a knob that is not the on size (3/4 of its track's height) while it is touched or travelling, or that changes size
       between frames, by more than half a pixel (size);
     - a knob that is not primary (the accent) while the switch is unchecked and touched or travelling, or not on-primary while it
       is checked, travelling to the on side included (color);
     - a switch turned off whose knob has not turned to its off color, and to its off size unless icons keep the size, once it
       has arrived (does not settle);
     - a knob that is glass at any time: a backdrop filter on it or its layer (glass).
   Forced colors keep their system colors, so only size is held to there. It toggles each switch twice, so every one ends as
   it started. */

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
  const s = document.querySelector('.s4-audit-now'), h = s.querySelector('.s4-switch-handle'), t = s.querySelector('.s4-switch-track');
  const col = (v) => { const p = document.createElement('i'); p.style.color = `var(--md-sys-color-${v})`; s.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; };
  const onColor = col('on-primary'), accent = col('primary'), input = s.querySelector(':scope > input');
  const bf = (el, pe) => { const c = getComputedStyle(el, pe); return c.backdropFilter || c.webkitBackdropFilter || 'none'; };
  window.__swk = []; window.__swkOn = onColor; window.__swkAccent = accent; const t0 = performance.now();
  const tick = () => { const r = h.getBoundingClientRect(), cs = getComputedStyle(h);
    window.__swk.push({ held: s.matches(':active') || s.hasAttribute('data-s4-moving'), w: r.width, th: t.getBoundingClientRect().height, bg: cs.backgroundColor, on: input.checked, t: performance.now() - t0,
      glass: bf(h) !== 'none' || bf(h, '::before') !== 'none' });
    if (performance.now() - t0 < 2600) requestAnimationFrame(tick); else window.__swkDone = true; };
  window.__swkDone = false; requestAnimationFrame(tick);
};
const rgb = (c) => (c.match(/[\d.]+/g) || []).slice(0, 3).map((v) => v * (/^color\(/.test(c) ? 255 : 1));   /* a mixed color is written color(srgb 0.85 ...) */
const same = (a, b) => { const x = rgb(a), y = rgb(b); return x.length === 3 && y.length === 3 && x.every((v, i) => Math.abs(v - y[i]) <= 2); };
export async function switchAudit(page) {
  const n = await page.evaluate(mark), out = [];
  const forced = await page.evaluate(() => matchMedia('(forced-colors: active)').matches);
  for (let k = 0; k < n; k++) {
    const sel = `[data-s4-switch-audit="${k}"]`, name = await page.evaluate((s) => { const e = document.querySelector(s); return (e.textContent || e.querySelector('input').getAttribute('aria-label') || 'switch').trim().slice(0, 30); }, sel);
    for (let pass = 0; pass < 2; pass++) {   /* there and back */
      try {
        await page.evaluate((s) => { const e = document.querySelector(s); e.scrollIntoView({ block: 'center' }); e.classList.add('s4-audit-now'); }, sel);
        const turningOff = await page.evaluate((s) => document.querySelector(s + ' > input').checked, sel);
        const icons = await page.evaluate((s) => document.querySelector(s).hasAttribute('data-icons'), sel);
        const box = await page.locator(`${sel} .s4-switch-track`).boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down(); await page.waitForTimeout(600);
        await page.evaluate(sampler);
        await page.waitForTimeout(150); await page.mouse.up(); await page.mouse.move(0, 0);
        await page.waitForFunction(() => window.__swkDone, null, { timeout: 5000 });
        const fr = await page.evaluate(() => window.__swk), onColor = await page.evaluate(() => window.__swkOn), accent = await page.evaluate(() => window.__swkAccent);
        await page.evaluate((s) => document.querySelector(s).classList.remove('s4-audit-now'), sel);
        const held = fr.filter((f) => f.held), rest = fr.slice(-10);
        const sizes = held.map((f) => f.w), want = held.length ? held[0].th * 3 / 4 : 0, dir = turningOff ? 'turning off' : 'turning on';
        if (held.length && (Math.max(...sizes) - Math.min(...sizes) > 0.5 || Math.abs(sizes[0] - want) > 0.5))
          out.push(`the knob of "${name}" is not one size while it is touched or travelling, ${dir} (${Math.min(...sizes).toFixed(1)} to ${Math.max(...sizes).toFixed(1)}px, the on size is ${want.toFixed(1)}px): from press to arrival it stays the on size, and shrinks only when it has arrived (decision 0100) (size)`);
        const flip = fr.find((f, i) => i && f.on !== fr[i - 1].on), settled = held.filter((f) => !flip || f.t < flip.t - 1 || f.t > flip.t + 300);   /* State fades the color after the change */
        const wrong = settled.find((f) => !same(f.bg, f.on ? onColor : accent));
        if (!forced && wrong)
          out.push(`the knob of "${name}" is ${wrong.bg} while it is touched or travelling, ${dir}, and ${wrong.on ? 'checked, where it must be on-primary (' + onColor + ')' : 'unchecked, where it must be the accent, primary (' + accent + ')'}: unchecked it is the accent from press to arrival, checked it is on-primary, and it turns to its off color only when it has arrived (decision 0100) (color)`);
        if (turningOff && rest.length && ((!forced && rest.some((f) => same(f.bg, onColor) || same(f.bg, accent))) || (!icons && rest.some((f) => Math.abs(f.w - want) < 0.5))))
          out.push(`the knob of "${name}" is still the on color, accent or size after it has arrived at off: it turns to the off look when it arrives (decision 0100) (does not settle)`);
        if (fr.some((f) => f.glass)) out.push(`the knob of "${name}" is glass: the switch has no glass, it speaks in color (decision 0100) (glass)`);
      } catch (e) { out.push(`the switch "${name}" could not be audited: ${String(e.message).split('\n')[0].slice(0, 100)}`); break; }
    }
    await page.mouse.move(0, 0);
  }
  await page.evaluate(() => document.querySelectorAll('[data-s4-switch-audit]').forEach((e) => e.removeAttribute('data-s4-switch-audit')));
  return out;
}
