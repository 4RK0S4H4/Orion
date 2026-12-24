# Orion 2.3.0 reviewed as engineering (main 0f17a50f)

All numbers and pictures are my own (scripts and `shots/` in this folder). Timings are medians on a shared 4-core machine; the spread is in brackets. Chromium only: Firefox and WebKit were not available. "4x" is a four times slower CPU at 390 px. Nothing in the repo was changed.

**Verdict.** A demanding team could adopt Orion today for server-less, single-app pages written in plain HTML. It should not adopt it yet for a React, server-rendered or strict-CSP product, or for one that redraws its views often. The CSS, the tokens, the contrast proofs and the keyboard work are better than most published systems. The JavaScript is a page script that grew into a framework without a framework's lifecycle, and that is where the lag, the leaks and most bugs come from.

## Scores

| Area | /10 | Why |
|---|---|---|
| API design | 6 | One consistent idea (markup plus data attributes), listed dials, helpful warnings, a frozen and checked public list of 1,823 names. But state lives in three places, the DOM is rewritten under the author, `S4.table()` returns its internal object, and there is no teardown. |
| Robustness | 6 | 17 kinds of bad markup threw nothing; the bundle can be loaded twice. But removing an open dialog locks the page, two animation helpers overwrite app text, and navigation state can split for good. |
| Speed | 5 | Taps paint quickly, but content is readable 210 to 290 ms after release on a fast desktop, almost all of it chosen waiting. Rendering a view costs about 190 ms of script on a desktop and about 1 s at 4x. Eight app templates shift past the "good" layout-shift limit on load. |
| Accessibility | 7 | The tree, names, keyboard and contrast are very good. Forced colors blanks the selected label in four components, bars hide the focused control on phones, and 400% zoom leaves little room. |
| Test quality | 6.5 | Broad, steady, with known-bad fixtures. It proves what the builders thought of: speed budgets are the build's own numbers times 1.75, and nothing measures load shift, time to readable content, mount cost, leaks, removal or a framework. |
| Framework-friendliness | 4 | No teardown, hydration fails, a bare table crashes React, controlled values go stale, themes fail under a strict CSP, no modules, types or package. |
| Maintainability | 6 | Decisions are excellent and sources are commented and layered. But 68 initialisers share one global, there is no type checking, the minifier is home-made, and rules pile up (about 4,800 lines of checker, 8,400 of tests). |

## Why real apps feel laggy

Two separate causes. The current budgets see neither.

**On powerful desktops it is choreography, not computing.** Time after release until the new words are half visible / fully visible / still:

| 1280, full speed | Next paint (INP) | Shipped | Prototype without the waits |
|---|---|---|---|
| Showcase view switch | 48 (32-64) | 241 / 293 / 413 ms | 135 / 185 / 290 ms |
| Menu, last item | 48 (40-72) | 239 / 290 / 273 ms | 84 / 133 / 133 ms |
| Panel | 80 (48-88) | 173 / 223 / 223 ms | 107 / 158 / 158 ms |

The prototype swaps the view at once, sets the Emerge delay to 0 and staggers items by 6 ms for the first four. No spring or fade changed.

**On phones, and wherever an app redraws, it is set-up work.** At 390 and 4x: view switch readable at 444 to 486 ms, INP 112 to 120 (72-224); table sort INP 344 (256-504); table search 264 (184-320); panel 240 (200-272); menu 160 to 184. "Good" is 200 or less. For a phone view switch the browser spends about 245 ms on style (50 passes) and 107 ms on layout, against 32 ms of script: scripts write, then read `getComputedStyle` or `getBoundingClientRect`, over and over.

Good, leave it: scrolling. 200 to 3,000 plain rows scroll at a 17 ms median frame with Orion loaded. Only 1,000 rows or more at 4x drop frames (95th percentile 67 ms; 3,000 rows 217 ms, against 117 with CSS alone). Typing is fine (16 desktop, 80 phone).

---

## Findings, ranked by how much fixing them improves Orion

