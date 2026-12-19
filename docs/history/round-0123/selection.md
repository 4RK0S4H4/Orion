# Round 123: one selection language, the audit and the lab (issue 27)

Branch `round123/selection-lab`. Steps 1 and 2 of issue 27 only; step 3 (building it, a decision record, a checker rule and a
fixture for each state) waits for the owner's answers. Nothing in `components/`, `tokens/` or `docs/decisions/` changed.

## What was done

- **The audit**: [`docs/reviews/selection-audit.md`](../../reviews/selection-audit.md), measured by `tests/selection-audit.mjs`
  (Playwright, not part of `npm test`). This sandbox has no browser, so the script ran in CI through a temporary step in the
  `site-misc` job, which printed its tables to the log; the step was removed before publishing. Every number in the audit and
  in the lab's descriptions comes from that log.
- **The lab**: [`explore/review-selection.html`](../../../explore/review-selection.html), three questions, each option two to four
  real 390 phone screens (`explore/selection-frame.html` through `explore/lib/phone-review.js`, which now takes an optional
  page and caption per screen). The drafts are in `explore/selection.css` and `explore/lib/selection.js`, scoped by
  `data-sl-*` attributes on the frame's `<html>`. The motion question's phones carry the scrubber. Added to
  `tests/lab-answers.mjs` (`npm run test:labs`).

## Questions for the owner, with the recommendation

1. **The family.** A (recommended): accent for where you are (the navigation), neutral for what you pick: chips and button
   groups invert as now, tabs keep 0113's strong neutral, and rows take that same strong neutral; switches, checkboxes and
   radios keep the accent. It keeps every answer from this month and fixes the one state left behind. B: everything but the
   navigation inverse (the issue's first idea, tabs too). C: one accent family (soft accent containers). D: today.
2. **Rows.** A (recommended): the tabs' strong neutral (2.0 to 2.2:1 from the rows around, words 7.0 to 8.3:1). B: inverted like
   a chip. C: a quiet fill and a dot. D: today's soft tint.
3. **Motion.** A (recommended): strips (navigation, tabs, button groups) slide; rows, menus, the tree and tables fill in place
   with State, like chips. B: rows slide too, with their words changing under the fill.

## Found on the way (not changed)

- **The button group's first move jumps** (audit finding 9). After the ink was placed without motion (the page opening, a
  resize), the next tap moves it with no slide, on the component's own page too: `place()` in `button-group.js` writes the new
  place, then measures the options (`getBoundingClientRect`, `inkCopies`), which makes the browser apply the place, and only
  then sets `data-animate`, so no transition starts. The nav pill and the tab indicator set it first and slide. `npm run
  test:group` misses it because `freeze()` always moves the pill once before the move it freezes. The fix (set `data-animate`
  before writing the place, and a test that taps once after load) is a core js change for step 3 or its own issue; the lab's
  phones work around it (`?lab=1` keeps the ink marked, `explore/lib/selection.js`).

- A menu's radio item changes its fill at once: `.s4-menu-item` has no background transition, so it is the one selection that
  "just changes" (0093). Whatever the owner picks for question 3, step 3 should give it the State fade at least.
- An input chip is not selected by a tap (chip.js toggles filter chips only); the audit selects it from code.
