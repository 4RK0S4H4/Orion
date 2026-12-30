# Chip

Compact elements for filters, entered values, quick actions and suggestions. Assist, filter, input and suggestion
chips in a chip set.

```html
<div class="s4-chip-set" aria-label="Categories">
  <button class="s4-chip" data-type="filter" type="button" aria-pressed="true">Utilities</button>
  <button class="s4-chip" data-type="filter" type="button">Office</button>
</div>
<div class="s4-chip-set" data-select="single" data-scroll aria-label="Status"> … filter chips … </div>
<div class="s4-chip-set" aria-label="Tags">
  <span class="s4-chip" data-type="input">Travel<button class="s4-chip-remove" type="button" aria-label="Remove Travel"></button></span>
  <span class="s4-chip" data-type="input"><span class="s4-chip-avatar">MR</span>Maya Rossi<button class="s4-chip-remove" type="button" aria-label="Remove Maya Rossi"></button></span>
</div>
<button class="s4-chip" type="button"><span class="s4-icon" data-icon="calendar"></span>Add to Calendar</button>
<button class="s4-chip" data-type="suggestion" type="button">Pay in Full</button>
```

| Attribute | Values | Default |
|---|---|---|
| `data-type` | `assist`, `filter`, `input`, `suggestion` | `assist` |
| `aria-pressed` | filter chip state | `false` |
| `data-elevated` | a fill one step above what it sits on (a tenth of the text color mixed into `surface-container-low`), so it stands off a page, a card or a pane in both modes; no shadow and no outline (decisions 0017, 0023) | — |
| `disabled` / `aria-disabled="true"` | disabled | — |
| `.s4-chip-set[data-select="single"]` | exactly one filter chip pressed | multi |
| `data-select="single"` (and `data-clearable`) on an element that holds several `.s4-chip-set`s with no `data-select` of their own | the sets are one choice: Morning, Afternoon and Evening times under their headings, one chip pressed in all of them (give the holder `role="group"` and a name; decision 0133) | — |
| `.s4-chip-set[data-select="single"][data-clearable]` | at most one pressed: pressing the pressed chip clears it and none pressed means everything, so a set that narrows a collection needs no "All" chip and shows no accent fill at rest (decision 0070) | — |
| `.s4-chip-set[data-scroll]` | one horizontally scrolling row: no scrollbar, the side with chips out of sight fades into the surface (a mask, no shadow), Tab scrolls the focused chip into view, right-to-left mirrors it; works with every chip behaviour above | wraps |

32dp, corner `--s4-shape-chip`, label-large, filled (no outline), 18dp icons. A selected filter chip is
inverted and neutral (`inverse-surface` fill, `inverse-on-surface` text, decision 0105, 2026-12-16): at least 3:1 from an unselected chip in light and
dark and with any accent, so what is selected reads at a glance, and as it is not an accent fill it never competes with the one filled main action (decisions 0068, 0070, 0082). The page checker fails a set whose selected chip is under 3:1 from an unselected one. A chip never
changes size: no check slides in (decision 0043). Assist icons are primary.

**When a chip is selected at rest:** a set that narrows a collection shows none pressed at rest (`data-clearable`, no
"All" chip, decision 0070); a chip the person pressed stays pressed, inverted. The page checker still warns on
a pressed chip on the first screen at rest beside a filled main action (it counts any accent fill, not only primary).

**Behaviour** (`chip.js`): filter chips toggle `aria-pressed` and fire `s4-change { value }` on the chip (`true`: pressed; `pressed` says the same until 4.0). Input chips:
`.s4-chip-remove` gets a close icon; a click (or Delete / Backspace on it) fires a cancelable `s4-remove { chip }`
(call `preventDefault()` to keep the chip), then the chip collapses and is removed and focus moves to its neighbour.

**Chips, button group or tabs?** If it narrows a collection and there can be many, it is chips. If it changes a value or how the same thing is shown, it is a [button group](../button-group/). If it swaps what is on the screen, it is [tabs](../tabs/) (decision 0059).

**When to use what:** filter chips to narrow a list; input chips for values someone entered (tags, people);
assist chips for a related action ("Add to Calendar"); suggestion chips for likely values or replies.

**Do:** Title Case labels, 1–3 words; give each remove button an `aria-label` naming the chip.
**Don't:** use chips as primary actions (use buttons) or for navigation (use tabs).

**Accessibility:** filter, assist and suggestion chips are `<button>`s (`aria-pressed` for filters); the remove control is
its own button; 48dp touch targets; forced-colors mode draws borders.

**Tokens:** `--s4-size-chip`, `--s4-shape-chip`, `--md-sys-color-inverse-surface` (selected),
`surface-container-low`, `--md-sys-typescale-label-large-*`,
`--md-sys-motion-spring-fast-spatial`, `--md-sys-state-*`.

<!-- sheet
<div class="s4-chip-set" data-select="single" aria-label="Status"><button class="s4-chip" data-type="filter" type="button" aria-pressed="true">Due</button><button class="s4-chip" data-type="filter" type="button" aria-pressed="false">Paid</button></div>
~ the set: `data-clearable`, `data-scroll`; no `data-select`: several · `data-type` assist, suggestion, input (with `.s4-chip-remove`)
> s4-change s4-remove
-->
