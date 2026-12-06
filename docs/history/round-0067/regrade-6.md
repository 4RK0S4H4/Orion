# Orion re-grade 6 (commit eeaf005), independent reviewer

Method: local server (`python3 -m http.server`, 127.0.0.1), Playwright Chromium (the only browser installed here). 25 pages x (390 dark, 1280 light, 1600 light) = 75 shots: the hub, the Showcase, the components gallery, all 21 files in `templates/` and `examples/brand-trial`. **Zero horizontal overflow, zero page errors, zero console errors or warnings, zero failed requests on all 75.** I looked at contact sheets of every page at 390, 1280 and 1600 and at the Showcase, Parley, Linnea, Relay and the hub at full size. Probes by hand: Tab order and the skip link (Showcase, Linnea, Parley, Tally), F6 and Shift+F6 in Parley, the palette (Ctrl+K, Escape twice, a click and a tap on the search button), Back and Forward in the Showcase, Back with a dialog or the palette open on a phone, 0078 range selection on Linnea, Linnea's columns at 1024, 1280 and 1440, `S4.theme` with 21 odd values, the phone dialog, window controls in a stubbed Windows shell at 125% (LTR light, RTL dark, maximized), the glass line on the tab bar in light, dark and `prefers-contrast: more`, 0085's neutral secondary actions on every template, `upgrade.mjs` dry run on `tests/fixtures/upgrade/app-1.0`.

Commands: `npm run check` passes. `npm run test:suite` passes (107 pages, 1499 page runs, plus 13 dial presets x 59 pages). `npm run test:reach` passes (100 pages, 1621 runs). `npm run test:back` passes. `npm run test:pages` (every template and the Showcase): "0 error(s), 0 warning(s)"; the brand trial is clean too. `test:lean`, `test:upgrade`, `test:regress`, `test:layout` and `test:network` pass ("23 pages, every file fetched once, every page inside its budget"). **`npm run test:checker` failed once of two runs**: `bad-motion-late.html` was not caught (the first run had my screenshot pass running beside it; the second run, idle, passed; six direct page-checker runs of that fixture all caught it). The page checker on the hub (`index.html`): **7 warnings** (below).

WebKit and Firefox, from CI on eeaf005 (`gh api .../check-runs`, job logs 145823472928 and 145823472915): "Production suite passed: 107 pages, 236 page runs (webkit; 390 dark, 1280 light, reduced motion), nothing wrong", the same for Firefox, and "Reach suite passed: 100 pages, 1621 page runs ... (webkit)" and "(firefox)". All four jobs (`pages`, `tokens`, `browsers (webkit)`, `browsers (firefox)`) are green on the last three commits. Before that, the Chromium `pages` job was red on 8 of the 20 pushes since 2026-12-04 (mid-motion "late" and "snap" on Parley, Spool, the gallery and the kanban; issue 143), and on 80f80ad and 75d5e88 it was red only because a known-bad motion fixture was not caught (`bad-motion-late`, `bad-motion-grip`); a re-run of 80f80ad passed.

