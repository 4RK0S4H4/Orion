# 0099: Copy boxes, and tables that copy (2026-12-13)

**Status:** accepted (owner, 2026-12-13, from the answers to [`explore/review-copy-boxes.html`](../../explore/review-copy-boxes.html)).
**Amended:** rounded range and flash (owner, 2026-12-14, round 0090): see "Tables that copy look like Orion" below.
Clearer table feedback (owner, 2026-12-14, round 99): the cell hovers, not the row; a copy fills what went and says "Copied"
in a pill: see "Clearer feedback in tables that copy" below.
Copy motion: Shrink and Pop, no flash on the box (owner, 2026-12-16, round 109, Copy Motion lab): see "Copy motion" below.
Amends [0073](0073-qa-pass-1-rules-from-the-bug-hunt.md) (the one clipboard helper also writes a ClipboardItem) and the "rows, never cell ranges" line
of [0078](0078-selecting-several-the-desktop-way.md) for tables that opt in. Builds the copy pack (`components/copy/`).

## What the owner said
The owner asked for copy boxes for helper apps where batches of data go from one app into another, and picked:

| Question | Pick |
|---|---|
| The plain copy box | **B, the whole box copies**: the box is one button; tap, click, Enter or Space anywhere copies |
| After copying | **B, a flash and a check**: the box flashes once and its icon cross-fades to a check, then back |
| Fields you type in | **B, Copy once there is text**: a Copy button in the field's trailing slot, there once the field has text |
| Copy All Fields | **A, values one per line**, as the default. "I like the concept of D [a menu: values per line, Label: Value, one spreadsheet row] as well, maybe depending on the app. For most apps we pick one copy format the end user most likely wants, but in other cases we may let the user pick the format (should be rare). I like this concept for exports as well like CSV or Excel." |
| Tables | **D, tap any cell**: "click any cell in a table to instantly copy its plaintext value except headers. I don't want to mess with what we have for tables so far, just have this as an option to add. Headers shouldn't really be changed. Also make tables powerful to where I can copy a whole row if selected, or any range I select of cells and it pastes perfectly as a table in Excel." |
| Batch helper | **A, a list with Copy per item and Copy All** (one per line) |
| Keyboard (desktop) | **A, focus a box, then Ctrl/⌘ C** |
| Generated text | **A, New beside the box** (neutral); the new value cross-fades in |

Long unbroken values (links, IDs) wrap rather than truncate: the lab's choice, which the owner did not object to.

## The rules
1. **A copy box is one button** (`button.s4-copy`: `.s4-copy-label`, `.s4-copy-value`, the copy icon at its end). Solid content
   in the neutral fill (`surface-container-high`), corner large, never glass, never a second Copy beside it, never a control
   inside it. Its name is "Copy", the label and the value. The page checker fails a `.s4-copy` that is not a `<button>`, has
   no value or no name (`tests/fixtures/bad-copy-box.html`).
2. **After a copy:** the box flashes once (a layer in and out on State: opacity only) and its icon cross-fades to a check for
   about two seconds, then back (`S4.icon.set`); a labelled button's words cross-fade to "Copied" (`S4.transition.swap`). A
   polite live region says what went, or that the browser refused. Reduced motion: instant.
3. **A field you type in** (`.s4-text-field[data-copy]`) gets a Copy icon button in its trailing slot once it has text. Its place
   is kept while the field is empty (out of the Tab order and hidden from screen readers), so the text never shifts or
   re-wraps when it shows; it fades in on State (opacity only: the change follows a keystroke, so nothing moves).
4. **Copy All has one format by default:** the values, one per line. An app may choose another single format
   (`data-copy-format="labels"` for `Label: value` lines, `"row"` for one spreadsheet row). A menu of formats
   (`data-copy-formats`) is a **rare opt-in**, for an app whose people paste into different places. **The same rule holds for
   every export Orion grows (CSV, Excel and the rest): one format by default, the one the app's people most likely want; a
   format menu only as a rare opt-in.** No export is built now.
