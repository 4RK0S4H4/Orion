# The plan: every area to a 10 (resume here after NEXT.md)

Written 2026-11-22 by the orchestrating session so any later session can pick this up cold. `NEXT.md` says what was
built and what waits for the owner; this file says **where we are going, how we work, and what comes next**. Update
the "Status" table and "Current stage" whenever a stage moves.

## The goal

The owner asked (2026-11-16) for Orion to be "polished fully until I get a solid 10 for each area you graded it",
for apps and websites on phone and desktop, and desktop applications: great as-is and deeply customizable per app.
On 2026-11-21 the owner handed over the lead: "I'll let you take the lead on this, and feel free to change past rules
as well and do anything you feel like it is for the best, including glass rules ... I am only here to look at results
and maybe come up with some suggestions." So: make the calls, record them as decisions, publish results, and only
pause for what truly needs the owner's eyes or hands (device checks, taste calls the owner has opinions on).

A 10 means: a top-tier professional team would ship it without reservations, checked by an **independent** review
(a fresh agent that did not build the work), not by the builder's own word.

## The finish line

The owner, 2026-11-25: "let's be realistic, I don't want this to be a never ending journey". So the journey has an end:

- **What a 10 means.** Nothing above minor is left in what this environment can check (Chromium, plus WebKit and Firefox in CI
  once they are added), and two independent reviews in a row both find no major or medium items. When that holds, the area is
  recorded as 10.
- **Device items are tracked separately.** The iPhone, VoiceOver, Safari on a real device, NVDA or Narrator, and real Electron and
  Tauri shells live in a one-time owner checklist ([`device-check.md`](device-check.md), written in round 0066: about 20 minutes,
  numbered steps, a screenshot and one line per problem) and never hold a score down.
