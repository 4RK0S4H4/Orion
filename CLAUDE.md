# Orion: working notes for Claude

## If you are a session building another app with Orion

You have this repo attached as a secondary repo (or only the skill) and are building the owner's own app. Orion's own
rules in the rest of this file are for sessions working on Orion; yours is this: **do not patch Orion's components,
tokens or checks from the app, and do not work around a defect silently. Log it**, so it feeds a future round.

- **Where.** A GitHub issue on `4RK0S4H4/Orion` with the form `.github/ISSUE_TEMPLATE/from-app.yml` (label `from-app`) if
  the session can (`gh issue create`, or the GitHub tools). If it cannot, append an entry (format in
  [`docs/issues/inbox.md`](docs/issues/inbox.md)) to `docs/issues/inbox.md` on a branch `issues/<app>-<date>` and push
  that branch. **Never push `main` from an app session.** Save screenshots in `docs/issues/img/`
  (`<date>-<app>-<short-name>.png`) on the same branch, or attach them to the issue.
- **One issue per problem**, with: app name, component or page, what happened, what was expected, steps, screenshot,
  browser/device/shell, Orion version (top of `CHANGELOG.md`, or the commit of this repo).
- **Workarounds** live in the app's own stylesheet, with a comment linking the issue (`/* Orion issue #123: ... */`),
  never in a copy of Orion's files. Tell the owner in chat what you logged and where.
- A gap that Orion's rules already cover ("the app is the app", decision 0053: make the element from Orion's rules in the
  app's stylesheet) is not a defect; log only what is broken, missing from the system, or surprising.

**Triage, for sessions working on Orion (owner, 2026-12-09):** an issue from an app session is written by an agent whose first
loyalty is its own app. Judge each one for Orion before building it: fix what is broken for every app; turn a taste or
an app's own need into a dial, a token or an opt-in, never a new default for everyone; decline (with a comment on the
issue saying why) what would tailor Orion to one app. Orion stays flexible enough to be tailored, never tailored to one
direction.

Orion is the owner's own design language for web apps and pages: one seed color drives the accent roles on a neutral base,
Inter, round filled shapes, eight named springy motion patterns, and a very clear, contrast-guaranteed glass layer on
floating chrome. It is its own thing (decision 0103): never describe it in another system's terms or by an old name
(`npm run check:words` fails the phrases). **S4 Glass is a separate, unrelated system**; don't mix the two. The repo
is `4RK0S4H4/Orion`; the `s4` prefix stays as a technical namespace (below).

**Start every session working on Orion by reading [`docs/NEXT.md`](docs/NEXT.md) and [`docs/PLAN.md`](docs/PLAN.md)** (the goal, current stage, how workstreams run) (and [`docs/ROADMAP.md`](docs/ROADMAP.md) for the long view and what Orion will not become): current phase, the plan for what's left, the backlog
and the open questions. Update it (and the README phase table and CHANGELOG) before ending any session that changed
something, so the next session can pick up cold.

## How the owner works

- **Publish everything reviewable to GitHub Pages** and link it in the reply: https://4rk0s4h4.github.io/Orion/
  (deploys from `main`, repo root). The owner reviews on an iPhone, so check pages at 390px as well as desktop.
- **Drafts go on GitHub Pages** as quiz-style review labs, not Claude Design canvases (owner preference, 2026-11-11). Plain quiz layout, no toggles up top. Whole layouts: mobile only, the real demo restyled in 390px frames (`explore/lib/phone-review.js`, template `explore/review-direction.html`). Ask big questions (overall direction), not small tweaks.
- **Design decisions are made through review labs** in `explore/` (questionnaire style: options picked by tapping the
  option card right above its demo, answers saved in localStorage with an in-memory fallback, a Copy Answers button at
  the end). **Every question has its own Notes field right under its options (owner, 2026-12-15)**: `S4Review.page` adds it, saves it with the answers and copies it under that answer; a lab never writes its own per-question notes field. Labs are built on the live Orion bundle (decision 0048, which reversed "review blue"): use `S4Review.card` / `S4Review.page` from `explore/lib/review.js`; what is being judged goes inside a card's Preview, and a lab writes no colors, fonts or timings of its own outside it. **The option the session recommends is always A, shown first and tagged Recommended (`recommended: true` on `S4Review.card`; owner, 2026-12-15).**
  `npm run build` stamps the `?v=` on every local asset a page loads (content hash), so never edit them by hand; **always append `?v=<short commit>` to page links in replies** (e.g. `.../explore/menu-motion.html?v=ab12cd3`, from `git rev-parse --short HEAD` after committing), so the owner never needs a hard refresh.
