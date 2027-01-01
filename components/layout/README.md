# Layout

An Orion addition: the canonical layouts. Page widths for different kinds of screens, and the two-pane layouts most
apps need: **list-detail** (mail, contacts, bills, any CRUD app) and **supporting pane** (a document or form with
context beside it). Works inside an [app shell](../app/); window classes are container queries on `.s4-app`.

```html
<!-- page width: on the content, or on one view -->
<main class="s4-content" data-width="reading">…</main>
<section class="s4-view" data-view="settings" data-width="reading">…</section>

<!-- list-detail -->
<div class="s4-split" id="inbox">
  <section class="s4-split-pane" aria-label="Messages">
    <ul class="s4-list" role="listbox" aria-label="Messages">…rows with data-split-open…</ul>
  </section>
  <section class="s4-split-pane" data-sticky aria-label="Message">
    <button class="s4-button" data-variant="text" type="button" data-split-back><span class="s4-icon" data-icon="back"></span>Inbox</button>
    …detail…
  </section>
</div>

<!-- supporting pane -->
<div class="s4-split" data-layout="supporting">
  <section class="s4-split-pane">…main…</section>
  <aside class="s4-split-pane" data-sticky>…context…</aside>
</div>
```

| Part / attribute | Values | Default |
|---|---|---|
| `data-fill-view` on a `.s4-view` and on parts in it | **the view fills the window** (decision 0146): the page does not scroll; each part with the attribute takes what is left and scrolls by itself (a table's wrap, a list; a `.s4-split`'s panes scroll each on their own), the others keep their height. Under 600 wide or 480 high the page scrolls as ever. Give the long part the attribute too, or its end cannot be reached (the page checker fails it). **In a workspace** the same on a `.s4-workspace-pane` and on the part that fills it, at any size: a table takes its whole pane instead of its usual 10 rows (round 162) | off |
| `data-width` on `.s4-content`, a `.s4-view` or a `.s4-subpage` | `reading` (720: articles, forms, settings, sign-in), `wide` (1600: tables, boards, editors), `full` (no cap, content only) | 1200 |
| `.s4-split` | grid of two `.s4-split-pane`s, 24 apart | — |
| `data-layout` | `list-detail`, `supporting` | `list-detail` |
| `data-open` (split) | list-detail under 840: the detail replaces the list | absent (list shown) |
| `[data-split-open]` / `[data-split-back]` | inside the split: set / clear `data-open`; back buttons hide from 840, and under it wherever the top app bar shows Back for this detail (`data-s4-back` on the split, set by `layout.js`); a row that holds only the button goes with it. Keep the button: it is the way back where no bar shows one. The picked `data-split-open` row (`aria-current="true"`, or `aria-selected` where only one can be picked) is inverted beside its detail (decision 0143); where several can be picked, picked rows stay quieter and `aria-current="true"` alone marks the open one | — |
| `tr[data-split-open]` | a table's row: the detail opens when the table fires `s4-select` (a click, a tap, Enter; a double-click where a click picks), after your own listener on the table has filled it. Its checkbox and its menu don't open it. `aria-current="true"` marks the open one (round 159) | — |
| `data-sticky` (pane) | from 840 the pane stays in view under the top app bar and scrolls inside itself | — |
| `data-sticky="fill"` (pane) | the same, and the pane is as tall as the window under the bars, short or not, with its last part (a composer) at the bottom: a conversation of three messages keeps its composer at the foot of the screen, on a phone too (decision 0133) | — |
| `data-detail-title` (split) | under 840 the top app bar names the open item with it; it is read again whenever it changes while the detail is open, so set it when you fill the detail (decision 0133) | — |
| `data-join="extra-large"` (pane) | a third list-detail pane (the open item's context) shown from 1600 only; what it holds must also be reachable from the detail | — |
| `--s4-split-list`, `--s4-split-support`, `--s4-split-join` | column widths | 360, 400, 360 |

| Window | list-detail | supporting |
|---|---|---|
| < 840 | one pane at a time; opening adds a history entry so the phone's Back returns to the list | supporting pane stacks under the main pane |
| ≥ 840 | list 360 + detail | main + 400 supporting pane |
| ≥ 1600 | list 360 + detail + joined context 360 | the same |

**Wide windows and alignment (issue 56):** capped content is centred beside the rail at every width, and the top app
bar's title and actions follow that column (the page width of the content or of the visible view). Nothing joins at
large (1200–1599): the rail expands there and takes the extra width; at extra-large a joined pane appears and `wide`
pages grow. Card grids (`.s4-grid`) fill their row. The full ladder is in `docs/foundations/spacing.md`.

**Resizable panes:** add `data-resizable` to a `.s4-split` (and `data-resize-key="name"` to remember the width). From
840 a grip sits between the panes: drag it, or focus it and use the arrow keys (Home and End for the limits);
double-click or Enter collapses the side pane and brings it back. `S4.split.resize(split, px)`,
`S4.split.collapse(split)`, event `s4-resize { size, collapsed }`.

**Behaviour (`layout.js`):** clicks on `[data-split-open]` / `[data-split-back]` toggle `data-open`, run the shared
axis (spatial movement, effects fade) when one pane replaces the other, and fire `s4-toggle { open }` on the split.
`S4.split.open(split, true|false)` does it from code, e.g. on a listbox's `s4-change`. Where one pane replaces the other the focus goes with it: to the
detail, and back to the row that opened it; from 840 it stays on the row (round 159: it fell to `<body>` when the list was hidden).

**When to use what:** list-detail when people pick one item from many and act on it; supporting pane when one main
thing needs context (a form with a summary, an article with related links); plain views when screens are siblings.
Pick the page width by content: reading for text and forms, default for dashboards, wide for tables.

**Do**
- On wide screens, select the first item so the detail pane is never empty (or show an [empty state](../empty-state/)).
- Give each pane a name (`aria-label` or a heading).

**Don't**
- Don't nest splits: each divides what it is given and none keeps a smallest size, so the inner panes end up a sliver. Three or more panes people arrange are a
  [workspace](../workspace/) (decision 0147).
- Don't add your own `position: fixed` panes; `data-sticky` already keeps a pane in view.

**Accessibility:** panes are landmarks or labelled sections; the hidden pane under 840 is `display: none`, so it leaves
the accessibility tree; Back (browser or button) returns focus to the list's page.

**Tokens:** `--s4-layout-content-reading`, `--s4-layout-content-wide`, `--s4-layout-list-width`,
`--s4-layout-inspector-width`, `--s4-layout-pane-gap`, `--s4-size-top-app-bar`, `--s4-motion-pattern-shared-axis-distance`.

**Rhythm (decision 0106):** blocks in a view are 16 apart: a pane, card or `.s4-stack` has its own gap, and a line of text that is a direct child of a `.s4-view` or `.s4-content` gets 16 before the block under it, so intro text never touches a card. Write the gap with a token (`--s4-space-4`), never `margin: 0` over it; the page checker fails text less than 8px above a filled surface.

<!-- sheet
<div class="s4-split" id="inbox">
  <section class="s4-split-pane" aria-label="Messages"><ul class="s4-list"><li><button class="s4-list-item" type="button" data-split-open>…</button></li></ul></section>
  <section class="s4-split-pane" data-sticky aria-label="Message"><div class="s4-row"><button class="s4-button" data-variant="text" type="button" data-split-back>Inbox</button></div>…</section>
</div>
~ the open row: `aria-current="true"` · a table in the first pane: `patterns.md`, "A table beside its detail" · `--s4-split-list` the first pane's width · `data-layout="supporting"` · `data-resizable` · `data-detail-title` · on a pane: `data-sticky="fill"`, `data-join="extra-large"` · on `.s4-content`, a view or a page: `data-width` reading, wide (full: the content only); `data-fill-view`
> S4.split.open S4.split.collapse s4-toggle
-->
