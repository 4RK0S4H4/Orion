# Open issues

The owner's critiques, waiting to be worked on. Each has a reference image in `img/`; open the image before starting the
issue. When an issue is done, move it to "Done" with the commit and decision number.

Goal across all of them (owner, 2026-11-14): **look good on both desktop and mobile** (check at 390 and 1280, light and
dark, and ask for an iPhone look).

**First step for all motion issues: a motion lab** ([`explore/motion-liquid.html`](../../explore/motion-liquid.html), answered 2026-11-14, see [0042](../decisions/0042-liquid-ink-motion.md); round 2: [`explore/motion-liquid-2.html`](../../explore/motion-liquid-2.html) for row hover, radio, menu and speed) (owner, 2026-11-14) to confirm that what's built matches what the
owner means by "liquid but subtle", before any motion issue is built. Show each candidate (liquid row hover 7, bending
chevron 11, liquid radio 19, snackbar 28, tooltip 29, menu 31, progress 26/27, skeleton 25) with the scrubber, plus
today's motion for comparison, and ask if the owner needs to explain it differently.

**Motion direction (owner, 2026-11-14):** the general animation theme should be **super subtle but liquidy**, with small
interesting moments (a shape that flows, an icon that bends into the next one) instead of plain fades and spins. Quick
enough to never be in the way, but never looking instant. This amends 0022 (simpler motion): keep its sturdiness rules
(transform and opacity, one transition per element, nothing cloned) unless the owner agrees otherwise; record as a new
decision and show options in a motion lab with the scrubber before building.

## Intake from app sessions

The owner builds his own apps in other sessions with this repo attached. They log Orion problems as GitHub issues
labelled `from-app` (form `.github/ISSUE_TEMPLATE/from-app.yml`) or as entries in [`inbox.md`](inbox.md) on a branch
`issues/<app>-<date>`. A session working on Orion triages them (`CLAUDE.md`, "Working with the owner") and moves inbox entries
here, numbered, with their image in `img/`; a GitHub issue stays on GitHub until it is fixed.

## Motion polish, after the feel page (owner, 2026-12-26)