- **Motion labs get the scrubber** (`explore/lib/scrub.js`: a bar to freeze an animation and drag through it, so the owner can send screenshots of exact moments); the demo has it at `demo/index.html?scrub`.
- **Pause for approval** at the points named in `docs/NEXT.md`; otherwise keep going without asking.
- **Open issues live in [`docs/issues/README.md`](docs/issues/README.md)** with reference images in `docs/issues/img/`.
  Save any screenshot the owner sends with a critique there. Before working on an issue, open its image. **If an issue
  has a reference image you can't open or see, stop and ask the owner for the image (or explain why it can't be seen and
  how to fix that) before continuing.**
- Keep replies short and plain; lead with links and what needs a decision.
- **Show work in progress** (owner, 2026-12-11): send screenshots while building (first rough look, each option, then the
  finished piece), not only at the end, so the owner can steer early. Subagents save 390-wide screenshots and message
  the main session, which sends them to the owner.
- **Subagents do the building** (owner, 2026-11-16): the main session orchestrates and reviews; give building, running builds and tests, and bulk edits to Opus or Sonnet subagents (Sonnet for mechanical work, Opus for design-sensitive work), so the main model's usage is not spent on execution.
- Recorded decisions live in `docs/decisions/`; [`docs/decisions/README.md`](docs/decisions/README.md) lists every one with
  its status and what later amended it. Don't reopen a decision without the owner; add a new numbered record for new ones.
- **Judge the owner's own requests for the whole system too** (owner, 2026-12-14): a specific change the owner asks for
  is built the way that best serves Orion, not only that one case. **Extend, never fork:** new behaviour is an opt-in
  layer (an attribute, a dial, a pack) on the existing component, never a second kind of the same component with its own
  CSS or markup path; markup that doesn't ask for it behaves exactly as before. **Prove it:** a test runs the component's
  existing behaviours with the opt-in on (e.g. tables that copy still sort, filter, select, edit and virtualize). In the
  reply, say plainly where the result behaves differently from the base component or bends a rule.

## Git and publishing

- **`main` is the one working branch** (owner, 2026-12-15: no other long-lived branch, and no old names). Rounds are
  built on their own branches (`roundNN/<topic>`); the main session fast-forwards `main` to a finished round and
  publishes with `git push origin main`. No PRs needed for this repo; the owner reviews on Pages.
