# Orion

A personal design language for web apps and pages, built on **Material 3 Expressive**, with a **glass layer** reserved for floating chrome. It is the successor to the S4 Material skill (1.3) and is designed to be applied consistently by Claude, through the skill in [`/skill`](skill/), and by hand.

**Live site:** https://4rk0s4h4.github.io/Orion/ (demos, review labs and reference)

## What's in the repo

| Folder | What it holds | Source or generated |
|---|---|---|
| [`tokens/`](tokens/) | Design tokens. `src/*.tokens.json` (W3C Design Tokens format) is the single source of truth; `tokens.css` and `tokens.ts` are built from it. | JSON is source; CSS/TS generated |
| [`components/`](components/) | Reference implementations: one folder per component with its CSS and an HTML example, a small runtime (`orion.js`) for theming and motion, and React wrappers where they help. | Source |
| [`docs/`](docs/) | Philosophy, foundations, usage guidelines, do/don't examples and the decision log. | Source |
| [`skill/`](skill/) | The Claude skill (`skill/orion/`): `SKILL.md`, reference files loaded on demand, and the built assets an app copies in. | `SKILL.md` and references are source; `assets/` is generated |
| [`templates/`](templates/) | Nineteen starters: fourteen apps (dashboard, list and detail, settings, sign-in, article, chat, tool, board, calendar, editor, gallery, checkout, onboarding, desktop app) and five websites (landing, pricing, blog, docs, site), also shipped in the skill. | Source |
| [`demo/`](demo/) | One showcase page that uses every component, built only from the skill and tokens. | Source |
| [`explore/`](explore/) | Review labs used to make design decisions (States and Shape, Motion, Transitions). Not part of the system. | Source |
| [`scripts/`](scripts/) | Build and check scripts (tokens → CSS/TS, bundle, skill references, contrast and glass checks). | Source |
| [`LICENSES/`](LICENSES/) | Third-party licences for bundled fonts, icons and libraries. | — |

The flow is one way: **tokens → components → skill assets → demo**. Change a value in `tokens/src`, run the build, and everything downstream picks it up. Generated files are committed so GitHub Pages can serve them, and are never edited by hand.

## Status

Orion is being built phase by phase. Decisions are recorded in [`docs/decisions/`](docs/decisions/); the current plan, backlog and next steps are in [`docs/NEXT.md`](docs/NEXT.md).

