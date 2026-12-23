# 0131: The checker without a browser (2026-12-23)

**Status:** active, round 138 (GitHub #40, item 4). Extends [0067](0067-dial-values-header-keys-and-proofs.md) (a rule is a rule once a
known-bad page fails it) and [0069](0069-lean-app-bundle-and-focus-landing.md) (the lean bundle) to the sandboxes app sessions build in. Changes
how the skill's scripts behave; no rule about how an app looks changes.

## The problem
Five fresh sessions built apps with only the packaged skill (their logs: GitHub #40, item 4). None had a Chromium. The page
checker launched one before it looked at any page, so all five got Playwright's stack trace (with its "npx playwright
install" box) and zero findings, though a third of what it checks reads only the page's files. Each wrote a throwaway
static harness. They also found `packs.mjs` wrong both ways: `data-icons` on a week or a switch read as "switches icon
sets" (and the checker made it an error), an app's own `data-today` demanded the data pack, a class named in a comment
counted, a date field's pack was called unused, and the links printed alphabetically (charts before data). `upgrade.mjs
--init` recorded `seed: 'mono'` as `null`, a website as `"lean"`, and read "LOG.md item 14" as issue 14.

## Decision
- **The static half runs first and is always reported.** For every page, before any browser: the app CSS lint, invented
  tokens, fonts, the lean packs and icon file, the direct clipboard call. When no browser pass runs, unknown `s4-` classes
  and icon names are read from the markup (`markup.mjs`: a subset of what the browser pass finds, never more).
- **`--static`** runs only that half. With no Playwright, or no Chromium it can start, the checker prints the static
  results, then one line: why, which browser checks were skipped, and what they need (`--chromium=<path>` or `S4_CHROMIUM`
  for an installed one, or a machine that has one). It suggests no download.
- **Exit codes:** 0 no errors; 1 errors (static or browser); 2 usage; **3** the static half clean but the browser checks
  did not run, so a script never mistakes half a check for a pass. `--static` asked for half, so it exits 0 when clean.
- **What `packs.mjs` counts:** nothing in a comment; a component's own attribute only with that component
  (`packs.json` `scoped`); `<input type="date">` in a text field needs `inputs`; `data-icons` is not a set switch. Packs
  print in `packs.json`'s order (setup.md's). A website not on the lean core gets `sites.md`'s answer (the site bundle, or
  the full bundle for a part the site bundle lacks).
- **What `upgrade.mjs --init` records:** the seed as written (hex or named accent; from a page, the app's own scripts, or
  the brand file), the bundle per page (`mixed` with `byPage`), and a workaround not filed yet as `/* Orion issue: … */`
  or an override with no `issue`: listed as not filed, never matched to an issue by a number in a note.

## Proof
`npm run test:static` (node only): `bad-static.html` fails with all six static messages with no browser; `ok-lean-reading`
and `ok-lean-packs` pass; the no-browser line, exit 1 and exit 3; every `packs.mjs` and `upgrade.mjs` case above. CI runs
it in the `tokens` job (no Playwright), in `checker-no-browser` (a container with Playwright and no Chromium), and with a
browser in `site-checker`. `tests/checker.mjs` adds `bad-lean-date` and `bad-site-gap` and the two known-good pages with
the browser pass. The templates `calendar.html` and `onboarding.html` linked the data pack only for their own
`data-today`; they no longer do.
