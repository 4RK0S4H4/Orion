/* The slider's thumb and value bubble (decisions 0093 and 0095). Shared by the page checker (check.mjs) and the suite
   (tests/suite.mjs). Runs in Node with a Playwright page:

     const problems = await sliderAudit(page);

   For each shown slider (up to three) it holds the thumb (data-dragging, as slider.js sets it on a pointer press), freezes
   the press at 25, 50 and 75% and landed, then the release the same way, and fails:
     - a thumb that turns to glass: the handle, and anything drawn on it, stays the solid bar while held (glass thumb);
     - a value bubble (data-label) that is not glass where glass is on (not glass);
     - a value bubble whose words wrap while it moves (re-wrap, decision 0072);
     - a value bubble that sticks out of its slider's row at either end (out of the row);
     - glass where glass is solid: with data-glass="off" the bubble is solid (solid);
   and drags the first slider with the mouse: its number (the label, a heading's output, or an <output for> it) never rolls
   while the thumb is held (rolls while dragging); with data-label the row's own value is hidden while the bubble shows it
   (twice). It puts each slider's value back. */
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
    for (const el of [h, ...h.querySelectorAll('*')].filter((e) => !(lab && lab.contains(e)))) for (const ps of [null, '::before', '::after']) {
      const cs = getComputedStyle(el, ps);
      if (cs.display !== 'none' && /blur\(/.test((cs.backdropFilter || cs.webkitBackdropFilter || '').replace('blur(0px)', ''))) { out.push(`the held thumb of "${name}" turns to glass (${when}): the thumb stays the solid bar, only the value bubble is glass (decision 0095) (glass thumb)`); return; }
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
    if (state && !solid && lab && s.hasAttribute('data-label')) {
      const cs = getComputedStyle(lab, '::before');
      if (parseFloat(cs.opacity) < 0.5 || !/blur\([1-9]/.test(cs.backdropFilter || cs.webkitBackdropFilter || '')) out.push(`the value bubble of "${name}" is not glass (decision 0095: the value bubble is standard floating glass) (not glass)`);
    }
    /* at both ends of the track the held bubble stays inside the slider's row */
    if (state && lab && s.hasAttribute('data-label')) {
      const inp = s.querySelector('input'), old = inp.value;
      for (const [end, v] of [['start', inp.min || 0], ['end', inp.max || 100]]) {
        inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true }));
        s.getAnimations({ subtree: true }).forEach((a) => a.finish()); void s.offsetWidth;
        const b = lab.getBoundingClientRect(), r = s.getBoundingClientRect();
        if (b.left < r.left - 1.5 || b.right > r.right + 1.5) out.push(`the value bubble of "${name}" sticks out of its slider's row at the ${end} of the track (out of the row)`);
      }
      inp.value = old; inp.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
  /* where glass is solid: the solid bar and a solid bubble */
  const root = document.documentElement, had = root.getAttribute('data-glass');
  root.setAttribute('data-glass', 'off'); s.setAttribute('data-dragging', ''); await raf();
  s.getAnimations({ subtree: true }).forEach((a) => a.finish());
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
