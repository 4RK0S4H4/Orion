# 0127: The browser's own parts, groundwork and quick wins (2026-12-20)

**Status:** built in round 131 from GitHub #35 (the owner's new focus: Orion owns the places where the browser's own UI still
shows through, such as the scrollbar), phases 0 and 1 of [`plans/browser-parts.md`](../plans/browser-parts.md). Session
decisions; no lab. Amends [0104](0104-lessons-from-the-first-real-app.md)'s shadow ban by one exception (autofill). The
scrollbar's look and the text selection color are the owner's lab (GitHub #36) and are not built here.

## Phase 0: groundwork
- **Room in the site stylesheet, honestly.** The minifier writes a spring's `linear()` easing without its stops when they sit
  evenly (0, 2.5%, 5% ... 97.5%, 1): CSS Easing places stops that have no input evenly between their neighbours, the first at
  0% and the last at 100%, so it is the same curve. Any other spacing is left as written. Site stylesheet 45053 -> 43602
  bytes gzip (1451 won), core 42137 -> 40703, tokens 15.1 -> 14.4 KB. No budget changed and nothing else in the output did.
  Proof: `tests/regress.mjs` samples all 24 springs at 161 points of the same animation, as `tokens.css` writes them and as
  the site and core bundles do; they agree to 1e-6 (the precision of a computed opacity); the existing suites run on the
  minified bundles unchanged.
- **Checks that see scrollbars.** Playwright starts Chromium with `--hide-scrollbars`, so no check ever saw one.
  `launchOptions(name, { scrollbars: true })` drops the flag (`ignoreDefaultArgs`); the page checker's 1280 light pass and
  the production suite's Chromium 1280 light pass run in a browser that draws the classic scrollbars of a Windows or Linux
  desktop (15px). The 390 dark phone pass stays without (a phone's scrollbars overlay), so its screenshots stay comparable.
- **The rule written down:** `docs/spec.md`, "The browser's own parts": what Orion owns, paints, and leaves native on purpose.

## Phase 1: quick wins
- **Links in running text** (a link that is no Orion component) are the accent, underlined 1px at 0.2em, 2px under the
  pointer, and a step toward the text color while pressed (`color-mix` 70% accent, 30% `on-surface`), in State. Twelve
  component pages drew the browser's blue (lavender in dark). Prose's own link rule is gone; base.css draws them.
- **No tap flash:** `-webkit-tap-highlight-color: transparent` on the root (it inherits); a link answers with its press state,
  everything else with its state layer.
- **The caret** of a bare input, textarea or editable region is the accent (Orion's fields keep their own), and **a native
  checkbox, radio, range or progress** an app writes takes `accent-color` from the theme instead of system blue.
- **Autofill:** a field the browser fills keeps its own fill and words. The browser paints its autofill color with an
  `!important` background no page can change, a square inside the round field; `:is(.s4-text-field, .s4-search) > input:is(:autofill, :-webkit-autofill)`
  lays the field's fill over it as `box-shadow: inset 0 0 0 100vmax var(--_bg)`, keeps the words `on-surface`
  (`-webkit-text-fill-color`) and drops Firefox's filter. **This is the one box-shadow 0104's ban allows:** it draws no
  shadow, it covers a paint. The page checker's lint allows an inset box-shadow in app CSS only when every selector of its
  rule is an `:autofill` one. No tint marks the filled field: the value shows it.
- **Number spinners** are hidden in a plain text field (Up and Down still step; the number field has its own + and -), and
  **the search ×** the text field removed has an Orion clear button in its place (an icon button text-field.js adds to a
  `type="search"` field with no trailing button: shown while there is text, it empties the field, fires `input` and puts the
  cursor back, as the search bar's does).
- **`::target-text`** (the words a `#:~:text=` link points at) wears the accent's container pair. When the owner picks the
  selection color (GitHub #36), it follows that.
- **A stable gutter in app shells:** `scrollbar-gutter: stable` on the root of a page whose body holds an `.s4-app`, where
  there is a pointer (`@media (hover: hover)`), so a view that grows past the window never shifts the shell 15px sideways
  on Windows or Linux. Overlay scrollbars (macOS, iOS, Android) take no room, so nothing changes there. Not on a touch screen
  (a gutter there only narrowed a phone-sized desktop test by 15px), not in a desktop window (`data-window` never scrolls
  as a whole; the gutter left a 15px strip beside its title bar, so Close was not in the window's corner), not on a website:
  with the gutter Chrome sizes `vw` without it once styles are worked out again, so the fluid site type reflowed by a pixel
  at the first click (the scrollbars pass caught it on the landing, pricing and hub pages).
- **A modal locks the page:** `html[data-s4-modal] { overflow: hidden }`; core.js writes `data-s4-modal` on `<html>` while
  a `dialog:modal` is open, watching every element's `open` attribute (so a dialog an app opens with its own `showModal()`
  locks too): `page`, or `window` in a desktop window. Not `html:has(dialog:modal)`: with a `:has()` on the root every
  element sits under a `:has()` subject, and the speed check measured a button group tap on the dashboard restyling about
  a hundred list rows, icons and avatars three times (188 elements a tap became 477; 0126's budget is 350). The wheel or a finger outside a modal dialog or panel
  no longer scrolls the page behind the scrim. While it is locked the page keeps the scrollbar's room where there is a
  pointer (`scrollbar-gutter: stable`; not in a desktop window, which has no scrollbar and whose Close must stay in its corner), so nothing behind the
  scrim shifts 15px (the scrollbars pass caught every component page with a dialog doing it). A modeless panel (`data-modeless`) is
  not `:modal` and leaves the page live. The phone panel's swipe down is its own touch drag and still closes it.
- **Orion tooltips instead of `title`:** a collapsed nav rail's items and milestones carry `data-tooltip` (the glass
  tooltip, on hover, keyboard focus and a long press) instead of `title` (the browser's gray box after a second, never on
  focus). Document tabs never wrote one (the full name is in the All Tabs menu), so nothing changed there. tooltip.js shows
  nothing for an element whose tip was taken off (an expanded rail).
- **Forms:** no new code (`.s4-form` already turns the browser's bubbles off and shows Orion's field errors); the page checker
  warns on a plain form that would show them.
- **The Electron example** shows the system's edit menu on a right click in a field or on selected text: spelling
  suggestions, Undo, Redo, Cut, Copy, Paste, Select All. Orion's own menus (`data-context-menu`) keep app objects.
- **Installed apps:** an app shell adds `interactive-widget=resizes-content` to the viewport where the browser knows the key
  (app.js, Chromium: `navigator.virtualKeyboard`), so on Android the keyboard shortens the window and a bottom panel or the
  nav bar stays above it, as on an iPhone. It is not written in the templates' meta: Safari reports an unknown viewport key
  as an error on every load (the WebKit suite caught it). A website leaves it out. The installed web app example adds `mobile-web-app-capable`, `apple-mobile-web-app-capable` and
  `apple-mobile-web-app-status-bar-style: default` (the page starts under the status bar's own band; `black-translucent`
  would draw white status words over a light page).
- **Left native on purpose** (written in the spec so nobody "fixes" it): the overlay scroll indicators of iOS and macOS,
  scroll momentum, rubber-band and pull-to-refresh, the browser's context menu outside `data-context-menu`, the OS file
  chooser and camera sheet, the iOS keyboard and its accessory bar, the spelling underline, iOS text selection handles and
  the long-press callout outside direct manipulation, the drag ghost in content, the native `<select>` and date input under
  Orion's menus and calendars, and the iOS date wheel as the no-script fallback.

## Also (GitHub #40, item 1)
A disabled, selected list row on glass kept the dimmed `on-surface` words of an ordinary disabled row on 0125's solid
inverted pick: dark on dark, about 1.1:1. A disabled pick now dims the pick's own word color (`--_pick-on`, so on glass
`inverse-on-surface` at the disabled opacity: 3.1:1 light, 2.1:1 dark in Mono, where it was 1.1 and 1.0); off glass nothing changes. The menu and the combobox already did.

## What the scrollbars showed
The first CI run with scrollbars on found: the stable gutter left a 15px strip beside a desktop window's title bar, so Close
was not in the window's corner (fixed: the gutter is an app shell's, never a window's or a website's, see above); every
motion check counted the page's own scrollbar thumb, which changes at once when a page grows or a modal locks it; a table
wrap's scrollbar made its cells read as tucked into its corner; a collapsed desktop rail whose rows overflow showed a thin
scrollbar that took 11 of its 60px, cut its rows' badges and reflowed them as the edge moved (fixed: the rail's items hide their
scrollbar as the rail itself already did, and scroll with the wheel, a finger and the keyboard; #36 may bring a painted thumb
back). Native scrollbars are the browser's chrome until the scrollbar look is built (#36, #37): the
motion pictures leave out every scrollbar's strip (midmotion.mjs), nested corners are measured to the area the content scrolls
in (the suite's corner audit), and a round thing under a scrollbar, or at the edge of a row that scrolls sideways (a board's
lanes), is not a box's edge cutting it (the motion shape check).
What a classic scrollbar covers, and its square track in a round corner, is #37's to draw.

## Checks (each with a known-bad page in `tests/fixtures`)
`skill/orion/scripts/native.mjs`, in the page checker (and its link rule in the production suite):
- errors: a link in the browser's own link color (`bad-link-unstyled.html`), a tap highlight at 390 (`bad-tap-flash.html`), a
  field that loses its fill when the browser fills it, read by applying the page's own `:autofill` rules to the field
  (`bad-autofill-box.html`), the page behind a modal scrolling on the wheel (`bad-modal-scroll.html`), a view switch that
  shifts the page sideways with scrollbars showing (`bad-scroll-shift.html`, in check.mjs's view pass), a disabled pick on
  glass whose words are under 1.5:1 on it (`bad-glass-pick-disabled.html`, silent.mjs's rows);
- warnings: `title` on an Orion control in an app (`loud-title-tooltip.html`), a plain form with a required field or an Orion
  input that sets a custom validity (`loud-native-bubble.html`), a raw progress, meter, date, time or range input
  (`loud-native-controls.html`).
- The production suite: every page's links (no browser blue), and in each engine a modal panel at 390 that locks the page
  (root overflow hidden, the wheel moves nothing), closes with a swipe down (touch events, as a finger sends them; WebKit is
  Safari's engine) and gives the page back where it was.
- `check:motion`: a rule that styles `html`, `:root` or `body` itself by a `:has()` over its descendants
  (`bad-has-root.html`; a child chain like `html:has(> body > .s4-app)` and a `body:has(...)` that only scopes a later part pass).

## Bends
- One `box-shadow` (autofill), recorded above as 0104's only exception.
- An app shell keeps its page gutter even when its view is short: on Windows a 15px strip of the page color sits where the
  scrollbar would be. The rail's items show no scrollbar (they scroll by wheel, finger and keyboard).
- The modal lock needs the runtime (core.js writes the attribute); a page that loads only orion.css scrolls behind its modal.

## Not built here
The scrollbar's look, the text selection color (the lab, GitHub #36, then #37), a glass select without a script, and the raw
date input's own glyph and focus color (phase 4 of the plan).
