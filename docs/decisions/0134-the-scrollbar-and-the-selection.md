# 0134: The scrollbar and the text selection (2026-12-23)

**Status:** built in round 142 from GitHub #37, phase 3 of [`plans/browser-parts.md`](../plans/browser-parts.md): the owner's
answers to the Browser Parts lab (GitHub #36, `explore/native-chrome.html`, round 135), 2026-12-23: question 1 **A**, question 2
**A**. Bends [0093](0093-nothing-just-changes.md) for one step (below) and [0124](0124-one-selection-language.md)'s "neutral for
what you pick" for selected text only. Extends [0127](0127-the-browsers-own-parts.md).

## 1. The scrollbar: a thin pill where you point or scroll (A)

- **Nothing at rest.** Where the pointer is (the scroller under it and every scroller it sits in, so the page's own pill shows
  while the pointer is in the window) and while a scroller scrolls, a round pill fades in, in State, and fades out after.
  "While it scrolls" is `data-s4-scrolling`, which app.js writes on the scroller (on `<html>` for the page) by one passive,
  capture-phase scroll listener: by the wheel, the keys or a finger, and for `--s4-motion-linger` (700ms, a new delay token,
  not a pattern) after the last scroll event. An attribute is written only when it changes.
- **The pill:** the text color (`on-surface`) at 38%, 6px wide, inset 2px in a 10px room (`--s4-size-scrollbar`, a new token);
  no arrows, no track. **On the pill itself, or dragging it,** it firms up to 62% and grows to 8px inside the same room. The
  room never changes, so nothing beside it reflows. Its track stops short of a rounded scroller's corners by
  `--s4-scrollbar-clear` (a new public knob: half the corner on panes, menus, dialogs, panels, the combobox list, tables and
  code blocks; a rounded scroller of an app's own sets it). On glass it is the glass's own text color, as everything is.
- **How it fades.** Nothing on a scrollbar thumb animates in Chromium (round 135's proof), so the paint is a registered color,
  `--_s4-bar` (`@property`, outside the layers): every element transitions it in State (since round 148 only what scrolls, marked
  `data-s4-scroller` by app.js: [0138](0138-quick-in-a-large-app.md)), the thumb reads it with
  `--_s4-bar: inherit`, and it does not inherit, so a scroller inside the one you point at stays clear. Round 142's probe proved
  in CI that this works written once for every element (universal rules, in a layer, inside the media queries, and with the
  dial's `:not()` in front, the thumb's own `:hover` included), and that a scroller with a transition of its own shows its pill
  at once. What never scrolls (words, controls, rows, cells) is left out of the rule that sets the paint, so a pointer moving
  over a list changes nothing there.
- **The bend (0093).** The step to the firm paint, when the pointer is on the pill, is instant: a thumb's own `:hover` cannot
  animate. Recorded here as 0093's one exception for scrollbars; the fade in and out is State, so 0093 holds for the rest.
- **Where.** Only where there is a pointer (`hover: hover`; a touch screen's overlay scrollbars stay the system's) and never in
  forced colors (Windows high contrast keeps the system's scrollbars). With `prefers-contrast: more` or `data-contrast="high"`
  the pill is the firm paint whenever it shows. Right to left puts the bar where the browser does. The 0127 page gutter and
  modal lock are unchanged; the gutter is now 10px.
- **Engines.** Chromium (Chrome, Edge, Electron, Chrome on a Mac too): `::-webkit-scrollbar`, gated by
  `@supports (-webkit-app-region: drag)` (a property only Chromium has). Firefox: `scrollbar-width: thin` and
  `scrollbar-color` behind `@supports not selector(::-webkit-scrollbar)`; it fades the same way and is firm whenever it shows,
  since Firefox cannot tell the pill from the pane under the pointer. **Safari keeps its own scrollbars** (macOS and iOS overlay
  indicators, as 0127 lists among the parts left native on purpose): round 142's CI showed WebKit drawing the pill but unable
  to fade it, taking the Mac's overlay bars away for a room that is always there, and dropping that room when a modal locks the
  page (a 10px shift behind every dialog). The issue asked for Safari too; this is the owner's to confirm (round notes).
- **The Chromium 121 trap.** Any `scrollbar-color`, or a `scrollbar-width` other than `none`, turns `::-webkit-scrollbar` off
  for that element (and `scrollbar-color` for everything inside it). The thin lines in table, code, desktop, board and combobox
  are gone; rows that scroll sideways keep `scrollbar-width: none` behind their edge fade (0104, 0105), and the rail's items
  keep scrolling without a bar (0127). `check:motion` fails a component that writes one.
- **The dial:** `data-scrollbar="system"` on a region (or `S4.theme({ scrollbar: 'system' })`) gives the browser's own
  scrollbars back there; `orion` is the default. Listed in `S4.theme.dials`. The brand dials now carry their own values in
  `core.js` (`v`), which won the dial's bytes back in the site bundle (30706 of 30720 bytes).
- **No script scrollbar,** as the plan said: no wrapper, no listeners per scroller, nothing that fights sticky headers, the
  virtual table, momentum or find in page.

## 2. The text selection: the accent's selection tone (A)

- `::selection` and `::target-text` (the words a `#:~:text=` link points at) wear `secondary-container` with
  `on-secondary-container` words: decision 0063's selection pair, the soft accent tint that rows wore before 0124. In Mono it
  is a light gray (`#d6d6d6`), in dark the strong neutral's gray (`#454545`), as the lab showed. The code field keeps its
  transparent selection.
- **How it is written.** Chromium hands a highlight down from parent to child, so there it sits on the root and on the regions
  that bring their own theme (`data-theme`, `data-accent`, `data-surfaces`, `data-contrast`); Firefox and Safari, which do not,
  read a universal `::selection`. Round 142's speed probe found the universal rule with a token in Chromium restyling about 1.5
  times the elements per tap (the Showcase's nav destination 2565 -> 3993, a virtual table's scroll 16 -> 64): every element's
  highlight then hangs on its own tokens, so each restyle redoes its children. On the root it measured as before (2621, 48).
- **The bend (0124).** 0124 says accent for where you are, neutral for what you pick. Selected text is a passing mark, like the
  caret (already the accent, 0127); a gray highlight reads as disabled. So selected text takes the accent's selection tone; rows,
  chips, menus and tables keep 0124's neutral.
- **Readable.** `check:accent` proves the pair in every seed and variant, tinted, and Mono in the four modes: the words at worst
  6.04:1 on the fill (4.5 needed) and the fill at worst 1.16:1 from the page or a pane (1.15 needed, light amber tonal tinted);
  a container tone as the fill (1.11:1) is the known-bad. **On a soft page** (`data-page="soft"`: the page is
  `surface-container`, panes `surface-container-lowest`) the tone sat 1.10 to 1.13:1 from the page with 139 seeds (the page
  checker found it on the pricing template), so there the fill steps 15% toward its words (`--_s4-sel`, brand.css): it is
  proven on those grounds too, words at worst 4.88:1. In Mono: words 12.34:1 light, 8.19:1 dark, 9.00:1 high contrast,
  11.05:1 dark high contrast; the fill 1.45, 2.01, 8.55 and 10.43:1 from the page. On glass the pair is its own (an opaque
  fill with its own words), so the words keep those numbers; the fill stands 1.31 to 1.44:1 from light glass and 1.31 to 1.87:1
  from dark glass over a white and a black backdrop.

## 3. The numbers on the pill (Mono, measured from the tokens; the lab's measure in Chromium agrees)

| | Light page | Dark page | Light glass over white / black | Dark glass over white / black |
|---|---|---|---|---|
| Quiet (where you point) | 2.41 | 3.21 | 2.39 / 2.11 | 2.27 / 3.22 |
| Firm (on the pill) | 5.02 | 6.69 | 4.80 / 3.73 | 3.54 / 6.53 |
| High contrast (firm, shown) | 6.07 | 7.54 | glass is solid there | |

The firm pill is 3:1 or more everywhere (something you drag); the quiet one is a cue, not a control.

## Checks (each with a known-bad page in `tests/fixtures`)

The page checker, in its 1280 pass with a desktop's classic scrollbars (`native.mjs`), errors: a scroller whose room is not
10px (`bad-scrollbar-system.html`: an app's `scrollbar-color`), a scroller that scrolls up and down with no bar at all
(`bad-scrollbar-hidden.html`), the pill under the pointer under 3:1 on what it sits on (`bad-scrollbar-faint.html`, measured on
screen), a room that changes under the pointer, the pill inside a rounded corner (`bad-scrollbar-corner.html`), selected words
under 4.5:1 or a fill under 1.15:1 from the page or a pane it sits on (on a card, a bar or a band the words carry it) (`bad-selection-faint.html`); warns on a selection that is not the
theme's (`loud-selection-color.html`). Its lint of the app's own CSS errors on a painted track (`bad-scrollbar-track.html`),
scrollbars hidden for the whole page, and a scrollbar room that grows on hover (`bad-scrollbar-grow.html`); warns on
`scrollbar-color` or `scrollbar-width: thin` (`loud-scrollbar-thin.html`, which `check:motion` fails as a component's).
`test:speed` measures the scrollbar's cost with classic scrollbars: wheel turns on a list, a virtual table and a data table,
keys down a page and a pointer sweep across a list, Orion's pill against `data-scrollbar="system"`.

## Not verified

On real devices: Windows 11 Electron, a Mac with overlay scrollbars in Chrome, Firefox on Windows, and iOS `::selection`
(Safari draws its own highlight and handles over most of it).
