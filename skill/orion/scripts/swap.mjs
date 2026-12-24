/* Nothing just changes (decision 0093). Shared by the page checker (check.mjs) and the checker proofs (tests/checker.mjs).
   Runs in Node with a Playwright page:

     const problems = await swapAudit(page);

   It presses each shown toggle a person presses to change it in place (a button with aria-pressed or data-toggle, a button
   that expands something without opening a popup, a copy button) and reads what the control itself shows before and after:
   its visible words and the icons in it. When the words or an icon changed, something in the control must be moving with
   it (an opacity or transform animation on the part that changed: S4.transition.swap's cross-fade, S4.transition.roll's
   digits, the icon cross-fade of S4.icon.set). A swap with nothing moving is an instant swap and fails.
   Scoped on purpose: only the control the person pressed, so typing (fields are never pressed here), data loads and
   live-region messages elsewhere are not judged. It presses each control again to put the page back. */
import { quiet, ready, frame } from './quiet.mjs';
const SEL = 'button[aria-pressed], [role="button"][aria-pressed], .s4-button[data-toggle], .s4-icon-button[data-toggle], button[aria-expanded]:not([aria-haspopup]), button[data-copy], .s4-code-copy, .s4-copy, .s4-chart-toggle';
const MAX = 12;

function pick([sel, max]) {
  const shown = (e) => e.getClientRects().length && e.checkVisibility() && !e.closest('[hidden], [inert], dialog:not([open]), [popover]:not(:popover-open), .s4-button-group, [aria-disabled="true"], :disabled');
  const out = [];
  for (const e of document.querySelectorAll(sel)) {
    if (out.length >= max) break;
    if (!shown(e) || e.disabled) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) continue;
    e.setAttribute('data-s4-swap-audit', String(out.length));
    out.push(e);
  }
  return out.length;
}
async function press(i) {
  const el = document.querySelector(`[data-s4-swap-audit="${i}"]`);
  if (!el) return null;
  const words = (n) => (n.innerText || '').replace(/\s+/g, ' ').trim();
  const icons = (n) => [...n.querySelectorAll('.s4-icon[data-icon]')].map((x) => x.getAttribute('data-icon')).join(',');
  const inMotion = (el) => el.getAnimations({ subtree: true }).some((a) => {
    const fx = a.effect; if (!fx || !fx.target) return false;
    if (fx.target === el && fx.pseudoElement) return false;   /* the control's own state layer answering the press */
    if (a.playState !== 'running' && a.playState !== 'paused') return false;
    const props = a.transitionProperty ? [a.transitionProperty] : fx.getKeyframes().flatMap((k) => Object.keys(k));
    return props.some((p) => /^(opacity|transform|translate|scale)$/.test(p));
  });
  const name = (el.getAttribute('aria-label') || words(el) || '').slice(0, 30);
  const before = { w: words(el), i: icons(el) };
  /* looked for at the press, at every change inside the control and two frames on: on a loaded machine those two frames can
     outlast the whole cross-fade, and a swap that did move read as instant (round 146) */
  let moving = false;
  const look = () => { moving = moving || inMotion(el); };
  const watch = new MutationObserver(look);
  watch.observe(el, { subtree: true, childList: true, characterData: true, attributes: true });
  el.click(); look();
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  look(); watch.disconnect();
  if (!el.isConnected || !el.getClientRects().length) return null;
  const after = { w: words(el), i: icons(el) };
  if (before.w === after.w && before.i === after.i) return { name, changed: false };
  return { name, changed: true, moving, before, after };
}
export async function swapAudit(page) {
  const out = [];
  const n = await page.evaluate(pick, [SEL, MAX]).catch(() => 0);
  for (let i = 0; i < n; i++) {
    try {
      const r = await page.evaluate(press, i);
      if (r && r.changed && !r.moving) {
        const what = r.before.w !== r.after.w ? `its words "${r.before.w.slice(0, 40)}" to "${r.after.w.slice(0, 40)}"` : `its icon ${r.before.i || 'none'} to ${r.after.i || 'none'}`;
        out.push(`the control "${r.name}" swapped ${what} with nothing moving (decision 0093: nothing just changes; words and icons cross-fade with S4.transition.swap or S4.icon.set, numbers roll with S4.transition.roll)`);
      }
      if (r) { await quiet(page); await page.evaluate((j) => { const el = document.querySelector(`[data-s4-swap-audit="${j}"]`); if (el && el.isConnected && el.getClientRects().length) el.click(); }, i); await quiet(page); }
    } catch (e) { /* not pressable here: the other audits say why */ }
  }
  await page.evaluate(() => document.querySelectorAll('[data-s4-swap-audit]').forEach((e) => e.removeAttribute('data-s4-swap-audit'))).catch(() => {});
  return out;
}
