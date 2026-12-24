# Switchyard: build log

A rail dispatcher's desk, built from the packaged Orion skill alone (2.3.0). Dates and trains are invented.

## The idea

The wall and the desk. Control rooms were painted a pale sea green because people looked at them for ten hours. So the
one painted surface is the wall with the line on it; the desk under it is quiet. Nothing takes another color until a
train needs somebody: amber is late, red is a conflict, and only the conflict being worked on is loud.

Files: `index.html`, `app.css`, `app.js`, `sim.js` (the railway: 398 services, conflicts, ways out), `brand.css` (made
by `brand.mjs`), `martian-mono.woff2` (own face for headcodes and clock), `orion.*` and icons (copied, unchanged),
`measure.cjs` (the key press measurement), `shots/`.

## Key press to paint

398 services loaded, trains moving, all panes on screen. Time from the key event to the first task after the next frame
is painted. Headless Chromium, software rendering, 4 cores, so a frame costs more than on a real desk. Milliseconds.

| 1280 x 800 | p50 | p95 | worst |
|---|---|---|---|
| Left and Right, 120 keys | 14 | 22 | 29 |
| Up and Down, one at a time, 60 keys | 32 | 46 | 77 |
| Up and Down held, about 30 a second, 300 keys | 38 | 54 | 79 |
| Page Up and Page Down, 60 keys | 41 | 56 | 73 |
| Alt with Up or Down (a minute more or less), 60 edits | 32 | 52 | 58 |
| `+ 1 Enter`, every key, 180 keys | 37 | 67 | 93 |
| Enter alone (commit, check, move down) | 45 | 62 | 67 |

At 1600 x 1000 (an earlier run, more rows and the train graph): Left and Right 14 / 23, Up and Down one at a time
30 / 38, held 43 / 66, Enter 39 / 72. Runs vary by about 10 ms.

With the processor slowed four times: Left and Right 42 / 51, but Up and Down 142 / 210 and Enter 342 / 552. That is
not good enough for an old desk machine, and about a third of it is item 1 below.

What was done for it: the cell paints first and the conflicts, wall, inspector and log follow in the next frame; one
scroll, one focus and one style pass per key; words change inside their text node.

## What fought, and what was missing (most useful first)

1. **Two rules in Orion's table make every key press restyle the whole grid.** `orion.data.css`:
   `.s4-table tbody tr:has(+ tr.s4-table-detail) > :is(td, th)` and
   `.s4-table tbody tr:has(> [data-check] input:checked) :is(td, th)[data-label]::before`. With them, changing
   `aria-selected`, `tabindex` or focus on one row costs 9 to 11 ms on a 22 by 14 grid, and so does
   `el.textContent = x` **anywhere on the page**, a clock in the status bar included. Turn each `:has` rule on alone and only these two do it.
   Without them the same steps cost 1 to 3 ms, held arrows go from 38 to 29 ms, and single presses on the slowed
   processor from 142 to 88. This table has no details and no checkboxes. Expected: the script sets an attribute on the
   row. Not patched (the skill says not to); worked round by writing text through `firstChild.data`.
2. **`S4.table` cannot be edited like a timetable.** Up and Down go to the row and lose the column. `data-edit` makes
   every cell a real input, knows text and number only, has no hook for a parser or a refusal, and shows a snackbar for
   each edit with no way out. A one-digit commit is impossible. The cell cursor, typing, `+3`, Enter to the next train,
   Alt with arrows and the entry line are all this app's (about 150 lines), over the table's rows and scroll.
3. **The table's instance methods are not documented.** `rendered`, `items`, `reveal`, `roving`, `pick`, `find`,
   `current` and the `row` option were found by reading `orion.js`. The skill says use `S4.table` over 50 rows, so the
   hook for "my own thing on top" is the first thing a serious app needs.
4. **The palette's lit row hides its own shortcut.** In dark, `.s4-kbd` on the selected option keeps pale ink on the
   pale fill: rgb(222 232 224) on rgb(247 250 246), about 1.2 to 1. The page checker does not open the palette, so it
   does not see it. Worked round in `app.css`.
