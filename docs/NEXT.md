# Where Orion stands

One page: what is true today. Replace what it says as things change; the story goes in the CHANGELOG, a decision record or
`history/`. (`npm run check:docs` holds it to a page.)

**Released:** 2.3.0 (2026-12-23). **On `main`, unreleased:** round 145 (steadier CI, copy box values keep their breaks) and
round 146 (these project files). **Being built:** 3.0.0.

## 3.0.0

The owner asked for it on 2026-12-24: a full, unbiased review of the design language and the skill, every open issue
fixed, and whatever would make Orion the best base for any app, any desktop app and any website, whether used as it comes
or pushed into something unique. The session leading it decides; the owner gives opinions.

| Step | State |
|---|---|
| 1. Project files made shorter and clearer, with the two release gates | done, round 146 |
| 2. Review: three independent reviewers (look, engineering, coverage) and three fresh builds from the skill alone | running |
| 3. The 3.0 plan, from the findings and the open issues, written here | next |
| 4. Build it in rounds; labs for the big calls of taste | |
| 5. The two gates, then release (`.claude/skills/release/SKILL.md`) | |

## Open issues

GitHub [#39](https://github.com/4RK0S4H4/Orion/issues/39) (only its question on standalone toggles is left) and
[#41 to #50](https://github.com/4RK0S4H4/Orion/issues), all reported by a real desktop app. They are part of 3.0.

## Small questions left from 2.x

The 3.0 plan settles these; the owner doesn't have to.

- Standalone toggles in Mono: keep the inverted fill, or something quieter (#39).
- The landing page shows two filled Pre-Order buttons on its first screen at 1280.
- A site page that needs one app component mixes three bundles; a lighter way would be core plus the site pack.
- A third pane under 1600 wide, for example a reply thread at 1280, as an opt-in.
- Icons for drive, battery and network, once the icon file has room.
- The picked day in a month is the inverted neutral. Does it look right?
- `content-visibility` for long pages, `theme-color` for the phone's status bar, bare lists in three templates.

## Waiting for the owner

- Install the newest skill file (`skill/dist/orion.skill`); the installed copy is older (it says 78 components).
- Leftover branches only the owner can delete on GitHub: `round115/ci-diag` and `round142/probe` to `probe5`. Harmless.

## Known limits

Firefox and WebKit run only in CI. The iPhone, screen readers on real devices, and Electron and Tauri windows can be checked
only by the owner ([`device-check.md`](device-check.md)).
