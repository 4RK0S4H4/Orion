/* Labels change under the pill (decision 0112, amending 0111). In a single-select connected button group (the Ink Track)
   the real labels keep the track's color whether selected or not, and the ink, drawn over them, carries a copy of every
   label in its own color, held still against the track: the pill moves by transform and its labels by the opposite one,
   so a label turns exactly where the pill covers it, with no timed color change. For the first groups shown on a page
   (at most `limit`), the audit fails:
     recolored   the selected option's own label is not the color of an unselected one, or a label's color change is
                 delayed (a timed recolor: 0111's 80ms wait, or any color fade on selection)
     no copy     the ink carries no copy of each label (two copies of the pill, each with one copy per option)
     misaligned  a copy's words are more than 1px from its option's words (or wrap onto another number of lines), at rest
                 or with the slide frozen at 25, 50 and 75% (the pill to the other end of the group and back)
   It moves the selection with S4.buttonGroup.set (no s4-change) and puts it back. Returns a list of problems. */
export async function inkLabelAudit(page, { limit = 3 } = {}) {
  const groups = await page.evaluate((limit) => {
    const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
    const list = [...document.querySelectorAll('.s4-button-group[data-connected][data-s4-ink]')].filter((g) => shown(g) && !g.closest('[hidden], dialog:not([open]), [popover]:not(:popover-open)')).slice(0, limit);
    return list.map((g, i) => { g.setAttribute('data-s4-ink-audit', i); return i; });
  }, limit).catch(() => []);
  const out = [];
  for (const i of groups) {
    const sel = `[data-s4-ink-audit="${i}"]`;
    const probe = (when) => page.evaluate(({ sel, when }) => {
      const g = document.querySelector(sel), ink = g && g.querySelector(':scope > .s4-button-group-ink'), res = [];
      if (!g || !ink) return res;
      const name = (g.getAttribute('aria-label') || '').trim() || 'a connected button group';
      const items = [...g.children].filter((b) => b.matches('.s4-button, .s4-icon-button'));
      const rects = (el) => { const r = document.createRange(); r.selectNodeContents(el); return [...r.getClientRects()].filter((x) => x.width > 0.5); };
      const pills = [...ink.children];
      if (pills.length < 2 || pills.some((p) => !p.firstElementChild || p.firstElementChild.children.length !== items.length)) return [`(no copy) the ink of "${name}" carries no copy of each label: the real labels are recolored instead of changing under the pill`];
      if (!when) {
        const off = items.find((b) => b.getAttribute('aria-pressed') === 'false' && !b.matches(':disabled, [aria-disabled="true"], :hover, :focus-visible'));
        const on = items.find((b) => b.getAttribute('aria-pressed') === 'true');
        if (off && on && getComputedStyle(on).color !== getComputedStyle(off).color) res.push(`(recolored) the selected option "${(on.getAttribute('aria-label') || on.textContent).trim()}" of "${name}" has its own label color (${getComputedStyle(on).color}, unselected ${getComputedStyle(off).color}): the label is recolored, not changed under the pill`);
        const late = items.find((b) => { const s = getComputedStyle(b), props = s.transitionProperty.split(','), delays = s.transitionDelay.split(','); return props.some((p, k) => /^(color|all)$/.test(p.trim()) && parseFloat(delays[k % delays.length]) > 0); });
        if (late) res.push(`(recolored) the labels of "${name}" change color after a delay (transition-delay ${getComputedStyle(late).transitionDelay}): a timed color change, not a change under the pill`);
      }
      let worst = 0, at = '';
      pills.forEach((p) => items.forEach((b, k) => {
        const a = rects(b), c = rects(p.firstElementChild.children[k]);
        if (a.length !== c.length) { worst = Infinity; at = (b.getAttribute('aria-label') || b.textContent).trim(); return; }
        a.forEach((x, j) => { const d = Math.max(Math.abs(x.left - c[j].left), Math.abs(x.top - c[j].top), Math.abs(x.width - c[j].width)); if (d > worst) { worst = d; at = (b.getAttribute('aria-label') || b.textContent).trim(); } });
      }));
      if (worst > 1) res.push(`(misaligned) the copy of "${at}" in the ink of "${name}" is ${worst === Infinity ? 'on another number of lines than' : worst.toFixed(1) + 'px from'} its label ${when ? 'with the slide frozen at ' + when : 'at rest'}: the copy must stay on its option while the pill moves`);
      return res;
    }, { sel, when }).catch(() => []);
    const rest = await probe('');
    out.push(...rest);
    if (rest.some((x) => /\((no copy|misaligned)\)/.test(x))) continue;
    const ends = await page.evaluate((sel) => {
      const g = document.querySelector(sel), v = (b) => b.value || b.getAttribute('value') || b.textContent.trim() || b.getAttribute('aria-label');
      const ok = [...g.children].filter((b) => b.matches('.s4-button, .s4-icon-button') && !b.disabled && b.getAttribute('aria-disabled') !== 'true');
      const was = ok.find((b) => b.getAttribute('aria-pressed') === 'true');
      return was && ok.length > 1 ? { was: v(was), far: v(ok[0] === was ? ok[ok.length - 1] : ok[0]) } : null;
    }, sel).catch(() => null);
    if (!ends) continue;
    for (const [to, f] of [[ends.far, 0.25], [ends.far, 0.5], [ends.far, 0.75], [ends.was, 0.5]]) {
      const back = to === ends.was ? ends.far : ends.was;
      await page.evaluate(({ sel, back }) => { S4.buttonGroup.set(document.querySelector(sel), back); document.getAnimations().forEach((a) => { if (document.querySelector(sel).contains(a.effect && a.effect.target)) try { a.finish(); } catch (e) { /* gone */ } }); }, { sel, back }).catch(() => {});
      await page.waitForTimeout(80);
      const moving = await page.evaluate(({ sel, to, f }) => new Promise((done) => {
        const g = document.querySelector(sel); S4.buttonGroup.set(g, to);
        requestAnimationFrame(() => {
          const an = g.querySelector(':scope > .s4-button-group-ink').getAnimations({ subtree: true });
          const end = Math.max(0, ...an.map((a) => a.effect.getComputedTiming().endTime));
          an.forEach((a) => { a.pause(); a.currentTime = Math.min(f * end, a.effect.getComputedTiming().endTime); });
          requestAnimationFrame(() => done(an.length > 0));
        });
      }), { sel, to, f }).catch(() => false);
      if (!moving) break;   /* reduced motion: the pill jumps, nothing to freeze */
      const mid = await probe(`${Math.round(f * 100)}%`);
      await page.evaluate((sel) => document.querySelector(sel).querySelector(':scope > .s4-button-group-ink').getAnimations({ subtree: true }).forEach((a) => { try { a.finish(); } catch (e) { /* gone */ } }), sel).catch(() => {});
      if (mid.length) { out.push(...mid); break; }
    }
    await page.evaluate(({ sel, was }) => { const g = document.querySelector(sel); S4.buttonGroup.set(g, was); g.querySelector(':scope > .s4-button-group-ink').getAnimations({ subtree: true }).forEach((a) => { try { a.finish(); } catch (e) { /* gone */ } }); }, { sel, was: ends.was }).catch(() => {});
  }
  await page.evaluate(() => document.querySelectorAll('[data-s4-ink-audit]').forEach((g) => g.removeAttribute('data-s4-ink-audit'))).catch(() => {});
  return out;
}
