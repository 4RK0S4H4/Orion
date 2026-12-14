# 0100: The switch speaks in color (2026-12-14)

**Status:** accepted (owner, 2026-12-14). Amends [0097](0097-glass-on-what-lies-over-content.md): the switch knob is no longer glass.

## What the owner said
"The new change kind of over complicates things considering there's nothing even under the glass to notice blurred. Let's make
it not glass anymore, just play with the colors when hovering or clicking it. When it's off it's off, but when you hover over it
or drag it then the switch circle becomes the same color it will be when it's on and the same size as well. When you toggle it
off it's basically the same animation and colors but reverse, so stays the on color, moves over to the off position, and turns
to the off color and off size once I let go."

## The rules
1. **No glass on the switch at all.** The knob's glass layer, its backdrop filter, the three knob glass tokens
   (`--s4-glass-tint-opacity-knob`, `--s4-glass-blur-knob`, `--s4-glass-knob-line`; they were unreleased 1.3.0 tokens, so no
   migration entry beyond the rewritten `1.3.0-switch-knob`) and `check-glass`'s held-knob proof are gone.
2. **Off at rest:** the off knob of 0043 (h/2, or 3h/4 with icons, in the off handle color). **On at rest:** the on knob (3h/4,
   `on-primary`).
3. **Off, then hovered (a pointer), pressed or travelling:** the knob becomes the on size (3h/4) and the accent (`primary`; see
   "Accent knob" below, it was `on-primary` first), still at the off place on the unchanged off track. Turning on, it travels
   (Ink) to the on side at that size while the track turns primary, and there it is `on-primary`.
4. **On, then turned off:** the knob keeps the on size (and turns accent on the now-off track) while it travels to the off place; only when it has arrived
   (`data-s4-moving`, set by `core.js` from `change`, cleared by the clock at 70% of the ink spring) does it shrink to the off
   size and turn to the off color. With the pointer still over it, the hover look (rule 3) applies, as for any hovered off switch.
5. **An on switch that is hovered or pressed does not change**: the small hover growth of 0043 is gone (the knob only changes
   when it is off). Chosen for simplicity.
6. **Motion:** size by transform scale (Morph), color by State, travel by `translate` (Ink); reduced motion is instant. Forced
   colors keep their system colors (only the size changes).
7. **Proof:** `skill/orion/scripts/switch.mjs` (page checker and suite) holds each switch, releases, moves the pointer away and
   samples every frame: the knob is the on size and color from press to arrival in both directions, a switch turned off turns
   to the off look on arrival, and the knob is never glass. Known-bad fixtures: `bad-switch-knob-size.html`,
   `bad-switch-knob-color.html`, `bad-switch-knob-stuck.html`, `bad-switch-knob-glass.html`.

## Accent knob, the owner's answer (2026-12-14)
The first design put `on-primary` on the off track when hovered: 1.00:1 in light monochrome, 1.36:1 in dark monochrome, worst
1.04:1 across accents, so the knob vanished. The owner chose **"Accent knob"**. One rule, the knob's color follows the track's state:
- **Unchecked, at rest:** the off knob (outline color, h/2, 3h/4 with icons).
- **Unchecked and (hovered on a pointer, `:active`, or `data-s4-moving`):** the on size (3h/4) in `primary`. This covers hover and
  press before turning on, and the travel back when turning off, so the knob stays visible on the now-off track until it
  arrives and then shrinks to the off knob.
- **Checked:** the on knob, `on-primary` on the primary track, on size, including while it travels to the on side (the track
  turns primary as the travel starts).
Color is State, size Morph, travel Ink, unchanged.

**Contrast, proven:** `check:accent` holds the `primary` knob to 3:1 on the off track (`surface-container-highest`) in light
and dark over monochrome and all 216 accent schemes: worst 4.55:1 (light, #9bc322 vibrant); monochrome 16.21:1 light, 12.63:1
dark. The same sweep fails the `on-primary` knob (1.00:1), so falling back to it fails the build. `switch.mjs` proves the colors
in motion (unchecked and touched or travelling: `primary`; checked: `on-primary`; after the off travel: off color and size), each
rule with a known-bad fixture: `bad-switch-knob-size|color|checked|stuck|glass.html`.