5. **The checker cannot pass a page where time passes.** Its only errors here are "mid-motion" ones: the clock's seconds
   changed and the trains moved while a menu opened. The count moves between 5 and 8 from run to run. The same page with the clock stopped passes with none. There is no
   way to say "this part is live" except `role="log"` or a live region, which would be a lie to a screen reader.
6. **Density is a wall.** `scale: compact` still gives a 40px row, 16px cell sides and a 64px least column. Fourteen
   columns and ten rows do not fit beside anything at 1280. SKILL.md: "Never restyle a component to make it smaller". app-rules.md
   allows targets "drawn 18px or more and 24px apart", for seats and keys. I read that as covering cells and set the
   row token to 28 on the wrap. A `data-density="dense"` for data grids would make this a dial, not a reading.
7. **Column widths.** `S4.tableColumns().width()` raises a column to 64, so a 36px time wastes a third of the
   window. I set `cols[].width` and called `layout()`: again not documented.
8. **No pattern for a room of panes.** The desktop template is a list and a page. Nothing says how several panes share
   one window on a desk and become one at a time on a phone; `data-view` hides everywhere. `setup.md` says "A one-screen
   tool drops both navs", yet on a phone these panes need the nav bar. The switching, its Back and the tall standing
   line are this app's.
9. **"Tinted" quietly is not.** `brand.mjs --variant fidelity --surfaces tinted` writes plain gray surfaces with no
   word about it; only `auto` and `tonal` tint. Tinted in dark is nearly black. To have one painted panel I had to use
   `secondary-container` as a surface, which no reference suggests or forbids.
10. **The heading face has no width.** Martian Mono only fits a 56px column at 75% width. `display` takes a family and a
    weight; `font-stretch` has to be repeated in the app's own CSS wherever a headcode is drawn.
11. **Hand-rolled warnings.** The checker warns about the train marks, the conflict headers and the In Front and Behind
    rows. Marks on a drawing are no Orion component. The other two could be an accordion and a list; both are 48px and
    more tall and would have halved what the pane shows.
12. **The checker took about four minutes on this page** and says nothing until the end.
13. `dials.md` says to choose "about three" dials. A dense tool uses more: scale, corners, surfaces, heading face, buttons, energy.

## Where a rule made it worse

- 40px rows (6), if taken at the letter: seven trains on screen instead of ten.
- `Title Case` on "CWR A" and "CWR D": a dispatcher writes them small. Harmless.
- One filled action was the opposite: the recommended way out of the open conflict is the only filled button, and the
  screen is better for it.

## What was a pleasure

- `S4.commands`: one list gave the menu bar, shortcuts, the disabled states, the palette and every train by name in it.
- Color roles. Light and dark came from one seed; the contrast errors were my own mixes, and the checker found them.
- `S4.table`'s rows, sorting, search and pinned column held up under a cursor it knows nothing about.
- Undo in the snackbar, `S4.util.copy` for the handover note, states for "Clear for an Hour" and "No Trains Match".
- The page checker's messages name the element, the number and the rule.

## How much had to be read

In full: SKILL.md, app-rules, dials, setup, patterns, checker (about 1,300 lines). About 900 of the 5,337 lines of
components.md, parts of typography, icons, writing, spacing and shape, and about 1,000 lines of `orion.js`, only because of 2, 3 and 7.

## Not done, or not sure

- Single letters (C, T, N, H, L) are shortcuts and cannot be turned off or changed (WCAG 2.1.4 asks for that).
- No screen reader was tried. Safari and Firefox were not tried.
- Editing in the grid is for a keyboard; on a phone a tap opens the train, with Hold and Platform.

## Verdict

Yes, I would choose Orion for this, for everything around the grid, and I would write the grid myself. The commands,
menus, palette, color, states, phone frame and the checker are weeks of work that came right the first day and left the
page free to look like a signal box and not like Orion. But the grid is where a dispatcher lives for ten hours, and there
Orion gave me rows and scrolling and then stood in the way: its keys, its editing, its density and its speed all had to be gone round.
Fix items 1, 2 and 6 and it is yes without the "but".