- **The remaining stages, and nothing more:**
  1. Round 0066 A and B (review 5's Top 10). Both built; WebKit and Firefox now run in CI (job `browsers`, blocking since round 0067).
  2. Round 0067 (done, merged and published at eeaf005): fixes from the WebKit and Firefox CI run and from the owner's device session.
     The iPhone fixes (issues 118 to 121), the Desktop Check (decision 0086, issues 130 to 133), the rail and tree motion with four
     mid-motion proofs and search taking the cursor (decision 0087, issues 134 to 140), the WebKit and Firefox triage (issues 123 to
     129, the `browsers` job blocking since round 0067) and flat glass (decision 0088: one device-pixel line in the glass's own text
     color on every glass surface, the glow machinery gone; issues 141, 142, 144) are all merged.
  3. Review 6 (done: `history/round-0067/regrade-6.md`, every area 9.5) and round 0068 (done: review 6's items in two
     workstreams). Review 7 was skipped by the owner's call (2026-12-06).
  4. **Release 1.2.0: done 2026-12-06.** Dated, cut (`releases/1.2.0/`), skill re-packaged; the leftovers are the CHANGELOG's Known limits.
     **Orion is now in maintenance.** Round 0069 (2026-12-09) builds the owner's own request from the Dialogs and Motion lab:
     decisions 0090 (anchored questions) and 0091 (Emerge) as 1.3.0, unreleased.
  5. **Maintenance (current stage, since 1.2.0).** Releases since: 1.3.0, 2.0.0, 2.0.1, 2.0.2, 2.1.0, 2.2.0 (2026-12-19),
     which closed the owner's plan of 2026-12-19 (GitHub #18 to #33, rounds 116 to 127), 2.2.1 (2026-12-20), a pick you
     can see on glass (round 129, decision 0125), and **2.3.0 (2026-12-23)**, the owner's plan of 2026-12-20 (GitHub #34 to
     #40, rounds 130 to 144, decisions 0126 to 0136). Work still comes only from `from-app`
     issues and the owner's own requests; the open questions for the owner are in `NEXT.md`.
- **The hard cap.** An area still under 10 after review 7 has its leftover items written down as known limits, and 1.2.0 (or
  2.0) ships anyway.
- **After the release, Orion is in maintenance.** Work comes only from issues logged by app sessions (`from-app`) and from the
  owner's own requests. No more open-ended improvement rounds.

## Status

| Area | Review 1 (11-16) | Review 2 (11-21, 8ca40e5) | Review 3 (11-22, c089ade) | Review 4 (11-22, 032c225) | Review 5 (11-25, 4081644) | Review 6 (12-06, eeaf005) | Target |
|---|---|---|---|---|---|---|---|
| Foundations | 9 | 8.5 | 9 | 9 | 9 | 9.5 | 9.5 at release; leftovers are known limits |
| Behaviour | 9 | 8 | 8.5 | 9 | 9.5 | 9.5 | 9.5 at release; leftovers are known limits |
| Accessibility | 8 | 7.5 | 8.5 | 8.5 | 9 | 9.5 | 9.5 at release; leftovers are known limits |
| App Components | 8 | 8.5 | 9 | 9 | 9 | 9.5 | 9.5 at release; leftovers are known limits |
| Visual Hierarchy | 6 | 7.5 | 8.5 | 8.5 | 9 | 9.5 | 9.5 at release; leftovers are known limits |
| Desktop Apps | 6 | 7.5 | 8.5 | 8.5 | 9 | 9.5 | 9.5 at release; leftovers are known limits |
| Websites | 4 | 7.5 | 8.5 | 9 | 9 | 9.5 | 9.5 at release; leftovers are known limits |
| Per-App Customization | 4 | 8 | 9 | 9.5 | 9.5 | 9.5 | 9.5 at release; leftovers are known limits |

Review 1 is `explore/design-review.html` (issues 51-60). Review 2, with every blocker ranked and tagged, is
[`history/round-0058/regrade-2.md`](history/round-0058/regrade-2.md). Review 3 is [`history/round-0058/regrade-3.md`](history/round-0058/regrade-3.md); its Top 10 plans round 0059. Review 2 was stricter on behaviour and
accessibility, so some scores fell although nothing got worse. Review 5 is [`history/round-0065/regrade-5.md`](history/round-0065/regrade-5.md); its Top 10 plans round 0066.

## How we work (owner's rules plus what we learned)

- **Triage first.** Every round starts by reading the open problems that came from outside the round: GitHub issues
  labelled `from-app` on `4RK0S4H4/Orion` (`gh api -X GET search/issues -f q='repo:4RK0S4H4/Orion is:issue is:open label:from-app'`)
  and `docs/issues/inbox.md` (entries pushed on `issues/<app>-<date>` branches: `git fetch origin 'refs/heads/issues/*:refs/remotes/origin/issues/*'`
  and read their inbox). Move each into `docs/issues/README.md` as a numbered issue (fields and image copied, the GitHub
  issue linked or closed with the number), clear it from the inbox, and plan it into the round. Owner-reported device bugs
  come first, then from-app issues, then the review's blockers. The app sessions' rules are in CLAUDE.md ("If you are a
  session building another app with Orion").
- **The main session orchestrates; subagents build** (owner, 2026-11-16). Opus subagents for design-sensitive work,
  Sonnet for mechanical work. **At most two subagents at a time** (owner, after repeated usage limits).
- Each workstream gets its own git worktree under `.claude/worktrees/<name>` and branch `roundNN/<name>`, created from
  `origin/main`. Workstreams split by files so they do not collide; one of them owns the shared docs (CLAUDE.md,
  CHANGELOG, NEXT.md, decisions README, issues README, SKILL.md, skill package) and merges the other at the end; the
  other writes its notes to `docs/history/round-NNNN/<name>.md` and its own decision record.
- Every workstream: `npm run build` twice, `npm run check`, full `npm test` green before its last commit; never weaken
  a check; screenshots at 390 dark, 1280 light, 1600 light, looked at and fixed.
- **Usage limits** stop agents mid-work. Their work in the worktree survives: resume the same agent (SendMessage) after
  the reset rather than starting a new one; ask it to commit WIP first.
- **Publishing:** the main session fast-forwards `main` to the finished branch and runs
  `git push origin main` (one working branch since 2026-12-15). Subagents do not publish (the permission system blocked
  that once; the owner then approved publishing from the main session). Reply with Pages links carrying `?v=<commit>`.
- After each published round, an **independent re-grade** (read-only agent, fresh context) scores the eight areas
  and ranks blockers; its findings plan the next round.
- Owner critiques become issues in `docs/issues/README.md` (images in `docs/issues/img/`); calls become decision records.

## Stages

1. **Round 0056** (done, 3c34785): dials, website kit, reach, hierarchy, critiques 61-65, button groups vs tabs,
   templates as 20 products, lessons, rich inputs, data at scale, desktop anatomy (decisions 0055-0062).
2. **Round 0057** (done, 8ca40e5): the eleven owner calls taken on our recommendation (0063: brand files, kicker,
   meter, board, quiet table checkbox, one FAB label rule, data-dense, calmer selection); the owner's feedback (0064:
   calm dialogs as bottom cards on phones, docked glass without the edge glow). Review 2 run.
3. **Round 0058** (done: A, decision 0065, and B, decision 0066, merged on `round58/a`; checked and tested): review 2's blockers, in two workstreams.
   - **A** (branch `round58/a`, worktree `r58-a`, decision 0065, owns shared docs): Back keeps place and focus;
     focus never drops to body (board add, mod+comma, menubar Escape, palette duplicate); Linnea grid keyboard (one
     header stop, one body stop, Home/End, Tab out) and quiet Select All; page checker fails unknown `s4-` classes,
     mid-word breaks and components outside their container; bare tables stack, rail FABs render; `.s4-num`; a rule
     for filled status tones; Linnea and Parley toolbars and finish; docs drift pass with a banned-phrase check;
     issues 61, 62, 64, 65 marked done.
   - **B** (branch `round58/b`, worktree `r58-b`, decision 0066, notes `history/round-0058/b.md`): site bundle
     (`orion.site.min.*`, subset Inter, size budget in check); Showcase wide Home and every element again; the hub as
     a front page; Tally and Relay at 1600; no filled home-nav item on sites; one filled selection in Mallet; quiet
     danger zones; grabber and drag-following scrim on modal panels; firm corners reach containers; `scale` and
     `headings` dials.
   - Measured (B, gzip): site bundle 42.4 KB css + 26.4 KB js + 67.4 KB font + 36.9 KB icons = 173 KB (budget 180; the app bundle was 375 KB). Landing loads 185 KB over the network, docs 181 KB.
   - Then: A merged B, full tests green, the main session publishes, links to the owner.
4. **Owner device pass** (needs the owner; runs alongside round 0059, device bugs jump the queue): iPhone (dialog swipe and corners, modal-panel drag with the following scrim, docked hairline while scrolling, Linnea
   and Parley at phone width, the rich inputs, subset Inter in Safari), a desktop (Parley's menu bar and shortcuts, Linnea's grid,
   the Electron example), VoiceOver on a dialog and the table. Device-only bugs come before anything new.
5. **Review 3** (done, c089ade, [`history/round-0058/regrade-3.md`](history/round-0058/regrade-3.md)): 9 / 8.5 / 8.5 / 9 / 8.5 / 8.5 / 8.5 / 9; nothing a 10 yet.
6. **Round 0059** (done, 032c225): review 3's Top 10, in two workstreams.
   - **A** (built, decision 0067; branch `round59/a`, worktree `r59-a`, owns shared docs): dial values validated (dev warning
     and page checker); grid header keys surfaced (hint, aria-description, README); 0049 wording for shortcut-opened
     palettes; checker rules for mid-word breaks and one-glyph boxes proven on a known-bad page and added to evals; a
     suite test for Back scroll restore; CHANGELOG dates for 1.0.0/1.1.0 (the main session tags at publish).
   - **B** (built and merged, decision 0068; branch `round59/b`, worktree `r59-b`, decision 0068, notes `history/round-0059/b.md`): Parley list column
     wider and resizable; one filled selection per region (Parley, Mallet docs); wide-window emptiness (Tally, Showcase
     at 1600); per-page icon subset for sites and a lower landing budget; app bundle split by component if it fits.
   - Published 032c225. Tag push was refused by GitHub (403); tags v1.0.0 (8f7d23f) and v1.1.0 (383dedb) exist only
     if the owner creates them on GitHub.
   - Review 4 ([`history/round-0059/regrade-4.md`](history/round-0059/regrade-4.md)): 9 / 9 / 8.5 / 9 / 8.5 / 8.5 / 9 / 9.5.
6b. **Round 0060** (built, merged): review 4's blockers.
   - **A** (built, decision 0069; branch `round60/a`, worktree `r60-a`, owns shared docs): app bundle split by component
     (apps load only what they use; a budget in check); palette Escape with nothing focused lands on main, not body;
     confirm Linnea's toolbar is outside the grid; grid-keys cue for a touch device with a keyboard.
   - **B** (built and merged, decision 0070; branch `round60/b`, worktree `r60-b`, notes `history/round-0060/b.md`): one accent job per
     screen in Parley (four reds at once); Showcase 1600 weight in monochrome and the Folders/side column balance; a
     third-party-brand trial: a new app built from the skill alone, checked for a bespoke look, its lessons fed back.
   - Then A merges B, publish, review 5. Later rounds: WebKit/Firefox runs, screen-reader passes, shells
     run for real, print pagination, skill evals proving bespoke results.
6c. **Round 0061** (integrated on `round61/int`): the owner's notes from a Windows desktop app and an
   iPhone. Window controls like Windows' and nothing wrapping mid-motion (decision 0072, issues 69 and 70, with
   `midmotion.mjs`); a ring round the whole phone screen and the round nav bar highlight (issues 71 and 72); intake from
   app sessions (this file's Triage step, `from-app` form, `docs/issues/inbox.md`).
6d. **Full QA pass** (current: pass 1 done and fixed in round 0062, decision 0073, issues 73 to 81; pass 2 done and fixed in round 0063, decision 0076, issues 84 to 102; pass 3 on what neither reached, WebKit and Firefox, real devices, before any area counts as a 10 and before release 1.2): a bug hunt separate from the design
   reviews, by a fresh agent that did not build the work, over every component page, template, example and the Showcase.
   - **Covers:** every interactive state (hover, press, focus, disabled, selected, error, loading, empty); mid-motion
     frames with `midmotion.mjs` for every motion; phone 320 to 430 and desktop 1280 to 1920; dark and light; every dial
     preset; RTL; 200% text; long text and long words; forced colors; reduced motion and reduced transparency; keyboard
     only; touch (a tap that moves no focus, as iOS does); WebKit and Firefox when they can be installed, else say so.
   - **Output:** each finding becomes a numbered issue in `docs/issues/README.md` with a screenshot, is fixed, and where
     it is a rule is proven by a known-bad fixture in `tests/fixtures` (`npm run test:checker`) before it counts as done.
   - **What automation already covers:** token and contrast pairs, the glass guarantee (97 schemes), any-accent schemes,
     motion patterns, banned phrases, stale generated files, the page checker (390 dark and 1280 light, contrast as
     rendered, overflow, lint, silent failures, mid-motion words and overflow), the production suite in Chromium and
     WebKit on CI, reach (RTL, print, text size, forced colors), dial presets, lean-bundle equivalence, Back, keyboard
     paths. **What the pass adds:** a fresh reader's eye for what no rule describes yet (a state nobody scripted, an odd
     width, a screen that is correct but wrong), more browsers and widths than CI runs, combinations (a dial with a
     motion with a long label), and the real-device gaps the builders cannot see; every miss it finds becomes a rule.
   - **Pass 1** (done, `history/round-0062/qa-1.md`): eight findings and the owner's nav hover request, fixed at their root with rules and known-bad
     fixtures (0073). **Pass 2 next**, on what pass 1 did not exercise: field typing and blur errors, table resize/edit/undo, board moves, swipe and
     reorder keyboard alternatives, snackbar Undo, the palette, each dial alone, 360 and 430 wide, WebKit and Firefox where installable.
   - Exit: no open issue from the passes; then re-grade (review 5), then the dated 1.2.0 release: date the CHANGELOG entry and `migrations/1.2.0.json`, `node scripts/release.mjs` (writes `releases/1.2.0/`, decision 0075), `npm run build`, re-package the skill.
