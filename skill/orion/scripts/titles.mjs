/* A control that lies on a title (round 159). Shared by the page checker (check.mjs) and the checker proofs (tests/checker.mjs):
     (await titleAudit(page)).forEach(…)        what lies on a title as the page stands
     (await barAudit(page)).forEach(…)          the same in the top app bar with its Back shown and a longer title in it
   Orion puts Back into the bar by itself when a page or a phone's split opens, so a bar can be right as it loads and wrong one tap later.
   barAudit borrows that chrome (S4.pages.sub) and gives it back, so no page of the app is opened and none of its handlers run.
   A title and a control are compared when they share a parent or the parent above it: a bar, a header, a card's head. What a
   control draws counts: its whole box when it has a fill, else its words or icon; a link stretched over a card draws nothing and is fine. */
import { quiet } from './quiet.mjs';

const look = (inBar) => {
  const seen = (e) => e.getClientRects().length && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[aria-hidden="true"], [inert]');
  const words = (e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
  const cut = (a, b) => ({ left: Math.max(a.left, b.left), right: Math.min(a.right, b.right), top: Math.max(a.top, b.top), bottom: Math.min(a.bottom, b.bottom) });
  const clear = (c) => /^(transparent|rgba\(.*, 0\))$/.test(c);
  const out = [];
  for (const h of document.querySelectorAll(inBar === true ? '.s4-top-app-bar .s4-app-bar-title' : 'h1, h2, h3, h4, [role="heading"], .s4-app-bar-title')) {
    if (!seen(h) || !h.textContent.trim() || !h.parentElement) continue;
    const near = h.parentElement.parentElement && h.parentElement.parentElement !== document.body ? h.parentElement.parentElement : h.parentElement, t = cut(words(h), h.getBoundingClientRect());
    for (const c of near.querySelectorAll('button, a[href], input, select, textarea, [role="button"], .s4-button, .s4-icon-button')) {
      if (c.contains(h) || h.contains(c) || !seen(c)) continue;
      let box = c.getBoundingClientRect(); for (let a = c.parentElement; a && a !== near; a = a.parentElement) if (getComputedStyle(a).overflow !== 'visible') box = cut(box, a.getBoundingClientRect());   /* a table's rows scrolled out of its wrap */
      const i = cut(t, clear(getComputedStyle(c).backgroundColor) && !c.matches('input, select, textarea') ? cut(words(c), box) : box);
      if (i.right - i.left < 2 || i.bottom - i.top < 2) continue;
      const name = (c.getAttribute('aria-label') || c.textContent).trim().replace(/\s+/g, ' ').slice(0, 30), bar = h.closest('.s4-top-app-bar');
      out.push(`"${name}" lies on the title "${h.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)}" (${Math.round(i.right - i.left)} by ${Math.round(i.bottom - i.top)} px of it): ${bar && !h.closest('.s4-app-bar-title-group') ? 'write the title in a .s4-app-bar-title-group, which keeps its place beside Back' : 'give each its own place, a row or a grid, not a position over the other'}`);
    }
  }
  return [...new Set(out)];
};
export const titleAudit = (page) => page.evaluate(look);

export async function barAudit(page) {
  const apps = await page.evaluate(() => (window.S4 && S4.pages && S4.pages.sub ? [...document.querySelectorAll('.s4-app')].map((a, i) => [a, i]).filter(([a]) => a.querySelector('.s4-top-app-bar .s4-app-bar-title') && a.querySelector('.s4-subpage, .s4-split') && !S4.pages.depth(a)).map(([, i]) => i) : [])), out = [];
  for (const n of apps) {
    await page.evaluate((n) => { const a = document.querySelectorAll('.s4-app')[n], t = a.querySelector('.s4-subpage[data-title], .s4-split[data-detail-title]'); S4.pages.sub(a, { title: (t && (t.dataset.title || t.dataset.detailTitle)) || 'Details', close: () => {} }); }, n);
    await quiet(page);
    out.push(...(await page.evaluate(look, true)).map((x) => `with a page or a split's detail open, ${x}`));
    await page.evaluate((n) => S4.pages.back(document.querySelectorAll('.s4-app')[n]), n); await quiet(page);
  }
  return out;
}
