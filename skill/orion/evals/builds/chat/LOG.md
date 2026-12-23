# LOG: building a team chat app with the Orion skill (first-time user)

Skill under test: /home/claude/fb/chat/skill/orion/ (stamp 2.2.1 in templates). App: /home/claude/fb/chat/app/.
Environment: Node 22, no browser, no network.

## Running log

1. **SKILL.md frontmatter vs. harness listing disagree on component count.** SKILL.md frontmatter and body say "88 components";
   the skill listing in my environment says "78 components". Cosmetic, but it made me wonder which copy is current.
2. **templates/chat.html header comment names a file that is not shipped.** The comment says "copy orion.core.min.css and .js,
   icons-phosphor-bold-duotone.js, m3color.js and inter-app.woff2 next to it" and the page loads
   `<script src="icons-phosphor-bold-duotone.js">`. There is no `icons-phosphor-bold-duotone.js` in `assets/` (only
   icons.js, icons-app.js, icons-site.js, icons-solar.js). Copying the template as SKILL.md step 1 says gives a page with a
   404 script and (probably) no icons. I had to guess: icons-app.js (lean, "for the app templates and the lean bundle") with
   icons-solar.js beside it for lazily loaded names. Also the template's comment says "Phosphor Bold icons" while SKILL.md
   says Solar is Orion's icon set; templates are supposed to be the canonical starting point, so this is confusing.
3. **No template for "team chat" (list of conversations + thread).** SKILL.md step 1 offers `chat.html` ("messaging") and
   `list-detail.html` ("mail, CRM, tickets"). chat.html is a single one-to-one conversation with no conversation list, so it
   does not fit a Slack-style app. I combined them: list-detail.html's `.s4-split` shell + chat.html's thread, typing dots
   and composer. The answer was in `patterns.md` > "List and detail" > "Messages beside their conversations", which is
   exactly my case, but SKILL.md's table never points there. A pointer in the table ("chat with a conversation list: see
   patterns.md, Messages beside their conversations") would have saved ~10 minutes.
4. **Thread panel (replies beside the conversation) has no canonical home.** `components.md` > Layout: a third pane
   (`data-join="extra-large"`) is shown "from 1600 only". A 1280 desktop (the size the checker tests) therefore cannot show
   list + conversation + thread side by side with Orion's layout. "Don't nest splits." My guess: thread in the join pane at
   >= 1600, and below that a `.s4-side-sheet[data-modeless]` tool panel (glass, floats at the end, page stays live; on a
   phone it becomes the bottom panel). That is two containers for one thing. Nothing in the skill covers a reply thread
   specifically (Slack/Teams threads are a common pattern).