6e. **Round 0066** (the finish line's stage 1, built): review 5's Top 10 in two workstreams.
   - **A** (built, decision 0081; branch `round66/a`, worktree `r66-a`, owns shared docs): one fetch per file proven on the network
     (`test:network`), headroom in every budget (`scripts/budgets.mjs`), the app icon pack `icons-app.js`, `S4.theme` never silent,
     drift (outlined, the CHANGELOG, NEXT, PLAN, migrations) and a quieter upgrade report; issues 107 to 110.
   - **B** (built, decisions 0082 to 0085; branch `round66/b`, worktree `r66-b`): items 2 (the Ink Track is neutral, the owner's
     "Neutral fill", and the checker counts accent selections), 4 (column priority and the scroll-edge cue), 5 (the row ring on every
     side, `ringAudit`), 6 (a skip link in every app shell, F6 regions in desktop apps), 9 (Parley's accent text, the selection bar,
     no resting selection on a phone); setup: the non-blocking `browsers` CI job and `docs/device-check.md`; issues 111 to 117.
   - Then round 0067, review 6, fixes, review 7, the dated 1.2.0 (`node scripts/release.mjs`), maintenance.
6f. **Round 0067 — done** (the finish line's stage 2; merged and published at eeaf005, `browsers` blocking): the owner's iPhone check is fixed (issues 118 to 121: the fused
   option's press layer, the board scrolling edge to edge, step 7's link, step 4's note checked). The first `browsers` run (WebKit,
   Firefox) is triaged and green (issues 123 to 129, branch `round67/browsers`); making that job blocking waits for the owner's
   go-ahead (proposal in `NEXT.md`). The Desktop Check (Electron on Windows) is fixed for the window controls
   (10px marks, Windows' red Close, no stray pixels), the rail's footer during a resize and a 40x20 compact switch (decision 0086,
   issues 130 to 133); the rail's collapse motion and the tree's guide line go to the motion sweep.
6g. **Round 0068 — done** (the finish line's stage 3): review 6's items. Workstream A (issues 145 to 159): Back closes
   an open dialog, palette or panel (B1), deterministic mid-motion proofs (F1), the dial presets in WebKit (E1), headroom (F2).
   Workstream B (issues 160 and up, branch `round68/b`): the hub passes its own checker (H1), quieter accents beside the main
   action with a checker warning (A1), Parley's commands on a phone (A2), round-0067 drift and the upgrade report (F3, F4),
   roomy density and `save` validated (C1). Then review 7 and the dated 1.2.0.
7. **After the 10s**: Horizon 1 in `ROADMAP.md` (real apps built end to end with the skill), skill evals, a dated
   release 1.2 (`scripts/release.mjs`, no git tag needed, decision 0075) and a re-packaged skill.
8. **Maintenance — current stage** (2026-12-23): 2.2.0 released (rounds 116 to 127, GitHub #18 to #33), then 2.2.1 (round 129:
   a row you pick on glass is solid, the inverted neutral, decision 0125), then 2.3.0 (2026-12-23): the owner's plan of
   2026-12-20 (GitHub #34 to #40, rounds 130 to 143), released in round 144 with the owner's two answers (decision 0136: a
   removal that `upgrade.mjs` migrates may ship in a minor; dark Mono's gray #a6a6a6). Next work comes from `from-app`
   issues (#41 to #48 are open; the owner works on them later) and the owner's answers to the open questions in `NEXT.md`.

## Calls we made under the owner's handover (so nobody reopens them by accident)

0063 (all eleven recommendations), 0064 (calm dialogs, docked hairline; replaces 0039/0040, amends 0043), and in
round 0058: grabber on modal panels only; danger zones are neutral panes with a tonal-error trigger; firm corners step
containers down too; `scale` and `headings` dials; status pills are tints, a fill only for the one state that needs
action now. The owner can overrule any of these; otherwise they stand.

## Session log

- 2026-11-22 (round 0058, workstream A): decision 0065 built (Back keeps place and focus, focus never on body, the
  grid keyboard for data tables, silent-failure checks in the checker and suite, bare tables and rail FABs, `.s4-num`,
  statuses are tints, one tonal tool per toolbar, Parley finish, drift and `check:words`, issues 61/62/64/65 Done);
  merged the working branch (PLAN.md). Next: merge B, full tests, publish; then the owner device pass and review 3.
- 2026-11-22 (round 0059, workstream A): decision 0067 built (dial values validated in `S4.theme` and the checker, grid
  header keys surfaced, 0049 wording for shortcut-opened palettes, one-glyph-box rule fixed and proven on known-bad
  fixtures, `test:checker` and `test:back`, CHANGELOG 1.0.0/1.1.0 dated and 1.2.0 started). Next: A merges B, full tests,
  the main session tags 1.0.0 at `b72df1a^` and 1.1.0 at `383dedb`, publishes; review 4.
- 2026-11-22 (round 0060, workstream A): decision 0069 built (lean app bundle: `orion.core.min.*` plus six packs, `scripts/packs.mjs`, budgets in check, `test:lean`; 15 templates on it; palette Escape lands on main via `S4.util.land`; Linnea's Columns button confirmed outside the grid; grid hint after the first key on touch). A merged B (0070; Linnea's All Records chip now hidden, filter `hidden: true` view). Decision 0071 renamed the product to Orion (skill folder, links, check:words). Next: full tests, publish, review 5.
- 2026-11-22 (round 0062, QA pass 1): the first Full QA pass found eight things; all fixed at their root (decision 0073, issues 73 to 81 with the owner's nav-bar hover request): combobox Escape, `S4.util.copy`, list gaps at 320, stack and pane children may shrink, `S4.util.onLayoutChange`, no split words at 320 with 200% text, trailing slots wrap, overfull-control lint, the nav tab's state layer is the highlight's box. New rules: suite opener and clipboard audits, reach `reflowz`, `dirflip`, `long320`, `check:clipboard`, seven known-bad fixtures. Pass 2 is next.
- 2026-11-22 (round 0061, integration): merged the titlebar branch (decision 0072, issues 69 and 70) and the mobile branch (issues 71 and 72, renumbered because both had used 69 and 70), added intake from app sessions (CLAUDE.md, SKILL.md, from-app form, inbox, the Triage step above) and the Full QA pass stage. Next: publish, the owner's device looks, the QA pass, review 5.
- 2026-11-22 (round 0059): A merged B (decision 0068: one accent fill per job, wide-window content, `icons-site.js` and a 150 KB site budget); shared docs folded; layout test made to wait for views to settle. App bundle split is planned in `history/round-0059/b.md`, not built.
- 2026-11-23 (round 0063, upgrade path): decision 0075 built (one version from package.json, `<meta name="orion">` stamps and the mismatch warning, `orion.json`, `migrations/` 1.1.0 and 1.2.0, `scripts/api.mjs` + `check:api`, `releases/1.0.0` and `1.1.0` backfilled with `scripts/release.mjs`, `skill/orion/scripts/upgrade.mjs`, the skill's "Update to latest Orion", `test:upgrade`; issue 83 Done). Next: publish with the round; cut `releases/1.2.0` when 1.2.0 is dated.
- 2026-11-25 (round 0066, workstream B): decisions 0082 to 0085 built (issues 111 to 117), the `browsers` CI job (WebKit and Firefox, non-blocking) and the owner's `device-check.md`. Next: merge with A's docs and publish (the main session), then round 0067: triage the first `browsers` run, the owner's device session, then make `browsers` blocking.
- 2026-11-25 (round 0066, workstream A): decision 0081 built (one fetch per file and `tests/network.mjs`; budgets in `scripts/budgets.mjs` with headroom: site 141.2/150, core 42.2 + 37.7, lean pages at most 162; `icons-app.js` for apps; `S4.theme` keys and warnings; outlined drift and `check:words` on component pages; a quieter upgrade report; issues 107 to 110). The owner's finish line written above. Next: workstream B, then round 0067.
- 2026-12-04 (round 0067, flat glass, branch `round67/glass`): decision 0088 built: one device-pixel line on every glass surface (first neutral; since issue 141 in the glass's own text color) (all round when floating, the content-facing edge when docked), rim, glow, shade, `--_glass-h` and `glass.js` removed, twelve tokens retired as aliases until 1.3.0, `edgeAudit` with `bad-edge.html`, a Flat Glass device step; the dial pass waits for motion before measuring (the rail's "New Note" flake). Next: merge and publish; the owner's Flat Glass device steps.
- 2026-12-02 (round 0067, Desktop Check, branch `round67/desktop`): decision 0086 (issues 130 to 133): window control marks at Windows' 10px with a 1px stroke, Close in Windows' red (`--s4-color-window-close`, both modes), the control's layer fades with opacity (the stray red pixels), a rail's items scroll between a fixed header and footer, `--s4-size-switch` with a 40x20 compact switch. Unverified on real Windows: the stray pixels and the native top-edge resize lag.
- 2026-12-01 (round 0067, iPhone fixes): issues 118 to 121 from the owner's iPhone check (press layer on fused Ink Track options with the new `sharp` rule and `bad-press-seam.html`, the board bleeding to the screen edge, step 7 opening a note's Share panel, step 4's duplicate note checked: no leak). Next: the WebKit and Firefox CI triage, then the Desktop Check.
- 2026-12-06 (round 0068, workstream B, branch `round68/b`): review 6's H1, A1, A2, F3, F4 and C1 (issues 160 to 166): the hub at 0 warnings and in `test:pages` with the gallery, a checker warning for accent buttons beside the filled main action (`loud-beside.html`) and a sweep, Parley's commands on a phone, drift, an upgrade report that lists only used removals, roomy and `save` validated. Next: merge with workstream A, publish, review 7.
- 2026-12-09 (round 0069, branch `round69/liquid`): decisions 0090 and 0091 built as 1.3.0 (Emerge, anchored questions), with checker and suite rules and six fixtures; frames in `docs/issues/img/2026-12-09-emerge-frames.png`. Next: the owner merges, looks on the iPhone, dates 1.3.0.
- 2026-12-09 (round 0069, branch `round69/merge`): `round69/apps` (framework apps first class, GitHub #4 to #6, #8 to #13, #17; issues 180 to 189) and `round69/liquid` merged; decision 0092 (a checkbox is a rounded square) recorded. Next: the owner reviews Emerge and anchored questions, publish, close GitHub #3 to #17, date 1.3.0.
- 2026-12-23 (round 143, branch `round143/cleanups`): the rest of the fresh builds' list (decision 0135): the checker fails words cut by a box that clips and every named color in app CSS, shortcut hints hide on touch, one Title Case list shared with `writing.md`, Messages spacing past an app element, a signup that is also a form, stale docs; `NEXT.md` brought up to date for rounds 130 to 143 with the owner's open questions.
- 2026-12-20 (round 129, branch `round129/glass-pick`): the owner's own request ("clear what you selected ... works for everything") built as decision 0125 and released as 2.2.1 (`releases/2.2.1/`, `migrations/2.2.1.json`, the skill re-packaged). The direction first named (a solid strong neutral) measured 1.00:1 from dark glass over white, so the pick turned to the inverted neutral (5.03:1 at worst); no check mark needed. Open question (a), the faint checked menu item, is answered.
- 2026-12-19 (round 128, branch `round128/release`): Orion 2.2.0 released (`releases/2.2.0/`, `migrations/2.2.0.json`, the skill re-packaged): the owner's plan of 2026-12-19, GitHub #18 to #33, is done (rounds 116 to 127, decisions 0115 to 0124). Maintenance continues; the open questions for the owner are in `NEXT.md`.
