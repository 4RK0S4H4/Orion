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
9. **A speed claim is timed inside a real app** before it counts, never on the made-up one alone.

## Inside a real app
Orion 2.2.1 against this round, the app unchanged, one click on a row, processor slowed 4 times, runs taken in turns on a shared
machine, 30 of each: median (middle half).

@@AP@@

What is left in that app is mostly its own rules: two that look through the whole shell for the view that shows, one that looks
for a filling page, and one on every table cell.

## What an app must know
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
