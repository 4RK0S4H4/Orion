# 0093: Nothing just changes (2026-12-10)

**Status:** accepted (owner, 2026-12-10); part 1 (the glass slider thumb) accepted 2026-12-11 from
[`explore/review-slider-glass.html`](../../explore/review-slider-glass.html), with the specifics below. Amends [0052](0052-corners-color-modes-touch.md)
(4) for discrete sliders and [0046](0046-one-motion-philosophy.md) / [0091](0091-one-liquid-material.md) (no new pattern:
State and Switch take two more jobs).

## Why
The owner: a value, a word or an icon that changes on a person's action should never just blink to its new state. Every
other change in Orion already names a motion pattern (0046); these were the last things that still swapped instantly.

## The rules

### 1. A held slider thumb is glass (accepted 2026-12-11; amended by [0095](0095-touch-glass-scaled-back.md): the thumb is solid again)
Round 0077 made a held thumb standard floating glass (a 16 x 52 bar in its slot, its line at a new token). The owner
reversed that on 2026-12-12 after the Touch Glass lab: the slider is the round 0071 slider, the thumb is the solid bar, and
only the **value chip** stays glass (standard floating glass; comes out of the thumb by Emerge; the row's own value hides
while it shows, so the value never shows twice; kept inside the slider's row at the ends). See 0095 for the rules and the
proof. The token `--s4-glass-held-line-opacity` and the drafts (`slider-glass.css`, `data-thumb`) are gone; none was ever
released, so there is no migration.

**The number on a slider (owner 2026-12-11).** The owner found rolling digits on a slider distracting. While a thumb is
held, its label's and a heading's number follow it directly, with no roll: it is direct manipulation, like the thumb (a
discrete slider's stops are as instant). The number rolls only for a change not under the finger: keys, the paired exact
field.

### 2. Numbers roll
A number that changes in place rolls like an odometer, per digit: up when the value rises, down when it falls, and only the
digits that changed (49 to 50 rolls both, 41 to 42 only the last). It is **Switch at digit size**, not a new
pattern, and calm (owner 2026-12-11): the fade leads and the travel is short, a third of a line, not a full one. The old
digit fades out on State (90ms) moving a third of a line away; the new one fades in on Switch's fade (120ms), coming the
same third of a line from the side the value is heading, clipped to the digit's box; digits that did not change stay
still. `S4.transition.roll(el, value)`. Tabular figures while it rolls, so the width does not jump; nothing wraps (0072);
under reduced motion it is instant; the element's text is always the real new value (the old digit is drawn by a
`::before` with empty alternative text), so a screen reader and any script that reads it back get the final value only.
Used by the slider's value label and heading value (not while held: above), filter badges and result counts, selection counts ("3 Selected", tables
and select-several lists), board lane counts, the tag counter and site pricing (`data-period`). Apps call it for their own
counters, badges and stat values. Text that is not the same words around new numbers ("Show 1 Note" to "Show 2 Notes")
cross-fades instead (rule 4).

### 3. A discrete slider glides (an exception to 0052 (4))
While dragging a slider with stops (`data-stops`), the thumb, the fill and the gap beside it glide to the nearest stop on
the ink spring with its small settle instead of jumping. 0052 (4) says never to animate an element under the finger; the
owner approved this one exception, for discrete sliders only: the native input under the finger never moves (it is the
drawn thumb that glides), and the glide only ever goes to where the finger already is. A continuous slider stays locked to
the finger. To glide by transform only, the track is now two bars inside a clip (`.s4-slider-track`) and the handle rides a
full-width `.s4-slider-thumb`, each placed by `translateX` from the value. Honest limit: the stop dots beside the handle are
cut out at the new value at once, so a dot may show half cut for the length of the glide.

### 4. Nothing just changes
Every visible change on a person's action names a pattern:
- **words** a control swaps in place (a toggled label, Copy to Copied, the chosen option in a select, a view's title in the
  top app bar, a month title, a rating's words, a swatch's name, the form's save status) cross-fade: **State**,
  `S4.transition.swap(el, text)`. The new words are the element's text at once; the old ones fade out over them.
- **icons** that switch state: a chevron bends (`--s4-bend`, round 0070's `.s4-arms`); any other icon cross-fades (State):
  `S4.icon.set` does it by itself for an icon already drawn.
- **counts and badges** roll (rule 2).

Instant on purpose: text the person types (and what follows each keystroke, such as a character counter or a password's
strength word), anything under reduced motion except fades, the first drawing of a page, and large data refreshes (a whole
table reload, virtual rows).

**Proof:** the page checker presses each shown toggle (`aria-pressed`, `data-toggle`, a button that expands without a popup,
a copy button) and fails a control whose own words or icon change with nothing moving in it (`skill/orion/scripts/swap.mjs`,
`tests/fixtures/bad-swap.html`). Scoped to the pressed control, so typing, data loads and live regions elsewhere are never
judged.

## Also in this round
The pure color engine (`colorKit`) left the core runtime: it ships inside `m3color.js`, which loads only when a page sets
a seed (`components/core/color-kit.js`, appended by the build to the Material Color Utilities bundle, now
`components/core/m3color.vendor.js`; `scripts/brand.mjs` runs it from there). That won 1.6 KB of core script back for the
roll and swap (core JS 40.0 to 39.3 of 40 KB with everything in this decision).

## Rules bullet (for CLAUDE.md)
- Decision 0093 (nothing just changes): every visible change on a person's action names a pattern: words a
  control swaps cross-fade (State, `S4.transition.swap(el, text)`), icons bend (chevrons) or cross-fade (`S4.icon.set` does
  it), numbers roll per digit, only the digits that changed, up or down with the value (Switch at digit size,
  `S4.transition.roll(el, value)`: tabular figures, instant under reduced motion, the text is always the final value);
  instant only for typing, reduced motion, first drawing and large data refreshes; the page checker presses every toggle and
  fails an instant swap (`swap.mjs`, `bad-swap.html`). A discrete slider (`data-stops`) glides its thumb, fill and gap to the
  nearest stop on the ink spring (an exception to 0052 (4); continuous sliders stay under the finger). A held slider thumb
  on every slider is standard floating glass in place and keeps its bar shape (16 x 52, Emerge), its line at
  `--s4-glass-held-line-opacity` (proven 3:1 by `check-glass`), its value bubble glass too; solid where glass is solid.
