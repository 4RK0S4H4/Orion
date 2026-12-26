# 0146: The working table (2026-12-26)

**Status:** Accepted (round 157, part one: the table, undo, the palette and the view that fills the window; split panes and saved arrangements are part two)

Version 3.0 is for desktop apps people work in all day. The work there is mostly a table: change a figure, go to the next, paste a
column from a spreadsheet, take it back. This decision says how Orion does that. Everything is an opt-in on the same table: markup that does
not ask behaves as before, and `tests/working-table.mjs` runs sort, filter, select, edit, copy, group and virtual rows with every opt-in on.

## Cells (`data-cells`, the cells pack)

- **One cell is current.** Arrows move it, Shift with them (or a drag, or Shift+click) picks a block, Tab leaves the table. The table is one stop
  for the header and one for the body, as before (0065).
- **Typing edits.** A key, Enter, F2 or a double-click starts; a tap on a touch screen. Enter saves and moves down, Tab to the next cell that
  edits, Escape puts it back. This is the person's own key, so it is not an exception to 0049.
- **What was typed is never lost.** `options.parse` turns it into a value or refuses it with words. The words and the text stay on that cell,
  also after leaving it, until it is right or Escape. `t.refuse()` does the same later, when a server says no.
- **A click picks a cell, not the row.** Rows are picked by their checkbox, Ctrl+click or Shift+Space, and opened by a double-click, or Enter on a cell that does
  not edit. This is the one place the table differs, and the reason `data-cells` is not the default.
- **A block wears the measure of a picked row** (0124): 34% of `on-surface` in light, 24.5% in dark. Quieter was tried (12%) and could not be told
  apart (1.3:1). The page checker picks a block in every such table and measures it (`bad-cells-faint.html`).
- **Paste asks before it writes** when something does not fit, is refused or belongs to a column that does not edit. The question lists what and why, and stands
  beside the block, never over it. A paste that all fits is written at once.
- **Fill down** is Ctrl+D, a button (`t.fill()`) and the handle at the block's corner: 8 to look at, 24 to take. Nothing is drag-only.

## One history (`S4.undo`)

The app, tables, boards, reordered lists and every snackbar with Undo write to one history. mod+Z takes the last step back, mod+Shift+Z and Ctrl+Y do it
again. An edit, a paste, a fill or a move is one step each.

- It is off until a page asks: `<html data-undo>`, a table with `data-cells`, or the first `S4.undo.add()`.
- **It never takes a field's own undo.** While someone types in a text field the keys are the browser's. The desktop pack ran an app's `mod+z` command there too and
  took back the wrong thing; now it does not. A field whose undo is the app's (an editor) says `data-undo="app"`.
- A step made in a dialog is taken back only while that dialog is in front. A step that fails stays and says so.

## Dense rows and columns that fit

- `data-dense-rows`: rows 28 high and 8 to each side, for a mouse (`pointer: fine`) only. Every control still takes 24 pixels (WCAG 2.5.8). It is not a
  density dial (and not `data-dense`, which is 0063's mark for a map of seats and lets the target check ease): the dial has three steps for a whole app, and a finger must never get this one.
- `data-fit-columns`: columns of words give up width, each the same part of what it can spare, down to their longest word. Then columns fold by
  `data-priority` (0083). Then the table scrolls with its `data-primary` column held in place. No word is split and the column that names the row stays.
- **A column out of sight says so.** "2 Columns Hidden" stands under the table and opens its Columns menu. A copied row has its folded columns, in the copy pack's
  tables too, where they were left out in silence; a copied block says how many hidden columns it leaves out.

## A view that fills the window (`data-fill-view`)

On a `.s4-view` and on each part in it that takes the rest and scrolls. Real apps wrote `:has()` rules on the shell for this. Under 600 wide or 480 high the page
scrolls as ever. The page checker fails a view that fills the window with more in it than fits and no part that scrolls (`bad-fill-view.html`).

## The palette finds the app's things

`S4.palette.source({ id, group, find })`. Commands show at once, results under them when they come. What is on screen stays only while it still matches; an answer to older
words is dropped and its request called off; rows keep their element and the picked row stays picked. A source that fails says so with Try Again.

## Where it lives

- **The cells pack** (new, 12.0 KB) holds cells, dense rows and columns that fit. The full bundle grew by its own size (0099): css 69.3 to 70.6, js 136.9 to 147.5.
- `S4.undo` is in core (1.0 KB; core's budget did not move). The site bundle does not have it.
- Reading a typed value is in the data pack (0.6 KB), sources in the commands pack (0.8 KB), both inside their budgets.

## Speed

With 5,000 rows a move, an edit and an undo are held by a count, not a clock: a move changes 2 nodes in 4 layouts at most, an edit 4 nodes in 4 layouts, an undo 4 nodes in 6. A plain
table's move takes 3 to 5 layouts.

## Faults found on the way, fixed for every app

- Opening a question on a page too short to scroll moved the page 5px: the scroll lock kept room for a scrollbar that was not there.
- A total wider than its column was cut ("$672,4…"). The total now counts for the column's width, so a plain table with `data-total` may have a wider one.
- A static table's selection keys were also wired on data tables, which gave them a second Tab stop.