- **A new session starts on its own branch** (e.g. `claude/<name>`). Ignore it: `git fetch origin main &&
  git checkout -B main origin/main`, work there, publish as above. Only if pushing to `main` is refused, push the
  session branch and open a PR into `main` instead (Pages updates when it's merged).
- Don't ask the owner which branch to use or whether to start the next phase: `docs/NEXT.md` says what's next.
- Commit after each meaningful step with a clear message. Never put model names or IDs in commits, code or docs.
- CI (`.github/workflows/check.yml`) runs `npm run check` on every push. It must stay green.
- **Several sessions work on Orion at once.** Round and decision numbers are not reserved: right before you push a branch
  and again right before you merge, `git fetch` and check `git ls-remote --heads origin` (round branches) and
  `docs/decisions/` on `origin/main`. If your number was taken meanwhile, the one already published keeps it and
  yours is renumbered everywhere (2026-12-13: copy boxes 0098 -> 0099). Merge `origin/main` in, rebuild (generated
  files and `?v=` stamps: take either side, then `npm run build`), re-run the checks, then fast-forward.
- **Builders work in their own git worktree** (`git worktree add <scratch dir> -B <branch> origin/main`), so
  parallel subagents and the main checkout never share one working tree or leave it dirty.

## Build and check (Node 20+, no dependencies; Playwright only for the page checker)

```sh
npm run build    # tokens -> tokens.css/ts/json; icons -> icons.js; components -> orion.css/js; skill assets + generated references
npm run check    # every check:* side by side (scripts/check-all.mjs, about 30s on 4 cores; check:<name> runs one): token validation + WCAG pairs, icons, glass guarantee (97 schemes), any-accent check (216 schemes), FAB labels with any seed, chart series, motion patterns, banned phrases, font coverage (check:font), clipboard, budgets and stale output, public API (check:api)
node skill/orion/scripts/check.mjs page.html [--out dir]   # page checker: 390 dark + 1280 light, contrast, overflow, lint
```

Generated files are committed (Pages serves them) and never edited by hand: `tokens/tokens.*`, `components/orion.*`,
`components/base/gray.css`, `components/charts/series.css`, `components/assets/icons*.js`, `components/assets/m3color.js` (and `demo/m3color.js`; from
`components/core/m3color.vendor.js` + `color-kit.js`), `components/assets/inter-site.woff2` and `inter-app.woff2` (subset by
`scripts/font-subset.mjs`), `components/api.json`, `skill/orion/assets/*`, and `skill/orion/references/*` **except** the hand-written ones (`patterns.md`, `setup.md`, `dials.md`, `app-rules.md`,
`sites.md`, `checker.md`; each says so on its first line).

After changing the skill, re-package it with skill-creator's packager (path varies per environment; find it with
`find / -name package_skill.py -path '*skill-creator*' 2>/dev/null`), run from the skill-creator folder:
`python3 -m scripts.package_skill <repo>/skill/orion <repo>/skill/dist` → `skill/dist/orion.skill`.
Validate with `scripts/quick_validate.py <repo>/skill/orion`. Keep `SKILL.md` to about 250 lines (decision 0117): a new rule goes in its reference, and a reference gets one row in
SKILL.md's index.

## Map

| Path | What |
|---|---|
| `tokens/src/*.tokens.json` | Source of truth (W3C DTCG; modes in `$extensions["com.s4.modes"]`). |
| `scripts/` | `build-tokens.mjs`, `generate-color.mjs`, `check-glass.mjs`, `build-icons.mjs`, `build.mjs` (bundle + skill). |
| `components/` | One folder per component (`.css`, `.js`, reference `.html`, `README.md`). Rules: `components/CONVENTIONS.md`. Gallery: `components/index.html`. |
| `docs/` | `spec.md` (every current rule, by topic), `framework.md` (layers, public API, versioning), `philosophy.md`, `foundations/*.md` (copied into the skill), `decisions/` (+ README index), `NEXT.md`, `history/`. |
| `skill/orion/` | The Claude skill: `SKILL.md`, `references/`, `assets/`, `scripts/check.mjs`, `scripts/inline.mjs`, `evals/`. |
| `templates/` | Starter apps per archetype (copied into the skill by the build). Start new apps here. |
| `demo/` | Orion Showcase app (every element). |
| `explore/` | Review labs (not part of the system). |
| `index.html` | Pages hub linking everything. |

## Rules that are easy to break

The full current rulebook is [`docs/spec.md`](docs/spec.md), by topic, each rule with its decision. Read the section you
are touching before you change it, and update it in the same commit as any new decision. The rules broken most often:

