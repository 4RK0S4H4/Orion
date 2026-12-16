# 0109: Fit to the box (2026-12-15)

**Status:** the owner's answer to the Fit to the Box lab (`explore/review-color-fit.html`, question 2: A, Each Piece Fits
Its Own Box), with the note: "I want Orion to be a top class design language for both mobile and desktop, ideally making it
super easy to have webpages that work great on both. Mobile has all the information and easy to use, and the desktop
version maybe has more info taking advantage of the bigger screen." Refines 0058, 0068 and 0073. Built in round 107.

## The rule
**A phone has all the information; a wide box adds, never removes.** Pieces lay themselves out by the box they sit in, not
the window. The app shell keeps its window classes (nav bar or rail, one pane or two, the bottom card for questions).

## What changed
1. **Boxes.** Split panes, cards and panels join panes, forms and tables as boxes (`container-type: inline-size`). Box sizes:
   narrow (under 400), medium (400 to 599), wide (600 and up). The app's content area is not made a box: an app's own
   unnamed `@container` rule (the chat template's side column) reads the app today and would silently change.
2. **Window queries that meant the box became container queries:** a list's tighter gaps (under a 300 box; was a window under
   360), a stepper's labels (only the current one under a 480 box; was a window under 600), a filter's one scrolling row of
   views and chips (under a 600 box). A pane's padding keeps following the window class in an app (its rhythm is not this
   round's; it now names `s4-app`, since the nearest box would otherwise be a split pane or card).
3. **The `fit` pack** (opt-in, 0.7 KB): `data-wide-only` (extra information shown only in a wide box), `.s4-card[data-adapt]`
   (the picture above the words in a narrow card, beside them from a medium one), `.s4-dl[data-adapt]` (two columns of rows in
   a wide box). Without the pack nothing is hidden.
4. **Checks:** the page checker fails a control, heading or status inside `data-wide-only` (`tests/fixtures/bad-wide-only.html`);
   `npm run test:fit` measures the same card, stats, list and details in a 280, 480 and 800 box at 1280, everything shown at
   390, right-to-left, and that the shell still follows the window. The demo and every template were compared element by
   element at 390, 1024, 1280 and 1600 before and after: identical except lists in boxes under 300 (a 277 pane in the gallery,
   the joined third pane in list-detail at 1600), whose gaps tighten by 4px.
5. **Already fitting their box** and documented as such: stat rows, form rows (two columns from a 600 form), data tables
   (priority folding, decision 0083), the site sections.

## Where it bends a rule
- An app's own unnamed `@container` rule inside a split pane, card or panel now measures that box; a rule meant for the whole
  app names it (`@container s4-app (…)`). Listed as a judgment item in the next release's migration (`migrations/2.0.0.json`, `2.0.0-fit-box`).
- Dialogs are not boxes: they size to their content (`fit-content`), and a box cannot. Their contents are a question and two
  or three answers.
- The full bundle's budget grows by the new packs' own sizes (decision 0099): css 67 -> 68, js 127 -> 129, with 0108.
