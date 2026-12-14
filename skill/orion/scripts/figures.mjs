/* Small glass and hero figures (decision 0102). Shared by the page checker (check.mjs) and the checker proofs (tests/checker.mjs).
   Runs in Node with a Playwright page:

     const problems = await figureAudit(page);

   Small glass: the tooltip, the slider value chip, the fast-scroll letter bubble, the jump pill and the chart readout are one
   family: one pill, three heights from tokens (--s4-size-glass-small|medium|large = 28, 36, 44: tooltip; chip and bubble; pill and
   readout). Each piece's least height must be its size (it grows with its words, never a fixed height) and, when it is on screen,
   it must be a full pill. Amounts: the decimals of a .s4-amount are the same size and color as its whole part, so a dollar value
   reads as one number; only the currency and the unit are smaller and quieter. */
export async function figureAudit(page) {
  return page.evaluate(() => {
    const out = [], px = (v) => parseFloat(v) || 0;
    const root = getComputedStyle(document.documentElement);
    const SIZE = { small: px(root.getPropertyValue('--s4-size-glass-small')), medium: px(root.getPropertyValue('--s4-size-glass-medium')), large: px(root.getPropertyValue('--s4-size-glass-large')) };
    const FAMILY = [['.s4-tooltip', 'tooltip', 'small'], ['.s4-slider-label', 'slider value chip', 'medium'], ['.s4-index-bubble', 'letter bubble', 'medium'], ['.s4-jump-pill', 'jump pill', 'large'], ['.s4-chart-tip', 'chart readout', 'large']];
    const name = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].slice(0, 2).map((c) => '.' + c).join('');
    if (SIZE.small && SIZE.medium && SIZE.large) {
      for (const [sel, what, size] of FAMILY) {
        for (const e of document.querySelectorAll(sel)) {
          const cs = getComputedStyle(e), min = px(cs.minBlockSize);
          if (cs.display === 'none') continue;   /* a tooltip not showing has no size yet */
          if (Math.abs(min - SIZE[size]) > 0.6) { out.push(`the ${what} (${name(e)}) is at least ${min}px tall: small glass is one pill in three heights (28 tooltip, 36 slider chip and letter bubble, 44 jump pill and chart readout); this one is ${size}, ${SIZE[size]}px (decision 0102) (glass size)`); continue; }
          const r = e.getBoundingClientRect();
          if (r.height > 4 && cs.display !== 'none' && px(cs.borderTopLeftRadius) < r.height / 2 - 0.5) out.push(`the ${what} (${name(e)}) is not a full pill: corner ${cs.borderTopLeftRadius} on ${Math.round(r.height)}px; small glass is one shape (decision 0102) (glass shape)`);
        }
      }
    }
    for (const a of document.querySelectorAll('.s4-amount')) {
      const w = a.querySelector('.s4-amount-whole'), d = a.querySelector('.s4-amount-dec');
      if (!w || !d) continue;
      const cw = getComputedStyle(w), cd = getComputedStyle(d);
      if (px(cd.fontSize) < px(cw.fontSize) - 0.1) out.push(`the decimals of the amount "${(a.textContent || '').trim().slice(0, 24)}" are ${cd.fontSize} beside a whole part of ${cw.fontSize}: a dollar value reads as one number, so decimals are the same size as the whole part; only the currency and the unit are smaller (decision 0102) (small decimals)`);
      else if (cd.color !== cw.color) out.push(`the decimals of the amount "${(a.textContent || '').trim().slice(0, 24)}" are ${cd.color} beside a whole part in ${cw.color}: keep them in the figure's own color (decision 0102) (quiet decimals)`);
    }
    return out;
  });
}
