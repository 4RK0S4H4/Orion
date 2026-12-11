# Slider

Picks a value from a range. M3 Expressive slider on a native `<input type="range">`.

```html
<label for="budget">Monthly Budget</label>
<div class="s4-slider" data-label data-prefix="$">
  <input type="range" id="budget" min="0" max="2000" step="10" value="1240">
</div>
<div class="s4-slider" data-stops data-label data-suffix="%">
  <input type="range" aria-label="Tip" min="0" max="25" step="5" value="15">
</div>
```

| Attribute (on `.s4-slider`) | Meaning |
|---|---|
| `data-label` | value label above the handle while dragging or keyboard-focused |
| `data-stops` | a stop dot for every step (discrete slider) |
| `data-prefix`, `data-suffix` | format the label and `aria-valuetext` ("$1,240", "15%") |
| `min`, `max`, `step`, `value`, `disabled` on the input | native |

16dp track: active primary, inactive secondary-container, 6dp gaps either side of a 4dp × 44dp primary handle; outer
track corners round, inner corners 2dp; stop dots with `data-stops` (primary on the inactive track, secondary-container
on the active one). While held the handle is glass (below); the value label is a bubble of standard floating glass.

**Behaviour** (`slider.js`): adds the track (`.s4-slider-track`, its active and inactive parts as `::before` and
`::after`), the thumb (`.s4-slider-thumb`, holding the handle and its label) and the stops; keeps `--_value` (0–1) and `--_steps` in sync; fires
`s4-change { value }` on `.s4-slider` for every change; the label's number is in `.s4-slider-value` inside `.s4-slider-label` (native `input` / `change` still fire). The native thumb is sized
to match the drawing, so the handle stays exactly under the pointer.

## The held thumb is glass (decision 0093, owner 2026-12-11)

On every slider, continuous or with stops, a held thumb (a finger or the mouse on it: `data-dragging` or the input
`:active`) becomes standard floating glass in place and keeps its bar shape: the 4 × 44 bar grows into the slot it
already owns in the track (the handle and both gaps, 16 × 52), so it never covers the fill or the track (Emerge:
transform only, on the ink spring, back on the calm one; the solid bar fades with State). Tint 75%, blur 8, saturate
150%, and the one device-pixel line in its own text color, drawn at `--s4-glass-held-line-opacity` (55% light, 40% dark)
instead of the standard 20%: the standard line reads only about 1.2:1, and that is the least that lets the thumb read at
3:1 against its own glass, the fill, the track and the page in every scheme and accent (`scripts/check-glass.mjs`). The
value label (`data-label`) is a bubble of the same glass whenever it shows (held, or keyboard focus): it comes out of the
thumb by Emerge (its glass grows from the thumb's side, the number fades in behind it and never scales), rides the thumb,
and goes on release, the number first. While the bubble shows the value, the row's own value (a heading's `<output>`, or an `<output for>` the input) fades with State and keeps its place, so the value never shows twice; it comes back on release with the final value (screen readers read the output; the bubble is hidden from them). Where glass is solid (high contrast, reduced transparency, `data-glass="off"`, no
backdrop-filter, forced colors) the held thumb is the plain solid bar and the bubble solid.

## Motion (decision 0093)

While a thumb is held, the label's and a heading's number follow it directly, as the thumb does: no roll (direct
manipulation). The number rolls (`S4.transition.roll`, calm: a third of a line, fade first, tabular figures; reduced
motion sets it at once; screen readers hear the final value) only for a change not under the finger: arrow keys, Page
keys, Home and End, the paired exact field. A discrete slider
(`data-stops`) glides to the nearest stop on the ink spring, its thumb and both track parts together: the one place
something moves under the finger (an exception to 0052(4), for discrete sliders only). A continuous slider follows the
finger exactly.

## Value as a heading (decision 0063)

```html
<div class="s4-slider" data-value="heading" data-suffix="%">
  <label for="hyd">Water</label>
  <input type="range" id="hyd" min="55" max="90" value="78">
</div>
<!-- with an exact-value field for big numbers -->
<div class="s4-slider" data-value="heading">
  <label for="jobs">Jobs a Month</label>
  <input type="text" inputmode="numeric" aria-label="Jobs a Month, Exact">
  <input type="range" id="jobs" min="100000" max="20000000" step="100000" value="2400000">
</div>
```

`data-value="heading"` puts the label and the value on one row above the track (the label at the start, the value in
title-large at the end), for a tool where the number is what people read: a recipe's hydration, a calculator's input.
An `<output>` you write yourself is kept; without one, slider.js adds it and fills it with the formatted value. An
`<input type="number">` (or a text input with `inputmode="numeric"`, which shows the number grouped, "2,400,000",
while it is not being typed in) in the slider becomes a paired exact-value field (filled, medium corners) that stays in step
with the range both ways: use it when the range is too large to land on an exact value by dragging.

**Do:** pair with a visible label and, for money, a text field for exact entry; use `data-stops` when only a few values
are valid.
**Don't:** use a slider for precise values or very large ranges.

**Accessibility:** the native range input is on top (invisible), so drag, click, arrow keys / Page Up / Home / End and
screen readers are native; focus ring on the handle; 48dp tall target.

**Tokens:** `--md-sys-color-primary`, `secondary-container`, `on-surface`, the float glass tokens (`--s4-glass-tint-float`, `-tint-opacity-float`, `-blur-float`, `-saturation-float`), `--s4-glass-held-line-opacity`, `--s4-space-*`,
`--md-sys-typescale-label-large-*`, `--md-sys-motion-spring-fast-spatial`.
