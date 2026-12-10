# Glass

The glass layer (decisions 0004, 0021, 0043, 0064, 0088). `glass.css` loads after the components and turns floating chrome
into very clear glass; components never write it themselves. The full rules, numbers and fallbacks are in
[`docs/foundations/glass.md`](../../docs/foundations/glass.md).

```html
<div class="s4-glass">…a floating thing of the app's own…</div>
<div class="s4-toolbar" data-glass="off">…solid again…</div>
```

| What | Gets |
|---|---|
| Floating: menus, FABs, the floating toolbar, tooltips, snackbars, rich tooltips, floating panels, dialogs, the palette, `.s4-glass` | tint 75% (modal 90%, 96% on a phone), blur 8, saturate 150%, and one device-pixel line all the way round in `--s4-glass-edge-line` (the glass's own text color at 20%, 17% on dark glass), following the corners (0088) |
| Docked: the top app bar once content scrolls under it, the site header, the nav bar (the tab bar), a docked toolbar, an overlay rail | the tint and the blur and the same line, only on the edge that faces the content (0064, 0088) |
| High contrast, reduced transparency, no `backdrop-filter`, `data-glass="off"` | solid |

**One line, flat glass** (decision 0088, amended 2026-12-04 and 2026-12-05, issues 141 and 144): the line is one device
pixel wide (`--_hair`: 1px, .5px at 2x, a third at 3x) and drawn in the glass's own text color at 20% on light glass and 17% on
dark glass (`color-mix(in srgb, currentColor 20%, transparent)`, scaled by the line color's lightness: on-surface on surface
glass, the FAB's on-color on a FAB), so dark glass gets a light line, light glass a dark one, and a light FAB in dark mode a dark one. It is never
the accent, and it is the only thing at the edge: no rim, no glow, no shade, no lit top or bottom. The page checker proves it
shows: at least 1.2:1 between the line on the glass and the glass (Orion's own line reads 1.27 to 1.64:1) (`tests/fixtures/bad-edge-color.html`). The tab bar is the reference every glass surface matches; floating and docked glass share one token and one rule.

**Do**
- Use `class="s4-glass"` for something of your own that floats over content; it gets the line by itself.

**Don't**
- Don't draw a rim, a glow, a shade or a line on only some sides of floating glass in an app: the page checker and the
  suite fail it (`tests/fixtures/bad-edge.html`).
- `class="s4-glass" data-glass-scope="self"` gives an app's own floating chrome the glass surface alone (tint, blur, edge line, solid fallbacks) without remapping the roles inside (GitHub #15). `--s4-size-hairline` is the line's public width, one device pixel (GitHub #7).
- Don't set `--s4-glass-edge-line` to a fixed white or ink (it cannot show on glass of the same lightness), don't color it with the accent, and don't put glass on content (cards, lists, panes, fields).

**Accessibility:** text on glass is `on-surface`, proven at 4.5:1 over any backdrop for every seed by
`scripts/check-glass.mjs`, and FAB labels likewise; the line sits outside the text, so the proof is unchanged.

**Removed in 1.3.0** (decision 0088; retired in 1.2.0, `migrations/1.3.0.json`): `--s4-glass-edge-width`, `-edge-top-alpha`,
`-edge-side-alpha`, `-edge-bottom-alpha`, `-edge-lift`, `-edge-scale-standard`, `-edge-scale-large`, `--s4-glass-glow-alpha`,
`-glow-shade-alpha`, `-glow-flip`, `-glow-size`, `-glow-ratio`.

**Motion:** glass appears with Emerge (decision 0091, `docs/foundations/motion.md`): while it runs, the surface hands its
glass to a layer behind its content (`[data-s4-emerge]::after` in `components/motion/motion.css`) that grows by
transform from the cause's side; at rest the surface draws its own glass, so the line and the guarantee above are
unchanged. Docked bars never emerge.
