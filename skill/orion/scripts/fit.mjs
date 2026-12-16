/* Fit to the box (decision 0109). Shared by the page checker (check.mjs) and the checker proofs (tests/checker.mjs).
     const problems = await fitAudit(page);
   A phone has all the information; a wide box adds, never removes. data-wide-only hides what it marks in a box under 600,
   so it may hold only extra information: never a control (a link, button, field, anything focusable), a heading or a
   status. */
export async function fitAudit(page) {
  return page.evaluate(() => {
    const out = [], ESSENTIAL = 'a[href], button, input, select, textarea, [role="button"], [role="link"], [tabindex]:not([tabindex="-1"]), h1, h2, h3, h4, h5, h6, [role="heading"], .s4-button, .s4-status, [role="status"], [role="alert"]';
    const name = (e) => { let s = e.tagName.toLowerCase(); if (e.id) s += '#' + e.id; else if (e.classList.length) s += '.' + [...e.classList].slice(0, 2).join('.'); return s; };
    for (const w of document.querySelectorAll('[data-wide-only]')) {
      const hit = w.matches(ESSENTIAL) ? w : w.querySelector(ESSENTIAL);
      if (hit) out.push(`${name(w)} is data-wide-only but ${hit === w ? 'is' : 'holds'} ${name(hit)} "${(hit.textContent || hit.getAttribute('aria-label') || '').trim().slice(0, 24)}": a narrow box hides it, and a phone must have every control, heading and status; wide only is for extra information (decision 0109) (wide only)`);
    }
    return out;
  });
}
