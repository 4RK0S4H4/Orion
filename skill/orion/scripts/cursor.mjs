/* Where the cursor goes when something opens (decisions 0049, 0067, 0087). Shared by the page checker (check.mjs) and
   the checker proofs (tests/checker.mjs); the production suite drives every opener on its own. Runs in Node with a
   Playwright page:

     const problems = await cursorAudit(page);

   For the first shown opener of each kind (a dialog, a floating panel, an expand, a page, a menu, a search button) it
   clicks it as a person would and reads where the focus is, then closes it again (Escape, the opener again, Back).
     - Opened by anything but a search button, no text field, textarea, select or editable box may hold the cursor
       (0049: only the person's own tap puts it there).
     - Opened by the person's own click on a search button ([data-palette], the search icon in the bar), the cursor is in
       its search field (0087: they want to type, not tap twice).
   It changes the page (things open and close), so run it after the audits that read the page at rest. */
import { quiet, ready, frame } from './quiet.mjs';
const KINDS = [
  { kind: 'dialog', sel: '[data-dialog]', back: 'escape' },
  { kind: 'panel', sel: '[data-sheet]', back: 'escape' },
  { kind: 'expand', sel: '[data-expand]', back: 'again' },
  { kind: 'page', sel: '[data-page-open]', back: 'back' },
  { kind: 'menu', sel: '[data-menu]:not(.s4-menubar-item)', back: 'escape' },
  { kind: 'search', sel: '[data-palette]', back: 'escape', search: true },
];
function find(sel) {
  return [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length && e.checkVisibility() && !e.closest('[hidden], [inert], dialog:not([open]), [popover]:not(:popover-open)')) || null;
}
function where() {
  const a = document.activeElement;
  const typable = !!a && (a.isContentEditable || a.matches('textarea, select, input:not([type="checkbox"], [type="radio"], [type="range"], [type="button"], [type="submit"], [type="reset"], [type="color"], [type="file"])'));
  const search = typable && a.matches('input[type="search"], .s4-search input, [role="search"] input, input[role="combobox"]');
  const bits = []; for (let n = a; n && n !== document.body && bits.length < 3; n = n.parentElement) { let s = n.tagName.toLowerCase(); if (n.id) s += '#' + n.id; else if (n.classList.length) s += '.' + [...n.classList].slice(0, 2).join('.'); bits.unshift(s); }
  return { typable, search, at: bits.join(' > ') };
}
export async function cursorAudit(page) {
  const out = [];
  for (const k of KINDS) {
    const h = await page.evaluateHandle(find, k.sel), el = h.asElement();
    if (!el) continue;
    const name = ((await el.getAttribute('aria-label')) || (await el.textContent()) || '').trim().replace(/\s+/g, ' ').slice(0, 30);
    try {
      await page.evaluate(() => { const a = document.activeElement; if (a && a.blur) a.blur(); });
      await el.click({ timeout: 3000 });
      await quiet(page);
      const w = await page.evaluate(where);
      if (k.search && !w.search) out.push(`the search button "${name}" opened search without the cursor in its search field (decision 0087: the person's own click on a search button puts the cursor there, so they type at once)`);
      else if (!k.search && w.typable) out.push(`the ${k.kind} opened by "${name}" put the cursor in a field (${w.at}) (decision 0049: only the person's own tap does; a search button is the one exception, 0087)`);
      if (k.back === 'escape') await page.keyboard.press('Escape');
      else if (k.back === 'again') { const again = await page.evaluateHandle(find, k.sel); const a = again.asElement(); if (a) await a.click({ timeout: 3000 }); }
      else await page.evaluate(() => history.back());
      await quiet(page);
    } catch (e) { /* not clickable here: the other audits say why */ }
  }
  return out;
}