Not checked: WebKit and Firefox locally (CI only, and CI runs them at 236 page runs, without the dial presets), real devices, screen readers, print on paper, a real Electron or Tauri shell, the touch grid hint (Chromium's `hasTouch` does not give a coarse pointer here; the suite claims it).

| Area | R3 | R4 | R5 | R6 |
|---|---|---|---|---|
| Foundations | 9 | 9 | 9 | 9.5 |
| Behaviour | 8.5 | 9 | 9.5 | 9.5 |
| Accessibility | 8.5 | 8.5 | 9 | 9.5 |
| App Components | 9 | 9 | 9 | 9.5 |
| Visual Hierarchy | 8.5 | 8.5 | 9 | 9.5 |
| Desktop Apps | 8.5 | 8.5 | 9 | 9.5 |
| Websites | 8.5 | 9 | 9 | 9.5 |
| Per-App Customization | 9.5 | 9.5 | 9.5 | 9.5 |

Every area moved or held, and nothing I found is major. Still no 10: each area has one or two fixable items (below), and one of them, Back under an open dialog, is medium.

## Review 5's items, re-checked
1. **N1 font fetched twice: fixed.** My 75 shots saw no URL fetched twice (outside the templates index, whose live previews are iframes of the same files, served from cache). `test:network` proves it on 23 pages against `scripts/budgets.mjs`: sites 141.1 KB of 150 (pricing, site), lean app pages within their budgets.
2. **N2 Ink Track as a second accent: fixed** (decision 0082). Larkline's Settings, Tally and the Showcase show neutral selected options; the checker warns on more than one accent selection (`loud-selection.html`). The hub still shows four accent fills at rest (new item H1).
3. **N3 `S4.theme` silent: fixed.** Every bad value I tried warns and writes nothing (`density: 'tight'`, `seed: 'notacolor'`, `surfaces`, `corners`, `mode`, `scale`, `energy`, `gray`, `headings`, `page`, `variant`, `contrast`, `buttons`, `displayWeight`, `rail`); unknown keys name the right API (`accent` names `seed`, `icons` names `S4.icon.use`). Two leftovers: `density: 'roomy'` is written on an app shell without a word although 0056 keeps roomy for content sites, and `save: 'yes'` passes silently (C1).
4. **N4 ring under pinned cells: fixed.** After Shift+Down on Linnea the focused row has its ring on all four sides over the pinned checkbox, expand, catalogue and actions cells (`sel_focus.png`); `ringAudit` covers it.
5. **N5 tables at common widths: fixed.** Linnea keeps Status on screen at 1024 (Catalogue, Taxon, Status, Specimens), 1280 (adds Locality) and 1440 (adds Collected); nothing is off to the side; folded columns are in the Columns menu.
6. **N6 bypass blocks: fixed.** The first Tab is "Skip to Content" on the Showcase, Linnea, Parley and Tally; Enter lands on `MAIN#s4-main` and the address does not change. In Parley F6 from main goes to the status bar (the inspector is closed), then the menu bar, the rail, main; Shift+F6 from the menu bar goes to the status bar.
7. **N7 Parley's accent text: fixed** in Parley (Copy Source, Previous, Next, Use neutral; scores `on-surface-variant`). Not applied in Relay (A1).
8. **N8 drift: partly fixed.** The gallery and button README no longer say outlined. New drift from round 0067 (F3).
9. **N9 headroom: partly fixed.** Site 141.0 of 150 and icons-app 25.0 of 28 have room; six budgets are still within 5% (F2).
10. **N10 the selection bar: fixed.** With 8 rows selected at 1600 the bar spans the top ("8 Selected", Send to Conservation, Export, Delete with words).
11. **N11 a resting selection on the phone: fixed.** Parley at 390 shows no selected line.
12. **N12 upgrade report noise: partly fixed.** Unmatched judgment items are folded into one line ("Also changed, nothing in the app matched (30)"), but 12 retired glass tokens are listed under "Removals to do by hand" for an app that uses none of them (F4).
13. **N13 device pass: mostly done by the owner** (iPhone Check, Desktop Check in Electron on Windows). What is left is in the device-only list.
- R5 Top 10 item 7 (WebKit and Firefox in CI): **done**, blocking since round 0067, green. Item 10 (release 1.2.0): **not yet**; CHANGELOG still "## [1.2.0] - Unreleased", no `releases/1.2.0/`.

## Per-area notes
**Foundations 9.5.** The network budgets now describe real requests; every engine runs in CI and is blocking; `check:api`, upgrade and lean proofs hold. Off 10: a known-bad motion proof that is not caught every time (F1), six budgets inside the 5% line that 0081 says to win back first (F2), drift (F3), the upgrade report listing removals the app does not need (F4).

**Behaviour 9.5.** Range selection works exactly as 0078 says (click 1, Shift+click 4: 4; Ctrl+click 6: 5; Ctrl+Shift+click 8: 7; Shift+Down: 8; Ctrl+A: "5,000 Selected"; Escape clears and focus stays on the row). Back and Forward in the Showcase change the screen and focus the view. The palette's first Escape clears the box, the second closes it and focus lands on main; a click or a tap on the search button puts the cursor in the box (0087), and Escape returns focus to the button. Off 10: **Back with a dialog or the palette open changes the view behind it and leaves the dialog up** (B1).

**Accessibility 9.5.** Skip link and F6 everywhere they belong; the grid ring is whole; the phone dialog takes focus on itself and Escape returns it to "Delete All Notes"; WebKit and Firefox pass reach (RTL, 200% text, forced colors, `prefers-contrast: more`). The owner's iPhone Check covered VoiceOver on the Showcase and Linnea. Off 10: B1 (a screen-reader or keyboard user who goes Back is left in a modal that asks about a screen no longer shown); NVDA or Narrator on the grid not done here.

**App Components 9.5.** Tables, selection, the dialog card on a phone (16 inset, bottom corners 32, Cancel tonal and Delete tonal error, 96% glass with a half-pixel line at 2x), switches, the rail's scrolling items. Off 10: Relay's secondary actions (A1); Parley at 390 has no way to Search and Commands, Next Untranslated, the languages or the files (the visible controls are the three filter chips and the five tabs) (A2).

**Visual Hierarchy 9.5.** Templates at 1280 and 1600 read calm: one filled action and one accent selection on Parley, Linnea, Tally, Relay, the Showcase. Off 10: the hub, the first page anyone sees, shows four black fills and a pressed chip at rest (header Open Showcase, hero Open the Showcase, Trails, Plan a Run) and fails its own checker (H1); Relay (A1).

**Desktop Apps 9.5.** In a stubbed Windows shell at 125% the controls are 46 x 40 cells at x 1142, 1188, 1234 with nothing to the end edge; Close hovers in `rgb(196, 43, 28)` with a white mark, inset 4, corners 8/4/8/8 (RTL 4/8/8/8, mirrored to x 0, 46, 92); marks are thin and small; Maximize turns into Restore when maximized; F6 cycles; the rail's items scroll between a fixed header and footer. Off 10: the Restore mark (Solar's quit-full-screen at 10px) reads as a four-point star, not Windows' two squares (D1); A2.

