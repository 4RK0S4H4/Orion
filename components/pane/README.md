# Pane

S4 addition. A solid section of a page: a group of settings, a form, or a block on a dashboard. Title, optional
supporting text, then content.

```html
<section class="s4-pane" aria-labelledby="autopay">
  <h2 class="s4-pane-title" id="autopay">Autopay</h2>
  <p class="s4-pane-supporting">Pay recurring bills from your operating account on the due date.</p>
  …
</section>

<!-- danger zone: a neutral pane, last, with a tonal error button that opens the confirm dialog -->
<section class="s4-pane" aria-labelledby="danger">
  <h2 class="s4-pane-title" id="danger">Delete Workspace</h2>
  <p class="s4-pane-supporting">This deletes every bill, receipt and vendor. You can't undo this.</p>
  <div class="s4-row"><button class="s4-button" data-variant="tonal" data-color="error" type="button">Delete Workspace</button></div>
</section>
```

| Attribute / part | Values | Default |
|---|---|---|
| `data-color` | `lowest` (surface-container-lowest), `high` (surface-container-high), `error` (old: a red pane; danger zones are neutral now, decision 0066) | surface-container-low |
| `.s4-pane-title` | title-medium | — |
| `.s4-pane-supporting` | body-medium, on-surface-variant, 4 below the title | — |
| `.s4-group-title` | a heading for a group inside the pane (title-small, emphasized, on-surface): 24 above, 8 below, so it binds to the list or block it heads | — |
| a `.s4-list` inside | a segmented list's rows step 8% of on-surface away from the pane's tone (`--s4-row-fill`, decision 0106), whatever the pane's color, gray dial or tinted surfaces | — |
| `--s4-pane-padding` | override the padding | 24, or 16 under 600 |

Children are stacked 16 apart. Padding follows the space the pane sits in: 24 from the medium window class up, 16 when
compact. That's a container measurement (`cqi` against the nearest container, such as the app's content area, or the
viewport when there is none), so a pane works with or without a container ancestor. The pane is itself an inline-size
container, so lists, tables and grids inside it can adapt to it.

**When to use what:** a **pane** groups related settings or fields under a heading; a [card](../card/) is one item among
many. Use `lowest` or `high` only to separate a pane from a neighbour or a parent of the same color. A **danger zone**
(delete the account, erase data) is a neutral pane, last on the page, whose button is `data-variant="tonal"
data-color="error"`: the confirm dialog it opens carries the weight, so the pane never shouts louder than the question
(decision 0066). `data-color="error"` on a pane is old markup; don't write it.

**Do**
- Head each group inside a pane with `.s4-group-title` (or a `.s4-list-subheader` inside its list) and give a list in a pane `data-style="segmented"` or `data-dividers`: a list of bare text on the pane's own tone reads as text on a background (the page checker warns).
- Give every pane a title in Title Case, and use supporting text in sentence case to say what the section is for.
- Use the heading level that fits the page outline (the class sets the look, not the level).

**Don't**
- Don't nest panes of the same color.
- Don't make panes glass; they are content surfaces.
- Don't paint a danger zone red or give it a filled red button: it is louder than the dialog it opens.

**Accessibility:** use `<section aria-labelledby>` so each pane is a named region. The old error pane's text uses
on-error-container, which the token build checks at AA. Forced-colors mode draws a real border.

**Tokens:** `--s4-shape-pane`, `--s4-space-4`, `--s4-space-6`, `--s4-breakpoint-medium`,
`--md-sys-color-surface-container-low` / `-lowest` / `-high`, `--md-sys-color-error-container`,
`--md-sys-color-on-error-container`, `--md-sys-typescale-title-medium-*`, `--md-sys-typescale-body-medium-*`.

A pane's title with an action at its end is a `.s4-section-head` holding the `.s4-pane-title` and one
`data-variant="text" data-color="neutral"` button (decision 0107; `components/app/README.md`).

<!-- sheet
<section class="s4-pane" aria-labelledby="autopay"><h2 class="s4-pane-title" id="autopay">Autopay</h2>…</section>
~ `.s4-pane-supporting` under the title · a list in it: `data-dividers` or `data-style="segmented"`
-->