### 1. Every render pays for all of Orion, one element at a time (blocker for real apps)
**Person:** an app that redraws its view after each tap stutters on a desktop and freezes on a phone.
**Evidence:** putting a real 447-element view (Showcase Controls) in with `innerHTML` costs 187 to 199 ms of script (181-245) at full desktop speed and about 1,018 ms (898-1,112) at 4x. About 170 of the 190 ms is forced layout, one per instance: button groups 82, tabs 30, FAB 29, skeleton 19. 500 plain rows cost 7 ms with no script, 241 with core and 692 with the full bundle (4x). A 200-row list takes 105 ms to mount at full speed with Orion, 47 with CSS alone.
**Root cause:** `components/core/core.js:29-33` calls `S4.init(n)` for every added node, and each call runs all 68 registered `querySelectorAll`s (31 in core). Drawing an icon adds an `svg`, which triggers another full `init`: 200 rows with one icon make 201 calls. Each component then measures and writes on its own.
**Fix:** (a) one pass per batch: gather added nodes by parent, ignore Orion's own nodes (icons). For 500 sibling rows at 4x this alone took 603 ms (452-706) to 18 (7-31). (b) For a real view that only gains about 15%, so also give components a read phase and a write phase, with all measuring done once per frame. (c) Match by one scan of class names, not 68 queries. (d) Test it: "replace a 450-element view in under 50 ms at 1x".
**Decisions:** extends 0126, which batched taps but not mounts.

### 2. Content waits for choreography, and the measure used cannot see it (major)
**Person:** every tap answers at once, then makes you wait for the words. This is the "laggy on a fast PC" report.
**Evidence:** the table above.
**Root cause:** `components/motion/motion.js:250` (`sharedAxis`) fades the old view out for 90 ms before the new one starts its 120 ms fade; `motion.js:131-151` waits 80 ms, then 25 ms per menu item up to the ninth. Reduced motion barely helps: 175 against 186 ms to half visible, so people who ask for less motion still wait.
**Fix:** a rule that content is readable within 100 ms of release on a desktop. Swap views on the tap and only fade the new one in; Emerge delay 0; stagger capped at 25 ms in total; under reduced motion swap at once. On a phone the same patch made words readable sooner (486 to 394 ms) but moved the layout into the tap (INP 120 to 336), so there paint the pill first and swap on the next frame, and make the new view cheaper (finding 1).
**Side bug:** `motion.js:131` reads `parseFloat(...) || 80`, so an app that sets the public token `--s4-motion-emerge-delay` to `0ms` still gets 80.
**Decision is wrong:** 0116 (lines 49-50) says the delays "were not the cause" because the first frame arrives in time. That frame has no words in it. Also touches 0046, 0091. How much overlap looks right is taste; the wait is not.

### 3. Pages rearrange themselves while loading (major)
**Person:** on a desktop the page appears with a squeezed column (a heading with one letter per line), no icons, then the rail slides open and everything moves. `shots/load-calendar.png`.
**Evidence:** layout shift at 1280 on localhost, three steady runs ("good" is 0.10 or less): calendar .378, list-detail .32, desktop app .261, dashboard .196, gallery .16, data table .143, editor .14, chat .112. At 390: calendar .265, gallery .16. At 390 and 4x the longest single task on load is 694 ms (data table) and 1,114 ms (Showcase).
**Root cause:** `components/nav-rail/nav-rail.js:85` decides the 240 px width in script after load and animates it, laying the page out on every frame. Icons, tables and splits only take their size after the script.
**Fix:** let a CSS container query set the resting rail width; never animate the first layout; reserve icon and table space in CSS; set up what is off screen when idle. Add a layout-shift limit of 0.05 to the page checker. Touches 0072 (the rail glide is right for a press, wrong at load).

### 4. Nothing is ever taken down (major)
**Person:** an app left open all day grows slower.
**Evidence:** each mount and unmount of a real view leaks 651 nodes, 74 listeners and about 18 KB. After 55 mounts: nodes 3,790 to 39,601, listeners 571 to 4,641.
**Root cause:** `S4.util.onLayoutChange` (`core.js:119`) pushes for ever; button groups, tabs, tables, selects, the app shell, color fields and the top app bar add their own window or document listeners. There is no destroy and the observer ignores removed nodes.
**Fix:** `S4.register(name, init)` where init receives an `AbortSignal` and may return a cleanup; the same observer runs cleanups for nodes still detached a tick later; a public `S4.destroy(el)`. Test: 50 cycles, flat counts.

### 5. Removing an open dialog locks the page for good (major, one-line class of fix, do it now)
**Person:** the page cannot be scrolled again until it is reloaded. Every framework that renders `{open && <dialog>}` does this.
**Evidence:** after `dialog.remove()`, `<html>` keeps `data-s4-modal="page"` with overflow hidden; the wheel leaves scrollY at 0 (`bugs.mjs`, case A).
**Root cause:** the observer at `core.js:61` watches only the `open` attribute, not removal. Introduced in round 131 by decision 0127 for speed.
**Fix:** recheck when nodes are removed while the lock is on. Add a removal case to `tests/regress.mjs`.

