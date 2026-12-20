# Round 131: the browser's own parts, groundwork and quick wins (GitHub #35, decision 0127)

Branch `round131/browser-parts`. Phases 0 and 1 of [`plans/browser-parts.md`](../../plans/browser-parts.md), and GitHub #40's
item 1 (the disabled pick on glass), which waited on the room this round won.

## Room (phase 0)
The site stylesheet was at 45053 of 45056 bytes gzip. Where the bytes are (each part's own cost in the site bundle, gzip):
tokens 8.8 KB, the site kit 5.8, table 2.8, base 2.8, grays 1.8, slider 1.5, brands 1.4, glass 1.4. Inside the tokens the
24 spring easings (`linear()` with 41 stops) were about a third of the root block. Each stop was written with its input
(`0.03 2.5%`), and the inputs are always evenly spaced, which CSS Easing makes the default for stops without one. The minifier
now leaves them out when, and only when, every stop sits exactly at i/n: 1451 bytes gzip in the site stylesheet, 1434 in core,
the same in every bundle. The readable sources (`tokens.css`, `tokens.json`) keep the full form. `tests/regress.mjs` animates
each spring both ways and compares 161 samples (to 1e-6).

Looked at and not done: dropping the rules of components the site bundle leaves out (dialog, sheet, app shell, FAB glass in
glass.css and base.css; about 0.5 KB more, but `.s4-page` is both a component folder and pagination's item, so a rule by
folder name would have taken pagination's rules; it needs a reviewed list); minifier tweaks to media queries and `0px` (about
30 bytes); merging the duplicated dark and high-contrast token blocks (gzip already shares them: about 90 bytes each).

| Bundle (bytes gzip, budget) | Before (2.2.1) | After the minifier alone | After this round |
|---|---|---|---|
| site css (45056) | 45053 | 43602 | 43885 |
| core css (45056) | 42137 | 40703 | 41002 |
| tokens css (17408) | 16203 | 14774 | 15000 |
| site js (30720) | 30085 | | 30250 |
| core js (40960) | 37459 | | 37701 |
| full css (70963) | 70170 | | 69108 |
| full js (140186) | 137575 | | 137825 |

## Scrollbars in the checks (phase 0)
`launchOptions(name, { scrollbars: true })` adds `ignoreDefaultArgs: ['--hide-scrollbars']`. The page checker starts a second
Chromium for its 1280 light pass; the production suite does the same for Chromium's desktop-light pages (and relaunches either
if it dies). The phone pass is unchanged.

## Quick wins (phase 1)
All in `base.css` unless named; what each does and why is in decision 0127 and spec §13a. Notes:
- Link styles apply to `a[href]` without an `s4-` class, so no component's link changes (a nav item's or a list row's color
  still changes exactly where its own rules say). Prose's own link rule is gone (it would have painted a button link in prose
  the accent).
- The tap highlight moved to the root (inherited); the state-layer list's own line is gone. The per-component lines are left
  (harmless, and other rounds are editing those files).
- The autofill rule reads `--_bg`, the variable the field's box already paints with, so it follows hover and disabled.
- Doc tabs never wrote `title` (the plan's inventory said they did): nothing to change there.
- A rail item gets `data-tooltip` while the rail is collapsed; tooltip.js binds it at load, and one set later (the rail
  collapsed by the person) is bound by `S4.init(item)` a microtask later. tooltip.js shows nothing once the tip is taken off.

## What the scrollbars pass found
Each CI run with scrollbars on found something the hidden scrollbars had hidden: the gutter beside a desktop window's title bar,
the root's thumb counted as a snap by every motion check, a table wrap's scrollbar read as a cell tucked into its corner, a
collapsed desktop rail whose thin scrollbar cut its rows, the lanes of a board cut by the board's edge as the rail moved, and
(found with a diagnostic that names the words that moved and the boxes that changed size) the fluid type of the landing,
pricing and hub pages reflowing by a pixel at the first click: with `scrollbar-gutter: stable` on the root Chrome sizes `vw`
without the gutter once styles are worked out again. The gutter is now the app shell's only (app.css). The diagnostic stays
in midmotion.mjs's report of a snap in more than ten places.

## Checks
`skill/orion/scripts/native.mjs` (fixtures in the decision). The autofill rule cannot make a browser autofill, so it copies the
page's own `:autofill` rules (in their layers and media) onto a probe attribute, applies them to the first Orion field and
reads the field: an inset box-shadow as large as the field in the box's own fill, and words with a color. The modal rule opens
the page's first modal dialog or panel with `showModal()`, turns the wheel over the scrim and reads the scroll position. The
suite's modal lock runs in each engine on the panel page at 390 with touch, swipes the panel down with touch events and expects
it to close and give the page back where it was.

## The modal lock moved to an attribute
The first lock was `html:has(dialog:modal)` in base.css. After merging round 130, its speed check failed the dashboard's
button group: 477 elements restyled a tap against a budget of 350 (188 on main). With selector stats and invalidation
tracking (one extra CI run) the cost was the root's `:has()`: it scanned the whole page on every try (12 ms in the
data-table's search typing at 4x) and put every list row, icon and avatar under the shared `:has()` invalidation, so three
recalculations of about a hundred elements came with every tap. core.js now writes `data-s4-modal` on `<html>` while a
`dialog:modal` is open (a MutationObserver on the `open` attribute, so a dialog an app opens itself locks too), and
base.css reads the attribute.