5. **A batch** is copy boxes in a list (`.s4-copy-list`) with a Copy All (one per line).
6. **Keyboard:** a focused copy box copies with Enter, Space or Ctrl/⌘ C. Ctrl/⌘ C is taken only while nothing is selected
   on the page and focus is not in a field, so copying selected text is never hijacked.
7. **Generated text:** a standard (neutral) New icon button beside the box (`.s4-copy-gen`, `[data-copy-new]`); the new value
   cross-fades in. Built-in generators `data-generate="password|id|code"`, or the app's own (`S4.copy.generate`).
8. **Tables copy only when they opt in.** A table without `data-copy-cells`, `data-copy-range` or `data-copy-rows` behaves exactly
   as before (proven by `tests/copy.mjs` on the table reference page); headers never change and never copy.
   - `data-copy-cells`: a tap or click on a value cell copies its plain text and flashes it; that click does not select or open
     the row (rows open by their link, Enter or a double-click; they are selected with the checkbox, Space, the selection keys,
     Ctrl/⌘+click). A click that ends a text selection, a click on a control in the cell and a click with Ctrl, ⌘ or Alt never
     copy. Right from a row enters its cells (arrows move, Enter copies, Escape returns); a cell that edits keeps Enter.
   - `data-copy-range`: a rectangle of cells by Shift+click from the anchor, a mouse drag across cells (a drag inside one cell
     still selects its text) or Shift with the arrows; never drag-only. Ctrl/⌘ C copies it. For these tables this replaces
     "rows, never cell ranges" (0078); Shift+click selects rows only by their checkboxes there.
   - Ctrl/⌘ C (no text selected) copies the range, else the selected rows, else the focused cell; a `[data-copy-selection]`
     action copies the selected rows (in the selection bar, or beside the table, shown only while rows are picked).
   - **Rows and ranges go as TSV and as an HTML table**: text/plain with tabs between cells and a line per row (a cell holding a
     tab, a line break or a quote is quoted, its quotes doubled, as Excel writes it) and text/html `<table>`, so they paste as a
     table in Excel, Google Sheets and Numbers. A data table (`S4.table`) copies from its data (`Data.plain`), so rows that are
     not drawn copy too.
9. **The clipboard stays one helper.** `S4.util.copy(text, opts)` takes `opts.items` (a ClipboardItem list) and writes it in
   place of the text; `S4.copy.write(text, { html, rows })` builds one with text/plain and text/html where the browser has
   ClipboardItem, the text alone elsewhere. It still never rejects. `check:clipboard` and the page checker now also fail a
   direct `clipboard.write` (`tests/fixtures/bad-clipboard-write.html`).

## Where it ships, and the budgets
The **copy pack** (`orion.copy.min.css` and `.js`, budget 8 KB: 7.5 KB when built, plus 10%), and the full bundle. Not core:
core was full (js 39.99 of 40 KB), and an app without copy boxes should not carry them; not the data pack, because copy boxes
and fields have nothing to do with tables, and the table opt-in reads only the table's own markup and, when present, its
`S4.table` data (guarded, so a page without the data pack loses nothing). `scripts/packs.mjs` names the pack for a page that
uses any `data-copy-*` attribute or copy class. Core changed by 0.01 KB: the helper's `items` (room won back inside the
function, so the core budget holds).

**Budgets raised, explicitly (owner to confirm):** the full bundle holds every component, so a new one must grow it:
`FULL_BUDGET` css 66 -> 67 and js 124 -> 127 KB (it was 65.97 / 121.07 KB; with the copy pack 66.39 / 126.44 KB). The core,
site, data, inputs and other pack budgets are unchanged. The Showcase's network budget (`NETWORK_BUDGET.full.bundle`) moves
with the full bundle: 325 -> 340 KB (the Showcase and the brand trial transfer 334.3 KB with the copy pack).

