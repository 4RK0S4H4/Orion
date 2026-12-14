# 0097: Glass on what lies over content, and the held switch knob (2026-12-12)

**Status:** accepted; rule 1 (the switch knob) amended by [0100](0100-the-switch-speaks-in-color.md): the knob is no longer glass. (owner, 2026-12-12, from the answers to [`explore/review-glass-places.html`](../../explore/review-glass-places.html)).
Amends [0085](0085-quieter-accents-and-selection-polish.md) (the selection bar floats instead of docking in the top bar) and
[0095](0095-touch-glass-scaled-back.md) (touch glass now includes the switch knob, by the owner's own design, and nothing else
that moves).

## What the owner said
Every place in the lab got B (glass). The rule picked is "A: glass on what floats, plus small things you hold": everything
below lies over content, so it counts as floating. For the switch the owner replaced the lab's B with their own design.

## The rules
1. **The switch knob.** At rest it is today's solid knob: off, an outline knob of h/2 (3h/4 with icons); on, a 3h/4 on-primary
   knob; hover adds h/16. While it is touched or travelling it is always **clear glass at the on size (3h/4)**:
   - Off, then press or tap: the knob grows to the on size and turns to glass, travels to the on side as glass, and turns solid
     when it settles: on release or when the travel ends, whichever is later.
   - On, then press or tap: the knob stays the on size and turns to glass, travels to the off side as glass, and only when it
     arrives does it shrink to the off size and turn solid.
   - Size is a scale of one 3h/4 box (Morph, `transform`), the travel is `translate` (Ink), the glass is a layer that fades
     (State); nothing animates a layout property. `:active` (and `data-s4-moving`, set by `core.js` from `change` until the
     travel's transitions end) select the held look. Solid in forced colors, under reduced transparency, high contrast, with
     `data-glass="off"` and without `backdrop-filter`; reduced motion is instant.
   - The knob's glass is the one exception to the standard glass numbers: tint 65% (72% in dark), blur 5, one device-pixel line
     at 70%, tinted with the knob's own pole (`on-surface` off, `on-primary` on), through three new tokens
     (`--s4-glass-tint-opacity-knob`, `--s4-glass-blur-knob`, `--s4-glass-knob-line`). The tint is the knob's own color, not the
     surface's, because a surface-colored knob over the light track read 2.1:1. `check-glass` proves 3:1 against the track for
     every scheme: worst 3.34:1 light, 3.29:1 dark (97 schemes, off and on).
2. **A jump pill** ("New Items", "Back to Top") over a scrolling list is a glass pill at a fixed size that Emerges out of its
   edge: `.s4-jump-pill`, `data-jump`, `S4.jumpPill()`.
3. **Labels and controls over pictures** (a caption, an image counter, a play and scrub strip over a photo or video) are glass
   chips and a glass strip, never dark scrims: `.s4-media-overlay`, `.s4-media-chip`, `.s4-media-bar`.
4. **The selection bar floats.** When selecting several, `.s4-selection-bar` is a floating glass bar near the bottom, at its own
   fixed size, a child of the app body after the content (never in the top app bar). It sits above the nav bar on a phone and
   is centred over the content pane, at most `--s4-selection-bar-max` (640) wide, on a wide window. 0085's words beside icons
   from 840, its focus rules (`S4.util.release` before it hides), Escape and Clear stay. It emerges from the bottom edge. The
   page checker and suite fail a selection bar in a top app bar (`bad-selection-docked.html`).
5. **The fast-scroll index letter** is a glass bubble the shape of the slider's value chip: `.s4-index` (a rail of letters that
   are links, dragged by `fast-index.js`) with `.s4-index-bubble`. Orion had no fast-scroll index, so it is a small component.
6. **A chart readout while scrubbing** (`.s4-chart-tip`) is glass.
7. **Controls over a map or canvas** (zoom, locate, "Search This Area") are glass buttons and a glass pill at fixed sizes. Orion
   has no map; this is a pattern with a reference page (`components/map-overlay/`), in the spec and the skill.

Glass never grows and at most two layers overlap. All new glass surfaces (the bar, pill, chips, strip, bubble, chart tip) are in
`glass.css`'s lists, so tint 75, blur 8, saturate 150, one hairline, solid fallbacks and the on-glass tints apply by themselves.

## Proof
- `check-glass`: the held knob 3:1 against its track in every scheme.
- Page checker and suite: `switch.mjs` (knob constant at the on size from press to arrival, glass while moving, solid at
  rest; `bad-switch-knob-size.html`, `bad-switch-knob-solid.html`) and `floating.mjs` (selection bar not docked, every floating
  surface glass; `bad-selection-docked.html`).
- Budgets unchanged: the new components are in the `inputs` pack (32.9 of 35 KB); core stays inside its budget.
