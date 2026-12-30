# Copy

Values that are very easy to copy (decision 0099), for helper apps where batches of data go from one app into another: an
order number, a tracking link, what someone typed, a whole form, a batch of values, generated text, cells and rows of a
table. The whole copy box is one button; after a copy its icon shrinks and pops to a check (the box does not flash). Copy boxes are
solid content in the neutral fill, never glass.

```html
<!-- a copy box: tap, click, Enter or Space anywhere on it copies the value -->
<button class="s4-copy" type="button">
  <span class="s4-copy-label">Order Number</span>
  <span class="s4-copy-value">A-20418-77</span>
</button>
<button class="s4-copy" type="button" data-copy-value="https://track.example.com/1Z4F9W820311842296">
  <span class="s4-copy-label">Tracking Link</span>
  <span class="s4-copy-value" data-mono>https://track.example.com/1Z4F9W820311842296</span>
</button>

<!-- a field you type in: its Copy button shows once the field has text -->
<div class="s4-text-field" data-copy><input id="rma"><label for="rma">RMA Number</label></div>

<!-- Copy All: the values, one per line -->
<form id="ret"> …text fields and copy boxes… </form>
<button class="s4-button" type="button" data-copy-all="#ret"><span class="s4-icon" data-icon="copy"></span>Copy All</button>

<!-- a batch: copy boxes in a list, with Copy All -->
<ul class="s4-copy-list" id="labels">
  <li><button class="s4-copy" type="button"><span class="s4-copy-label">Order A-20431</span><span class="s4-copy-value">1Z 4F9 W82 03 1184 2296</span></button></li>
</ul>

<!-- generated text: New beside the box -->
<div class="s4-copy-gen">
  <button class="s4-copy" type="button" data-generate="password"><span class="s4-copy-label">Password</span><span class="s4-copy-value" data-mono></span></button>
  <button class="s4-icon-button" type="button" data-copy-new aria-label="New Password"><span class="s4-icon" data-icon="refresh"></span></button>
</div>

<!-- a table that copies (opt-in): tap a cell; select a range; selected rows copy with Ctrl/Cmd+C -->
<table class="s4-table" id="orders" data-copy-cells data-copy-range> … </table>
```

| Part / attribute | What | Default |
|---|---|---|
| `button.s4-copy` | the copy box: the whole box is one button (a real `<button>`); `copy.js` adds the copy icon and "Copy " to its name | — |
| `.s4-copy-label` | the value's name, label medium, on-surface-variant (optional) | — |
| `.s4-copy-value` | the value, body large, tabular figures; **long unbroken values (links, IDs) wrap, never truncated** | — |
| `data-mono` on the value | the mono face, for codes, IDs and links | Inter |
| `data-copy-value` on the box (or a table cell) | what is copied when it differs from what is shown | the shown text |
| `.s4-text-field[data-copy]` | a Copy icon button in the field's trailing slot, there once the field has text; its place is kept while the field is empty, so the text never shifts or re-wraps when it shows (it fades in on State) | — |
| `[data-copy-all="#id"]` | Copy All: every copy box and text field in that container, in order (never a password) | the closest form, `.s4-copy-list`, fieldset or section |
| `data-copy-format` on Copy All | `lines` (values one per line), `labels` (`Label: value` lines) or `row` (one spreadsheet row: tabs, and an HTML table) | `lines` |
| `data-copy-formats` on Copy All | **a rare opt-in**: the button opens a menu of the formats (`"lines labels row"`, or empty for all three) | off |
| `.s4-copy-list` | a batch: copy boxes in a list, a small gap apart | — |
| `.s4-copy-gen` + `[data-copy-new]` | a box and a New icon button beside it (standard, neutral); New makes another value, which cross-fades in | — |
| `data-generate="password|id|code"` on the box | a built-in generator (`data-length` for a password); or `S4.copy.generate(box, fn)` | — |
| `table.s4-table[data-copy-cells]` | tap or click a body cell to copy its plain text; Ctrl/Cmd+C copies the selected rows (see Tables) | off |
| `table.s4-table[data-copy-range]` | also a rectangle of cells: Shift+click, a drag across cells, or Shift with the arrows; Ctrl/Cmd+C copies it | off |
| `table.s4-table[data-copy-rows]` | only the selected rows copy (Ctrl/Cmd+C), no cell taps | off |
| `[data-copy-selection]` | a Copy action for a table's selected rows, in its selection bar (the bar's table) or naming one (`="#orders"`) | — |

