/* Floating glass that lies over content (decision 0097). Shared by the page checker (check.mjs) and the suite. Runs in Node
   with a Playwright page:  const problems = await floatAudit(page);
   Fails:
     - a selection bar (.s4-selection-bar) inside a top app bar or site header: it floats near the bottom of the app body,
       never docked in the top bar (docked);
     - a selection bar, jump pill, media chip or media strip, fast-index bubble or chart tip that is not glass where glass is
       on (not glass), shown with the bar's own markup (hidden ones are skipped; they are shown for a moment to be measured). */
export async function floatAudit(page) {
  return page.evaluate(() => {
    const out = [], solid = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s4-glass-tint-opacity-float')) >= 1;
    const name = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '.' + [...e.classList].slice(0, 2).join('.'));
    for (const b of document.querySelectorAll('.s4-selection-bar')) {
      if (b.closest('.s4-top-app-bar, .s4-site-header')) out.push(`${name(b)} is docked in the top bar: while rows are picked the selection bar floats near the bottom of the app body, above the nav bar on a phone (decision 0097) (docked)`);
    }
    if (!solid) {
      for (const e of document.querySelectorAll('.s4-selection-bar, .s4-jump-pill, .s4-media-chip, .s4-media-bar, .s4-index-bubble, .s4-chart-tip')) {
        const was = e.hidden; if (was) e.hidden = false;
        const cs = getComputedStyle(e), glass = /blur\((?!0px)/.test(cs.backdropFilter || cs.webkitBackdropFilter || '');
        if (was) e.hidden = true;
        if (!glass && cs.display !== 'none' && !e.closest('[data-glass="off"]')) out.push(`${name(e)} lies over content and is not glass (decision 0097) (not glass)`);
      }
    }
    return out;
  });
}
