# 0124: One selection language (2026-12-19)

**Status:** the owner's call, 2026-12-19, in the One Selection Language lab
([`explore/review-selection.html`](../../explore/review-selection.html)), answers **A, A, A**: the family A (accent for where
you are, neutral for what you pick), rows A (the tabs' strong neutral), motion A (strips slide, rows fill in place). The owner confirmed these answers in chat on 2026-12-20. **Bent by [0134](0134-the-scrollbar-and-the-selection.md) for selected text only** (the owner's answer in the Browser Parts lab, 2026-12-23): `::selection` wears the accent's selection tone (`secondary-container`), a passing mark like the caret; everything you pick keeps the neutral. The
audit behind the lab: [`docs/reviews/selection-audit.md`](../reviews/selection-audit.md) (round 123). Amends
[0070](0070-one-accent-job-per-screen-brand-trial.md) and [0068](0068-one-accent-fill-per-region-wide-windows-site-icons.md) only where they marked a list's open item and a
rail's tree selection with a quiet neutral (the rows' own selection is neutral now, so those marks take it), and the rows'
selection tone of [0063](0063-the-eleven-calls.md) (the soft accent tint). Keeps 0105, 0111, 0112, 0113, 0114,
0115. Built in round 127 (GitHub #27).

**Amended by [0125](0125-a-pick-you-can-see-on-glass.md) (round 129, 2026-12-20):** on glass a row you pick is no longer
the thin tint described in point 1 (1.2 to 1.3:1 from the glass, nearly invisible in dark mode over a white backdrop) but
solid, the inverted neutral (`inverse-surface`, words `inverse-on-surface`), 5:1 or more from the glass over any backdrop.
Off glass the rows keep this record's strong neutral.

## The family
| What | Selected looks like | Words on it | When it moves |
|---|---|---|---|
| Nav bar and rail (where you are) | the one accent selection, `--s4-color-nav-selected` (0113) | the accent's own tone, copies changing under it (0114) | the highlight slides (Ink) |
| Filter and input chips, connected button groups (what you set) | inverted, `inverse-surface` (0105, 0111) | `inverse-on-surface`; a group's copies change under its ink (0112) | chips fill in place (State); the group's ink slides |
| Tabs | the strong neutral: `on-surface` at 34% light, 25% dark (0113) | `on-surface`, heavier | the indicator slides (Ink) |
| List, tree, menu (radio and check items), combobox and table rows (what you pick) | **the same strong neutral** (was the soft accent tint, `secondary-container`) | **`on-surface`, a step heavier** (a table row keeps its weight, so no column moves) | **fill in place with State** |
| Switches, checkboxes, radios | the accent (small marks that say On) | `on-primary` | the knob travels, the box and dot fill |

## What changed
1. **Rows take the tab's strong neutral.** A selected or current list row (`aria-selected`, `aria-current`), a picked row of
   the direct pack, a selected tree row, a checked menu item (`role="menuitemradio"`/`menuitemcheckbox` with `aria-checked`,
   not a `data-check` item, which keeps its check mark), a selected combobox option and a checked or picked table row wear
   `on-surface` at 34% (light) or 25% (dark) over what they sit on, their words (headline and supporting text alike)
   `on-surface`, a step heavier. A table row and a swiped row's face are solid (the same color mixed into the table's or the
   row's own surface), so a pinned cell matches and the face still covers its actions. The open item of a list beside its
   detail and a tree's selection in the rail, which 0070 and 0068 marked with the quiet highest container because the rows'
   selection was an accent, take the same strong neutral; under 840 the open item still has no resting mark (0085). A tree
   in a window that is not in front still turns quieter (desktop.css). **On glass** (a menu, a combobox's list, a dialog, a
   panel) the strong neutral cannot keep the glass guarantee (its words fell to 3.6:1 over a white backdrop in dark mode, 4.4:1
   over black in light): there a row you pick is the glass's own neutral selection, `on-surface` at
   `--s4-glass-fill-selected-opacity` (0082; `check:glass` proves its words over any backdrop), with the heavier words. A
   selected row's keyboard ring is drawn on its fill in `on-surface`, its words' color (the accent ring was 2.8:1 there).
2. **Measured** (`check:accent`, every neutral and tinted scheme, light, dark and high contrast): from a page or a pane the
   row stands 2.05:1 at worst and its words 7.22:1 (as the tab: 2:1 and 7:1 needed); on a card, a menu or a rail 2.02:1 and
   4.61:1; on tinted surfaces 1.85:1 and 5.21:1 (1.8 and 4.5 needed). The lab's audit painted 2.0 to 2.2:1 and 7.0 to 8.3:1. The
   soft tint it replaced was 1.1 to 2.0:1 from the rows around it, and with a seed a second accent selection beside the
   navigation's.
3. **Motion: strips slide, rows fill in place.** The navigation, tabs and button groups keep their sliding fills (the group's
   first move after load slides since round 124). Rows, the tree, menus and tables change in place with State. **The menu's
   radio item fills with State** (`background-color` and `color`, `--s4-motion-state`): it changed at once, the one selection
   that broke "nothing just changes" (0093).
4. **Every fill that moves carries its label** (0112, 0114): unchanged, the navigation and the button group carry copies;
   tabs need none (dark words on a light fill, a heavier weight).

## Held by
- `check:accent`: the rows' fill and words over the page, a pane, a card, a menu and a rail in every scheme; the old soft
  tint is the known-bad and must miss the 2:1 floor.
- The page checker (`silent.mjs`, `rows`): a selected row tinted with the accent (more colorful than what it sits on), under
  1.8:1 from it, or with words under 7:1 (4.5 on a tinted or raised surface) fails; a list, tree, menu, combobox or table row
  that changes its fill with no State fails. Fixtures `bad-row-tint.html` (a list row, a tree row and a checked table row in
  the old tint) and `bad-menu-instant.html` (a menu radio with no transition). The existing rules hold chips and groups
  (`bad-chip-selected.html`, `bad-group-selected.html`), tabs and the navigation (`bad-nav-faint.html`, `bad-nav-muted.html`,
  `bad-nav-label-color.html`, `bad-nav-ring.html`) and the accent selection count (a warning, 0070).
- `npm run test:regress`: a menu's radio item fills with State.

## Found and fixed in the same family (round 127)
- **The current destination's keyboard focus ring never showed.** The shared state layer makes every nav item a stack of its
  own (`isolation: isolate`, base.css), so the ring 0115 drew on the indicator's `::after` (z 2) was painted inside the item,
  under the highlight (z 1). Nav items in a bar or rail with the sliding highlight are no longer isolated; the bar is.
  `npm run test:navlabels` now compares painted pixels with and without focus (bar and rail, light and dark, seeded and
  Mono) and proves the old isolation changes none; the page checker fails a current destination that is a stack of its own
  (`bad-nav-ring-under.html`).
- **The icon on the nav highlight read gray.** Solar's duotone icons draw their large part at 38 to 42%: on the highlight
  that part was 1.9:1 (a mid gray on light gray in dark Mono), while the label was 7:1. On the highlight the icon keeps its
  duotone part at 65%: 3.42:1 at worst on the highlight and 1.75:1 from its strong part, so the drawing keeps its detail
  (`check:accent`, `test:navlabels` in Mono and seeded, page checker `bad-nav-icon-gray.html`).
- **Square buttons and pressed toggles had 0px corners.** `button.css` set `--_radius-selected: var(--_radius)` and
  `--_radius: var(--_radius-selected)` on the same element: a cycle, so both were invalid and the corner fell to 0, against
  "never sharp" (0023, 0024, 0052). The button now names `--_radius-round` and `--_radius-square` (12, 16 at m, 28 at l and
  xl, never rounder than round), as the icon button does; `data-shape="square"` rests square-ish; a selected toggle keeps its
  shape, as 0023 says (toggles no longer square off when selected), and still squares off while pressed. The page checker
  fails a control whose corners are all 0 (`bad-button-sharp.html`).
- **Websites' Theme buttons did nothing.** The theme controls (`data-theme-mode` and friends) lived in `swatches.js`, which the
  site bundle does not carry, so on every website template the footer's Dark button was pressed and the page stayed light. They
  now live with the button group (core and site bundles). `npm run test:regress` presses Dark on the six templates that
  have it and reloads.
