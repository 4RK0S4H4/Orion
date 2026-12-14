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
3. **Off, then hovered (a pointer), pressed or travelling:** the knob becomes the on size (3h/4) and the on color (`on-primary`),
   still at the off place on the unchanged off track. Turning on, it travels (Ink) to the on side already that size and color
   while the track turns on.
4. **On, then turned off:** the knob keeps the on size and color while it travels to the off place; only when it has arrived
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

## Contrast
The owner's design puts `on-primary` on the off track (`surface-container-highest`) when hovered; in light mode that can be
faint (white on light gray). Measured numbers are in the CHANGELOG entry for round 0089; the design is unchanged.
