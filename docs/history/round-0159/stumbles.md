# Round 159: where the fresh builds stumbled, and what became of it

From the two builds and three reviews in [`../round-0146/review/`](../round-0146/review/). **Code:** solved by rounds 147 to 158, and the skill
says how. **Text:** solved in this round's words. **Fixed:** a fault found and mended in this round. **Open:** still true.

## Switchyard (a rail dispatcher's desk)

| Stumble | Now | Where the skill says it |
|---|---|---|
| 1. Every key press restyled the whole grid | Code (0138) | `app-rules.md`: never a `:has()` on a shell, list or table |
| 2. The table could not be edited like a timetable | Code (0146, `data-cells`) | `app-rules.md`, Data at scale; new eval `price-list-all-day` |
| 3. The table's methods were not documented | Code (0146) | `components.md`, "Every method, option and event", named from `app-rules.md` |
| 4. The palette's lit row hid its shortcut | Code (0141) | nothing to say |
| 5. The checker can't pass a page where time passes | Text; the checker is as it was | `checker.md`: hold the clock for the checker, and say so |
| 6. 40px rows are a wall | Code (0146, `data-dense-rows`) | `SKILL.md`, step 3 |
| 7. No column under 64 | Code (0146, `data-fit-columns`) | `app-rules.md` |
| 8. No pattern for a room of panes | Code (0147) | `SKILL.md`, steps 1 and 2; `workspace.html` |
| 9. "Tinted" with `fidelity` comes out gray | Text | `dials.md`, `surfaces` |
| 10. The heading face has no width | Text | `typography.md`: the width goes in the `@font-face` |
| 11. "Hand-rolled" warnings on marks of a drawing | Open: a warning, not an error | |
| 12. The checker takes minutes and is silent | Text | `checker.md`: how long, and `--static` meanwhile |
| 13. "About three dials" against what a dense tool needs | Text | `dials.md`: density and energy don't count |
| Its own: single letters as shortcuts | Text | `app-rules.md` |

## Tidewater (a pottery's site)

| Stumble | Now | Where the skill says it |
|---|---|---|
| 1. One seed for light and dark | Code (0148, a character) and **Fixed**: the script that writes one could not run from the skill | `sites.md`, "A dark mode with its own accent"; `characters.md` |
| 2. No picture from edge to edge | Code (0148) | `sites.md`, "One big picture" |
| 3. The largest title is 57px | Code (0148) | the same: `.s4-cover-title` |
| 4. No gradients, also for a picture that melts into the page | Text: the soft edge is in the file | `sites.md`, Pictures |
| 5. No motion for decoration | Stays; the builder said it helped | |
| 6. The whole picture changing with the mode lasts 90 ms | Open: motion, not the skill | |
| 7. Artwork doesn't change with the mode | Text: unless the change is the content | `sites.md` |
| 8. One accent band | Stays; it held | |
| 9. Night in a story is an inset slab | Code (0148, `data-edge`) | `sites.md`, "A long story" |
| `sites.md` assumes software; nothing for a shop or a story | Text | `sites.md`, rewritten |
| A false warning about the selection color | Code (0144) | |
| Units flagged by the Title Case check | Code (0144) | `SKILL.md`, rule 8 |
| Two files gave two weights for the site bundle | **Fixed**: the build writes one table | `setup.md`, "What they weigh" |
| A face set on a region of prose does nothing | Text | `sites.md`, "A long story" |
| The blog template is called Tidewater too | Open: chance | |
| How to read the mode on screen | Text | `patterns.md`, Theming API |
| Font errors when opened from the disk | Text | `sites.md`, Files |
| Lines with one or two short words at the end | Open | |
| Three files decide a heading's face | Text | `SKILL.md`, step 3, then `dials.md` |
| `figure` margins | Code (0141) | |
| "Nothing in the skill encouraged me" | Text | `SKILL.md`, step 3; `sites.md`, "Art direction" |

## The reviews, where they touch the skill

