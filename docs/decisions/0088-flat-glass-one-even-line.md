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

## Amended 2026-12-04 (issue 141)
**What the owner saw** on the iPhone, once this shipped: "the glass is no longer transparent and I don't see an edge line"
(`docs/issues/img/2026-12-04-flat-glass-faint.png`: old left, new right; dark top, light bottom). The glass numbers had not
changed. The line had: one device pixel is a third of a point on a 3x phone, and in white at 16% or ink at 20% it vanished; on
the light FAB in dark mode a white line could not show at all. Without the old glow, the glass read as a flat solid patch.

**The fix, inside this decision's intent** ("a thin uniform line similar to the tab bar"):
1. **The line is one CSS pixel**, not a device pixel (two or three device pixels on a phone, one on a 1x monitor), on floating
   glass and on docked bars alike (`--_hair` is 1px everywhere).
2. **Its color comes from the surface it sits on, not from the page's mode**: the glass's own text color at 24%. `glass.css`
   defines the public token `--s4-glass-edge-line` as `color-mix(in srgb, currentColor 24%, transparent)` on `:root` and on every
   glass surface, so it resolves where the line is drawn: on-surface on surface glass (a light line on dark glass, a dark one on
   light glass) and the FAB's own on-color on a FAB (a dark line on a light FAB in dark mode, a light one on a dark FAB). It is
   still never the accent. Where glass is solid it is transparent. 24% was tuned by eye on screenshots at 390 (3x) and 1280: a
   dark menu over dark content, a light menu over light content, the light FAB in dark mode, the dark FAB in light mode, primary,
   secondary and tertiary FABs, the snackbar and the tooltip.
3. **Docked bars draw the same 1px line, by the same color rule**, on their content-facing edge, so every glass surface still
   matches the tab bar.
4. **Proof**: `edgeAudit` also fails floating glass whose line, laid over its own glass (the tint over the page behind it), is
   less than 1.3:1 from the glass (`tests/fixtures/bad-edge-color.html`: a fixed white line on a light FAB and on light glass);
   in the Showcase the line measures 1.42 to 2.05:1 across monochrome, blue and orange seeds, dark and light.

The tint (75%) is unchanged. Whether the glass should be clearer is a separate question for the owner, asked in
`explore/review-glass-clarity.html` (75%, 65%, 55%, with the new line).

## Amended 2026-12-05 (issue 142)
The owner's iPhone showed solid glass with no line (`docs/issues/img/2026-12-05-iphone-glass-broken.png`). Measured, it is
Orion's high contrast palette: the phone has Increase Contrast on, and high contrast makes all glass solid (unchanged, by
design). WebKit draws the glass and the line as Chromium does. The amendment is to the "where glass is solid it is
transparent" part of the line rule, which did not hold everywhere:
1. **The line strength's default has no weight of its own** (`:where(:root)`), so `data-contrast="high"`, `data-glass="off"` and
   reduced transparency turn it off; before, the plain `:root` default outweighed the first two.
2. **The system's own high contrast turns it off too** (`@media (prefers-contrast: more)` on a root with no `data-contrast`),
   as it already made the glass solid through the tokens.
3. **Proof**: `edgeAudit` fails glass that is solid (an opaque tint or no backdrop blur) and still draws a line
   (`tests/fixtures/bad-edge-solid.html`); `tests/reach.mjs` has a `contrast` pass (`prefers-contrast: more`, at rest and with
   every menu and panel open).

Open for the owner: whether glass should stay glass (firmer) under Increase Contrast instead of turning solid.

