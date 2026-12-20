/* Labels change under the pill (decision 0112, amending 0111; decision 0114 for the navigation). In a single-select connected
   button group (the Ink Track), and in a nav bar or rail with its sliding highlight, the real labels keep their resting color
   whether selected or not, and the pill, drawn over them, carries a copy of every label in its own color, held still against
   the track: the pill moves by transform and its labels by the opposite one, so a label turns exactly where the pill covers
   it, with no timed color change. For the first groups and navigations shown on a page (at most `limit` of each), the audit
   fails:
     recolored   the selected option's (the current destination's) own label is not the color of an unselected one, or a
                 label's color change is delayed (a timed recolor: 0111's and 0113's 80ms wait, or any color fade on selection)
     no copy     the pill carries no copy of each label (a group's ink: two copies of the pill, each with one copy per option;
                 a nav highlight: one copy per destination)
     misaligned  a copy's words (and a destination's icon) are more than 1px from the real ones (or wrap onto another number of
                 lines), at rest or with the slide frozen at 25, 50 and 75% (the pill to the other end and back)
   It moves a group's selection with S4.buttonGroup.set and a navigation's aria-current (no s4-change, no click) and puts it
   back. Returns a list of problems. */
import { quiet, ready, frame } from './quiet.mjs';
export async function inkLabelAudit(page, { limit = 3 } = {}) {
  const targets = await page.evaluate((limit) => {
    const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
    const pick = (sel) => [...document.querySelectorAll(sel)].filter((g) => shown(g) && !g.closest('[hidden], dialog:not([open]), [popover]:not(:popover-open)')).slice(0, limit);
    let i = 0;
    return [...pick('.s4-button-group[data-connected][data-s4-ink]').map((g) => [g, 'group']), ...pick(':is(.s4-nav-bar, .s4-nav-rail-items):has(> .s4-nav-pill)').map((g) => [g, 'nav'])]
      .map(([g, kind]) => { g.setAttribute('data-s4-ink-audit', i); return { i: i++, kind }; });
  }, limit).catch(() => []);
  const out = [];
  for (const { i, kind } of targets) {
    const sel = `[data-s4-ink-audit="${i}"]`;
    const probe = (when) => page.evaluate(({ sel, kind, when }) => {
      const nav = kind === 'nav', g = document.querySelector(sel), res = [];
      const ink = g && g.querySelector(nav ? ':scope > .s4-nav-pill' : ':scope > .s4-button-group-ink');
      if (!g || !ink) return res;
      const label = (b) => (b.getAttribute('aria-label') || b.textContent).trim().replace(/\s+/g, ' ');
      const name = (nav ? (g.closest('nav') || g).getAttribute('aria-label') : g.getAttribute('aria-label') || '') || (nav ? 'a navigation' : 'a connected button group');
      const items = nav ? [...g.querySelectorAll('.s4-nav-item')] : [...g.children].filter((b) => b.matches('.s4-button, .s4-icon-button'));
      const rects = (el) => { const r = document.createRange(); r.selectNodeContents(el); return [...r.getClientRects()].filter((x) => x.width > 0.5); };
      const held = (p) => p.querySelector('s4-w4') || p.firstElementChild;   /* a moving window's copies (decision 0126), or an older pill's own layer */
      const layers = nav ? [held(ink)].filter(Boolean) : [...ink.children].map(held);
      if (layers.length < (nav ? 1 : 2) || layers.some((l) => !l || l.children.length !== items.length)) return [`(no copy) the ${nav ? 'highlight' : 'ink'} of "${name}" carries no copy of each label: the real labels are recolored instead of changing under the pill`];
      const on = (b) => (nav ? b.matches('[aria-current]:not([aria-current="false"])') : b.getAttribute('aria-pressed') === 'true');
      const words = (b) => (nav ? b.querySelector('.s4-nav-label') || b : b);
      if (!when) {
        const off = items.find((b) => !on(b) && b.getClientRects().length && !b.matches(':disabled, [aria-disabled="true"], :hover, :focus-visible'));
        const cur = items.find(on);
        if (off && cur && getComputedStyle(words(cur)).color !== getComputedStyle(words(off)).color) res.push(`(recolored) the ${nav ? 'current destination' : 'selected option'} "${label(cur)}" of "${name}" has its own label color (${getComputedStyle(words(cur)).color}, unselected ${getComputedStyle(words(off)).color}): the label is recolored, not changed under the pill`);
        const late = items.flatMap((b) => [b, ...b.querySelectorAll('.s4-nav-indicator, .s4-icon, .s4-nav-label')]).find((b) => { const s = getComputedStyle(b), props = s.transitionProperty.split(','), delays = s.transitionDelay.split(','); return props.some((p, k) => /^(color|all)$/.test(p.trim()) && parseFloat(delays[k % delays.length]) > 0); });
        if (late) res.push(`(recolored) the labels of "${name}" change color after a delay (transition-delay ${getComputedStyle(late).transitionDelay}): a timed color change, not a change under the pill`);
      }
      let worst = 0, at = '';
      layers.forEach((l) => items.forEach((b, k) => {
        if (!b.getClientRects().length) return;
        const a = rects(b), c = rects(l.children[k]);
        if (a.length !== c.length) { worst = Infinity; at = label(b); return; }
        a.forEach((x, j) => { const d = Math.max(Math.abs(x.left - c[j].left), Math.abs(x.top - c[j].top), Math.abs(x.width - c[j].width)); if (d > worst) { worst = d; at = label(b); } });
      }));
      if (worst > 1) res.push(`(misaligned) the copy of "${at}" in the ${nav ? 'highlight' : 'ink'} of "${name}" is ${worst === Infinity ? 'on another number of lines than' : worst.toFixed(1) + 'px from'} its label ${when ? 'with the slide frozen at ' + when : 'at rest'}: the copy must stay on its ${nav ? 'destination' : 'option'} while the pill moves`);
      return res;
    }, { sel, kind, when }).catch(() => []);
    const rest = await probe('');
    out.push(...rest);
    if (rest.some((x) => /\((no copy|misaligned)\)/.test(x))) continue;
    /* the ends to slide between, and how to move there with no event: a group's set, a navigation's aria-current */
    const ends = await page.evaluate(({ sel, kind }) => {
      const g = document.querySelector(sel);
      if (kind === 'nav') {
        const ok = [...g.querySelectorAll('.s4-nav-item')].filter((b) => b.getClientRects().length && !b.matches(':disabled, [aria-disabled="true"]'));
        const was = ok.findIndex((b) => b.matches('[aria-current]:not([aria-current="false"])'));
        return was >= 0 && ok.length > 1 ? { was, far: was === 0 ? ok.length - 1 : 0 } : null;
      }
      const v = (b) => b.value || b.getAttribute('value') || b.textContent.trim() || b.getAttribute('aria-label');
      const ok = [...g.children].filter((b) => b.matches('.s4-button, .s4-icon-button') && !b.disabled && b.getAttribute('aria-disabled') !== 'true');
      const was = ok.find((b) => b.getAttribute('aria-pressed') === 'true');
      return was && ok.length > 1 ? { was: v(was), far: v(ok[0] === was ? ok[ok.length - 1] : ok[0]) } : null;
    }, { sel, kind }).catch(() => null);
    if (!ends) continue;
    const PILL = kind === 'nav' ? ':scope > .s4-nav-pill' : ':scope > .s4-button-group-ink';
    const move = (to) => page.evaluate(({ sel, kind, to }) => {
      const g = document.querySelector(sel);
      if (kind !== 'nav') return S4.buttonGroup.set(g, to);
      const ok = [...g.querySelectorAll('.s4-nav-item')].filter((b) => b.getClientRects().length && !b.matches(':disabled, [aria-disabled="true"]'));
      g.querySelectorAll('.s4-nav-item[aria-current]').forEach((b) => b.removeAttribute('aria-current')); ok[to].setAttribute('aria-current', 'page');
    }, { sel, kind, to });
    const finish = () => page.evaluate(({ sel, PILL }) => document.querySelector(sel).querySelector(PILL).getAnimations({ subtree: true }).forEach((a) => { try { a.finish(); } catch (e) { /* gone */ } }), { sel, PILL }).catch(() => {});
    for (const [to, f] of [[ends.far, 0.25], [ends.far, 0.5], [ends.far, 0.75], [ends.was, 0.5]]) {
      const back = to === ends.was ? ends.far : ends.was;
      await move(back).catch(() => {}); await frame(page); await finish();
      await quiet(page);   /* the landing's own end (a timer at its end time) has run before the next move (issue #30) */
      await move(to).catch(() => {});
      const moving = await page.evaluate(({ sel, PILL, f }) => new Promise((done) => {
        requestAnimationFrame(() => {
          const an = document.querySelector(sel).querySelector(PILL).getAnimations({ subtree: true });
          const end = Math.max(0, ...an.map((a) => a.effect.getComputedTiming().endTime));
          an.forEach((a) => { a.pause(); a.currentTime = Math.min(f * end, a.effect.getComputedTiming().endTime); });
          requestAnimationFrame(() => done(an.length > 0));
        });
      }), { sel, PILL, f }).catch(() => false);
      if (!moving) break;   /* reduced motion: the pill jumps, nothing to freeze */
      const mid = await probe(`${Math.round(f * 100)}%`);
      await finish();
      if (mid.length) { out.push(...mid); break; }
    }
    await move(ends.was).catch(() => {}); await frame(page); await finish(); await quiet(page);
  }
  await page.evaluate(() => document.querySelectorAll('[data-s4-ink-audit]').forEach((g) => g.removeAttribute('data-s4-ink-audit'))).catch(() => {});
  return out;
}
