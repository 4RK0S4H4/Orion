# 0095: Touch glass, scaled back (2026-12-12)

**Status:** accepted (owner, 2026-12-12, from the answers to [`explore/review-touch-glass.html`](../../explore/review-touch-glass.html)).
Amends [0093](0093-nothing-just-changes.md) part 1 (the glass slider thumb): the thumb is solid again.

## What the owner said
- Slider: "revert to the slider we had originally before everything (before implementing glass but after the change about
  making it smoother) except just make the number chip glass, that's the only change I like."
- Touch glass in general: "mostly roll it back": the only places it was liked were small things like the switch and the
  slider; for bigger parts (nav tabs, button groups) it was not. Then, as a change of plan the same day: no component gets
  touch glass in this round. Where glass goes next is for a later lab.

## The rules
1. **The slider is the round 0071 slider** (decision 0093 as first built, after its smoothing: a discrete slider glides to
   its stop, numbers roll). The thumb is the solid vertical bar, narrowing to 2dp while pressed; it is never glass, held or
   not. The round 0077 glass thumb (the 16 x 52 bar grown into its slot) is removed, with its
   `--s4-glass-held-line-opacity` token (added in 1.3.0, never released, so there is no migration entry).
2. **Kept from round 0077, and only this:**
   - (a) the value chip (`data-label`) is standard floating glass: tint 75%, blur 8, saturate 150%, one hairline edge
     (`--s4-glass-edge-line`), `on-surface` text, through the glass tokens. It comes out of the thumb by Emerge, sits close
     above the thumb (never under the finger) and slides along the track just far enough to stay inside the slider's row at
     both ends (`slider.js` sets `--_cs`). Solid where glass is solid and in forced colors.
   - (b) the row's own value (a heading's `<output>`, an `<output for>`) fades while the chip shows it (held, or keyboard
     focus), so the value never shows twice.
   - (c) no number roll while the thumb is dragged, and the calmer roll elsewhere (a third of a line, fade first).
3. **Touch glass on moving parts is not adopted.** The switch, nav tabs, button groups, range thumbs and reordered rows stay
   as they are (the switch is the original M3-style switch: smaller knob off, grows when on, on hover and on press). The lab
   stays in `explore/` as a record, and `explore/lib/touch-glass.js` and its stylesheet are not part of any bundle.

## Proof
`skill/orion/scripts/slider.mjs` (page checker and suite) holds each slider, freezes press and release at 25/50/75%, and
fails: a thumb that turns to glass (`tests/fixtures/bad-slider-glass.html`), a value chip that is not glass where glass is on,
that wraps, that sticks out of its row at either end (`bad-slider-chip-out.html`) or that is see-through where glass is
solid, a number that rolls while dragging (`bad-slider-roll.html`) and a value shown twice (`bad-slider-twice.html`).

## Rules bullet (for CLAUDE.md)
- Decision 0095 (touch glass, scaled back; amends 0093 part 1): the slider thumb is the solid bar, held or not; only the
  value chip is glass (standard floating glass, close above the thumb, kept inside the slider's row), the row's own value
  hides while it shows, and the number never rolls while held. No moving part (thumb, knob, nav tab, button group, dragged
  row) turns to glass; where glass goes next waits for a later lab.
