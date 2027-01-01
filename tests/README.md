# Production suite

`npm test` runs these (the first two are the long ones):

1. **`npm run test:suite`** (`tests/suite.mjs`): every component reference page, every template, the showcase, the
   hub and the tokens page, in **Chromium and WebKit** by default (Firefox too with `--browser`, see below), as a 390px dark phone and a 1280px light desktop, plus a
   reduced-motion pass over the templates and the showcase. On each page it checks the load (no errors, no failed
   requests, no sideways scroll, every icon drawn, no duplicate ids, every control named, every field labelled),
   focus rings (none cut off by a bar, a scrolling pane or the screen edge), touch targets (24px at 390), and then
   **uses the page**: opens and closes every dialog, panel, menu, expand, inline confirm, accordion, tab and date
   picker, visits every view. Overlays must fit the screen, close with Escape and give focus back; nothing may be left
   open or stuck mid-animation.
2. **`npm run test:pages`**: the skill's page checker (`skill/orion/scripts/check.mjs`) over the templates, the
   showcase and every component's reference page (since round 149): text contrast as rendered (on glass too), and lint of each page's own CSS. `tests/pages.mjs` runs it on two
   pages at a time (`S4_JOBS`), each exactly as `check.mjs page.html` would, the reports in order (round 120).

