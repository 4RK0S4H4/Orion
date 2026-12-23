# 0130: Selection in Mono (2026-12-20)

**Status:** the owner's answers to the Selection in Mono lab (`explore/review-mono-selection.html`, round 133, GitHub #39),
2026-12-20: question 1 A, question 2 not answered, question 3 A. Built in round 137. **Amended by [0136](0136-removals-that-migrate-and-a-lighter-dark-gray.md)
(the owner, 2026-12-23): the dark gray is #a6a6a6, not #a1a1a1, so it stands 3:1 or more from the nav bar's glass over a
white backdrop (3.02:1; words 7.93:1). The numbers below are round 137's; 0136 has today's.** Refines
[0124](0124-one-selection-language.md) (accent for where you are, black for what you pick) for Mono, the default with no
accent, and [0113](0113-navigation-you-can-see.md)'s monochrome highlight. Confirms [0125](0125-a-pick-you-can-see-on-glass.md).

## The problem
In Mono the selection language collapsed: the navigation's highlight (`primary-container`, #3b3b3b light, #d4d4d4 dark), the
filled main button (`primary`), button group picks and chips (`inverse-surface`), the pressed toggle, the current step
(`primary`) and the current page (`inverse-surface`) were all near-black (near-white in dark). The navigation's pill stood
1.21:1 (light) and 1.27:1 (dark) from a pick. Settings showed five identical black pills beside a black navigation pill.
With an accent the same screens read correctly: one accent for where you are, black for what you pick.

## Question 1, A: a mid gray for where you are
- **In Mono, where you are takes a mid gray:** `--s4-color-current`, #535353 light and #a1a1a1 dark (`on-surface` at 74%
  and 66% into the page, the lab's numbers), its words and icons `--s4-color-on-current` (the page's white, and #0e0e0e in
  dark). High contrast keeps the same grays (words #ffffff and #000000). It paints:
  - the nav bar's and rail's highlight (`--s4-color-nav-selected` falls back to it);
  - the current step's dot (`.s4-stepper [data-state="current"] > .s4-step-dot`);
  - the current page (`.s4-page[aria-current]`).
- **What you pick stays black:** button groups, chips, pressed toggles, picked rows on glass (the inverted pill) and the filled
  main button keep their roles.
- **With an accent nothing changes.** Color-kit writes `--s4-color-current` and `--s4-color-on-current` as `initial` for every
  seed (page, scoped accents, brand files, light and dark, standard and high contrast), so each part falls back to the role it
  had: the accent's highlight, `primary` for the step, `inverse-surface` for the page. The gray dial's warm and cool
  temperatures tint the gray as they tint every other gray (`gray.css`, same lightness).
- **Through tokens:** two new tokens in `tokens/src/status.tokens.json` (with their four modes). No component writes a hex.

## Measured
WCAG contrast from the token values (`check:tokens`, `check:accent`):

| | light | dark | high contrast | dark high contrast |
|---|---|---|---|---|
| words and icons on it | 7.69 | 7.47 | 7.69 | 8.13 |
| from the page (`surface`) | 7.69 | 7.47 | 7.31 | 7.19 |
| from a pane (`surface-container-low`) | 7.06 | 6.87 | 6.81 | 6.38 |
| from the bar (`surface-container`) | 6.69 | 6.45 | 5.94 | 5.11 |
| from a pick (`inverse-surface`) | 1.77 | 2.21 | 1.72 | 1.99 |
| from the filled button (`primary`) | 2.73 | 2.58 | 2.73 | 2.59 |

0113 asks 3:1 from the bar and 7:1 for the words: both hold. The old pill was 1.21 and 1.27:1 from a pick and 1.46 to 1.88:1
from the filled button. On the nav bar's glass (75% `surface-container`, over a pure white and a pure black backdrop, the ends
every backdrop lies between): light 6.93:1 over white and 3.67:1 over black; dark 6.94:1 over black and **2.84:1 over white**.
That last case (dark mode, a pure white picture right under the bar) is the one place the gray stands under 3:1 from what is
around it; the pill's own words keep 7.47:1. A gray of #a6a6a6 would reach 3.02:1 there (2.08:1 from a pick, words 7.93:1);
the owner's choice, #a1a1a1, is kept until the owner says otherwise. (2026-12-23: the owner chose #a6a6a6; decision 0136.)

## Question 2: standalone toggles
Not answered. Nothing changes: a neutral tonal toggle still inverts, an accent tonal toggle presses to `secondary`. The question
stays open on GitHub #39.

## Question 3, A: keep 0125's solid inverted row
The owner confirmed 0125: a row you pick on glass is solid, the inverted neutral, light mode's dark row in a light menu
included. Nothing to build; 0125's status records the confirmation.

## Bends
- With an accent the current page stays `inverse-surface`, a neutral, while in Mono it takes the gray: the lab asked only about
  Mono, and with an accent nothing was to change.
- A brand file written by `brand.mjs` before this round has no `--s4-color-current: initial`, so a branded page's current step
  and page show Mono's gray until the file is regenerated (the file already says to regenerate it after updating Orion). The
  navigation is unaffected: every brand file writes its highlight.

## Held by
- `check:tokens`: the gray 3:1 from every surface it sits on, its words 7:1, in all four modes.
- `check:accent`: in every mode the gray 1.5:1 or more from a pick and from the filled button and 3:1 from a page or pane; the
  old `primary-container` pill (1.14:1 at worst) is the known-bad and must fail; Mono's highlight goes through 0113's bar,
  label, icon and focus-ring checks; the glass numbers are printed.
- The page checker (`silent.mjs`): in Mono, a current destination, step or page under 1.5:1 from a pick or the filled main
  button fails (`tests/fixtures/bad-mono-place.html`: the highlight in `primary-container`, the step in `primary`, the page in
  `inverse-surface`).
