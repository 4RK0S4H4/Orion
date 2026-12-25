# 0141: Small faults, and the rules they showed were missing (2026-12-24)

**Status:** built in round 151 for Orion 3.0, from the 3.0 reviews and GitHub #39, #44, #47, #48, #49, #50 and #51. Plain fixes
are in the CHANGELOG; this record holds only what became a rule.

## 1. Navigation: the last call wins

**The fault.** `show()` looked at which view was not hidden to learn where the app was. While a change is running, the view
being left still shows and the one arriving is still hidden, so a second click on the first item read as "already there" and
returned, and the first change went on to show the other view (#51, traced: at 40 ms the second click made no change at
all, and the swap to the other view came 60 ms later). `S4.pages.open` read the same thing and kept its own animation, so a
page opened right after a view change stood beside the view (#50). Back asked for and overtaken by a click had the same
cause, with the browser's `popstate` arriving last.

**The rule.** An app's views and pages are one stage: one screen it is heading to, set at once, and one change running at a
time. A later click, call or Back takes over, from where the motion stands. Once it settles the screen, its title, the
highlight, the address and the focus agree.

- Back and the browser's `popstate`: the screen follows the address by the entry's own name and id. Something asked for
  after Back and before its `popstate` stays on screen, and the address goes to it.
- `S4.app.go` writes the address at once, not through the link's own click a moment later, and also for a view with no
  navigation item (in an app whose navigation has links to `#view`).
- A click on the highlighted item shows its view when a script had put another one up.
- **No dead step in the history** (GitHub #59). Another item opened on the page that is already open takes that page's place in the
  history, as it does on screen, and so does a page opened by a reload on it: one Back, or one click on the current destination,
  returns to the view. The items passed through are not steps of Back. If the page has a detail of its own open (`S4.pages.sub`), the
  detail closes first and Back comes to the page's earlier item.

**Proof.** `tests/navigate.mjs`: the steps of both issues and random sequences of clicks, calls and Back, 0 to 300 ms
apart, with items opened in a row, reloads and Forward, with and without reduced motion, on a rail, in a desktop window and on a
phone. A run that ends on a page then leaves it by one Back, Forward and one click on the destination.

## 2. Questions and fields: red means danger, nothing else

With a red accent Cancel was pink and Delete pale, and a field someone had clicked looked like a field with an error (#47).

- **The safe answer is neutral, whatever the accent.** Orion does it for a `tonal` or `text` answer without a color of its own, in
  a question, a sheet, an expand and an inline confirm.
- **In a question a destructive answer is the one filled answer, in the error color.** Amends 0064, which kept it pale. The markup
  stays `data-variant="tonal" data-color="error"`: Orion fills it, and leaves it pale beside a filled Save. What opens the question
  is still pale (0066).
- **A clicked field's line is neutral**, on every field-like control. The keyboard's ring and an error keep their colors.

**Held by** the page checker (`question.mjs`, `bad-question-answers.html`) and `test:regress`.

## 3. A picked row's words

A shortcut key on the palette's picked row was 1.00:1 (#44): the row turned solid and only its own words followed. **Everything that
stands on a pick reads in the pick's words**: on glass the text roles inside the row become the pick's; off glass the quiet words
take the strong tone. Held by the page checker's picked-row test, which now reads every child with text (`bad-pick-child.html`).

## 4. Toggles, today and states in Mono

- **A pressed toggle is a pick** (GitHub #39, question 2 of 0130, left open there). With no accent it takes the inverted neutral of a
  picked chip in every variant, `text` and the bare icon button included. The mid gray stays for where you are. With a seed nothing
  changes.
- **A month has one solid disc, the pick.** While another day is picked today is a pale wash of the accent under a bold number; with
  nothing picked, or today picked, it is as before. Amends 0133's gray today.
- **In progress and done are not two grays.** `data-tone="primary"`, the state in progress, takes the fixed blue in Mono; done is
  `success`. `secondary` and `tertiary` stay grays there: they are for kinds of things, not for states. Refines 0065.

Mono is known by `--s4-color-current`, which only Mono sets: a color mixed with none of it is invalid with a seed, so each part
falls back to what it had. No new token.

## 5. Reach

- **Forced colors:** a selected part is `Highlight` with `HighlightText`, and says `forced-color-adjust: none`, or the browser puts a
  plate behind its words. `test:reach` compares the words with what is drawn behind them, from a picture; the floor is 3:1, or the
  system's own pair where that is less.
- **The control with the keyboard focus is never under a bar** (WCAG 2.4.11), forward or back: the page's scroll padding is its bars,
  and a control that lands under a floating button or a selection bar moves clear.
- **In a window under 360 tall** (a page at 400% zoom) **the bars scroll away with the page** (WCAG 1.4.10): they held 144 to 200 of
  256 pixels.

## 6. Figures

**A number is never split while there is room for it:** a column or a row keeps as wide as its figures, and the row wraps. `.s4-num`,
`.s4-amount` and a stat's value do it; an app's own figure in a narrow place takes `.s4-num`, and a unit is bound with a no-break
space. Only a figure wider than its whole box still wraps rather than running off (0073). Held by `test:reach`'s `figures` pass, at
eleven widths from 320 to 1920.

## 7. Small ones

- **Window controls** (amends 0077 and 0079): the hover fill keeps the plain bar's height in the taller unified bar, wider than tall,
  while the cell keeps the whole height. Minimize, Maximize and Restore are drawn as lines on whole pixels, in one tone.
- **The FAB is one shape at every size.** The 80 was a rounded square.
- **A menu's checkbox item** fires `s4-change { value, checked, item }` and the menu stays open; a radio item fires `s4-select` and closes it.
- **One filled action also between a site's header and its hero:** the header's copy is `tonal` while the hero's own is on screen.
- **A site's wordmark is a 44px target** however short, and a `figure` starts with no margin.

## What we didn't do
The page's tones, the accent in the navigation, the open row, the glass FAB, icons and the drawing of empty checkboxes are the owner's
(decision 0143).
