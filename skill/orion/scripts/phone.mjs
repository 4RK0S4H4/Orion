/* A website on a phone (issue #32, decision 0121). Shared by the page checker (check.mjs, its 390 view) and the checker
   proofs (tests/checker.mjs). Only on a site page (body.s4-site); tests/site-phone.mjs measures the same and more on the
   site templates, with the safe areas of an iPhone.
     const problems = await phoneAudit(page);
   - every control you tap is at least 44 by 44 (its hit area: a button's ::after counts), except a link inside running
     text, which follows its text;
   - a field's text is at least 16px, or Safari zooms the whole page in when the field is focused;
   - one accent job with the header's menu open (decision 0070, GitHub #38): the header's kept action and the open menu show
     one filled action between them (the menu once repeated the kept Pre-Order: three filled on one screen with the hero's). */
import { quiet } from './quiet.mjs';
export async function phoneAudit(page) {
  const { site, out } = await audit(page);
  const menu = page.locator('.s4-site-header .s4-site-menu-button').first();
  if (site && (await menu.count()) && (await menu.isVisible())) {
    const was = await menu.getAttribute('aria-expanded');   /* an earlier pass may have left it open */
    if (was !== 'true') { await menu.click(); await quiet(page); }
    const filled = await page.evaluate(() => {
      /* filled: the accent fill as drawn, or a filled button by its markup (on glass the menu may draw it through its tint) */
      const quietDefault = document.documentElement.getAttribute('data-buttons') === 'tonal';
      const fill = (b) => {
        const v = b.getAttribute('data-variant'), c = b.getAttribute('data-color');
        if ((v === 'filled' || (!v && !quietDefault)) && c !== 'neutral' && c !== 'error') return true;
        const p = document.createElement('i'); p.style.cssText = 'position:absolute;background:var(--md-sys-color-primary)'; b.parentElement.appendChild(p); const k = getComputedStyle(p).backgroundColor; p.remove(); return getComputedStyle(b).backgroundColor === k;
      };
      return [...document.querySelectorAll('.s4-site-header .s4-button, .s4-site-menu .s4-button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 1 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(b).visibility !== 'hidden' && fill(b); }).map((b) => b.textContent.trim().replace(/\s+/g, ' '));
    });
    if (process.env.S4_CHECK_DEBUG) console.log(`  (site menu: was ${was}, now ${await menu.getAttribute('aria-expanded')}; filled ${JSON.stringify(filled)}; buttons ${JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('.s4-site-header .s4-button, .s4-site-menu .s4-button')].map((b) => { const r = b.getBoundingClientRect(); return [b.textContent.trim(), Math.round(r.top), Math.round(r.width), getComputedStyle(b).backgroundColor, getComputedStyle(b).visibility]; })))})`);
    if (filled.length > 1) out.push(`with the site menu open, ${filled.length} filled actions show (${filled.map((t) => '"' + t + '"').join(', ')}): the header's kept action is the one filled action; the menu never repeats it (decision 0070, GitHub #38) (menu fills)`);
    if (was !== 'true' && (await menu.getAttribute('aria-expanded')) === 'true') { await menu.click(); await quiet(page); }
  }
  return out;
}
function audit(page) {
  return page.evaluate(() => {
    const out = [];
    if (!document.body.classList.contains('s4-site') || innerWidth >= 600) return { out };
    const name = (e) => { let s = e.tagName.toLowerCase(); if (e.id) s += '#' + e.id; else if (typeof e.className === 'string' && e.className.trim()) s += '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.'); const t = (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24); return t ? `${s} "${t}"` : s; };
    const shown = (e) => {
      if (e.closest('[hidden], [inert], [aria-hidden="true"], .s4-visually-hidden, .s4-skip-link')) return false;
      const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
      return r.width >= 2 && r.height >= 2 && cs.visibility !== 'hidden' && +cs.opacity > 0.05;
    };
    const inText = (a) => { const p = a.parentElement; return getComputedStyle(a).display === 'inline' && p && p.textContent.trim().length > a.textContent.trim().length + 2; };
    for (const e of document.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="tab"], [role="switch"]')) {
      if (!shown(e) || e.disabled || (e.tagName === 'A' && inText(e))) continue;
      const host = e.matches('input, select, textarea') && e.closest('label, .s4-text-field, .s4-switch, .s4-checkbox, .s4-radio, .s4-slider, .s4-search');
      let { width: w, height: h } = (host || e).getBoundingClientRect();
      for (const ps of ['::before', '::after']) { const cs = getComputedStyle(e, ps); if (cs.content !== 'none' && cs.position === 'absolute') { w = Math.max(w, parseFloat(cs.width) || 0); h = Math.max(h, parseFloat(cs.height) || 0); } }
      if (w < 43.5 || h < 43.5) out.push(`${name(e)} is a ${Math.round(w)}x${Math.round(h)} target: on a phone everything you tap on a site page is at least 44 by 44, a link in running text aside (Orion's site parts are; give a page's own link the room, e.g. min-block-size: var(--s4-size-touch-target)) (decision 0121) (small target)`);
    }
    for (const e of document.querySelectorAll('input:not([type="checkbox"], [type="radio"], [type="range"], [type="hidden"], [type="color"], [type="file"], [type="button"], [type="submit"], [type="reset"], [type="image"]), select, textarea')) {
      const box = e.closest('label, .s4-text-field, .s4-search') || e;
      if (!shown(box)) continue;
      const fs = parseFloat(getComputedStyle(e).fontSize);
      if (fs < 16) out.push(`${name(e)} has ${fs}px text: Safari on a phone zooms the page in when a field under 16px is focused (decision 0121; a compact density is for a desktop window) (field zoom)`);
    }
    return { site: true, out };
  });
}
