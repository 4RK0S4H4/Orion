# Where Orion stands (resume here)

**The plan, the owner's finish line (what a 10 means, the stages left, the hard cap after review 7, maintenance after the release), the current stage (maintenance) and how sessions work are in [`PLAN.md`](PLAN.md). Read it next.**

Read [`spec.md`](spec.md) for every rule that holds today, by topic (round 0074), [`framework.md`](framework.md) for how the
system fits together and [`decisions/README.md`](decisions/README.md) for where each rule came from. The full log up to 2026-11-13 is in [`history/NEXT-2026-10-to-11-13.md`](history/NEXT-2026-10-to-11-13.md).

**Orion 2.3.0 is released (2026-12-23): `releases/2.3.0/`, `orion.skill` re-packaged, `migrations/2.3.0.json` (nothing public renamed or removed). It holds rounds 130 to 144: the plan of 2026-12-20 (GitHub #34 to #40) and the owner's two answers of 2026-12-23 (decision 0136). 2.2.1 (2026-12-20) and 2.2.0 (2026-12-19) are in `releases/`. Nothing is under `[Unreleased]`.**

## The plan: continue here (owner, 2026-12-20)

When the owner says "continue the plan", work through these GitHub issues on `4RK0S4H4/Orion` in this order. They come from the owner-requested review of 2.2.0 and 2.2.1, plus the owner's new focus: Orion owns the browser's own parts, such as the scrollbar. Each issue holds the full brief. Build each one as its own round following CLAUDE.md, and close it when it is merged. Check free round and decision numbers on origin each time.

1. **#34 Speed, round 2.** Done (round 130, decision 0126): every slide is transform-only, style recalculation cut, `test:speed` gates CI.
2. **#35 Browser parts, phase 0 and 1.** Done (round 131, decision 0127): room in the site stylesheet, tests with classic scrollbars, links, autofill, caret, tap flash, gutter, Orion tooltips instead of `title`.
3. **#38 Visual fixes from the review.** Done (round 132, decision 0128; round 136, decision 0129, fixed what the review of 130 to 134 found).
4. **#40 Review follow-ups.** Done: items 2 and 5 (round 134), item 1 (round 131), item 4, five fresh test builds by new sessions (rounds 138 to 141, and 143 for the rest of their list), item 3, the versioning policy (the owner's yes, 2026-12-23, decision 0136, round 144). Closed with 2.3.0.
5. **#36 Browser parts lab** (round 135) and **#39 Selection in Mono lab** (round 133). Both answered: #39 built in round 137 (decision 0130; its question 2, standalone toggles, was not answered); #36 answered 2026-12-23 (a thin pill where you point or scroll; the accent's selection tone).
6. **#37 Browser parts, phase 3.** Done: round 142 built the owner's scrollbar and text selection answers (decision 0134).

**Released as 2.3.0 (round 144, 2026-12-23).** The plan of 2026-12-20 is finished; #39 stays open for its standstill toggle question. Issues #41 to #48 (from-app, filed 2026-12-21 and 22) are not in it: the owner works on them later.

## The plan of 2026-12-19: done

The owner's plan ("continue the plan", 2026-12-19) is finished: GitHub #24 to #33 and the from-app reports #18 to #23 were
built in rounds 116 to 127 (decisions 0115 to 0124) and are closed (#23 declined as a defect and documented). It shipped
as 2.2.0. There is no plan queued after it: Orion is in maintenance (PLAN.md), and work comes from `from-app` issues and
the owner's own requests.

## Now (2026-12-23, round 145): fewer and steadier CI runs

The owner asked whether Orion overuses GitHub Actions and said yes to two fixes (decision
[0137](decisions/0137-a-commit-is-tested-once.md), notes `history/round-0145/ci.md`): `main` no longer repeats a commit that
already passed everything on its branch, and the random mid-motion "snap" failures are fixed at their cause. One random
failure was a real bug: a generated copy box value lost its break points. In the CHANGELOG under `[Unreleased]`.
**Offered, not answered:** a CLAUDE.md rule to push once per finished step and keep probe branches to the job they need.

## Before that (2026-12-23, round 144, branch `round144/release-2.3.0`): Orion 2.3.0 released

The owner answered the two questions 2.3.0 waited on (chat, 2026-12-23), recorded as decision
[0136](decisions/0136-removals-that-migrate-and-a-lighter-dark-gray.md):

1. **Versioning (#40.3): yes.** A minor may remove or move a public name when `upgrade.mjs` migrates apps over automatically
   (a rename, a move to a pack, a removed token whose old value the upgrade writes), proven by `test:upgrade`; a removal it
   cannot migrate waits for a major after at least one minor as an alias. `docs/framework.md`, `docs/upgrading.md` (the
   skill's `references/upgrading.md`), spec §16 and the CHANGELOG header say so. 2.1.0's renames and 2.2.0's extras pack
   already fit; 2.2.0's removed token `--s4-motion-pattern-unfold-start-scale` only had a listed removal, so a removal entry
   may now give `"value"` and `upgrade.mjs` writes it in place of each `var()` (2.2.0's entry: `"value": "0"`; `test:upgrade` 5).
2. **Dark Mono gray: yes, #a6a6a6** (was #a1a1a1) for `--s4-color-current` in dark and dark high contrast: 3.02:1 from the nav
   bar's glass over a white backdrop (was 2.84), 7.36 over black; words 7.93:1, 6.85:1 from the bar, 2.08:1 from a pick, 2.43:1
   from the filled button. `check:accent` now holds 3:1 from the glass over white and black (#a1a1a1 is the known-bad).
3. #41 to #48: left for the owner.

Then 2.3.0 was cut the way 2.2.0 and 2.2.1 were: the CHANGELOG entry dated `## [2.3.0] - 2026-12-23` (a summary of what it
brings and an "Upgrading from 2.2.1" note; the two Fixed lists merged), `migrations/2.3.0.json` (two judgment items: app CSS
that styles its own scrollbars or selection, and its own Mono highlight; `fixed_github` #34 and #38), `package.json` 2.3.0,
the eval builds' stamps, `node scripts/release.mjs --date 2026-12-23`, built twice, the skill re-packaged. No tag (0075).
#40 is closed; #39 stays open (standstill toggles). Round notes: `history/round-0144/release.md`.

**Next:** the owner installs the re-packaged skill (`skill/dist/orion.skill`; a copy is in the project files as
`orion-2.3.0.skill`), then answers the open questions below (3 to 11) when ready; #41 to #48 when the owner picks them up.

## Now (2026-12-23, rounds 130 to 143): the plan of 2026-12-20, built (released as 2.3.0 in round 144)

What shipped to `main` since 2.2.1, all under `[Unreleased]` in the CHANGELOG, for 2.3.0:

| Round | What | Decision |
|---|---|---|
| 130 | Speed, round 2 (#34): sliding highlights move by transform alone (a moving window), five nameless `:has()` rules gone, `test:speed` gates CI | 0126 |
| 131 | Browser parts, phases 0 and 1 (#35): links, autofill, caret, tap flash, gutter, Orion tooltips for `title`; checks with classic scrollbars; room in the site stylesheet | 0127 |
| 132 | Visual fixes from the 2.2 review (#38): small icons drawn whole, chart labels, the stepper's dot, presence dot, badge, nav highlight inset, Title Case sweep | 0128 |
| 133 | The Selection in Mono lab (#39) | (lab) |
| 134 | Review follow-ups (#40 items 2 and 5): the quiet chart palette as tokens | (none) |
| 135 | The browser parts lab (#36): the scrollbar and the text selection | (lab) |
| 136 | Fixes after the review of 130 to 134: the rail's tooltip beside the rail, the chart readout within its chart, the shell's bottom inset without a script, two Firefox flakes | 0129 |
| 137 | Selection in Mono (#39 answers 1 A, 3 A): where you are takes a mid gray, `--s4-color-current` | 0130 |
| 138 | The checker without a browser: a static pass first, `--static`, exit 3; `packs.mjs` and `upgrade.mjs --init` fixes | 0131 |
| 139 | The skill's docs and templates from five fresh builds: `check:skill-links`, one file list, contradictions settled, behaviours documented | (none) |
| 140 | Runtime gaps from the fresh builds: `S4.ready`, the split's title, `data-sticky="fill"`, `S4.states.load`, one choice across chip sets, `.s4-month[data-pick]`, the site pane | 0133 |
| 141 | Fresh test builds: five apps built again by new sessions with only the skill, graded; `test:builds` checks every page in both themes at both widths | (none) |
| 142 | The scrollbar and the text selection (#37, the owner's #36 answers) | 0134 |
| 144 | The owner's two answers (versioning, dark Mono gray) and the 2.3.0 release | 0136 |
| 143 | Cleanups from the fresh builds: words cut by a box that clips fail the checker, every named color is an error, shortcut hints hide on touch, one Title Case list, Messages spacing, signup as a form, stale docs | 0135 |

**Also note:** the owner's installed copy of the Orion skill may be older than the package: the fresh builders saw "78
components" in the skill listing (from an older installed copy), while the package says 88. Install the re-packaged
`skill/dist/orion.skill` after 2.3.0.

**Open questions for the owner** (gathered 2026-12-23; each has a recommendation, none is decided):

1. ~~**Versioning policy for removals (#40.3).**~~ Answered 2026-12-23: yes (decision 0136, round 144).
2. ~~**Dark Mono nav gray.**~~ Answered 2026-12-23: #a6a6a6 (decision 0136, round 144).
3. **Standalone toggles in Mono** (#39 question 2, not answered): leave as they are, or take the mid gray like where you are.
4. **The rail's section-title padding** (decision 0115). Recommendation: keep it.
5. **The landing template's header and hero both show a filled Pre-Order.** The header's kept action is the hero's own job
   kept in reach (0070), but two filled buttons show on the first screen at 1280. A taste call: keep, or the header's turns tonal.
6. **"About three dials" wording** in SKILL.md (a template's set counts as one choice, round 139): keep the wording, or say
   "a few dials".
7. **A site page with one app part, via lean core + sitekit** (the bookshop mixed three bundles). Recommendation: support it
   as the lighter way, documented in `sites.md`.
8. **A third pane below 1600** (a reply thread at 1280). Recommendation: an opt-in, `data-join="large"` (0133).
9. **States and rating in the site bundle.** Recommendation: keep them out (a site hides and shows its own `.s4-empty`).
10. **Drive, battery and network icons.** Recommendation: win room in `icons.js` first, then add them (0133 took them out
    for the full icons budget).
11. **The picked day in the inverted neutral** (`.s4-month[data-pick]`, 0133): a taste call; the owner looks at it.

Older open questions (2026-12-19, below) still stand: the extras pack's name, charts on screen at load, site.html's header
at 390, `content-visibility`, `theme-color` metas, bare lists in three templates, the meal-plan app's `sw.js`. The Title
Case small words (question 8 there) are now one list, matched to `writing.md` (round 143).

## Now (2026-12-20, round 129, branch `round129/glass-pick`): a pick you can see on glass, released as 2.2.1

The owner on the menu page (Mono, dark, Sort By open over the white tile, "Due Date" checked and nearly invisible): "I like
how it looked before where it was clear what you selected. Find a solution that works for everything." Decision
[0125](decisions/0125-a-pick-you-can-see-on-glass.md), amending 0124 (rows on glass were a see-through tint) and 0043: a row
you pick on glass (a checked menu radio or check item, a combobox's chosen option, a selected list, tree or table row in a
dialog, sheet, panel or modal rail) is solid, the inverted neutral, `inverse-surface` with `inverse-on-surface` words, icons
and ring (glass.css sets `--_pick` and `--_pick-on`; each row reads them). Measured over every backdrop: 5.03:1 at worst from
the glass (Mono 6.49 light, 6.24 dark over white), words 7.04:1 at worst (Mono 12.1, 11.6); the thin tint was 1.15 to 1.29:1.
The direction first named, the tab's strong neutral made solid, measured 1.00:1 from dark glass over white (the owner's own
case) with words 6.2:1, so it was rejected; no check mark was needed. `check:glass` proves it (291 schemes per mode at
standard, medium and high contrast, every tint); the page checker fails a see-through or faint pick on glass
(`bad-glass-pick-thin.html`, `bad-glass-pick-faint.html`). Released as 2.2.1 the way 2.2.0 was (`node scripts/release.mjs`),
no tag (0075). **Room:** the site stylesheet is at 45053 of 45056 bytes gzip; the next change to it wins room first.
**Not changed:** a disabled selected list row on glass keeps dimmed `on-surface` words on the solid pick (rare; no room in the
site stylesheet). **Next:** the owner looks at the menu page, a combobox and a panel's list at 390 in dark; the open question about the
faint checked menu item (below) is answered.

## Now (2026-12-19, round 128, branch `round128/release`): Orion 2.2.0 released

2.2.0 is dated 2026-12-19 and cut with `node scripts/release.mjs` (`releases/2.2.0/`, `releases/index.json` latest 2.2.0),
built twice with no diff, `npm run check` green, the skill re-packaged (`skill/dist/orion.skill`). What it holds, by
round: from-app fixes and the nav ring (116, 0115), faster interactions and `test:speed` (117, 0116), a shorter SKILL.md
(118, 0117), the charts pack (119, 0118), steady CI (120, 0119), the writing guide (121, 0120), websites on a phone (122,
0121), the selection audit and lab (123), the extras pack (124, 0122), test builds of five apps (125), parallel checks
(126) and one selection language (127, 0124). The CHANGELOG entry groups them as Added, Changed, Fixed and Removed, with
an "Upgrading from 2.1.0" note: lean pages that use the ring, milestones, slider, accordion, toolbar or reward link the
extras pack (`upgrade.mjs` does it), and `--s4-motion-pattern-unfold-start-scale` is gone. `migrations/2.2.0.json` gained
a judgment item for app CSS that painted its own selected rows with the accent (0124) and lists GitHub #24 and #32 as
fixed. One doc mismatch found in a browser is fixed: the button page said toggles "turn square when selected" and the
icon button docs said a selected toggle "swaps shape"; the code keeps a selected toggle's shape (0023), and the pages,
READMEs, CSS comments and skill reference now say so. No git tag or GitHub release: none was ever made (decision 0075:
nothing depends on tags; releases are the pinned folders).

**Open questions for the owner** (gathered 2026-12-19; the faint checked menu item on glass was answered by 2.2.1, decision 0125; the rest are not decided):

1. **The extras pack's name:** "extras" can still be renamed before apps depend on it.
2. **Charts:** should charts already on screen at load also play the reveal (default: no)? Keep the pack as a layer on
   the data pack? Mirror charts right to left (amends 0058)? Which of the two meters stays?
3. **site.html's header** wraps to two rows at 390 with CI's fonts.
4. **`content-visibility: auto`** on long views, for speed.
5. **`theme-color` metas with `media`** are not updated by core.js on sites with a theme switch. Recommendation: core.js
   updates them.
6. **Unstyled lists in a pane:** the gallery, data-table and desktop-app templates put a bare list in a pane.
7. **check:accent's fixed random sequence** (the picture quantizer's seed). Recommendation: keep it.
8. **Title Case small words** (the writing guide's list). Recommendation: keep it.
9. **The meal-plan app's `sw.js`** cache list needs the extras pack's two files once that app upgrades.

**Next:** the owner downloads the re-packaged skill and answers the questions above; each answer becomes its own round.

## Now (2026-12-17, round 115, branch `round115/room`): old motion names removed, the Showcase on the minified bundle, for 2.1.0

Owner-approved. `S4.transition.follow`, `pop`, `rise` and `tip` (aliases since 1.3.0, due at 1.4.0) are gone in 2.1.0, a
minor as in 1.3.0's removal of the 1.2.0 aliases; `migrations/2.1.0.json` renames every call to `emerge` and a judgment
item lists the calls whose `from` should be named (`follow` grew from the top). `test:upgrade` upgrades a 2.0.2 app on all
four names, clicks it through and shows today's files throw without the upgrade. `upgrade.mjs` judgment searches also read
the app before renames; `check:api` accepts a rename chain (drop -> follow -> emerge). The Showcase (`demo/orion.min.*`),
the brand trial and the installed web app load `orion.min.css`/`.js`: 196.2 KB of bundle instead of 344.0 (budget 345
kept). Core js 39.9 KB gzip. **Noticed, not changed:** `--s4-motion-pattern-unfold-start-scale` is a public token marked
"Legacy" (the quiet menu style, decision 0018), used by nothing, with no removal date; removing it is a token removal for
the owner to schedule. **Done:** released as 2.1.0 (2026-12-17).

## Now (2026-12-17, round 114, branch `round114/nav-labels`): labels in their own accent, for 2.0.1

The owner on 0113 ("do the accent but still have the text stand out ... white or black or neutral looks odd ... the accent
color but super dark or light"). Decision [0114](decisions/0114-labels-in-their-own-accent.md): with a seed the nav bar's
and rail's label and icon are the accent's own tone 90 (light) on a calm tone 30 highlight, tone 20 (dark) on tone 80; worst
7.17:1 on the highlight, 7.99:1 from the bar, always with hue (`check:accent` proves it and fails 0113's white and tone 10).
The highlight is drawn over the items and carries a copy of each (`S4.util.inkCopies`, now shared with the button group's
ink), so labels change exactly under it, no timed recolor; the current destination's ring is drawn over it. Page checker:
`bad-nav-neutral-label.html`, `bad-nav-label-color.html`, `inklabels.mjs` on navigations; `npm run test:navlabels`.
**Bends:** the current destination's own hover and press layer is under the highlight; destinations exist twice in the DOM
(copies hidden from assistive technology). **Room:** core js 40945 of 40960 bytes gzip, core css 45016 of 45056 (the minifier now joins
back-to-back `var` statements); the next core js change wins room first. Noticed then: `S4.transition.follow`, `pop`,
`rise` and `tip` were to go at 1.4.0 (removed in round 115, for 2.1.0). Also noticed: the current destination's focus ring (`--s4-focus-ring-color`, the accent) is drawn on the
highlight, which since 0113 is a strong accent tone too, so ring and highlight can be close in tone (not measured by any
check; the reach pass measures rings against the bar). **Next:** the owner checks [`components/nav-bar/nav-bar.html`](../components/nav-bar/nav-bar.html) and
[`components/nav-rail/nav-rail.html`](../components/nav-rail/nav-rail.html) at 390 in both modes with a seed; merge into `main`.
## Now (2026-12-16, round 113, branch `round113/nav-selection`): navigation you can see, for 2.0.1

The owner answered the Tabs and Navigation lab (tabs A, nav A; "the font color seems muted"). Decision
[0113](decisions/0113-navigation-you-can-see.md): the nav bar's and rail's highlight is the accent's container made strong
(`--s4-color-nav-selected`, calm tone 35 light / 70 dark, monochrome `primary-container`), 6.6 to 7.8:1 from the bar, its
label and icon 7:1 or more and turning as it arrives; the tab indicator is `on-surface` at 34% light / 25% dark, 2:1 from its
page, label 7:1 (tinted surfaces 1.9 and 5.9:1). `check:accent` and the page checker (`bad-nav-muted.html`,
`bad-nav-faint.html`) hold it. CHANGELOG under `[Unreleased]` (2.0.1). **For the owner:** in light mode the highlight is now a
deep accent with a white label (a light tint cannot carry a 7:1 label and stand 3:1 from the bar); it reads about as strong as
a filled button. **Next:** the owner checks
[`components/nav-bar/nav-bar.html`](../components/nav-bar/nav-bar.html) and [`components/tabs/tabs.html`](../components/tabs/tabs.html)
at 390 in both modes with a seed; merge into `main`.
## Now (2026-12-16, round 111, branch `round111/group-labels`): labels change under the pill, for 2.0.1

Decision [0112](decisions/0112-labels-change-under-the-pill.md), the owner on 0111's label wait ("a little distracting ...
have the font change color only when the selected part of the pill is under the text"). A single-select connected button
group's real labels keep the track's color; the ink, drawn over them, carries a copy of each label in `inverse-on-surface`,
held still by the opposite transform, so a label changes exactly where the pill covers it (a wipe, no timed color change;
the 80ms wait is gone). Both copies of the pill carry the labels, the front hiding the back's words. Page checker
`inklabels.mjs` (`bad-group-label-color.html`, `bad-group-label-copy.html`); `npm run test:group` proves it frame by frame
and runs every group behaviour. **Bends:** the selected option's own hover, focus and press layer is under the pill (its
ring shows); the labels exist twice in the DOM (copies hidden from assistive technology). **Room:** core js 40950 of 40960
bytes gzip (room won in the button group's own script), core css 44842 of 45056; the next core js change must win room
first. **Next:** the owner checks
[`components/button-group/button-group.html`](../components/button-group/button-group.html) at 390 in both modes; merge
into `main`; ships as 2.0.1 under `## [Unreleased]`.

## Now (2026-12-16, round 109, branch `round109/copy-motion`): copy motion, the owner's answers built

The owner answered the Copy Motion lab (A and A): decision [0099](decisions/0099-copy-boxes.md) amended. The copy icon turns into the
check with Shrink and Pop (copy box, a field's Copy, Copy All: `[data-s4-pop]` and keyframes in `copy.css`, set by `copy.js`; the code
block's Copy has the pop-in only, in `code.css`: the site stylesheet has no room for more), and a copy box no longer flashes, only its icon moves. Tables that copy are unchanged.
Proof: `tests/copy.mjs` section 5. **Next:** the owner looks at the copy page and the code page at 390; merge into `main`. **Room:** the
copy pack is 8.0 of 8 KB (7.996), the site stylesheet 43.96 of 44, core js still 40.0 of 40: the next change to any of them wins room first.

## Now (2026-12-16, round 110, branch `round110/polish`): focus appears, nothing more; a button group's selection you can see

Decisions [0110](decisions/0110-focus-appears-nothing-more.md) and [0111](decisions/0111-a-selection-you-can-see.md), for
2.0. **0110** (the owner abandoned the Focus That Fills In ideas): by keyboard every focus ring fades in from transparent with
State, the same on every control, including the rings drawn on a part (checkbox, switch, radio, slider handle, nav
indicator, field box, tree row, table cells and the rest; `animation: s4-focus-in var(--_fi)`); the page checker's
`focusring.mjs` gives keyboard focus to one control of every kind and fails a ring that skips the fade. The lab is marked
Answered. **0111:** a connected button group's selected option is the inverted neutral pill (`inverse-surface`,
`inverse-on-surface`), 7 to 17:1 from the track (was 1.2 to 1.5:1); labels turn as the ink arrives. **For the owner:** the
tab indicator and the nav pill measure 1.1 to 2.0:1 from their bar (monochrome and seeded; the seeded pill also differs in
hue), labels 8 to 13:1: not changed; say if they should get the same treatment. **Room:** core css and js are still at
their budgets (44, 40); the next core change wins room first. **Next:** the owner checks
[`components/button-group/button-group.html`](../components/button-group/button-group.html) at 390 in both modes and tabs
through a form; merge into `main` (ships in 2.0.0).
## Now (2026-12-16, round 108, branch `round108/app-pieces`): apps tailor, Orion supplies (decision 0107), for 2.0.0

The owner answered the App Pieces lab. Decision [0107](decisions/0107-apps-tailor-orion-supplies.md): Orion for everything it
has, signature pieces from its rules in the app's stylesheet, promoted on a second app. Built: a heading with an action
(`.s4-section-head`, core; [`components/pane/pane.html`](../components/pane/pane.html#heading-action)), the connected week
(`.s4-month[data-week]`, data pack; [`components/month/month.html`](../components/month/month.html)), a picture with a quiet
tile (`data-fallback`, inputs pack; [`components/picture/picture.html`](../components/picture/picture.html)); all three in the
Showcase's Home. The lead card, number tiles and the step screen are recipes in `skill/orion/references/patterns.md`.
`pieces.mjs` with `bad-pieces.html` and `loud-pieces.html`. Room won in the minifier, no budget raised. CHANGELOG under
`[Unreleased]` (2.0.0). **Next:** the owner checks the three pages and the Showcase Home at 390.

## Now (2026-12-15, round 107, branch `round107/color-and-fit`): color from a picture, and fit to the box

The owner answered the Color From a Picture and Fit to the Box lab (A and A): decisions
[0108](decisions/0108-color-from-a-picture.md) (`S4.theme.fromImage`, three named suggestions, the person picks, the seed
path themes; the `imagecolor` pack and the `.s4-image-color` pattern) and [0109](decisions/0109-fit-to-the-box.md) (pieces
lay themselves out by their box; split panes, cards and panels are boxes; "a phone has all the information; a wide box
adds, never removes"; the `fit` pack with `data-wide-only`, `.s4-card[data-adapt]`, `.s4-dl[data-adapt]`). Pages:
[`components/fit/fit.html`](../components/fit/fit.html), [`components/image-color/image-color.html`](../components/image-color/image-color.html).
**Next:** the owner checks both at 390 and desktop; merge into `main`; ships in the next release after 1.3.0 (2.0.0), under `## [Unreleased]` in the CHANGELOG. Not yet adopted in templates (none has a card with a
picture); a later round may use `data-wide-only` in the dashboard and list-detail templates. Dialogs are not boxes (they
size to their content).

## Round 106 (2026-12-15, branch `round106/copy-polish`): copy polish, done

The owner's notes on the copy page (issues 215 to 218). **Done:** a floating layer (menu, select, Copy All As, submenu,
rich tooltip, anchored question, date picker, color panel) now stays on its anchor while the page or any pane scrolls and
closes (menus, rich tips) when the anchor leaves the screen: core places open layers again on scroll and resize
(`S4.position` remembers the anchor), `npm run test:follow`, spec §8; table cells that copy show the pointer, not
`cursor: copy`. **Done:** the lab [`explore/review-copy-motion.html`](../explore/review-copy-motion.html) was answered 2026-12-16 (A and A) and built in round 109 (above). **Room:** core js is 40.0 of 40 KB (no byte left), the full bundle's js 126.9 of
127; the next change to core, menus, dialogs or tooltips wins room first.

## Now (2026-12-15, round 105, branch `round105/sections`): sections you can see, built

Decision [0106](decisions/0106-sections-you-can-see.md), from the owner's Meal Plan app: a segmented list in a pane steps its rows from the pane (`--s4-row-fill`), `.s4-group-title` and an emphasized `.s4-list-subheader` are real headings, a line of text in a view puts 16 before the block under it, and `sections.mjs` in the page checker fails rows the tone of their surface and text under 8px above a filled surface (three fixtures). Core css 43.97 of 44: the next core change wins room first. **Next:** the owner looks at [`components/pane/pane.html`](../components/pane/pane.html) at 390; Meal Plan swaps its `.mp-pane` for `.s4-pane` and its `h4.mp-sub-title` for `.s4-group-title`.

## Before (2026-12-15, round 104, branch `round104/subtle-focus`): subtle focus ring, chip contrast, notes under every question

Decision [0105](decisions/0105-focus-that-barely-moves.md). Built from the owner's answers: the focus ring dims-then-fills in 90ms (no sweep: see the decision), chip row fade and elevated-chip fixes with a new checker rule, a Notes field under every lab question. **Next:** the owner checks the ring with a keyboard (Focus That Fills In lab shows the built result) and the chips at 390; release 1.3 after round 105.

## Before (2026-12-15, round 101, branch `round101/app-lessons`): lessons from the first real app

Decision [0104](decisions/0104-lessons-from-the-first-real-app.md): checker rules (undefined or invented tokens, shadows,
hand-made buttons, hand-built `font:` shorthands, custom face, pack detection from the live page), a fading and keyboard
reachable scrolling chip row, the own heading face recipe, and "Using Orion in an app" guidance with the Orion report.
Shorthand tokens were declined (budget, `font-variant` reset). **Next:** the owner checks the chip row
([`components/chip/chip.html`](../components/chip/chip.html)) at 390; merged and published.

## Now (2026-12-15, round 102, branch `round102/app-pieces`): App Pieces review lab, waiting for the owner

The owner's Meal Plan app had to make six pieces Orion lacks. [`explore/review-app-pieces.html`](../explore/review-app-pieces.html) asks, one question each, whether and how each becomes a component (lead card, heading with an action, number tiles, week of days, one step at a time, picture with a fallback) and how strictly apps follow Orion. **Next:** the owner's answers; build the chosen pieces as opt-in components (extend, never fork) and record the strictness rule as a decision.

## Now (2026-12-15, round 99, branch `round99/table-copy-feedback`): clearer feedback in tables that copy

The owner: "it's hard to tell if I actually copied it ... when I start dragging ideally the row hover doesn't happen ... I
want a clearer indicator that it was copied." An amendment to decision [0099](decisions/0099-copy-boxes.md): in a table
with `data-copy-cells` / `data-copy-range` only the cell hovers (no row hover or press), nothing hovers mid-drag or over a
fresh copy; a copy fills what went in a stronger neutral (on-surface 18%, no hue: the owner's pick B) for 1.5 s and a "Copied" pill (core's tooltip, now
`S4.tooltip.show(el, words, { icon, ms })`) says "Copied", "Copied 9 Cells" or "Copied 2 Rows". The copy box and a field's
Copy are unchanged. It stays one table: `tests/copy.mjs` part 4 turns copying on for every table on the table page and
proves sorting, filtering, virtual rows, selection, the selection bar, editing, the row menu, density and right-to-left.
Copy pack 7.99 of 8 KB (no budget raised; the pack is full: the next copy feature must win room first).
**Next:** the owner checks [`components/copy/copy.html`](../components/copy/copy.html) at 390 and desktop (hover a cell,
drag a range, copy a cell, a range and ticked rows); merge `round99/table-copy-feedback` into `main` (it sits on
round 96 / round 0090's merged tip).

## Now (2026-12-15, round 0100, branch `round100/own-brand`): Orion is its own design language

Decision [0103](decisions/0103-orion-is-its-own-design-language.md) (owner: "I want this to be its own thing"): every place
Orion describes itself now uses its own words (README, hub, docs, component pages, token descriptions, skill and its
description); `npm run check:words` fails the old phrases. The skill id stays `orion` and an installed plugin under an older id is
replaced by reinstalling `skill/dist/orion.skill`. **Next:** the owner reads the new identity paragraph and skill
description; rounds 0095 and 0097 rebase onto this and reword any line `check:words` fails.

## Now (2026-12-14, round 95, branch `round95/feel-rules`): how it feels, built

Decision [0101](decisions/0101-how-it-feels.md) from the owner's How It Feels answers: precise controls by the finger (slider, reorder, committing swipe already were; the dialog and panel
swipe-down keeps its flick, owner refined), every row rounded from the lift to the settle of a reorder
(`data-reordering`), no novelty shapes (page-checker lint, words ban). Focus rings are another round. **Next:** the owner
reviews reordering a segmented list on a phone; merge `round95/feel-rules` into `main`.

## Now (2026-12-14, round 97, branch `round97/glass-family-figures`): one family of small glass, and hero figures, built

The owner answered the Small Glass and Numbers quiz: decision [0102](decisions/0102-small-glass-family-and-hero-figures.md).
The tooltip (28), the slider chip and letter bubble (36), the jump pill and chart readout (44) are one pill, one hairline, one
type style a size, one Emerge in and out (`--s4-size-glass-*`, rule in `glass/glass.css`). Hero figures are `.s4-amount`
([`components/amount/amount.html`](../components/amount/amount.html), data pack): decimals the same size and color as the whole
part (the owner's note), a quieter currency and unit, a tinted up or down mark, a delta that fades after about two seconds
(`S4.amount.set`); in the Showcase's Your Week pane and the dashboard's Cash On Hand. `figures.mjs` and two known-bad fixtures
prove it. **Room is gone:** the full bundle's js is at 127.0 of 127 KB, core css 43.7 of 44, site css 43.8 of 44, data pack 43.0
of 44: the next change wins room first. **Next:** the owner reviews both on a phone; merge `round97/glass-family-figures`.

## Now (2026-12-14, round 0089, branch `round89/switch-colors`): the switch speaks in color, built, waiting for the owner

Decision [0100](decisions/0100-the-switch-speaks-in-color.md) amends 0097: the switch knob is not glass any more. Off and
hovered, pressed or travelling it is the on size and color at the off place; turning off it keeps them until it arrives. The knob
glass tokens and their proof are gone. **Open question for the owner:** a hovered `on-primary` knob on the off track is 1.00:1
in light monochrome (invisible), 1.36:1 dark monochrome; see the CHANGELOG. **Next:** the owner's answer on that.

## Before (2026-12-14, round 0090, branch `round90/table-copy-shape`): tables that copy look like Orion

The owner: "make sure when copying from a table that it looks nice, rounded corners, etc." An amendment to decision
[0099](decisions/0099-copy-boxes.md) (no new number). In a table with `data-copy-cells` or `data-copy-range` a selected
range is one rounded shape over its cells (`.s4-copy-shape` in the table's wrap, measured from the cells' boxes, inside the
grid lines, the neutral selection fill, no row line across it); a cell's hover, flash and keyboard ring are the cell's own
rounded layer; a copied range or copied rows flash as one rounded shape per run of touching rows. Default tables draw
nothing new (`tests/copy.mjs`). Copy pack 7.99 of 8 KB, core untouched; the full-bundle budget wording now says a new pack is
the only reason it may grow (spec §15, 0099, `scripts/budgets.mjs`). **Next:** the owner reviews
[`components/copy/copy.html`](../components/copy/copy.html) at 390 and desktop; merge `round90/table-copy-shape` into
`main`. The copy pack has almost no room left: the next copy change wins room inside the pack first.

## Before (2026-12-13, round 0088, branch `round88/copy`): copy boxes and tables that copy, built, waiting for the owner

Merged onto the working branch after round 0086 (branch `round88/merge2`), which took 0098 for the magnetic slider, so copy boxes
are decision 0099. The owner answered the Copy Boxes lab (round 0087): decision [0099](decisions/0099-copy-boxes.md). Built as the **copy pack**
(`components/copy/`, reference page [`components/copy/copy.html`](../components/copy/copy.html), a Copy pane in the Showcase's
Forms view): `button.s4-copy` (the whole box is one button; it flashes and its icon cross-fades to a check), a field's trailing
Copy once it has text (`data-copy`), Copy All one format by default (`data-copy-all`, `data-copy-format`, a rare
`data-copy-formats` menu), batches (`.s4-copy-list`), generated text with New (`data-copy-new`, `data-generate`), and tables
that opt in to copying (`data-copy-cells`, `data-copy-range`, `data-copy-rows`, `[data-copy-selection]`), rows and ranges as TSV
and an HTML table. `S4.util.copy` takes `opts.items`; `S4.table` gains `plain(row)`. Checks: `check:clipboard` and the page
checker fail `clipboard.write` too, the page checker fails a copy box that is not a button; `npm run test:copy` in CI.
**Budgets raised, for the owner to confirm:** full bundle css 66 -> 67, js 124 -> 127 KB, network 325 -> 340 KB (the full
bundle holds every component); core, site and the other packs unchanged. **Next:** the owner reviews the copy page and the
Showcase; merge `round88/copy` into `main`; then cut 1.3.0 when the owner says.

Merged with the working branch on `round88/merge` (the switch knob turning solid by the clock, dffe4178). Together they put core JS
4 bytes over 40 KB; room won back in `core.js` with no change in behaviour (`S4.util.copy` one try, a `put()` for attributes
on `<html>`, `S4.theme.restore` with `Object.assign`, `root` for `document.documentElement`): core JS 39.94 KB. The next
round that adds to core wins room first. The suite's selection audit clicked a value cell of the copy page's `#orders` table,
which copies and selects nothing there (0099); in a table with `data-copy-cells` or `data-copy-range` it now clicks the
row's check cell (round88/copy's CI failed on this).

## Before (2026-12-13, round 0087, branch `round87/copy-boxes`): the Copy Boxes lab, answered (decision 0099)

The owner asked for copy boxes: values that are very easy to copy, of several kinds (a value, what you typed in a field,
table columns, generated text), for helper apps where batches of data go from one app into another.
[`explore/review-copy-boxes.html`](../explore/review-copy-boxes.html) asks eight direction questions, each option a working
demo (real copying through `S4.util.copy`, a live-region "Copied", a lab-only "On the Clipboard" line showing what went):
the plain copy box (value row, whole box, chip in text, labelled box), what you see after copying (today's check, a flash,
a snackbar, stays marked until it changes), fields you type in, Copy All Fields (lines, label: value, one spreadsheet row,
a menu), a table (column menu, header icon, select then copy, tap any cell; rows always tab-separated), the batch helper
(list with Copy All, a Copy Next queue, paste in and copy out; phone and desktop), keyboard on desktop (focus and Ctrl or
Cmd C, number keys, N for next) and generated text (new beside copy, in a menu, a new one after each copy). Drafts only
(`explore/copy-boxes.css`, `explore/lib/copy-boxes.js`): no component or token changed.
**Next:** the owner's answers, then a decision record, then a copy component (and the table, field and batch parts it picks).

## Before (2026-12-12, round 0083, branch `round83/glass-places-build`): glass on what lies over content, built

The owner answered the Glass Places lab: every place got B (glass), the rule is "glass on what floats, plus small things you
hold", and the switch knob is the owner's own design. Decision [0097](decisions/0097-glass-on-what-lies-over-content.md):
the switch knob is on-size glass while touched or travelling and solid at rest; a jump pill, media chips and strip, the
floating selection bar (amends 0085), the fast-scroll index bubble, the chart readout and map controls (a pattern, no map
component) are glass at fixed sizes. New: `.s4-jump-pill`, `.s4-media-overlay`, `.s4-index`, `switch.mjs` and `floating.mjs` audits with
three known-bad fixtures. **Next:** the owner reviews on the Pages hub; cut 1.3.0 when the owner says (date the CHANGELOG, `node
scripts/release.mjs`, build, re-package).

## Before (2026-12-12, round 0081, branch `round81/glass-places`): the Glass Places lab, answered (0097)

[`explore/review-glass-places.html`](../explore/review-glass-places.html) asks where glass should go, one place per question
(the held switch knob, a New Items pill, labels and controls over pictures, the selection bar, the fast-scroll index letter,
a chart readout, map overlays, and the rule). Drafts only: no component or token changed. The held knob's own numbers
(tint 65%, blur 5, line 70%) were measured at 3.35:1 (light) and 3.86:1 (dark) at worst over monochrome and 12 accents.
**Next:** done in round 0083 (decision 0097).

## Before (2026-12-12, round 0080, branch `round80/slider-revert`, on round 0076): touch glass scaled back, 1.3.0 unreleased

The owner answered the Touch Glass lab ([`explore/review-touch-glass.html`](../explore/review-touch-glass.html)):
decision [0095](decisions/0095-touch-glass-scaled-back.md). The slider is the round 0071 slider again (solid thumb, held or not);
Round 0086 (branch `round86/magnetic-slider`, decision 0098): the owner's answer to the Glide Between Stops lab is built: a held slider with stops is Magnetic (30% pull toward the nearest stop, glides at midpoints, lands on release), and the `follow` spring no longer reads 0ms (`npm run check:springs`). Check it on the iPhone.

Round 0082 (branch `round82/slider-fixes`, decision 0096 and 0095 amended, issues 213 and 214): the slider's value chip is centred over the thumb again (held back only by the screen's edge), and a slider with stops follows a fast drag (`--s4-motion-ink-follow`); both proven in `skill/orion/scripts/slider.mjs`.
only its value chip is glass (close above the thumb, centred over it, held back only by the screen's edge, the row's own value hides
while it shows, no roll while held, the calmer roll elsewhere). No component gets touch glass: the switch, nav tabs, button
groups, range thumbs and reorder rows are as they were. The token `--s4-glass-held-line-opacity` and the glass thumb's proof
are gone. **Next:** where glass goes next is for a later lab; cut 1.3.0 when the owner says (date the CHANGELOG, `node
scripts/release.mjs`, build, re-package).

## Before (2026-12-11, round 0076, branch `round76/integrate`): rounds 0072 to 0075 integrated, 1.3.0 unreleased

One branch on top of round 0071 (the working branch at 0230db8) with, in order, round 0072 (three Safari fixes, issues 200 to 202),
round 0075 (26 writing-tool icons, `inter-app.woff2`, `check:font`; its decision record renumbered 0099 -> **0094**), round
0074 (`docs/spec.md`) and round 0073 (the WebKit Escape flake, issues 210 to 212: transitions settle by the clock; Emerge's
content-first leave from 0072 settles both phases that way). The color kit stays in `m3color.js` (round 0071) with round
0072's compaction moved into `components/core/color-kit.js`; core JS 39.3 of 40 KB gzip. The merges took the Showcase and brand trial
(`orion.css` + `orion.js` as written) to 325.4 KB against 325; shorter history comments (motion.js, fab.js, base.css,
glass.css, nav-rail.css) bring them to 324.1, still within 5% of the budget, so the next growth there must win room first. CLAUDE.md's "Rules that are easy to
break" is now round 0074's short list plus a line for 0093, pointing to `spec.md`; the decision list in "How the owner
works" points to the decisions index. `spec.md` is current (0093 and 0094 in; nothing in review) and
its Appendix B is empty: all 17 discrepancies fixed at their sources (glass.md tints, `scripts/api.mjs` now records
object-literal members so `components/api.json` lists `S4.util.copy` and the rest, the sixth truncation place, check-words
reasons, Emerge wording, amendments in the decisions index, the two hairline tokens). `tests/frames.mjs` now also shows a
select closed by a tap (no ring on its field), closed with keys (its field rings) and its menu's blur at rest.
**Next (then):** cut the 1.3.0 release (date the CHANGELOG, `node
scripts/release.mjs`, build, re-package). Whoever adds a decision updates `spec.md` in the same commit.

## Before (2026-12-11, round 0074, branch `round74/spec`, docs only): one current spec

[`spec.md`](spec.md) states Orion as it is today, by topic (principles, color, type, shape, dials, glass, motion, places,
components, behaviours, desktop, focus, reach, sites, bundles, versions, checks), each rule with its decision number and
replaced rules left out; numbers were read from the tokens and code. Decision 0093 and round 0072 (unmerged branches) are
marked in progress (Appendix A). Appendix B lists 17 places where CLAUDE.md, the decisions index, the skill, the
foundations docs and the code disagree (none fixed). A short "Rules that are easy to break" for CLAUDE.md is proposed in
[`history/round-0074/claude-md-proposal.md`](history/round-0074/claude-md-proposal.md). The hub links the spec.
**Next:** the main session merges it, decides on the proposal and fixes or files Appendix B; whoever adds a decision
updates `spec.md` in the same commit.

## Before (2026-12-10, round 0071, branch `round71/nothing-just-changes`): nothing just changes (decision 0093), 1.3.0 unreleased

Decision 0093 (owner approved 2026-12-10): words and icons cross-fade (`S4.transition.swap`, `S4.icon.set`), numbers roll
(`S4.transition.roll`), a discrete slider glides to its stop on the ink spring, and the slider's value label rolls. A
sweep moved every instant swap in the components onto them; `swap.mjs` in the page checker and suite fails a toggle whose
words change with nothing moving (`tests/fixtures/bad-swap.html`). The color kit moved from core into `m3color.js` (now
generated from `components/core/m3color.vendor.js` and `components/core/color-kit.js`), winning core JS back to about
39.3 of 40 KB. Part 1, a glass slider thumb while dragging, is in review: three drafts behind `data-thumb` in
`components/slider/slider-glass.css`, lab `explore/review-slider-glass.html`. **Next:** the owner answers the lab; the
picked draft moves into `slider.css` (or the plain bar stays); then merge with round 0070 and cut 1.3.0.

## Before (2026-12-10, round 0072, branch `round72/safari-fixes`): three Safari fixes from the owner's iPhone, 1.3.0 unreleased

The owner checked the published build (ce39edd) in Safari at 390 dark and found three WebKit-only bugs, now issues 200 to 202
(images `issues/img/2026-12-10-fab-label-wraps.jpg`, `-select-tap-ring.jpg`, `-select-leave-text.jpg`): the FAB's label on two
lines at rest (measured before Inter loaded; now one line always, re-measured on font loads), a ring round a select's first
option after a tap (WebKit's `:focus-visible` for script focus; popups now ring only for the keyboard) and a select's words left
on the page after its glass had gone (Emerge now fades the words first, then the glass). Each has a page-checker rule with a
known-bad fixture (`bad-fab-rest`, `bad-tap-ring`, `bad-leave-glass`); CI's WebKit job runs them with real taps and prints the
frames sheet in its log (`tests/frames.mjs --log`). Built in parallel with round 0071 (`round71/nothing-just-changes`): merge
both (generated files: rebuild after merging). Core JS stays inside 40 KB after winning room back (core.js input listeners,
motion helpers, the minifier). **Next:** the owner checks the three on the iPhone, then merge.

## Before (2026-12-10, round 0070, branch `round70/motion-fixes`): four motion fixes from the owner's iPhone review, 1.3.0 unreleased

The owner reviewed 1.3.0's motion on the iPhone and found four bugs, now issues 190 to 193 (images in `issues/img/2026-12-10-*`):
the FAB's label re-wrapped letter by letter as it unfolded (190), Bend flipped the chevron like paper (191; now two arms
hinged at the joint that swing in the plane, on the ink spring), Switch slid views outside their card (192; the box clips
while it runs) and a select's list sat 12px in from its field (193). Each has a page-checker rule with a known-bad fixture
(`bad-fab-fold`, `bad-switch-clip`, `bad-select-place`; `check:motion` fails `bad-bend-flat`). The checker's moves now take
extended FABs, every tab, chips leaving, selects and controls marked `data-s4-moves`. Core JS is 39.98 of 40 KB after the
minifier dropped `;}`: the next round wins room back before it adds to core. WebKit frames of the four fixes:
`issues/img/2026-12-10-motion-fixes.png`. **Next:** the owner checks the four on the iPhone, then merge `round70/motion-fixes`
into `main` and carry on with the round 0069 steps below (close GitHub #3 to #17, cut 1.3.0).

## Before (2026-12-09, round 0069 merged, branch `round69/merge`): both workstreams on one branch, 1.3.0 unreleased

`round69/apps` and `round69/liquid` are merged on `round69/merge` (a fast-forward of the working branch), built twice, all checks and
CI green. One 1.3.0 (unreleased) CHANGELOG section holds both sets of entries; `migrations/1.3.0.json` is the union
(`fixed` 170 to 174 and 180 to 189, `fixed_github` #3 to #17). The checkbox change is its own decision now,
[0092](decisions/0092-checkbox-rounded-square.md) (a rounded square, only a radio round; the selected filter chip
`secondary-container`), and CLAUDE.md's rules carry 0090, 0091 and 0092. **Next:** the owner reviews Emerge and anchored
questions (on the iPhone: the overshoot small and quick, the content waiting for the glass; frames in
`docs/issues/img/2026-12-09-emerge-frames.png`), publish to `main`, close GitHub #3 to #17 on `4RK0S4H4/Orion`,
then date and cut 1.3.0 (`node scripts/release.mjs`, build, re-package).

## Before (2026-12-09, round 0069, branch `round69/liquid`): Emerge and anchored questions (decisions 0090, 0091), 1.3.0 unreleased

The owner's Dialogs and Motion lab picks are built on 1.3.0 (`package.json`, `migrations/1.3.0.json`, CHANGELOG `[1.3.0] - Unreleased`):
**0091 Emerge** (`S4.transition.emerge`; glass grows out of its cause on a layer behind its content, far edge leading with ink's
overshoot, content fades in behind and never scales; eight patterns; follow/pop/rise/tip are aliases until 1.4.0) and **0090
anchored questions** (from 600 wide a question hangs from its button with no scrim; otherwise the bottom card; never centred).
Proofs: `midmotion.mjs` (`emergeFrame`), `check:motion`, `question.mjs`, six new fixtures in `npm run test:checker`, and a
placement check in the suite's dialog pass. Frames at 390 3x and 1280, light and dark, 25/50/75/100%:
`docs/issues/img/2026-12-09-emerge-frames.png`. Also issues 170 to 174 from the Bank Reconciliation app (GitHub #3, #14,
#16, #7, #15): pattern and travel tokens for apps without `orion.js`, `--s4-motion-hover-delay`, a public `--s4-size-hairline`
and `.s4-glass[data-glass-scope="self"]`. **Needs the owner:** merge and publish (`round69/liquid`), a look on the iPhone
(the overshoot should read small and quick; the content waits for the glass), CLAUDE.md's motion and dialog lines, and when to
date 1.3.0.

## Before (2026-12-06): Orion 1.2.0 is released; Orion is in maintenance

1.2.0 is dated 2026-12-06 (CHANGELOG, `migrations/1.2.0.json`), cut with `node scripts/release.mjs` (`releases/1.2.0/`, immutable), built twice with no diff, the skill re-packaged (`skill/dist/orion.skill`). The owner decided on no review 7 and no chasing 10s; what is still open is the CHANGELOG's "Known limits" (budgets within 5% of their limit and the full Inter for apps, issue 148; the device-only checks: Safari on the iPhone, Windows Electron, screen readers, a real Tauri shell). `tests/upgrade.mjs` now pins its base to `releases/1.1.0/api.json`, because the default base is the latest release. From here work comes only from issues logged by app sessions (`from-app`) and the owner's own requests. **Next:** build the owner's WGU degree tracker with the skill (tinted mode), ROADMAP Horizon 1 item 2, and fix or log whatever the skill gets wrong.

## Before (2026-12-09, round 0069, branch `round69/apps`): framework apps are first class (GitHub #4 to #6, #8 to #13, #17; issues 180 to 189)

The Bank Reconciliation app (React, single-file Vite build, `orion.core.min.css` and a brand file, no orion.js) filed ten
`from-app` issues; the owner delegated the design calls. Built for 1.3.0 (CHANGELOG `[1.3.0] - Unreleased`,
`migrations/1.3.0.json` `fixed` and `fixed_github`): `orion.tokens.min.css` (#6) and `orion.input.min.js` (#12) for apps that
draw their own elements; a base layer that leaves app markup alone (#5, #11); a rounded-square checkbox (#8, a change to
0023's circle for the checkbox); `secondary-container` selected chips (#9); opt-in dense glass,
`data-glass="dense"` (#10); a gray dial that is a light-mode temperature, dark mode neutral (#17, owner); the page checker on single-file builds,
any Chromium and minified clipboard helpers (#4, #13). Each has a fixture or a test in `npm run test:checker`.
**Next:** merge with `round69/liquid` (both add `migrations/1.3.0.json` and a 1.3.0 CHANGELOG heading: keep both sets of
entries), then close the GitHub issues. The owner approved #8 and #9 as built and chose
#17's neutral dark mode and #10's opt-in dense glass (2026-12-09). The checkbox change is decision 0092 (owner, 2026-12-09).

## Before (2026-12-06, round 0068, branch `round68/b`): review 6's items H1, A1, A2, F3, F4 and C1 (issues 160 to 166)


Review 6 (`history/round-0067/regrade-6.md`, at eeaf005) graded every area 9.5. Round 0068 fixes its items in two workstreams:
A (B1 Back closes an open modal, F1 deterministic motion proofs, E1 the dial presets in WebKit, F2 headroom; issues 145 to 159)
and B (this branch). B: the hub passes its own checker and joins `test:pages` with the gallery (160); a page-checker warning for an
accent tonal, elevated or text button beside the filled main action, `tests/fixtures/loud-beside.html`, and every template, the
Showcase and the brand trial swept to `data-color="neutral"` (161); Parley at 390 has Search And Commands and a More Options
menu (Next Untranslated, Language, Files, Save, Export) in its top app bar (162); round-0067 drift (163, 165); roomy density and
`save` validated by `S4.theme` (164); the upgrade report lists only removals the app uses (166). **Merged** (A and B, 2026-12-06; 0089 accepted; CLAUDE.md updated). **The owner's calls (2026-12-06):** the Restore mark stays as it is (D1); no review 7 and no chasing 10s: release 1.2.0 next with the leftovers as known limits (F2 budget headroom and an Inter subset for apps, issue 148). **Next:** (done, see Now above).

## Before (2026-12-05, round 0067, branch `round67/hairline`): the thin glass line restored (issue 144, decision 0088 amended), `browsers` blocking

The owner found that 141's report ("no edge line") was the Claude iOS app's in-app browser, not Safari, and that 141's line (one CSS
pixel at 24%) was too prominent. The line is one device pixel again (`--_hair`: 1px, .5px at 2x, a third at 3x) at 20% on light glass and
17% on dark glass (scaled by the line color's own lightness), reading as the first build's 20% ink and 16% white (1.50 and 1.64:1); the
color still comes from the surface (`currentColor`), so the light FAB in dark mode keeps a dark line (1.58:1). `edgeAudit`'s floor is
1.2:1 (Orion's faintest line reads 1.27:1; the fixed white line of `bad-edge-color.html` about 1.1:1). Issue 142's solid-glass rules
are unchanged. Comparison: `docs/issues/img/2026-12-05-glass-line-restored.png` (first build, 141, now). The `browsers` CI job (WebKit,
Firefox) is now blocking (owner approved). Merged and published at eeaf005, with CLAUDE.md's Glass, 0088 and CI lines updated.
**Needs the owner:** a look at the line in Safari on the iPhone (not the Claude app's browser).

## Before (2026-12-04, round 0067, branch `round67/glass`): flat glass, one even line (decision 0088)

The owner's Flat Glass Edge lab picks (Q1 B Hairline All Round, Q2 A neutral line, Q3 B same line on docked bars) are built: every glass
surface draws one neutral device-pixel `--s4-glass-edge-line`, all the way round on floating glass, on the content-facing edge of docked
bars (the tab bar is the reference; one rule and one token). The rim, glow, shade, flip, `--_glass-h` and `glass.js` are gone; twelve
edge and glow tokens are retired aliases until 1.3.0 (`migrations/1.2.0.json`). `edgeAudit` in the page checker and suite
(`tests/fixtures/bad-edge.html`) replaces `glowAudit`. Core CSS 42.8 to 42.0 KB gzip. The flaky dial-pass contrast on the rail's
"New Note" was the audit measuring the rail action's step-down crossfade; the dial pass now waits for motion to settle. **Next:** merge
(already merged with `round67/browsers`), publish. **Needs the owner:** the Flat Glass steps in the iPhone and Desktop checks
(the line on a menu, a snackbar, the FAB and the tab bar, light and dark).

## Before (2026-12-02, round 0067, branch `round67/motion`): Parley's motion, a motion sweep, search takes the cursor (decision 0087, issues 134 to 140)

The owner's Parley notes are fixed: the tree's guide line reveals with its folder (Reveal clips only the growing axis); the rail's rows,
main action and highlight shrink with the edge and stay round, the grip's accent line no longer lights while the rail moves, and the
Languages and Files trees (and the account name) fade with the labels instead of vanishing late. A sweep with the mid-motion check
extended to four glitches (`late`, `snap`, `shape`, `affordance`; four known-bad pages) found and fixed the page switch swapping the bar's
title, Back and the phone nav bar at once and pinned FABs leaving the screen mid-switch, and the site kit page's FAQ snapping. A search
button now puts the cursor in its search field (0087; `cursor.mjs` in the page checker). **Next:** merge with the WebKit and Firefox
triage (`round67/browsers`), publish. **Needs the owner:** collapse and expand Parley's rail and open a folder on Windows; tap search on
the iPhone (the keyboard should rise at once).

## Also (2026-12-04, round 0067, branch `round67/browsers`): the first WebKit and Firefox CI run (issues 123 to 129)

The non-blocking `browsers` job's first run found 21 problems in WebKit and 10 in Firefox (suite), 5 and 9 (reach). Fixed in Orion:
a closed menu or rich tooltip could stay on the page as a small glass box in WebKit (123), a virtual table printed every row and looped
WebKit's ResizeObserver (124), Firefox sized one-word breadcrumbs short by their letter spacing and split them (125), the upload page's example
raced Orion's boot and the suite (126), a ring's value spilled past its ring at 200% text (127), the blog's covers, sign-in's hero word and
Proof's total in wider fallback faces (128). Fixed in the suite (129): a swipe without `Touch` in WebKit, the scroll-edge cue read before it
settled, the reduced-motion pass in every engine (236 page runs per engine; Chromium's 1,499 add the dial presets and its own audits).
**Proposal (needs the owner):** make `browsers` blocking once two runs in a row pass, which they now have. **Next:** the motion sweep.

## Before (2026-12-02, round 0067, branch `round67/desktop`): fixes from the owner's Desktop Check (decision 0086, issues 130 to 133)

The owner ran the Desktop Check in the Electron shell on Windows. Fixed: the window controls' marks were far bigger than other Windows
programs' (now 10px across with a 1px stroke, as Windows 11's caption glyphs), Close hovered in a light pink in dark mode (now Windows'
red `--s4-color-window-close` with a white mark in both modes), two stray red pixels showed over Close at rest (the layer now fades with
opacity instead of animating its color); resizing from the top edge made Settings and the account at the bottom of Parley's rail ride
the edge and then vanish (the rail's items now scroll between a fixed header and footer); switches were too big (`--s4-size-switch`,
40x20 in compact density). The flat glass edge lab ([`explore/review-flat-glass.html`](../explore/review-flat-glass.html)) is open.
**Next:** the motion sweep (Parley's rail collapse, the tree's guide line), the WebKit and Firefox triage (done, above). **Needs the owner:** a second
look on Windows at Close (the stray pixels could not be reproduced here) and at a top-edge resize; the flat glass lab's answers.

## Before (2026-12-01, round 0067, branch `round67/iphone`): fixes from the owner's iPhone check (issues 118 to 121)

The owner answered [`explore/device-iphone.html`](../explore/device-iphone.html): 8 of 11 steps Looked Right. Fixed: a fused multi-select
option's press layer had square corners at the seam (118; the layer keeps the option's round corner, and the page checker and suite now fail any
button, chip or FAB state layer with a square corner, `tests/fixtures/bad-press-seam.html`); the board on a phone was cut 16px from each edge
while scrolling sideways (119; a board in a view bleeds into the margins and pads them back); step 7 pointed at Controls for a panel that lives in
Forms (121; it now opens a note and says Share). Step 4's note matching step 1's was not a bug in the review kit (120). **Next in round 0067:** triage
the first WebKit and Firefox `browsers` CI run and make it blocking, then the owner's Desktop Check ([`explore/device-desktop.html`](../explore/device-desktop.html)).
**Needs the owner:** a second look on the iPhone at steps 1 (Controls' Formatting group, press Photos with Links selected; the Board scrolled sideways) and 7.

## Before (2026-11-25, round 0066, branch `round66/a`): review 5's items 1, 3, 8 and 10 (decision 0081, issues 107 to 110)

Review 5 ([`history/round-0065/regrade-5.md`](history/round-0065/regrade-5.md)) scored 9 / 9.5 / 9 / 9 / 9 / 9 / 9 / 9.5. Workstream A built:
**one fetch per file** (the `@font-face` url carries the font's `?v=`; `m3color.js` loads once; `npm run test:network` loads every template, the
Showcase, the hub and the brand trial and fails a duplicate, a failed request or a transfer over `scripts/budgets.mjs`); **headroom** without
raising a budget (site 150.0 → 141.2 of 150, core js 39.5 → 37.7 of 40, lean pages 169 → 162 of 170; how: in the CHANGELOG); **`icons-app.js`**
(25 KB) for apps instead of `icons.js` (103 KB, now 60); **`S4.theme` never silent** (density and the app defaults are keys, `S4.theme.keys`,
bad seeds, surfaces and keys warn); **drift** (outlined in the gallery and docs, `check:words` on component pages; this file, PLAN, the CHANGELOG
and `migrations/1.2.0.json` through 0081; a quieter upgrade report). Still near the line: core css 42.2 of 44 and site css 42.6 of 44 (under
5% headroom). **Next:** workstream B (built, below), then round 0067 (triage the WebKit and Firefox CI run, the owner's device session with `docs/device-check.md`), reviews 6 and 7, the dated 1.2.0, maintenance.

## Also now (2026-11-25, round 0066, branch `round66/b`): review 5's items 2, 4, 5, 6 and 9 (decisions 0082 to 0085, issues 111 to 117)

Workstream B built: **the Ink Track is neutral** (the owner's "Neutral fill", 0082: `on-surface` over the track, the motion and glass
track kept; the page checker now warns on more than one accent selection, `tests/fixtures/loud-selection.html`); **tables at common
widths** (0083: `th[data-priority]` folds columns into the Columns menu and the row's details, Linnea keeps Status on screen at 1024,
1280 and 1600; a scroll-edge cue; the focused row's ring drawn by its cells, `ringAudit` in the checker and suite,
`tests/fixtures/bad-row-ring.html`); **getting past the chrome** (0084: a skip link written by every app shell, F6 / Shift+F6 /
Ctrl+F6 regions in desktop apps, proven on every app template); **polish** (0085: `data-color="neutral"` buttons, Parley's accent
text, the selection bar with words, no resting selection on a phone). **Setup:** `--browser=webkit|firefox` on the suite and reach and a
non-blocking CI job `browsers` (the blocking `pages` job is now Chromium only; never run here, only Chromium is installed); the owner's
one-time device checklist [`device-check.md`](device-check.md). **Next:** publish (the main session); round 0067 triages the first
`browsers` run and the owner's device session, then makes `browsers` blocking. **Needs the owner:** the 20-minute `device-check.md`, easiest through its two review pages, [`explore/device-iphone.html`](../explore/device-iphone.html) and [`explore/device-desktop.html`](../explore/device-desktop.html) (steps in `explore/lib/device-steps.js`).

## Also now (2026-11-25, round 0065, branch `round65/glow`): a softer glass glow, scaled to the surface (decision 0080, issue 106)

The owner answered the Glass Glow lab with A "Softer": the glow is 0.144 and the shade 0.168 (60%), reaching 15% of the surface's height, 3 to
12px (about 4 on a tooltip, 8 on a snackbar and a FAB, 10 on the toolbar, 12 on menus and panels). Each short component names its least height
from its size tokens; `glass/glass.js` measures an app's own `.s4-glass` and snackbars. `glowAudit` in the page checker and suite fails a deeper glow
(`tests/fixtures/bad-glow.html`). The site bundle sits at its 150 KB budget with almost nothing to spare. **Next:** publish (the main session);
the owner looks at a snackbar and a tooltip on an iPhone.

## Also now (2026-11-24, round 0064, branch `round64/tsel`): selecting several the desktop way (decision 0078, issue 104)

The owner asked for Shift ranges and the like in tables. One selection model (`core/select.js`) now drives data and static tables with a select
column, multi-select trees and listboxes and select-several lists: click, Shift+click, Ctrl+click, Ctrl+Shift+click, Shift and Ctrl with the
arrows, Home, End and Page keys, Space, Shift+Space, Ctrl+A, Escape; touch unchanged. The suite's `selectAudit` drives every collection on every
page; `tests/fixtures/bad-select.html` proves the checker rule. **Next:** publish with the other round 0064 branch (the main session); the owner
tries it on the data table.

## Also now (2026-11-23, round 0063, branch `round63/qa2`): the second Full QA pass, findings fixed (decision 0076, issues 84 to 102)

A fresh agent's second pass (`history/round-0063/qa-2.md`: 18 findings, six major) is fixed at the roots: focus never falls to `<body>` (`S4.util.release`, table, inline edit,
snackbar, doc tabs, commands), swipe actions take Tab, the Showcase follows Back and Forward, the column grip is reachable, number cells refuse garbage, Undo restores
the index and several Undos each stay undoable, Reset clears errors, palette, code field, select keys, deep links to missing ids, contrast dial words. The suite's
`qa2Audit`, `tests/checker.mjs` (clipboard marker) and `tests/back.mjs` prove them. **Next:** publish both round 0063 branches (the main session), then pass 3 where pass 2
did not reach (WebKit and Firefox, dark mode for the new flows, real devices and screen readers); exit of stage 6d is no open issue from any pass, then review 5 and the dated 1.2.0.

## Also now (2026-11-23, round 0063, branch `round63/upgrade`): "update to latest Orion" (decision 0075, issue 83)

An app knows its Orion version (`<meta name="orion">` in every page, `orion.json` at its root; core.js and the page checker catch a mismatch), every
version that changed anything public has `migrations/<version>.json` (1.1.0 and 1.2.0 backfilled), `npm run check:api` fails a public name that disappears
without an entry, `releases/<version>/` holds immutable copies for pinned URLs (1.0.0 and 1.1.0 backfilled; **cut 1.2.0 with `node scripts/release.mjs` when
it is dated**), and `skill/orion/scripts/upgrade.mjs` does the upgrade (dry run, `--write`, report); the skill's "Update to latest Orion" section and
`docs/upgrading.md` give the steps. Proof: `npm run test:upgrade`.

## Now (2026-11-22, round 0062, branch `round62/qa`, not yet published): the first Full QA pass, findings fixed

A fresh agent read the work cold (`history/round-0062/qa-1.md`): eight findings, all fixed at their root and recorded as issues 73 to 80, plus the
owner's nav-bar hover request (issue 81, the hover layer is the selected highlight's box). Decision 0073 lists the rules that came out of it:
every opener closes on Escape (suite), one clipboard helper `S4.util.copy` (lint, page checker, suite with the clipboard refusing), `S4.util.onLayoutChange`
for layout measured once, no split word at 320 with 200% text and no sideways scroll (reach `reflowz`, `dirflip`, `long320`), controls whose content sticks out of
their box fail the checker, and a known-bad fixture proves each (`npm run test:checker`). **Next:** publish this branch (the main session), then **QA pass 2**
on what pass 1 did not exercise: field typing and error-on-blur, table resize, edit and Undo, board moves, swipe and reorder keyboard alternatives, snackbar Undo,
the palette, each dial alone, 360 and 430 wide, and WebKit and Firefox where they can be installed. Exit of stage 6d: no open issue from either pass, then review 5 and the dated 1.2.0.
**Needs the owner:** an iPhone look at the nav bar hover (a mouse or an iPad) and at 200% text on a phone (Settings, Larger Text).

## Before (2026-11-22, round 0061, integrated on `round61/int`, not yet published)

Four things landed together. **Window controls and mid-motion** (decision 0072, issues 69 and 70; notes in the decision): Windows-style full cells that hit Close in the corner; nothing wraps while a size changes; `skill/orion/scripts/midmotion.mjs` freezes every motion at 25/50/75% and the page checker and suite use it. **Two iPhone fixes** (issues 71 and 72, notes `history/round-0061/mobile.md`): a place-holding container rings only for the keyboard (`data-s4-input`), and the nav bar highlight is a rounded rectangle holding its label again. **Intake from app sessions:** CLAUDE.md, SKILL.md, `.github/ISSUE_TEMPLATE/from-app.yml` and `docs/issues/inbox.md` tell the owner's app-building sessions to log Orion problems instead of patching around them; PLAN.md's Triage step reads them first each round. **PLAN.md has a new stage, "Full QA pass"** before anything counts as a 10 and before release 1.2.
**Needs the owner:** an iPhone look at Dosewise (switch tabs, open a medicine, swipe Back: is there still a ring round a button or row after Back?) and the Showcase nav bar with Settings selected; a Windows or Linux shell for the window controls. WebKit could not be installed in the build session, so the phone fixes were replayed in Chromium. **Next:** publish (the main session), tag 1.2.0 only after the Full QA pass, review 5.

## Before (2026-11-22, round 0060): review 4's blockers, in two workstreams

**Workstream A** (decision 0069, built; B is decision 0070, notes in `history/round-0060/b.md`): the app bundle is split. An
app links `orion.core.min.css/js` (78 KB gzip, everything is 178) plus the packs it uses (`data`, `commands`, `desktop`,
`direct`, `inputs`, `sitekit`); `node scripts/packs.mjs page.html` says which; the 15 app templates use it; `npm run check`
holds budgets and fails a page that links too few or too many packs; `npm run test:lean` proves a lean page equals the full
bundle (computed styles of every element, runtime names, errors). Also: Escape from a palette opened with nothing focused lands
on main (`S4.util.land()`, the suite fails the old behaviour); Linnea's toolbar Columns button is outside the grid (the
reviewer hit the header's per-column buttons; the suite guards it); the grid-keys hint shows on a touch screen after the
first navigation key. **Workstream B** (decision 0070, merged): one accent job per screen (Parley's four reds are gone; the rail action steps down by itself; no pressed chip at rest, Linnea's All Records chip included), a balanced Showcase at 1600, the Dosewise brand trial in `examples/brand-trial/` and the skill fixes it taught. **Rename (0071):** the product is Orion, the skill `skill/orion/`, the repo `4RK0S4H4/Orion`, Pages `.../Orion/` (the old URL is dead); the `s4` prefix stays. **Next:** the owner updates the git remote, then full tests, publish (the main session tags 1.2.0 after review 5), review 5.

## Before (2026-11-22, round 0059): review 3's Top 10, in two workstreams

**Workstream A** (decision 0067, built; B is decision 0068, notes in `history/round-0059/b.md`): dial values are validated
(`S4.theme` warns and writes nothing for a value off a dial's list, the page checker fails bad `data-*` values); a data
table says its header keys (`aria-description` and a hint line); 0049 lets a palette or search the person's own shortcut
opened hold the cursor; the page checker's one-glyph-box rule was fixed (it missed a zero-width box) and, like mid-word
breaks, is proven on known-bad pages in `tests/fixtures` (`npm run test:checker`); Back restoring scroll and focus has a
test (`npm run test:back`); CHANGELOG 1.0.0 (2026-11-13) and 1.1.0 (2026-11-22) are dated, 1.2.0 collects this round.
**Workstream B** (decision 0068, merged): Parley's wider list, one accent fill per job in a region, wide-window content in Tally and the Showcase, a 37-icon site subset (`icons-site.js`, site budget 150 KB). The app bundle split is planned, not built (`history/round-0059/b.md`).
**For the main session at publish:** tag 1.0.0 at `b72df1a^`, 1.1.0 at `383dedb`; 1.2.0 after review 4.

## Before (2026-11-22, round 0058): the re-grade's blockers, in two workstreams

An independent re-grade listed what blocks a 10 in each area. Round 0058 takes them in two workstreams (owner's lead,
2026-11-21). **Workstream A** (decision 0065, built): Back keeps your place and focus; focus never drops to `<body>`
(board drafts, mod+comma, the menu bar, the palette); data tables follow the grid pattern (one header and one body Tab
stop, Home/End, Tab out); the page checker and suite fail silent failures (unknown classes, broken words, parts outside
their component, loud statuses); bare tables and rail FABs render right; `.s4-num` right-aligns; statuses are tints;
one tonal tool in the filter bar; Parley's inspector and list; a banned-phrase check; issues 61, 62, 64, 65 Done.
**Workstream B** (decision 0066): light site bundle, Showcase and hub for wide windows, grabber and scrim, firm corners,
`scale` and `headings` dials. **Both merged, checked and tested.** Next: publish, then the owner's device pass and
review 3 (see below and `PLAN.md`).

**Workstream B on a device (notes: [`history/round-0058/b.md`](history/round-0058/b.md)):** (1) the hub at 390: its live
preview's dials change only the preview; (2) Sprig on cellular: the 67 KB font arrives before the hero text swaps, and
Sprig, Tidewater and the hub show no missing glyph or wrong weight in Safari (the subset font); (3) the Showcase: swipe a
note (Archive with Undo), hold a note to pick several, open a note (Back returns), See All 480 Notes, the Board; (4) a
modal panel (Controls, Floating Panel): the grabber, then drag down slowly, the scrim lightens with the finger, let go
short and it settles, past a quarter and it leaves from there; a dialog has no grabber; (5) Settings, Delete All Notes
in light mode: no pink smudge behind the card; (6) Larkline settings: a calm pane with a pink tonal button.
**Not verified:** Firefox and WebKit (the subset font; the following scrim needs Safari 17.4+ or Firefox 120+); icons are
now the biggest site file (37 KB), per-page subsetting later.

## Earlier (2026-11-21, round 0056 finished): everything built, needs the owner's look

The owner asked for every area of the design review taken to a 10 and left the order and the calls to us ("I trust
your judgement", 2026-11-16). Round 0056 built all of it in workstreams and merged them (notes in
[`history/round-0056/`](history/round-0056/)); `npm run check` and `npm test` are green:
- **Wave 1:** themes on any container, motion energy, app defaults, roomy density (0056); the website kit (0057); reach
  and every dial preset proven (0058).
- **Wave 2:** hierarchy and wide windows (issues 54, 56); the owner's critiques 61 to 65; button groups are the Ink Track
  and tabs join the navigation family (0059, the owner's pick).
- **Templates as products** (issue 66, done): all 19 templates and the new Data Table are their own products with their
  own brands through the dials (Tally, Relay, Pressroom, Moorings, Slugline, Crate, Proof, The Velvet, Fetch, Puck, Sprig,
  Hollis & Vane, Tidewater, Mallet, Spool, Larkline, Overhang, Penumbra, Linnea, Parley).
- **Lessons from the templates** (0060): a seed keeps its own color (variant `auto`), glass FAB labels proven for every
  seed, `S4.theme.restore(…, { only: ['mode'] })`, category colors, `geometric` and `humanist` faces, the display weight
  dial, `S4.buttonGroup.set`, the hairline token, message notes, small swatches. All 52 lessons:
  [`history/round-0056/lessons.md`](history/round-0056/lessons.md).
- **Rich inputs** (issue 59): combobox, tag input, number, one-time code, upload, time, rating, color, password helpers.
- **Data at scale** (0061, issue 59): data tables with virtual rows, pinned and resizable columns, column menus, groups,
  editing in place; filters and saved views in the address; code blocks and syntax tokens; chart ranges; Linnea.
- **Desktop anatomy** (0062, issue 60): `S4.commands`, menu bar, status bar, document tabs, tree, the rail as a source
  list, inspector, settings as a view, window states, `examples/` shells; Parley.
78 components (81 folders with glass, motion and icons), 20 templates (15 app, five site) after round 0057 (0063).

**Needs the owner's look on an iPhone:**
1. `templates/data-table.html` (Linnea): stacked rows, scrolling the 5,000, details, tapping a Drawer cell to edit, the
   filters panel, Loans scrolling sideways with the borrower pinned.
2. `templates/desktop-app.html` (Parley) at phone width: the nav bar, a line opening with Back, settings list then category.
3. The templates' brands (each should feel like a different product): Tally's serif, Relay's tinted page and dark rail,
   Pressroom's mono headings; Crate's Futura, Proof's Optima, Moorings' rounded face (real faces only on the iPhone);
   Slugline's script page (the line-type group following the caret).
4. The rich inputs: the combobox list above the keyboard, the one-time code's autofill from Messages, the number field's
   keyboard and hold-to-repeat, the upload zone opening the photo picker.
5. From wave 1 and 2: the site templates' glass header and phone panel; the themes page and Dark Navigation (`@scope`
   needs Safari 17.5+); Lively energy with `demo/index.html?scrub`; Larger Text, `dir=rtl`, print preview from Safari;
   the field focus hairline on tap vs the ring from a keyboard; the Ink Track's lead and trail at speed.

**Needs a look on a desktop (Windows or a Mac):**
1. Parley at full size: the menu bar with F10 and Alt; right-click a line, a file and a tab; drag a tab and a file onto a
   folder; collapse and resize the sidebar; Settings (mod+comma).
2. Linnea at 1280 and 1600: column grips, column menus, pinned columns while scrolling sideways, the filters panel beside
   the register, the keyboard through the table; `components/code/code.html`.
3. Centred or start-aligned capped content on wide windows (showcase home and Settings at 1600 and 1920); pane titles at 600.

**Not verified here:** WebKit and Firefox (not installable; CI runs WebKit); data table performance on real devices
(60 fps median measured only in this sandbox); the Electron and installed-app examples (cannot run here; Tauri is notes
only); the rail's resize and the inspector grip (by hand only, not in the suite); print pagination; real system faces.

**Decided in 0063 (2026-11-21):** the owner handed us the lead on the eleven waiting decisions ("I'll let you take the
lead on this … do anything you feel like it is for the best"); we took every recommendation and built it in round 0057
(branch `round57/decisions`; record [0063](decisions/0063-the-eleven-calls.md)): brand files so a fixed brand paints on
the first frame (and a cache for visitor-picked colors), `.s4-kicker` and `figure.s4-figure`, the meter, the board,
quiet resting checkboxes in tables, one label rule for colored FABs and the vibrant toolbar, `data-dense` for maps of
real things, calmer selection in vivid accents; Inter stays the only bundled face; rename, the tab ellipsis and centred
wide content as built. 78 components (81 folders with glass, motion and icons). **Needs the owner's look on an iPhone:** the meter in Tally, Relay, Pressroom,
Moorings and Larkline; Pressroom's board (lanes snapping, hold-to-drag, add in place); The Velvet's seat plan; Linnea's
quiet checkboxes; Parley's selected row in dark mode; Tidewater's kicker and byline in Safari's serif (real small caps).

**Built alongside, decision 0064 (the owner's notes, issues 67 and 68):** dialogs are calmer and rarer (a dialog only asks
a question the app cannot go on without, with two or three named answers; the checker fails one answer or a form), on a
phone dialogs and modal panels are a card in the bottom of the screen with swipe-down dismissal, the light scrim is 16%,
modal glass 90%, and docked glass bars drop the rim and glow for one hairline. **Needs the owner's look on an iPhone:**
[`explore/calm-dialogs.html`](../explore/calm-dialogs.html) (swipe the cards down; is Delete clear as a quiet red; is
the light scrim enough), the Showcase's Overlays and Settings > Delete All Notes, the bottom corners against the real
screen corners, and one hairline (no glow) under the bars while scrolling, light and dark. Not verified: real iOS touch
handling of the swipe (synthetic touch in Chromium only).


**Order from here (left to us):** the owner's looks first (device-only bugs before anything new), then the meter and the
board if the owner agrees, then Horizon 1's real apps built end to end with the skill, skill evals, and release 1.2.

## Earlier (2026-11-16, round 0056 wave 1): built, needs the owner's look

The owner asked for every area of the design review taken to a 10 and left the order and the calls to us ("I trust
your judgement"). Wave 1 was built by four workstreams and merged (notes in [`history/round-0056/`](history/round-0056/)):
- **Themes on any container, motion energy, app defaults, roomy density** (0056, issue 52): every dial on any element,
  nesting; `data-energy`; `data-buttons|cards|lists|rail`; `data-density="roomy"`; `check:scopes`; themes page
  `components/base/themes.html`.
- **The website kit** (0057, issue 53): `components/site/`, site tokens, five site templates (landing rebuilt, pricing,
  blog, docs, site), `orion.min.*` and per-set icon files. 62 components, 19 templates.
- **Reach** (0058): right-to-left, print (light), 200% text and long text, forced colors, keyboard; `tests/reach.mjs` in `npm test`.
- **Dial presets proven** (0058, issue 58): a dial pass in the suite; Elevated button, avatar stack, breadcrumb fixes.

**Needs the owner's look on an iPhone:**
1. The site templates: the glass header while scrolling, the phone menu panel (tap outside or a link closes it), the docs
   "Browse Docs" panel, the hero phone cut by its stage, scrolling under the sticky header.
2. The themes page and the showcase's Dark Navigation (Settings, Make It Yours): `@scope` and `light-dark()` need Safari 17.5+.
3. Motion energy: `demo/index.html?scrub` with Motion set to Lively (the overshoot amounts are our call).
4. Larger Text on the showcase; `dir=rtl` in Safari (slider, switch); print preview from Safari.
5. Elevated vs Tonal on a dark card; the avatar stack at xs; firm corners on the docked nav bar; serif and rounded
   faces (only Linux fallbacks were seen here).

**Needs a look on a desktop:** the site templates at 1280 and 1600 (landing and docs were seen at 1600, the others at
1280 only), `corners: firm` and `page: soft` on the sites, the themes page.

**Not verified here:** WebKit and Firefox (not installable; CI runs WebKit); print pagination (screenshots only); accent
text on glass for all 210 schemes (one seed tested); the reach suite's exemptions listed in 0058.

**Order from here (left to us; all three done by 2026-11-21, see Now):**
1. Wave 2: hierarchy and wide-window layout across the showcase and app templates (issues 54, 56).
2. Rich inputs (combobox, tag input, upload, time, number, one-time code, rating) and data at scale (table at scale,
   filters and saved views, code block) (issue 59).
3. Desktop anatomy: menu bar, status bar, document tabs, tree, settings window (issue 60).
Horizon 1's "two real apps" runs alongside as the test of each step.

## Earlier (2026-11-15 to 16)

Everything the owner asked for on 2026-11-14 and 15 is built and published; decisions 0046 to 0051 are recorded.
The long view is in [`ROADMAP.md`](ROADMAP.md): read it before choosing new work.

**Needs the owner's look (links in the last reply, all on Pages):**
1. Nothing focuses a field any more (0049): Reply in the mail templates, the expand page.
2. Pages (0050): the Pages reference page; "Open Full Page" in the mail templates; on a phone, a message opens with
   Back in the bar.
3. The seven new components (0051): palette, states, forms, rewards, direct manipulation, charts, resizable panes.
4. The six new templates: board, calendar, editor, gallery, checkout, onboarding.
5. Still open from before: the motion page (0046). (Panels: settled by 0054.)

**Added 2026-11-15 (later):** decision 0052 (concentric corners with a suite check, tinted color mode as a first-class
second mode, solid editor toolbar, dragging reworked for a real iPhone) and the first real-app test,
`explore/degree-tracker.html` (the owner's degree tracker in Orion, tinted, invented data; the real repo
`4RK0S4H4/wgu-degree-tracker` is private and was only read). Waiting on the owner: does dragging and swiping now work
on the iPhone, and what do they think of the tracker mockup (it could become a redesign proposal for that app; its own
CLAUDE.md asks for before/after screenshots and approval first). Candidates it surfaced: a progress ring component, a
segmented road/track component.

**Added 2026-11-15 (latest):** decision 0053, "the app is the app" (adapt an app by keeping its screens and its own
elements, drawn in Orion; make the component the app needs instead of bending the app to a component). Four
components came out of it (ring, milestones, month, timeline; 61 now), the tracker mockup was rebuilt as that mixture,
and the long swipe was fixed (issue 48). Waiting on the owner: the long swipe on the iPhone; is the mockup the right
mixture (then it can become the redesign proposal for the tracker, with before/after screenshots first).

**Added 2026-11-16:** the owner approved the tracker mockup ("Looks great") and settled the last open question from
0047: decision 0054, tool panels (`data-modeless`; filters and inspectors leave the page live on wide windows; task
panels, dialogs and phones stay modal). The owner then confirmed the long swipe works on the iPhone (issue 48 closed) and said the tracker redesign is theirs
to do in that repo: the mockup stays a mockup here, do not propose or start work in the tracker repo. Nothing is
waiting on the owner.

**Added 2026-11-16 (design review):** the owner asked for an end-to-end review "like a professional web designer",
a comparison with other systems, and a way to make Orion "super customized as a base" per app. Published as
[`explore/design-review.html`](../explore/design-review.html): verdict, eleven findings (issues 51 to 60), the
comparison, a proposal for brand dials (what stays fixed, what opens up) with the same screen as four apps, and eight
big questions. **Waiting on the owner's answers**; they decide whether corners and typeface may change per app (that
would amend 0023 to 0025 and the Inter rule), letter spacing, hierarchy in neutral mode, a website kit, and what comes
first. Until then nothing from the review is built except one fix (the dashboard's revenue rise uses the success tone,
not the accent). Without asking, a next session may do issue 57 (document drift), 56 (card grids fill) and 58.

**Added 2026-11-16 (answers):** the owner answered the review's eight questions and left the order to us: decision
0055. Built: letter spacing tuned for Inter, headings at 600, and the first brand dials (`corners`, `gray`, `page`,
`display`, `text` on `S4.theme`; `components/base/brand.css` and the generated `gray.css`; "Make It Yours" in the
showcase Settings; a skill section). Document drift (issue 57) fixed. **Needs the owner's look:** the new type on
every page (it changes every app), and the dials in the showcase Settings on the iPhone.

**Order from here (the owner left it to us; 0055):**
1. A suite pass over every dial preset (concentric corners, contrast, overflow), so the dials are proven like accents are.
2. Issues 56 (card grids fill wide windows) and 58 (Elevated button, avatar stacks, breadcrumb chevrons).
3. Motion energy and per-app component defaults; themes on any container (issue 52).
4. The website kit (issue 53): site header and footer, hero with media, feature rows, pricing, testimonials, logo row,
   article index, docs layout, fluid display type, section rhythm, four site templates. Show the direction in a quiz first.
5. Rich inputs (59), then desktop anatomy (60). Horizon 1's "two real apps" runs alongside as the test of each step.

**Next session, without asking (Horizon 1 of the roadmap):**
1. Fix whatever the owner's looks turn up, as numbered issues with their screenshots.
2. Build two real apps end to end with the skill (one phone-first, one desktop) and fix what the skill gets wrong.
3. Re-run and extend the skill evals for the new pieces.
4. Reach checks in the suite: right-to-left, long text, 200% text size, print.
5. Icons for writing tools (the editor borrows unrelated icons).

**WebKit:** cannot be installed in this cloud environment (network rules); `npm test` runs Chromium here and CI runs
both on every push. Read the CI result with the GitHub Actions tools after pushing.

Still waiting on the owner's device looks: iPhone for 0037, 0040 and 0043 to 0051; a computer for the desktop template.

## Plan

1. Idea A (touched things turn into glass) as a lab.
3. Still unanswered from the framework review (0041): approve 0041, release, minified bundles and per-set icons, pruning.
   (Rail auto-expand and the rail FAB are settled by 0043.)
4. Release: CHANGELOG date, tag, re-package the skill, tell the owner to re-download it.
5. Desktop next steps (resizable panes and the command palette are in the idea quiz): a menu bar pattern, a real
   Electron or Tauri shell example wired to `s4-window`. Done in round 0056 (0062); the shells need a real desktop run.
6. Showcase: add the date picker, a floating side panel, status tones and a compact-density toggle.

## Backlog

- Filled toggle buttons (unselected = surface-container) look faint on surface-container-low in dark mode.
- Possible tokens: connected-group gap 2px, 18dp checkbox/chip check size, switch track 52, slider handle 44, stat-row min 160.
- Container queries use literal 600/840/1200px (var() isn't allowed in @container conditions).
- Untested in Safari/WebKit here: everything visual needs the owner's iPhone look.
- The labs in `explore/` load their own copies of m3color/Inter; could use `components/assets/`.
- Off-switch ring on glass; tables lab (the owner wanted tables explored in context).

## Session log

- 2026-11-22 (round 0058, workstream B, merged): a light site bundle (`orion.site.min.*`, Latin Inter, 173 KB gzip against a 180 KB budget, was 375 KB), the Showcase and hub for wide windows, quiet danger zones, grabber and following scrim on modal panels, firm corners reach containers, `scale` and `headings` dials (0066); merged into A, check and test green. Next: publish, the owner's device pass, review 3.
- 2026-11-22 (round 0058, workstream A): place, focus and silent failures (0065): Back restores scroll and focus, focus never on body, the grid keyboard for data tables, silent-failure checks in the checker and suite, bare tables and rail FABs, `.s4-num`, statuses are tints, one tonal tool per toolbar, Parley finish, drift and `check:words`. Next: merge workstream B (0066).

- 2026-11-21 (round 0057, calm): calm dialogs, phone cards with swipe-down, lighter scrim, firmer modal glass, docked bars with one hairline (0064, issues 67 and 68); merged with the decisions branch and published.
- 2026-11-21 (round 0057, decisions): the eleven calls taken as recommended and built (0063): brand files, kicker and figure, meter, board, quiet table checkboxes, one label rule, dense maps, calmer selection, small lessons 38, 39, 42, 43, Parley's phone bar. Next: merge with round57/calm, then the owner's looks.
- 2026-11-21 (round 0056, last merge): lessons (0060), data at scale (0061), desktop anatomy (0062) merged and fixed together; all templates are products (issue 66); decisions, docs, skill and hub updated; check and test green. Next: the owner's looks and the eleven decisions under Now.
- 2026-11-16 (round 0056, wave 1): themes on any container, energy, app defaults, roomy (0056); website kit (0057); reach and proven dial presets (0058); four workstreams merged, check and test green. Next: the owner's looks, then wave 2 (issues 54, 56), 59, 60.
- 2026-11-16 (brand dials): the owner's answers recorded as 0055; type retuned, first dials built, drift fixed. Next: the order above.
- 2026-11-16 (design review): end-to-end review, comparison and brand dials proposal published as a quiz; issues 51 to 60 logged. Next: the owner's eight answers, then a numbered decision.
- 2026-11-15 (any-app round): never focus a field (0049), pages (0050), the eight ideas built (0051): palette, resizable panes, states, forms, rewards, direct manipulation, charts, six templates; ROADMAP written. Next: the owner's looks, then Horizon 1.
- 2026-11-14 (production round): one motion philosophy (0046), placement ladder and expand in place (0047), quizzes on the live bundle (0048), production suite in Chromium and WebKit in CI, idea list B quiz. Next: the owner's looks and quiz picks.
- 2026-11-14 (handoff): owner's next round recorded as issues 38 to 41 and idea list B; nothing built. Next session: start at "Now".
- 2026-11-14 (palette): Crisper grays, named accents and the any-accent check, list dividers, checkbox square fix (0045). Next: the plan below.
- 2026-11-14 (answers): 0043 accepted; row hover Edges Lean built; palette contrast fixes; Palette Review published (0044). Next: owner's palette answer.
- 2026-11-14 (overhaul): decision 0043 built (see Now). Overhaul Review published. Date picker README and the showcase additions are the loose ends. Next: owner's answers.
- 2026-11-14 (motion): Lab 2 answered; 0042 accepted and built (spring tokens ink/rise/settle/tip/reveal/bend; accordion, glass snackbar and tooltip, menu items follow, skeleton wave, progress, radio ink, rich tooltip corners). Issues 11, 19, 25-31 done. Open: row hover (owner reviews on a computer). Next: color (22) and the rest of the issues, in order.
- 2026-11-14 (lab 2): Lab 1 answered (0042: liquid only for ink, glass plain, faster; accordion/snackbar/tooltip/loading = B). Liquid Motion Lab 2 published (row hover edges, radio ink under windows, menu, speed). Next: owner's answers, then build the motion issues.
- 2026-11-14 (lab): Liquid Motion Lab published. Next: owner's answers, then decision 0042 and the motion issues.
- 2026-11-14: owner's 35 critiques, one idea and the liquid-motion direction recorded as issues with images (docs/issues). Next: work the issues.
- 2026-11-13 (framework): review + overhaul (0041), templates, layouts, content components, docs, hub. Next: owner's answers.