- **226.** Done 2026-12-30 (round 161, decision 0153). "I want to improve some animations later on such as the menu animation and how it collapses kind of strange with the
  words disappearing and taking a bit for the panel to disappear." Words went first and the empty glass after them (`img/2026-12-26-menu-closing.png`). Now every surface leaves as
  one piece, the way picked in the lab. Proof: `npm run test:closing` fails on the code before and passes in Chromium, WebKit and Firefox, also in pictures taken
  half way, so issue 202 (Safari's engine left the words behind) cannot come back unseen.

- **227.** Open (found 2026-12-26, CI job 160596022194 on 7f0ff87e): "rail moving back, 0%" on the desktop template in WebKit, seen once in 65
  page runs. The whole tree showed in the 0% picture, not only its arrows (the collapsed rail is 60 wide, so arrows and icons are all that fits):
  its 90 ms fade had ended, or had not been held, before the picture was taken. **Not reproduced, so the cause is not known.** Looked for in WebKit in CI and ruled out as a cause:
  200 ms lost after the click, inside the click before the page's own work, inside it after, in every frame, and between the press and the check's
  next question; and 60 runs of the rail on a runner kept busy by six other programs, 30 of them without the hold below. None reported anything.
  **Kept from the search:** the check now holds every transition at the press, not at the first frame. It closes a gap in the check itself (`tests/held.mjs`
  shows the same snap without it, but only with Chromium's clock put forward, so it may not be this one), and it changes no other result. The report now says what the tree was doing: its opacity,
  its animations and the rail's state. **When it comes back:** read that line first. Issue 229's cause (tooltips noted for the wrong page) can't be this one: no
  tooltip lay here. But while looking (CI job 163253144823), a copy of the check without that hold did show this very report in Firefox, with nothing
  imitated, when every frame took 120 ms: the tree at opacity 1, its fade over. With the hold it reported nothing.

- **228.** Open (found 2026-12-26, round 157). One seed of `test:navigate` (1516) failed once in Firefox in CI and passed in later runs. No cause found.

- **229.** Done 2026-12-30, in the check; no component was wrong (found 2026-12-30, CI job 163195644174 on 1e09daa0): "expand opening, 0%" on
  `components/base/themes.html` in Firefox, once in 75 page runs, at 153,428 32x28. **It was never the switch's handle.** It was the rail item's
  tooltip, "Bills", lying over the switch. The check scrolled the page under a resting pointer, so an item of the rail came to lie under it. On a
  slow run its tooltip rose after the picture before and ahead of the press. The check leaves tooltips out, but its list of tooltips was
  one for the whole process, and the suite checks four pages side by side: another page emptied the list between this page's last picture and its
  report. **Shown in Firefox in CI**
  with the check as it was: on a busy runner, three other pages checked beside it and nothing forced, 53 of 100 runs reported this very box, 153,428
  32x28 (job 163253145239); with the wait made longer, 18 of 18, and 0 of 18 with no page beside it (job 163253144823, whose pictures show the
  tooltip there). In the switch nothing changed or ran.
  It could also go the other way: another page's tooltip could cover a real snap. **Now** each page keeps its own list, for each step.
  `tests/held.mjs` fails on the old check both ways (a tooltip reported, a switch that does go at once missed). The "expand" kind no longer takes the
  rail's own `data-expand` for an opener; every real expander is still pressed: 11 before and after (5 at 390, 6 at 1280, over the components, templates and Showcase).

- **230.** Open (found 2026-12-30, round 161, CI job 163275712903 on a1c1f7b6): "view "settings" did not show after its navigation item was clicked" on
  the demo in Firefox at 1280 light, once in 75 page runs. **Not known:** whether the click was lost on its way to the page or the page did nothing
  with it; the message did not say. Looked for: the demo's whole check 64 more times in Firefox in CI, 32 on round 161's code and 32 on main's, none failed, so it
  is not shown to come from round 161 and not shown to be older either. **When it comes back:** the message now says the last press the page heard,
  the address, the view showing and what was open.

## From the Bank Reconciliation app, and two small items (2026-12-19, round 116, GitHub `from-app` issues #18 to #23 and #33)

The owner's React app (no orion.js, Orion 1.2.0 when filed) logged #18 to #23; #33 is the owner's own small item. Triaged for
every app (CLAUDE.md): fixed what was broken, wrote the app's own need as a README note, built nothing that tailors Orion to it.

- **219.** Done 2026-12-19 (round 116, [GitHub #18](https://github.com/4RK0S4H4/Orion/issues/18)). A checkbox's and a radio's
  native input was a 1px box that only the label reached, though the CSS said it sat on top. It now covers the 40dp control
  and takes a click on the box itself; the label keeps the words and the 48 touch target. `test:regress`.
- **220.** Done 2026-12-19 (round 116, [GitHub #19](https://github.com/4RK0S4H4/Orion/issues/19)). `.s4-top-app-bar > *` set
  `on-surface` on a filled button placed straight in the bar (2.66:1 on its accent). The leading slot's color has no weight
  of its own now, so a component keeps its colors. `test:regress`.
- **221.** Done 2026-12-19 (round 116, [GitHub #20](https://github.com/4RK0S4H4/Orion/issues/20), decision 0115). A collapsed
  rail's section titles were 16px only at rest: full height the moment the rail started to expand and until a collapse had
  arrived, so the rows under them jumped. Their padding now opens and closes with the edge (Morph). The mid-motion pass
  fails a `row jump` (`bad-rail-title-jump.html`).
- **222.** Partly done 2026-12-19 (round 116, [GitHub #21](https://github.com/4RK0S4H4/Orion/issues/21)). A pressed neutral
  tonal toggle drew the accent's `secondary`: it now selects with the inverted neutral pill, as outlined toggles, selected
  chips and group options do (0085, 0105, 0111). Not built: a 12% layer for the pressed neutral filled toggle, which 0111
  replaced because it could not be seen; a column of on and off states is checkboxes (button README). `test:regress`.
- **223.** Done 2026-12-19 (round 116, [GitHub #22](https://github.com/4RK0S4H4/Orion/issues/22)). Without `text-field.js`
  a click on a field's padding or label row focused nothing. The label (with its `for`) now spreads a layer under the
  field's parts; the README says what still needs the script. `test:regress`.
- **224.** Declined as a defect, documented 2026-12-19 (round 116, [GitHub #23](https://github.com/4RK0S4H4/Orion/issues/23)).
  A card's parts stack; a row in a card goes in its body (`.s4-row`), and a card, a box since 0109, has no width of its own
  where its parent sizes it by its content. Card README; `test:regress` runs the README's recipe.
- **225.** Done 2026-12-19 (round 116, [GitHub #33](https://github.com/4RK0S4H4/Orion/issues/33), decision 0115). The current
  destination's focus ring, the accent on the accent highlight, measured 1.00:1 at worst and under 3:1 in all 286 schemes;
  it is now drawn inside the highlight in its label color (7.17:1 or more; `check:accent`, `bad-nav-ring.html`, the reach
  pass). The unused legacy token `--s4-motion-pattern-unfold-start-scale` is removed in 2.2.0 (`migrations/2.2.0.json`).

## The owner's notes on the copy page (2026-12-15, round 106, desktop)

- **215.** Done 2026-12-15 (round 106). A menu left open while the page scrolls stayed where it was on the screen instead of
  going with its button ([image](img/2026-12-15-menu-stays-on-scroll.png): the Copy All As format menu hanging over the batch
  list below): "if I scroll down while a dropdown menu is open, the drop down doesn't scroll with the page, it just stays
  static where it was on the display." Cause: `S4.position` placed a floating layer once, when it opened, and only the combobox
  and the date picker listened to scroll themselves. Now `S4.position` remembers the anchor and core places every open layer
  again on each scroll (any scroller, capture phase) and resize event; when the anchor leaves the screen (or the pane it
  scrolls in) a menu and a rich tooltip close with focus back on the anchor, a question and the date picker keep following
  (`s4-anchor-out`). Menus, selects, Copy All As, submenus, rich tooltips, anchored questions, the date picker and the color
  field's panel all follow with no change to any app. Proven by `npm run test:follow` (11 of its checks fail on the build
  before). Core js stayed inside 40 KB by moving the color field's own placing onto `S4.position` and trimming bytes
  elsewhere (spec §8, `components/menu/README.md`).
- **216.** Done 2026-12-15 (round 106). A table that copies (`data-copy-cells`, `data-copy-range`) showed `cursor: copy` on
  its cells, the old arrow with a plus in its corner: "I don't like the cursor ... it's not my system cursor ... ideally it
  would just use my normal cursor or whatever is appropriate." Its cells now show the pointer, as a copy box and every
  button do. The only other non-default cursors in Orion are the grab and resize cursors of drag handles, reorderable rows,
  the table, rail and split resize grips, which name what the finger will do and are left (spec, States and forms).
- **217.** Open (round 106, owner's lab). "I don't like how static the animations feel with the copy icon and check box
  icon." [`explore/review-copy-motion.html`](../../explore/review-copy-motion.html) question 1: shrink and pop, turn over, a
  round fill behind the check, and today's cross-fade, with the scrubber. Nothing in the component changes until the owner
  picks.
- **218.** Open (round 106, owner's lab). "When I click a copy box it highlights brighter for a split second, a bit jarring."
  The same lab, question 2: no flash, a soft slow layer, a dip of the box, and today's flash.

## Safari on the owner's iPhone, published build ce39edd (2026-12-10, round 0072, Safari 390 dark)

Seen only in WebKit, which the local environment cannot run (its download is blocked); CI's `browsers (webkit)` job now runs
the rules below with real taps, and `tests/frames.mjs --log` prints its WebKit contact sheet into the job's log.

- **200.** Done 2026-12-10 (round 0072). The Morph demo's FAB at rest after unfolding showed "New / Note" on two lines,
  centred, with a big gap after the icon ([image](img/2026-12-10-fab-label-wraps.jpg)): "Is the FAB intended to be like
  this? Looks off." Cause: round 0070 laid the label out in a column of its measured width (`--_label-w`), measured once,
  before Inter had loaded, from a narrower face; Safari kept that width (only a `loadingdone` event re-measured), so the
  words wrapped in it. Now the words never wrap (`nowrap` at rest and mid-motion), their one-line width is read with a Range
  and rounded up, and read again when the fonts are ready or a face loads (`S4.util.onLayoutChange` now runs on font loads),
  when the text, the room or a type dial changes; only a label too long for its room wraps (`data-s4-wrap`). The page
  checker and suite fail a label on two lines at rest that fits on one (`tests/fixtures/bad-fab-rest.html`).
- **201.** Done 2026-12-10 (round 0072). A select opened by a tap showed a thick ring round its first option
  ([image](img/2026-12-10-select-tap-ring.jpg)): "When I click on drop down this weird selection effect happens." Cause:
  the menu puts focus on its chosen item from script, and WebKit counts a script's focus after a tap as `:focus-visible`
  (round 0061's rule covered only place-holding containers). Now, while `data-s4-input` is `pointer`, nothing inside a menu,
  listbox or popover rings (and a combobox's active option neither); the first navigation key brings the ring back. The page
  checker and the suite tap every popup opener and fail a ring on what got focus (`tests/fixtures/bad-tap-ring.html`).
- **202.** Done 2026-12-10 (round 0072). Closing the select, the glass was gone while "Personal, Work, Travel" and the
  selected highlight were still painted over the Notes field ([image](img/2026-12-10-select-leave-text.jpg)): "visual glitch
  where the text remains". Cause: Emerge handed the glass to its `::after` layer the moment leaving began and shrank and faded
  it while the words were still fading; in WebKit a layer with a backdrop filter that moves or fades stops drawing (and the
  owner saw only the words). Now the words fade first on the surface's own glass, which stands still, and only then does the
  layer take the glass and shrink and fade (decision 0091: content first). The mid-motion checker fails a word that still
  shows while its glass shrinks or fades (`leaveFrame`, `tests/fixtures/bad-leave-glass.html`; since 0153 words and glass leave as one).

## The WebKit Escape flake (2026-12-11, round 0073, found by CI)

- **210.** Done 2026-12-11 (round 0073, decision 0073 (1)). CI's `browsers (webkit)` job failed now and then with
  `opener "...": Escape did not close what it opened` (time field "slot", "meet-time", "Show Times"; tag field "share";
  combobox "country"; runs 48545315449, 48597184659 twice, 48674904284). A trace of the events in WebKit showed Escape
  closing the list at once (`aria-expanded="false"`, `s4-close`) and the exit motion's animations all `finished`, yet the
  popover still open 650ms later: WebKit settles an animation's `finished` promise only at its next animation update,
  which the loaded runner put off by half a second or more, and the list hid only on that promise. Transitions now settle
  by the clock (`settle` in `components/motion/motion.js`), and the suite waits for the closed state instead of a fixed
  time. No image: a CI log.
- **211.** Done 2026-12-11 (round 0073). With the cursor in a time field, a click on Show Times opened the list and the
  field's blur closed it in the same moment; the blur now keeps a list whose field or list holds focus, as the combobox's
  does.
- **212.** Done 2026-12-11 (round 0073). `S4.listbox`: opening a list while it was still going away threw in
  `showPopover` and left it on screen with nothing to put it away; it now turns round from where it is.

## The owner's 1.3.0 motion review on the iPhone (2026-12-10, round 0070, Safari 390 dark)

- **190.** Done 2026-12-10 (round 0070, decision 0072). Things that change size re-wrapped their words on the way: the
  extended FAB's "New Note" broke letter by letter while it unfolded ([0%](img/2026-12-10-fab-rewrap-0.jpg),
  [12%](img/2026-12-10-fab-rewrap-12.jpg), [20%](img/2026-12-10-fab-rewrap-20.jpg), [63%](img/2026-12-10-fab-rewrap-63.jpg)).
  Cause: unfolding dropped the label's `nowrap` at once while its `max-width` grew from 0, so the words wrapped to the
  moving width. Now the label is a one-column grid at its full measured width (`--_label-w`, `fab.js`), clipped by the
  width that animates; a chip leaving keeps its line (`motion.js` reveal), and a tag field's chip takes its gap with it (the sweep found the next
  chip jumping 8px once the motion ended: `tag-input.js` read the gap from a `display: contents` box). Missed because the mid-motion checker had no
  FAB move and no rule for more lines mid-motion than at either end: it now folds and unfolds every extended FAB and
  fails a text with more lines mid-motion than before and after (`tests/fixtures/bad-fab-fold.html`).
- **191.** Done 2026-12-10 (round 0070). Bend flipped the chevron over like a sheet of paper (`perspective rotateX(180deg)`),
  flat at halfway ([1](img/2026-12-10-bend-1.jpg), [2](img/2026-12-10-bend-2.jpg)). Now a chevron is two arms hinged at
  their joint (`build-icons.mjs` draws `chevron-down`/`-up` as `.s4-arms`): each swings in the plane about the joint as
  the joint lifts, they pass through a straight line halfway and land exactly on the up chevron, strokes constant;
  `--s4-bend: 1` sets it (accordion, select, combobox, table sort and expand). `--s4-motion-bend` rides the ink spring.
  `check:motion` fails `rotateX`, `rotateY`, `perspective` and an upside-down scale (`tests/fixtures/bad-bend-flat.html`).
- **192.** Done 2026-12-10 (round 0070). Switch slid views outside their container: a step's content painted over the
  card's edge ([image](img/2026-12-10-switch-overflow.jpg)). Cause: `sharedAxis` and `enter` translate the views with
  nothing clipping them. Now the box they switch in clips sideways while they move (`data-s4-switching`, `overflow-x:
  clip`). Missed because the checker never pressed a tab or a Next (tabs were not among its moves, the motion page's own
  buttons were not), and had no rule for paint outside the box; it now switches every tab and presses `[data-s4-moves]`
  controls, and fails text or a picture painted outside the switch box at 25/50/75% (`tests/fixtures/bad-switch-clip.html`).
- **193.** Done 2026-12-10 (round 0070). A select's list sat about 12px in from the field's start and stuck out past its
  end ([image](img/2026-12-10-select-offset.jpg)). Cause: `S4.position` placed the menu against the inner trigger (the
  field's fourth grid column, 12px in) while its least width was the whole field's. Now the trigger names its field
  (`_s4field`) and the menu hangs from the field's start edge, at least its width, below with the standard gap or above
  when there is no room, with no transform left when it lands. The checker opens every select and fails a list off its
  field's start, narrower than it, over it or still moved (`tests/fixtures/bad-select-place.html`); checked at 390 and
  1280, left to right and right to left.

## From the Bank Reconciliation app, motion and glass (2026-12-09, round 0069, GitHub `from-app` issues)

The owner's React app (a single-file Vite build, `orion.core.min.css` without `orion.js`) logged these. The other from-app
issues of that app (GitHub #4 to #6, #8 to #13, #17) are 180 to 189, below.

- **170.** Done 2026-12-09 (round 0069, GitHub #3, decision 0091). No CSS motion tokens for the patterns that were script
  only (Pop, Rise, Follow, Switch). Emerge has `--s4-motion-emerge`, `-emerge-calm`, `-emerge-content` and
  `-emerge-delay`; Switch has `--s4-motion-switch` and `-switch-fade` (both follow `data-energy`). A CSS-only recipe for
  Emerge from a known side is in `docs/foundations/motion.md` (and the skill's `references/motion.md`).
- **171.** Done 2026-12-09 (round 0069, GitHub #14). No travel tokens, and reduced motion had to be handled by hand:
  `--s4-travel-emerge`, `-emerge-cross`, `-emerge-content` and `--s4-travel-switch` follow `data-energy` and are "no movement"
  under `prefers-reduced-motion` and `data-motion="reduced"` (`tests/checker.mjs` proves both).
- **172.** Done 2026-12-09 (round 0069, GitHub #16). `--s4-motion-hover-delay` (350ms) is the tooltip's own delay, read
  by `tooltip.js`, for an app's own hover hints.
- **173.** Done 2026-12-09 (round 0069, GitHub #7, decision 0088). The device-pixel width of the glass line is public as
  `--s4-size-hairline` (1px, .5px at 2x, a third at 3x); `--_hair` stays as its alias. Documented beside
  `--s4-glass-edge-line` in `docs/foundations/glass.md`.
- **174.** Done 2026-12-09 (round 0069, GitHub #15). `.s4-glass` also remaps the roles inside (fields, wells, on-surface-variant),
  so an app's own floating chrome could not take glass alone. `class="s4-glass" data-glass-scope="self"` is the surface alone
  (tint, blur, edge line, solid fallbacks, the two-layer limit) with nothing inside remapped; the page checker counts it as
  glass like any `.s4-glass` (`tests/checker.mjs` proves both sides).

## From the Bank Reconciliation app, framework apps (2026-12-09, round 0069, GitHub `from-app` issues)

The owner's React app (a single-file Vite build, `orion.core.min.css` and a brand file, no orion.js) filed these. The
design calls were delegated by the owner; a framework app with no orion.js is first class. Fixed for 1.3.0 (unreleased);
`migrations/1.3.0.json` lists them under `fixed` and their GitHub numbers under `fixed_github`.

- **180.** Done 2026-12-09 (GitHub #4). The page checker reported 1233 errors on a single-file build, nearly all on Orion's own
  inlined CSS, flagged `#0000` and needed the exact Playwright browser. It now takes Orion's `@layer s4.*` blocks out before
  linting (banner or not), reads a fully transparent hex as transparent, and loads `playwright` or `playwright-core` with
  Playwright's Chromium or any installed one (`skill/orion/scripts/browser.mjs`, `--chromium=<path>`). Proof:
  `tests/fixtures/single-file.src.html`, built into a single file by `npm run test:checker`, reports only its one app error.
- **181.** Done 2026-12-09 (GitHub #5). Base side effects: `display: block` on every inline `svg` (now only `img` and `video`;
  no Orion component relied on it, checked on every template, the Showcase and every component page) and
  `overflow-wrap: anywhere` on every heading, cell and label (now only inside elements with an `s4-` class; `.s4-table`
  keeps its own rule). Reach (long320, reflowz) still finds no split word; `tests/fixtures/app-tokens.html` proves an app's
  own icon and table are left alone.
- **182.** Done 2026-12-09 (GitHub #6). `orion.tokens.min.css`: tokens, modes, dials and base, 15.6 KB gzip (core is 42 KB),
  budget 17 KB (`TOKENS_BUDGET`), the first step in `docs/framework.md` and the skill for migrating an app.
- **183.** Done 2026-12-09 (GitHub #8). A round checkbox read as a radio. It is a rounded square: 28% of the box on round,
  a third of the control's corner on soft and firm, never sharp. The page checker (`silentAudit` shape) and the suite's dial
  pass fail a round or sharp box; `tests/fixtures/bad-checkbox-round.html`. This changes decision 0023's "filled circle"
  for the checkbox (owner approved, 2026-12-09).
- **184.** Done 2026-12-09 (GitHub #9). A selected filter chip was the primary fill, louder than the main action. It is
  `secondary-container` / `on-secondary-container`; the page checker counts a pressed chip in any accent fill, so
  `loud-screen.html` still warns on the pressed "All".
- **185.** Done 2026-12-09 (GitHub #10). A 75% menu let sentences behind read through. Opt-in only (the owner keeps 75%):
  `data-glass="dense"` gives a menu or popup whose items are sentences, over busy text, the dense tint (90%, 96% on a
  phone); nothing turns dense by itself. `check-glass` proves the dense tints; `npm run test:checker` reads the tint on a
  two-line (75%), a marked (90%) and a plain (75%) menu.
- **186.** Done 2026-12-09 (GitHub #11). Tabular figures on every table, input and select spaced "Pre-authorized". Now on
  `.s4-num`, number cells, number, date and time fields, `output` and `time` only.
- **187.** Done 2026-12-09 (GitHub #12). Without core.js fields rang on every click. `orion.input.min.js` (718 bytes) sets
  `data-s4-input` and `data-s4-focus`; core.js and it never both install their listeners (`window.__s4input`), proven in
  `npm run test:checker`.
- **188.** Done 2026-12-09 (GitHub #13). The clipboard rule matched any `.writeText(` (ExcelJS's XML writer) and its marker
  did not survive minification. It matches only calls on the clipboard and accepts `/*! s4-clipboard-helper */`; the exempt
  call is the one nearest the marker. `ok-clipboard-library.html`, `ok-clipboard-minified.html` and the single-file fixture
  prove no false error; `bad-clipboard*.html` still fail.
- **189.** Done 2026-12-09 (GitHub #17). Cool gray turned dark mode blue-gray (`surface` `#0b0e13`). The owner: "I don't want
  cool gray as the default for dark mode, preferably neutral unless of course the app's accent takes over." The gray dial is
  now a light-mode temperature: under warm and cool every dark role is its pure gray (`surface` `#0e0e0e`), and
  `check:gray` fails a dark role with a hue; only the accent's tinted surfaces mode colors dark surfaces. The skill never
  picks warm or cool itself (owner: light and dark are neutral by default apart from the accent): `pure` unless the
  person asks; the dial row, the pairings and the example no longer steer by kind of app, and
  every template (and the hub's template cards) is on pure gray. Before and after: `img/2026-12-09-cool-gray-dark.png`.

## Found by review 6 (2026-12-06, round 0068 workstream B, branch `round68/b`; workstream A has 145 to 159)

- **160.** Done 2026-12-06 (round 0068, review 6 H1). The hub failed its own page checker with 7 warnings: four accent fills at
  rest (Open the Showcase, a pressed Trails chip, Plan a Run, beside the header's Open Showcase) and five labels in sentence
  case ("Navigation and shell", "Containment and data", "Expand in place", "Direct manipulation", "Small rewards", "Command
  palette"). The hero's See the Templates and the preview's Share are neutral (0085), no chip is pressed at rest (0070), Plan
  a Run is elevated, the group names in `scripts/build.mjs` and the four READMEs' titles are Title Case. `index.html` and
  `components/index.html` joined `npm run test:pages`, so the front page stays at 0 warnings.
- **161.** Done 2026-12-06 (round 0068, review 6 A1, decision 0085). Relay's Add Note (accent tonal) and Customer (accent text)
  beside the filled Reply, and the pricing header's Sign In beside Start Free (`img/2026-12-06-relay-accents.png`). They take
  `data-color="neutral"`. The page checker now warns on an accent tonal, elevated or text button in the filled main action's
  own row or bar (`tests/fixtures/loud-beside.html`, `npm run test:checker`); the sweep found the same in the blog, docs and
  landing headers, five site hero and contact rows, sign-in's Forgot Password?, the brand trial's Skip and the Showcase's
  button row, all neutral now. A neutral tonal or elevated button inside an accent band (`data-tone="accent"`, a featured plan) read 1.01:1 (the band remaps `on-surface` but not the neutral fill); `site.css` now gives it the page's neutral fill with the inverse surface's text there.
- **162.** Done 2026-12-06 (round 0068, review 6 A2). Parley at 390 had no way to Search and Commands, Next Untranslated, the
  languages or the files (the title bar, menu bar, sidebar and document tabs step out on a phone). Under 600 the top app bar
  shows Search And Commands (the palette, `data-palette`) and More Options, a menu built from the same commands: Next
  Untranslated, Language and Files submenus (radio items, one per language and file), Save and Export
  (`img/2026-12-06-parley-phone-more.png`). From 600 the two buttons hide; the title bar, menu bar and sidebar hold them.
- **163.** Done 2026-12-06 (round 0068, review 6 F3). Round-0067 drift: NEXT.md's "Now" still asked to merge
  `round67/hairline`, PLAN.md said flat glass "is built on `round67/glass`", the CHANGELOG 1.2.0 intro stopped at 0085 and the
  README's phase table at round 0067. All brought to round 0068.
- **164.** Done 2026-12-06 (round 0068, review 6 C1, decisions 0056, 0067, 0081). `S4.theme({ density: 'roomy' })` wrote
  roomy on an app without a word, and `S4.theme({ save: 'yes' })` passed silently. Roomy is taken only on `body.s4-site` (not in
  or beside an `.s4-app`); `save` takes a storage key, `true` (the key in use) or `false` (this change is not saved), and
  anything else warns and saves nothing. Proven in `tests/checker.mjs`'s dial and theme proofs.
- **165.** Done 2026-12-06 (round 0068, review 6 F3). `migrations/1.2.0.json` and SKILL.md still called the glass line
  "neutral" (since issue 141 it is the glass's own text color), and `upgrade.mjs` quotes the migration to apps. Reworded;
  `npm run check:words` now bans "neutral device-pixel line" and reads `migrations/`.
- **166.** Done 2026-12-06 (round 0068, review 6 F4). The upgrade report listed all twelve retired glass tokens under
  "Removals to do by hand" for an app that uses none of them. Only names the app uses are listed; the rest share one line
  ("Also retired, not used by this app (12)"); `npm run test:upgrade` proves both.

## The owner's iPhone check (2026-12-01, round 0067, `explore/device-iphone.html`)

Answered on the iPhone Check page; steps 2, 3, 5, 6, 8 to 11 Looked Right. No screenshots were sent; the before and after
shots below were taken in Chromium at 390 with touch emulation.

- **118.** Done 2026-12-01 (round 0067). Step 1 and step 4: "For button groups where you can select multiple options, the hover when you click on a button that's already selected and has an adjacent button selected is too sharp." In a multi-select Ink Track, selected neighbours fuse (their fills lose the corners at the seam) and the option's hover, focus and press layer (`::before`, `border-radius: inherit`) copied the fused fill, so pressing Photos beside a selected Links lit a layer with two square corners (decision 0025: no sharp corner where a press layer shows). Now the layer keeps the option's own corner (`--_r`) on every side, so a pressed option is a pill lit inside the fused pill (`button-group.css`). New rule: the page checker and suite fail a button, icon button, chip or FAB whose state layer has a square corner (`silentAudit` `sharp`, `tests/fixtures/bad-press-seam.html`).
- **119.** Done 2026-12-01 (round 0067). Step 1 and step 4: "for the board, when scrolling horizontally it seems like the cards are in an invisible window and goes behind an invisible margin." The board's scroller sat inside the content's 16px margins, so lanes scrolling sideways were cut 16px from each screen edge. A board straight in a view (or the content, or a page) now bleeds into the margins and pads them back (`margin-inline` minus the margin, `padding-inline` and `scroll-padding-inline` the margin): the first lane starts at the margin at rest and snaps back to it, lanes slide off the real screen edge, in LTR and RTL, with no sideways page scroll (`board.css`). A board inside a pane or card keeps its box.
- **120.** Done 2026-12-01 (round 0067). Step 4's note was a word-for-word copy of step 1's. Checked the review kit (`explore/lib/device.js`, `review.js`): each step has its own textarea, capture and saved `extra`, and a Chromium replay (a note on step 1, then Problem on step 4 with step 1's field still focused, then Back and reload) kept step 4 empty. No bug found: step 4 opens Controls, where the same button group sits, so the same note fits. Step 4 itself works on a phone (a long press on an icon button in Controls shows its tip; a note's Archive offers Undo).
- **121.** Done 2026-12-01 (round 0067). Step 7: "I don't see a section for this?" The step said "In Controls, open Floating Panel", but the Overlays pane with Floating Panel is in Forms, not Controls. The step now opens a note directly (`demo/index.html#home/note/design-review`) and says to tap Share, which raises the Share Note panel with its grabber: a real use, not a demo button (`explore/lib/device-steps.js`, `docs/device-check.md`).
- **122.** Done 2026-12-02 (round 0067, found by an app's end-to-end tests, no screenshot). (1) `S4.table(...).setRows(rows)` threw ("Cannot read properties of undefined (reading 'id')") when the new list was shorter than the index of the current row, so a caller's skeleton never cleared. The current row's key is now read before the rows are replaced (`curKey`, also in `remove` and `redraw`). (2) Back asked for and then `S4.app.go` before the popstate arrived left two views showing; a page that closes while another view shows now only closes, and focus lands on that view (`components/page/page.js`). Proven by `npm run test:regress` (`tests/regress.mjs`), each case failing without its fix.

## The owner's Desktop Check (2026-12-02, round 0067, Electron on Windows, `explore/device-desktop.html`, decision 0086)

Numbered from 130 so they never clash with the WebKit and Firefox triage running beside them. Before and after shots were taken in
Chromium at 1280 (scale 1.25 for the window controls), dark and light.

- **130.** Done 2026-12-02 (round 0067, decision 0086). Step 1, window buttons: "the actual symbols feel way too big, should be similar size to other windows programs. also the close button should be red, not light pink" (`img/2026-12-02-window-icons-size.png`). The marks drew in a 24 box (Maximize 20px across, Minimize 16, Close 14) with a 1.5 stroke at 24; Windows 11's caption glyphs are 10px with a 1px stroke. Each mark now spans 10px (`--s4-size-window-control-icon`, the box sized per icon from its own span) with a 1px stroke at any size (`--s4-size-window-control-stroke`). Close hovered in `error`, which in dark mode is a light pink with a dark mark; it is now Windows' red `--s4-color-window-close` (#c42b1c) with a white mark in both modes, a step lighter on press. The suite measures each mark at 9 to 11px and Close's hover fill against the new token.
- **131.** Done 2026-12-02 (round 0067, decision 0086). Step 4, resize from the top edge: "the elements near the bottom of the screen look weird and disappearing or moving up when dragging size up or down." Parley's whole rail scrolled, with Settings and the account pushed to its bottom: while the window was tall enough they rode along the bottom edge as it moved, and once the items no longer fit they dropped out of sight below. Now only the rail's items scroll (`.s4-nav-rail-items`), between a header and footer that stay put at every height; the sliding highlight follows the scrolled items. Nothing else in Parley moves late: resizing in steps from 800 to 560 and back ran no transitions and no long frames, and every composited frame had the status bar at the bottom. Unverified: the native lag of a frameless window's top-edge resize on Windows (the system can show the last frame for a moment before the page lays out), which no page can change.
- **132.** Done 2026-12-02 (round 0067, decision 0086). Step 1: "sometimes the close button shows two red pixels above it" (`img/2026-12-02-close-red-pixels.png`: two red dots on the top edge of Close's hover layer, exactly where its straight top edge meets its corners, with faint dots at the same points on its left edge). Leftovers of the hover layer after it went back to transparent: Chromium repainting only part of a rounded layer whose color was animating, at Windows' 125% scale. The layer now keeps its fill and fades with opacity on its own compositing layer, so it is never repainted in parts. Not reproducible in headless Chromium; needs the owner's second look on Windows.
- **133.** Done 2026-12-02 (round 0067, decision 0086). General: "toggles look way too big." The switch was M3's 52x32 at every density. Its size is now two tokens, `--s4-size-switch` and `--s4-size-switch-width`, that density sets: 40x20 in compact (Windows 11's toggle), 52x32 for touch; the handle, its travel, hover and press follow the height.

## Motion in Parley and the motion sweep (2026-12-02, round 0067, decision 0087 for 137)

The owner's notes from Parley (`templates/desktop-app.html`), then a sweep of every template, the Showcase and the 80 component
pages with the mid-motion check extended to four kinds of glitch. Before and after frames (25, 50, 75%, the held end and the page a
moment later, and a 20x slowed real playback) are in the round's scratch folder; the proofs are below each item.

- **134.** Done 2026-12-02. "When expanding the quests folder the left most line shows up a second later" (`img/2026-12-02-tree-guide-late.png`). In the rail the
  tree's outermost guide line sits 2px outside its folder's box, and Reveal clipped the box on both axes while it grew, so the line showed only once the reveal
  let go. Reveal now clips only the axis that grows (`overflow: visible clip`; `clip visible` for a sideways close): a guide line, a focus ring or a row's round
  end beside the box shows from the first frame. Proof: the new `late` check (the held end against the page a moment later) catches it on the old build.
- **135.** Done 2026-12-02. "This accent line shows up for no reason, the one for resizing the side bar" (`img/2026-12-02-rail-collapsing.png`). While the rail
  moved, every child was held at the expanded width, the grip too: 240 wide, it lay under the pointer that pressed the menu button and lit its line. The grip is
  never held now. Proof: the `affordance` check (a grip, divider or focus ring that shows only mid-motion), `tests/fixtures/bad-motion-grip.html`.
- **136.** Done 2026-12-02. "The tab buttons don't stay round like the side bar edge is becoming smaller faster than the buttons" (`img/2026-12-02-rail-expanded.png`).
  The rows and the sliding highlight kept the expanded width and the moving edge cut their round ends square. Now the rows, the main action and the highlight
  shrink with the edge and stay pills; only a row's label keeps its expanded width (so nothing re-wraps, decision 0072), cut by the row's own round end while it
  fades. A tree's rows shrink too, their label and count on one line. Proof: the `shape` check (a round fill cut sideways by a box's edge mid-motion),
  `tests/fixtures/bad-motion-shape.html`.
- **137.** Done 2026-12-02 (decision 0087). Request: "search should automatically focus the search bar so I don't have to click twice then type." The person's own
  click or tap on a search button (`[data-palette]`) puts the cursor in the palette's box, on a phone too; nothing else that opens does. Proof:
  `skill/orion/scripts/cursor.mjs` in the page checker (`tests/fixtures/bad-cursor.html`) and the suite's palette check.
- **138.** Done 2026-12-02. "The other items on the side bar like languages and files look very strange when collapsing, they just disappear a second later too late
  and disappear sharply" (`img/2026-12-02-rail-sections.png`). The trees stayed fully shown while the edge moved and dropped out with `display: none` once the
  collapse had arrived (and came back at once on expand); a style read between the two attributes could also drop them for a moment. They now fade with the
  labels (State) and step out after the motion (`@starting-style` brings them back from 0); `data-s4-moving` goes on before `data-expanded` flips. Parley's
  account name, which vanished the moment the rail started to collapse and shrank its row at the end (Settings jumped 8px), fades the same way and keeps its
  row's height. Proof: the `late` and `snap` checks, `tests/fixtures/bad-motion-late.html` and `bad-motion-snap.html`.
- **139.** Done 2026-12-02, found by the sweep. Opening or closing a page (Switch): the bar's title, Back and (on a phone) the nav bar changed at once at the
  crossover, and a view's pinned FAB (`[data-fixed]`) left the screen at the first frame and popped back after the motion, because a transform on the view pinned
  it to the view. The chrome now fades out with the old view and in with the new one (`S4.transition.sharedAxis(..., along)`), and a view that holds a pinned FAB
  is moved by its parts. Seen in the Showcase, Calendar, Linnea, the editor, Stock, the kanban and the gallery.
- **140.** Done 2026-12-02, found by the sweep. The website kit's component page did not load `accordion.js`, so its FAQ snapped open and shut natively.

## Flat glass on the iPhone (2026-12-04, round 0067, decision 0088 amended)

- **141.** Line done 2026-12-04; the tint is waiting for the owner in the Glass Clarity lab. After 0088 shipped: "the glass is no
  longer transparent and I don't see an edge line" (`img/2026-12-04-flat-glass-faint.png`: old left, new right; dark top, light
  bottom). The glass numbers had not changed (tint 75%, blur 8, saturate 150%), but the line was `inset 0 0 0 var(--_hair)`, a
  device pixel (a third of a point at 3x) in white 16% or ink 20% by page mode: on a phone it vanished, and on the light FAB in
  dark mode a white line could not show at all, so without the old glow the glass read as a flat solid patch. The line is now
  one CSS pixel on every glass surface, floating and docked, in the glass's own text color at 24%
  (`--s4-glass-edge-line: color-mix(in srgb, currentColor 24%, transparent)`, defined in `glass.css`), so dark glass gets a light
  line, light glass and a light FAB a dark one. Proof: `edgeAudit` (page checker and suite) fails floating glass whose line on
  its glass is under 1.3:1 from it (`tests/fixtures/bad-edge-color.html`); measured 1.42 to 2.05:1 in the Showcase across
  monochrome, blue and orange seeds, dark and light. Whether the glass should be clearer (tint 75%, 65% or 55%) is the one
  question of [`explore/review-glass-clarity.html`](../../explore/review-glass-clarity.html); the tint is unchanged until the
  owner answers.

## The iPhone glass and CI's motion pictures (2026-12-05, round 0067)

- **142.** Done 2026-12-05 (decision 0088 amended). The owner's iPhone, dark mode, the Showcase's Board with ⋮ open
  (`img/2026-12-05-iphone-glass-broken.png`): "the glass is no longer transparent and I don't see an edge line… It looks
  bugged to me." Measured on the screenshot: the menu and the tab bar are one flat 48/255 over a black card, over the lane
  and over the page (nothing shows through), with no line; the page is 19, the lanes 31, the cards 0 and the secondary text
  white. Those are, pixel for pixel, Orion's high contrast colors (normal dark: page 14, lanes 24, cards 9, secondary text
  189, menu 22 over black and 86 over white), and Chromium emulating `prefers-contrast: more` draws the same picture. So the
  iPhone has **Increase Contrast** on (Settings, Accessibility, Display & Text Size), and Orion turns all glass solid in high
  contrast, by design since 0004 and the same before 0088. Not an engine bug: WebKit 26.6 (Playwright's iPhone 13 profile in
  CI, diagnostic run 47455849141 on ab95122) draws the glass exactly as Chromium does (25% of a white or black patch shows through the menu and the
  tab bar: 86 over white, 22 over black; the 1px line 74 over black, 122 over white), `currentColor` in the custom property
  resolves on the element that draws the line, and WebKit does not report `prefers-reduced-transparency` at all. What was
  wrong: solid glass still drew the line in some ways of asking for it. The rule that set the line strength had more weight
  (`:root`) than the ones that turn it off (`:where(...)`), so `data-contrast="high"` and `data-glass="off"` kept the line,
  and the system's own `prefers-contrast: more` never turned it off. The default now has no weight of its own, and the
  system's high contrast turns the line off too. `edgeAudit` fails glass that is solid (an opaque tint or no backdrop blur)
  and still draws a line (`tests/fixtures/bad-edge-solid.html`), and the reach suite has a `contrast` pass
  (`prefers-contrast: more`, every menu and panel open). Whether glass should stay glass (firmer, like medium contrast's 86%)
  under Increase Contrast is the owner's call.
- **143.** Done 2026-12-05 (tests and two motion glitches). CI was red on s4-orion and main at 78c91d5: 136 problems in the
  blocking Chromium suite, nearly all mid-motion "snap" and "late" on menus, panels, dialogs, pages and the rail, and a few in
  WebKit and Firefox. Pictures logged from CI (crops as base64) showed three causes. (1) CI's Chromium draws text with LCD
  color fringes at rest and in gray while anything animates, so every word on the page "changed"; the suite and the page
  checker now start Chromium with LCD text off (`launchOptions` in `midmotion.mjs`) and pixels compare by lightness. (2) On a
  slow runner the first half of a motion could run out before the freeze (a blank "0%" in WebKit); every `element.animate()`
  made between the step and the freeze is now held at its first frame (a CSS transition or animation as soon as the page
  hears it start, `transitionrun`, so a label's short State fade cannot run out first; proved under 6x CPU throttling), the picture before waits for the page to hold still
  and the after picture waits too; the picture at a motion's end is taken with the page's `transitionend` and
  `animationend` held back until it is taken (a transition held at its end has already ended for the page, so what the page
  dropped then raced the picture: the known-bad late rail passed now and then), and those events then go out as they came.
  A hover fade under the pointer is read at the opacity it is going to, and the pointer is moved again before the picture at
  rest (a browser only looks under a still pointer when it moves), so the known-bad lit grip fails on every runner. Two
  things that are not motion are no longer counted: the opener's own open look dropping as what it opened closes (as the
  press is on the way in), and words a script writes into a live region (`aria-live`, `role="status"`), the app saying what
  happened ("Dismissed"); Firefox showed both. A focus ring given back to the opener is left out pixel by pixel (the
  focus box), so a ring that touches something else no longer hides or makes a change. (3) Two real glitches that only CI's fonts showed (DejaVu Sans for `system-ui`; locally
  Inter is installed as a system font): Parley's account role wrapped to a second line, so dropping it at the end of a
  collapse moved Settings 20px (the account now keeps its expanded width collapsed, clipped by the rail), and a rail section's
  2px gap arrived whole on the first frame of opening (it is now the items' padding, which the reveal opens). Reproduce CI's
  fonts locally with a fontconfig that rejects Inter and maps `sans-serif` and `system-ui` to DejaVu Sans. The known-bad
  motion fixtures still fail. A merge had also undone issue 128's template fixes (sign-in's hero word, the tool's total, the
  blog's back-issue themes); restored.

## The glass line, restored (2026-12-05, round 0067)

- **144.** Done 2026-12-05 (decision 0088 amended). Glass line too prominent after 141; 141's report was the Claude app's
  in-app browser. The owner: "I feel like the edge line is too prominent. Maybe you made a change by mistake due to the bug."
  The report behind 141 ("no edge line, glass not transparent") came from opening the Pages link inside the Claude iOS app;
  in Safari the first 0088 line showed as intended. So 141's thickening (one CSS pixel at 24%, three device pixels at 3x,
  2.0:1 from dark glass) answered a false bug. Restored: the line is one device pixel again (`--_hair`: 1px, .5px at 2x, a
  third at 3x, as the tab bar drew it since 0064), at 20% on light glass and 17% on dark glass, scaled by the line color's own
  oklch lightness, which reads as the first build's 20% ink and 16% white (1.50:1 on a light menu, 1.64:1 on a dark one, the
  same at 1x and 3x). Kept from 141: the color comes from the surface (`currentColor`), so the light FAB in dark mode still
  gets a dark line (1.58:1; the first build's white line read 1.11:1 there). `edgeAudit`'s floor moves from 1.3 to 1.2:1, just
  under the faintest line Orion draws (1.27:1, a tertiary FAB with a seed on tinted surfaces in dark mode) and above the
  fixed white line of `tests/fixtures/bad-edge-color.html` (about 1.1:1). Before and after, with the pre-141 look:
  `img/2026-12-05-glass-line-restored.png` (rows: first 0088, issue 141, now).

## Found by review 6 (2026-12-06, round 0068 workstream A; workstream B logs from 160)

No images: `docs/history/round-0067/regrade-6.md` describes each, with the reviewer's probes.

- **145.** Done 2026-12-06 (draft decision 0089). Back with a dialog, the palette or a panel open moved the view behind it
  (review 6, B1): Showcase at 390, Settings, Delete All Notes, then Back: the address went from `#settings` to `#`, Home showed
  behind the scrim and "Delete all notes?" stayed up. `dialog.js` relied on Android's Back sending `cancel`. Now the entry a
  layer opens on carries a mark in `history.state`; Back or Forward away from it with a layer open closes the topmost layer as
  Cancel and undoes the step before the views, pages and splits hear it (a capture listener for `popstate` and `hashchange`),
  so the address and the view stay and focus goes back to the opener. `tests/back.mjs` adds the dialog, the palette, a modal
  panel and a tool panel at 390 and 1280, a second Back that still reaches Home, and Forward with the palette open.
- **146.** Done 2026-12-06. The known-bad mid-motion pages were not caught every time (review 6, F1): `bad-motion-late` slipped
  through 2 of 5 idle runs here and under load in CI; `bad-motion-grip` once in CI. Cause, traced with a stack on the attribute's
  removal: the rail's fallback timer (`check`, which waits while the width is on its way) saw the width held at its end and
  dropped the tree during the end picture, so the end picture already showed the drop and "after" found nothing. The end events
  were already held for that picture; now the page's own timers that come due then wait too, and run in order once it is taken.
  Proof: the rail move alone 8 of 8 idle and 6 of 6 at 4x CPU throttling beside four busy loops for each fixture (it was 3 of 5
  idle); `npm run test:checker` 10 times in a row beside two busy loops, every run green.
- **147.** Done 2026-12-06. WebKit ran a smaller suite than Chromium (review 6, E1). The dial presets now run in WebKit at 390
  dark in CI (`--dials-only --dial-modes=phone-dark`); Firefox stays as it was.
- **148.** Known limit (review 6, F2). Six budgets sit within 5% of their limit (commands 11.7 of 12, lean pages 164 of 170,
  core css 42.2 of 44, data 42.2 of 44, core js 38.4 of 40 after issue 145, direct 9.5 of 10). The minifier already leaves
  almost nothing to win (merging layer blocks, units on zero and spaces around `/` save under 0.1 KB together); room comes only
  from moving or cutting code, which the owner asked not to start in this round. No budget was raised (0081). Apps still load
  the full variable Inter (161 KB) while sites load a 63 KB subset; a Latin app subset needs the characters apps use (arrows,
  math, tabular and slashed figures, the languages the reach suite tries) checked first, so it is left for maintenance.

## The first WebKit and Firefox CI run (2026-12-02, round 0067, job `browsers`, run 46798332560 on 6440796)

Found by the non-blocking `browsers` job (WebKit 26.6 and Firefox in Playwright 1.63 on Ubuntu 24.04); no screenshots (the
artifacts could not be downloaded here). Each was measured in CI with a temporary probe script, fixed, and proven by the same job.

- **123.** Done 2026-12-02 (round 0067). WebKit: a closed menu could stay on the page as a small glass box (the suite saw `#ln-views`, `#ln-table-column-menu`, `#dt-a-all` and `#specimens-column-menu` 16px tall with a glow deeper than 15%). WebKit does not restyle an element when script adds its `popover` attribute after the element's style was first worked out, so the browser's "a closed popover is hidden" never applied to menus whose markup had no `popover` (menu.js adds it). `menu.css` now hides a closed menu itself (`.s4-menu:not(:popover-open):not([data-open])`), and `tooltip.css` a closed rich tooltip (tooltip.js may add the attribute too).
- **124.** Done 2026-12-02 (round 0067). Print: a virtual data table drew every one of its rows against the wrap that grows on paper (Linnea printed about a million pixels tall, with ~46,000px of blank spacer at the end) and looped WebKit's ResizeObserver ("loop completed with undelivered notifications"). On paper the table keeps the rows that are drawn (as its README says; a page opened straight into print draws one screenful), print hides the spacer rows, and the columns are laid out in the frame after a resize rather than inside the observer.
- **125.** Done 2026-12-02 (round 0067). Firefox: one-word breadcrumbs split across two lines ("Bil/ls", "Concept/s", "Layer/s", at every width). Firefox makes a crumb's shrink-to-fit width a fraction of a pixel shorter than its word (the negative letter spacing), and base.css's `overflow-wrap: anywhere` then broke the word. Breadcrumbs now have no letter spacing of their own (`letter-spacing: 0`, which Firefox sizes exactly; `break-word` was tried and made long words run off a phone screen).
- **126.** Done 2026-12-02 (round 0067). Firefox: the upload reference page threw "list[0] is undefined" (and the suite's click on Try Again then timed out): its "every state" example called `S4.upload.add` from a canvas `toBlob` callback that Firefox can run before Orion boots on DOMContentLoaded. The example now waits for the page to be ready. A later Firefox run showed a second race on the same page: its pretend server kept reporting progress after the suite failed a file by hand, which turned the failed row back to uploading and hid Try Again; the pretend server now stops once a file is no longer uploading.
- **127.** Done 2026-12-02 (round 0067). Text at 200%: a ring's value spilled past its ring into its neighbour (WebKit flagged "36%" over "6,012"; Chromium was 1.9px from the same overlap). A ring now grows round its words when they need more room (`inline-size: max-content`, at least `--s4-ring-size`, square); at normal sizes nothing changes.
- **128.** Done 2026-12-02 (round 0067). Templates that only fit in Chromium's fallback faces: the blog's back-issue covers split "Lighthouses" in WebKit's and Firefox's serif at 390 (the title now scales with its cover, 15cqi, at most title large), sign-in's "OVERHANG" split at 320 in DejaVu Sans Bold (it now also scales with its column, 15cqi, and so does the wide size, which would have split at 840 to 900), and Proof's dough total ran 4px past the screen at doubled text (it wraps inside its card, as `.s4-stat-value` does).
- **129.** Done 2026-12-02 (round 0067; tests only). The suite could not finish ten pages in WebKit at 390: its swipe-down check built events with `new Touch()`, which WebKit does not allow ("Illegal constructor"); it now sends the same touch lists on a plain event there. The reduced-motion pass now runs in every engine (it was Chromium only, though the job said otherwise), `SUITE_DEBUG=1` prints the whole error of a page that could not finish, and the scroll-edge cue is read once its state has held for three frames and its fade has ended (it flaked on loaded runners, also in Chromium once the table's layout moved to the frame after its observer).

## Found by review 5 (2026-11-25, round 0066 workstream B, decisions 0082 to 0085)

- **111.** Done 2026-11-25 (round 0066, decision 0082). The Ink Track's selected option was a full accent fill, so Larkline, the Showcase's Settings, Tally, Mallet, Proof and Spool showed several accent selections at rest and the checker counted none (review 5 N2). The owner chose "Neutral fill": the ink is `on-surface` over the track; the page checker now warns on more than one accent selection fill (`tests/fixtures/loud-selection.html`).
- **112.** Done 2026-11-25 (round 0066, decision 0083). Linnea at 1280 hid Drawer and Status in a sideways scroll with no cue, Locality cut mid-word (review 5 N5). Column priority folds low-priority columns into the Columns menu and the row's details; a scroll-edge cue fades the side with more; the suite checks Linnea at 1024, 1280 and 1600.
- **113.** Done 2026-11-25 (round 0066, decision 0083). A focused grid row's ring was hidden under the pinned cells and the actions column, so it had no sides (review 5 N4, `crop_focusring.png` in the review's shots). The cells draw the ring now; `ringAudit` (page checker and suite, LTR and RTL, light and dark) fails a ring that is missing or covered (`tests/fixtures/bad-row-ring.html`).
- **114.** Done 2026-11-25 (round 0066, decision 0084). Apps had no skip link and no F6 (review 5 N6: Linnea 15 Tab stops to the grid, Parley 17 to main). The app shell writes a skip link (one Tab plus Enter reaches main), desktop apps cycle regions with F6, Shift+F6 and Ctrl+F6; the suite proves both on every app template.
- **115.** Done 2026-11-25 (round 0066, decision 0085). Polish (review 5 N7, N10, N11): Parley's red accent text (secondary actions, match scores, the stepped-down rail action are neutral), the small icon-only selection bar at 1600 (now the whole top bar, with words from 840), a selected row on the phone with no detail open (no resting selection while the list is the only pane).
- **116.** Done 2026-11-25 (round 0066). WebKit and Firefox in CI: `--browser=webkit|firefox` on the suite and the reach passes, and a non-blocking job `browsers`; round 0067 triages its first run and then makes it blocking. Not run here (only Chromium is installed in the build environment).
- **117.** Done 2026-11-25 (round 0066). The owner's one-time device checklist, [`../device-check.md`](../device-check.md): iPhone Safari (Showcase, glass, nav bar, bottom-card dialogs, swipe down, Back, VoiceOver), a Windows desktop app (window controls, the corner, double-click, top-edge resize, Narrator, the skip link) and a site on the phone. Waiting for the owner.

## Found by review 5 (2026-11-25, round 0066 workstream A, decision 0081)

- **107.** Done 2026-11-25 (round 0066, decision 0081). The font was downloaded twice on 21 pages (review 5 N1): the preload carried `?v=` and the bundles' `@font-face` did not, so a page fetched one file under two URLs (landing 231.8 KB, a 150 KB budget; dashboard 560 KB). The build now stamps the `@font-face` url with the font's hash in every repo bundle and the Showcase's copy, `m3color.js` loads once however many theme calls wait for it, and `tests/network.mjs` (`npm run test:network`, in `npm test` and CI) loads every template, the Showcase, the hub and the brand trial and fails on a file fetched twice, a failed request or a transfer over `scripts/budgets.mjs`. On the old build it reported 39 problems.
- **108.** Done 2026-11-25 (round 0066, decision 0081). `S4.theme` failed silently (review 5 N3; breaks 0076 (6) and 0067): `density` (a listed dial) did nothing, bad seeds (`'notacolor'`, `'#zzz'`), a bad `surfaces` and unknown keys (`accent`, `icons`) returned normally and said nothing. Now `density` and the app defaults (`buttons`, `cards`, `lists`, `rail`) are keys, `S4.theme.keys` lists every key, and every bad case warns with what is expected and writes nothing; `tests/checker.mjs` drives every key, every listed value and eleven bad cases.
- **109.** Done 2026-11-25 (round 0066, decision 0081). No headroom in the budgets (review 5 N9: site 150.0/150, core js 39.5/40, lean pages 169/170) and every app loaded `icons.js` at 103 KB. Won back without raising a budget (site 141.2, core 42.2 + 37.7, lean 80 to 162, full 180; see the CHANGELOG), and apps load `icons-app.js` (25 KB) with a lazy fetch of the full set; `scripts/packs.mjs`, the build, the page checker (`tests/fixtures/bad-icons.html`), `test:lean` and `test:network` hold it.
- **110.** Done 2026-11-25 (round 0066). Drift (review 5 N8 and N12): the gallery, the button, card and icon-button docs still listed "outlined" as a look (now `check:words` reads component pages, READMEs, templates and the Showcase and bans variant lists with outlined); the CHANGELOG, NEXT, PLAN and `migrations/1.2.0.json` stopped before 0076 to 0080; the upgrade report listed 22 of 27 items as "nothing matched" (now only matched items get a tick box and the rest share one line; `tests/upgrade.mjs` proves it).

## Requests (2026-11-24)

- **104.** Done 2026-11-24 (round 0064, decision 0078). Tables and lists with the keyboard and the mouse the desktop way (owner, 2026-11-24): "I'd like
  tables to work with keyboards btw, like holding shift after selecting a row, then selecting another row and having it select everything in between,
  stuff like that." Root: four collections selected several four ways, none anchored a range and none had a test. Built: one selection model
  (`core/select.js`) for data and static tables, trees, listboxes and select-several lists (click, Shift, Ctrl and Ctrl+Shift clicks; Shift and Ctrl
  with the arrows, Home, End and Page keys; Space, Shift+Space, Ctrl+A, Escape; announced; touch unchanged). Proof: the suite's `selectAudit`,
  `tests/fixtures/bad-select.html`.

## Requests (2026-11-23)

- **83.** Done 2026-11-23 (round 0063, decision 0075). Updating apps to the latest Orion (owner, 2026-11-23): "I want this design language to be easily
  used to update apps to the latest version. make sure this repo and skill makes that possible, maybe versioning, idk, you can figure it out. like if I
  make an app using orion 2.0, but then I make some big changes and improvements in Orion 3.0, I should just be able to say to that app's session 'update
  to latest Orion' and it can do it." Built: version stamps and `orion.json`, `migrations/`, `check:api`, pinned `releases/`, `upgrade.mjs` and the
  skill's "Update to latest Orion"; proven by `npm run test:upgrade`.

## Found by QA pass 1 (2026-11-22, round 0062)

The first Full QA pass ([`history/round-0062/qa-1.md`](../history/round-0062/qa-1.md), a fresh agent, Chromium, ~100 pages).
Each finding is fixed at its root and proven by a rule (decision 0073). Screenshots before and after are in the round's
notes, not committed.

- **73.** Done 2026-11-22 (round 0062, decision 0073). Combobox: Escape does not close the list when focus is on the Show Options toggle (found by
  QA pass 1; any width, mouse or touch). Root: the Escape handlers lived on the input only and the document handler stood
  down for anything inside the field. Rule: the suite opens every opener that has `aria-haspopup` or controls a popup
  and requires Escape to close it with focus on the opener, on every page.
- **74.** Done 2026-11-22 (round 0062, decision 0073). Share and Copy Recipe: an uncaught `writeText` rejection and a false "copied" when the
  clipboard refuses (found by QA pass 1; article, tool; data-table and desktop-app swallowed the failure and still said
  "copied"; the code block did it right). Root: four ways to do one job. Rule: `S4.util.copy` is the one helper; `npm run
  check:clipboard` and the page checker fail any other `writeText`; the suite runs with the clipboard refused.
- **75.** Done 2026-11-22 (round 0062, decision 0073). Filter panel at 320: "Conservation" breaks mid-word (found by QA pass 1). Root: a list row
  spent a third of a 320 screen on gaps and insets. Rule: the split-word rule runs at 320, at 320 with 200% text and with
  the modal panels and menus opened.
- **76.** Done 2026-11-22 (round 0062, decision 0073). Article at 320 with 200% text scrolls sideways by 144px (found by QA pass 1). Root: a
  one-column grid whose column is `auto` grows to the widest child (a fixed-column row), carrying breadcrumbs and
  headline past the edge. Rule: a reach pass at 320 with 200% text (the browser's text size and the doubled-text
  method) over every page fails on sideways scroll.
- **77.** Done 2026-11-22 (round 0062, decision 0073). Ink Track pill stays at its left-to-right offset when `dir` flips after load (found by QA
  pass 1; button group, motion page). Root: positions measured once. Rule: reach test flips `dir` after load and compares
  each selected option with its ink.
- **78.** Done 2026-11-22 (round 0062, decision 0073). 200% text at 320: nav-bar labels and stat figures split mid-word (found by QA pass 1).
  Rule: the split-word rule at 320 with 200% text, with the five truncation places of decision 0058 as its allow-list.
- **79.** Done 2026-11-22 (round 0062, decision 0073). Trailing and meta slots (`.s4-list-trailing`, `.s4-timeline-meta`, `.s4-tree-trailing`,
  upload meta, banners, buttons) widen the page when the text is long (found by QA pass 1, 320 wide, 50-character
  phrases). Rule: the inject-long-text pass fails any page that scrolls sideways.
- **80.** Done 2026-11-22 (round 0062, decision 0073). Controls whose content is wider than their box: month days at 200% text and in forced
  colors; the pagination arrows were reported too, but their 44px was the 48px touch-target pseudo-element, not content
  (found by QA pass 1). Rule: the page checker and suite fail a button, link, tab or chip whose content (not its hit
  area) sticks out of its box.
- **81.** Done 2026-11-22 (round 0062, decision 0073; owner, 2026-11-22). Nav bar hover: "When hovering over a nav bar tab I notice that only the icon
  gets a chip hover effect. I actually prefer if the hover effect was basically the size of the selected tab that way it's
  consistent." Root: the state layer lived on the 56x32 icon indicator while the selected highlight is the box round icon
  and label. Now an item draws its hover, focus and pressed layer on exactly the highlight's box (same size, corner and
  inset, at every width; the rail's rows already were); a selected tab layers its state on the highlight. Rule: the page
  checker fails a layer that is not the highlight's box within 1px (two known-bad fixtures).

## Found by QA pass 2 (2026-11-23, round 0063)

The second Full QA pass ([`history/round-0063/qa-2.md`](../history/round-0063/qa-2.md), a fresh agent, Chromium, flows pass 1 did not cover). Each finding is fixed at its root and proven by a rule (decision 0076); issue numbers follow the finding order.

- **84.** Done 2026-11-23 (round 0063, decision 0076). Data table cell edit and inline edit: focus falls to `<body>` after Enter or Escape (found by QA pass 2; data-table `data-edit` cells, inline-edit, Parley's Ctrl+W). Root: the row was redrawn and the old cell focused, inline edit blurred its field. Rule: no flow leaves focus on `<body>`; the suite types into an inline edit and a table cell and asserts focus.
- **85.** Done 2026-11-23 (round 0063, decision 0076). Swipe actions cannot take Tab (found by QA pass 2; direct, the Showcase notes). Root: `.s4-swipe-actions` was `visibility: hidden`, so the README's promise was false and there was no keyboard way to Archive or Delete. Rule: every direct-manipulation action has a keyboard path; the suite focuses the first action of every swipe row.
- **86.** Done 2026-11-23 (round 0063, decision 0076). Browser Back and Forward change the URL but not the Showcase's screen (found by QA pass 2; any `.s4-app` with views). Root: the hash was read at load only. Rule: `app.js` follows `hashchange`; `npm run test:back` goes Back and Forward through the views.
- **87.** Done 2026-11-23 (round 0063, decision 0076). Column-resize grip: its middle is covered by the next header (found by QA pass 2; data-table). Root: the grip overhung its header and each sticky header is its own stacking context. Rule: the suite hit-tests the middle and quarter points of every grip.
- **88.** Done 2026-11-23 (round 0063, decision 0076). Number cells in a data table coerce garbage (found by QA pass 2; "abc" saved 0, "1e3" saved 13, "3.7" saved in an integer column, empty saved as 0). Rule: numbers are refused with a visible message and `aria-invalid`, never coerced; the suite types garbage into a number cell.
- **89.** Done 2026-11-23 (round 0063, decision 0076). Snackbar actions leave focus on `<body>`, and a second snackbar takes the first one's Undo (found by QA pass 2; data-table, kanban, direct, settings, inline-edit). Rule: Undo returns focus to what had it; several pending Undos each stay undoable; the suite runs two snackbars through both Undos.
- **90.** Done 2026-11-23 (round 0063, decision 0076). Data table: Undo of Delete puts rows at the end and the filter count goes stale (found by QA pass 2). Rule: Undo restores an item at its original index (`table.remove` returns `.at`, `table.restore`); the suite removes and restores two rows and compares the order.
- **91.** Done 2026-11-23 (round 0063, decision 0076). `.s4-form` Reset leaves errors, valid marks and touched state (found by QA pass 2). Rule: Reset clears them; the suite submits and resets a form.
- **92.** Done 2026-11-23 (round 0063, decision 0076). Palette: Escape clears the box but not the list; End and PageDown do nothing; Enter with no match is silent (found by QA pass 2). Rule: the list follows the box; the suite drives all three.
- **93.** Done 2026-11-23 (round 0063, decision 0076). Code field: Select All and paste cannot replace a full code (found by QA pass 2). Rule: a paste replaces the code; the suite pastes over a full code.
- **94.** Done 2026-11-23 (round 0063, decision 0076). Closed select trigger ignores ArrowDown, Alt+Down, Home, End and typeahead (found by QA pass 2). Rule: it opens on them like the select-only combobox; the suite presses ArrowDown on every trigger.
- **95.** Done 2026-11-23 (round 0063, decision 0076). Inline edit: clearing a required field and pressing Enter reverts with no `aria-invalid` (found by QA pass 2; the message was shown but nothing said the field was invalid). Rule: a refused value sets `aria-invalid` and keeps its message; the suite checks it.
- **96.** Done 2026-11-23 (round 0063, decision 0076). Deep link to a missing page id leaves a lying URL (found by QA pass 2; list-detail `#queue/ticket/9999`; the other templates showed their first item under it). Rule: `s4-open` is cancelable, a page for an id that is not there opens nothing; the suite loads a bad deep link on every page.
- **97.** Done 2026-11-23 (round 0063, decision 0076). Contract mismatch: `S4.theme.dials` listed `standard|medium|high` for contrast but `S4.theme` wanted 0, 0.5 or 1 (found by QA pass 2). Rule: the listed values are what is accepted; the suite passes every listed contrast value through `S4.theme`.
- **98.** Done 2026-11-23 (round 0063, decision 0076). Number field reads "1,5" as 15 and reports an `aria-valuenow` past its maximum (found by QA pass 2). Rule: a group mark counts only between groups of three; `aria-valuenow` is clamped; the suite checks both.
- **99.** Done 2026-11-23 (round 0063, decision 0076). Direct manipulation README promised keyboard selection but only Shift+Space worked, by accident (found by QA pass 2). Documented: Shift+Space or Shift+Enter starts selecting, Space or Enter toggles, Escape ends it.
- **100.** Done 2026-11-23 (round 0063, decision 0076). Color field: a pasted code with a leading space is cut by the length limit (found by QA pass 2). Rule: a pasted code is trimmed first.
- **101.** Done 2026-11-23 (round 0063, decision 0076). Form README promised errors on leaving any field; untouched empty fields are reported by Submit (found by QA pass 2); board add-in-place said nothing on an empty draft. Documented; the draft shows "Enter a title".
- **102.** Done 2026-11-23 (round 0063, decision 0076). Page checker reported "calls clipboard.writeText directly" for `core.js` itself on `components/desktop/desktop.html`. Rule: only `S4.util.copy`'s own call (marked `/* s4-clipboard-helper */`, once per file) is exempt from `check:clipboard` and the page checker; a fixture proves a second marked call still fails.

## Owner notes (2026-11-25)

- **106.** Done 2026-11-25 (round 0065, decision 0080). The glow inside the glass edge was too strong on short surfaces (a
  fixed 12px on a 24px tooltip or a 52px snackbar). The owner picked A "Softer" in `explore/review-glass-glow.html`: 60%
  strength (glow 0.144, shade 0.168) and a depth of 15% of the surface's height, 3 to 12px. No image: the lab is the reference.

## Owner notes (2026-11-24)

- **105.** Done 2026-11-24 (decision 0079). Window control icons: the owner picked C in `explore/review-window-icons.html`: Solar Line Duotone marks (minus, full screen, quit full screen, close) with the second tone at 0.65 (`--s4-window-control-tone`), no tile or circle.
- **103.** Done 2026-11-24 (decision 0077). Window controls not even with the window's edges: "they work but I feel like
  the buttons aren't aligned properly with edges, I definitely noticed that the close button is way closer to the right
  edge than the top edge, it should be equal." The layer was inset 4 at the top and 2 at the sides; now 4 on every
  side, Close's outer corner concentric with the window's. Image: `img/2026-11-24-window-close-inset.png`.

![Close hovered, nearer the end edge than the top](img/2026-11-24-window-close-inset.png)

## Owner notes (2026-11-23)

- **82.** Done 2026-11-23 (round 0063, decision 0074). Title bar window controls: "For the title bar window buttons I
  like the change, but I did like the duotone icons btw, you can still use them. My main concern was that I felt they
  were too small and round, and didn't behave like normal windows title bar buttons." Minimize, Maximize, Restore and
  Close draw Solar Bold Duotone square tiles (icon names `window-*`) at 24px; 0072's cells and behaviour stay. No
  reference image.

## Owner notes (2026-11-22)

- **69.** Done 2026-11-22 (decision 0072). Title bar window controls: "I really like how it's unique from windows, but I
  think we need to make it act similar to windows in some ways like how if I am in the very top right corner then the
  hit box area still applies to the close window button despite it not being exactly over it. also I think these
  buttons should be bigger and more firm as I don't want it to be too different from the windows buttons." The controls
  are full 46-wide cells to the window's top and end edges, a firm layer inside, Close error only on hover.
  Image: `img/2026-11-22-titlebar-window-buttons.png`.
- **70.** Done 2026-11-22 (decision 0072). Rail expand: "when maximizing the side bar there is a small animation glitch
  where it seems like the text wraps as the side bar is resizing. I would hope that glitches like these are caught during
  bug reviews." The rail's contents keep the expanded layout while its edge moves; the checker and suite now freeze
  every motion at 25, 50 and 75%. Images: `img/2026-11-22-rail-expand-wrap-1.png` (collapsed),
  `img/2026-11-22-rail-expand-wrap-2.png` (mid-way: "New Script" one letter per line), `img/2026-11-22-rail-expand-wrap-3.png`
  (expanded).

- **71.** Done 2026-11-22 (round 0061). A ring round the whole screen on the phone (Dosewise and others): a view, main or
  page that takes focus only to hold the place rings only for the keyboard (`data-s4-input`); WebKit counts a script's
  focus after a tap as `:focus-visible`. Image: `img/2026-11-22-mobile-region-border.jpg`.
- **72.** Done 2026-11-22 (round 0061). The nav bar's selected tab was a circle the label poked out of (regression from
  2a746b0): under 600 the highlight is a rounded rectangle with the 32dp pill's corner and holds its label; the checker
  fails a round one. Image: `img/2026-11-22-nav-bar-round-indicator.jpg`.

## Owner notes (2026-11-21)

- **67.** Done 2026-11-21 (decision 0064). Docked glass bars "look a bit weird with the edge glow": docked bars keep tint
  and blur, drop rim, glow and shade, and draw one device-pixel hairline on the content-facing edge. No reference image.
- **68.** Done 2026-11-21 (decision 0064). Dialogs "overused, way too in your face, and just feels weird on mobile": the
  audit moved forms out of dialogs; on a phone dialogs and panels are a card in the bottom in reach with answers filling
  the width, swipe down to dismiss, a lighter scrim in light mode, firmer modal glass, a calmer headline and answers.
  No reference image.

## Owner critiques (2026-11-17)

Sent with screenshots after the round 0056 publish; "more minor critiques and ideas for you to carry forward".

- **61.** Done 2026-11-17 (commit d0a6c3f: the legend is a label above, the options one filled box inset from every corner; marked in decision 0065). Radio list in a pane (checkout, Delivery): "layout is a little bad here and looks glitched, with where the
  text is and the radio button so close to the corner, conflicted with the corner radius."
  Image: `img/2026-11-17-radio-list-corner.png`.
- **62.** Done 2026-11-17 (commit 405528a: a quiet accent hairline after a tap or click, the focus ring from the keyboard; marked in decision 0065). Text field focus is "a bit too harsh and contrasty, especially in monochrome, either find a different way to
  indicate or use diff colors." Image: `img/2026-11-17-field-focus-harsh.png`.
- **63.** Done 2026-11-17 (decision 0059: the owner picked A, Ink Track, in `explore/review-button-group-2.html`, pairs the same; tabs moved to the navigation family so the two never look alike; the page checker and suite guard which is which). Connected button group (the Joined Capsule, decision 0026): "I want a different take ... too similar to
  material 3 expressive, and I think it looks a bit odd. something with the same level of creativity, but not
  material. looks odd especially for 2 buttons." This reopens 0026 at the owner's request: show options in a quiz.
  Images: `img/2026-11-17-button-group-connected.png`, `img/2026-11-17-button-group-sizes.png`.
- **64.** Done 2026-11-17 (commit 405528a: one ring, never the field and the bar at once; marked in decision 0065). Chat composer: "on the text box select focus, this looks super bad, not sure why the whole message bar is
  outlined in white as well, that's weird." Two rings at once (the field and the bar).
  Image: `img/2026-11-17-composer-double-ring.png`.
- **65.** Done 2026-11-17 (commit a146b0f: the current step is a clean pill on the row's center line; marked in decision 0065). Onboarding step dots: "also bug here" (the active dot is a squashed ellipse, not a clean pill, and sits off
  the row). Image: `img/2026-11-17-onboarding-dots.png`.
- **66.** Done 2026-11-21 (all 19 templates plus the new Data Table are their own products, each with its own brand through the dials; the lessons became decision 0060, proposals in `docs/history/round-0056/lessons.md`). Direction for templates: monochrome stays for Orion's own pages (the design language site, showcase,
  reference pages). **Every template should be its own thing**: "super unique", a high quality standalone page with
  Orion as the base, showing "how far this framework can be customized in all aspects ... focus on making the page
  fulfill that purpose and see in what ways S4 Orion holds you back or what you would want different. Similar to how
  other CSS frameworks are super customizable." Each template build is also a lesson: what it had to work around
  becomes a change to Orion.

## From the design review (2026-11-16)

Found by the end-to-end review ([`explore/design-review.html`](../../explore/design-review.html)), not by the owner; no
reference images (the review page shows each one). The big ones wait on the owner's answers to the review's eight
questions; the small ones can be fixed without asking.

- **51.** Done 2026-11-16 (decision 0055; motion energy and per-app defaults in 0056, every preset proven by the suite in 0058; needs the owner's iPhone look). An app can only change its color: corners follow tokens halfway (54 height-computed pills, 56 direct uses of
  the full corner), `--s4-shape-button`, `--s4-shape-icon-button` and `--s4-shape-snackbar` are read by nothing, no
  type, gray-temperature or motion-energy dial. Waits on review questions 1 to 3.
- **52.** Themes only work on the whole page (every token block is on `:root`, aliases resolve there): no dark sidebar
  in a light app, no branded band. Done 2026-11-16 (decision 0056: every dial on any element, `check:scopes`; needs the
  owner's iPhone look, `@scope` needs Safari 17.5+).
- **53.** Websites: one thin landing template; no site header, footer, pricing, testimonials, media hero, feature rows,
  article index, docs layout, fluid display type or section rhythm. Done 2026-11-16 (decision 0057: `components/site/`,
  five site templates, lighter files; needs the owner's iPhone and desktop look).
- **54.** Done 2026-11-16 (decision 0055: headings at 600, `page: 'soft'`). Neutral mode read flat.
- **55.** Done 2026-11-16 (decision 0055). Letter spacing was Material's (tuned for Roboto) on Inter.
- **56.** Wide windows are left-anchored: showcase home cards 236 wide beside 500px of nothing at 1280; landing feature
  cards stop at 936 of 1200. Card grids should fill their row. Partly done 2026-11-16: the landing grid fills its row
  (0057); the showcase and app templates are wave 2 (with 54's hierarchy).
- **57.** Done 2026-11-16 (the list below was corrected). Documents had drifted from the decisions: `framework.md` ("Nine complete starter apps"), `philosophy.md`
  section 4 (menus drop out of their button, sheets slide from the edge), `foundations/shape.md` (full to small,
  square sheet edge, extra-small segments), `foundations/color.md` and `accessibility.md` ("42 pairs"; 78 are checked),
  the skill description ("46 components", "eight app templates") and its opening ("It **is** Material 3 Expressive").
- **58.** Small things: the Elevated button looks like the Text button on a card (no shadow to elevate with); avatar
  stacks cover each other's initials; breadcrumb chevrons sit unevenly between pills and the current page. Done
  2026-11-16 (decision 0058; look on an iPhone at Elevated vs Tonal on a dark card and the stack at xs).
- **59.** Done 2026-11-21 (rich inputs merged earlier in round 0056; data at scale in decision 0061: data tables with virtual rows, pinned and resizable columns, filters and saved views, code blocks; the tree came with 0062; needs the owner's iPhone and desktop look at `templates/data-table.html`). Rich inputs and data at scale (combobox, tag input, upload, time, number, one-time code, tree, table resize /
  pinning / virtual rows): already Horizon 2; the review argues for pulling rich inputs forward.
- **60.** Partly done 2026-11-21 (decision 0062: commands, menu bar, status bar, document tabs, tree, inspector, settings as a view, Parley; the Electron and installed-app examples in `examples/` could not be run here, Tauri is notes only; needs a look on a real desktop). Desktop anatomy beyond the title bar: menu bar, status bar, document tabs, sidebar tree, settings window, a
  real shell example.
- **Reach** (Horizon 1 item 4): right-to-left, print, 200% text, long text, forced colors, keyboard. Done 2026-11-16
  (decision 0058, `tests/reach.mjs`). Left: WebKit and Firefox runs, print pagination, the exemptions listed in 0058
  (date fields in the keys pass, sliders in forced colors, desktop windows at 390 in long text).

## Open (2026-11-14)

Issues 1 to 6, 8 to 10, 12 to 18, 20 to 23 and 32 to 35 were built in the overhaul (decision 0043) and were accepted by the owner (0044). Issues 38 to 41 were built on 2026-11-14 (decisions 0046 to 0048, see Done); they wait for the owner's look. Open: idea A. The owner's picks from idea list B (all of them) were built on 2026-11-15 (decision 0051).

### 24. ~~Banner on glass~~ (scrapped)
Scrapped by the owner (2026-11-14): they meant snackbars, not banners. Banners stay solid content. See issue 28.

### A. Whatever you touch turns into glass
Owner's "crazy side idea" (2026-11-14), to spend real time on: anything you touch or that is active becomes glass. A
selected chip turns into glass (keeping its selected color, just on a different surface), a focused text field turns
into glass, with an animation between the two. Maybe glass has several states (resting, touched, selected) and this is
a middle phase between solid and full glass. Questions to explore: does it keep text contrast (extend check-glass to
tinted states)? Does it read on a solid content surface with nothing interesting behind it? Is it consistent with
"content is solid" (0004)? Try it in a lab on chips, fields, list rows and buttons before deciding anything.
![Chips](img/2026-11-14-chips-expanding-check.png)

### B. Ideas for "works for any app, intuitive and fun" (proposed 2026-11-14, owner to pick)
Published as one quiz in the new Orion quiz UI: [`explore/ideas.html`](../../explore/ideas.html). Build what the owner picks.
- **Command palette** (search everything and run any action, opened with mod+K): the desktop counterpart of the nav bar.
- **Resizable and collapsible panes** for list-detail and desktop apps, with remembered widths.
- **States as first-class patterns:** every list, table and pane has a designed empty, loading, error and offline state.
- **Forms:** validation timing (on blur, never while typing), inline success, autosave with a quiet "Saved" mark, undo instead of "Are you sure?".
- **Small rewards:** a check that draws itself on success, numbers that count to their value, a row that settles after a drag. Each uses an existing motion pattern, so "fun" never breaks consistency.
- **Direct manipulation:** drag to reorder, swipe actions on rows (phone), multi-select with a contextual toolbar that replaces the top bar.
- **Charts:** a small set of chart styles on the tokens (the system has stats but no charts).
- **Reach:** RTL, long-text and large-font checks; print styles for articles and tables.
- **App-type templates still missing:** editor or document app, calendar, kanban board, media gallery, checkout or multi-step form, onboarding.

## Done

- **213.** The slider's value chip was pushed inward at the ends ("$2,000" sat left of the thumb at 100%; owner, 2026-12-12, `img/2026-12-12-slider-chip-clamped.jpg`): fixed in round 0082. The round 0080 clamp is removed, the chip is always centred over the thumb and may reach past the row or card; only the screen's edge holds it in (decision 0095, amended). Audit and known-bad pages in `slider.mjs`.
- **214.** A slider with stops lagged a fast drag ("there is a delay when dragging it fast. It should be responsive", owner, 2026-12-12, no screenshot): fixed in round 0082. Each stop restarted a 250ms glide, leaving the thumb up to six stops behind; held, it now retargets on a 35ms Ink variant (decision 0096), at most about a stop behind and on the last stop 25ms after release.

- **45.** The command palette's search box was squarer than the palette's corners; "make sure similar visual issues don't occur throughout the design language" (owner, 2026-11-15, no screenshot): done (concentric corners as a rule and a suite check on every page, decision 0052).
- **46.** Swipe a row and reorder were "very glitchy" on the owner's iPhone (no screenshot): reworked 2026-11-15 (the dragged element is never re-inserted mid-touch; swipe settles from where the finger left it, decision 0052). **Needs the owner's iPhone look to close.**
- **50.** Accordions were "glitchy when collapsing" (owner, 2026-11-16, no screenshot): fixed 2026-11-16. The body could not shrink below its own padding, so the last 16px stalled and then snapped shut; Reveal now closes the padding with the height (this also smooths `.s4-expand`).
- **48.** Long swipe on a row did nothing on the owner's iPhone ("swiping a row works mostly, but long swiping is not working", 2026-11-15, no screenshot): fixed 2026-11-15 (the row follows the finger all the way, the action color fills the row past the point of no return, letting go runs the main action; decision 0053). Confirmed working by the owner on the iPhone, 2026-11-16.
- **49.** The tracker mockup dropped the app's own elements ("the calendar was gone"); the owner wants a mixture that keeps the app and draws its custom elements in Orion's style: rebuilt 2026-11-15 with four new components (decision 0053). Approved by the owner 2026-11-16 ("Looks great").
- **47.** The editor's formatting toolbar should not be glass: done 2026-11-15 (a solid joined button group; glass only on what floats, decision 0052).
- **B.** Idea list B, all eight picked by the owner ("For direct manipulation I wasn't able to move anything" on the quiz sketch): done 2026-11-15 (command palette, resizable panes, states, forms, rewards, direct manipulation that works with a finger, charts, six templates, decision 0051).
- **43.** Reply focused its field and the keyboard came up ([image](img/2026-11-14-reply-focuses-field.jpg)); "I never want this to happen anywhere": done 2026-11-14 (nothing focuses a field by itself, decision 0049; the suite checks it).
- **44.** "We never switch pages" (a message should open a reader view): done 2026-11-14 (pages with Back, title, URL and the Back gesture, decision 0050).
- **40.** One motion philosophy (owner, 2026-11-14: audit every transition, one page, a small fixed set of named patterns, a check): done 2026-11-14 (ten patterns, pattern tokens, every component moved, `npm run check:motion`, [motion page](../../components/motion/motion.html) with the scrubber, decision 0046).
- **38.** Expand in place instead of dialogs ([image](img/2026-11-14-reply-opens-dialog.png): Reply opened a "New Message" dialog away from the message): done 2026-11-14 (the placement ladder, `.s4-expand` and the inline confirm, Reply and Forward open a composer under the message in both mail templates, New Note opens in place in the showcase, decision 0047). The handoff named two reference images; only this one was saved.
- **39.** Orion on every GitHub Pages page, quizzes included: done 2026-11-14 (the review lab kit is built on the live bundle, reversing "review blue", decision 0048).
- **41.** Production pass (polished, zero bugs, ready for production): suite built 2026-11-14 (`tests/suite.mjs`: every component page, template and the showcase in Chromium and WebKit, in CI). Found and fixed: focus rings cut off in the accordion, in scrolling chip rows and in the desktop title bar; Escape on an expand's opener; a `data-expand` clash with the rail; three reference pages missing the motion script; the page going 14px too wide for a moment whenever views switched. CI passes in both browsers (265 page runs) as of 5a473dc. Not covered by a machine: how it looks on a real iPhone and a real desktop window (the owner's look).
- **42.** Search bar's focus ring cut off at the top (owner's screenshot, 2026-11-14, not saved: it arrived without a file): done 2026-11-14 (the ring is drawn inside the bar's edge). Issue 41's test pass should look for other rings clipped by a bar or a scrolling edge.
- **36.** List dividers overhang the rounded hover box ([image](img/2026-11-14-list-dividers-hover.png)): done 2026-11-14 (dividers sit between rows, inset, and fade beside an active row, decision 0045).
- **37.** Checkbox flashes a square when unchecked: done 2026-11-14 (the mark keeps its mask, decision 0045).
- **7.** Liquid hover between list rows: done 2026-11-14 (Edges Lean, decision 0044).
- **1.** Rail collapse animation glitches: done 2026-11-14 (rail is rows; only its edge moves, decision 0043).
- **2.** Duotone icons turn completely white when selected: done 2026-11-14 (selected icons keep both tones, decision 0043).
- **3.** Rail items on desktop: label beside the icon, hamburger menu button: done 2026-11-14 (rows with the label beside the icon, hamburger, solid main action, decision 0043).
- **4.** Solid controls on glass look out of place: done 2026-11-14 (items on glass are tints, proven by check-glass, decision 0043).
- **5.** Duotone icon tones are too close together: done 2026-11-14 (faded tone 0.42 / 0.38, decision 0043).
- **6.** Selected list rows touch the side edges but not the top: done 2026-11-14 (lists inset on every side, decision 0043).
- **8.** Switch hover looks bad; no hover halo: done 2026-11-14 (no halo; the handle grows a little, decision 0043).
- **9.** No glass on tables: done 2026-11-14 (flat rows, solid header, thin scrollbar, decision 0043).
- **10.** Table row hover looks bad: done 2026-11-14 (flat band, no checkbox halo, decision 0043).
- **12.** Composer send button height looks bugged: done 2026-11-14 (the composer is one pill, decision 0043).
- **13.** Press-to-square only where it fits: done 2026-11-14 (buttons stay round inside rounded containers, decision 0043).
- **14.** Selects must open the glass menu: done 2026-11-14 (the reference page loads the menu script, decision 0043).
- **15.** A real date picker: done 2026-11-14 (glass calendar with range, keyboard and a phone panel, decision 0043).
- **16.** Error fields: the red is too intense: done 2026-11-14 (normal fill; label, message and ring carry the error, decision 0043).
- **17.** Selected chips must not change size: done 2026-11-14 (chips keep one size; options in the Overhaul Review, decision 0043).
- **18.** Checkbox marks are too big: done 2026-11-14 (thin small marks, decision 0043).
- **20.** Slider must reach both ends: done 2026-11-14 (the handle travels the whole track, decision 0043).
- **21.** No stop dot peeking out under the handle: done 2026-11-14 (dots near the handle and at the ends are hidden, decision 0043).
- **22.** Color: normal, contrast-safe colors; accents stay accents: done 2026-11-14 (neutral surfaces, accent only on accents; options in the Overhaul Review, decision 0043).
- **23.** Badges look washed out in dark mode: done 2026-11-14 (one red badge in both modes, decision 0043).
- **32.** Don't autofocus fields in dialogs and sheets: done 2026-11-14 (the dialog takes focus, never a field, decision 0043).
- **33.** Field focus ring on glass feels off: done 2026-11-14 (hover fill stays during focus; fields on glass are tints, decision 0043).
- **34.** Replace bottom and side sheets with floating glass panels: done 2026-11-14 (floating glass panels, decision 0043).
- **35.** Side sheet: no edge glow down the side: done 2026-11-14 (panels float clear of every edge, decision 0043).
- **11.** Accordion: too fast, chevron should bend, not spin: done 2026-11-14 (accordion reveal + bending chevron, decision 0042).
- **19.** Radio: liquid selection, no inner dot: done 2026-11-14 (ink fill, no dot (window idea dropped by the owner), decision 0042).
- **25.** Skeleton: glitchy, and a wave instead of a blink: done 2026-11-14 (one sheen wave, decision 0042).
- **26.** Circular progress: 100% is a full circle; a more creative indeterminate: done 2026-11-14 (full ring, breathing arc, decision 0042).
- **27.** Linear progress: full at 100%, creative indeterminate, a realistic download demo: done 2026-11-14 (full bar, drop-like line, download demo on the progress page, decision 0042).
- **28.** Snackbars on glass, with a liquid arrival: done 2026-11-14 (glass, rises 14px, decision 0042).
- **29.** Tooltips: a bit faster and a better entrance: done 2026-11-14 (glass, rises 4px, appears after 350ms, decision 0042).
- **30.** Rich tooltips: rounder, with room around the action: done 2026-11-14 (extra-large corners, room around actions, decision 0042).
- **31.** Menus in the new motion style: done 2026-11-14 (items follow, decision 0042).
