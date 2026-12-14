# 0102: One family of small glass, and hero figures (2026-12-14)

**Status:** accepted (owner, 2026-12-14, the "Small Glass and Numbers" quiz, `explore/review-glass-numbers.html`). Refines
[0097](0097-glass-on-what-lies-over-content.md) (small things that lie over content are glass at fixed sizes) and
[0095](0095-touch-glass-scaled-back.md) (the slider's value chip); extends [0065](0065-place-focus-and-silent-failures.md)
(figures are `.s4-num`, tabular).
(0101 was not on the branch when this was written, so this record takes 0102.)

## What the owner chose
1. **Small glass: B, One Shape, Three Sizes.** One pill shape and one hairline. Three heights, each with one type style;
   all of them Emerge from their cause with the same motion and leave the same way back.
2. **Numbers: C, Hero Figures With a Change Mark.** Big, tightly tracked Inter display figures with tabular numerals;
   currency and unit smaller and quieter; a small tinted up or down mark beside the change figure; a short-lived delta
   ("+$42") beside the total that fades about two seconds after it rolls.
3. The owner's note, verbatim: "I'd prefer for decimals for dollar values to be equal size." So the decimals are the
   **same size and the same color** as the whole part; only the currency symbol and units are smaller and quieter.

## The rules
1. **The family** is the tooltip, the slider value chip, the fast-scroll letter bubble, the jump pill and the chart readout.
   All are a full pill (`corner-full`), glass with the one device-pixel line of 0088, `on-surface` text.
   | Size | Height (token) | Pieces | Type |
   |---|---|---|---|
   | small | 28 (`--s4-size-glass-small`) | tooltip | label medium |
   | medium | 36 (`--s4-size-glass-medium`) | slider value chip, letter bubble | label large |
   | large | 44 (`--s4-size-glass-large`) | jump pill, chart readout | label large |
   A piece is **at least** its height (`min-block-size`, never a fixed height) and grows with its words; a medium piece is at
   least 1.5 times its height wide. The jump pill keeps a 48 touch target through a `::after`.
2. **One Emerge, the same way back.** The glass scales out of its cause by `--s4-travel-emerge` (`transform`) while it fades
   in (State); it leaves with the same tokens, not a calmer or delayed set. The slider chip and the letter bubble are CSS, the
   tooltip and the jump pill already used `S4.transition.emerge`, and the chart readout is now always in the DOM (hidden =
   scaled and transparent, `aria-hidden`) so it can Emerge. Its text never scales (0091).
3. **The chart readout is a 44 pill of one line**: the label (the day) quiet, then the value; with several series each
   series' dot returns so the colors still name the series.
4. **Hero figures are a component, `.s4-amount`** (data pack; reference `components/amount/`): `.s4-amount-cur`,
   `.s4-amount-whole`, `.s4-amount-dec`, `.s4-amount-unit`, `.s4-amount-mark`, `.s4-amount-delta`. Tabular, tracked -0.03em
   (-0.04em at `data-size="hero"`, display-large); without `data-size` it takes the size of what holds it (a stat value, a
   table cell). The currency and unit are half size, raised, `on-surface-variant`. **The decimals are the whole part's size and
   color.** Whole part and decimals roll by themselves (`S4.transition.roll`).
5. **The change mark** is a `.s4-status` tint with a chevron (`chevron-up`, tone success; `chevron-down`, tone warning),
   hidden until the first change; never color alone: it has a shape and an `aria-label` ("Up" or "Down"). The **delta** is a
   status tint, `aria-hidden`, that fades in with the roll and out after 2 seconds (State on opacity). Under
   reduced motion the figure and the delta change at once; the delta still shows for the same time. The new value, the
   direction and the delta are said once through `S4.util.say`.
6. **API:** `S4.amount.set(el, value, { delta, change, trend, tone, decimals, label })` and `S4.amount.format(n, { decimals })`.
7. **Proofs:** `skill/orion/scripts/figures.mjs` (page checker): small glass whose least height is not its size, or that is
   not a full pill, and an amount whose decimals are smaller or a different color than its whole part. Known-bad fixtures:
   `bad-glass-size.html` and `bad-amount-decimals.html` (`npm run test:checker`).

## Cost
Build: tokens `--s4-size-glass-small|medium|large`; the shared family rule is in `glass/glass.css` and replaces per-component
size, padding, radius and type declarations. The amount component joins the data pack (data 42.0 to 43.0 of 44 KB);
site and core css grew 0.1 KB (43.8 of 44, 43.7 of 44); the full js is at its 127 KB budget. Nothing was raised.
Not in the site bundle: a site that needs a hero figure uses `.s4-stat` data-size="hero" as before.
