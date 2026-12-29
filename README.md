# Orion

A design language for web apps and sites: one seed color drives the accent roles on a neutral base, Inter is the typeface, shapes are round and filled, motion is eight named springy patterns, and a clear, contrast-guaranteed **glass layer** covers only what floats. It is applied the same way every time by Claude, through the skill in [`/skill`](skill/), and by hand.

**Live site:** https://4rk0s4h4.github.io/Orion/ (demos, review labs and reference)

## What's in the repo

| Folder | What it holds | Source or generated |
|---|---|---|
| [`tokens/`](tokens/) | Design tokens. `src/*.tokens.json` (W3C Design Tokens format) is the single source of truth; `tokens.css` and `tokens.ts` are built from it. | JSON is source; CSS/TS generated |
| [`components/`](components/) | Reference implementations: one folder per component with its CSS and an HTML example, a small runtime (`orion.js`) for theming and motion, and React wrappers where they help. | Source |
| [`docs/`](docs/) | Philosophy, foundations, usage guidelines, do/don't examples and the decision log. | Source |
| [`skill/`](skill/) | The Claude skill (`skill/orion/`): `SKILL.md`, reference files loaded on demand, and the built assets an app copies in. | `SKILL.md` and references are source; `assets/` is generated |
| [`templates/`](templates/) | 24 starters: 17 app templates (dashboard, data table, list and detail, settings, sign-in, article, chat, tool, board, calendar, editor, gallery, checkout, onboarding, desktop app, workspace, assistant) and 7 site templates (landing, pricing, blog, docs, site, product, restaurant), also shipped in the skill. | Source |
| [`demo/`](demo/) | One showcase page that uses every component, built only from the skill and tokens. | Source |
| [`explore/`](explore/) | Review labs used to make design decisions (States and Shape, Motion, Transitions). Not part of the system. | Source |
| [`scripts/`](scripts/) | Build and check scripts (tokens → CSS/TS, bundle, skill references, contrast and glass checks). | Source |
| [`LICENSES/`](LICENSES/) | Third-party licences for bundled fonts, icons and libraries. | — |

The flow is one way: **tokens → components → skill assets → demo**. Change a value in `tokens/src`, run the build, and everything downstream picks it up. Generated files are committed so GitHub Pages can serve them, and are never edited by hand.

## Status

| | |
|---|---|
| Released | 2.3.0, 2026-12-23 ([changelog](CHANGELOG.md)) |
| Being built | 3.0.0 ([what is next](docs/NEXT.md)) |
| Where it is going | [the roadmap](docs/ROADMAP.md) |
| How it got here | [decisions](docs/decisions/README.md), [every phase and round](docs/history/phases.md) |

How it fits together, what apps can rely on and how to extend it: [`docs/framework.md`](docs/framework.md).

## Building

Node 20+, no dependencies (`npm test` needs Playwright, see [`tests/README.md`](tests/README.md)).

```sh
npm run build          # tokens -> tokens.css/ts/json, icons -> icons.js, components -> orion.css/orion.js + skill assets
npm run check          # every check:* side by side: token, contrast and glass-guarantee checks; fails if anything generated is stale (runs in CI)
npm run generate:color # regenerate the default color roles from the seed in tokens/src/color.tokens.json
```

## Credits

See [`LICENSES/`](LICENSES/) and [`NOTICE.md`](NOTICE.md).
