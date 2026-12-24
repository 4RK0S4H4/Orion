---
name: release
description: Ships a new version of Orion. Covers the two reviews a version must pass, cutting it, publishing it and proving it. Use when a version is ready to go out or the owner asks for a release.
---

# Releasing Orion

A version reaches every app the owner has, so it ships only after someone who didn't build it has looked at it. Both gates
were agreed with the owner on 2026-12-24.

## 1. The two gates

**An independent review.** Start a new `reviewer` agent (or a fresh session) that built none of the work. Give it the range since the
last release (`git log <last release commit>..main`), the CHANGELOG's Unreleased section and a scratch folder, and nothing
about what you think of the work. Fix every blocker and major finding, then have a reviewer check the fixes. Save the report as
`docs/history/round-NNNN/release-review.md`. If the version touches the skill, one fresh session also builds a small
app from the packaged skill alone.

**The owner's phone check,** when anything people see or touch has changed. Publish to `main` first, then send at most five
links, each with one line on what to look at. Wait for the answer. A version with nothing visible skips this and says so.

Neither gate is skipped for a deadline. If the owner needs something urgently, ship a smaller version that passes.

## 2. Cut it

Work on `main`, clean, with CI green on its last commit.

1. Pick the number: a patch brings things back in line with the rules; a minor adds, or removes a name the upgrade
   script migrates by itself; a major asks apps to change by hand or changes how existing apps look (decision 0136).
2. CHANGELOG: turn `## [Unreleased]` into `## [x.y.z] - <date>`, open with what the version brings in plain words and add
   "Upgrading from". Leave an empty Unreleased section above it.
3. `package.json`: the version. It is the only place the number is written by hand.
4. `migrations/x.y.z.json`: every rename and removal, and a judgment item for what needs eyes (`"major": true` on a major).
5. `npm run build`, then `node scripts/release.mjs --date <date>`, then `npm run build` twice. The second changes nothing.
6. Package the skill (`.claude/rules/skill.md` has the command).
7. `npm run check`, `npm run test:upgrade`, `npm run test:network`, `npm run test:builds`.
8. Commit, push `main`, and wait for every CI job, Firefox included. A red run is fixed before anyone is told.

There are no git tags: `releases/<version>/` is the release (decision 0075).

## 3. After

- Open the hub, the Showcase and one template on Pages and check that they load the new version.
- Send the owner `skill/dist/orion.skill` with a short note: what is new, what will look different in their apps, and that
  "update to latest Orion" upgrades an app.
- Close the issues it fixed, each with the version. Update `docs/NEXT.md`, and "Released" in `README.md`.
