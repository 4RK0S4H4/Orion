# 0152: The skill follows the work (2026-12-30)

**Status:** Accepted (round 159). Refines 0117 (how the skill is laid out) and 0148 (what `sites.md` says first); small component changes (12, 15, 16).

Two capable sessions built from the 2.3.0 skill alone and three reviewers judged the system. The builders came out well where they left the skill's path:
"Nothing in the skill encouraged them." The list of what they stumbled on, and what became of each, is in
[`../history/round-0159/stumbles.md`](../history/round-0159/stumbles.md).

## What holds from here

1. **`SKILL.md` is the way a session works, not a list of Orion's parts:** what is being made (a tool, a desktop app, a phone app, a site, a change to an app,
   an upgrade), what to read for that and no more, the closest template and what comes first in it, making it its own, build, look, check,
   hand over. The ten rules and the index come after. About 180 lines at most. Tools stand first.
2. **Making it its own comes before the markup.** Seven questions: the idea, what comes first, one memorable thing, accent and type, density, what the
   pictures are, what stays quiet. The dials come after them, since a set of dials never made two pages different by itself.
3. **Look before you check.** A page can pass every check and be dull. Looking has its own questions and sends the builder back to the idea, not to more decoration.
4. **Pictures on a site are honest.** The person's photographs, real screens, a drawing, a render, or type alone. Never made up: reviews,
   ratings, customers, logos, press, numbers, portraits, a photograph of a place that isn't it. What is made up elsewhere is said when handing over.
5. **What the build can know, the build writes.** Counts, names and now what each file weighs (`setup.md`, "What they weigh"). The build fails
   when another hand-written reference says a weight.
6. **The skill's scripts run where only the skill is.** `test:static` copies the skill alone and writes the examples of `characters.md` with it. The script
   for a character needed a file that only the repo had, so the written way to a brand's own look had never worked in an app.
7. **Templates differ by what the job needs:** what comes first, layout, density, type. Not by color. Two that share all of these are one template, or one of them is wrong. No template picks a warm or a cool gray; the build refuses it.
8. **Two accents, one for each mode, are a character file** with two seeds and nothing else. `brand.mjs` keeps to one seed.
9. **One short sheet for the markup.** The next session read 97 KB of `components.md` for markup that fits on ten. `references/markup.md` has each component once. It is written
   next to the component, at the end of its README, and the build proves its names, so it can't drift. `components.md` stays for the whole story.
10. **No browser is a way of working, not an exception.** The two sessions that tried this skill had none. The static half reads what is certain and stays silent on the rest; the look is done by reading and computing, and the hand-over says that nobody has seen the page.
11. **The template is the rule.** Three templates closed a panel before its form was checked and one said "Booked" with nothing behind it; both sessions copied or had to undo that. What a template does, the text must be able to say.

## After an independent review

12. **The smallest markup survives being used.** The sheet left out the title's group, and Back lay on the title at every width. Now the sheet's shell is opened with a page and a detail in it at 390 and 700, the component is safe without the group, and the page checker fails a control on a title. An example is tested as people will use it, not as it stands.
13. **An upgrade says what it ships.** `main` runs ahead of its number, and that number decided which steps an app got: none. The files decide now (each release keeps its SHA-1 list). An app on unreleased code says so in `orion.json`, with the steps done, and goes to the release without doing one twice. The number in `package.json` stays the last release until there is a new one.
14. **A script that touches an app treats it as someone's work:** only its own files, never through a link, never a file it can't read back exactly, all of it or nothing. And a script that could not do its job says so and exits with an error.
15. **The most ordinary tool has a recipe:** rows to go through, the open one beside them. What it took by hand is in the parts: `tr[data-split-open]`, the mark on the open row, the focus that goes along on a phone. A pane while the detail is short and people go row after row; a page when it has parts of its own; in place for three more lines.
16. **One way back at a time, and plain HTML is enough.** The pane's own Back steps aside where the top bar shows one for that detail (0093 meant this, and `.s4-row` won over it), and stays where none does. A bare `<div>` in a description list is a row: HTML allows no other group there, so it can mean nothing else.

## Considered and left

- **Reading other encodings.** The script could guess Latin-1 and write it back. A wrong guess destroys words in silence; a file named in the report doesn't.
- **A split that opens the first row by itself.** Only the app knows which row matters.
- **A panel that checks its form by itself** (`data-close` on a submit button). It would change what the attribute does in markup that has it, for one line less in an app.
- **A search of its own in the combobox for data the page has.** Its `<template>` does that already, also when a script writes the field.
- **Red, black and silver as categories.** Categories tell kinds apart and are proven beside each other; a thing's own color is data. Orion says how to write it, not which.
- **A shop template.** A shop is its product photographs, and inventing them is what rule 4 forbids. `sites.md` says how to build one.
- **A second seed in `S4.theme` and `brand.mjs`.** A tool has no use for it, and a site has the character file, which is proven.
- **A mark for "this part is live"** that the page checker leaves alone. Worth having; the checker's motion proofs would need their own known-bad pages for it. Until then
  the page holds its clock while it is checked.
