# The page checker

Hand-written (not generated). Open it when you run the checker, read what it
reports, or wonder whether a rule is checked at all. Every message names the decision behind it; the rule itself is in
`app-rules.md` (screens), `setup.md` (files and layout), `dials.md`, `sites.md`, `glass.md` or `motion.md`.

## Running it

Run `node <skill>/scripts/check.mjs page.html` (Playwright). It loads the page as a 390px dark phone and a 1280px light
desktop (every app-shell view, not just the first) and reports console errors, unknown icons, sideways scroll, text below WCAG AA as rendered (including on glass),
app CSS that breaks the rules (hex colors and CSS named colors such as `red`, `!important`, glass on content, raw durations, bare element
selectors), and silent failures: an `s4-` class nothing defines (a misremembered name styles nothing), a word split
across lines or a box one glyph wide, a word cut at the edge of a box that clips (overflow hidden; truncate on purpose with
an ellipsis or a line clamp, or let the words fit: a small cover sets its title smaller), a part outside its component, window controls short of the window's edges, and the
same word and overflow checks frozen in the middle of every motion (rail, dialog, panel, menu, expand, page). Look at the two screenshots it saves too. Fix what it reports, run it once more, then hand over.

**`--desktop`** is for a tool people use at a desk. It adds four sizes of a window there (1280 by 660, 1536 by 760, 1920 by 960, 2560 by 1320: common screens less the system's bar and the window's own), in light
with scrollbars, over every view. It fails what sticks out or splits there and a control that no scrolling brings on screen; it warns when an app's main action comes only after scrolling; and it saves a picture of each size. Open them: a card stretched over
nothing on the largest is for you to see.

**No browser here** (decision 0131): the checks that read the page's files run first and are always reported (the CSS lint,
invented tokens, fonts, the lean packs and icon file, direct clipboard calls, and unknown `s4-` classes and icon names read
from the markup and from what your scripts write: `class="…"` and `data-icon="…"` in strings and template literals, `className`, `classList`,
`setAttribute`, `dataset.icon`, `S4.icon.set`, and a helper such as `icon('add')`). It reads only names that are certain: one that is put
together (`'s4-' + kind`) or comes from data is yours to check against `markup.md` and `icons.md`. With no Playwright or no Chromium it prints those, then one line naming the browser checks it skipped and
what they need: pass `--chromium=<path>` (or set `S4_CHROMIUM`) to a Chrome or Chromium installed there, or run it where one
is. It downloads nothing. `--static` runs only the static half. Exit codes: 0 clean, 1 errors, 2 usage, 3 the static half
clean but the browser checks did not run. A file that is not there is an error, never a clean page. (After 3, say so when you hand over: contrast, overflow, motion and the screenshots were
not checked).

**Looking with no browser.** The checks above say nothing about how the page looks. Find out by reading and computing, in this order, at 390 by 844 and at 1280 by 800:

1. **What is on the first screen.** Add up the heights from the top: the bar 64, a stat's label and figure about 80, a button 40, a field 48 with 24 for its label, list rows 56, 72 or 88, table rows 52, 16 between
   blocks, and the nav bar 80 off the bottom of a phone. What they came for must end above the fold, and be the largest thing there.
2. **What fits its line.** Letters times the text size times 0.5 (sentences), 0.55 (labels, amounts) or 0.6 (a short word, a big title). A phone's content is 358 wide. A button adds 32 to its words, and 26 for an icon. Do it for every
   row that must stay one line, for the longest name in the narrowest column, and for the longest word on its own. German is a third longer.
3. **What can widen the page.** Each grid of your own says `minmax(0, 1fr)`, nothing has a fixed width over 320, a wide thing scrolls inside its own box, long names may wrap.
4. **Colors you paired yourself.** Proven: `on-X` on `X`, and `on-surface` and `on-surface-variant` on every surface step. For any other pair take the two values from `tokens.md` or your brand file, once light and once
   dark, and compute: `node -e "import('<skill>/scripts/characters.mjs').then((m) => console.log(m.ratio('#5f6368', '#ffffff')))"`. Words need 4.5, icons and drawn marks 3.
5. **Your drawings.** Make each a picture if the machine can (`convert`, `rsvg-convert` or a Python library, with the roles replaced by their values in each mode) and look at that. If not: every point inside the `viewBox`, every label's
   width by rule 2, no two labels in one place.
6. **What a script does.** Run the parts that need no page in Node, and with a DOM library already on the machine the main task from start to end. Read each state once as markup: empty, error, one item, a very long name.
7. **The order.** Read the markup from top to bottom as the keyboard does. Every `data-view`, `data-page-open`, `data-sheet`, `data-menu` and `for` names something that exists.

Then say in the hand-over that nobody has seen the page, and ask for two pictures: a phone in dark mode, a desktop in light.

**A form in a panel** (decision 0152). It warns when a floating panel holds a form or a required field and the button that saves has `data-close`: that closes at once, so nothing is checked. The recipe is under Floating Panels in `components.md`.

