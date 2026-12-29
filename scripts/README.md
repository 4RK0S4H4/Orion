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
| `modules.mjs` | The ES modules (`orion*.mjs`, `icons-*.mjs`), made from the finished `.min.js` files by the build; `node modules.mjs <folder>` makes them beside an app's own copy (decision 0151; the skill carries it) |
| `rename-tokens.mjs` | One token prefix (decision 0151, not done): measures what `--s4-*` for all and aliases cost; `--write` renames the tree and adds the migration entries, `--compat` prints the aliases as a stylesheet. Then `npm run build` twice and `npm run check`. Can be run again after a merge |
| `language.mjs` | Reads the component scripts for the words they ask for (`W('…')`, the `/* words */` mark) and for words that are not asked for; writes the list of words and the tests' made-up language for `build.mjs`; holds the rules a language file keeps (decision 0150) | Done |
| `check-language.mjs` | `npm run check:language`: no string reaches a person without being asked for, and every `components/words/<lang>.js` is complete (each word, plural form and placeholder). `--list` prints the words. Fails its own known-bad script and files first | Done |