### Rules bullet, amended (for CLAUDE.md)
- Decision 0088 (flat glass, replaces the edge of 0034/0036/0037/0080; amended 2026-12-04, issue 141): every glass surface draws one 1px line, `--s4-glass-edge-line`, in the glass's own text color at 24% (`color-mix(in srgb, currentColor 24%, transparent)`: on-surface on surface glass, the FAB's on-color on a FAB; never the accent, never a fixed white or ink): floating glass all the way round (following its corners), docked bars (top bar scrolled, site header, the tab bar, docked toolbar, overlay rail) only on the edge facing the content; no rim, glow, shade or lit top; the glass itself is unchanged; the tab bar stays docked and is the reference. `edgeAudit` fails a line under 1.3:1 from its own glass (`tests/fixtures/bad-edge-color.html`).

## Amended 2026-12-05 (issue 144): the thin line restored
**What the owner found**: the report behind issue 141 ("no edge line, glass not transparent") was the Claude iOS app's in-app
browser; in Safari the first build of this decision showed as intended. With 141's line (one CSS pixel at 24%, three device
pixels on a phone) the owner said: "I feel like the edge line is too prominent. Maybe you made a change by mistake due to the bug."

**The amendment** (it replaces points 1 and 3 of the 2026-12-04 amendment and the 24% of its point 2; point 2's color rule stays):
1. **The line is one device pixel again**, on floating glass and docked bars alike (`--_hair`: 1px, .5px at 2x, `1px / 3` at
   3x), the width the tab bar drew since 0064.
2. **Its color still comes from the surface** (the one real fix of 141): the glass's own text color, so a light FAB in dark
   mode gets a dark line. Its strength is the first build's: 20% on light glass and 17% on dark glass, which reads as the 16%
   white (on-surface is a touch under white). `glass.css` scales `color-mix(in srgb, currentColor 20%, transparent)` by the
   line color's own oklch lightness (`1.03 - .18 l`), so it follows the glass's lightness, not the page's mode (a dark FAB in
   dark mode, a scoped `data-theme`); a browser without relative colors from `currentColor` draws 20% everywhere.
3. **Proof**: measured in the Showcase at 390 wide at 3x and at 1280 at 1x (one device pixel is drawn at its full alpha at
   either density, so they read the same): 1.50:1 on a light menu and the tab bar, 1.64:1 on dark ones (the first build: 1.50
   and 1.64; 141: 1.65 and 2.04 over three device pixels), 1.58:1 on the light FAB in dark mode (first build 1.11, 141 1.72),
   and 1.27:1 at the least across seven seeds, neutral and tinted surfaces and every FAB color. `edgeAudit`'s floor is 1.2:1,
   just below that, and still fails the fixed white line of `tests/fixtures/bad-edge-color.html` (about 1.1:1).
4. Issue 142's rules (the line goes wherever glass is solid; the `:where(:root)` default) are unchanged.

Comparison: `docs/issues/img/2026-12-05-glass-line-restored.png` (first build, issue 141, now).

### Rules bullet, amended 2026-12-05 (for CLAUDE.md)
- Decision 0088 (flat glass, replaces the edge of 0034/0036/0037/0080; amended 2026-12-04 and 2026-12-05, issues 141, 142, 144): every glass surface draws one device-pixel line (`--_hair`: 1px, .5px at 2x, a third at 3x), `--s4-glass-edge-line`, in the glass's own text color (`color-mix(in srgb, currentColor 20%, transparent)`, scaled by the line color's lightness to 17% on dark glass: on-surface on surface glass, the FAB's on-color on a FAB; never the accent, never a fixed white or ink): floating glass all the way round (following its corners), docked bars (top bar scrolled, site header, the tab bar, docked toolbar, overlay rail) only on the edge facing the content; no rim, glow, shade or lit top; the glass itself is unchanged; the tab bar stays docked and is the reference. `edgeAudit` fails a line under 1.2:1 from its own glass (`tests/fixtures/bad-edge-color.html`). Where glass turns solid (high contrast by `data-contrast` or `prefers-contrast: more`, reduced transparency, `data-glass="off"`) the line goes too (`tests/fixtures/bad-edge-solid.html`, the reach suite's `contrast` pass; issue 142).
