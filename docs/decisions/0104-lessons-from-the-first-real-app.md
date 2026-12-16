# 0104: Lessons from the first real app (2026-12-15)

**Status:** the owner's call, 2026-12-15 ("make changes learned from the meal plan app that you think are appropriate"). Refines 0055, 0060, 0069 and 0073's checks. Built in round 101. Its rule for apps is now the owner's own answer in [0107](0107-apps-tailor-orion-supplies.md).

The first app built on Orion by a session that was not working on Orion (Meal Plan, Orion 1.3.0) showed where the system and its checker let an app drift: 53 own classes, long hand-written `font:` shorthands, an invented `--s4-weight-emphasized`, an inset `box-shadow` ring, a hand-rolled chip-like button with its own hover and focus, a heading face loaded by hand, a chip row that cut a chip at the edge, and a false "pack unused" warning. Each item was judged for the whole system (extend, never fork).

## What changed
1. **The checker** (`skill/orion/scripts/check.mjs`, `lessons.mjs`). Fails: a `var()` of a `--s4-*`/`--md-sys-*` name Orion does not define, with or without a fallback (a fallback hides the mistake), a declaration of a new name in Orion's `--s4-` namespace (an app's own tokens take the app's prefix), any `box-shadow`, `text-shadow` or `drop-shadow` in the app's CSS. Warns: a button the page draws itself with its own hover or focus look, a `font:` shorthand from the type tokens with no tracking, a `custom` face that still names Inter or loads from a remote host. Pack detection now reads the page's own scripts and the live page after it renders, so a pack whose markup a script writes is not called unused, and one nothing uses still is; a pack rendered but not linked is an error. Known-bad fixtures: `bad-app-tokens.html`, `loud-app-craft.html`, `loud-lean-packs.html`.
2. **Text styles: one way, no new tokens.** The class `.s4-<role>` (+ `.s4-emphasized`) was already the one way; the emphasized weight token already existed. Generated `--s4-font-<role>` shorthand tokens were built and **declined**: +~370 bytes gz on core and site CSS (over their 44 KB budgets), and `font` resets `font-variant-*`, which would drop tabular figures. Documented in typography, the spec and the skill; the checker warns on the hand-written shorthand.
3. **A scrolling chip row** is the existing `.s4-chip-set[data-scroll]` with a fade cue (a mask, never a shadow, grows with the scroll), keyboard reach (Tab scrolls the chip fully into view), right-to-left mirroring. `tests/chip-scroll.mjs` runs every chip behaviour with it on.
4. **Bring your own heading face** already existed as the `custom` value; now documented with a declarative no-flash recipe, proven by `tests/custom-face.mjs`; Inter stays the text face and the app self-hosts the woff2. Judgment call: no new dial value. Known gap: `S4.theme()` does not read back a face set only by attributes.
5. **Guidance:** "Using Orion in an app" in the skill and spec: use Orion for what it has, make signature pieces from Orion's rules with an app prefix, never invent tokens, log what is missing, promote on a second app, end each app round with an "Orion report".

## Where it bends a rule
- Filter chips no longer get the dead `.s4-chip-check` span (hidden since 0043; old markup still works).
- Scrolling chip rows use `scroll-padding-inline` of space-6 (the fade's width).
- The full bundle was at its 127 KB script budget; byte trims in rating, upload and core made room for the chip code. No budget was raised. The long `roomy` warning text is shorter.
- New errors can flag existing apps that invent tokens or draw shadows; that is the point.
