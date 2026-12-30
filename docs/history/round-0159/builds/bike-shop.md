# Log: bike shop app, built from the Orion skill alone

Read: about 280 KB of the skill (SKILL, app-rules, setup, dials, writing, icons and checker whole: 116 KB; kanban.html 22 KB;
more than half of patterns.md, 20 KB; about 25 sections of components.md, 97 KB; about 25 KB of greps in tokens.md, motion.md,
orion.d.ts, orion.js and orion.css). The app's own code is 58 KB. That ratio is the main complaint.

Most costly first.

1. **No list of "what a normal screen needs".** components.md is 397 KB and "search for the class" only works when you know the
   class. I read 25 sections, each with Do/Don't, tokens and decision history I could not use. A 10 KB sheet with only the markup of
   the 25 commonest parts would have replaced most of that 97 KB.
2. **A form in a floating panel that must validate has no recipe.** Docs and the only template with one (data-table.html) put
   `data-close="save"` on the Save button with loose fields and no `.s4-form`, so the panel shuts before anything is checked. Yet
   app-rules sends every "quick add" to a panel and rule 7 wants `.s4-form`. I invented: form around `.s4-sheet-content` +
   `.s4-sheet-actions`, submit button without `data-close`, close from `s4-submit`. Nothing says that is right.
3. **"Look" (step 5) has no half that works without a browser.** The checker's static half passed first time, so it said nothing
   about how the page looks. It read my scripts for packs but not the class names, icons or labels they write; nearly all of this
   app's markup is written by script. The skill does say so. I drew the bikes with a script of my own to see them, nothing else.
4. **Setting a date field from script is undocumented.** `S4.datePicker.refresh(input)` exists only in a source comment. Date Picker
   says "As on any date input", which reads as "just set .value"; a select, next door, does redraw by itself.
5. **`S4.snackbar({ undo, redo })` is only in orion.d.ts.** The docs show `action: 'Undo', onAction`, which leaves redo dead
   although the Undo section promises mod+Shift+Z. SKILL.md never says orion.d.ts is the best short API reference. It is.
6. **Real things have colors the categories lack.** "Artwork of real objects" may use fixed roles or `--s4-category-1..6`: blue,
   orange, green, amber, pink, deep green. No red, black, white or silver, the commonest bike paints. I named one choice "Red or
   Pink" and drew black as `on-surface`, which turns white in dark mode. The same tokens carry other names as chart colors (3 is "aqua", 5 "magenta").
7. **Which template for one screen?** Kanban fits "things moving through stages", dashboard fits "how are things today", and neither
   is a one-screen tool. I took kanban's behaviour, tool.html's shell, and my own layout. Whether a `.s4-view` and `.s4-subpage` work
   with no navigation at all is not stated (they do).
8. **One row with an action and an opener.** List says never two controls in one row; a work queue needs exactly that ("open the
   ticket" and "Start"). The kanban template quietly solves it with its own card and a bare unstyled button, which app-rules forbids
   ("your own button with its own hover and focus"). I copied the template.
9. **A clickable app piece has no sanctioned base.** To get the state layer and focus ring for a hanging bike I used `.s4-card` and removed its fill,
   close to "never restyle". Also a card is a container, so `@container` rules on what is inside it silently measure the card. I hit that.
10. **The one filled action is unclear with a FAB.** Rule 4 wants one filled action, "the next act on the work"; app-rules calls the
    FAB the dominant action; the FAB's default is `primary-container`. Do both count? I kept only the FAB filled on the shop floor.
11. **Combobox with rows already in the page** must go through the async source: 220 ms and "Searching…" for a dozen customers. The palette has `wait: 0`; the combobox does not.
12. **"Make it feel like my shop" has little to turn.** Characters are barred for tools, `gray` is barred, display faces fall back to plain sans
    on Android and Linux. What is left is corners and one drawn piece. The drawing did the job, but a tool's owner gets less than a restaurant's site.
13. **`data-width` on `.s4-subpage`** aligns the top bar but does not narrow the page; docs list only content and view. I followed kanban's own max-width.
14. **FAB covers the last row.** The shell says nothing needs bottom padding; true for a nav bar, not for a pinned FAB. I added the padding.
15. **Small things.** Text field docs say 48 tall and the token says 56. FAB docs speak of elevation in a system with no shadows. The Buttons in a
    theme control are `.s4-button`, not `.s4-segment`, shown only in patterns.md. packs.mjs exits 1 on "missing packs", which reads as a crash.
    `migrations/3.0.0.json` ships while the version is 2.3.0.

What helped most

- SKILL.md step 3 (idea, what comes first, one memorable thing, what stays quiet) gave the app its hooks.
- "Undo", `S4.snackbar`, `.s4-subpage` and `S4.pages`: undo, deep links, Back and focus nearly free.
- writing.md: every empty state and error could be written straight from its tables.
- `packs.mjs`, which found both packs including one used only from script, and `upgrade.mjs --init`.
- "No hex, no raw duration, own prefix": easy to obey, and the lint proves it.

How it was tested: the checker's static half (0 errors, 0 warnings, exit 3), and the real Orion files run with the app in jsdom, an existing copy on this
machine: 24 steps pass (finish, start, swap, part, pick up, undo, redo, find, take in, validation, ticket, rename, clear). Not checked: how it looks.