| Phase | What | State |
|---|---|---|
| 1 | Audit of S4 Material 1.3 and decisions | Done ([0001](docs/decisions/0001-phase-1-audit.md)) |
| 2 | Repo structure | Done ([0002](docs/decisions/0002-repo-structure.md)) |
| 3 | Tokens and build script | Done ([0003](docs/decisions/0003-tokens.md), [tokens page](https://4rk0s4h4.github.io/Orion/tokens/)) |
| 4 | Components and the glass layer | Done ([0004](docs/decisions/0004-glass.md), [components](https://4rk0s4h4.github.io/Orion/components/)) |
| 5 | Claude skill | Done, approved ([skill](skill/), [download](skill/dist/orion.skill)) |
| 6 | Demo and review against the skill | Built; end-to-end review and motion fixes done 2026-11-03; awaiting the owner's iPhone check ([0005](docs/decisions/0005-phase-6-review.md)) |
| 8 | Framework layer: templates, canonical layouts, content components, framework guide | Built 2026-11-13, awaiting the owner ([0041](docs/decisions/0041-framework-layer.md), [review](docs/reviews/2026-11-13-framework-review.md), [templates](https://4rk0s4h4.github.io/Orion/templates/)) |
| 7 | Glass from the playground and simpler motion | Done 2026-11-11 ([0021](docs/decisions/0021-glass-from-the-playground.md), [0022](docs/decisions/0022-simpler-motion.md)); design review with proposals ([review](docs/reviews/2026-11-11-design-review.md)) awaiting the owner |
| 9 | One motion philosophy, expand in place, Orion on every page, production suite | Built 2026-11-14, awaiting the owner ([0046](docs/decisions/0046-one-motion-philosophy.md), [0047](docs/decisions/0047-placement-ladder.md), [0048](docs/decisions/0048-quizzes-are-orion.md), [motion page](https://4rk0s4h4.github.io/Orion/components/motion/motion.html), [tests](tests/README.md)) |
| 10 | Any app: pages, no auto-focus, palette, states, forms, direct manipulation, charts, six more templates | Built 2026-11-15, awaiting the owner ([0049](docs/decisions/0049-never-focus-a-field.md), [0050](docs/decisions/0050-pages.md), [0051](docs/decisions/0051-ideas-built.md); the long view: [ROADMAP](docs/ROADMAP.md)) |
| 11 | Brand dials, themes on any container, motion energy, the website kit, reach (rtl, print, text size), every dial preset proven | Built 2026-11-16, awaiting the owner ([0055](docs/decisions/0055-brand-dials.md), [0056](docs/decisions/0056-themes-energy-defaults.md), [0057](docs/decisions/0057-website-kit.md), [0058](docs/decisions/0058-reach-and-proven-dials.md)) |
| 12 | Templates as products, their lessons, button groups and tabs, rich inputs, data at scale, desktop anatomy (79 components, 20 templates) | Built 2026-11-21, awaiting the owner ([0059](docs/decisions/0059-button-groups-and-tabs.md), [0060](docs/decisions/0060-lessons-from-the-templates.md), [0061](docs/decisions/0061-data-at-scale.md), [0062](docs/decisions/0062-desktop-anatomy.md), [templates](https://4rk0s4h4.github.io/Orion/templates/)) |
| 13 | The eleven calls: brand files, editorial kicker and figure, meter, board, quiet table checkboxes, one label rule, dense maps, calmer selection; calm dialogs, phone cards and docked glass (78 components (81 folders with glass, motion and icons), 20 templates) | Built 2026-11-21, awaiting the owner ([0063](docs/decisions/0063-the-eleven-calls.md), [0064](docs/decisions/0064-calm-dialogs-docked-glass.md), [calm dialogs](https://4rk0s4h4.github.io/Orion/explore/calm-dialogs.html), [meter](https://4rk0s4h4.github.io/Orion/components/meter/meter.html), [board](https://4rk0s4h4.github.io/Orion/components/board/board.html)) |
| 14 | Round 0058: places and focus kept, grid keyboard, silent failures fail, statuses as tints (0065); light site bundle, wide Showcase and hub, quiet danger zones, grabber sheets, firm containers, `scale` and `headings` dials (0066) | Built 2026-11-22, awaiting the owner ([0065](docs/decisions/0065-place-focus-and-silent-failures.md), [0066](docs/decisions/0066-light-sites-wide-showcase-new-dials.md)) |
| 15 | Round 0059: dial values validated (`S4.theme` warns and writes nothing; the checker fails bad values), the grid's header keys said (hint and `aria-description`), 0049 allows a shortcut-opened palette to hold the cursor, checker rules proven on known-bad pages, a Back test (0067); one accent fill per job, wide-window content, a site icon subset (0068) | Built 2026-11-22, awaiting review 4 ([0067](docs/decisions/0067-dial-values-header-keys-and-proofs.md), [0068](docs/decisions/0068-one-accent-fill-per-region-wide-windows-site-icons.md)) |
| 16 | Round 0060, workstream A: a lean app bundle (`orion.core.min.*` plus packs, a picker, budgets, a computed-style proof; 15 templates use it, core 78 KB against 178 KB), focus lands on main after a palette or dialog with no opener, the grid-keys hint on a touch screen with a keyboard (0069); workstream B: one accent job per screen, a balanced Showcase, the Dosewise brand trial (0070); the language is renamed Orion (0071) | Built and merged 2026-11-22, awaiting review 5 ([0069](docs/decisions/0069-lean-app-bundle-and-focus-landing.md), [0070](docs/decisions/0070-one-accent-job-per-screen-brand-trial.md)) |
| 17 | Round 0061: window controls like Windows' and nothing wraps mid-motion, with a mid-motion check (0072); a ring round the phone screen and the round nav bar highlight fixed (issues 71, 72); intake of problems from app sessions; a Full QA pass planned | Integrated 2026-11-22, awaiting publish and the owner's device look ([0072](docs/decisions/0072-window-controls-and-nothing-wraps-mid-motion.md)) |
| 18 | Round 0062: the first Full QA pass, its eight findings fixed at their root and the owner's nav-bar hover (the hover layer is the selected highlight's box); one clipboard helper, Escape from every opener, layout re-measured when `dir` flips, no split words or sideways scroll at 320 with 200% text, trailing slots wrap, new reach passes and known-bad fixtures (0073) | Built 2026-11-22, awaiting publish ([0073](docs/decisions/0073-qa-pass-1-rules-from-the-bug-hunt.md)) |
| 19 | Round 0063: the second Full QA pass, its 18 findings fixed at their root: focus never on `<body>`, swipe actions on Tab, Back and Forward in the Showcase, strict number cells, Undo in place and stacked, a reachable column grip (0076) | Built 2026-11-23, awaiting publish ([0076](docs/decisions/0076-qa-pass-2-rules-from-the-second-bug-hunt.md)) |
| 20 | Rounds 0063 to 0065: versions and upgrades (0075), window controls set evenly in Line Duotone (0077, 0079), selecting several the desktop way (0078), a softer glass glow (0080); review 5 | Published 2026-11-25 ([0078](docs/decisions/0078-selecting-several-the-desktop-way.md), [0080](docs/decisions/0080-a-softer-glow-scaled-to-the-surface.md), [review 5](docs/history/round-0065/regrade-5.md)) |
| 21 | Round 0066 (the finish line's first stage, [`docs/PLAN.md`](docs/PLAN.md)): A: one fetch per file proven on the network, headroom in every budget, an app icon pack, `S4.theme` never silent, drift (0081); B: review 5's UI items | A and B built and published 2026-11-25 ([0081](docs/decisions/0081-real-requests-headroom-and-an-app-icon-pack.md), 0082 to 0085) |
| 22 | Round 0067 (the finish line's second stage): fixes from the owner's iPhone check (a round press layer on fused Ink Track options with a checker rule, the board scrolling edge to edge, step 7's link; issues 118 to 121) and from the Desktop Check (window controls at Windows' size with a red Close, the rail's footer fixed during a resize, a 40x20 compact switch; decision 0086, issues 130 to 133) | iPhone fixes built 2026-12-01, Desktop Check fixes 2026-12-02; WebKit and Firefox triaged and made blocking, the motion sweep, flat glass (0088) with the thin line restored 2026-12-05 (issue 144); published at eeaf005; review 6 done 2026-12-06 ([regrade 6](docs/history/round-0067/regrade-6.md)) |
| 23 | Round 0068 (the finish line's third stage): review 6's items. A: Back closes an open dialog, palette or panel, deterministic mid-motion proofs, the dial presets in WebKit, headroom; B: the hub passes its own checker, quieter accents beside the main action with a checker warning, Parley's commands on a phone, drift and an upgrade report that lists only what the app uses, roomy density and `save` validated (issues 160 to 166) | Built and merged 2026-12-06 |
| 24 | Release 1.2.0 (dated 2026-12-06, `releases/1.2.0/`, the skill re-packaged; no review 7, the leftovers are the CHANGELOG's Known limits); Orion is in maintenance, next is building the owner's degree tracker with the skill | Released 2026-12-06 ([changelog](CHANGELOG.md)) |
| 25 | Round 0069, two workstreams merged (1.3.0, unreleased): Emerge (decision 0091: glass grows out of its cause, content fades in behind, eight motion patterns) and anchored questions (decision 0090: a question hangs from its button from 600 wide, else the bottom card); framework apps first class (the Bank Reconciliation app's GitHub issues #3 to #17, issues 170 to 189): a tokens-only stylesheet and a standalone input script, motion and travel tokens, a public hairline, a base layer that leaves app markup alone, a rounded-square checkbox (0092), quiet selected chips, opt-in dense glass, gray a light-mode temperature, the page checker on single-file builds | Built 2026-12-09, merged on `round69/merge`, unreleased |
| 26 | Round 0071 (1.3.0, unreleased): nothing just changes (decision 0093): words and icons cross-fade, numbers roll (`S4.transition.swap`, `roll`), a discrete slider glides to its stop, a checker rule for toggles that swap words with nothing moving; the slider thumb stays solid, only its value chip is glass and its number never rolls while held (rounds 0077, 0080) | Built 2026-12-10 on `round71/nothing-just-changes`; part 1 accepted 2026-12-11, scaled back 2026-12-12 on `round80/slider-revert` ([0093](docs/decisions/0093-nothing-just-changes.md), [0095](docs/decisions/0095-touch-glass-scaled-back.md)) |
| 27 | Round 0076 (1.3.0, unreleased): rounds 0072 to 0075 integrated: three Safari fixes (issues 200 to 202), transitions that settle by the clock (the WebKit Escape flake, issues 210 to 212), 26 writing-tool icons and a lighter Inter for apps (decision 0094, `check:font`), one current spec (`docs/spec.md`) with its discrepancies fixed at their sources and a short CLAUDE.md | Built 2026-12-11 on `round76/integrate` |
| 28 | Round 0086 (1.3.0, unreleased): a held slider with stops is Magnetic (the owner's answer to the Glide Between Stops lab) and the `follow` spring no longer reads 0ms | Built ([0098](docs/decisions/0098-magnetic-slider.md)); awaiting the owner's iPhone check |
| 28 | Round 0083 (1.3.0, unreleased): glass on what lies over content, and the held switch knob (decision 0097, from the Glass Places lab): the knob is on-size glass while touched or travelling; a jump pill, media chips and strip, the floating selection bar, the fast-scroll index bubble, the chart readout and map controls are glass at fixed sizes | Built 2026-12-12, awaiting the owner ([0097](docs/decisions/0097-glass-on-what-lies-over-content.md)) |
| 29 | Round 0088 (1.3.0, unreleased): copy boxes and tables that copy (decision 0099, from the Copy Boxes lab): the whole box is one button with a flash and a check, a field's Copy once it has text, Copy All one format by default, batches, generated text with New, and tables that opt in to copying a cell, a range and the selected rows as TSV and an HTML table (the copy pack) | Built 2026-12-13, awaiting the owner ([0099](docs/decisions/0099-copy-boxes.md), [copy](https://4rk0s4h4.github.io/Orion/components/copy/copy.html)) |

How it fits together, what apps can rely on and how to extend it: [`docs/framework.md`](docs/framework.md).

## Building

Node 20+, no dependencies (`npm test` needs Playwright, see [`tests/README.md`](tests/README.md)).

```sh
npm run build          # tokens -> tokens.css/ts/json, icons -> icons.js, components -> orion.css/orion.js + skill assets
npm run check          # token, contrast and glass-guarantee checks; fails if anything generated is stale (runs in CI)
npm run generate:color # regenerate the default color roles from the seed in tokens/src/color.tokens.json
```

## Credits

See [`LICENSES/`](LICENSES/) and [`NOTICE.md`](NOTICE.md).
