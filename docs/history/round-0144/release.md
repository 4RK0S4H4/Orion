# Round 144: the owner's two answers, and Orion 2.3.0 released (2026-12-23, branch `round144/release-2.3.0`)

The owner answered in chat on 2026-12-23 the two questions 2.3.0 waited on. Decision 0136 records both.

## 1. Versioning: removals that upgrade.mjs migrates may ship in a minor (#40 item 3)

- Policy written in `docs/framework.md` (Versioning: Minor, Major, and the migrations list), `docs/upgrading.md` (copied to
  the skill as `references/upgrading.md`), `docs/spec.md` §16 and the CHANGELOG header. No other place in the skill states
  the policy (SKILL.md and the hand-written references were searched).
- Checked the removals since the last major: 2.1.0 (four motion names, renames applied by `upgrade.mjs`, `test:upgrade` 1b)
  and 2.2.0's extras pack (linked by `upgrade.mjs`, `test:upgrade` 6) fit. 2.2.0's removed token
  `--s4-motion-pattern-unfold-start-scale` had a migration entry, but removal entries were only listed, never applied.
  `upgrade.mjs` now writes a removed token's `"value"` in place of each `var(--name)` (with or without a fallback; in CSS,
  in tags' `style=""` and in scripts); a declaration stays listed. 2.2.0's entry gives `"value": "0"` (its 2.1.0 value);
  its summary says so. `test:upgrade` 5 proves it: `scale: var(--…)` → `scale: 0`, `calc(var(--…, 1) * 4px)` →
  `calc(0 * 4px)`, the `:root` declaration listed at `app.css:6`. The synthetic 3.0.0 removal (test 2, no `value`) is
  unchanged and still listed.
- 2.3.0 itself removes nothing: `check:api` against 2.2.1, 1803 names present (1823 in 2.3.0).

## 2. Dark Mono gray: #a6a6a6

`tokens/src/status.tokens.json`: `current` in dark and dark high contrast #a1a1a1 → #a6a6a6 (0.651). Light stays #535353;
the words (`on-current`) are unchanged. The warm and cool gray dials (`gray.css`) are rebuilt from it.

| dark (dark high contrast) | #a1a1a1 | #a6a6a6 |
|---|---|---|
| words on it | 7.47 (8.13) | 7.93 (8.63) |
| from the page | 7.47 (7.19) | 7.93 (7.63) |
| from a pane | 6.87 (6.38) | 7.29 (6.77) |
| from the bar | 6.45 (5.11) | 6.85 (5.42) |
| from a pick | 2.21 (1.99) | 2.08 (1.88) |
| from the filled button | 2.58 (2.58) | 2.43 (2.43) |
| from the bar's glass over white | 2.84 | 3.02 |
| from the bar's glass over black | 6.94 | 7.36 |

(High contrast's glass is solid, so the bar's row applies there.) `check:accent` used to print the glass numbers; it now
fails under 3:1 from the glass over white or black in light and dark, with #a1a1a1 as the known-bad (checked: with the old
token it fails "dark monochrome: where you are is 2.84:1 from the nav bar's glass over white"). Spec, decision 0130 (amended
status), the decisions index and the CHANGELOG entry carry the new numbers; the skill's `tokens.md` is generated from the
token's description.

## 3. The release

Done the way 2.2.0 (round 128) and 2.2.1 (round 129) were:

1. CHANGELOG: `## [Unreleased]` → `## [2.3.0] - 2026-12-23`, with a summary (speed, the browser's own parts, Mono's mid
   gray, the checker without a browser, fresh-build fixes) and "Upgrading from 2.2.1"; the two `### Fixed` lists merged;
   sections Added, Changed, Fixed, Checks, Docs. Two stale lines corrected: the Selection in Mono entry gives today's dark
   gray and numbers, and the restyle entry no longer names `data-s4-navbar` (round 136 replaced it with a `:has()` rule).
2. `migrations/2.3.0.json`: no renames or removals; judgment items `2.3.0-browser-parts` (0134) and `2.3.0-mono-current`
   (0130); `fixed_github` [34, 38].
3. `package.json` 2.3.0; the eval builds' `<meta name="orion">`, `orion.json` and the tracker's `sw.js` version.
4. `npm run build`, `node scripts/release.mjs --date 2026-12-23` (`releases/2.3.0/`, 42 files with `api.json`; latest
   2.3.0), then `npm run build` twice (the last changed nothing), `npm run check` (16 of 16).
5. NEXT.md, PLAN.md, README (phase row 42).
6. The skill re-packaged and validated; a copy for the owner in the project files as `orion/orion-2.3.0.skill`.

No git tag or GitHub release (decision 0075). Issues #41 to #48 were not touched.
