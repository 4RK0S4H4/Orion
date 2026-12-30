# Navigation Bar

Switches between 3 to 5 top-level destinations on compact and medium windows (under 840). A navigation bar, with
Horizontal items from 600 wide.

```html
<nav class="s4-nav-bar" aria-label="Main">
  <a class="s4-nav-item" href="#home" data-view="home" aria-current="page">
    <span class="s4-nav-indicator"><span class="s4-icon" data-icon="home"></span></span>
    <span class="s4-nav-label">Home</span>
  </a>
  <a class="s4-nav-item" href="#bills" data-view="bills">
    <span class="s4-nav-indicator"><span class="s4-badge-host"><span class="s4-icon" data-icon="bills"></span><span class="s4-badge">3</span></span></span>
    <span class="s4-nav-label">Bills</span>
  </a>
  …
</nav>
```

| Part / attribute | Purpose |
|---|---|
| `.s4-nav-item` | `a` (navigates) or `button` (same page). 3 to 5 per bar. |
| `aria-current="page"` | The current destination: the accent at full strength (`--s4-color-nav-selected`, the scheme's `primary`, decision 0143; in Mono, with no accent, the mid gray `--s4-color-current` with `--s4-color-on-current`, apart from the black of what you pick, decision 0130), its icon (solid) and emphasized label in `--s4-color-on-nav-selected` at 4.5:1 or more: with a seed the accent's own very light tone in light mode, its very dark one in dark, never white, black or gray (decisions 0114, 0143; 7:1 in Mono). The highlight is drawn over the items and carries a copy of each (`S4.util.inkCopies`, as the button group's ink does), so a label and icon change exactly where it covers them; the real ones never change color. The current destination's focus ring is drawn over the highlight, inside it, in the highlight's label color (the accent ring there was 1:1 to 1.5:1, decision 0115, GitHub #33). Without JS under 600 the pill holds the icon and the label stays `on-surface`. |
| `.s4-nav-indicator` | The 56×32 pill around the icon; carries the state layer and focus ring. |
| `.s4-nav-pill` | Added by `nav-bar.js`: the highlight behind the current item, a moving window (`S4.util.win`, base.css): it slides and changes size by transform alone (decision 0126); its corner is `--_wr` and its fill `--_wf`. Under 600 it holds the icon and the label: a rounded rectangle with the corner of the 32dp icon pill (the corner dial can make it squarer, never rounder), at least 8dp around the label where the cell has room. Never give it its own corner: the page checker fails a round highlight or a label that pokes out of it. |
| `.s4-nav-label` | label-medium; on-surface-variant when not current. |
| `.s4-badge-host` + `.s4-badge` | Optional badge on the icon (see [badge](../badge/)). |
| `data-view` | Ties the item to an `.s4-view` in an [app shell](../app/). |

**Layout:** 80dp on surface-container. Under 600 the icon sits over the label; from 600 (the bar is its own container)
the icon and label sit side by side inside a 40dp pill. Inside `.s4-app` the bar is sticky at the bottom, pads for the
home indicator and hides from 840, where the [nav rail](../nav-rail/) takes over. glass.css makes it docked glass
(decisions 0064, 0088): the tint and the blur with one device-pixel line along its top edge, like the iPhone tab bar. It is
the reference: floating glass draws the same line, the same token and width, all the way round.

**Behaviour (`nav-bar.js`):** clicking an item moves `aria-current` to it and fires `s4-change { item, index, value }`
on the bar (`value` = `data-view`, else `href`). `preventDefault()` in a click handler vetoes it. The new pill expands
from half width and fades in (spatial / effects springs, pure CSS, so changing `aria-current` from code animates too).

**Do**
- Use short, one-word Title Case labels; always show labels.
- Keep the same destinations and order as the rail.

**Don't**
- Don't use it for actions (use a FAB or toolbar) or for more than 5 destinations.
- Don't hide labels on unselected items.

**Accessibility:** a `nav` landmark with `aria-label`; `aria-current="page"` announces the current destination. Every
item is a full-height cell (≥ 48dp target). The focus ring wraps the pill. Forced colors: the current pill uses
Highlight and the bar gets a top border.

**Tokens:** `--s4-size-nav-bar`, `--s4-size-nav-indicator-width/height`, `--s4-shape-nav-indicator`,
`--md-sys-color-surface-container`, `--s4-color-nav-selected` / `--s4-color-on-nav-selected` (seeded; in Mono `--s4-color-current` / `--s4-color-on-current`, decision 0130), `--md-sys-typescale-label-medium-*`,
`--md-sys-state-*`, `--md-sys-motion-spring-spatial`, `--md-sys-motion-spring-effects`.

<!-- sheet
<nav class="s4-nav-bar" aria-label="Main">
  <a class="s4-nav-item" href="#home" data-view="home" aria-current="page"><span class="s4-nav-indicator"><span class="s4-icon" data-icon="home"></span></span><span class="s4-nav-label">Home</span></a>
  …
</nav>
~ three to five items
-->
