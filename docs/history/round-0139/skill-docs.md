# Round 139: the skill's docs and templates, from five fresh builds (GitHub #40 item 4)

Five sessions built apps with only the packaged skill (a tracker, a booking flow, a bookshop site, a desktop settings
window, a team chat) and logged what stopped them. Rounds 138 (skill scripts), 140 (components and runtime) and 141
(eval builds) fix their own parts; this round fixed the skill's words, references and templates. No decision: no rule
changed. Where two documents disagreed, the decisions picked the side, and where none did, the templates' practice was
written down.

## What changed

1. **Every pointer resolves.** `scripts/check-skill-links.mjs` (`npm run check:skill-links`) reads `skill/orion` as the
   packager ships it (no `evals/`): a template's `src`/`href` must sit next to it or in `assets/`, and so must every file
   its first comment names; a reference's Markdown links, and any backticked path that starts with a folder name, must be
   in the skill. Fenced code is markup to copy and is skipped. `tests/fixtures/skill-links/` is a small skill with one
   broken pointer of each kind; the check runs it first and fails unless it gives exactly its five problems. On
   `origin/main` before this round it reports 46 problems; now none.
   - The four templates' extras links were unstamped, so the skill copy (which flattened only stamped links) kept
     `../components/`; they are stamped, and the copy flattens either way.
   - The skill ships `icons-phosphor-bold-duotone.js` and `icons-phosphor-duotone.js` (only the one-set files a template
     loads), so `chat.html` and `onboarding.html` work as copied.
   - The build links backticked repo paths in the generated references: component READMEs to `components.md#name`, a
     component's page to its live page, foundations to the skill's copy, anything else to GitHub. Hand-written
     references were fixed by hand.
2. **One file list.** `FILESETS` in `build.mjs` writes setup.md's "Which files to copy" table, and each skill template's
   first comment is written from the files it really links (plus what Orion fetches later and its brand file). SKILL.md
   step 1 says to copy the brand file; step 3 points to the table.
3. **Contradictions** settled as the decisions say: tonal `error` everywhere (0064, 0066); Cancel tonal only in a dialog;
   no shadow or outline in the chip and card docs (0017, 0023); the three-dial advice is guidance from round 118 that no
   decision makes, so it is reworded to count a template's set as one choice, and the templates keep theirs; rule 9 names
   both heading levels; desktop settings rows; the supporting split stacks; `restore` with `{ only: ['mode'] }` for a
   fixed brand (0060), now in every fixed-brand template; `checkout.html` follows patterns.md (the total rolls, the
   Pay button swaps) and its picked seat is neutral (0124); patterns.md now says a Next takes `data-s4-moves` only when it
   moves on the page as it loads (CI: the checker pressed the Velvet's Continue with no seat and read its error as a snap
   in Firefox, so the template's Continue goes without); newsletter forms `novalidate` with `data-error`.
4. **Documented behaviour** (from the source as it is on main today): the view event and how to filter it, the states'
   live region and `load()`'s timing and failures, showing and hiding a banner, custom validity and message names,
   `data-cmd-plain`, `paletteLabel`, Banner tones, week icon labels, percent scale, the date picker's pack, readiness
   on `DOMContentLoaded`, `data-detail-title`.
5. **Installed apps:** the sample service worker, PNG icons for iOS, `theme_color` from the brand file's surface.
6. **Sites:** a post pattern; a site page with an app part, agreeing with round 138's `packs.mjs` (the full bundle is the
   answer it prints; core plus `sitekit` and the part's pack is the lighter way the checker also accepts, written down as
   such, an owner question below); every token in `tokens.md`; the Card docs' pane advice.
7. SKILL.md's chat row links patterns.md's "Messages beside their conversations".

## Not done here

- The chip's CSS comment still says "level-1 shadow" (`components/chip/chip.css`, round 140's area).
- `.s4-form` and `.s4-site-signup` together still lay out as a column; the templates use `novalidate` instead. Whether
  the site bundle should let the two combine is round 140's call.
- Reply threads beside a conversation, reactions and a sixth phone destination are gaps the logs found, not doc fixes.