### 6. Forced colors blanks the selected item (major, accessibility)
**Person:** a Windows contrast-theme user sees a blank box where the selected tab, selected filter chip, current step and current page number should be; linear progress shows no value at all.
**Evidence:** `shots/forced-progress.png`, `shots/forced-chip.png`, `shots/forced-steps.png` (Chromium's emulated forced colors; worth one look on real Windows).
**Root cause:** the browser paints a Canvas plate behind text, and white HighlightText lands on it. `forced-color-adjust: none` is on the menubar, tree, nav bar and doc tabs, but missing in `stepper.css:44`, `pagination.css:38`, `chip.css:183` and the enhanced label rule at `tabs.css:139`. `date-picker.css:232`, `button.css:138` and `icon-button.css:122` have the same pattern, which I did not see fail. Progress: `progress.css:175` loses to the more specific `[data-value]::before`. The glass top bar also stays 75% see-through, so content shows behind its title.
**Test gap:** `tests/reach.mjs:347` only asks whether a control has a visible boundary, so all of this passes. Compare the label's pixels with its ground instead.

### 7. Framework apps break in quiet ways (major)
- **React and a bare table:** `table.js` wraps `.s4-table` in a new parent, so React throws NotFoundError when it removes or inserts beside it, and the tree goes. The 20 other components I tried with React 19 were fine.
- **Server rendering:** hydration fails ("the tree will be regenerated") because the script edits the markup first. `data-s4-skip` stops the observer but not the first pass, so there is no way out.
- **Stale controls:** setting `.value` on a date field or slider leaves the old display (the field shows Jan 2, 2026 while its value is 2027-05-06); `form.reset()` leaves the slider at 80%. A changed `data-icon` keeps the old picture; a later `data-tooltip` is never bound.
- **Copied markup:** the "done" marker is an attribute (`data-s4tabs="1"`), so cloned or restored HTML (htmx, Turbo, snapshots) has dead tabs.
- **Web components:** styles work, but in a shadow root menus do not open and nothing sets itself up.

**Fix:** keep instances in a WeakMap, not attributes; never add a parent the author did not write; observe `data-icon` and `data-tooltip`; listen for `reset` and offer `S4.refresh(el)`; a manual start option; one tested React example.

### 8. Navigation has two owners (major; issue 50)
Reproduced in all three cases. Afterwards the title says one view while a view and a page both show, and later navigation stays broken.
**Root cause:** `app.js` and `page.js` keep separate transition states and work out "current" from the `hidden` attribute, which only flips halfway through; the title swap's timer then writes last.
**Fix:** one navigation state per app, set at once; the last call wins and cancels the one before; `go` and `open` return promises. The same root makes two apps on one page fight: both read the URL hash, so choosing a view in one switches the other. A patch for the three reported cases alone will come back.

### 9. The focused control hides under Orion's own bars, and 400% zoom is cramped (major, WCAG 2.4.11 and 1.4.10)
At 390x700, 5 of 40 Tab stops on the board, 2 in the Showcase and 1 each in dashboard and gallery land fully under a bar (`shots/focus-kanban.html.png`). Only sites have block `scroll-padding` (`site.css:30`); app scrollers have none. At 320x256 (400% zoom) bars and the FAB take 128 to 200 of 256 px (`shots/zoom400.png`). **Fix:** scroll padding from the real bar heights on the app scroller; under about 400 px of height undock the bars.

### 10. A strict CSP breaks theming in silence (major for companies)
With `style-src 'self'`, `S4.theme({ seed })` does nothing and says nothing (primary stays black), and icon and chart styles are blocked (24 violations on the dashboard). Trusted Types throws. **Fix:** constructable stylesheets instead of `<style>` elements, attributes instead of inline styles in SVG strings, a nonce option, and one test page with a strict policy.

### 11. Animation helpers overwrite the app's data (major)
If an app writes text while `swap` or `roll` is running, the old target wins: the app set "Settings" and "99", the page ended on "Archive" and "42". Live numbers can stay wrong. `motion.js:310` and `:328`: `land()` writes after a timer without checking. **Fix:** if the text is no longer what the animation wrote, cancel and leave it. Touches 0093.

### 12. The other open issues

| Issue | Reproduced | Root cause | Fix |
|---|---|---|---|
| 43 table fit | Yes: the column went from 267 to 100 px and wrapped to five lines | `table.js:382` measures the default format and ignores `cell`; first sizing only adds 24 px | Measure what the cell drew, in `fit()` and in `size()` |
| 45 null in charts | Yes: a sliver, listed as 0 | `chart.js:37` `+v \|\| 0` also turns NaN and "N/A" into 0 | Keep null: no mark, a gap in lines, "No data" in table and readout |
| 49 menu checkbox | Yes: checked state flips, no event | Only radio items fire `s4-select` | Fire `s4-change` with `{ value, checked }` |
| 50 navigation race | Yes | Finding 8 | Finding 8 |

45 is the serious one: it shows people a false number.

### 13. Tests and checks (major as a group)
- **Budgets written to match the build.** `tests/speed.mjs:63-91` allows 1.75 times what round 130 itself measured. That catches regressions, never slowness. Keep it, and add fixed human limits: INP 200 ms at 4x, words readable in 100 ms at 1x, load shift .05, view replacement 50 ms.
- **Order matters:** `test:speed --only=menu` skips the menu, because the page is left on a view set by the test before.
- **Never tested:** removal, repeated mounting, frameworks, hydration, strict CSP, shadow roots, clones, `form.reset()`, two apps on one page, calls made during a transition.
- **Waits can hide defects:** `quiet.mjs` waits until the page is still, for up to 5 s. Right for steadiness, but it means almost every check judges the end state. How long the wait took is the useful number and is thrown away.
- **Over-fitted:** many checker rules came from one page and one round. Each has a known-bad fixture, but no known-good rate. Run the checker on ten pages nobody tuned and drop or demote rules that misfire.
- **Slow or redundant:** `npm run check` took 39 s here, 27 to 39 s each for accent, charts, glass and bundle. Three are sweeps of all seeds that only need to run when tokens or color code change. Not urgent.
- **Rounds 130 to 145: I found no quietly weakened check in what I read** (the diffs since a1b84f75 of the page checker, the mid-motion check and the accent check, and part of the test diffs; not every line). Exemptions added (autofill shadow, scrollbar strips, sideways scrollers) are explained and narrow. The seeded `Math.random` in the accent check is right. Decision 0137 is sound: the skip needs a green full run of the same commit.

### 14. No package, modules or types (minor today, a blocker for a TypeScript team)
`package.json` is private with no exports; there are no `.d.ts` files, although `api.json` could generate them. The full bundle is 138 KB of script and 70 KB of CSS gzipped (core 38 and 42), and packs are the only way to take less. A missing `data-menu` or `data-dialog` target fails with no warning.

### 15. Smaller accessibility items (minor)
Desktop app document tabs: plain buttons inside a tablist (axe critical) and two banner landmarks. Visible text missing from the accessible name on calendar days, gallery tiles and logos. Otherwise axe on 20 templates and the Showcase is clean; its contrast hits are false alarms on hidden copies.

---

## Good, leave it
- CSS layers: 2 `!important` in the whole bundle and mode rules at zero specificity, so app CSS wins without a fight. Better than most published systems.
- Contrast proven for every seed, with known-bad colors that must fail.
- Keyboard: menus take the first item at once and accept keys while still opening; dialogs return focus.
- The dials: listed values, clear warnings, nothing written when wrong.
- The upgrade contract: frozen releases, checked names, a migration script.
- Table windowing and search caching (round 130), and moving elements in the DOM does not bind twice.

## Breaking changes to take in the next major
They get harder with every app built.

1. **A lifecycle:** init, update, destroy; instances in a WeakMap; markers leave the public DOM.
2. **No restructuring of authored markup:** the author writes `.s4-table-wrap`; pills and other helpers go inside elements marked as Orion's.
3. **Modules, types and an npm package.** Setting up on load becomes one import (`orion/auto`), kept as the default for the plain script file.
4. **One navigation API:** one state per app, promises, last call wins, and an option for who owns the URL.
5. **One token namespace.** 191 `--md-*` names sit beside 383 `--s4-*`. Publish `--s4-*` for all, keep the old names as aliases for one major, have `upgrade.mjs` rewrite them.
6. **One naming scheme for internals:** today `data-s4tabs`, `data-s4copy-host`, `data-s4-moving` and unregistered `s4-w1` to `s4-w4` elements. The `s4` prefix itself is fine; leave it.
7. **One event contract:** every control fires `s4-change` with a typed, documented detail.
8. **A public face for `S4.table()`** instead of the internal object (`raf`, `wrap` and the rest).
9. **Missing means missing:** null in charts is no data.
10. **Readable first:** new motion defaults without waits. Visible to everyone, so it belongs in a major, but it needs a lab with the owner soon.

## Order I would work in
Now, as fixes: 5, 6, 11, issues 43, 45 and 49, the `|| 80` bug and scroll padding. Next: 1 and 3, which change how every app feels without changing a design. Then the owner's decision on 2. Then the major: 4, 7, 8, 10 and 14.

## What I did not check
WebKit and Firefox, a real phone, a real screen reader, real Windows contrast themes. First-load times come from a simulated 9 Mbps, 150 ms connection.
