# 0147: A room of panes: the workspace (2026-12-26)

**Status:** Accepted (round 157, part two). Amends 0062 (the desktop window's anatomy) and the layout rule "Don't nest splits"; extends 0084 (F6) and
0143 (the sheet, the inverted open row).

Desktop tools keep several things in view: a queue, the thing itself, its facts, a log. Orion had `.s4-split`, which is two panes. Builders put splits in splits.
Each split divides what it is given and none keeps a smallest size: with a rail and an inspector the middle pane of four is **88 px** wide at 1280 on the review's
page, and nothing at all on the one `tests/workspace.mjs` builds.

**The rule "Don't nest splits" stays right for `.s4-split`.** A split is a list and its detail, or a page and one pane beside it. Three panes or more that people
arrange are a workspace, which replaces nesting. The page checker fails a split's pane under 200 px (`bad-split-in-split.html`).

## What it is

`.s4-workspace` holds panes in rows and columns. It is made of what the desktop pack has: the document tabs are each group's tabs and drag handle, the split's grip is
the divider, the sheet in the frame (0143) is the pane, `S4.commands` is every action. New are only the tree of rows and columns, and folding.

- **Each pane has a smallest useful size.** While they do not fit, the least important (`data-priority`, the table's word and its direction, 0083) becomes a tab of its neighbour.
  What is wanted and what fits are two things: a narrow window changes only the second, so everything returns to the pixel.
- **The panes never move in the page while they fold or are sized.** They are placed over the workspace, and one behind another is out of sight with its box kept. So scroll, selection
  and typed text stay, and a divider lays out the two panes beside it and nothing else. When a person moves a pane, the page's order follows, so that a screen reader and Tab
  read what the eye sees; the browser's own `moveBefore` keeps the pane's state, and the script does what is missing: the scroll in Firefox, all of it where there is no `moveBefore`.
  `tests/workspace.mjs` runs what a pane holds all three ways in one browser.
- **Commands first.** Every move is one, in the palette and in one menu for the menu bar. A drag does the same and no more.
- **A phone has one pane and its tabs.** Below 600 there is no room to arrange, so the moves are off and the menu lists the panes. The tabs are the navigation: no nav bar.
- **Arrangements are plain data**, kept by the browser or the app, safe to load when a pane is gone. Save gives a name by itself and offers it in a field in place, the
  way a filter's view is named; the person's own key or click asked for it, so the cursor is in it (0049).

## Words at once (0145)

A tab shows its pane in the next frame. A pane that opens or moves fades in from two frames in, so its first frame has its words (3 frames before, 1 now, at 1280). When only
the window's size changes, nothing is animated. `test:words` holds both.

## Moving panes is not undo history

`S4.undo` is for what people do to their work. After an edit and a look at another pane, mod+Z must take back the edit, not shuffle the window: no desktop tool does that. Reset,
the saved arrangements and Reopen Closed Pane are the way back. Deleting a saved arrangement does offer Undo.

## Which pane has the keyboard

The tab of the pane with the focus is inverted, as an open row is (0143; asked for by the coordinator of this round). A bolder name alone could not be seen at a glance. When F6 lands on
the sheet itself it has the focus ring too. The other groups' tabs keep their quiet white pill.

A pane keeps its mark while its own menu is open, and pressing its ⋯ with a mouse gives it none: the tab would turn dark and back in one press.

## What it costs

A drag of a divider is one layout a frame, of the two panes beside it: 20 in 20 moves, 11 parts of the 6,000 on the page (`tests/workspace.mjs`; touching the third pane fails it with 8,014). Putting a
workspace of five panes in a page costs 3 layouts (`test:mount`). Document tabs read their sizes with every other part's for that, where they each asked for their own.

## Where it bends a rule

- Two inverted things can stand in a window: the open row and the current pane's tab. Both are neutral, and the second is there only while the keyboard is in a pane.
- Panes hide with `visibility`, not `hidden`, so that they keep their scroll. An app that asks whether a pane is on the screen reads `w.panes()`.
- A sheet's corner is 16 and its place in px is written on the element: sizes a person drags cannot be tokens.

## Size

The workspace pack is new: 12.5 KB (1.6 css, 10.9 js), budget 13.6 (plus 10%, as every pack). The full bundle's limits grew by what the pack adds to it (0099): css 70.6 to 71.4,
js 147.5 to 157.6. The other packs and core kept their budgets; the F6 change fits in the commands pack.
The review guessed 5 KB. The tree and folding are about that; dragging, dividers, saving, naming and the commands are the rest.

## Not done

A pane in a window of its own (a second screen). It can be built today with `window.open` and a `BroadcastChannel`; it waits for an app that needs it.
