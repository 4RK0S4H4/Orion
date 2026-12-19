# Round 127: one selection language, built (issue 27, step 3)

Branch `round127/selection`. Decision [0124](../../decisions/0124-one-selection-language.md): the owner answered the One
Selection Language lab (`explore/review-selection.html`) **A, A, A**. The audit is `docs/reviews/selection-audit.md` (round 123).

## What changed, state by state

| State | Fill | Words | Contrast (check:accent, worst) | Motion |
|---|---|---|---|---|
| Nav bar, rail | unchanged (accent, 0113) | unchanged (0114); the icon's duotone part 65% on the highlight | icon's quiet part 3.42:1 on the highlight (was 1.94), 1.75:1 from its strong part | slides (unchanged) |
| Chips, button groups | unchanged (inverted) | unchanged | unchanged | chips in place, groups slide |
| Tabs | unchanged (strong neutral) | unchanged | 2.05 / 7.22 | slides |
| List, tree, combobox rows, checked menu items | `on-surface` 34% light / 25% dark (was `secondary-container`) | `on-surface`, a step heavier | 2.05:1 from a page or pane, words 7.22:1; on a card, menu surface or rail 2.02 / 4.61; tinted 1.85 / 5.21 | State (the menu item now too) |
| The same on glass (menus, a combobox list, dialogs) | `on-surface` at `--s4-glass-fill-selected-opacity` (0.14 light, 0.07 dark) | `on-surface`, heavier | check:glass: words 4.5:1 or more over any backdrop | State |
| Checked or picked table rows | the strong neutral, solid (mixed into the table's surface) | `on-surface` (weight unchanged) | as rows | State |
| Switches, checkboxes, radios | unchanged (accent) | unchanged | unchanged | unchanged |

A selected row's focus ring is `on-surface` (the accent ring measured 2.78 to 2.99:1 on the new fill in the reach suite).
The list's open item (`data-split-open`) and a rail's tree selection, quiet highest-container marks since 0070 and 0068, take
the rows' neutral; under 840 the open item keeps no resting mark (0085).

## As painted (selection-audit.mjs --today-only, Chromium in CI, the lab's phone frame at 390)

Run once through a temporary step in `site-misc`, removed before publishing. Each cell: fill, words, words on fill, fill from
what is around it, from an unselected neighbour. Unchanged states (chips, the group, tabs, the navigation, switches, checkboxes,
radios) paint the same numbers as in the round 123 audit.

| Row | Light, no seed | Light, blue seed | Dark, no seed | Dark, blue seed |
|---|---|---|---|---|
| Segmented list row | #b0b0b0 on #171717: 8.3, 2.2, 2.0 | the same (no hue) | #464646 / #ededed: 8.1, 2.0, 1.9 | the same |
| List row in a pane | #aaaaaa / #171717: 7.7, 2.1, 2.1 | the same | #4d4d4d / #ededed: 7.2, 2.1, 2.1 | the same |
| Tree row | #aaaaaa / #171717: 7.7, 2.1, 2.1 | the same | #4d4d4d / #ededed: 7.2, 2.1, 2.1 | the same |
| Menu radio (glass) | #d4d4d4 / #171717: 12.1, 1.3, 1.3 | the same | #292929 / #ededed: 12.5, 1.2, 1.2 | the same |
| Checked table row | #aaaaaa / #171717: 7.7, 2.1, 2.1 | the same | #4d4d4d / #ededed: 7.2, 2.1, 2.1 | the same |

Before (round 123): rows 1.1 to 2.0:1 from around, a blue tint with a seed; the menu radio 1.1 to 1.4:1 with an accent tint.
Motion: the menu radio now animates `background-color` over 90ms (State); before, only its press layer faded. The button
group's first move slides (round 124's fix holds).

## Why rows on glass are a tint