## Tables that copy look like Orion (amendment, owner, 2026-12-14, round 0090)
"Make sure when copying from a table that it looks nice, rounded corners, etc." Nothing a table that copies draws is square:
- **A range is one rounded shape** over the rectangle of its cells (`.s4-copy-shape`, measured by `copy.js` from the cells'
  boxes and placed by `translate` from where it rests, so it holds in right-to-left and as the wrap scrolls; measured again
  when the table resizes and through `S4.util.onLayoutChange`). Its fill sits inside the grid lines by `space-1`, on the list
  segment's corner (`--s4-shape-list-segment`), in the neutral selection (`on-surface` at `--s4-selection-neutral-opacity`,
  translucent over the text, so the text keeps its contrast in every scheme and accent); the row lines between its rows
  step aside, so it reads as one shape. One cell selected is the same shape at one cell. No per-cell fill.
- **One cell's hover and flash** are the cell's own rounded layer (its `::after`, same inset and corner); the hover at the
  hover opacity, the flash at the dragged opacity on State.
- **The keyboard's ring on a cell** is the focus ring's line inside that same rounded layer (`:focus-visible` only), so it
  is concentric with a range's corner; the cell's square outline is gone.
- **A copied range or copied rows flash as rounded shapes**: one shape per run of touching rows (two separate rows get two),
  over the whole row for rows, without changing the selected rows' own look.
- Motion: State only (a fill colour fade); the shapes never move under motion and the text never moves or re-wraps. Reduced
  motion: the flash (here and on the copy box) is instant.
- Forced colors: a range or flash is a Highlight outline on the same rounded shape; the ring is the system focus colour.
- A table without `data-copy-*` draws none of this (`tests/copy.mjs` proves no shape and no cell layer on the table page).

## Clearer feedback in tables that copy (amendment, owner, 2026-12-14, round 99)
"It's hard to tell if I actually copied it considering when I hover over the cell the whole row has a different hover
color, clicking it looks busy and hard to tell. When I start dragging ideally the row hover doesn't happen. Also I think I
want a clearer indicator that it was copied. The current method makes sense for the other copy boxes like the check box, but
feels too subtle for the table."
- **The cell is what you act on, so only the cell hovers.** In a table with `data-copy-cells` or `data-copy-range` the row
  draws no hover or press layer (`--_state: 0` on rows that do not hold keyboard focus; a row the keyboard is on keeps its
  focus layer); the hovered cell shows its own rounded layer. Ticked rows keep their selected look.
- **One state at a time:** while a drag selects a range nothing hovers (only the range shape), and while a copy's fill shows
  nothing hovers either, and the range's neutral shape steps aside under it.
- **A copy fills what went:** the copied cell, range or run of rows fills, under its text, in a **stronger neutral**:
  `on-surface` at 1.5 times `--s4-selection-neutral-opacity` (18%, against the range's 12%), no hue, so it is never the
  screen's accent job and reads the same with every accent; on the same rounded shape, for 1.5 s, then it fades out on
  State. The owner saw four fills at 390 light and dark (none, this neutral, the inverse surface, the accent's container)
  and picked this one: "I like the concept, not sure how I feel about the color tho or any color to indicate copied ... I
  guess B" (a green success container was built first and dropped). Copied rows drop their selected fill for that time and
  take the table's own text colour (in medium and high contrast the selected rows' text is white).
- **And a "Copied" pill says it:** the tooltip (core: glass, 0042 and 0097, its hairline edge 0088; it emerges from what was
  copied, 0091; its words never scale) with a check before the words: "Copied" for a cell, "Copied 9 Cells" for a range,
  "Copied 2 Rows" for rows (the number in the words, Title Case). It hangs above what was copied, below it where there is no
  room, kept inside the window; it is the one tooltip, so one at a time (a new copy replaces it); it leaves after 1.5 s. The
  tooltip's look is the rule for a small floating label (a snackbar is for a message with an action, at the window's edge).
  It describes nothing: the polite live region still says "Order copied", "9 cells copied", "2 rows copied". Reduced
  motion: the fill and the pill come and go at once. Enter on a cell and Ctrl/⌘ C show the same: never gesture-only.
- **Core:** `S4.tooltip.show(el, words, { icon, ms })` shows the tooltip as a word that answers an act (no hover, no
  `aria-describedby`; gone after `ms`, 1.5 s), and `S4.tooltip.hide()`. Plain tooltips now also stay inside the window's
  height.
