# List

Rows of the same kind: bills, vendors, accounts, settings. Lists with leading and trailing content, one to three
lines, selection, dividers, grouping with subtotals, and the segmented style. Lists are solid content
surfaces, never glass. Also home of `.s4-avatar`.

```html
<ul class="s4-list">
  <li class="s4-list-subheader">This Week <span class="s4-list-subtotal">$1,629.95</span></li>
  <li>
    <a class="s4-list-item" href="/bills/10482">
      <span class="s4-list-leading"><span class="s4-avatar">IM</span></span>
      <span class="s4-list-content">
        <span class="s4-list-overline">Records Storage</span>
        <span class="s4-list-headline">Iron Mountain</span>
        <span class="s4-list-supporting">Due Oct 28</span>
      </span>
      <span class="s4-list-trailing"><span class="s4-list-amount">$1,240.00</span><span class="s4-status" data-tone="tertiary">Due</span></span>
    </a>
  </li>
</ul>

<!-- selectable: list.js -->
<ul class="s4-list" role="listbox" aria-label="Pay From">
  <li role="none"><div class="s4-list-item" role="option" aria-selected="true" data-value="operating">…</div></li>
</ul>
```

| Attribute / part | Values | Default |
|---|---|---|
| `.s4-list-item` element | `div` (static), `a` / `button` (opens or does something), `label` (toggles the checkbox or switch inside it), `[role=option]` in a listbox | — |
| `.s4-list-leading` | icon (24, on-surface-variant), `.s4-avatar` (40 circle, initials, primary-container), image (56), checkbox | — |
| `.s4-list-content` | `.s4-list-overline` (label-small), `.s4-list-headline` (body-large, one line), `.s4-list-supporting` (body-medium, on-surface-variant) | — |
| `.s4-list-trailing` | supporting text (label-small, tabular), icon, switch, `.s4-list-amount` (body-large, tabular) with a note or status under it; two `.s4-status` stack, end-aligned (a desk's time left over its priority: the one that changes first on top, at most one in a tone) | — |
| height | automatic: 56 one line; 72 with supporting text or overline; 88 with both (leading and trailing align to the top) | — |
| `data-lines` (list or item) | `2` (72, supporting text clamped to 1 line), `3` (88, clamped to 2 lines) | automatic |
| `aria-current` / `aria-selected="true"` | on the item (or its `li`): the strong neutral of a selected tab (`on-surface` at 34% light, 24.5% dark with white words), words `on-surface` (decision 0124), the headline a step heavier; in a list on glass (a dialog, sheet, panel or modal rail) solid, the inverted neutral (`inverse-surface`, words `inverse-on-surface`, decision 0125) | — |
| the same on an item with `data-split-open` | the open item of a list beside its detail is inverted from 840: dark in light mode, light in the dark, its status, avatar and icons with it (decision 0143, `layout.css`); rows that are only picked keep the strong neutral; under 840 with the detail closed it has no resting mark (0085) | — |
| `aria-disabled="true"`, `:disabled`, or a disabled input inside | content at 38% | — |
| `data-dividers` (list) | 1px outline-variant line between items | — |
| `data-style="segmented"` (list) | segmented: items 2 apart, extra-small inner corners, large outer corners per group. On the page the rows are surface-container-low; inside a pane, card, dialog or sheet they are 8% of on-surface away from that container (`--s4-row-fill`, decision 0106), so they read as rows in both modes, any gray dial and tinted surfaces. `--s4-list-segment-color` names a fill of your own | — |
| `.s4-list-subheader` (an `li`) | a heading (title-small, emphasized, on-surface) that starts a group, its words on the line the rows start under; optional `.s4-list-subtotal` at the end | — |
| `.s4-group-title` (above a list, in a pane, card or view) | the same heading outside the list: 24 above and 8 below in a pane (16 and 8 elsewhere), so it binds to its list | — |
| `role="listbox"` + `aria-multiselectable` | list.js: roving focus, Up/Down/Home/End, click/Enter/Space selects; `s4-select` on the item, `s4-change { value }` on the list. Multi select takes the shared selection keys (decision 0078): a click adds or removes one, Shift+click and Shift with the arrows, Home, End, Page Up or Page Down select the range from the anchor, Ctrl/⌘ with the arrows moves without selecting, Shift+Space selects to the focused option, Ctrl/⌘+A all, Escape clears; each change is said. The site bundle leaves the model out: there a multi listbox only toggles | single |

**When to use what:** a list for scanning items of one kind on any screen size; a [table](../table/) when people compare
several columns. Use **segmented** for settings-style groups, on the page or inside a pane or card (the rows step from the container by themselves); a plain list in a pane or card takes `data-dividers`. Rows on a bare text list inside a filled container are text on a background (the page checker warns).
Group by date or status with subheaders; put the group total in the subheader. A group of rows under its own heading in a pane is `.s4-group-title` then the list.

**Do**
- Keep the headline to one line; put detail in supporting text (sentence case).
- Right-align amounts in the trailing slot; they use tabular figures automatically.
- Use `aria-current="page"` for the current item in navigation lists, `aria-selected` only inside a listbox.

**Don't**
- Don't put a control inside an interactive item (a link item with a switch in it). An item that opens and also acts is a
  static `div.s4-list-item` with two controls side by side, neither inside the other: its headline holds the opener, a plain
  `<button>` or `<a>` with only the browser's button look taken off (`.kb-card-title` in `kanban.html`; Orion draws its focus
  ring), and its trailing slot the one action. More actions go in a row menu.
- Don't mix one-, two- and three-line items in a list without reason; set `data-lines` on the list to even them out.
- Don't show status by color alone; use a [status](../status/) pill with a label.

**Accessibility:** a `<ul>` of real links, buttons or labels needs no script. Interactive items have the shared state
layer and an inner focus ring (so it isn't clipped by a scrolling parent). A `label` item makes the whole row the
checkbox's or switch's label. Listboxes follow the WAI-ARIA listbox pattern. Forced-colors mode outlines the selected item
and segmented items.

**Tokens:** `--s4-size-list-item-one-line` / `-two-line` / `-three-line`, `--s4-shape-list-segment`,
`--s4-shape-list-group`, `--md-sys-color-on-surface`,
`--md-sys-color-surface-container-low`, `--md-sys-color-primary-container`, `--md-sys-color-outline-variant`,
`--md-sys-typescale-body-large-*`, `-body-medium-*`, `-label-small-*`, `-title-small-*`, `-title-medium-*`,
`--md-sys-state-*`.

<!-- sheet
<ul class="s4-list" data-dividers>
  <li><a class="s4-list-item" href="/bills/10482">
    <span class="s4-list-leading"><span class="s4-avatar">IM</span></span>
    <span class="s4-list-content"><span class="s4-list-headline">Iron Mountain</span><span class="s4-list-supporting">Due Oct 28</span></span>
    <span class="s4-list-trailing"><span class="s4-list-amount">$1,240.00</span></span>
  </a></li>
</ul>
~ the item is a `div` (static), `a`, `button` or `label` (a switch in it) · `data-style="segmented"` · `data-lines` 2, 3 · a group: `<li class="s4-list-subheader">` · to pick: `role="listbox"`, `<li role="none"><div class="s4-list-item" role="option" data-value="…">` · a row that opens and also acts: a `div` with two controls side by side
> s4-select s4-change
-->
