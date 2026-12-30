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
