/* The slider's thumb and value bubble (decisions 0093 and 0095). Shared by the page checker (check.mjs) and the suite
   (tests/suite.mjs). Runs in Node with a Playwright page:

     const problems = await sliderAudit(page);

   For each shown slider (up to three) it holds the thumb (data-dragging, as slider.js sets it on a pointer press), freezes
   the press at 25, 50 and 75% and landed, then the release the same way, and fails:
     - a thumb that turns to glass: the handle, and anything drawn on it, stays the solid bar while held (glass thumb);
     - a value bubble (data-label) that is not glass where glass is on (not glass);
     - a value bubble whose words wrap while it moves (re-wrap, decision 0072);
     - a value bubble whose centre is more than 1px from its thumb's at the start, the middle or the end of the track, unless centred it would come within --s4-space-2 of the screen's edge, and then it fails a bubble closer to the edge than that (off the thumb, off screen);
     - glass where glass is solid: with data-glass="off" the bubble is solid (solid);
   and drags the first slider with the mouse: its number (the label, a heading's output, or an <output for> it) never rolls
   while the thumb is held (rolls while dragging); with data-label the row's own value is hidden while the bubble shows it
   (twice). Then it drags the first slider with stops (data-stops, up to 20 steps) across all its stops in about 150ms with
   the mouse and fails a thumb more than 2 stops behind the pointer of a frame ago, a bubble (data-label) whose number is not at full opacity and the value of the thumb's stop (or within two stops of it) at every frame while held (bubble lags a fast drag), or one that is not exactly on the final stop
   120ms after release (lags a fast drag, decision 0096), and a thumb that, held with the finger a bit past a stop (and still), is not drawn a share of the way (0.12 to 0.55 of it; Magnetic pulls about 0.3) from the stop to the finger: on the stop (no pull) or on the finger (follows the finger, decision 0098), and a fill whose end plus the gap is more than 1px from the thumb's leading edge at any frame (fill leads or trails thumb). It puts each slider's value back. */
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
    /* the held bubble is centred over the thumb at the start, the middle and the end of the track; it may reach past the row */
    if (state && lab && s.hasAttribute('data-label')) {
      const inp = s.querySelector('input'), old = inp.value, lo = parseFloat(inp.min || 0), hi = parseFloat(inp.max || 100);
      for (const [where, v] of [['start', lo], ['middle', lo + Math.round((hi - lo) / 2 / (parseFloat(inp.step) || 1)) * (parseFloat(inp.step) || 1)], ['end', hi]]) {
        inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true }));
        s.getAnimations({ subtree: true }).forEach((a) => a.finish()); void s.offsetWidth;
        const b = lab.getBoundingClientRect(), t = h.getBoundingClientRect(), mid = (t.left + t.right) / 2, off = (b.left + b.right) / 2 - mid;
        const vw = document.documentElement.clientWidth, w = b.width, m = parseFloat(getComputedStyle(s).getPropertyValue('--s4-space-2')) || 8, cut = mid - w / 2 < m - 0.5 || mid + w / 2 > vw - m + 0.5;   /* centred, the bubble would cross the screen's edge */
        if (cut ? b.left < m - 1 || b.right > vw - m + 1 : Math.abs(off) > 1) out.push(cut ? `the value bubble of "${name}" is cut off by the edge of the screen at the ${where} of the track: when centred it would come within ${m}px of it, it shifts in just enough to keep that margin (decision 0095) (off screen)` : `the value bubble of "${name}" sits ${Math.abs(Math.round(off * 10) / 10)}px ${off < 0 ? 'left' : 'right'} of its thumb at the ${where} of the track: it stays centred over the thumb (decision 0095) (off the thumb)`);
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
/* a fast drag across every stop of the first slider with stops (data-stops, 2 to 20 steps) */
function markStops() {
  for (const s of document.querySelectorAll('.s4-slider[data-stops]')) {
    const i = s.querySelector(':scope > input[type="range"]'), steps = i ? Math.round((parseFloat(i.max || 100) - parseFloat(i.min || 0)) / (parseFloat(i.step) || 1)) : 0;
    if (!i || i.disabled || steps < 2 || steps > 20 || !s.getClientRects().length || !s.checkVisibility() || s.closest('[hidden], [inert], dialog:not([open])')) continue;
    s.setAttribute('data-s4-slider-fast', ''); return steps;
  }
  return 0;
}
async function fastDrag(page) {
  const out = [], steps = await page.evaluate(markStops).catch(() => 0);
  if (!steps) return out;
  const sel = '[data-s4-slider-fast] > input';
  try {
    await page.$eval(sel, (x) => x.scrollIntoView({ block: 'center' }));
    const old = await page.$eval(sel, (x) => x.value);
    await page.$eval(sel, (x) => { x.value = x.min || 0; x.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.waitForTimeout(500);
    const r = await page.$eval(sel, (x) => x.getBoundingClientRect().toJSON()), y = r.y + r.height / 2;
    const at = (f) => r.x + 1 + f * (r.width - 2);
    await page.evaluate(() => {
      const sl = document.querySelector('[data-s4-slider-fast]'), th = sl.querySelector('.s4-slider-handle'), lab = sl.querySelector('.s4-slider-value'); const tr = sl.querySelector('.s4-slider-track'), thumb = sl.querySelector('.s4-slider-thumb'), probe = document.createElement('span'); window.__s4f = { th, pts: [], rec: [], chip: [], gap: [], on: true };
      probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;block-size:0;inline-size:calc(var(--_bar-w) / 2 + var(--_gap))'; probe.setAttribute('data-s4-slider-probe', ''); sl.appendChild(probe);
      /* how far the fill's end plus the gap is from the thumb's leading edge: the thumb and the fill both read from computed style, in one pass */
      const gapNow = () => new DOMMatrix(getComputedStyle(thumb).transform).m41 - new DOMMatrix(getComputedStyle(tr, '::before').transform).m41 - probe.getBoundingClientRect().width;
      document.addEventListener('pointerdown', () => { window.__s4f.down = performance.now(); }, true); window.__s4f.ev = []; document.addEventListener('pointerup', (e) => window.__s4f.ev.push(['up', performance.now(), e.clientX, sl.querySelector('input').value]), true); sl.querySelector('input').addEventListener('input', (e) => window.__s4f.ev.push(['in', performance.now(), e.target.value, sl.hasAttribute('data-dragging')]), true); sl.querySelector('input').addEventListener('pointermove', (e) => window.__s4f.ev.push(['mv', performance.now(), e.clientX]), true);
      document.addEventListener('pointermove', (e) => window.__s4f.pts.push([performance.now(), e.clientX]), true);
      const f = () => { if (!window.__s4f.on) return; const b = th.getBoundingClientRect(); window.__s4f.rec.push([performance.now(), (b.left + b.right) / 2, sl.hasAttribute('data-s4-following') ? 'F' : '', sl.style.getPropertyValue('--_vis'), getComputedStyle(thumb).transform]); window.__s4f.gap.push([performance.now(), gapNow()]);
        if (lab && sl.hasAttribute('data-label') && sl.hasAttribute('data-dragging')) window.__s4f.chip.push([performance.now(), lab.textContent, Math.min(parseFloat(getComputedStyle(lab).opacity), parseFloat(getComputedStyle(lab.parentNode, '::before').opacity))]);
        requestAnimationFrame(f); }; f();
    });
    await page.mouse.move(at(0), y); await page.mouse.down();
    const N = 6;   /* six moves a frame apart: every stop in about 150ms */
    for (let k = 1; k <= N; k++) { await page.evaluate(() => new Promise((r) => requestAnimationFrame(r))); await page.mouse.move(at(k / N), y); }   /* a move a frame, in every engine */
    const up = await page.evaluate(() => performance.now()); await page.mouse.up();
    await page.waitForTimeout(400);
    const d = await page.evaluate(() => { window.__s4f.on = false; return { ev: window.__s4f.ev, pts: window.__s4f.pts, rec: window.__s4f.rec, chip: window.__s4f.chip, down: window.__s4f.down, gap: window.__s4f.gap, rtl: getComputedStyle(document.querySelector('[data-s4-slider-fast]')).direction === 'rtl', moved: document.querySelector('[data-s4-slider-fast] > input').value === document.querySelector('[data-s4-slider-fast] > input').max, lo: parseFloat(document.querySelector('[data-s4-slider-fast] > input').min || 0), step: parseFloat(document.querySelector('[data-s4-slider-fast] > input').step) || 1 }; });
    const first = (d.pts.find((q) => q[0] > d.down) || [0])[0];   /* the first move after the press: until then the bubble is still coming out (Emerge) */
    /* only where the drag took and the renderer drew a frame at least every 100ms from the first move to just after the landing (a software renderer that stalls on the glass cannot show a 150ms drag) */
    const iv = d.rec.filter((z) => z[0] > first && z[0] < up + 130).map((z, k, all) => k ? z[0] - all[k - 1][0] : 0).slice(1);
    if (!d.moved || !iv.length || Math.max(...iv) > 100) { await page.$eval(sel, (x, v) => { x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); x.blur(); }, old); throw new Error('not measurable here'); }
    const stop = (r.width - 2) / steps;
    const rec = (t) => { const q = d.rec.filter((z) => z[0] <= t).pop(); return q ? q[1] : r.x + 1; };
    const fi = [...iv].sort((x, y) => x - y)[Math.floor(iv.length / 2)] || 16;
    let worst = 0;
    for (const [t, x] of d.rec) {
      if (t < first + 2 * fi || t > up) continue;   /* the first frame after a press is the thumb's first move */
      const p = d.pts.filter((q) => q[0] <= t - fi).pop(); if (!p) continue;   /* the pointer as of a frame ago: no frame can show it sooner */
      worst = Math.max(worst, (Math.min(Math.max(p[1], r.x + 1), r.x + r.width - 1) - x) / stop);   /* behind it, towards where the drag goes */
    }
    /* the bubble's number is the value of the stop the thumb is on (or the one beside it), at full opacity, at every frame while held */
    let bad = null;
    for (const [t, txt, op] of d.chip) {
      if (t < first + 2 * fi || t > up) continue;
      const m = rec(t), v = parseFloat(String(txt).replace(/[^\d.\-]/g, ''));
      if (op < 0.99 || isNaN(v) || Math.abs(v - (d.lo + Math.round((m - r.x - 1) / stop) * d.step)) > d.step * 2.01) { bad = `"${String(txt).trim()}" at ${op.toFixed(2)} opacity with the thumb on stop ${Math.round((m - r.x - 1) / stop)}`; break; }
    }
    /* thumb, fill and gap move as one: the gap between the fill's end and the thumb's leading edge never changes */
    let gapBad = null;
    if (!d.rtl) for (const [t, g] of d.gap) { if (t < first || t > up + 100) continue; if (Math.abs(g) > 1) { gapBad = Math.abs(g); break; } }
    if (gapBad != null) out.push(`the fill of the slider with stops is not in step with its thumb while it is dragged: the gap between them is ${gapBad.toFixed(1)}px off its size; thumb, fill and gap glide together, from the same start, for the same time (decision 0093) (fill leads or trails thumb)`);
    if (bad) out.push(`the value bubble of the slider with stops is not showing the thumb's value while it is dragged: ${bad}; under the finger the number is at full opacity in every frame, never fading in or across (decision 0093) (bubble lags a fast drag)`);
    if (worst > 2) out.push(`the thumb of the slider with stops lags a fast drag: ${worst.toFixed(1)} stops behind the pointer (at most 2); while a finger moves it the thumb is chased each frame (S4.transition.chase, decision 0096) (lags a fast drag)`);
    const end = at(1), landed = d.rec.find(([t, x]) => t >= up && Math.abs(x - end) <= 1.5);
    console.log('SLIDERDIAG ' + JSON.stringify({ up, end, landed: landed && landed[0] - up, ev: d.ev.map((e) => [e[0], Math.round(e[1] - up)].concat(e.slice(2))), rec: d.rec.filter((z) => z[0] > up - 60 && z[0] < up + 260).map((z) => [Math.round(z[0] - up), +(z[1] - end).toFixed(1), z[2], z[3], z[4]]) }));
    if (!landed || landed[0] - up > 120) out.push(`the thumb of the slider with stops is not on its last stop ${landed ? Math.round(landed[0] - up) + 'ms' : 'at all'} after release (at most 120ms) (lags a fast drag)`);
    await page.$eval(sel, (x, v) => { x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); x.blur(); }, old);
  } catch (e) { /* not draggable here */ }
  await page.evaluate(() => { if (window.__s4f) window.__s4f.on = false; document.querySelectorAll('[data-s4-slider-probe]').forEach((e) => e.remove()); document.querySelectorAll('[data-s4-slider-fast]').forEach((e) => e.removeAttribute('data-s4-slider-fast')); }).catch(() => {});
  return out;
}
/* Magnetic (decision 0098): held between two stops, the drawn thumb sits between the stop and the finger, about 30% of the way */
async function magnetDrag(page) {
  const out = [], steps = await page.evaluate(markStops).catch(() => 0);
  if (!steps) return out;
  const sel = '[data-s4-slider-fast] > input', cx = () => page.evaluate(() => { const b = document.querySelector('[data-s4-slider-fast] .s4-slider-handle').getBoundingClientRect(); return (b.left + b.right) / 2; });
  try {
    await page.$eval(sel, (x) => x.scrollIntoView({ block: 'center' }));
    const old = await page.$eval(sel, (x) => x.value), set = (v) => page.$eval(sel, (x, w) => { x.value = w; x.dispatchEvent(new Event('input', { bubbles: true })); }, v);
    const mx = await page.$eval(sel, (x) => ({ lo: parseFloat(x.min || 0), hi: parseFloat(x.max || 100), step: parseFloat(x.step) || 1 }));
    await set(mx.lo); await page.waitForTimeout(500); const c0 = await cx();
    await set(mx.hi); await page.waitForTimeout(500); const c1 = await cx();
    await set(mx.lo); await page.waitForTimeout(500);
    const r = await page.$eval(sel, (x) => x.getBoundingClientRect().toJSON()), y = r.y + r.height / 2;
    const k = Math.max(1, Math.floor(steps / 2) - 1), sx = (c1 - c0) / steps, stopC = c0 + k * sx;
    const fingerX = stopC + 0.4 * sx;
    await page.mouse.move(c0 + 0.01, y); await page.mouse.down();
    const N = 14;
    for (let j = 1; j <= N; j++) { await page.evaluate(() => new Promise((q) => requestAnimationFrame(q))); await page.mouse.move(c0 + (fingerX - c0) * j / N, y); }
    await page.waitForTimeout(700);
    const drawn = await cx(), v = await page.$eval(sel, (x) => parseFloat(x.value));
    await page.mouse.up(); await page.waitForTimeout(300);
    if (v === mx.lo + k * mx.step && Math.abs(fingerX - stopC) > 2) {
      const pull = (drawn - stopC) / (fingerX - stopC);
      if (pull < 0.12) out.push(`the thumb of the slider with stops snaps to its stop while it is held between two stops: with the finger ${(0.4).toFixed(1)} of a stop past it the thumb is ${Math.round(pull * 100)}% of the way to the finger (about 30%); while held it follows the finger, drawn pulled toward the nearest stop (Magnetic, decision 0098) (no pull)`);
      else if (pull > 0.55) out.push(`the thumb of the slider with stops follows the finger exactly while it is held between two stops: with the finger ${(0.4).toFixed(1)} of a stop past a stop the thumb is ${Math.round(pull * 100)}% of the way to it (about 30%); while held it is drawn pulled toward the nearest stop (Magnetic, decision 0098) (follows the finger)`);
    }
    await set(old); await page.$eval(sel, (x) => x.blur());
  } catch (e) { /* not draggable here */ }
  await page.evaluate(() => document.querySelectorAll('[data-s4-slider-fast]').forEach((e) => e.removeAttribute('data-s4-slider-fast'))).catch(() => {});
  return out;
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
  out.push(...(await fastDrag(page)));
  out.push(...(await magnetDrag(page)));
  await page.evaluate(() => document.querySelectorAll('[data-s4-slider-audit]').forEach((e) => e.removeAttribute('data-s4-slider-audit'))).catch(() => {});
  return out;
}