**After copying (the owner's pick, 2026-12-13; motion amended 2026-12-16):** the box does not flash; only its icon moves: it shrinks
and pops to a check (Shrink and Pop, transform and opacity on Morph and Ink, `[data-s4-pop]`) for about two seconds, then back, calmer. Copy All's words cross-fade to "Copied"
(`S4.transition.swap`). A polite live region says what went ("Order Number copied", "6 cells copied", "3 rows copied")
or, when the browser refuses, "Couldn't copy. Select the text and copy it yourself." Reduced motion: the icon is instant. A table answers more clearly (owner, 2026-12-14; below): a fill and a "Copied" pill.

**Keyboard (desktop):** a copy box is a button: Enter or Space copies. Focus a box and Ctrl/Cmd+C copies its value, but
only while nothing is selected on the page, so copying selected text is never taken over; in a field Ctrl/Cmd+C is the
field's own.

**Copy All, one format:** most apps pick the one format their people most likely want (`lines` by default, or one
`data-copy-format`). A menu of formats (`data-copy-formats`) is the rare exception, for an app whose people paste into
different places. The same rule holds for any export Orion grows (CSV, Excel): one format by default, a format menu only
as a rare opt-in (decision 0099).

## Tables

All opt-in: a table without these attributes behaves exactly as before (decision 0099). Headers never change and never
copy. A copied row has the columns folded to fit too; a range or a row with hidden columns says how many it leaves out (decision 0146). Works on static tables and data tables (`S4.table`); a data table copies from its data, so a range or a selection
that runs past the drawn rows copies in full.

| Gesture | `data-copy-cells` | adds with `data-copy-range` |
|---|---|---|
| Tap or click a value cell | copies its plain text; the cell flashes; the row is **not** selected or opened by that click | the same, and the cell is the range's anchor |
| Drag across cells (mouse) | text selection, as before | a rectangle of cells (a drag inside one cell still selects text) |
| Shift+click a cell | the rows' range, as before | the rectangle from the anchor |
| Ctrl/⌘+click | adds or removes the row, as before | — |
| A row's checkbox, Space, Shift+Up/Down, Ctrl/⌘+A | select rows, as before | — |
| Right from a row | its first value cell (then Left, Right, Up, Down, Home, End move between cells; past the last cell, the row's next control) | Shift with the arrows extends the rectangle |
| Enter on a cell | copies it (a cell that edits keeps Enter for editing) | — |
| Escape on a cell | back to the row | clears the rectangle first |
| Ctrl/⌘+C (no text selected) | the selected rows, else the focused cell | the rectangle first |

A click that ends a text selection, a click on a link, button or field in a cell, and a click with Ctrl, ⌘ or Alt never
copy. Rows are opened by their link, Enter on the row or a double-click. Everything a table copies goes as **TSV**
(text/plain: tabs between cells, a line per row; a cell holding a tab, a line break or a quote is quoted with its quotes
doubled, as Excel writes it) and as an **HTML table** (text/html), so it pastes as a table in Excel, Google Sheets and
Numbers. A one-row Copy All (`row`) does the same.

**How it looks (owner, 2026-12-14): nothing square.** A range is **one rounded shape** over the rectangle of its cells
(`.s4-copy-shape`, which `copy.js` measures from the cells' boxes and re-measures when the table resizes or the layout
changes; it lives in the table's `.s4-table-wrap`, so keep a copying table in one). Its fill sits inside the grid lines by
`space-1`, on the list segment's corner, in the neutral selection (`on-surface`, translucent, so the text keeps its
contrast); the row lines between its rows step aside, so it reads as one shape; one cell selected is the same shape at one
cell. One cell's hover and flash are the cell's own rounded layer; the keyboard's ring on a cell (keyboard only) is the
focus ring's line inside that same layer, concentric with a range's corner. The text never moves.

**Clearer feedback (owner, 2026-12-14, round 99): the cell is what you act on.** Only the hovered cell shows its layer; the
row draws no hover or press there (a row the keyboard is on keeps its focus layer; ticked rows keep their selected look).
While a drag selects a range nothing hovers, only the range shape. **A copy fills what went**: the cell, the range, or each
run of touching rows fills, under its text, in a stronger neutral (`on-surface` at 1.5 times
`--s4-selection-neutral-opacity`, 18%: no hue, so never the screen's accent job; the owner's pick, 2026-12-14) on the same rounded shape for 1.5 s, then fades on State; nothing hovers over it and the
range's neutral shape steps aside meanwhile; copied rows drop their selected fill and take the table's text colour for that
time. **A "Copied" pill says it**: the tooltip (core: glass with its hairline edge, emerging from what was copied) with a
check, "Copied", "Copied 9 Cells" or "Copied 2 Rows", above what went (below where there is no room), inside the window, one
at a time, gone after 1.5 s; it describes nothing (the live region says it). Enter on a cell and Ctrl/⌘+C show the same.
Reduced motion: both come and go at once. The copy box and a field's Copy have the pop and no flash.

**Script:** `S4.copy.text(el)` (what an element copies), `S4.copy.toTSV(rows)`, `S4.copy.toHTML(rows)`,
`S4.copy.write(text, { html, rows })` (through `S4.util.copy`, silent: the caller answers), `S4.copy.copy(el, value?)`
(with the box's answer), `S4.copy.all(root, 'lines'|'labels'|'row')`, `S4.copy.set(box, value)` (cross-fades a new value),
`S4.copy.generate(box, fn)`, `S4.copy.renew(box)`, `S4.copy.rows(table)`, `S4.copy.formats`. Events: `s4-copy { text, ok,
kind }` on what was copied (`box`, `field`, `all`, `cell`, `range`, `rows`), as the code block's Copy fires it.

**Where it ships:** the copy pack (`orion.copy.min.css` and `.js`, after core), and the full bundle. `node scripts/packs.mjs
page.html` names it for a page that uses any of the above.

**Do**
- Make the whole box the button; put the value people take in `.s4-copy-value` and its name in `.s4-copy-label`.
- Use `data-mono` for codes, IDs and links; let them wrap.
- Give a batch a Copy All (values one per line).

**Don't**
- Don't put a button or link inside a copy box (it is one button), or a box on glass.
- Don't add a second Copy beside a copy box, or a format menu where one format does.
- Don't turn `data-copy-cells` on for a table whose rows open with a tap on a phone, unless copying matters more there.

**Accessibility:** a real `<button>` whose name is "Copy", the label and the value; Enter and Space copy; the live region
says what was copied or that it could not be; the field's Copy is out of the Tab order and hidden from screen readers while
the field is empty; table cells take focus with the arrow keys inside the one Tab stop of the table, and the table's
`aria-description` names the keys. Forced colors: the box gets a real border; a range or a flash in a table is a Highlight
outline on the same rounded shape, and a cell's ring the system focus colour.
Right-to-left: everything is logical; Left and Right follow the reading direction. The page checker fails a `.s4-copy`
that is not a button or has no name or value (`tests/fixtures/bad-copy-box.html`).

**Tokens:** `--md-sys-color-surface-container-high`, `--md-sys-color-on-surface`, `--md-sys-color-on-surface-variant`,
`--md-sys-shape-corner-large`, `--md-sys-typescale-label-medium-*`, `-body-large-*`, `-body-medium-*`, `--md-ref-typeface-mono`,
`--md-sys-state-*`, `--s4-motion-state`, `--s4-size-touch-target`, `--s4-space-*`, `--s4-focus-ring-width`.

<!-- sheet
<button class="s4-copy" type="button"><span class="s4-copy-label">Order Number</span><span class="s4-copy-value">A-20418-77</span></button>
~ `data-copy-value` · `data-mono` on the value · on a text field: `data-copy` · `data-copy-all="#id"` on a button · a table: `data-copy-cells`, `data-copy-range`
> S4.util.copy S4.copy.set s4-copy
-->
