/* Pieces an app takes from Orion (decision 0107). Shared by the page checker (check.mjs) and the checker proofs
   (tests/checker.mjs). Runs in Node with a Playwright page:

     const { errors, warnings } = await pieceAudit(page);

   A heading with an action (.s4-section-head) starts with its heading and holds at most one action, a quiet text button
   (data-variant="text" data-color="neutral"), so the screen's one accent stays free. A week (.s4-month[data-week]) is one
   row of days at least 48 tall. A picture frame with data-fallback holds a tile to show; a picture that failed outside one
   leaves a broken image. */
export async function pieceAudit(page) {
  return page.evaluate(() => {
    const errors = [], warnings = [];
    const name = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].slice(0, 2).map((c) => '.' + c).join('');
    for (const h of document.querySelectorAll('.s4-section-head')) {
      const first = h.firstElementChild;
      if (!first || !/^H[1-6]$/.test(first.tagName) && first.getAttribute('role') !== 'heading') errors.push(`${name(h)} does not start with a heading: a heading with an action is the heading, then one quiet text button (decision 0107) (section head)`);
      const acts = h.querySelectorAll(':scope > :is(button, a, .s4-button, .s4-icon-button)');
      if (acts.length > 1) warnings.push(`${name(h)} holds ${acts.length} actions: a heading carries one; put more in a menu or the section (decision 0107) (section head actions)`);
      for (const b of acts) if (b.getAttribute('data-variant') !== 'text' || b.getAttribute('data-color') !== 'neutral') warnings.push(`the action in ${name(h)} is not a neutral text button (data-variant="text" data-color="neutral"): a heading's action stays quiet so the screen's one accent is free (decisions 0070, 0107) (loud section action)`);
    }
    for (const w of document.querySelectorAll('.s4-month[data-week]')) {
      const days = [...w.querySelectorAll('.s4-month-day')];
      if (!days.length || !w.getClientRects().length || !days[0].getBoundingClientRect().height) continue;   /* not on screen (a hidden view) */
      const tops = new Set(days.map((d) => Math.round(d.getBoundingClientRect().top)));
      if (tops.size > 1) errors.push(`the week ${name(w)} wraps onto ${tops.size} rows: a week is one joined track of seven days (decision 0107) (week wraps)`);
      const short = days.find((d) => d.getBoundingClientRect().height < 47.5);
      if (short) errors.push(`a day in the week ${name(w)} is ${Math.round(short.getBoundingClientRect().height)}px tall: a week's days are at least 48, a full touch target (decision 0107) (week day size)`);
    }
    for (const f of document.querySelectorAll('[data-fallback]')) {
      if (![...f.children].some((c) => c.tagName !== 'IMG')) errors.push(`${name(f)} has data-fallback but no tile: hold one element beside the img (an icon, and a word where there is room) to show when the picture is missing or fails (decision 0107) (fallback tile)`);
    }
    for (const img of document.querySelectorAll('img')) {
      if (img.closest('[data-fallback]') || !img.complete || img.naturalWidth || !img.getAttribute('src')) continue;
      if (img.getBoundingClientRect().width < 2) continue;
      warnings.push(`the picture ${img.getAttribute('src').slice(0, 40)} failed and shows a broken image: put it in a frame with data-fallback and a quiet tile (decision 0107) (broken picture)`);
    }
    return { errors, warnings };
  });
}
