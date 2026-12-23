# Round 138: the skill's scripts in a sandbox with no browser (GitHub #40, item 4)

Five fresh sessions built apps with only the packaged skill (a habit tracker, a salon booking flow, a bookshop site, a
backup tool's settings window, a team chat). Every one hit the same wall in the scripts; this round fixes the scripts.
Templates and docs (round 139), components (round 140) and the eval builds (round 141) are other rounds.

## What changed
- `skill/orion/scripts/check.mjs`: split into a static pass (every page, first, always printed) and a browser pass. The
  browser is looked for only after the static pass. `--static`; one line when no browser runs; exit 3 for "the static half
  is clean, the browser checks did not run" (decision 0131).
- `skill/orion/scripts/markup.mjs` (new): unknown `s4-` classes and icon names read from the markup, for a run with no
  browser pass. It reads the stylesheets the page links and inlines (following `@import`) and every script it loads, as the
  browser's `knownClasses` does, skips `<template>`, `<pre>`, `<code>`, `<iframe>` and `data-s4-skip`, and runs only once
  Orion's own stylesheet was read. Icons: the page's icon file and `icons-solar.js` beside it.
- `scripts/packs.mjs` (copied into the skill by the build): comments stripped (`stripComments`: strings, template literals
  and regular expressions kept), scoped attributes (`packs.json` `scoped`, from `PACK_SCOPED` in `scripts/build.mjs`), the
  date field (`MARKUP`), `data-icons` out of the set-switch test, documented order, and a website's answer from
  `sites.md` (`siteGaps`: classes the full bundle defines and the site bundle does not, and `S4.*` names the site runtime
  lacks).
- `skill/orion/scripts/upgrade.mjs`: seed as written (hex or named), from pages, the app's own scripts or the brand
  header; bundle per page; overrides with no issue number; the checker's exit 3 reported as a static-only run.
- `skill/orion/scripts/lessons.mjs`: the invented-token message names `references/tokens.md`.
- Templates `calendar.html` and `onboarding.html` dropped the data pack: they linked it only because their own day buttons
  carry `data-today`, which the build now (rightly) no longer counts. The lean test compares them with the full bundle.

## Proof
- `npm run test:static` (new, node only): the five fixtures, the no-browser line and exit codes, 18 `packs.mjs` cases,
  6 `upgrade.mjs` cases. Locally (no browser, and with Playwright's module but no Chromium) all pass.
- CI: `tokens` runs it with no Playwright; `checker-no-browser` runs it in a `node:22-slim` container with Playwright 1.63
  installed without browsers and `PLAYWRIGHT_BROWSERS_PATH` empty (the runner itself has a system Chrome the checker would
  find, hence the container); `site-checker` runs it with a browser (the browser pass must run instead).
- `tests/checker.mjs`: `bad-lean-date` and `bad-site-gap` fail with the browser pass; `ok-lean-reading` and `ok-lean-packs`
  show no lean message.
- The five builders' apps: `check.mjs --static` reports 0 errors on all ten pages (they had already worked round the
  false positives).

## Not changed, for other rounds or the owner
- `sites.md` says a site loads the site bundle, or the full bundle for an app part. The page checker (and `packs.mjs`'s
  lean branch) also accept a `body.s4-site` page on the lean core plus `sitekit` and other packs, which the bookshop builder
  used because it is lighter. Whether that is a supported way to build a site is a docs and owner question (round 139).
- The checker's Title Case word lists disagree with each other (`small` has "so" and "yet", `SMALL` does not) and with
  `writing.md`; its particle list lacks "catch" ("Catch Up"). The CSS lint treats only `white` and `black` as named
  colors (`color: red` passes). Left as they are: each is a checker rule change of its own.
