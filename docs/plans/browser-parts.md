# Where the browser still shows through: an inventory and a plan

Research for the owner's next focus: "replacing elements from browser elements, like having our own scroll bar".
Orion 2.2.1 (round 129), read on 2026-12-20. Nothing was changed in the repo.

**How this was checked.** I grepped `components/`, `skill/orion/scripts/` and `tests/fixtures/`, read `docs/spec.md`,
`CONVENTIONS.md` and `ROADMAP.md`, and rendered 9 pages (dashboard, list-detail, data-table, desktop-app, settings,
sign-in, chat and docs templates, plus the Showcase) in Chromium at 1280 light and 390 dark. Then I rendered them again
with the scrollbars switched back on.

**What matters most.** Playwright starts Chromium with `--hide-scrollbars`. The page checker, `npm test` and every
screenshot a session has sent therefore show no scrollbars at all. That is why nobody has caught them: Orion has never
looked at one. With scrollbars on, the data-table template at 1280 shows two full-width gray classic scrollbars side by
side (the page's and the table's). The docs template shows a gray scrollbar with arrow buttons inside its sticky nav. The
desktop template shows three thin tracks at all times. Selected text is the system blue on every page, even on the green
and terracotta brands.

---

## 1. Inventory

Status key: **Owned** means Orion draws its own. **Styled** means the native part is painted with tokens. **Partly**
means some places are covered and others are not. **Native** means nothing is done. **Native, on purpose** means it
should stay that way.