**Websites 9.5.** Sites are 141 KB on the wire against 150, fetched once; landing, pricing, docs, blog and site read well at 390 and 1600. Off 10: H1, the hub is not in `test:pages` so its 7 warnings (5 labels not in Title Case: "Navigation and shell 17", "Containment and data 22", "Expand in place", "Direct manipulation", "Small rewards", "Command palette"; and the 0070 warning) go unseen.

**Per-App Customization 9.5.** Every dial validates and warns. Off 10: C1 (two inputs still pass without a word). This is the closest area to a 10.

## New findings
**B1 [medium: Behaviour, Accessibility] Back under an open dialog, palette or panel changes the view behind it.** Showcase at 390: Settings, tap Delete All Notes, then Back (`page.goBack()`, which is what the iPhone's edge swipe and a desktop browser's Back button do): the address goes from `#settings` to `#`, Home shows behind the scrim, and "Delete all notes?" stays open over it (`back_dialog.png`). The same with the palette open (`back_palette.png`). 0064 and `dialog/README.md` say Back puts a dialog away; `dialog.js` relies on Android's Back sending `cancel`, which no other platform does. Fix: on `popstate` (and `hashchange`) close the topmost open modal (dialog, palette, modal panel) as Cancel and put the address back, or push a history entry when one opens on a phone; add the case to `tests/back.mjs`.

**F1 [medium: Foundations] A known-bad motion proof is not caught every time.** `npm run test:checker` failed here once ("✗ bad-motion-late.html: a rail tree dropped once the collapse has arrived (late) is an error") while another job ran beside it, and CI's blocking `pages` job failed the same way on 80f80ad (re-run passed) and on `bad-motion-grip.html` at 75d5e88. A rule that a known-bad page passes some of the time is not yet a rule (0067), and it makes `main` red by chance. Fix: make the `late` and `affordance` reads deterministic under load (hold the end state until the picture is taken, retry the known-bad read a fixed number of times before passing), and run `test:checker` 20 times under CPU throttling as its proof.

**F2 [small: Foundations] Six budgets sit inside the 5% line.** From `npm run check`: commands 11.7 of 12 (2.5% left), lean pages 164 of 170 (3.5%), core css 42.2 of 44 (4.1%), data 42.2 of 44 (4.1%), core js 38.1 of 40 (4.8%), direct 9.5 of 10 (5%). 0081: "within 5% of one, win room back first". Related: every app page carries the full variable Inter, 161.3 KB, more than its whole bundle (80 to 104 KB); sites carry a 63 KB subset. Fix: win back room in core, data and commands; ship an app Latin subset (or say in a decision why apps need the whole font).

**F3 [small: Foundations] Drift from round 0067.** NEXT.md's "Now" says "Next: merge `round67/hairline`, publish; update CLAUDE.md's Glass, 0088 and CI lines", all done at eeaf005; PLAN.md says flat glass "is built on `round67/glass`"; the CHANGELOG 1.2.0 intro says "Rounds 0059 to 0066 (decisions 0067 to 0085 ...)" while the entry runs to 0088; `migrations/1.2.0.json` still describes the line as "one neutral device-pixel line" (it is now the glass's own text color), and `upgrade.mjs` quotes that text to apps. Fix: correct the copy; `check:words` could flag "neutral device-pixel line".

**F4 [small: Foundations] The upgrade report lists removals an app does not have.** For `app-1.0` (no glass token anywhere) the report's "Removals to do by hand" lists all 12 retired glass tokens, which are still aliases until 1.3.0. Fix: list a removal only where the app uses the name; put alias-only retirements in the folded line.