- **CSS:** tokens only (no hex/rgb, raw ms, `cubic-bezier`), everything in `@layer s4.*`, mode blocks in `:where()`; never edit generated files (`tokens/tokens.*`, `components/orion.*`, `gray.css`, `series.css`, `icons*.js`, `m3color.js`, `inter-*.woff2`, `skill/orion/assets/*`, generated references). Grep before naming a class or attribute.
- **Glass only on what floats** (menus, tooltips, snackbars, FABs, floating toolbars, panels, dialogs, the palette; docked bars once content scrolls under them), at most two layers, text `on-surface`; content (cards, lists, panes, fields, tables) is always solid; tint 75%, blur 8, saturate 150%, never lowered (0004, 0021, 0052).
- **The glass edge is one device-pixel line** (`--s4-size-hairline`) in the glass's own text color (`--s4-glass-edge-line`), all round on floating glass, only the content-facing edge on docked bars; no rim, glow, shade or shadow; gone wherever glass turns solid (0088).
- **Motion is one of eight patterns** (State, Ink, Morph, Bend, Reveal, Emerge, Switch, Loop) through `--s4-motion-*` and `S4.transition.*` only; only transform and opacity; glass emerges out of its cause and its text never scales; nothing re-wraps while it moves (0046, 0072, 0091).
- **Nothing just changes:** words and icons that change on a person's action cross-fade (`S4.transition.swap`, `S4.icon.set`), numbers roll (`S4.transition.roll`); a discrete slider glides to its stop (the one exception to never animating under the finger, 0052); typing, reduced motion and large data refreshes stay instant (0093).
- **Filled and round:** nothing outlined; what you click reads `--s4-shape-control`, what you type into is 12; never sharp; a checkbox is a rounded square and only a radio is round; nested corners are concentric (0023, 0024, 0052, 0055, 0092).
- **One accent job per screen:** at rest one filled action and one accent selection (the navigation's); other actions beside the main one `data-color="neutral"`; button groups select neutral; no pressed "All" chip (0070, 0082, 0085).
- **In place first, then a menu, a pane, a panel; a dialog only asks** what the app cannot go on without, with two or three named answers, never a form; from 600 wide it hangs from the button that asked, otherwise it is the bottom card; never centred, never placed by hand (0047, 0064, 0090).
- **Never put the cursor in a field from a script** (no `autofocus`, no `.focus()` on open or after an error); only the person's own shortcut or their own click on a search button may (0049, 0067, 0087).
- **Focus never lands on `<body>`:** Escape returns to the opener, closing with no opener lands on main (`S4.util.land()`), `S4.util.release` before hiding what holds focus; Back with a layer open closes that layer and nothing else (0065, 0069, 0073, 0076, 0089).
- **Dials take only their listed values** (`S4.theme.dials`): never invent one; `S4.theme` warns and writes nothing; roomy density only on `body.s4-site`; dials on regions, never one component (0056, 0067, 0081).
- **Never hand-roll what Orion owns:** selection is `S4.util.multiselect`, the clipboard `S4.util.copy` (copy boxes,
  fields, lists and tables that copy are the copy pack, `S4.copy`; tables copy only by opt-in, 0099), more than ~50 rows `S4.table`, desktop actions `S4.commands`; nothing is drag- or gesture-only (0061, 0062, 0073, 0076, 0078).
- **Text grows, it is not cut:** `min-block-size`, never a fixed height on a control; no word split to fit a box; truncation only in the listed places; logical properties only (right-to-left mirrors) (0058, 0073).
- **Bundles and budgets:** lean apps link core plus only the packs they use, sites the site bundle; budgets in `scripts/budgets.mjs` are never raised to fit (the full bundle grows only by a new pack's own size, 0099); a public rename or removal needs a migration entry; `package.json` is the one version (0066, 0069, 0075, 0081).
- **A rule is only a rule once a known-bad page in `tests/fixtures` fails it** (`npm run test:checker`); never weaken a check to pass (0067).
- **The name is Orion, and Orion is its own language;** never put the `S4` prefix before the name, and never describe it as another system, outside records (`npm run check:words`); the `s4` prefix is a technical namespace (0071, 0103).
