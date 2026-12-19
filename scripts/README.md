# Scripts

Build and check tooling. No dependencies beyond Node 20+ for the build; the checks use Playwright.

| Script | What it does | Arrives in |
|---|---|---|
| `build-tokens.mjs` | Reads `tokens/src/*.tokens.json`, validates types, aliases and WCAG contrast, writes `tokens/tokens.css`, `tokens.ts`, `tokens.json`. `--check` fails on stale output | Done |
| `generate-color.mjs` | Regenerates the default color roles (four modes) from the seed in `color.tokens.json` | Done |
| `build.mjs` | Bundles tokens + components into `components/orion.css` and copies assets into `skill/orion/assets/` | Phase 4 |
| `check-all.mjs` | `npm run check`: every `check:*` script of `package.json` side by side (a pool as wide as the machine, slow ones first), each one's output under its name, a summary, exit 1 naming each failure. `node scripts/check-all.mjs accent charts` runs only those (round 126) | Done |
| `color-memo.mjs` | For the contrast sweeps (`check:accent`, `check:glass`, `check:charts`): the color engine with each scheme and palette worked out once, and worked out on worker threads first; the same answers, so the same output byte for byte (round 126) | Done |
| `check.mjs` | Loads a page in a phone and a desktop viewport, both themes, and reports contrast over glass, overflow, missing icons and console errors | Phase 4 |