| Finding | Now | Where |
|---|---|---|
| English only | Code (0150) | `languages.md`, asked in step 1 |
| AI apps get a bubble and a composer | Code (0149) | `assistant.html`; new eval `assistant-in-a-tool` |
| Charts state things that are not true | Code (0140) | `SKILL.md`, step 4: missing is `null` |
| Frameworks, server pages, strict security | Code (0151) | `frameworks.md`, asked in step 1 |
| Words arrive late | Code (0145) | `app-rules.md`, "Words at once" |
| Laws that are really defaults | Text | `sites.md` |
| "Four very different dial sets still produce the same page" | Text: the idea, what comes first and one memorable thing come before the dials | `SKILL.md`, step 3 |
| The chat template said that it covers AI assistants | **Fixed** | |
| Templates look alike | **Fixed** where two did for no reason (below) | |

Counted: 44 rows. 19 solved in the code before this round, 16 in the words here (one of them, the clock, only gone round), 4 mended
here, 4 open, 2 rules that stay. (One row is both code and mended.)

## Found on the way

- **The skill's `characters.mjs` could not run without the repo.** It reads the tokens, which the skill didn't ship. Every session that followed
  `characters.md` would have stopped there. The tokens are shipped, and `test:static` runs the script from a copy of the skill on both examples in the text.
- **Two templates set a gray temperature** (Sorrel warm, Perigee cool) while `dials.md` says no template does and only the person asks for one. The build refuses it now.

## Which templates were lookalikes

Read from their markup, first view and brand settings:

| | Why alike | Now |
|---|---|---|
| Tally (dashboard) and Linnea (data table) | both deep green, firm corners, a serif for headings, calm, a rail, and big figures with a small chart on top | Linnea is monochrome and in Inter; the rows come first under one line of figures, and the decade strip moved to Insights. The serif stays on the printed specimen label |
| Larkline (settings) and Puck (onboarding) | both tinted brown | left: nothing in their layout, type or task is alike |
| Relay, Moorings, Slugline | a rail with a list and a pane | left: a queue, a month and a page each lead with their own thing, and that is the shape of the work |
| Tally's site and Sprig (landing) | both a green product page | left: one is told by the app's screens with the scene pack, one by a drawn product |

No new template. A shop needs product photographs, which can't be made up; `sites.md` has "A shop" in words. With pictures from the owner it would be worth one.

# The second pair of builds: from the new skill

Two sessions with only this round's skill and no browser: a bike shop's tool and an observatory's site ("Moondown"). Looked at in a browser afterwards, both came out
excellent. What was unclear, wrong or missing in their logs, and what became of it. **Fixed** and **Text** as above, **Stays** with its reason.

## The bike shop (a tool on one screen)

| Stumble | Now | Where |
|---|---|---|
| 1. 97 KB of `components.md` for the markup of 25 parts | **Fixed**: a sheet the build writes, every component once, 39 KB | `references/markup.md`; `SKILL.md`, step 1 |
| 2. A form in a panel has no recipe, and the template closes before it checks | **Fixed**: `s4-submit` and `S4.sheet.close` did work that way (tried in the three templates that have such a panel, now changed); the checker warns | `components.md`, Floating Panels; `app-rules.md`, the example |
| 3. "Look" has nothing for a session with no browser | **Fixed**: the static half reads what scripts write; Text: seven checks by reading and computing | `written.mjs`; `checker.md`, "Looking with no browser" |
| 4. Setting a date from a script | Text: the field follows its input by itself, `refresh` is only for older code. `S4.datePicker` is typed | `components.md`, Date Picker |
| 5. `undo` and `redo` of the snackbar only in `orion.d.ts` | Text, and `SKILL.md` names `orion.d.ts` as the full list | `components.md`, Snackbar |
| 6. No red, black, white or silver for bikes | Text: the thing's own colors as `--_` properties, both modes, a hairline. The checker accepted that all along | `patterns.md`, "A drawing of your own" |
| 7. Which template for one screen | Text; and that a shell with no navigation is fine | `SKILL.md`, step 2 |
| 8. A row that opens and acts | Text: the rule was about controls inside each other, which the kanban card never had | `app-rules.md`, Actions; List |
| 9. No base for a piece people press; a card is a container | Text: `button.s4-card` with a class of the app | `app-rules.md`; Card |
| 10. Does a FAB count as the filled action | Text: only in `primary`, which is what the checker counts | `SKILL.md`, rule 4; FAB |
| 11. A combobox over rows the page has waits 220 ms | Text: a `<template>`, also when a script writes the field | Combobox |
| 12. Little to turn for "make it feel like my shop" | **Stays**: a tool is told by its one drawn piece and its words, and that is what the owner saw first in this build. A character on a tool would be in the way all day | |
| 13. `data-width` on a page aligns the bar only | **Fixed** | `layout.css` |
| 14. The FAB covers the last row | Text: the line that makes room. By itself it would add room under every view that has one | FAB |
| 15. Field 48 or 56; the FAB's elevation; buttons in a theme control; `packs.mjs` exits 1 | **Fixed** in the words of each (56 is the search field) | Text Field, FAB, `patterns.md`, `checker.md` |
| `migrations/3.0.0.json` ships with 2.3.0 | **Stays**: the entries of a version are written while it is built, and the upgrade script needs them the day it is out | |
| Chart colors and categories carry other names | **Stays**: a chart's third color and a category's third color may change apart; both are used by number | |

