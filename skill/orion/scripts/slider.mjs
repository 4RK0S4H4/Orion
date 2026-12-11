/* The held slider thumb (decision 0093 part 1, owner 2026-12-11). Shared by the page checker (check.mjs) and the suite
   (tests/suite.mjs). Runs in Node with a Playwright page:

     const problems = await sliderAudit(page);

   For each shown slider (up to three) it holds the thumb (data-dragging, as slider.js sets it on a pointer press), freezes
   the press at 25, 50 and 75% and landed, then the release the same way, and fails:
     - a thumb that turns round: while it shows, the held thumb's glass (the handle's ::before, as drawn, its transform
       counted) must stay a bar, at least twice as tall as it is wide (round);
     - a held thumb that is not glass where glass is on (not glass);
     - a value bubble whose words wrap while it moves (re-wrap, decision 0072);
     - glass where glass is solid: with data-glass="off" the held thumb is the solid bar and the bubble solid (solid);
   and drags the first slider with the mouse: its number (the label, a heading's output, or an <output for> it) never rolls
   while the thumb is held; it follows it directly (rolls while dragging); with data-label the row's own value is hidden
   while the bubble shows it (twice). It puts each slider's value back. */
const MAX = 3;

function mark(max) {
  const out = [];
  for (const s of document.querySelectorAll('.s4-slider')) {
    if (out.length >= max) break;
    const i = s.querySelector(':scope > input[type="range"]');
    if (!i || i.disabled || !s.querySelector('.s4-slider-handle') || !s.getClientRects().length || !s.checkVisibility() || s.closest('[hidden], [inert], dialog:not([open])')) continue;
    s.setAttribute('data-s4-slider-audit', String(out.length)); out.push(s);
  }
  return out.length;
}
async function frames(i) {
  const s = document.querySelector(`[data-s4-slider-audit="${i}"]`), h = s.querySelector('.s4-slider-handle'), lab = s.querySelector('.s4-slider-label');
  const name = (s.querySelector('input').getAttribute('aria-label') || (s.querySelector('input').labels[0] || {}).textContent || 'slider').trim().slice(0, 30);
  const raf = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const solid = parseFloat(getComputedStyle(s).getPropertyValue('--s4-glass-tint-opacity-float')) >= 1;
  const out = [];
  const look = (when) => {
    const cs = getComputedStyle(h, '::before');
    if (cs.display !== 'none' && parseFloat(cs.opacity) > 0.05) {
      const m = new DOMMatrix(cs.transform === 'none' ? undefined : cs.transform);
      const w = parseFloat(cs.width) * Math.hypot(m.a, m.b), ht = parseFloat(cs.height) * Math.hypot(m.c, m.d);
      if (ht < 2 * w) out.push(`the held thumb of "${name}" turns round (${when}): ${w.toFixed(0)}x${ht.toFixed(0)}, not a bar (decision 0093: it keeps its bar shape while it is glass) (round)`);
    }
    if (lab && parseFloat(getComputedStyle(lab, '::before').opacity) > 0.05) {
      const r = document.createRange(); r.selectNodeContents(lab);
      const lh = parseFloat(getComputedStyle(lab).lineHeight) || 20, tops = [];
      [...r.getClientRects()].filter((x) => x.width > 0).forEach((x) => { if (!tops.some((t) => Math.abs(t - x.top) < lh / 2)) tops.push(x.top); });
      if (tops.length > 1) out.push(`the value bubble of "${name}" wraps onto ${tops.length} lines (${when}) (re-wrap)`);
    }
  };
  for (const [state, verb] of [[true, 'press'], [false, 'release']]) {
    const before = new Set(document.getAnimations());
    s.toggleAttribute('data-dragging', state);
    await raf();
    const list = document.getAnimations().filter((a) => !before.has(a) && a.effect && s.contains(a.effect.target));
    list.forEach((a) => a.pause());
    const end = list.reduce((m, a) => Math.max(m, a.effect.getComputedTiming().endTime || 0), 0);
    for (const f of [0.25, 0.5, 0.75, 1]) {
      list.forEach((a) => { a.currentTime = Math.min(f * end, a.effect.getComputedTiming().endTime); });
      void s.offsetWidth; look(`${verb} ${f < 1 ? Math.round(f * 100) + '%' : 'landed'}`);
    }
    list.forEach((a) => a.finish());
    if (state && !solid) {
      const cs = getComputedStyle(h, '::before');
      if (parseFloat(cs.opacity) < 0.5 || !/blur\([1-9]/.test(cs.backdropFilter || cs.webkitBackdropFilter || '')) out.push(`the held thumb of "${name}" is not glass (decision 0093: a held thumb is standard floating glass on every slider) (not glass)`);
    }
  }
  /* where glass is solid: the solid bar and a solid bubble */
  const root = document.documentElement, had = root.getAttribute('data-glass');
  root.setAttribute('data-glass', 'off'); s.setAttribute('data-dragging', ''); await raf();
  s.getAnimations({ subtree: true }).forEach((a) => a.finish());
  const g = getComputedStyle(h, '::before'), bar = getComputedStyle(h, '::after');
  if ((g.display !== 'none' && parseFloat(g.opacity) > 0.05) || parseFloat(bar.opacity) < 0.95) out.push(`the held thumb of "${name}" stays glass where glass is solid (data-glass="off"): it must be the solid bar (solid)`);
  if (lab && s.hasAttribute('data-label')) { const bg = getComputedStyle(lab, '::before').backgroundColor, a = /\/\s*([\d.]+)\)|rgba\([^)]*,\s*([\d.]+)\)/.exec(bg); if (a && parseFloat(a[1] || a[2]) < 1) out.push(`the value bubble of "${name}" stays see-through where glass is solid (data-glass="off") (solid)`); }
  s.removeAttribute('data-dragging');
  if (had == null) root.removeAttribute('data-glass'); else root.setAttribute('data-glass', had);
  await raf(); s.getAnimations({ subtree: true }).forEach((a) => a.finish());
  return out;
}
/* is any number of this slider rolling: its label, a heading's output, or an <output for> its input */
function rolling(i) {
  const s = document.querySelector(`[data-s4-slider-audit="${i}"]`), inp = s.querySelector('input');
  const nums = [...s.querySelectorAll('.s4-slider-label, output'), ...(inp.id ? document.querySelectorAll(`output[for~="${CSS.escape(inp.id)}"]`) : [])];
  return nums.some((n) => n.matches('[data-s4-rolling]') || n.querySelector('[data-s4-rolling], .s4-roll'));
}
export async function sliderAudit(page) {
  const out = [];
  const n = await page.evaluate(mark, MAX).catch(() => 0);
  for (let i = 0; i < n; i++) {
    try { out.push(...(await page.evaluate(frames, i))); } catch (e) { /* the other audits say why */ }
  }
  if (n) {
    try {
      const sel = '[data-s4-slider-audit="0"]', loc = page.locator(sel);
      await loc.scrollIntoViewIfNeeded();
      const old = await page.$eval(sel + ' > input', (x) => x.value);
      const bb = await loc.boundingBox(), r = await page.$eval(sel + ' > input', (x) => x.getBoundingClientRect().toJSON());
      const y = r.y + r.height / 2, at = (f) => r.x + 2 + f * (r.width - 4);
      if (bb && r.width > 40) {
        await page.mouse.move(at(0.7), y); await page.mouse.down();
        let rolled = false;
        for (let k = 1; k <= 8 && !rolled; k++) { await page.mouse.move(at(0.7 - 0.05 * k), y); rolled = await page.evaluate(rolling, 0); }
        await page.waitForTimeout(300);
        const twice = await page.evaluate((i) => {   /* the bubble shows the value: the row's own value is hidden (twice) */
          const s = document.querySelector(`[data-s4-slider-audit="${i}"]`), inp = s.querySelector('input');
          if (!s.hasAttribute('data-label')) return '';
          const o = [...s.querySelectorAll('.s4-slider-head > output'), ...(inp.id ? document.querySelectorAll(`output[for~="${CSS.escape(inp.id)}"]`) : [])].find((x) => x.getClientRects().length && parseFloat(getComputedStyle(x).opacity) > 0.05);
          return o ? (o.textContent || '').trim() : '';
        }, 0);
        await page.mouse.up();
        if (twice) out.push(`the slider's value shows twice while its thumb is held: in the glass bubble and in its row ("${twice.slice(0, 20)}"); the row's value hides while the bubble shows (decision 0093) (twice)`);
        if (rolled) {
          const name = await page.$eval(sel + ' > input', (x) => (x.getAttribute('aria-label') || (x.labels[0] || {}).textContent || 'slider').trim().slice(0, 30));
          out.push(`the number of the slider "${name}" rolls while its thumb is dragged (decision 0093: while held it follows the finger directly; roll only for keys and changes not under the finger) (rolls while dragging)`);
        }
        await page.$eval(sel + ' > input', (x, v) => { x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); x.blur(); }, old);
        await page.waitForTimeout(250);
      }
    } catch (e) { /* not draggable here */ }
  }
  await page.evaluate(() => document.querySelectorAll('[data-s4-slider-audit]').forEach((e) => e.removeAttribute('data-s4-slider-audit'))).catch(() => {});
  return out;
}
