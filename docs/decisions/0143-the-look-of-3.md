# 0143: The look of 3.0 (2026-12-24)

**Status:** the owner's answers to the Look lab (`explore/review-look.html`, round 147). To be built in round 153. GitHub #41, #42.

| Question | Answer | What it means |
|---|---|---|
| The page | A | In an app, cards and lists are white on a soft gray page; in the dark they lift a step off the black. Websites stay white. |
| Accent in the navigation | A | Where you are is the accent at full strength, its words the accent's own very light or very dark tone. The action beside it is neutral. |
| The phone's main button | B | It stays see-through glass, as today. The owner: "I do prefer glass to still be a point of elevation." |
| The open row and picked rows | A | The row open beside its details is inverted: dark in light mode, light in the dark. Several picked at once stay a quieter tone. |
| Icons | B | They stay filled and two-tone, as today. |
| Empty checkboxes and radios | B, with a note | A pale patch, no ring. The owner: "I do agree circle maybe needs a dot, or something to stand out." |
| Desktop windows | A | The content is a rounded sheet inside the window's frame: a white sheet in a gray frame in light mode, with light gray cards on it. That is what the lab showed, and the owner confirmed on 2026-12-25 that this answers it for AP too, whose own version had white cards on a gray sheet. Don't ask again. |

## How the note on radios is read

With a pale patch, a chosen radio is a plain filled circle, and nothing but its color says it is chosen. So a **chosen radio gets a dot**,
as option A drew it. An empty one has none: a dot there would look chosen.

## Dark cards are one step lighter (the owner, 2026-12-25)

After the first real screens the owner chose one step lighter than the lab's #1e1e1e (1.16:1 from the page) for cards and list rows in the
dark. They are **#282828 on #0e0e0e, 1.32:1**; the mock-up was #292929, and #282828 is the highest tone that keeps every rule below with room for
rounding. To make room:

- **A pick's words are white in the dark** (they were #ededed), on one gray, 24.5% of the text color, everywhere. With the old words a pick could
  be 7:1 to its words or 2:1 from the card, not both: on #292929 it was 1.75:1. Now it is 2.08:1 from a card and its words are 7:1 or more.
- **The grays of chips, tags, fields and avatars step up from the card**, not from the page. A tag had the card's own tone (1.01:1).
- **Rows inside a card are a step under it**, as in light mode. A lighter row had the tone of the avatar on it.
- **The rail, the bars and a window's frame stay #1e1e1e**, between the page and the cards.
- **The dark error container is a step lighter** (#5c1d1f, was #4a1719). It had exactly a card's lightness (1.00:1), so without its hue a red button or tag
  had no shape; now 1.16:1, as the success and warning ones are.
- With high contrast the cards lift 6.7% instead of 11.7%, since the text there is white already.

## Tags and banners on the soft page

The light green, amber and blue containers were drawn for a white page. A green tag or banner straight on the soft page was 1.03:1 from it, an amber
one 1.06. They are a step firmer now (#c5ead3, #f9dfa0, #d2e1fc): 1.14:1 or more from the page, their words 8.6:1 or more. A disabled card keeps its
fill and dims its words: at 38% the fill was the page's own tone.

Open: a region with its own tinted surfaces (`data-accent` with `data-surfaces="tinted"`) keeps its own scheme's grays, so a tinted pane or card
straight on a soft page is about 1.04:1 from it (its hue helps in light mode). White would lose the tint, so it is left as it is; an app can fill it itself, as the Tool
template does.

## What the merge with round 148 showed

Scrolling a long table on a phone back up went from 1 element styled again to 3,369 (test:speed) once the rail's step-down rule was gone. The 1 was a
miscount: Chromium loses the number when a `:has()` splits the pass, and the style work itself took as long before (303 ms on a slowed phone) as after
(about 290). The work came from eight rules ending in `+ *`: with one anywhere on the page, a drawn row styles its whole table again. They end in
named elements now, with the same reach on all 184 pages here, and no budget moved. (Left: `~ *` in the fit pack and the site bundle.)

## Shorter internal names

To fit the new look under the old size limit, the `.min.css` files write most of Orion's internal `--_` names short. They were never public, but
one real app sets three of them as workarounds, and those rules stop working beside the `.min.css` files. The upgrade lists every place.

## Section headings

Not in the lab; item 9 of the visual review (round 146). A section's heading is 18, bold, in the text color. It was 16, and in the demo medium and
gray over rows in black, so it read weaker than what it headed. The review's two other points there are not built: a bar that stays empty
while the page shows its own title, and 13px as the floor for a sentence.

## What this changes in earlier rules

- **The selected destination's words** were held to 7:1 (0113, 0114). At full strength the accent gives 5.2:1 to 6:1 in light mode for the
  three colors tried. The rule for this one place becomes 4.5:1, the ordinary rule for text. Nothing else moves: 3:1 from the bar stays, and so
  does 7:1 for tabs and picked rows.
  The words are tone 90 in light mode and tone 20 in the dark, not the 95 and 10 the lab drew. Tone 95 of some reds has almost no color
  left (chroma 5.7, where the check asks for 10), so the words read as white, which 0114 and this answer rule out. Over 286 schemes the
  words are 4.55:1 at worst and the highlight 5.12:1 from its bar.
- **Empty checkboxes and radios** were 3:1 from what is behind them. A pale patch is not, which the lab named as its cost. So anyone who asks
  for more contrast (the system setting, `data-contrast="high"`, forced colors) keeps the solid form, and a group's label and the row's words
  always say what the control is.
- **Picked rows** (0124): the one open row changes. The rule that several picked rows stay quieter does not. (Round 162: the sheet inverted them too, beside a detail. Now it does not: where several can be picked, `aria-current` alone says which one is open.)
- **Yellow turns olive in light mode and red turns salmon in the dark.** The lab said so, and the owner chose A with it.