5. **Contradiction on scrolling.** `components.md` > Messages: "Don't make the thread its own scroll box; the window scrolls".
   `components.md` > Layout: `data-sticky` pane "scrolls inside itself". `patterns.md` resolves it ("the one place a thread
   has its own scroll box") but components.md alone reads as a contradiction.
6. **Empty State attribute table is empty** (`components.md` > Empty State: header row then nothing). Looks like a generator glitch.
7. **Chip docs mention shadows and outlines** (`components.md` > Chip: `data-elevated` = "level 1 shadow instead of the outline";
   tokens list `outline-variant`, `elevation-level1/2`) while rule 3 says "No shadows of any kind" and 0023 says nothing is
   outlined. Which is it for `data-elevated`?
8. **glass.md contradicts itself on picked items.** "items on glass are tints, never solid patches" (Items on glass, bullet 1)
   vs. "A row you pick on glass is solid" (decision 0125, same section, a paragraph earlier).
9. **setup.md references `examples/installed-web-app`** which is not in the skill folder (only in the repo, which I am told not to use).
10. **Missing icons for chat:** no `hash` (channel), no `reply`, no `bell-off`/mute, no `at`/mention-alt (there is `mention`),
    no `pin` used as "pinned"? (`pin` exists). Used `chat` for channels, `comment` for replies. Not a defect per the rules
    (use what exists) but a chat app visibly lacks a channel glyph.
11. **Reactions, emoji picker, composer attachments: no component.** The upload component (`.s4-upload`) says "When to use:
    attachments" but is a big drop zone with rows, not something that fits inside a composer. Built my own: reactions as
    filter chips (`aria-pressed` = I reacted) with emoji + count; emoji picker as an app glass popover (`.s4-glass`) placed
    with `S4.position` and `S4.transition.emerge`; attachments as input chips above the composer.
12. **Avatars in a thread:** `.s4-message` has no avatar slot and the Messages docs show none, yet a team chat needs avatars with
    presence. I added an app `li.hd-sender` row (avatar + name + time) before the first message of each group, inside the
    `.s4-thread` (chat.html puts its own `li.ft-card` inside the thread, so app `li`s there seem allowed).
13. **The page checker cannot run here, and it is the skill's only verification step.** SKILL.md steps 4 and 5 are entirely
    `check.mjs` (Playwright + Chromium). Playwright is installed but no browser is, and I may not download one. Every check
    (contrast, overflow, unknown classes, icons, motion, Title Case, packs) is gated behind launching Chromium: the script
    exits before running even its static CSS lint. **Request: a `--static` mode** that runs what needs no browser (the CSS
    lint, invented tokens, remote fonts, unknown classes and icons from the markup and scripts, packs, "Are you sure?"/OK
    words). Workaround: I wrote `/tmp/hd-static/check-static.mjs` (outside the app), which lifts `lintCss`, `lintWarn`,
    `splitList` verbatim from check.mjs, imports `tokenProblems`/`fontProblems` from `lessons.mjs`, and adds regex versions of
    the unknown-class, unknown-icon, clipboard and Title Case rules. It also needed a workaround: check.mjs's `appCss` has a
    regex with unbalanced braces, so it cannot be lifted by brace matching; I used `lessons.mjs`'s `splitCss(css).own` instead.
14. **`upgrade.mjs --init` records `"seed": null` for a named accent.** It only matches `seed: '#rrggbb'` (upgrade.mjs line ~379),
    so `seed: 'mono'` (the documented default and the owner's favourite) is not recorded in orion.json. It also only reads
    inline scripts, which nudged me to move `S4.theme.restore` out of app.js into an inline script (templates do this too).
15. **`S4.transition.emerge` returns a promise but no doc says so** (app-rules.md, motion.md give `emerge(el, { open, from })`
    only). I needed it to hide my popover after the leaving animation; I had to read `assets/orion.js` (line ~848). Same for
    `S4.position(popup, anchor, { align, gap })`: documented in Menu's table, but not that it re-pins on scroll (`_s4pin`),
    nor that it expects a top-layer/fixed popup.
16. **Decision 0049 vs. editing in place.** "Nothing ever puts the cursor in a text field by itself", and the edit pattern is
    "in place" (rung 1). So choosing Edit Message from a menu opens a field that the person must tap again. I focus the edit
    box (the li, tabindex -1) as the docs say for expand, but on desktop this is an extra click every edit. Expand docs say
    the same ("Opening moves focus to the expand itself, never into a field"), so I followed it; flagging it as friction.
    Similarly, my thread reply box re-rendered on send and lost focus; restoring focus to it would break 0049 to the letter,
    so I changed the code to re-draw only the messages and leave the composer alone.
17. **Inconsistent Title Case on search fields.** Templates write `placeholder="Search Tickets"` (Title Case) but
    `aria-label="Search tickets"` (sentence case) on the same input. writing.md says labels are Title Case. I copied the
    template; my static harness flags the aria-labels, the real checker probably does not read aria-label.
18. **Two different "small words" sets in check.mjs's Title Case audit** (line ~363: `small` includes `so yet`, `SMALL` does not),
    and writing.md's list has neither `so` nor `yet`. Harmless, but which list is the rule?
19. **Listbox with group headings.** patterns.md says the conversation list is a `role="listbox"` `.s4-list`, and list docs
    show `li.s4-list-subheader` for grouping, but never both together. Channels / Direct Messages headings inside a listbox:
    I gave the subheader `role="presentation"` (a guess; ARIA would prefer `role="group"` wrappers, which the list markup
    does not show).
20. **A short conversation leaves the composer half way up the pane.** The composer is `position: sticky` at the bottom, and the
    sticky detail pane is only as tall as its content (`max-block-size`, no height). chat.html has the same look. A chat app
    wants the composer at the bottom always. Workaround in app.css (`.hd-convo`, commented, listed in orion.json `overrides`):
    the messages part grows and the pane takes the full window height. The docs never mention this case.
21. **`.s4-states` silently makes the thread a live region.** Rule 7 says every list sits in `.s4-states`; States docs say "the
    container is a polite live region" (and states.js sets `aria-live="polite"` unless one is present). The Messages docs
    also ask for `aria-live="polite"`. Combined with a re-render on each message (what both templates do with `innerHTML`),
    a screen reader would read the whole conversation, or the whole conversation list on every unread count. Nothing says
    how to combine them. I set `aria-live="off"` on both `.s4-states`, append new messages instead of re-drawing, and
    announce incoming messages with `S4.util.say` (found in list docs only by name; documented in Tooltips).
22. **Orion's speaker-change spacing assumes bubbles are adjacent** (`.s4-message:not([data-from=me]) + .s4-message[data-from=me]`
    in orion.core.min.css). Any app element between bubbles (my reaction row, chat.html's own cards) cancels it. Re-added in app.css.
23. **`data-detail-title` is read once, when the split opens.** If the list's click opens the split before the listbox's
    `s4-change` updates the title, the bar shows the previous conversation's name. Not documented; worked around by setting
    `.s4-app-bar-title` text after opening (found by reading orion.js layout code, line ~1533).
24. **chat.html calls `S4.transition.emerge` on a solid message bubble**, while app-rules.md and motion.md say Emerge is for glass
    ("every glass entrance") and Reveal is for content opening in place. I kept the template's call for new bubbles (templates
    are "checker-clean"), but the rule and the canonical example disagree.
25. **Emoji insertion vs. decision 0049.** After picking an emoji for the composer, focus goes back to the emoji button (as a
    menu would), not to the text box, so typing on after an emoji takes another tap. Correct by the rules, awkward in a chat.
26. **Reactions as pressed filter chips** will likely trip the checker's "pressed chip at rest beside a filled main action"
    warning (components.md > Chip, "When a chip is selected at rest"). A reaction you made *is* a pressed state at rest; there
    is no reaction component or exemption. Not verifiable without the checker.
27. **Status tones for presence.** Avatar docs give `busy` the error red dot, while app-rules.md says a status pill uses `error`
    only "for the one state that needs action now". So the same "Busy" is red as a dot and must be untoned as a pill. I
    left the pill untoned (only Online is `success`).
28. **Channel marks.** I first drew my own round tile for a channel; then found that `.s4-avatar` takes an icon ("an icon for a
    thing") with `data-tone="neutral"`. The avatar section shows only initials markup; an icon example would have saved a
    custom piece.
29. **`S4.util.release(box, to)` focuses `to` even if it is a field.** Delete with Undo needs somewhere for focus to go; my first
    choice (the composer) would have put the cursor in a field. The docs for release do not warn about 0049.
30. **The bundled checker README promises screenshots** (SKILL.md step 5: "look at the two screenshots it saves"). With no
    browser there are none, and the remote browser available in this environment can only open the published Orion site, not a
    local file, so nothing here was seen rendered. Everything visual (contrast, the 390/1280 layouts, glass, both themes) is
    unverified.

## Checks run / not run

Ran (no browser needed):
- `node scripts/packs.mjs index.html`: needs core only (no packs); links match.
- `node scripts/upgrade.mjs app --init`: wrote `orion.json` (2.2.1, lean, 6 files; seed recorded as null, see #14; one override).
- My static harness (`/tmp/hd-static/check-static.mjs`) using the checker's own `lintCss`/`lintWarn` and `lessons.mjs`:
  0 errors; warnings: `.focus()` calls (each reviewed: none lands in a field) and 3 sentence-case `aria-label`s on search
  inputs copied from the template pattern (#17).
- A stub-DOM smoke test (`/tmp/hd-static/smoke.mjs`) that runs app.js at 1280 and 390 widths: first render, send, search
  and no-result paths run without exceptions; list 7 rows, thread 14 items, phone starts on the list with nothing selected.
- `node --check app.js`.

Could not run (need Chromium, which is not installed and may not be downloaded):
- `node scripts/check.mjs index.html` (all of it: contrast as rendered, glass contrast, sideways scroll, unknown classes as
  rendered, icon rendering, Title Case audit of the rendered DOM, one filled action / one accent selection, mid-motion
  frames, dialogs/questions, nav focus rings, selected-row contrast, native-parts audit, the two screenshots).
- Looking at the app at 390 dark and 1280 light, and in the other theme, by eye.

## What worked well

- **patterns.md > "Messages beside their conversations"** is exactly the brief for a chat app: listbox list, sticky detail pane,
  composer that sticks, where to scroll, New Message as a top-bar icon button, unread as a badge. Once found it answered
  half my layout questions.
- **The templates are excellent references.** list-detail.html showed the listbox + `data-split-open` + `s4-change` wiring,
  switches inside `label.s4-list-item`, the join pane, `s4-open` with `preventDefault`. chat.html gave the typing dots.
- **Components needed almost no JS**: split with phone Back, pages with URLs and Back, menus, panels, snackbars with Undo,
  autosave forms, states, theme mode buttons (`data-theme-mode`) all came from markup.
- **`packs.mjs` reads the app's own script** and told me core was enough. **`upgrade.mjs --init`** was one command.
- **The token set is complete**: every `var()` I reached for existed (checked by script against orion.core.min.css).
- The rules are opinionated and consistent enough that most choices were quick (dialog vs. panel vs. page, one filled action,
  Title Case, Undo instead of confirm).

## Time sinks

- Deciding where the thread panel goes (#4): ~15 minutes reading Layout, Floating Panels, the placement ladder and the
  list-detail template.
- The missing icon file in chat.html (#2) and finding which icon file to use: ~5 minutes.
- Discovering that the checker needs a browser and building a static substitute (#13): ~20 minutes.
- Reading orion.js to learn undocumented behaviour (emerge's promise, `data-detail-title` timing, `.s4-states` live region):
  ~15 minutes.
- components.md is 5,280 lines; grep by `## ` heading works, but answers for a chat app were spread over Messages, Layout,
  Pages, List, Avatar, Chip, Menu, Floating Panels, States and patterns.md.

## Orion report (SKILL.md step 5)

- **Pieces used:** app shell (rail, top app bar, nav bar with badge), views, `.s4-split` (resizable, join pane), listbox
  `.s4-list` with subheaders, avatars with presence (initials and icon), badges, status pills, `.s4-search` (with `data-filter`
  and plain), `.s4-states` (loading, empty, error, offline, a custom `start`), `.s4-thread`/`.s4-message`/`.s4-composer`,
  filter and input chips, icon buttons, text buttons, menus, side sheet (`data-modeless`), bottom sheet, subpages with
  `s4-open`, `.s4-form[data-autosave]` with radios and switches, connected button group with `data-theme-mode`, snackbars with
  Undo, tooltips (`data-tooltip`, `S4.tooltip.show`), `S4.util.copy`, `S4.util.say`, `S4.transition.emerge/roll`,
  `S4.position`, `S4.split`, `S4.pages`, `S4.app.go`.
- **Custom pieces (Orion had none):** sender line of a message group, the row under a message (reactions, replies, actions),
  file tile in a bubble, typing dots (from chat.html), emoji picker (app `.s4-glass` popover), conversation header layout.
- **Deviations / workarounds:** conversation pane height (#20, in orion.json overrides); `aria-live="off"` on `.s4-states`
  (#21); speaker-change spacing re-added (#22); bar title set after split opens (#23).
- **Issues to log with the owner:** #2, #4, #13, #14, #15, #20, #21, #23 are the ones I would file (one report each).