| # | What | Today | Where |
|---|---|---|---|
| 1 | **Page scrollbar** (root) | **Native.** `scrollbar-width/color: auto`: the classic 15px gray gutter on Windows and Linux, with arrow buttons on Linux. Overlay on macOS and iOS. No `scrollbar-gutter`, so a view that grows past the window shifts the layout sideways by 15px on Windows. | nothing in `base.css` |
| 2 | **Pane, list and split-pane scrollbars** | **Partly.** `scrollbar-width: thin; scrollbar-color: outline-variant transparent` inside `.s4-app[data-window]` only (`desktop.css:44`), plus nav-rail, combobox and board. Everywhere else they are native (layout split panes, dialog and sheet bodies, palette list, menus that scroll, site docs nav). | `desktop.css`, `nav-rail.css:97`, `combobox.css:27`, `board.css:29` |
| 3 | **Table scrollbars** | **Styled** (thin, outline-variant, `scrollbar-gutter: stable` on the virtual wrap; `table.js:75` allows for the gutter). The thumb is `outline-variant` on surface, about 1.6:1. It is hard to find, and it fails the 3:1 a control you can drag needs. | `table.css:35, 328` |
| 4 | **Code blocks** | **Styled** in `.s4-code` (thin, outline-variant). **Native** in `.s4-prose pre`, which is what the docs template uses. | `code.css:72`, `prose.css:73` |
| 5 | **Horizontal rows** (chips `[data-scroll]`, tabs, doc tabs, status bar, nav-bar pills, filter rows, table head in virtual mode) | **Owned.** The scrollbar is hidden (`scrollbar-width: none` plus `::-webkit-scrollbar{display:none}`) and an edge fade is the cue (0104, 0105). Keep this. | chip, tabs, doc-tabs, statusbar, nav-bar, filter |
| 6 | Scrollbars **inside glass** (menus, palette, combobox list, dialog and sheet bodies) | **Native or thin.** A square classic track cuts the rounded glass corner and is the one opaque gray thing on the glass. | — |
| 7 | **Select dropdown** | **Owned.** `text-field.js` swaps in the glass menu and keeps the native `<select>` underneath for forms. `showPicker()` is the fallback with no menu script. This is in the site bundle too. | `text-field.js:24` |
| 8 | **Date picker** | **Owned** with the inputs pack (glass calendar; the native input stays, `data-s4-native`). **Native** without it: the Chrome mm/dd/yyyy segments, a calendar glyph, and segment focus in the system Highlight. The lean core shows that. | `date-picker/` |
| 9 | **Time** | **Owned** (the time field is a text input with a glass list). A raw `type="time"` in a text field is native. | `time-field/` |
| 10 | **Color** | **Owned** (`color-field`, which styles its own native hue range). | `color-field.css:50` |
| 11 | **File input** | **Owned trigger** (the `.s4-upload` zone; the input is `display:none` and opens the OS chooser). The chooser stays native, on purpose. | `upload.css:14` |
| 12 | **Number spinners** | **Partly.** The number field is owned. A plain `.s4-text-field > input[type=number]` (used in `form.html`) still shows Chrome's up/down spinner on hover. Only the slider's head hides them. | `slider.css:180` |
| 13 | **Search clear (×)** | **Owned** in `.s4-search` (`.s4-search-clear`). In `.s4-text-field > input[type=search]` the native × is removed and **nothing replaces it**. | `text-field.css:99` |
| 14 | **Range** | **Owned** in `.s4-slider` (extras pack) and the color field. A raw range outside them gets the native blue, because `accent-color` is `auto`. | `slider.css:248` |
| 15 | **Checkbox, radio, switch** | **Owned** (the native input underneath takes the click; GitHub #18). A raw checkbox outside them gets the native blue. | checkbox, radio, switch |
| 16 | **Text selection** (`::selection`) | **Native.** It is the system blue (Chromium `#3367d6`-ish, macOS accent, Windows blue) whatever the seed. It is only set in the code field, where it is made transparent. | `code-field.css:29` |
| 17 | **Caret** | **Styled** in fields (`--_caret`), search (primary), tag input and code field (transparent). A bare `textarea` or `[contenteditable]` uses the text color. | text-field, search |
| 18 | **Autofill** (`:-webkit-autofill`, `:autofill`) | **Native.** Nothing in the repo handles it. The input is `background: transparent` inside the field's rounded fill, so Chrome paints its pale blue (dark: slate) as a **square box inside the round field**, and its text color can drop below 4.5:1 in dark mode. | none |
| 19 | **Validation bubbles** | **Owned** in `.s4-form` (`novalidate`, its own messages). Several inputs (combobox, color, time, number, tag, upload) call `setCustomValidity`, so in a plain `<form>` without `.s4-form` the browser's yellow and gray bubble shows those messages. | `form.js:66` |
| 20 | **Focus ring** | **Owned** (token outline that fades in, 0110; no ring on a tap, round 0061). | `base.css:48` |
| 21 | **`title` tooltips** | **Partly.** `.s4-tooltip` is owned glass, but three components still write `title`: a collapsed nav rail (`nav-rail.js:31`), doc tabs (full path) and milestones (`milestones.js:23`). They show the OS tooltip box after about 1s. The checker accepts `title` as an icon-only name (`check.mjs:243`). | — |
| 22 | **Context menu** | **Native, on purpose**, with opt-in owned menus (`data-context-menu`: right click, long press, Shift+F10; the tree). **Gap:** the Electron example has no context menu at all, so right-clicking a field in an Orion desktop app gives no Cut, Copy or Paste. | `desktop.js:85`, `examples/electron/` |
| 23 | **Tap highlight** (iOS and Android) | **Partly.** Transparent only on the state-layer components (`base.css:140`). Everything else shows the system flash with square corners: prose and site links, `label`, `summary`, an app's own buttons, nav items not in the list. The computed body value is `rgba(0,0,0,.18)` on desktop and `rgba(51,181,229,.4)` on Android Chrome. | `base.css:140` |
| 24 | **Overscroll and pull-to-refresh** | **Native, on purpose.** The window scrolls so the browser chrome collapses and pull-to-refresh works (`app.css:10`). Panes and dialogs use `overscroll-behavior: contain`, and `data-window` uses `none`. **Gap:** a modal dialog or sheet does not lock the page, so the wheel or a finger outside the card scrolls the page behind the scrim. | app, desktop, dialog, sheet |
| 25 | **Scroll snapping** | Only the board (`x proximity`). That is fine: snapping is a component choice, not chrome. | `board.css:28` |
| 26 | **Drag image** | **Native.** It is off in window chrome (`-webkit-user-drag: none`). Reorder uses pointer events, so no native ghost appears. Keep it native in content (dragging a link out is a platform feature). | `desktop.css:51` |
| 27 | **Long-press callout** (iOS) | Off where direct manipulation lives (`-webkit-touch-callout: none` on reorder and selectable). Otherwise native, on purpose. | `direct.css:38` |
| 28 | **Placeholder** | **Styled** (on-surface-variant at 0.85, 4.5:1, 0044). | text-field, search, tag-input |
| 29 | **details/summary marker** | **Owned** in the accordion and the inspector (marker hidden, own chevron). A bare `<details>` in prose keeps the native triangle. | `accordion.css:40` |
| 30 | **`::backdrop`** | **Styled** (scrim token, animated by `motion.js`; none for anchored questions and print). | `dialog.css:46`, `sheet.css:36` |
| 31 | **`[popover]` UA style** | **Owned** (menu.css resets it; the WebKit workaround is noted). | `menu.css:35` |
| 32 | **progress and meter** | **Owned** as `div.s4-progress` and `.s4-meter` (role progressbar). A raw `<progress>` or `<meter>` an app writes is native (green or blue bar). No templates use them. | — |
| 33 | **theme-color and status bar** | **Owned.** `core.js:329` writes `meta[name=theme-color]` from `surface` and follows the theme and the scheme. Missing: `apple-mobile-web-app-status-bar-style` and `mobile-web-app-capable` for installed iPhone apps (the installed-web-app example has a manifest only). The viewport has no `interactive-widget=resizes-content`, so on Chrome Android the keyboard covers bottom sheets and the nav bar instead of resizing. | `core.js:329` |
| 34 | **iOS keyboard accessory bar** | **Native, on purpose.** The page cannot remove it. `enterkeyhint` and `inputmode` are the levers, and Orion already uses `inputmode`. | — |
| 35 | **color-scheme** | **Styled** (tokens write `color-scheme` per mode and per `data-theme` scope, so native parts flip to dark). This is why the leftover native bits at least match light and dark. | `tokens.css:12` |
| 36 | **Print** | **Owned** (`print.css`: paper white, chrome hidden, glass solid). | `base/print.css` |
| 37 | **Scroll-to-text highlight** (`::target-text`) | **Native** (Chrome's purple or yellow on `#:~:text=` links). It matters for sites and docs. | none |
| 38 | **Spelling and grammar underline** | **Native, on purpose.** Fields that hold codes turn `spellcheck` off (combobox, time, color, password, code, tree rename). | — |
| 39 | **Accent on native controls** (`accent-color`) | **Native** (`auto`). Any stray native checkbox, radio, range or progress is system blue and ignores the seed. | none |

---

## 2. What Orion should do with each

### Own it with a native paint (CSS, tokens only): the bulk of this work

**Scrollbars (1 to 4, 6).** This is the biggest visual payoff and the owner's headline request. My position:

- **No JavaScript scrollbar.** Libraries of the OverlayScrollbars or SimpleBar kind wrap content in extra elements and
  run scroll and resize listeners. They break or fight `position: sticky` (the top app bar, table headers, the docs
  nav), scroll anchoring, middle-click autoscroll, find-in-page reveal, iOS momentum, the virtual table's measurements
  (`table.js` reads the gutter) and `S4.table`'s "scrollbar that never jumps" promise. They also add per-frame work at
  exactly the moment the owner already feels lag. On iOS and macOS they replace a scroll indicator that is already
  right. Orion's rule is "native elements underneath every custom control", and a JS scrollbar is the opposite of that.
- **Paint the native scrollbar instead.** There are two engines, and both are needed:
  - **Chromium and WebKit** (Chrome, Edge, Electron on the owner's Windows desktop, macOS Safari when set to "always
    show"): `::-webkit-scrollbar`, `-thumb`, `-track` and `-corner`. This is the only way to get Orion's shape: a
    **round pill thumb inset from the edges** (a transparent border plus `background-clip: padding-box`), **no arrow
    buttons**, a **transparent track**, and a track that clears rounded corners (`::-webkit-scrollbar-track { margin-block: <corner> }`,
    which is what fixes scrollbars inside glass menus and dialogs).
  - **Firefox:** `scrollbar-width: thin; scrollbar-color: <thumb> transparent`, behind
    `@supports not selector(::-webkit-scrollbar)`.
  - **The trap:** since Chrome 121, an element where `scrollbar-width` or `scrollbar-color` applies **ignores**
    `::-webkit-scrollbar`, and `scrollbar-color` is inherited. The `scrollbar-width: thin` and `scrollbar-color` lines in
    table, code, desktop, board, nav-rail and combobox must go in the same round, or those elements keep the old look.
    The hidden rows (`scrollbar-width: none`) stay as they are. This also frees a few hundred bytes.
- **The honest limit:** pure CSS cannot make a classic scrollbar overlay the content. `overflow: overlay` is gone
  (an alias of `auto` since Chrome 114). On Windows and Linux every scroller keeps a gutter, even with the thumb
  invisible. Orion should make that gutter a fixed token width (`--s4-scrollbar-size`, about 10px), transparent, with
  the thumb drawn inside it. **Only the thumb's paint changes on hover, never the gutter's width**, so nothing reflows.
  On macOS and iOS the system's overlay indicators stay, and Orion paints them where the engine allows.
- **Showing it.** You can only wheel or trackpad-scroll what is under the pointer, so a thumb that shows while the
  pointer is over the scroller acts like "appears while you scroll" for mouse and trackpad. It needs no script:
  `.pane:hover::-webkit-scrollbar-thumb` (Chromium repaints it). Keyboard scrolling without hover would not show it.
  A small optional script could add that: one passive, capture-phase `scroll` listener on `document` that sets
  `data-s4-scrolling` on the scroller only when the state changes, about 250 B. The page root is always under the
  pointer, so the root thumb is effectively always on and should be the quiet resting paint.
- **Motion.** The thumb fades in and out in the State pattern (color only). Chromium does not reliably transition
  `::-webkit-scrollbar-thumb` colors. The usual trick (a registered `@property` color the thumb reads, transitioned on
  the scroller) has to be **proven in the lab before it is promised**. If it cannot be proven, the appearance is
  instant. That is acceptable because it is system chrome, but it bends "nothing just changes" (0093), and the record
  must say so. Reduced motion makes it instant.
- **Colors.** The thumb is a mix of `on-surface` (`color-mix`, tokens only): quiet at rest (about 30% to 40%) and
  **at least 3:1 against its surface when the pointer is on the bar or dragging it**. Today's `outline-variant` is about
  1.6:1. On glass it uses the glass's own text color, so `check:glass` can prove it over the worst backdrop. With
  `prefers-contrast: more` it is the strong paint at rest.
- **The page gutter.** Set `scrollbar-gutter: stable` on the root in app shells. That stops the 15px sideways jump on
  Windows when a view switch changes the page's height. It does nothing on overlay platforms. Also add
  `html:has(:modal) { overflow: hidden }`; with the stable gutter nothing shifts (this is item 24's gap).
- **Forced colors and print.** Wrap the whole paint in `@media (forced-colors: none)` so Windows high contrast keeps
  system scrollbars. Print hides scrollbars already (`overflow: visible`).
- **Opting out (extend, never fork).** Orion's rules sit in `@layer s4.base`, so an app's own unlayered `scrollbar-*`
  or `::-webkit-scrollbar` always wins. Add one listed dial for regions: `data-scrollbar="system"` puts the browser's
  own back (through `S4.theme.dials`, like every dial, never on one component). There is no second scrollbar component
  and no wrapper markup. Every scroller keeps the same element it has today.
- **Support.** `::-webkit-scrollbar`: Chromium (all, including Electron) and Safari. `scrollbar-color` and
  `scrollbar-width`: Firefox 64+, Chrome 121+; Safari has `scrollbar-width` in recent versions but `scrollbar-color` was
  still missing at my cutoff (verify). `scrollbar-gutter`: Chrome 94+, Firefox 97+, recent Safari. Chromium has talked
  about retiring `::-webkit-scrollbar` one day. If it does, the standard properties are already the fallback, so the
  look degrades to a tinted thin bar.
- **Size.** About 0.5 to 0.7 KB gzip of CSS in base and glass, partly paid for by the deleted per-component lines. The
  optional scroll script is about 0.25 KB of core JS.

**Text selection (16).** `::selection` on the root is a fill and its text in a guaranteed pair (both directions, every
scheme: `check:accent` proves 4.5:1 for the text on the fill and that the fill stands off `surface` and the container
tones). On glass and in inverted regions it follows their scope automatically because the roles are scoped. **This is a
look question for the lab:** the seed's selection tone (my pick), the strong neutral, or the system's. My reason for the
accent: a text highlight is a passing piece of feedback, like the caret, and on iOS the handles are tinted anyway; a gray
highlight reads as disabled. It **does bend 0124's "neutral for what you pick"**, which was written for selected rows and
chips at rest, and the record must say so. iOS Safari only partly honors `::selection` (it draws its own highlight and
handles), so this needs a device look. Size about 60 B.

**Caret (17).** `:where(input, textarea, [contenteditable]) { caret-color: var(--md-sys-color-primary) }` in base, so
fields and an app's own editors match. About 40 B.

**Autofill (18).** Keep the field's own look: the field box keeps its fill, and the input's autofill paint is cancelled.
In Chromium the user-agent `background-color` cannot be overridden, so the standard fix is an inset `box-shadow` in the
field's fill plus `-webkit-text-fill-color: on-surface`. That technically uses `box-shadow`, which 0104 bans for
*shadows*. Write it as a documented exception scoped to `:autofill` (and `:-webkit-autofill`), and teach `lessons.mjs`
to allow exactly that selector. To keep the meaning ("the browser filled this"), I suggest a quiet State tint on the
field box (`:has(> input:autofill)`, the fill mixed toward the selection tone). The session can decide this without a
lab. Size about 150 B.

**Accent on stray native controls (39).** `:where(:root) { accent-color: var(--md-sys-color-primary) }`. Any native
checkbox, radio, range or progress that slips through then wears the seed instead of system blue. About 40 B.

**Tap highlight (23).** Move `-webkit-tap-highlight-color: transparent` to the root and give prose and site links a
press state (State pattern, color only), so no tap goes without feedback. The existing fixture `bad-tap-ring` is about
the focus ring, not this. About 80 B.

**Number spinners (12).** Hide them in `.s4-text-field` (`::-webkit-inner-spin-button`, Firefox
`appearance: textfield`). Up and Down still step. The README should point to the number field for plus and minus.
About 80 B.

**Search × in a text field (13).** Either give `.s4-text-field > input[type=search]` the search component's clear button
(text-field.js, a few lines), or document "a search field is `.s4-search`" and have the checker warn on the text-field
form. I prefer the warning, because it adds no code.

**Scroll-to-text (37).** `::target-text` uses the same pair as `::selection`. About 50 B. Support: Chrome 89+; recent
Firefox and Safari.

**Bare `<details>` in prose (29).** Prose's own chevron is the accordion's Bend hinge. Small, and site-only, so it waits
for room in the site stylesheet.

### Own it with an Orion element (behaviour)

- **`title` tooltips (21).** Nav rail, doc tabs and milestones switch to `data-tooltip` (the glass tooltip; the rail
  keeps `aria-label`). The checker warns on `title` on an `s4-` control in an app and points to `data-tooltip`. Keep the
  checker's acceptance of `title` as a *name* for apps, but warn. A few dozen bytes.
- **Validation bubbles (19).** No new code. The checker warns on a `<form>` that is not `.s4-form` and has no
  `novalidate` while it holds a required field or an Orion input that sets custom validity.
- **Electron edit menu (22).** Not a page change. In `examples/electron/main.js`, add the standard edit context menu
  (Cut, Copy, Paste, Select All, and spelling suggestions from `params.dictionarySuggestions`) for editable targets,
  built with Electron's native `Menu`. It is native, matches the OS, and is what a desktop person expects.
  `data-context-menu` stays the way to own the menu for app objects.
- **Native `<progress>` and `<meter>` (32), raw date, time and range inputs in a lean page (8, 9, 14).** The checker
  warns and names the Orion piece (`.s4-progress`, `.s4-meter`, the inputs pack, `.s4-slider`). `scripts/packs.mjs`
  learns that `.s4-text-field > input[type=date]` needs the inputs pack. A warning, not an error, because "the app is
  the app" (0053).

### Leave native on purpose (write it in the spec so nobody "fixes" it)

- **Overlay scroll indicators on iOS and macOS.** They are right already. Orion paints them only where the engine allows.
- **Scroll momentum, rubber-band and pull-to-refresh** on the window (0101 already says momentum is the system's). No
  custom pull-to-refresh.
- **The browser's context menu** outside `data-context-menu`. Taking it over globally breaks Copy Link, Inspect, spelling
  and accessibility tools.
- **The OS file chooser, the camera sheet, the iOS keyboard and its accessory bar, the spelling underline, iOS text
  selection handles and the long-press callout outside direct manipulation.**
- **The drag ghost in content.**
- **The native `<select>` underneath** the glass menu, the date input underneath the calendar, and so on (forms, screen
  readers). `appearance: base-select` (Chrome 135+, the customizable select) is **not** worth it now. Orion's JS menu
  already works in every engine with Orion's Emerge motion, and base-select would be a second select path (a fork).
  Revisit only to give script-free pages a glass select, later.
- **The iOS date wheel**, only as the no-script fallback. With the inputs pack the glass calendar is used everywhere,
  as already decided.

---

## 3. Phased plan

Budget facts (gzip, read from the built files): core CSS **41.93 / 44 KB**, core JS **37.19 / 40 KB**. **The site
stylesheet has 3 bytes of room** (45053 / 45056, per NEXT.md). Everything in phases 1 and 3 lives in `base.css` and
`glass.css`, which the site bundle also includes. The site budget is never raised. So the work starts by winning room.

### Phase 0: prepare (no look change, no lab; one round)
1. **Win about 1 KB of room in the site stylesheet** (dedupe, or move site-only rules that a site page rarely uses).
   Without this, nothing below can land.
2. **Let the checks see scrollbars.** Add a `--scrollbars` mode to `launchOptions` (`midmotion.mjs`) and
   `tests/browser` that drops `--hide-scrollbars` for the **1280 light** pass only, so existing screenshots stay
   comparable. Without this, every rule below is unprovable.
3. Write `docs/spec.md` §13 or a new §12a, "The browser's own parts", listing what is owned, painted and native on
   purpose (section 2 above), so the boundary is a rule and not taste.

### Phase 1: quick wins (session decides; no lab; one round, about 0.4 KB CSS)
Highest payoff for the lowest risk: caret, `accent-color`, tap highlight on the root plus a link press state, autofill
(with the `box-shadow` exception recorded), spinners in text fields, `::target-text`, `scrollbar-gutter: stable` plus
the modal scroll lock, title to `data-tooltip` in three components, the Electron edit menu, and the viewport and
installed-app meta in templates and the skill (`interactive-widget=resizes-content`,
`apple-mobile-web-app-status-bar-style`). One decision record (next free number; 0126 at the time of writing, so check
`origin/main`).

| Rule (checker or suite) | Known-bad fixture | Kind |
|---|---|---|
| A field's autofill paint differs from the field's fill (a suite test forces `:autofill` through a test hook class and compares) | `bad-autofill-box.html` (an app's CSS that resets the exception) | suite error |
| A tap on a link shows a tap highlight (`webkitTapHighlightColor` not transparent at 390) | `bad-tap-flash.html` | error |
| `title` on an `s4-` control in an app | `loud-title-tooltip.html` | warning |
| A plain `<form>` with required or custom-validity fields, without `.s4-form` or `novalidate` | `loud-native-bubble.html` | warning |
| Native `<progress>`, `<meter>`, or a raw date, time or range input in a lean page without its pack | `loud-native-controls.html` | warning |
| Layout shifts sideways when a view switch changes the page height (measure `main`'s left edge before and after, scrollbars on) | `bad-scroll-shift.html` (an app that sets `scrollbar-gutter: auto`) | error |
| The page behind a modal scrolls on wheel | `bad-modal-scroll.html` | suite error |

### Phase 2: the owner's lab (big look questions only)
`explore/native-chrome.html` on `S4Review.page`. The recommended option is A and comes first. The notes field is
automatic.

- **Q1, how the scrollbar behaves on a computer.** A: a thin pill that appears where your pointer is (and while you
  scroll) and fades away, with no track (Recommended). B: always there, quiet, and firmer under the pointer. C: the
  system's own, only tinted.
- **Q2, the text-selection color.** A: the accent's selection tone (Recommended; it bends 0124, as said above). B: the
  strong neutral. C: the system's.
- Optional **Q3, inside glass:** does a scrolling menu show the pill (A) or nothing until you scroll (B)? Ask only if Q1
  is not enough.

**The iPhone problem.** The owner reviews on an iPhone, and iOS cannot show classic scrollbars. A live demo of Q1 would
look the same for every option there. Each Q1 card's Preview should therefore be a short **recorded clip** (Playwright
`recordVideo`, Chromium at 1280 with scrollbars on, a scripted wheel scroll and hover over a pane, a table and a glass
menu), with the live pane under it for desktop review. The motion part of Q1 gets the scrubber (`explore/lib/scrub.js`).
Also prove the fade trick in Chromium before building the cards, and if it can't be proven, offer only what is real.

### Phase 3: build the scrollbar and the selection (one round after the answers)
- **Tokens** (`tokens/src`): `--s4-scrollbar-size` (gutter), `--s4-scrollbar-thumb-size` and
  `--s4-scrollbar-thumb-size-active` (the visual pill, grown through the transparent border, never the gutter),
  `--s4-scrollbar-opacity-rest` and `-active`. Colors are `color-mix` of `on-surface` in CSS, not new color roles.
- **base.css:** the `::-webkit-scrollbar` set plus the Firefox `@supports` fallback, the show rule (`:hover`, plus
  `[data-s4-scrolling]` if Q1 is A with the script), `prefers-contrast`, `forced-colors: none` wrapping,
  `::selection`, and the `data-scrollbar="system"` dial.
- **glass.css:** thumb in the glass text color; the track margin clears the corner.
- **Delete** every per-component `scrollbar-width: thin` and `scrollbar-color` (table, code, desktop, board, nav-rail,
  combobox). Keep the hidden rows.
- **core.js (only if Q1 needs it):** the capture-phase scroll listener, about 0.25 KB. Its timings come from
  `S4.motion.spring` and are never raw ms.
- **Proof (the owner's lag complaint makes this matter):** extend `test:speed` with a scroll benchmark (a 10,000-row
  virtual table and a long page, wheel and keyboard) and fail on a long task or more style recalculation than with
  `data-scrollbar="system"`. Re-run the table's suite with scrollbars visible (virtual rows, pinned columns, the
  never-jumping scrollbar, the end-of-scroll gutter math in `table.js:75`).

| Rule | Known-bad fixture | Kind |
|---|---|---|
| A scroller in an Orion page whose gutter is not `--s4-scrollbar-size`, or that still shows arrow buttons (1280 pass with scrollbars on) | `bad-scrollbar-system.html` (a pane whose app CSS writes `scrollbar-width: auto`) | error |
| The thumb under the pointer is below 3:1 on its surface; on glass, below 3:1 over the worst backdrop (also swept by `check:glass` and `check:accent`) | `bad-scrollbar-faint.html` | error |
| A component or app writes `scrollbar-color` or `scrollbar-width: thin` (it silently disables Orion's paint in Chromium) | `bad-scrollbar-thin.html` | warning (app), error (`components/`) |
| A scrollbar inside glass reaches into its rounded corner | `bad-scrollbar-corner.html` | error |
| `::selection` text below 4.5:1 on its fill, or a fill that does not stand off the surface | `bad-selection-faint.html` | error |
| The gutter width changes on hover (reflow) | `bad-scrollbar-grow.html` | error |

`npm run test:reach` adds forced colors (system scrollbars back), right-to-left (the gutter side follows the platform),
200% text and print. `check:words` and `check:api` cover the new dial. There is a migration entry only if a public name
changes, and none is planned.

### Phase 4: later, only if wanted
- A glass select for script-free pages through `appearance: base-select`, as a progressive layer in Chromium only.
  Only if the owner wants script-free sites; otherwise never, since it would be a second select path.
- The calendar glyph and segment focus color of a raw date input in the lean core (`::-webkit-calendar-picker-indicator`
  as the Orion icon through a mask, and the datetime-edit focus in the selection pair), so pages without the inputs
  pack don't flash system blue.
- `::spelling-error` and `::grammar-error` colors: not recommended. The red squiggle carries a platform meaning.

### Where things live

| Piece | Bundle | Why |
|---|---|---|
| Scrollbar paint, selection, caret, accent-color, tap highlight, autofill, spinners, target-text, gutter, modal lock | **core CSS** (`base.css`, `glass.css`), and so also the **site CSS** | Every page has them. A pack can't style the page scrollbar of a page that doesn't load it. |
| Scroll-reveal script (if chosen) | **core JS** | Same reason; about 0.25 KB of the 2.8 KB headroom. |
| Title to tooltip | the three components' own files (core, desktop, extras) | No new code paths. |
| Checker rules | `skill/orion/scripts/` (a new `native.mjs` next to `cursor.mjs`) | No bundle cost. |
| Electron edit menu, viewport and installed-app meta | `examples/`, `templates/`, the skill's SKILL.md and references | Shell and page head, not the bundle. |

Total bundle cost is about 1 to 1.2 KB of core CSS (inside the 2.07 KB headroom, minus about 0.3 KB of deleted
per-component lines) and at most 0.25 KB of core JS. The site stylesheet needs the same CSS, which is why phase 0 wins
room first.

---

## 4. Risks and open points to verify on devices
- **Fading the thumb in Chromium** is unproven. Prove it in the lab before promising it.
- **iOS `::selection`** may be ignored or only partly honored. Check on the owner's iPhone.
- **Windows Electron** is the owner's real desktop. Windows 11 Chromium draws its own Fluent overlay-ish scrollbars by
  default. Confirm that `::-webkit-scrollbar` still takes over there (it does in Chrome at my cutoff), and check one
  Electron build in the device check (`explore/device-desktop.html`).
- **The modal scroll lock** (`html:has(:modal)`) must not break a sheet's swipe-to-close or the anchored question, and
  WebKit only honors root `overflow: hidden` on recent iOS. Run it on the iPhone.
- **The autofill `box-shadow` exception** must be exactly that one selector, so 0104's ban stays whole.
