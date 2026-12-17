# 0114: Labels in their own accent (2026-12-17)

**Status:** the owner's call, 2026-12-17, on 0113 ("I mostly like it, although if you can figure out a way to do the accent
but still have the text stand out that would be great. For both dark and light mode, when there is an accent color or tinted,
it does look odd to have it be white or black or neutral. If you can make it stand out more by being the accent color but
super dark or light maybe that's a solution?"). Amends [0113](0113-navigation-you-can-see.md) parts 1 and 3 (the seeded
label tone and the label's 80ms wait) and extends [0112](0112-labels-change-under-the-pill.md) to the navigation. Built in
round 114, for 2.0.1.

## What changed
1. **The selected destination's label and icon are the accent itself.** With a seed, the nav bar's and rail's highlight
   (`--s4-color-nav-selected`) is the calm palette's tone 30 in light (was 35) and tone 80 in dark (was 70); its label and icon
   (`--s4-color-on-nav-selected`) come from the accent's own palette (the variant's, more colorful than the calm one): tone 90
   in light (a pale tint of the accent, was white) and tone 20 in dark (a deep shade, was tone 10, near black). Neutral and
   tinted surfaces alike. Measured in `check:accent` over its 286 schemes: the label and icon 7.17:1 or more on the highlight
   (light 7.17, dark 7.65 at worst), the highlight 7.99:1 or more from the bar (light 7.99, dark 9.75 at worst); the label's
   HCT chroma at least 13 in light and 23.8 in dark (median about 23 and 32), where 0113's white had none and its tone 10
   read as black. These were the most colored tones that hold 7:1 (tone 80 in light, tone 25 in dark fall under it).
   Without a seed nothing changes: the monochrome `primary-container` and `on-primary-container` serve (white on dark gray,
   black on light gray), every gray dial and high contrast with them. Tabs are unchanged: their indicator is neutral, so a
   neutral label is the right one there.
2. **Labels change under the highlight, as a button group's do (0112).** The nav bar's and rail's sliding highlight is now
   drawn over the items and carries a copy of every destination (icon, label, badge) in its own colors; the highlight moves
   by transform and its copies' layer by the opposite transform on the same timing, so a label and icon turn exactly where
   the highlight covers them, a wipe that follows it. The real items never change color (they keep `on-surface-variant`,
   with the heavier weight on the current one), and 0113's timed color change (`--s4-motion-emerge-delay`) is gone. One
   mechanism, not two: the copying moved out of the button group into core as `S4.util.inkCopies(layers, items)` (each
   copy on its item's box with its layout and type, ids removed, written again when an item's words, icon or badge change),
   which the Ink Track and `S4.navPill` both use. The rail's layer also undoes the highlight's inset; its copies fade, clip
   and hold their width with the rail's labels as it expands and collapses.
3. **The ring is drawn over the highlight.** The current destination's focus ring would be under the highlight, so in a bar
   or rail with the sliding highlight the ring is drawn by the indicator's own `::after` (whose pill the sliding highlight
   replaces) above it: around the icon under 600 wide, on the row in a rail or a wide bar, inside the row in the rail as
   before. It fades in with State like every ring (0110).
4. **What does not change.** Keyboard, clicks, `s4-change`, badges, Back, the app shell's mirroring between bar and rail, the
   rail's footer rows (no sliding highlight: their own indicator pill, recolored as before), no-JS (each current item paints
   its own pill), reduced motion (the highlight and its copies jump), forced colors (`Highlight` and `HighlightText`).
5. **Held by checks.** `check:accent` proves 7:1, 3:1 and the label's hue (HCT chroma 10 or more in light, 20 or more in
   dark with a seed) and fails 0113's white and tone-10 labels against the same floor. The page checker reads the label and
   icon from the highlight's copy, and fails a seeded highlight whose label or icon has no hue (OKLCH chroma under 0.025 on a
   highlight of 0.04 or more; `tests/fixtures/bad-nav-neutral-label.html`); `inklabels.mjs` now also audits navigations:
   a current destination whose own label is recolored or changes color after a delay (`bad-nav-label-color.html`), a
   highlight with no copies, or copies more than 1px off their items at rest or frozen at 25, 50 and 75%.
   `npm run test:navlabels` freezes slides on the bar (390 and 800 wide) and the rail, light and dark, and runs the
   navigation's behaviours with the copies in.

## Where it bends a rule
- The highlight is drawn over the items (it was under them): the current destination's own hover and press layer is under
  it and no longer shows (pressing the current destination does nothing); every other destination's layer shows as before.
- The destinations exist twice in the DOM (the copies are decoration: inside the `aria-hidden` highlight, no ids, nothing
  focusable, not selectable, no pointer). Find in page can match a copy.
- Light mode's highlight is a little deeper (tone 30, was 35) so a pale accent label can reach 7:1 on it; dark mode's is a
  little lighter (tone 80, was 70) so a deep accent label can.
- **Room.** Core js was 11 bytes under its budget; the copies cost about 180 bytes gzip. Won back without raising a budget:
  the button group's copying is now the shared helper, the nav highlight's script dropped what core's layout hook already
  does (its own `fonts.ready` and window `resize` listeners, the `ResizeObserver` check) and writes its place in one style
  assignment, its per-item corner cap moved to CSS, and the minifier joins back-to-back `var` statements in a block
  (`var a = 1; var b = 2` is `var a = 1, b = 2`; only a `var` that starts a statement in a block, across its own semicolon
  at the same depth on one line; the build compiles every output).