## Moondown (a site)

| Stumble | Now | Where |
|---|---|---|
| 1. No way to look: layout, contrast, fit | as 3 above; how wide words get, and a line that computes a contrast | `checker.md` |
| 2. "Not like every other website": a character or not | Text: an idea on plain Orion; a character when they describe a look or the place sets the mood. This one did both rightly | `sites.md`, "Which site is it" |
| 3. The big title needs a container nobody mentions | Text: `.s4-cover-head` works without a cover; **Fixed**: a title with nothing to fill fails the checker | `sites.md`, "One big picture"; Scene |
| 4. A picker over a drawing: rules in four places | Text: one place, with its markup, keys and pointer | `patterns.md`, "A drawing of your own" |
| 5. A ramp from light to dark in both modes; `light-dark()` | Text | the same |
| 6. A dark band loses a character's accent | It doesn't: the file writes the character's dark side for `data-theme="dark"` inside the page too, at its end, which is hard to see in a file of long lines. Text says so. **Fixed** beside it: with the system set to more contrast such a part kept the standard colors | `characters.md`; `characters.mjs` |
| 7. The booking page says "Booked" with nothing behind it | **Fixed**: it writes an email and says who acts next. Text for any page with no server | `restaurant-visit.html`; `sites.md`, "A form with no server behind it" |
| 8. No date field in the site bundle | Text: the dates that exist, a plain field, or a page on the core; in that order. The bundle stays as it is: a calendar is 31 KB for one field | the same |
| `SKILL.md` names one file for a website | Text | `SKILL.md`, step 1 |
| `workshop`: round corners in its file, soft in the table | **Fixed**: round | `components/characters/README.md` |
| Nothing says to read the four characters' files | Text | `characters.md` |
| Titles like `field`, own accents, no typeface | Text | `characters.md` |
| "No gradients" stands in the middle of a paragraph | Text: a rule of its own | `sites.md`, "The rules of a site page" |
| `orion.json` records no character | **Fixed**, and the upgrade writes the file again from its `.json` | `upgrade.mjs` |
| `packs.mjs` says "the brand file" and never the scene pack | **Fixed** | `packs.mjs` |
| Which icons a site may use | Text: every name in `icons.md`; what the small file lacks is fetched once | `sites.md`, Files |
| `.s4-visually-hidden` had to be guessed | Text: in the sheet's first lines, with the layout helpers | `markup.md` |
| The header's action on the page it leads to | Text: leave it out | `sites.md` |
| `m3color.js` copied for nothing | **Stays**: the table says when it is fetched; a site with a character never does | `setup.md` |
| The static checker missed a wrong Title Case label | **Stays**: whether words are a label shows only when the page is drawn | |

Tried without a browser: the three panels and the entries of the sheet, in a DOM library that was on the machine. In CI, in Chromium: `test:regress` does both, at 390 and 1280.
