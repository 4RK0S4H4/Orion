# Round 133: the Selection in Mono lab (GitHub #39)

From the owner-requested review of 2.2.0 and 2.2.1 (2026-12-20). A lab only: nothing in components, tokens or decisions
changed. The build waits for the owner's answers; then it gets a decision, checker rules and fixtures.

## The lab
[`explore/review-mono-selection.html`](../../../explore/review-mono-selection.html), three questions, option A first and
recommended (CLAUDE.md's lab rules), a Notes field under each, Copy Answers at the end.

1. **Mono: where you are and what you pick.** In Mono the navigation's highlight (`primary-container`, #3b3b3b light,
   #d4d4d4 dark), the filled button (`primary`), picks (`inverse-surface`), the current step and the current page are all
   near-black: the nav pill is 1.21:1 (light) and 1.27:1 (dark) from a pick. The phones are the real Showcase (Settings
   and Controls, light and dark, no accent) with each draft imported from `explore/mono-selection.css`.
   - A (recommended): where you are (nav, current step, current page) takes a mid gray, on-surface at 74% into the page in
     light (#535353, white words 7.65:1, 6.66:1 from the bar) and 66% in dark (#a1a1a1, black words 7.49:1, 6.47:1 from the
     bar), so it keeps 0113's 3:1 and 7:1; 1.77:1 (light) and 2.20:1 (dark) from a pick.
   - B: picks one step lighter (on-surface 62% light #6f6f6f, words 5.01:1, 3.87:1 from the track; 60% dark #949494, words
     6.35:1, 4.15:1 from the track); 2.23 and 2.05:1 from the nav pill.
   - C: where you are takes the tabs' strong neutral (2.13:1 from the bar, words 7.33 light, 6.70 dark): under 0113's 3:1.
   - D: today.
2. **Standalone toggles** (left open from #21). A: every pressed tonal toggle inverts (accent tonal ones too, which today
   press to `secondary`): 10.48:1 (light) and 10.79:1 (dark) from unpressed. B: the strong neutral, 1.67 to 1.80:1 (light)
   and 1.33 to 1.50:1 (dark) from unpressed. C: today.
3. **The pick on glass** (0125). Measured on the menu's glass (75% `surface-container` over a pure white and a pure black
   backdrop), Mono. A (keep 0125, inverse): light 12.24 over white, 6.49 over black; dark 6.24 and 15.39. B (raised gray
   `surface-container-highest` solid, with a check): light 1.17 and 1.61, dark 1.73 and 1.43; the check 13.84 and 10.79 on
   it. C (strong neutral solid, with a check): light 2.21 and 1.17, dark 1.07 and 2.30; words and check 7.33 and 6.70. D
   (check only): no fill; the check on the glass light 16.16 and 8.57, dark 6.24 and 15.39.

The numbers come from the token values with WCAG luminance (a script in the round's scratch space, the same formulas as
`check:glass` and `check:accent`); a solid fill on glass is measured against the glass over the two ends every backdrop
lies between.

## Files
- `explore/review-mono-selection.html`, `explore/mono-selection.css` (the drafts), `explore/mono-frame.html` (questions 2
  and 3: real components; `?s=toggles|menu&theme&seed&q2&q3`).
- `explore/lib/phone-review.js`: a Showcase screen may set `seed` (never saved), `attrs` on the frame's `<html>` and `at`
  (a part to scroll into view). Screens without them behave as before.
- `explore/lib/questions.js` (`mono-selection`), `tests/lab-answers.mjs` (the lab is in the default list).
