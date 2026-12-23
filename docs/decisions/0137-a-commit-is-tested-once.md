# 0137: A commit is tested once, and a held motion is drawn where it is held (2026-12-23)

**Status:** the owner's yes in chat, 2026-12-23 ("Do both fixes"), after asking whether Orion overuses GitHub Actions. Built in
round 145. Amends the rule of round 0084 that a push to `main` always runs everything; refines
[0119](0119-tests-wait-on-the-page.md) (steady tests).

## Why
From 2026-12-19 to 12-23 CI used about 21,700 machine minutes. 19% re-ran a commit on `main` that was already green on its
branch. 21 of 54 such commits (since 2026-12-13) then failed on `main` with the same code: random failures.

## Rules
1. **A commit that already passed everything is not tested again on `main`.** The `plan` job of `check.yml` looks for a green
   push run of the same commit in which all 12 suite shards passed. Found: the quick path (`npm run check`, the checker
   without a browser, the lab answers). Not found, a quick path's green run, or GitHub not answering: everything runs.
   A merge commit is a new commit, so it runs everything.
2. **A held motion is drawn where it is held.** After a freeze the mid-motion check puts each animation a hair (16ms at most)
   to the side, lets it be drawn, then puts it at the time asked. Before, the picture could keep a later moment than the page
   reported, and a motion that was right was called a snap. What counts as a snap has not changed.
3. **A copy box's value keeps its breaks whenever it is written**, not only when it was there from the start: a generated ID, a
   new value while it fades in, and text an app writes later all wrap between their parts (0099's own rule).

## Proof
- Rule 1, against the real history: 27 of the last 38 `main` runs would have taken the quick path.
- Rule 2: numbers in `docs/history/round-0145/ci.md`; every known-bad motion page still fails (`test:checker`).
  `tests/stress.mjs` has the pages (`fab`, `menu`) and `--jank=200`, a stutter between the press and the freeze.
- Rule 3: `test:copy` 2d, at four widths, mid-fade and after; it fails on 2.3.0.
