# 0088: Flat glass: one even line all round (2026-12-04)

**Status:** the owner's answers to the Flat Glass Edge lab (`explore/review-flat-glass.html`): Q1 B, Q2 A, Q3 B, "make it uniform,
and update the tab bar as well to whatever you think is best". Replaces the edge geometry of [0034](0034-ios-calibrated-edge.md),
[0036](0036-dynamic-edge-glow-and-shade.md), [0037](0037-glow-shade-flip.md) and
[0080](0080-a-softer-glow-scaled-to-the-surface.md); keeps [0064](0064-calm-dialogs-docked-glass.md)'s docked hairline, which
becomes the one line every glass surface draws. The glass itself (tint 75%, blur 8, saturate 150%, 0021) does not change.

## What the owner said
"I may want to switch to a flatter glass look instead of the top and bottom edge types. Maybe same glass surface, but a thin uniform
line similar to the tab bar." Then, after the lab: go with the picks, make it uniform, and update the tab bar too.

## The rules
1. **Floating glass draws one line all the way round**, one device pixel (`--_hair`, the same width the docked bars use), in
   `--s4-glass-edge-line` (dark ink at 20% on light glass, white at 16% on dark). It follows the corners. Nothing else: no rim, no
   glow, no shade, no lit top or bottom. Menus, tooltips, snackbars, FABs, floating toolbars, floating panels, dialogs, the palette.
2. **The line is neutral**, never the accent, in both color modes (neutral and tinted surfaces).
3. **Docked bars draw the same line**, the same color and weight, only on the edge that faces the content (they run off the screen):
   the scrolled top bar and site header at the bottom, the nav bar (the tab bar) and a docked toolbar at the top, an overlay rail at
   its end. That is what they draw today; the tab bar is now the reference every glass surface matches, not an exception.
4. **The tab bar stays docked** ([0038](0038-everything-floating.md) tried floating bars and reverted). It keeps its one top line, its glass and its indicator; it
   now shares one token and one rule with every other glass surface, so a later change to the line changes both at once.
5. **High contrast, reduced transparency and no backdrop-filter** keep solid surfaces; the line becomes `outline` there (a firmer
   1px in forced colors), as before.
6. **The glow machinery goes**: `--_glass-h` per component, `glass.js`'s height measurement, the glow and shade tokens and the
   lightness flip, and the 15%-glow checks in the page checker and the suite. Public names that go are listed in
   `migrations/1.2.0.json` and stay aliases (doing nothing) for one minor version (0075).

## Why
The rim and glow were calibrated to iOS's lit edge (0034); at small sizes and on Windows' fractional scales they read as two lines
and a smudge, and they needed per-component heights to stay soft (0080). One even line is flatter, matches the tab bar the owner
likes, costs nothing to compute, and frees core CSS and script budget.

## Rules bullet (for CLAUDE.md)
- Decision 0088 (flat glass, replaces the edge of 0034/0036/0037/0080): every glass surface draws one neutral device-pixel line, `--s4-glass-edge-line`: floating glass all the way round (following its corners), docked bars (top bar scrolled, site header, the tab bar, docked toolbar, overlay rail) only on the edge facing the content; no rim, glow, shade or lit top; the glass itself is unchanged; the tab bar stays docked and is the reference.

## Built (2026-12-04, round 0067, branch `round67/glass`)
`components/glass/glass.css` draws `inset 0 0 0 var(--_hair) var(--s4-glass-edge-line)` on every floating glass surface and the
one-edge version on docked bars, from the same `--_hair` and token; the rim, glow, shade, flip, `--_glass-h` and `glass.js` are
gone, and the twelve retired tokens are aliases with no effect until 1.3.0 (`migrations/1.2.0.json`). Proof: `edgeAudit`
(`skill/orion/scripts/silent.mjs`) in the page checker and the suite fails floating glass with a rim, a glow, a shade or a line
on only some sides, and a docked bar with more than its one line (`tests/fixtures/bad-edge.html`, `npm run test:checker`).