**Waiting (decision 0119, round 120).** No test sleeps for a fixed time after an action: it waits until the page holds still
(`quiet(page)` from `skill/orion/scripts/quiet.mjs`: no animation on its way, no page timer of a second or less still to fire,
no clipboard write, fetch or added script pending, no font loading, two frames in a row; 5s is a ceiling), waits on a state with
`until(page, fn)`, or, inside the page, `window.__s4quiet.idle()`. Only a held gesture keeps a fixed time. `S4_QUIET_DEBUG=1`
prints each wait that reached its ceiling. `node tests/stress.mjs --what=slider|twice|rail --browser=… --runs=40 --parallel=4`
runs one check again and again (four at a time loads the runner like the suite's four workers) and prints the failure rate.

3. **`npm run test:checker`** (`tests/checker.mjs`, decision 0067): known-bad pages in `tests/fixtures` (a table nothing
   stacks, a FAB straight in a rail, unknown dial values) must fail the page checker with the named message, and
   `S4.theme` with a value off a dial's list must warn and write nothing. A rule that no known-bad page fails is not a rule.
4. **`npm run test:reach`** also runs (decision 0073) `reflowz` (320 wide, text at 200% two ways: no sideways scroll, no split word, no control
   whose content sticks out of its box), `dirflip` (dir flipped after load: ink, tabs and nav highlight re-measure) and `long320` (long phrases and
   words in every trailing, meta and label slot at 320). `test:suite` clicks every popup opener and requires Escape to close it with focus on it,
   and runs every page with the clipboard refusing. `test:checker` proves each on a known-bad fixture.
   `test:suite` also runs `selectAudit` (decision 0078) in Chromium at 1280: every collection that selects several (a table with a select column,
   a multi-select tree or listbox, `data-selectable`), on a fresh copy of its page, is driven with click, Shift+click, Ctrl+click, Shift+Up,
   Ctrl+Down, Space, Escape, Ctrl+A, Shift+Space, Shift+Home and Shift+PageDown, and the selected set, the focus, the live region and
   `aria-selected` are checked after each; a single-select listbox or tree must ignore Shift+Down. With `SUITE_PROGRESS=1` it prints one
   `select …` line per collection.
5. **`npm run test:back`** (`tests/back.mjs`): Back from a page (the browser's Back and the top bar's) restores the
   view's scroll and returns focus to the opener, in the editor, the calendar and the Showcase, at 390 and a short desktop window.

5a. **`npm run test:navigate`** (`tests/navigate.mjs`, 40 s): the last call wins (decision 0141). Random sequences of real clicks on the
   navigation, `S4.app.go`, `S4.pages.open` (also in the same tick), Back in the bar, in code and in the browser, 0 to 300 ms apart, with and without
   reduced motion; once settled the screen, title, highlight, address and focus agree. `--seed=N` runs one again.

5b. **`npm run test:regress`** (`tests/regress.mjs`, a few seconds): `S4.table(...).setRows` with a shorter list after a row was current must not throw and must keep or clamp the current row; Back asked for and then `S4.app.go` before the popstate must leave exactly one view showing.

6. **`npm run test:upgrade`** (`tests/upgrade.mjs`, decision 0075, a few seconds): a fixture app written against Orion 1.0.0
   (`tests/fixtures/upgrade/app-1.0`, with the real 1.0.0 files from `releases/1.0.0`) is upgraded to this version by
   `skill/orion/scripts/upgrade.mjs`: the dry run changes nothing, `--write` applies exactly the renames, replaces the vendored
   files, writes the stamp and `orion.json`, reports the judgment items and the fixed workaround, and the page checker is
   clean; a synthetic future major (`orion-3`) must turn `app-2` into `app-2.expected` byte for byte (look-alikes untouched);
   `scripts/check-api.mjs` must fail a public name that vanishes without a migration entry. `test:checker` also proves
   `bad-stamp.html` (a stamp that disagrees with the loaded files). Then `tests/upgrade-safe.mjs` (round 159, no browser): a copy of Orion
   between two releases, links, other encodings, a broken `orion.json`, uncommitted work, a full disk, a killed run, and a second run that writes nothing.

7. **`npm run test:network`** (`tests/network.mjs`, issue 107, about 30 seconds): every template, the Showcase, the hub and the brand
   trial are loaded in Chromium from a server that gzips text like a static host, and every request is recorded. It fails on one file
   fetched twice (the font preloaded with `?v=` and asked for again without it was review 5's N1), a failed request, and Orion files
   that transfer more than the page kind's budget in `scripts/budgets.mjs` (site total; lean bundle, font and icons; full bundle).

7b. **`npm run test:sitephone`** (`tests/site-phone.mjs`, round 122, decision 0121, GitHub #32, under a minute): every site page
   (every template on the site bundle, read from the folder, and the hub) as an iPhone (390 and 430, touch, Safari's user agent),
   upright with no inset, as a Home Screen page (59px top, 34px bottom) and on its side (812 wide, 50px each side). The safe
   areas are simulated: each page is served under `/_inset/<top>,<right>,<bottom>,<left>/` and every `env(safe-area-inset-*)`
   in the CSS and pages served is rewritten to those pixels. One table in the log: sideways scroll, targets under 44, smallest
   text, fields under 16px, headings that split a word, the header (solid at rest, glass with its bottom line once content is
   under it, clear of the safe areas), the menu and docs panel (under the header and their button, inside the safe areas,
   glass, rows 44 tall, closed by a second tap, a tap outside, Escape with focus back and a link), tables, code, the footer.
   Chromium in `site-misc`, WebKit in the second WebKit shard (`--browser=webkit`).

8. **Round 0066 additions to `test:suite`** (Chromium): `ringAudit` (issue 113: a focused table row's ring shows on all four sides,
   never under a pinned cell or the scroll-edge cue; also in the page checker, proven by `tests/fixtures/bad-row-ring.html`) on every
   desktop page and on Linnea left to right and right to left, light and dark; a scroll-edge cue on every table that hides columns to one
   side (decision 0083); Linnea at 1024, 1280 and 1600 (Status on screen without scrolling, folded columns in the Columns menu and a row's
   details, the cue when a kept column makes the table scroll); and in every app shell, one Tab reaches the skip link and Enter puts the
   focus on main, and in a desktop app F6, Shift+F6 and Ctrl+F6 move through the regions (decision 0084).

## WebKit and Firefox (round 0066, issue 116)

Both scripts take `--browser`: `node tests/suite.mjs --browser=webkit` (or `firefox`, or a list such as `chromium,webkit`), and
`node tests/reach.mjs --browser=firefox` (default `chromium`). Firefox gets no touch emulation (Playwright has none for it), so its
phone runs are a narrow window with a mouse.

CI (`.github/workflows/check.yml`): the blocking job `pages` runs the suite in **Chromium** (dial presets and the Chromium-only audits
included), the page checker and the other tests. The job **`browsers`** installs WebKit and Firefox on Ubuntu and runs, once per
engine, the whole suite without the dial presets (`--no-dials --shots`, every page at 390 dark, 1280 light and reduced motion) (236 page runs per engine; Chromium's 1,499 add the dial presets, about 1,260 runs, and its own audits) and
every reach pass. It is **non-blocking** (`continue-on-error: true`): a failure shows as a red step and uploads `tests/out` as
`suite-output-<browser>`, but does not stop publishing. Round 0067 triages what it finds and then makes the job blocking. Locally,
install the engines with `npx playwright install webkit firefox`.

Options: `node tests/suite.mjs --browser=chromium --only=list-detail --shots --workers=4`. Screenshots of failing
pages go to `tests/out/` (not committed).
A full run takes about 20 minutes and prints its problems only at the end: `SUITE_PROGRESS=1` writes one `run <browser> <mode>  <page>` line
to stderr per page run (the dial-preset phase is the long one), so a stall shows as a line that does not change. `SUITE_DEBUG=1` also prints the whole error (stack included) of a page that could not finish. A browser that dies
mid-run is relaunched and the page it was on is run again; a page that kills it twice is reported as a failure.

Needs Playwright (`npm i --no-save playwright && npx playwright install chromium webkit`). CI runs it on every push
(`.github/workflows/check.yml`, job `pages` in Chromium, job `browsers` in WebKit and Firefox). A browser that is missing fails the run in CI and is skipped with a
warning elsewhere.

**`npm run test:follow`** (`tests/follow.mjs`, issue 215, a few seconds): a menu open from a button stays on it while the page
scrolls (the same gap and edge, focus still inside), while an inner pane scrolls and while the window resizes; it closes, with
focus on its button and never `<body>`, when the button leaves the screen, and opens again after; the Copy All As format menu,
a select's list, an anchored question and the date picker follow too. `FOLLOW_ROOT=<another checkout>` runs it against a build
without the fix, where it fails (11 checks on the build before round 106).

**`npm run test:speed`** (`tests/speed.mjs`, issue 24, decision 0116, about ten minutes, Chromium only): uses the Showcase, the
dashboard, data-table, list-detail and docs templates and `tests/fixtures/speed-tabs.html` (a stand-in for an app whose views
draw themselves when shown) with real input at 390 (4x and 6x slower CPU) and 1280, and prints a table per condition: input
to next paint, long tasks, layouts, style recalculations, layout, style and script time, frame gaps, and forced layouts with
the code that forced them; a page that lays out while at rest gets its running animations named. It fails an interaction
over its budget (1.75 times what it measured in round 130, `MEASURED`, so a twofold regression fails: input to next paint and
long tasks in yardsticks of the machine's speed; style recalculations, elements restyled, forced layouts and layouts at rest
as counts; decision 0126) and fails if the known-bad `bad-speed-thrash.html` passes on input to next paint. `--report` prints
the same and exits 0 (the bad page must still be caught); `--only=<text>`, `--repeats=<n>`, `--conditions=390x4,390x6,1280`;
`--selectors` adds a run per interaction at 390x4 with selector statistics and invalidation tracking (which rules cost style
time and why elements were restyled); `SPEED_ROOT=<another checkout>` measures that checkout with this test (before and after
on one machine). Interactions marked `info` are measured beside the rest and never held to a budget: Orion 1.3.0 under the
app stand-in (the release the app ships), and the desktop rail toggle with and without decision 0115's title padding. CI runs
it as the `speed` job, which the `pages` and `browsers` aggregates wait on.

**`npm run test:desktop`** (`tests/desktop-speed.mjs`, decision 0138, about ten minutes, Chromium only): a made-up app of 8,300
elements (`tests/fixtures/bench-desktop.html`) at 1440 by 900. For 15 actions (open a row, another screen, the palette, typing,
arrows through a table, a tick, a wheel, a resize, dark on…) it counts elements styled again, style passes and forced layouts,
and fails one over its budget (`BUDGET`). The counts hold on any machine. The page with `?bad` must go over. `--time` adds times at
full speed and 4x slower, never held to a budget; `--why=<text>` says which elements were styled and for what;
`--only`, `--repeats`, `--report` and `SPEED_ROOT` as above. CI runs it in the `speed` job.

**`npm run test:words`** (`tests/words.mjs`, decision 0145, about five minutes, Chromium only): after a tap or a key, the frame in
which the new words can be read (the least visible of eight is half there and within 8px of its place), for a view, a tab, a page and
Back, a menu, a panel, a question and the palette, at 390 with a 4x slower CPU and at 1280 at full speed and 4x slower, each with
and without motion. An action fails over its frames (and over the same time at 60 frames a second, so a slow machine alone never fails
it); `bad-late-words.html`, the old wait, must fail. `--report`, `--only`, `--repeats`, `--conditions`, `--motion=full,reduced`, `--json=<file>` and
`SPEED_ROOT` as above.

**`npm run test:mount`** (`tests/mount.mjs`, decision 0145, about a minute, Chromium only): every component's page put in again in one go, as an
app draws a view, and the layouts Orion's script forces while it sets the parts up. None, but for the parts in `HOLD`, each with a
ceiling that only goes down. `--only=<component>` and `SPEED_ROOT` as above. CI runs both in the `speed` job.
It also goes to a view and opens a page in the showcase: one layout each, for the scroll position.

When a component gains a new kind of interaction, teach `use()` in `suite.mjs` to exercise it.

**`npm run test:table`** (`tests/working-table.mjs`, decision 0146): the working table in fourteen parts: moving, editing, refusals, undo, a block copied, pasted and
filled, a block's contrast in every scheme and where its question stands, everything the plain table does with every opt-in on, 5,000 rows held by a count of nodes and
layouts, a table that does not ask, the shared undo, the palette's sources, the view that fills the window, dense and fitting columns, and the table's one list of methods
against the code. The parts that need neither the DevTools protocol nor touch run in Firefox and WebKit too (`--browser=`). `--only=5,12` runs parts, `--shots=dir` keeps pictures.

**`npm run test:use`** (`tests/use.mjs`, round 162): six templates used for a while at 390 and 1280, four rounds of the same steps (the navigation and Back, tabs, menus, panels and their
choices, the palette, a row opened, rows ticked, a chip, a long scroll, a smaller window). After every step: the focus, one chosen tab in each bar, nothing out of its box, nothing still moving, a
quiet console. After the rounds: no more elements or listeners. About a minute and a half; `--only=workspace --width=390 --say` for one. A fault that is being fixed elsewhere goes in its `KNOWN` list,
which fails the run once the fault is gone.

**`npm run test:workspace`** (`tests/workspace.mjs`, decision 0147): the workspace in thirteen parts: the squeezed pane it answers, folding at 38 widths and back, every command and where the focus is
after it, what a pane holds through every move, drags with a mouse and a finger, dividers (a drag is held to the layouts of the two panes beside it), the bottom pane, arrangements good and
broken, F6 and the window's tones, a phone, right-to-left, forced colors, motion, zoom and paper, panes that come and go, and what does not ask. `--browser=`, `--only=` and `--shots=` as above.

**`npm run test:assistant`** (`tests/assistant.mjs`, decision 0149): the assistant in fourteen parts: words that arrive, following and letting go, the formatter with a text cut at every letter,
hostile text (tags, scripts, links that are not, text that reads backwards), Stop, errors and another try, steps and sources, approval (early presses, double taps, the keyboard, left unanswered), what a
screen reader is told and when, the keyboard, right-to-left, forced colors, motion and a phone with its keyboard open, a page, a pane and a panel, 500 messages held by counts, a plain chat with the
pack loaded, streams and data. `--browser=`, `--only=` and `--shots=` as above.

**`npm run test:language`** (`tests/language.mjs`, decision 0150): a page in another language. 57 pages with real German, Arabic, Bengali and Japanese words, and English ones half as long again,
at 390 and with text at 200%: no glyph is cut, nothing scrolls sideways, no words stand outside their control, icons that point are mirrored and no other; then what is read from left to right in every language,
faces and spacing, `lang` changed on a page in use, and the dashboard template's own switch between English, German and Arabic. The parts run side by side. `--browser=`, `--only=de,ar,bn,ja,long,direction,faces,live,switch`, `--pages=` and `--shots=dir`.

**`npm run test:scene`** (`tests/scene.mjs`, decision 0148; Chromium in `site-misc`, the other two in `lifecycle`): sites with a scene. Covers read at every width, the bar and its waiting button, a short phone, a photo in a
right-to-left page, a title in Arabic, paper, no script, less motion, a story, page to page, a bar that is copied and a cover that comes and goes; each fault put back must fail. `--browser=` and `--laps`.

**`npm run test:minify`** (`tests/minify.mjs`, decision 0149): the .min files write each rule's declarations in one order. Known-bad swaps are refused, every rule of the stylesheet has the same winners
before and after, rules gathered from two places meet nothing on the way (round 156), the families of properties are checked against what the browser says each property sets, and values written shorter compute to the same. `--browser=` asks another browser.

**`npm run test:frameworks`** (`tests/frameworks.mjs`, decision 0151; CI job `frameworks`, three engines): Orion in other people's code. `csp`: every component's page and every template under a strict
policy, with something pressed on each, and theming, a region's color, columns, a chart and a tree on one page, and scripts let in by a nonce. `events`: 18 controls each say `s4-change` with their value, the older
names too, and a lost menu says so. `modules`: importing touches nothing, and the scene pack brings what it stands on. `react`: the example of `examples/react`, drawn in the browser and by the server, put in and taken out 30 times. `copies`: htmx and
Turbo swap, keep and put back markup, a site's bar on its cover too. It needs `npm install --prefix examples/react` and `--prefix tests/frameworks`; without them those parts are skipped (`S4_EXPECT_DEPS=1` fails instead).
`--browser=`, `--only=` and `--shots=` as above.

**`npm run test:modules`** (`tests/modules.mjs`, no browser): every module imports in Node with no page, `package.json` leads to files that exist, and TypeScript holds a program written against `orion.d.ts`
(`tests/fixtures/types.ts`), with the mistakes in it that must be refused.
