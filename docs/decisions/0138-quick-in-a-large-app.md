# 0138: Quick in a large app (2026-12-25)

**Status:** the owner's focus for 3.0 ("desktop apps are very laggy and buggy, make this a focus", 2026-12-24). Built in round
148. Extends [0126](0126-slides-that-never-lay-out.md) (a tap restyles what it changed) from light templates to a grown app.

## Why
In a real app of about 8,600 elements one click on a row styled about 1,700 elements again, in about 30 passes
(`docs/history/round-0148/desktop-speed.md`). Glass and motion were tested and are not the cause. Four things were:

1. **`:has()` rules on large containers.** `.s4-app:has(…) .s4-content` makes the browser look at everything inside the shell
   whenever anything inside it changes. So did the rail, lists and table rows.
2. **A color that animated on `<html>`** (the scrollbar's fade, round 142): the page's text selection color hangs on the same
   element, so every frame of it styled the whole page (GitHub #54).
3. **Tables that drew at once and read sizes back.** Four calls made together drew four times, and each draw measured the rows
   it had just written (GitHub #55, #56).
4. **One `:has()` rule woke all the others.** Chromium keeps a single list of what any `x:has(…) y` rule ends in. An app that
   writes one `.s4-app:has(…) .thing` of its own puts the whole shell under that list, and from then on every change in the
   app styles every element any of Orion's rules ended in: every icon, list row, chip, button and table cell. The first build of
   this round fixed Orion's large containers only: a page with no rule of its own got quick, and a real app, which had seven,
   did not (2,654 elements a click). Taking an app's rules out after the page has drawn does not undo it, which hid the cause.

## Rules
1. **A `:has()` is the last part of its rule, on any container.** The container says what it is in a property
   (`.s4-app:has(> .s4-nav-rail) { --_side: 0px; }`) and the part inside reads it. What only one part needs is handed to that
   part: the others say `initial`. Never as a registered property that does not inherit: Safari keeps the old value in the part
   that asks for it with `inherit`. A state a script knows is an attribute the script sets.
   A control's box follows its input, so the input's state reaches it as a sibling: `.s4-checkbox > input:checked ~
   .s4-checkbox-box`. Left alone: parts a page holds few of (a `legend`, today in a month, a slider's handle; the list is `FEW` in
   `check-motion.mjs`). `check:motion` refuses any other form (`tests/fixtures/bad-has-container.html`, `bad-has-part.html`), and this
   holds with no script on the page.
2. **Nothing animates a property on `<html>` or `<body>`.**
3. **Table changes made together are drawn once.** `setRows`, `filter`, `search`, `sort` and `group` draw at the end of the
   current task. `t.now()` draws at once; `t.view` and the table's other readings are right straight after a call, because they
   draw first when something waits. The same grouping again draws nothing.
4. **Read, then write, once a frame.** `S4.util.measure(look)`: `look` reads and returns the function that writes; every look of a
   frame runs before any write. A table never measures the rows it has just written.
5. **An app's own words win.** Text an app writes while `S4.transition.swap` or `roll` runs is kept.
6. **Counted, not timed.** `npm run test:desktop` opens a made-up app of 8,300 elements and counts, for 15 everyday actions,
   elements styled again, style passes and forced layouts. The counts depend little on the machine and are the budgets, at
   about 1.5 times what this round measured. The app carries three `:has()` rules of its own on the shell, as real apps do;
   without them it hid the fourth cause. The same page with the old kind of rule (`?bad`) must go over.
7. **The focus is marked once, on the control, and no `:has()` reads the mark.** `data-s4-focused` (the ring's fade) is written when the
   task is done, on the focused element and what it is in, up to three deep. Written at each focus move and read by a `:has()`, it cost
   two more restyles on every mouse press and made a screen change and the palette slower in a real app, not faster.
8. **The shell names the view that shows:** `.s4-app[data-current="today"]`, set by `app.js` when the app starts and at every change,
   for an app's own rules by view. It stays while a page is open over the view (the shell then also has `data-sub`). Written in the
   markup too, it holds before the script. The page checker warns about the slow form and names this one; the upgrade lists it.
9. **Only what scrolls fades the scrollbar's paint.** Every element carried that transition (0134), so when a palette opened under the
   pointer a dozen layers nobody sees through each restyled on every frame, and every element cost more in the pass a modal makes
   over the page. `app.js` marks what scrolls once (`data-s4-scroller`, `<body>` for the page), found under the pointer when the browser
   is idle, and the transition hangs from that. The first time the pointer comes to a scroller, and without the script, the pill is
   there at once; after that it fades as before.
10. **A speed claim is timed inside a real app** before it counts, never on the made-up one alone.

## Inside a real app
One app of about 8,600 elements, processor slowed 4 times, builds taken in turns on a shared machine, 40 of each: median (middle
half), in ms.

| | | Orion 2.2.1 | Round 148's first build | Round 148 | The same, with the app's three rules written as rules 1 and 8 say |
|---|---|---|---|---|---|
| Open a row | to the first paint | 208 (200 to 232) | 240 (216 to 256) | 184 (160 to 208) | 152 (136 to 160) |
| | style work | 434 (399 to 485) | 443 (410 to 494) | 316 (289 to 348) | 203 (187 to 223) |
| Another screen | to the first paint | 128 (112 to 144) | 168 (144 to 184) | 120 (112 to 128) | 112 (104 to 128) |
| | style work | 383 (314 to 442) | 388 (279 to 428) | 262 (231 to 301) | 178 (148 to 205) |
| Open the palette | to the first paint | 192 (176 to 216) | 216 (200 to 240) | 200 (176 to 224) | 200 (168 to 240) |
| | style work | 137 (122 to 159) | 170 (150 to 196) | 146 (133 to 171) | 148 (120 to 193) |

Elements styled again: a row 2,622, now 1,033; another screen 2,191, now 1,083. A row click takes a few more style passes than before
(37, not 33): the same 18 a script asks for, and 19 frames of motion, not 16, because the frames are cheap enough to be drawn.

**The palette, corrected.** This record first said that the palette opened no slower and that half of its time was the app's own list of
commands. Both were wrong. The list is about 250 elements; the big pass is the browser's own, over the whole page each time a modal
opens (1,239 elements in 2.2.1, 1,065 now). And with the pointer over the page the opening did cost more: rule 9's fades. Timed again
with that fixed, the pointer over the page, 10 first and 30 later openings of each, on a busy machine, median (middle half) in ms:

| Open the palette | | Orion 2.2.1 | Before rule 9 | Now |
|---|---|---|---|---|
| The first time | to the first paint | 368 (328 to 432) | 400 (328 to 448) | 320 (296 to 376) |
| | style work | 265 (219 to 306) | 318 (276 to 355) | 216 (195 to 252) |
| Later | to the first paint | 224 (208 to 248) | 264 (208 to 312) | 232 (192 to 256) |
| | style work | 146 (126 to 165) | 215 (185 to 258) | 162 (126 to 177) |

The first opening styles 1,567 elements again, not 2,303; a later one 1,249, not 1,373.

What is left in that app is mostly its own rules: two that look through the whole shell for the view that shows, one that looks
for a filling page, and one on every table cell.

## Second part: it comes and goes cleanly

Orion set a page up by looking through everything each time something was added, wrote a mark on each element it had seen, and never let
go of one. A framework that owns the page's nodes met three faults: React threw when a table it drew had been wrapped, words and values
it changed stayed old, and every screen left behind what it had held. The rules, each with a proof in `npm run test:lifecycle`:

10. **What the page wrote stays where it is.** No parent is added around it. Orion used to add four: the scrolling wrap of a table, a
    tab's label, the row of a slider's label and value, and a tag input's row. They are written in the markup now, `wraps.mjs` writes
    them into a page, and the upgrade runs it. A bare table still draws; it doesn't scroll sideways and the console says why.
11. **One pass per batch.** `S4.register(name, selector, init)`: what was added is searched once for every component together, each init
    runs once for its element, then everything they asked to measure is read, then written.
12. **What reaches outside an element ends with it.** `S4.util.live(el, fn(signal))`; `S4.destroy(el)` by hand.
13. **What Orion remembers is beside the page, not in it**, so a copy, a cached page or a server's page is set up like any other. What
    it draws carries `data-s4-own` and is drawn afresh in a copy.
14. **The app's words and values win.** A cross-fade or a roll never writes over text set meanwhile; controls hear `.value`,
    `.checked`, `form.reset()`, `data-icon` and a late `data-tooltip`.
15. **A framework can start it**: `<html data-s4-start="manual">` and `S4.start()`, for a page a server wrote.

| One screen of 447 elements, put in and taken out | Before | Now |
|---|---|---|
| Setting it up (median of 50, on a busy machine) | 207 to 215 ms | 46 to 49 ms |
| Left behind each time | 651 nodes, 74 listeners, 18 KB | nothing |

The older `S4.register(name, init(scope))` still works, for an app's own parts.

## What an app must know
- Markup that a script or a component makes writes the four wrappers itself (rule 10). The upgrade writes them in HTML files and lists
  the scripts.
- Table rows read from the page itself (`table.rows`, `querySelector`) right after `setRows`, `filter`, `search`, `sort` or `group`
  are the old ones until the task ends: call `t.now()` first. The upgrade lists the places it finds.
- `group()` with the grouping already set no longer opens the groups a person folded.
- An app's own `.s4-app:has(…) .thing` costs the most of anything left: write it with `data-current`, or set a property on the
  container. The first look inside matters too: `:has(> .x)` looks at the children, `:has(.x)` walks the whole app at every change.
- A checkbox's, radio's or switch's input comes before its box, ring or track, as every example has always shown. The upgrade lists
  markup with the box first.

## Considered and not done
- An attribute set by script for each of these: it is wrong until the script runs, and an app with no script would look
  different. A property set by the container is right from the first picture.
- Fewer elements, or `content-visibility` on every row: apps decide what they draw, and it hides text from the browser's search
  in some engines. `S4.table` already draws only what is on screen.
