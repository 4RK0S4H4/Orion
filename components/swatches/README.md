# Swatches

S4's seed-color picker, like Android's Wallpaper & style: each swatch previews the palette a seed makes, and picking one
themes the app.

```html
<div class="s4-swatches" data-theme-seed aria-label="Theme Color">
  <button class="s4-swatch" type="button" data-seed="#000000" aria-label="Mono"></button>
  <button class="s4-swatch" type="button" data-seed="#4f46e5" aria-label="Indigo"></button>
  <button class="s4-swatch" type="button" data-seed="#00796b" aria-label="Teal"></button>
</div>
```

| Attribute | Meaning |
|---|---|
| `data-seed` on `.s4-swatch` | the seed color; `#000000` (or empty) is Mono, S4's default monochrome theme (seed `null`) |
| `aria-label` | the color name, Title Case |
| `aria-pressed` | the current one (managed by swatches.js) |
| `data-theme-seed` on `.s4-swatches` | a click calls `S4.theme({ seed, variant })`; the group follows `S4.theme()` through the `s4-theme` event |
| `data-variant` on `.s4-swatches` | the scheme variant a picked seed gets (`vibrant`, `fidelity`, `tonal`, `auto`). Without it the page's own variant is kept: an app that set `fidelity` (a brown or caramel brand) keeps it for every swatch, and `auto` (the default) picks per seed (decision 0060) |
| `data-size="s"` on `.s4-swatches` | 40dp swatches for a picker inside a pane or a card (six fit a phone's row in a pane) |
| `data-show-name` on `.s4-swatches` | writes the pressed swatch's name (its `aria-label`) after the swatches; `data-show-name="id"` writes it into that element instead (an `<output>` in the group's label). Decision 0063 |
| `--s4-swatch-color` | public knob; set from `data-seed` |

**The other theme controls** (`theme-controls`) live with the button group (`button-group.js`, so the site bundle has them too; round 127), on a connected single-select button group:
`data-theme-mode` (values `system`, `light`, `dark`), `data-theme-contrast` (`0`, `0.5`, `1`) and
`data-brand-dial="surfaces|gray|page|corners|display|text|energy|displayWeight"` (values as `S4.theme` takes them: `tinted` / `neutral`,
`serif` / `inter`, `firm` / `soft` / `round`…). Each calls `S4.theme` when picked and follows `S4.theme()` when the theme
changes elsewhere (restored, reset, Undo), so an app's own Appearance section needs no script (`templates/settings.html`).

48dp circles: a primary half over secondary and tertiary quarters, derived from the seed with CSS relative color syntax
(browsers without it show the plain seed). The selected swatch shrinks inside an on-surface ring with a gap (fast-spatial)
and shows a check badge.

**Behaviour** (`swatches.js`): single choice, `s4-change { value, swatch }` (`value`: the color; `seed` says the same until 4.0) on the group, one tab stop with arrow keys,
Home and End (roving tabindex).

**Do:** include Mono; name every color; keep 4–10 swatches.
**Don't:** use swatches for arbitrary color input; this picks a theme seed or a category color.

**Accessibility:** native buttons with `aria-pressed` and names; selection shown by ring and check, not color alone;
focus ring; forced-colors mode draws borders and a Highlight outline on the selected swatch.

**Tokens:** `--s4-size-touch-target`, `--md-sys-color-on-surface`, `surface-container-highest`,
`--md-sys-motion-spring-fast-spatial`, `--md-sys-state-*`.

<!-- sheet
<div class="s4-swatches" data-theme-seed aria-label="Theme Color"><button class="s4-swatch" type="button" data-seed="#000000" aria-label="Mono"></button><button class="s4-swatch" type="button" data-seed="#00796b" aria-label="Teal"></button></div>
~ `data-theme-seed` sets the page's accent · `data-size="s"`
> s4-change
-->
