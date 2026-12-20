# Round 132: visual fixes from the 2.2 review (GitHub #38)

Branch `round132/visual-fixes`, decision [0128](../../decisions/0128-small-icons-are-whole.md). The nine problems the review
of 2.2.0 and 2.2.1 found at 390 wide, each with its cause, the fix and what proves it.

1. **Bar chart names on the zero axis, short bars as half discs.** Cause: in the charts pack a name too long for the side of
   its bar sits above it at x 2, where the zero line is drawn (x 2), so the line ran through its first letter; a bar's round
   end had a radius of half its thickness even when the bar was shorter than that, so $72 and $60 were half discs. Fix: the
   axis and gridlines are paths that break over each name above a bar, and a bar's round end takes at most half its length;
   a bar shorter than its thickness takes a square end with corners a quarter of its length (the data pack's bars and columns
   too). The first publish only capped the end at half the length, and the published page still drew $60 as a near half disc
   (14px long, 16px thick), so the square end below the thickness followed. Proof: `test:charts` at 390 and 1280 fails a line
   through a name, a round end over half its bar, and a short bar's corners over a quarter of its length.
2. **Stepper done dot.** Cause: the dot drew `check`, a check inside a circle, so it read as a circle in a circle, and the
   page said "dark" for a dot that is light in dark mode. Fix: a new name, `tick`, the plain check (Solar `check`; Phosphor
   `check` without its tinted square), in the dot's `inverse-on-surface`; the page text says what done looks like in light,
   dark and Mono. Proof: `test:regress` in Mono and seeded, light and dark: the dot holds a whole plain check, 4.5:1 or more.
3. **Presence dot.** Cause: the dot sat in the avatar's bounding corner, outside the circle, and the avatar clips to its
   circle, so most of it was cut (a half moon); its ring was the page's `surface` on a card; online was `primary`, black in
   Mono. Fix: the dot sits inside the disc touching its rim at 45° (the clip never reaches it; the ring past the rim is the
   same surface), ringed in `--s4-surface-here`, online in `--s4-color-success`. Proof: `test:regress` measures the dot inside
   the disc, its color and its ring. The reference pages' example boards now say what they are
   (`--s4-surface-here: surface-container-low` in `components/_example/example.css`), so the ring there matches the board too
   (seen on the published avatar page after the first publish, where the ring was the page's surface on the board).
4. **Duotone icons at small sizes.** Decision 0128: at 24px and under an icon whose half tone splits its one shape is drawn whole.
   `scripts/icon-tones.mjs` rasterizes each Solar body and finds them (62 of 135); the build marks their half tones `data-w`;
   `base.css` draws them whole except in the large places (`[data-size="l"]`, `"xl"`, a site's feature icons). A container
   query on every icon was tried first: `test:speed` failed it (a data table's search 145 style recalculations against 118,
   its scroll 18 against 11), so the rule goes by place. Search is a line magnifier at
   every size. Proof: the page checker fails `bad-icon-split.html`; `test:regress` measures the heart and bell whole at 24.
5. **Badge on the next icon.** Cause: the host is the icon's size and the badge hangs past its end, 10px for "12", more than
   the row's gap. Fix: a host that is not alone in its parent is a small grid as wide as its icon and the number past it.
   Proof: the page checker fails `bad-badge-spill.html`; `test:regress` measures the gap in the Showcase.
6. **Title Case on the component pages.** 64 labels on 30 pages fixed. `check:words` now reads the component pages' headings,
   buttons, labels and titles and fails a small word capitalised in the middle (unless it belongs to the verb, Sign In) or a
   heading in sentence case, with its own known-bad list; the page checker's Title Case warning catches the first kind too
   (`loud-title-case.html`).
7. **Counts.** Cause: the hub's motion count was typed (10); `SKILL.md` and `framework.md` typed 78; the hub counted the build's
   component groups (87), which had left out `amount`. Fix: `amount` joins the groups (88); the build writes the count into
   the hub, `SKILL.md` and `framework.md`, and the motion count from the patterns table in `docs/foundations/motion.md` (8), so
   a stale number fails `check:bundle`. The README's phase table keeps its dated counts (history).
8. **One accent job with the menu open.** Cause: `site.js` builds the phone menu from the header's actions, kept one included,
   so the landing page showed Pre-Order in the header, in the menu and in the hero; the docs two Download. Fix: a kept action
   stays only in the header. Proof: the page checker opens the menu at 390 and fails more than one filled action
   (`bad-site-menu-fills.html`), and `test:pages` runs it over the five site templates.
9. **Nav highlight room.** Cause: the highlight was the item inset by 6px, so it sat 6px from the bar's top and bottom edges.
   Fix: inset by the item's top padding less 2 and its bottom padding less 6 (10 and 10 in the 80 bar), so the bar keeps its
   height. Proof: `test:regress` measures 10px each side in two templates, with room over the icon and under the label.

**Room.** The site stylesheet had 19 bytes of room after round 130 (45037 of 45056 gzip). This round's fixes add 144 in it
(the badge's room, the presence dot, the small-icon rule and its large places), and it wins them back with no change in behaviour: the
badge's room is one rule (its number in the row, pulled back over its icon, `inset: auto`) instead of a grid of three; the presence dot
takes its height from `aspect-ratio`; and site.css's duplicate rules are one rule each (the features grid lays out as the
site grid, the quotes list as the plans list, a media box's low tone as a section's, a feature's line, a plan's line and
its period), each merge checked so that no rule between the two places sets the same property on the same element at the
same specificity. The site stylesheet is 45053 of 45056 (node zlib level 9, as `check:bundle` measures).
