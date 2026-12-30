# Cells

An Orion addition: a data table that is worked in from the keyboard, cell by cell. It is the same [table](../table/) with one more
attribute, and a pack of its own (`orion.cells.min.css` and `.js`, after the data pack).

```html
<div class="s4-table-wrap" data-sticky>
  <table class="s4-table" id="kiln" data-cells>
    <caption>Kiln Log</caption>
    <thead><tr>
      <th scope="col" data-field="piece" data-primary>Piece</th>
      <th scope="col" data-field="fired" data-edit>Fired</th>
      <th scope="col" data-field="weight" data-edit="number" class="num">Weight</th>
    </tr></thead>
  </table>
</div>
```
```js
const t = S4.table(document.getElementById('kiln'), {
  parse: { fired: (text) => /^([01]?\d|2[0-3]):[0-5]\d$/.test(text) ? text : { refuse: 'Needs a time, like 07:42' } }
}).setRows(rows);
document.getElementById('kiln').addEventListener('s4-change', (e) => {
  if (e.detail.type !== 'edit') return;
  save(e.detail.changes).catch(() => e.detail.changes.forEach((c) => t.refuse(c, 'Couldn’t save this')));
});
```

| Attribute (on the table) | What |
|---|---|
| `data-cells` | one cell is current; everything below |
| `data-dense-rows` | rows 28 high for a mouse; a finger keeps 52. Works without `data-cells` too |
| `data-fit-columns` | columns squeeze to their longest word, then fold by `th[data-priority]`, then scroll with the `data-primary` column in place; "2 Columns Hidden" under the table opens the Columns menu. Works without `data-cells` too |
| `th[data-edit]`, `th[data-edit="number"]` | the column can be edited; `data-required`, `data-min`, `data-max` refuse by themselves |

| Keys | |
|---|---|
| Arrows, Home, End, Page Up, Page Down, Ctrl with them | move the current cell |
| Shift with them; Shift+click; a drag | pick a block of cells |
| Any letter or figure, Enter, F2, a double-click (a tap on touch) | edit the cell. Typing replaces it, F2 and Enter keep what is there |
| Enter, Tab, Up, Down while editing | save and go on: down, to the next cell that edits, up, down. After Tabs, Enter goes back to the column they began in |
| Escape | puts the cell back; then lets the block go |
| Delete | empties the cells picked |
| Ctrl+C, Ctrl+X, Ctrl+V (⌘ on a Mac) | copy, cut, paste a block, to and from a spreadsheet |
| Ctrl+D | fills the block's first row down over the rest; on one cell, takes the cell above |
| Ctrl+Z, Ctrl+Shift+Z, Ctrl+Y | undo and redo, through `S4.undo` |
| Shift+Space, Ctrl+A | pick the row, or every row shown |
| Enter on a cell that does not edit; a double-click | opens the row |

**A refusal stays on its cell.** The words show under it, the cell is `aria-invalid`, and what was typed is still there when you come back.
Nothing else is held up: you can go on and return. `t.refused` lists them, for a Save that must wait.

**A paste that does not all fit asks first.** The question names each column, what is wrong and how many, marks the cells, and stands beside
them. Its answers are "Paste the Other 14" and Cancel. A paste that all fits is written at once, with Undo in a snackbar.

**Fill has three ways:** Ctrl+D, `t.fill()` from a button or a command, and the handle at the block's corner.

**What differs from a plain table:** a click picks a cell, not the row. Pick rows with their checkbox, Ctrl+click or Shift+Space. No snackbar follows an edit made
with the keyboard: Ctrl+Z takes it back (a tap, a paste and a fill still say it, with Undo). Everything else is the same table: sorting, filtering, grouping,
details, pinned and resized columns, the row menu, totals and virtual rows.

`s4-change` with `type: 'edit'` comes once for each step. Its `changes` has every cell, `why` says what made it (`type`, `clear`, `paste`, `fill`, `set`, `undo`, `redo`). Every
method, option and event: in the [table's](../table/) one list. `S4.cells.parse(text)` reads a spreadsheet's text as rows.

**When to use what:** `data-cells` where people change figures row after row (a price list, a count, hours). A register that is mostly read and opened keeps the plain
table; one value on a page is an [inline edit](../inline-edit/); a whole record is a form on its page.

**Do**
- Give each column that can be wrong a `parse` that says what it needs, in a few words.
- Keep the state of saving out of the cells: save quietly and call `t.refuse()` when it fails.

**Don't**
- Don't put `data-dense-rows` on a table people mostly read in full sentences.
- Don't confirm an edit. It can be undone.

**Accessibility:** the table is a grid: `role="grid"`, one Tab stop for the header and one for the body, `aria-readonly` on cells that do not edit, `aria-invalid`
with the words on one that was refused. Blocks, pastes, fills and undo are said in a live region. In forced colors the block wears the system's highlight. On a phone the
rows stack as ever and a tap on a value edits it on its own line.

**Tokens:** `--md-sys-color-on-surface` (the block, over the row's own color), `--md-sys-color-error-container`, `--s4-size-table-row`, `--s4-size-table-header`,
`--s4-size-touch-target`, `--s4-focus-ring-*`, `--md-sys-shape-corner-small`. **Motion:** none on a move; the ring fades in with State.

<!-- sheet
<div class="s4-table-wrap" data-sticky><table class="s4-table" id="kiln" data-cells>… the data table's head …</table></div>
~ cell by cell: arrows, type, paste, fill · `data-edit` with `data-required`, `data-min`, `data-max`
> S4.cells.parse
-->
