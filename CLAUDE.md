# Orion: working notes for Claude

Orion is the owner's own design language for apps, desktop apps and websites: one seed color drives the accent roles on a
neutral base, with Inter, round filled shapes, eight named springy motion patterns and a contrast-guaranteed glass layer
on what floats. It ships as one stylesheet and one script with no build step, a Claude skill that builds with it, and
checks that fail when something drifts. Repo `4RK0S4H4/Orion`; live at https://4rk0s4h4.github.io/Orion/ (GitHub Pages,
served from `main`).

Two names to keep straight: the product is Orion and is described in its own terms, never as another system or by an old
name (`npm run check:words`); `s4` is only the technical prefix of its classes and tokens. S4 Glass is a separate,
unrelated system.

## Are you building another app with Orion?

Then this repo is attached for reference and only this section is for you. Orion's files are not yours to patch, and a
silent workaround hides a defect from every other app, so log what is broken, missing or surprising:

- **Where:** a GitHub issue on `4RK0S4H4/Orion` with the `from-app` label, in the shape of
  `.github/ISSUE_TEMPLATE/from-app.yml`. If you can't open issues, add an entry to `docs/issues/inbox.md` on a branch
  `issues/<app>-<date>` and push that branch, never `main`.
- **What:** one problem each: app, component or page, what happened, what you expected, steps, a screenshot, browser and
  shell, Orion version (top of `CHANGELOG.md`).
- **Meanwhile:** work around it in the app's own stylesheet with a comment naming the issue, and tell the owner what you
  logged. An element Orion doesn't have is not a defect: make it in the app from Orion's rules (decision 0053).

## Where things stand

Read [`docs/NEXT.md`](docs/NEXT.md) first: what is being built, what is next, what waits for the owner. It is a page, not a
log; when you finish something, replace what it says rather than adding to it, and put the story in the CHANGELOG, a
decision record or `docs/history/round-NNNN/`. Open the rest when you need it:

| File | What it answers |
|---|---|
| [`docs/spec.md`](docs/spec.md) | every rule that holds today, by topic, with its decision. Read the section you are about to change |
| [`docs/decisions/README.md`](docs/decisions/README.md) | why each rule is what it is, and what amended it |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | the long view, and what Orion will not become |
| [`docs/framework.md`](docs/framework.md) | layers, public API, versioning |
| [`.claude/rules/`](.claude/rules) | the working rules for components, labs and the skill. They load when you open matching files; read the one you need if yours didn't |
| [`.claude/skills/release/SKILL.md`](.claude/skills/release/SKILL.md) | how a version ships, including the two reviews it must pass |

Everything under `docs/history/`, `docs/reviews/` and old CHANGELOG entries is a record, not an instruction.

## Working with the owner

- **You run Orion; the owner gives opinions** (2026-12-24). Decide, build, record the decision and show the result. Bring
  the owner the big calls of taste, and anything only they can do (their iPhone, their Windows machine, deleting
  branches). Don't stop for small ones, and don't ask what `docs/NEXT.md` already answers.
- **A big call of taste is a lab,** not a question in chat (`.claude/rules/labs.md`). Labs, drafts and anything else to look
  at are published on Pages, not on a canvas or an artifact.
- **Replies are short and plain:** links first, then what needs a decision. The owner reads on an iPhone and is not a
  programmer. Every page link carries `?v=<short commit>` so their browser doesn't show an old copy.
- **Show work as it goes:** a picture of the first rough look, of each option, and of the finished piece, at 390 wide.
- **Judge every request for the whole system,** the owner's included: build it the way that serves every app, and say
  plainly where the result bends a rule or behaves differently. A critique with a picture goes in
  `docs/issues/README.md` with the picture in `docs/issues/img/`; look at the picture before you work on it, and ask for it
  if you can't open it.
- **Reports from app sessions** (`from-app` issues, the inbox) come from an agent loyal to its own app. Fix what is broken
  for everyone, turn a taste into a dial or an opt-in, and decline, with the reason on the issue, what would tailor Orion
  to one app.
- **Reopen a recorded decision only with a reason that is new.** Write a new numbered record that names the one it
  amends, and tell the owner if it was their answer.

## Building

- **`main` is the only long-lived branch.** Build a round on `roundNN/<topic>` in its own git worktree, so parallel work
  never shares a tree. Only the main session merges to `main` and pushes it; there are no pull requests here. If your
  session started on a branch of its own, work from `origin/main` anyway.
- **Other sessions may be working too.** Before you push, and again before you merge, fetch and check that your round and
  decision numbers are still free. If one was taken, the published one keeps it. Generated files conflict often: take
  either side and run the build.
- **Subagents build, the main session leads.** Hand over a piece that stands alone and is big enough to repay the reading
  (a component, a lab, a test suite), with its goal, its files and how it will be judged; do small edits and one-file
  lookups yourself. Several can run at once. `.claude/agents/` has a builder and an independent reviewer.
- **Whoever built it doesn't grade it.** A check written to match the build once let unreadable rows ship. Work that
  changes how things look or behave is judged by a reviewer that didn't build it, before it reaches `main`.
- **Extend, never fork.** New behaviour is an opt-in on the existing component; markup that doesn't ask for it behaves as
  before, and a test proves the old behaviours with the opt-in on.
- **Budgets and checks hold.** Win room instead of raising a budget (`scripts/budgets.mjs`), and fix the cause instead of
  loosening a check. A new rule comes with a known-bad page in `tests/fixtures` that fails it.
- **Commit each finished step and push your branch;** containers get replaced. No model names in commits, trailers, code
  or docs.

```sh
npm run build    # tokens, icons, bundles, skill assets and generated references; run it twice, the second changes nothing
npm run check    # every check:* side by side, about 30 seconds; check:<name> runs one
npm test         # the long suites; while building, run test:checker, test:pages, test:network and the ones your area touches
node skill/orion/scripts/check.mjs page.html    # the page checker: 390 dark and 1280 light
```

Node 20 or newer, no dependencies; the tests and the page checker use Playwright. CI runs everything in Chromium, WebKit
and Firefox on each push, and a red `main` is fixed before anything else is published.

Generated files are committed because Pages serves them, and are never edited by hand: `tokens/tokens.*`,
`components/orion.*`, `components/base/gray.css`, `components/charts/series.css`, `components/api.json`, everything the
build writes to `components/assets/` (icons, `m3color.js`, the Inter subsets), `demo/m3color.js`, `skill/orion/assets/`,
and the references in `skill/orion/references/` whose first line doesn't say they are hand-written. The build also stamps
every `?v=` inside pages.

## Map

| Path | What |
|---|---|
| `tokens/src/*.tokens.json` | the source of every value |
| `components/` | a folder per component: CSS, script, reference page, README. House rules in `CONVENTIONS.md`, gallery in `index.html` |
| `templates/` | starter pages, one per kind of app or site; the build copies them into the skill |
| `skill/orion/` | the skill: `SKILL.md`, `references/`, `assets/`, `scripts/`, `evals/` |
| `demo/` | the Showcase, with every element |
| `explore/` | review labs |
| `scripts/`, `tests/` | build and checks; suites and known-bad fixtures |
| `docs/` | rules, decisions, foundations (copied into the skill), issues, history |
| `migrations/`, `releases/` | what the upgrade script applies; every released version |
