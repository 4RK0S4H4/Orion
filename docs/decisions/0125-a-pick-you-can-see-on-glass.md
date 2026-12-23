# 0125: A pick you can see on glass (2026-12-20)

**Status:** built in round 129 from the owner's own words on the menu page (Mono, dark, Sort By open over the white tile:
"I like how it looked before where it was clear what you selected. Find a solution that works for everything"). Amends
[0124](0124-one-selection-language.md) (rows on glass were a tint) and [0043](0043-adaptive-neutral-overhaul.md)'s "items on glass are
tints, never an opaque patch" for one thing: a row you pick. Keeps 0124's family (neutral for what you pick, accent for where
you are), 0088 (the edge), 0093 (nothing just changes) and the glass guarantee (on-surface words 4.5:1 on glass over any
backdrop).

**Confirmed** by the owner on 2026-12-20, light mode's dark row in a light menu included (the Selection in Mono lab's
question 3, A; recorded in [0130](0130-selection-in-mono.md)).

## The problem
Since round 127 a row you pick on glass (a checked menu radio or check item, a combobox option, a list, tree or table row in a
dialog, sheet or panel) was `on-surface` at `--s4-glass-fill-selected-opacity`, 14% light and 7% dark: the most a see-through
fill may carry under the glass guarantee. It stood only 1.29:1 (light) and 1.18:1 (dark) from the glass around it at the
worst backdrop in Mono (`check:glass`; 1.15 to 1.23 with a seed). Before 0124 it was the accent at the same share, which a
seed's hue made visible; in Mono it was as faint.

## What was tried and measured
The direction first named was a solid backing under the tab's strong neutral (`on-surface` 34% light, 25% dark, mixed into
the glass's own tint). Measured over every backdrop: it is 1.00:1 from the glass in dark mode over a white backdrop (the
owner's exact case: dark glass over white is about as gray as that fill), 1.03:1 in light over black with a seed, and its words
6.2 to 6.7:1 in dark. No solid fill with `on-surface` words can do better: in dark mode light words need a dark fill, and the
glass over a white backdrop is that dark; in light mode the best is 1.33:1. The fill has to turn the other way.

## The rule
- **A row you pick on glass is solid, the inverted neutral:** `inverse-surface`, its words, icons, supporting text and
  keyboard ring in `inverse-on-surface`, a step heavier as on a page. The same pair the chips and button groups wear (0105,
  0111) and, in Mono, the same strong pill as the navigation's highlight on its glass bar (0113: `#3b3b3b` with white words in
  light, `#d4d4d4` with black in dark). The rows around it stay glass. Off glass nothing changes (0124's strong neutral).
- **Measured** (`check:glass`, Mono and every seed with its own surfaces, standard, medium and high contrast, light and dark,
  at every tint the glass takes, over every backdrop): 5.03:1 at worst from the glass (Mono: 6.49:1 light over black, 6.24:1
  dark over white), words 7.04:1 at worst on it (Mono 12.13 light, 11.60 dark). Any backdrop (a photo, a colorful tile) puts
  the glass between its look over black and over white, so a solid fill's worst is the nearer of those two.
- **No second cue is needed:** the fill alone stands 5:1 or more. A `data-check` menu item keeps its check mark and no fill.
  Forced colors keep their own mark (menus, lists and comboboxes an outline in `Highlight`, the tree a `Highlight` fill).
- **Motion:** the fill and the words change together with State (`background-color` and `color`, 0093, 0124).
- **How:** glass.css's items-on-glass block sets `--_pick` (`inverse-surface`) and `--_pick-on` (`inverse-on-surface`); the
  rows (menu.css, combobox.css, list.css, tree.css, direct.css, table.css) read them before their own values. A disabled
  picked menu item or combobox option dims its `--_pick-on` words.

## Bends
- An opaque patch on glass (0043 said items on glass are tints). The navigation's highlight already is one; a pick is the one
  other.
- The words on the pick are `inverse-on-surface`, not glass's `on-surface`: they sit on the solid fill, not on the glass.
- In light mode a picked row is a dark row in a light menu, as heavy as a selected chip.

## Held by
- `check:glass`: the pick 3:1 from the glass over any backdrop and its words 7:1, in every scheme, contrast and tint; the thin
  tint it replaced (1.15:1 at worst) and the strong neutral made solid (1.00:1) are the known-bad and must fall under 3:1.
- The page checker (`silent.mjs`, `rows`): a selected row on glass whose fill is see-through, under 3:1 from the glass over
  the worst backdrop, or whose words are under 7:1 on it, fails. Fixtures `bad-glass-pick-thin.html` (the thin tint) and
  `bad-glass-pick-faint.html` (the strong neutral made solid).
