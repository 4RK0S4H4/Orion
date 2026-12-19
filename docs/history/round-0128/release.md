# Round 128: Orion 2.2.0 released (2026-12-19, branch `round128/release`)

What was done, in order, the way 2.1.0 was cut:

1. The CHANGELOG's Unreleased section became `## [2.2.0] - 2026-12-19`: one summary line (rounds 116 to 127, GitHub #18
   to #33, decisions 0115 to 0124), an "Upgrading from 2.1.0" note (the extras pack and the removed token), then every
   item kept and grouped as Added, Changed, Fixed and Removed. "One selection language" moved from Added to Changed
   (it changes how existing rows look); "issue 24" and "issue #NN" now read "GitHub #NN".
2. `migrations/2.2.0.json`: a judgment item `2.2.0-selection-language` (decision 0124) that finds app CSS painting its own
   selected rows with the accent or `secondary-container`; `fixed_github` adds #24 and #32 (an app's "Orion issue #24"
   or "#32" workaround is now flagged as maybe unnecessary). #21 stays out on purpose (round 116 built it only in part);
   #23 was declined. The summary names the selection change. `date` stays null, as in 2.0.2 and 2.1.0.
3. A doc mismatch found in a browser: `components/button/button.html` ("Shape and Toggle") said toggle buttons "turn
   square when selected", and the icon button's page, README, CSS comments and the generated skill reference said a
   selected toggle "swaps shape (round to square, square to round)". The code keeps a selected toggle's shape (decision
   0023; round 127 fixed the radius cycle): round stays round, `data-shape="square"` stays square-ish, and both square
   off only while held. All of these now say what the code does. No CSS rule changed (comments only).
4. `npm run build`, `node scripts/release.mjs --date 2026-12-19` (`releases/2.2.0/`, 40 files with `api.json`), then
   `npm run build` twice (the second changed nothing), `npm run check` (15 of 15).
5. NEXT.md: the plan section is now a record that the plan is done, a Now section for 2.2.0 and the owner's open
   questions; PLAN.md: maintenance is the current stage; README: phase row 40.
6. The skill re-packaged and validated.

Tags and GitHub releases: none exist on the repo for any earlier version (`git ls-remote --tags origin` is empty, the
releases API lists none) and decision 0075 says nothing depends on tags, so 2.2.0 follows that practice: the release is
the pinned `releases/2.2.0/` folder and the dated CHANGELOG.

CI on the first push: `test:upgrade` failed one proof, "dropping its 2.2.0 entry fails check-api". With `releases/2.2.0/`
cut, `check-api`'s default base is the newest release (2.2.0), which no longer has the token, so dropping the entry
passed. The proof now pins its base to `releases/2.1.0/api.json`, as the 1.2.0 cut did for its proofs (same rule, same
known-bad case; checked locally: without the entry exit 1 naming the token, with it exit 0).
