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
| Desktop windows | A | The content is a rounded sheet inside the window's frame. |

## How the note on radios is read

With a pale patch, a chosen radio is a plain filled circle, and nothing but its color says it is chosen. So a **chosen radio gets a dot**,
as option A drew it. An empty one has none: a dot there would look chosen.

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
- **Picked rows** (0124): the one open row changes. The rule that several picked rows stay quieter does not.
- **Yellow turns olive in light mode and red turns salmon in the dark.** The lab said so, and the owner chose A with it.