**H1 [small-medium: Visual Hierarchy, Websites] The hub breaks one accent job and Title Case.** At 1280 the page checker warns: "3 accent fills: Open the Showcase, Trails, Plan a Run" (plus the header's Open Showcase); Trails is a pressed chip at rest (0070: no pressed chip at rest); five labels and one heading are sentence case. Fix: step the preview card down (no pressed chip, Plan a Run elevated), Title Case the labels, and add `index.html` and `components/index.html` to `test:pages`.

**A1 [small: App Components, Visual Hierarchy] Relay does not follow 0085.** Beside the filled Reply, Add Note is a tonal accent fill and Customer accent text (`crop_relay.png`); 0085 says the other actions in the main action's row take `data-color="neutral"`. Pricing's header Sign In (accent text beside Start Free) is the same pattern. Fix: neutral in both; a checker warning for accent buttons in the main action's row, with a fixture.

**A2 [small: App Components, Desktop Apps] Parley at 390 hides its commands.** The only controls on screen are Untranslated, Needs Review, Approved and the five tabs: no Search and Commands, no Next Untranslated, no way to change language or file. A desktop app narrowed to a phone should keep a way in (a search button and a menu in the top bar). Fix: show the palette button and an overflow menu under 600.

**D1 [small: Desktop Apps] Restore reads as a star.** At 10px the quit-full-screen mark (four inward corners) looks like a sparkle (`winctl_sheet.png`, third row); Windows draws Restore as two overlapping squares. An owner taste call: a Line Duotone two-squares mark, or keep and record why.

**C1 [small: Per-App Customization] Two inputs still pass silently.** `S4.theme({ density: 'roomy' })` on an app shell writes `data-density="roomy"` with no warning (0056: roomy is for content sites); `S4.theme({ save: 'yes' })` passes without a word. Fix: warn on roomy inside `.s4-app`, take only a boolean or a key for `save`.

**E1 [small: all, coverage] WebKit and Firefox run a smaller suite.** CI runs 236 page runs per engine against Chromium's 1499; the dial presets and Chromium's own audits are Chromium only. Fix: add the dial presets at 390 dark to the WebKit job (Safari is the owner's browser).

## Top 10 for the next round (ordered by impact on reaching 10)
1. **B1 Back closes the open modal** (dialog, palette, modal panel) instead of changing the view behind it; a test in `tests/back.mjs`.
2. **F1 deterministic motion proofs**: `bad-motion-late` and `bad-motion-grip` fail every time under load; prove it with repeated throttled runs; publish only on green CI.
3. **H1 the hub follows its own rules**: one fill, no pressed chip, Title Case; the hub and the gallery join `test:pages`.
4. **F2 headroom**: win back room in commands, core, data and the lean pages; decide the app font (a subset or a recorded reason).
5. **A1 neutral secondary actions** in Relay and the pricing header, and a checker warning with a fixture.
6. **A2 Parley on a phone**: a search button and an overflow menu so every command is reachable.
7. **E1 WebKit gets the dial presets** at 390 dark.
8. **F3 and F4**: the round-0067 drift, and an upgrade report that lists only removals the app uses.
9. **D1 and C1**: the owner's call on the Restore mark; warn on roomy in an app and on a bad `save`.
10. **Release 1.2.0**: date the CHANGELOG, `node scripts/release.mjs`, build, re-package the skill.

## Device-only items (never hold a score down)
- Safari on the iPhone: the restored device-pixel glass line on a menu, a snackbar, the FAB and the tab bar, light and dark (not the Claude app's in-app browser); the owner's call on glass under Increase Contrast (solid today, by design).
- iPhone: tap search and see the keyboard rise at once (0087); the Back swipe with a dialog open (B1, once fixed); steps 1 and 7 of the iPhone Check again (issues 118, 121).
- Windows (Electron): Close's stray red pixels (issue 132, not reproducible headless), a top-edge resize of Parley (issue 131), collapsing Parley's rail and opening a folder (issues 134 to 138), the window controls at 100%, 125% and 150%.
- Narrator or NVDA on Linnea's grid and the selection announcements; a real Tauri shell.

## Honest ceiling
I would ship all eight areas today. The system is now proven in three engines on every push and every R5 blocker this environment can check is closed. To reach 10 under PLAN.md's finish line, review 7 must find nothing above minor: that needs B1 and F1 fixed, and H1 so the front page passes its own checker. The rest are small and could be written down as known limits at the hard cap.