**A control on a title.** It fails a button, link or field that lies on a heading beside it, and looks at the top app bar again with Back in it and a page's name as its title, since both come only when a page or a split's detail opens. Write the title in a `.s4-app-bar-title-group`. A link stretched over a whole card is fine.

**A color a thing has of its own** (paint, a product, a team): declared once as a `--_name` custom property in the app's stylesheet it is accepted, in light and dark; the same color anywhere else in the CSS fails (`patterns.md`, "A drawing of your own").

**A page where time passes.** The motion checks compare pictures of the page before, during and after a menu or a view, so they hold the page's own time meanwhile: an
interval or a timeout it set before the press (a log, a clock, a feed) waits. What the checker can't hold is a mark moved in every frame (`requestAnimationFrame`) or a line that comes from a server or a worker:
it reads as something the motion dropped, and the number of errors changes from run to run. Let such a page start with it held when `navigator.webdriver` is true (the checker's browser says so),
look at the moving page yourself, and write both in the Orion report. Don't call the part a live region to silence it: a screen reader would read every tick.

**It takes a while on a big page** (minutes, with many views, menus and panels) and prints each page when that page is done. While you work, `--static` answers in seconds.

**A password in the address** (decision 0148). It fails a named password field in a form without `method="post"`, read from the markup, so also
with `--static`. Write the method even when a script takes the send over: the script may not have loaded.

**What a person sees** (decision 0144). It fails:

- words over a picture (an image, a video, a canvas, a background picture or gradient) under 4.5:1, or 3:1 when large, measured on the picture's own
  pixels where they are worst for the words. Put a scrim between, give the words their own surface, or keep them on a part of the picture
  that stays plain at every width;
- sideways scroll, a split word or figure, a cut word or a control too full at 320, 768, 1024, 1440 and 1920, in every view;
- a page that moves while it loads: a layout shift over 0.05 with its scripts held back until the page has drawn itself. Keep the place
  of what a script fills: its first rows in the markup, a `min-block-size` while it is `:empty`, a skeleton of the same size, `width` and `height`
  on images. What a script hides at once is written `hidden`. On a page with a board write `data-rail="collapsed"` on `<html>`, or `data-expand="off"` on the rail;
- a line of the app's own script that makes the browser lay the page out more than 12 times when the page's content is put in: it reads a size
  right after something was written, once for each copy. The message names the line. Read every size first, then write (`S4.util.measure`);
- an assistant's thread in a live region, an approval answered OK, Yes, Allow or Approve, a composer with no submit button to be Stop (decision 0149; `app-rules.md`, "An assistant in a tool");
- a pane of a split under 200 px wide beside another, which is what a split inside a split comes to (decision 0147): use a workspace;
- a view that fills the window (`data-fill-view`, decision 0146) with more in it than fits and no part of it that scrolls: give the long part
  `data-fill-view` too;
- a picked block of cells (`data-cells`, 0146) under 1.8:1 from its row or with words under 7:1: the checker picks a block in each such table itself.

It warns when the page's words wait for its scripts, when the first words take over a second, and on an app rule that uses one of Orion's
internal `--_` names (they are short in the `.min.css` files, so the rule does nothing there; a `--_` name the app both sets and reads is fine). The line under each page
says when its first words could be read, how much it moved and what its content costs.

It also warns on more than one filled action on the first screen (0070), on an app's own slow `:has()` on the shell, a view, a list or a table, with what to write instead (0138), and fails a control whose content is wider than its box and any direct `clipboard.writeText` or `clipboard.write` (decisions 0073, 0099): copy with `S4.util.copy(text, { done: 'Link copied' })`, which never rejects and says when the browser refused. A nav tab's hover is the selected highlight's box. A collection that selects several (aria-multiselectable, a select column, data-selectable) must be driven by Orion's selection model (decision 0078). An app's own grid names its column (`grid-template-columns: minmax(0, 1fr)`), and trailing or meta text wraps (it never truncates or widens the page). A dialog or inline confirm (`.s4-confirm`) that asks "Are you sure?" or answers OK, Okay, Yes, No, Sure or Confirm fails (decision 0120; the words are in `writing.md`).

It fails a chart with no table of its numbers (a bare `data-no-table`; `data-no-table="#id"` must name a table on the page) and a chart drawn by hand in SVG whose marks have fixed colors: draw it with `.s4-chart` (decision 0118).

It fails a selected row (list, tree, menu, combobox, a checked or picked table row) tinted with the accent, under 1.8:1 from
what it sits on or with words under 7:1, and a row whose fill changes with no State (decision 0124: rows wear the tab's
strong neutral); a button, chip or FAB whose corners are all 0 (never sharp); a current nav destination whose focus ring is
painted under the highlight or whose icon's duotone part is under 3:1 on it; in Mono, a current destination, step or page
under 1.5:1 from a pick or the filled main button (decision 0130: where you are wears Mono's mid gray, not a pick's black). On glass a picked row must be solid (no
see-through fill), 3:1 from the glass over the worst backdrop, its words 7:1 (decision 0125: the inverted neutral).

The browser's own parts (decision 0127; the 1280 pass shows the classic scrollbars of a Windows or Linux desktop): it fails a
link drawn in the browser's own blue (links in running text are the accent; don't revert their color), a tap flash at 390, a
field that loses its own fill when the browser autofills it (don't reset Orion's `:autofill` rule; an inset box-shadow is
allowed in app CSS only on an `:autofill` selector), a page that scrolls behind a modal, and a view switch that shifts the page
sideways (keep the root's `scrollbar-gutter: stable`). A disabled pick on glass needs its words 1.5:1 on the pick. It warns on
`title=""` on an Orion control in an app (use `data-tooltip`), a plain `<form>` that leaves its messages to the browser's
bubbles (use `.s4-form`), and a raw `<progress>`, `<meter>`, date, time or range input (use Orion's).

The scrollbar and the selection (decision 0134, in the same 1280 pass): it fails a scroller whose scrollbar is not Orion's 10px
room (an app's `scrollbar-color`, `scrollbar-width` or own `::-webkit-scrollbar` size brings the browser's bar back), a pane that
scrolls up and down with no scrollbar at all, the pill under the pointer under 3:1 on what it sits on, a room that changes under
the pointer, a pill that starts inside a rounded scroller's corner (set `--s4-scrollbar-clear: calc(<corner> / 2)` on a rounded
scroller of your own), and selected words under 4.5:1 on their fill or a selection fill under 1.15:1 from the page or a pane it sits on. Its
lint fails a painted scrollbar track, every scrollbar hidden and a scrollbar room that grows on hover; it warns on
`scrollbar-color` or `scrollbar-width: thin` in the app's CSS and on a `::selection` that is not the theme's selection tone.
`data-scrollbar="system"` on a region is the way to the browser's own scrollbars on purpose.

On a site page (`body.s4-site`) at 390 it fails anything you tap that is under 44 by 44 (a link inside running text
aside; a button's 48px hit area counts) and a field with text under 16px, which Safari zooms into (decision 0121). It opens
the header's menu and fails more than one filled action showing with it open: the menu never repeats a kept action (0070).

It fails an icon of 24px or under that draws a piece of its one shape in the half tone (decision 0128: such icons are drawn whole;
forcing the half tone back on a heart makes it half filled), and a badge whose number lands on what sits beside its icon. It
warns on a label with a small word capitalised in its middle ("Mark As Paid"; Title Case keeps a, an, the, and, or and the
short prepositions lowercase there, `writing.md`). A label in another language is held to that language's own case, by the nearest
`lang`: "Marquer Comme Payé" in French and "Konto Und Zahlung" in German are English habits and are warned about. In French, Spanish,
Portuguese and Italian it goes by the plain words of the language (Comme, Cambios), so a name (Ana García, Buenos Aires, Microsoft Teams)
is left alone. Other languages with capitals are yours to read, and a script without capitals has nothing to get wrong.

It fails a page, or a part of one, whose `lang` is written from right to left (Arabic, Hebrew, Persian, Urdu) but stands left to right, and the
reverse: write `dir` beside `lang`. A few words inside a line need only `lang`, and one word alone (العربية on a language button) is
only warned about. With no browser it reads the `<html>` tag, and passes a page whose script has to do with `dir`.

Also check by eye: one filled button per area, Title Case labels, status words, the nav bar on a phone and the rail on a
desktop, and both themes.

## Options

- `--out dir` saves the screenshots somewhere else (default `./s4-check`).
- `S4_CHECK_JOBS=1` looks at one size at a time (it looks at up to three side by side, on a machine with cores to spare).
- `--chromium=<path>` uses any installed Chromium.
- It lints only the app's own CSS (never Orion's `@layer s4.*` blocks), a single-file build too.
- A lean page: `node <skill>/scripts/packs.mjs page.html` lists the packs it needs, in the order to link them; the checker
  fails one that links too few, and warns on a pack nothing uses. Names in comments count for nothing, an attribute that
  belongs to one component (`data-today` on `.s4-month`, `data-stack` on `.s4-chart`) counts only with that component, and
  a date field (`<input type="date">` in a text field) needs the inputs pack. On a website it says whether the site
  bundle holds what the page uses (`sites.md`), and names the scene pack and the character. It exits 1 while a page links too few: that is its answer, not a crash.

## What it cannot see

The checker proves contrast, overflow, motion frames and the CSS rules. It cannot judge whether the app kept its own
screens and elements (decision 0053), whether a list has its loading, empty and error states (0051), whether a
reading of one item is a page and not a dialog (0050), or whether labels say what happens. Those are the rules SKILL.md
lists first; look for them yourself.
