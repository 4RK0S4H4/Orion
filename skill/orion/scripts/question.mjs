/* Where a question appears (decision 0090: questions hang from what asked them). Shared by the page checker (check.mjs),
   the production suite and the checker proofs (tests/checker.mjs). Runs in Node with a Playwright page:

     const problems = await questionAudit(page);

   - A question (a .s4-dialog that is not the palette, or a dialog with role="alertdialog") open in the window is never
     centred in it: from 600 wide it hangs from its button, otherwise it is the bottom card.
   - From 600 wide, every shown button that opens a dialog ([data-dialog], aria-haspopup="dialog") is clicked as a person
     would; a question it opens must hang from it like a menu (within 24px of the button on one side, overlapping it
     along that side). Escape puts it away again.
   - The answers of an open question say which one is safe (decision 0141): the safe answer has no color of its own, and a
     destructive one is filled with the error color, unless another answer (Save) is the filled one.
   It changes the page (things open and close), so run it after the audits that read the page at rest. */
import { quiet, ready, frame } from './quiet.mjs';
const Q = 'dialog.s4-dialog[open]:not(.s4-palette, [data-fullscreen]), dialog[open][role="alertdialog"]';

function centred([sel]) {
  const name = (d) => { const h = d.querySelector('.s4-dialog-headline, h1, h2, h3') || (d.getAttribute('aria-labelledby') && document.getElementById(d.getAttribute('aria-labelledby'))); return ((h && h.textContent) || d.getAttribute('aria-label') || d.id || '').trim().replace(/\s+/g, ' ').slice(0, 40); };
  const out = [];
  for (const d of document.querySelectorAll(sel)) {
    if (!d.getClientRects().length) continue;
    const r = d.getBoundingClientRect();
    if (Math.abs((r.left + r.right) / 2 - innerWidth / 2) < 24 && Math.abs((r.top + r.bottom) / 2 - innerHeight / 2) < 24 && r.bottom < innerHeight - 48)
      out.push(`the question "${name(d)}" is centred in the window: a question hangs from the button that asked it, or sits in the bottom card when nothing on screen asked (S4.dialog places it; never centre one by hand; decision 0090)`);
  }
  return out;
}
function answers([sel]) {
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = (v) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = v; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
  const spread = (c) => (c[3] < 26 ? 0 : Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2])), far = (a, b) => Math.max(...[0, 1, 2].map((i) => Math.abs(a[i] - b[i])));
  const out = [];
  for (const d of document.querySelectorAll(sel)) {
    const row = d.querySelector('.s4-dialog-actions'), all = row ? [...row.querySelectorAll(':scope > .s4-button')].filter((b) => b.getClientRects().length && !b.disabled) : [];
    if (!d.getClientRects().length || all.length < 2) continue;
    const probe = row.appendChild(document.createElement('i')), role = (k) => { probe.style.color = `var(--md-sys-color-${k})`; return rgb(getComputedStyle(probe).color); };
    const gray = spread(role('surface-container-highest')), error = role('error'); probe.remove();
    const name = (b) => b.textContent.trim().replace(/\s+/g, ' ').slice(0, 30), filled = (b) => !b.matches('[data-color]') && (!b.dataset.variant || b.dataset.variant === 'filled');
    for (const b of all) {
      const cs = getComputedStyle(b), bg = rgb(cs.backgroundColor);
      if (b.matches('[data-close="cancel"], :first-child') && !b.matches('[data-color="error"]') && !filled(b) && Math.max(spread(bg), spread(rgb(cs.color))) > gray + 32)
        out.push(`the safe answer "${name(b)}" of a question is colored: the way out is neutral whatever the accent (a red accent made Cancel read as the dangerous one; data-variant="tonal", and Orion does the rest; decision 0141)`);
      if (b.matches('[data-color="error"]') && !all.some(filled) && far(bg, error) > 24)
        out.push(`the destructive answer "${name(b)}" is not filled with the error color: in a question it is the one filled answer (data-color="error" in .s4-dialog-actions, and Orion fills it; decision 0141)`);
    }
  }
  return out;
}
function openers() {
  const shown = (e) => e.getClientRects().length && e.checkVisibility() && !e.disabled && !e.closest('[hidden], [inert], dialog:not([open]), [popover]:not(:popover-open), [data-s4-skip]');
  const seen = new Set(), list = [];
  for (const b of document.querySelectorAll('[data-dialog], button[aria-haspopup="dialog"]')) {
    const key = b.dataset.dialog || b.id || b.textContent.trim();
    if (!shown(b) || seen.has(key) || b.closest('.s4-date-picker, .s4-text-field')) continue;
    seen.add(key); b.setAttribute('data-s4-qa-question', String(list.length)); list.push(key);
  }
  return list.length;
}
function opened([sel, i]) {
  const name = (d) => { const h = d.querySelector('.s4-dialog-headline, h1, h2, h3') || (d.getAttribute('aria-labelledby') && document.getElementById(d.getAttribute('aria-labelledby'))); return ((h && h.textContent) || d.getAttribute('aria-label') || d.id || '').trim().replace(/\s+/g, ' ').slice(0, 40); };
  const b = document.querySelector(`[data-s4-qa-question="${i}"]`), d = [...document.querySelectorAll(sel)].find((x) => x.getClientRects().length);
  if (!b || !d) return null;
  const q = d.getBoundingClientRect(), a = b.getBoundingClientRect();
  const dx = Math.max(0, a.left - q.right, q.left - a.right), dy = Math.max(0, a.top - q.bottom, q.top - a.bottom);
  const along = (dy > 0 || (dx === 0 && dy === 0)) ? q.left < a.right && q.right > a.left : q.top < a.bottom && q.bottom > a.top;
  const label = (b.getAttribute('aria-label') || b.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30);
  return { ok: along && Math.max(dx, dy) <= 24 && Math.min(dx, dy) === 0, gap: Math.round(Math.hypot(dx, dy)), label, q: name(d) };
}

export async function questionAudit(page) {
  const out = [...await page.evaluate(centred, [Q]), ...await page.evaluate(answers, [Q])];
  if (!(await page.evaluate(() => innerWidth >= 600))) return out;
  const n = Math.min(12, await page.evaluate(openers));
  const close = async () => { for (let k = 0; k < 3 && await page.evaluate(() => document.querySelectorAll('dialog[open]').length); k++) { await page.keyboard.press('Escape'); await quiet(page); } };
  for (let i = 0; i < n; i++) {
    try {
      await close();
      const b = page.locator(`[data-s4-qa-question="${i}"]`);
      if (!(await b.isVisible())) continue;
      await b.scrollIntoViewIfNeeded({ timeout: 2000 });
      await b.click({ timeout: 2000 });
      await quiet(page);
      const r = await page.evaluate(opened, [Q, i]);
      if (r && !r.ok) out.push(`the question "${r.q}" that "${r.label}" opened sits ${r.gap}px from it, not by it: from 600 wide a question hangs from the button that asked it, like a menu (open it with data-dialog or S4.dialog.open(el, { anchor: button }); decision 0090)`);
      out.push(...await page.evaluate(centred, [Q]), ...await page.evaluate(answers, [Q]));
    } catch (e) { /* a button that went away while the page changed */ }
  }
  await close();
  await page.evaluate(() => document.querySelectorAll('[data-s4-qa-question]').forEach((b) => b.removeAttribute('data-s4-qa-question')));
  return [...new Set(out)];
}
