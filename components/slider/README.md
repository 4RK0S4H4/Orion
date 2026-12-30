# Slider

Picks a value from a range. A slider on a native `<input type="range">`.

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

16dp track: active primary, inactive secondary-container, 6dp gaps either side of a 4dp × 44dp primary handle (2dp
while pressed); outer track corners round, inner corners 2dp; stop dots with `data-stops` (primary on the inactive
track, secondary-container on the active one). The handle is always the solid bar. The value label is a bubble of
standard floating glass.

**Behaviour** (`slider.js`): adds the track (`.s4-slider-track`, its active and inactive parts as `::before` and
`::after`), the thumb (`.s4-slider-thumb`, holding the handle and its label) and the stops; keeps `--_value` (0–1) and `--_steps` in sync; fires
`s4-change { value }` on `.s4-slider` for every change; the label's number is in `.s4-slider-value` inside `.s4-slider-label` (native `input` / `change` still fire). The native thumb is sized
to match the drawing, so the handle stays exactly under the pointer.

## The value bubble is glass (decision 0095, owner 2026-12-12)

The thumb is never glass: it is the solid bar when held too. Only the value label (`data-label`) is: standard floating
glass (tint 75%, blur 8, saturate 150%, the one device-pixel line `--s4-glass-edge-line`, `on-surface` text) through the
glass tokens, whenever it shows (held, or keyboard focus). It comes out of the handle by Emerge (its glass grows from the
handle's side, the number fades in behind it and never scales), sits close above the handle (never under the finger),
rides the handle, and goes on release, the number first. It is always centred over the handle, also at the ends, where it may reach past the row or card
(a parent with `overflow: hidden` clips it); only the screen's edge holds it back: it shifts in just enough to keep
`--s4-space-2` from it (`--_sh`, measured by `slider.js` on hold and on layout changes). While the bubble shows the value, the row's own value (a heading's
`<output>`, or an `<output for>` the input) fades with State and keeps its place, so the value never shows twice; it
comes back on release with the final value (screen readers read the output; the bubble is hidden from them). Where glass
is solid (high contrast, reduced transparency, `data-glass="off"`, no backdrop-filter, forced colors) the bubble is solid.

## Motion (decision 0093, 0095)

While a thumb is held, the label's and a heading's number follow it directly, as the thumb does: no roll (direct
manipulation). The number rolls (`S4.transition.roll`, calm: a third of a line, fade first, tabular figures; reduced
motion sets it at once; screen readers hear the final value) only for a change not under the finger: arrow keys, Page
keys, Home and End, the paired exact field. While a finger holds a discrete slider (`data-stops`) the thumb, fill, gap and dots are Magnetic (0098): drawn at the finger's stop plus 30% of its offset, gliding on at the midpoints, landing exactly on release. A discrete slider (`data-stops`) otherwise glides to the nearest stop on the ink
spring, its thumb and both track parts together: the one place something moves under the finger (an exception to
0052(4), for discrete sliders only). A continuous slider follows the finger exactly.

## Value as a heading (decision 0063)

```html
<div class="s4-slider" data-value="heading" data-suffix="%">
  <div class="s4-slider-head"><label for="hyd">Water</label></div>
  <input type="range" id="hyd" min="55" max="90" value="78">
</div>
<!-- with an exact-value field for big numbers -->
<div class="s4-slider" data-value="heading">
  <div class="s4-slider-head">
    <label for="jobs">Jobs a Month</label>
    <input type="text" inputmode="numeric" aria-label="Jobs a Month, Exact">
  </div>
  <input type="range" id="jobs" min="100000" max="20000000" step="100000" value="2400000">
</div>
```

`data-value="heading"` puts the label and the value on one row above the track (the label at the start, the value in
title-large at the end), for a tool where the number is what people read: a recipe's hydration, a calculator's input.
An `<output>` you write yourself is kept; without one, slider.js adds it and fills it with the formatted value. An
`<input type="number">` (or a text input with `inputmode="numeric"`, which shows the number grouped, "2,400,000",
while it is not being typed in, and plain, in the page's language, while it is) in the slider becomes a paired exact-value field (filled, medium corners) that stays in step
with the range both ways: use it when the range is too large to land on an exact value by dragging.

**Do:** pair with a visible label and, for money, a text field for exact entry; use `data-stops` when only a few values
are valid.
**Don't:** use a slider for precise values or very large ranges.

**Accessibility:** the native range input is on top (invisible), so drag, click, arrow keys / Page Up / Home / End and
screen readers are native; focus ring on the handle; 48dp tall target.

**Pack:** `extras` (`orion.extras.min.css` and `.js`, decision 0122; a lean page that uses `.s4-slider` links it after core; the full bundle and the site bundle hold it as before).

**Tokens:** `--md-sys-color-primary`, `secondary-container`, `on-surface`, the float glass tokens (`--s4-glass-tint-float`, `-tint-opacity-float`, `-blur-float`, `-saturation-float`), `--s4-glass-edge-line`, `--s4-space-*`,
`--md-sys-typescale-label-large-*`, `--md-sys-motion-spring-fast-spatial`.

<!-- sheet
<label for="budget">Monthly Budget</label><div class="s4-slider" data-label data-prefix="$"><input type="range" id="budget" min="0" max="2000" step="10" value="1240"></div>
~ `data-stops` · `data-suffix`
> s4-change
-->
