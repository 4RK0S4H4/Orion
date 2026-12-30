# Card

Holds content and actions about one subject. Cards are elevated or filled (nothing is outlined, decision 0023), with optional media, body and
actions. Cards are content surfaces: always solid, never glass.

```html
<article class="s4-card" aria-labelledby="bill-1">
  <div class="s4-card-media"><img src="receipt.jpg" alt=""></div>
  <div class="s4-card-body">
    <h3 class="s4-card-title" id="bill-1">Iron Mountain</h3>
    <p class="s4-card-subhead">Records storage · Due Oct 28</p>
    <p class="s4-card-supporting">Offsite boxes and shredding for the Denver office.</p>
  </div>
  <div class="s4-card-actions">
    <button class="s4-button" data-variant="text" type="button">Details</button>
    <button class="s4-button" type="button">Pay Now</button>
  </div>
</article>

<a class="s4-card" data-variant="filled" href="/bills/10451">…</a>   <!-- the whole card opens something -->
```

| Attribute / part | Values | Default |
|---|---|---|
| `data-variant` | `elevated` (surface-container-low: raised by its fill, never a shadow, decision 0017), `filled` (surface-container-highest); the old `outlined` is an alias that draws `filled` | `elevated` |
| `.s4-card-media` | image, video or SVG area; takes the card's top corners (bottom corners when last). `--s4-card-media-ratio` sets the aspect ratio | 16 / 9 |
| `.s4-card-body` | 16 padding; `.s4-card-title` (title-medium), `.s4-card-subhead` and `.s4-card-supporting` (body-medium, on-surface-variant) | — |
| `.s4-card-actions` | buttons, end-aligned, 8 apart; pushed to the bottom in a grid of cards | — |
| `a.s4-card`, `button.s4-card` | interactive card: the state layer from base answers hover and press (no shadow rises; every elevation level is flat, decision 0017) | — |
| `disabled` / `aria-disabled="true"` | the card's own fill, content on-surface at 38% | — |

**When to use what:** **elevated** to lift a card off a busy page; **filled** for quiet grouping, and
when cards sit on a surface of the same color or in dense grids. For a section of settings or a form, use a [pane](../pane/) instead. On a website the site bundle styles no pane:
a site's form or group sits in a filled card (`data-variant="filled"` with a `.s4-card-body`), or the page moves to a
bundle that has panes (`sites.md`, "A site page with an app part").

**A row inside a card** (GitHub #23): a card's parts stack, so a title beside a meter, or a figure beside its trend, is a
row in the card's body; the part that fills the rest takes `flex: 1`. Don't make the card itself a row
(`flex-direction: row` on `.s4-card`).

```html
<article class="s4-card" aria-labelledby="runway-t">
  <div class="s4-card-body">
    <div class="s4-row">
      <h3 class="s4-card-title" id="runway-t">Runway</h3>
      <div class="s4-meter" data-value="7.2" data-max="12" aria-labelledby="runway-t" style="flex: 1">…</div>
    </div>
  </div>
</article>
```

A card is a box (decision 0109): it takes its width from where it sits, not from what it holds. In a parent that sizes its
children by their content (a centred column, an inline-flex row, a grid's `auto` column) it has no width of its own: give it
one (`flex: 1`, a grid column, or an `inline-size`).

**Do**
- Make the whole card a link or button when it opens one thing, and keep other buttons out of it.
- Put the main figure (an amount, a count) in tabular figures.
- Keep a card's actions to two, the main one filled or tonal.

**Don't**
- Don't nest cards, or put a card inside a card-colored pane without changing one of the surfaces.
- Don't put buttons or links inside an interactive card (nested interactive content).
- Don't add glass or blur to cards.

**Accessibility:** a static card is an `<article>` labelled by its title. An interactive card is one native `<a>` or
`<button>`, so it is a single tab stop with the focus ring; its text is its accessible name, so keep it short.
Forced-colors mode draws a real border.

**Tokens:** `--s4-shape-card`, `--md-sys-color-surface-container-low` / `-highest`, `--md-sys-color-surface`,
`--md-sys-color-outline-variant`, `--md-sys-elevation-level0`–`2`, `--md-sys-typescale-title-medium-*`,
`--md-sys-typescale-body-medium-*`, `--md-sys-state-*`, `--md-sys-motion-spring-fast-effects`.

**A piece of your own that you press** (a bike on its hook, a seat, a tile) can be a `<button class="s4-card">` with a class of the app: it
brings the state layer, the focus ring and the touch target, and what is in it, its padding and its ground are yours. A card is a container,
so an `@container` rule on something inside it measures the card: name the container you mean (`@container s4-app (width >= 840px)`).

<!-- sheet
<article class="s4-card"><div class="s4-card-body"><h3 class="s4-card-title">Iron Mountain</h3><p class="s4-card-supporting">Due Oct 28</p></div></article>
~ first in it `.s4-card-media`, last `.s4-card-actions`, in the body `.s4-card-subhead` · the whole card opens: write it as an `<a>` or a `<button>` · `data-variant` filled, elevated · it is a container: `@container` rules inside measure the card
-->
