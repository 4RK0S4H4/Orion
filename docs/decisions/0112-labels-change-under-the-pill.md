# 0112: Labels change under the pill (2026-12-16)

**Status:** the owner's call, 2026-12-16, on 0111 ("I like the higher contrast now, but small issue regarding the text color
change when it's selected or deselected, it's a little distracting. Make that change more seamless ... Maybe just have the
font change color only when the selected part of the pill is under the text?"). Amends [0111](0111-a-selection-you-can-see.md)
part 2 (the label's 80ms wait). Built in round 111, for 2.0.1.

## What changed
1. **A label changes exactly where the pill covers it.** In a single-select connected button group (the Ink Track) the real
   labels never change color: selected or not, they are the track's label color. The ink, now drawn over the options, carries
   a copy of every label in its own color (`inverse-on-surface`). The pill moves by transform and its labels' layer by the
   opposite transform on the same timing, so each copy stays on its option: as the pill slides, the part of a word under it is
   already inverse and the part it has not reached keeps the track's color, a wipe that follows the pill. No timed color
   change at all: `--s4-motion-emerge-delay` is no longer used by the group.
2. **The calm trailing copy carries the labels too.** Both copies of the pill (the front on Ink, the back on calm Ink) are
   opaque and hold their own copy of the labels on their own timing; where they overlap the front one hides the back one's
   words, so no word is drawn twice. The trailing part of the shape reads as ink with inverse words, as the front does.
3. **The real labels stay the ones people use.** The copies are inside the `aria-hidden` ink, hold nothing focusable, no id
   (removed from the copy), cannot be selected (`user-select: none`) and take no pointer. `button-group.js` writes them from
   the options' own content (words and icons) and again when it changes (an `S4.transition.swap`, an icon set), and places
   each on its option's box with the option's padding, gap and type, measured again on resize, a direction or dial change and
   a face loading (core's layout hook). Right to left, density, scale, label wrapping, icon-only groups, glass groups and a
   group that wraps onto rows all line up, at rest and mid-slide.
4. **What does not change.** Several at once (`data-select="multi"`): no travelling pill, each selected option fills in place
   with its own inverse label and neighbours fuse, as before. Reduced motion: the pill and its words jump. Forced colors: no
   ink and no copies; the selected option is `Highlight` with `HighlightText`. Without script the selected option paints its
   own pill. The pill's place is now `--_left`, `--_top`, `--_width`, `--_height` on the ink (were `--_ix`, `--_iy`, `--_iw`,
   `--_ih`; private).
5. **Held by checks.** The page checker (`inklabels.mjs`) fails a single-select group whose selected label is recolored or
   whose labels change color after a delay (`tests/fixtures/bad-group-label-color.html`), whose ink holds no copies, or whose
   copies are more than 1px off their labels at rest or with the slide frozen at 25, 50 and 75%
   (`tests/fixtures/bad-group-label-copy.html`). `npm run test:group` freezes slides at 0 to 100% both ways, light and dark, on
   words, icons, a large size, glass and a disabled option, and proves every pixel under the pill is the ink's and every pixel
   outside it the track's, then runs the group's behaviours with the copies in (keyboard, s4-change, set and value, several at
   once, glass, the calm trailing copy, hover and press, swap, right to left, the scale dial, wrapping, reduced motion, forced
   colors).

## Where it bends a rule
- The ink is drawn over the options (it was under them): the selected option's hover, focus and press layer is under the pill
  and no longer shows (a single-select option that is already chosen does nothing when pressed); its focus ring, outside its
  box, still shows, and a focused option that is not selected is lifted above the ink so its whole ring shows.
- The labels exist twice in the DOM (the copies are decoration: hidden from assistive technology, never focused or selected).
  Find in page can match a copy.
- The pill's size still follows the option it travels to (width and height ease on Ink, as since 0059); only the copies'
  layer is held still by transform, so no word moves or re-wraps.