The first CI run failed the glass guarantee on every menu with a checked item: the strong neutral over glass, at the worst
backdrop, left the words at 4.42:1 (light, over black) and 3.57:1 (dark, over white). A sweep of the share (light 0.07 to 0.34,
dark 0.07 to 0.34) showed the tokens' `--s4-glass-fill-selected-opacity` is already the most that keeps 4.5:1. So on glass a
row you pick is that neutral tint (0082's neutral selection on glass), set through `--_pick` in glass.css's items-on-glass
block, which the rows read before their own value. It is much fainter than on a page, above all in dark mode.

## The four problems seen on the published site

1. **The current destination's focus ring was invisible.** Cause: base.css's shared state layer gives every `.s4-nav-item`
   `isolation: isolate`, so the item is its own stacking context; the ring on the indicator's `::after` (z 2) was ordered
   inside the item, which sat under the highlight (z 1). Round 116's test read the declared outline and color, not the
   composite. Fix: items of a bar or rail with the sliding highlight take `isolation: auto` (the bar is already isolated);
   the hover layer stays under the highlight as before. Proof: `test:navlabels` (now in CI, site-misc) screenshots the item
   with and without keyboard focus on the bar and the rail, light and dark, green and Mono, and requires 200 or more changed
   pixels, and that the same page with the old isolation changes fewer than 40; the page checker fails a current destination
   that is a stack of its own (`bad-nav-ring-under.html`).
2. **Square buttons and pressed toggles had 0px corners.** Cause: `--_radius-selected: var(--_radius)` on `.s4-button` and
   `--_radius: var(--_radius-selected)` on `[data-shape="square"]` and `[aria-pressed="true"]`, a cycle on one element, so both
   were invalid and `border-radius` fell to 0. It had been so since decision 0023. Fix: `--_radius-round` and
   `--_radius-square` as in icon-button.css (12, 16 at m, 28 at l and xl, clamped to the round radius); a pressed toggle keeps
   its round shape (0023 says toggles no longer square off when selected) and still squares off while held; the button group
   still sets its own radii. Proof: the page checker fails a button, icon button, chip or FAB whose corners are all 0
   (`bad-button-sharp.html` puts the cycle back); `test:regress` measures square, pressed, m and round, and the held press.
3. **The nav icons stayed gray.** Cause: not the color (the copy's icon is the label's color), the duotone: Solar's large part
   is drawn at `--s4-icon-duo-opacity`, 0.42 light and 0.38 dark, so on the highlight it was a mid gray, 1.94:1 at worst,
   beside a 7:1 label. Fix: on the highlight (and on a no-script indicator pill) the icon's duotone part is 65%: 3.42:1 at
   worst, and 1.75:1 from its strong part so the drawing keeps its detail (0.6 would have been 3.06 and 1.92). Proof:
   `check:accent` (every nav scheme; the page's own opacity is the known-bad), `test:navlabels` in Mono and seeded, the page
   checker (`bad-nav-icon-gray.html`).
4. **The landing page's Dark button did nothing.** Not deliberate: the Sprig brand file has a dark scheme. Cause: the theme
   controls (`data-theme-mode`, `data-theme-contrast`, `data-brand-dial`) were registered in `swatches.js`, which the site
   bundle does not include, so on landing, blog, docs, pricing and site the button group pressed but nothing called
   `S4.theme` (nothing saved, so a reload stayed light too). Settings, on the core bundle, worked. Fix: the block moved to
   `button-group.js` (core and site). Proof: `test:regress` presses Dark on all six templates with theme buttons and reloads.

## Budgets (gzip bytes, before and after)

| Bundle | Before | After | Budget |
|---|---|---|---|
| core css | 41801 | 41879 (+78) | 44 KB |
| core js | 37234 | 37193 (-41: the theme controls moved within core) | 40 KB |
| site css | 44729 | 44826 (+97) | 44 KB (230 bytes left) |
| site js | 29542 | 29795 (+253: the theme controls) | 30 KB |
| inputs pack css | 7183 | 7219 | |
| desktop pack css | 2893 | 2936 | |
| data pack css | 7729 | 7765 | |
| direct pack css | 2586 | 2638 | |

## Not changed, noticed

- The menu's checked item on glass is faint in dark mode (7% of on-surface): the glass guarantee caps it. Making it stronger
  would need denser menu glass or a mark (a check) on radio items; that is a question for the owner.