- **The copy box and a field's Copy keep their flash and check** (rule 2): the table alone gets the fill and the pill.
- **One table, not two kinds:** all of this is a small opt-in layer keyed off `data-copy-*` on the one `.s4-table` and
  `S4.table`; nothing else about a table changes (`tests/copy.mjs` part 4 turns copying on for every table on the table
  reference page and proves sorting, filtering, 10,000 virtual rows, selection by checkbox, Shift and Ctrl, the selection bar,
  cells that edit, the row menu, a density dial and right-to-left all still work).
- **Budgets unchanged:** the copy pack 7.95 -> 7.99 KB of 8 (room won inside the pack; the pill reuses the core tooltip,
  its placing and Emerge), core js +0.12 KB (the tooltip's `show` opened up), core css +0.02 KB.

## Budgets: what may grow the full bundle
The full bundle budget grew by the copy pack's own size and nothing else (the Showcase transfer: 324.5 KB before, 334.1 KB
with the copy pack, of which the pack's css and js are 9.3 KB and its hooks in `core.js` and `table.js` 0.4 KB). **A new pack
is the only reason the full budget may grow**; core, each pack, lean pages and the site budgets are never raised to fit.
The rounded shapes (round 0090) fit inside the copy pack's 8 KB (7.99 KB) with core untouched.

## Proof
`npm run test:copy` (`tests/copy.mjs`): TSV and HTML escaping; no row hover in a table that copies (a cell's hover leaves
its row's background as it was), no hover mid-drag, the Copied pill's words for a cell, a range and rows, one at a time,
inside the window (below the cell at the top edge, at 390 wide), gone after 1.5 s, the fill in the 18% neutral, a
default table's row hover kept, and every table behaviour with copying on (round 99); the range is one rounded shape over exactly its cells (no row
line across it), a cell's flash and ring are rounded, a copied range and copied rows flash as rounded shapes, and the table
page draws no shape; a box, a field, Copy All in each format and the menu, a cell, a
drag range, a keyboard range and selected rows reach the clipboard (rows and ranges as TSV and an HTML table); the table
reference page is untouched (no cell takes focus, a row click still selects, nothing is copied). `npm run test:checker`:
`bad-copy-box.html`, `bad-clipboard-write.html`.

## Copy motion (owner, 2026-12-16, round 109; from the answers to [`explore/review-copy-motion.html`](../../explore/review-copy-motion.html))

Amends rule 2 and "The copy box and a field's Copy keep their flash and check" for copy boxes, a field's Copy, Copy All and the code
block's Copy. The owner picked A twice.

- **The icon turns into the check with Shrink and Pop:** the copy icon shrinks away (Morph, to 0.6 scale and out) while the check pops in from
  small (0.5 scale, on Ink, whose overshoot is the pop); on the return, calmer (Morph calm and Ink calm, from 0.85). Transform and opacity only
  (the cross-fade of `S4.icon.set` still runs underneath), springs through `--s4-motion-*`, so the energy dial moves them. Reduced motion:
  the springs have no duration, the picture changes at once. In the copy pack it is `[data-s4-pop]` on the icon, which `copy.js` sets
  (CSS keyframes in `copy.css`); the code block's Copy sets the same attribute in `code.js` and has the pop-in only (`code.css`: the check pops from small on Ink; the picture leaving just fades, and the return is not calmer), because the site stylesheet has 0.002 of 44 KB left and the core none; a later round that wins room gives it the whole motion.
- **A copy box no longer flashes:** only its icon moves. Its hover, focus ring and press layer are base.css's, as on any button.
  The flash layer (`.s4-copy::after`, `data-s4-flash` on a box) is removed.
- **Tables that copy are unchanged:** their fill and the Copied pill (the table's own rules above).
- Proof: `tests/copy.mjs` section 5 (the icon animates transform and opacity, the box has no layer and keeps its fill, the code block's Copy
  pops, reduced motion moves nothing).
