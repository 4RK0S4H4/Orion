# Where Orion stands

One page: what is true today. Replace what it says as things change; the story goes in the CHANGELOG, a decision record or
`history/`. (`npm run check:docs` holds it to a page.)

**Released:** 2.3.0 (2026-12-23). **On `main`, unreleased:** round 145 (steadier CI, copy box values keep their breaks),
round 146 (these project files, the review) and round 151 (the last click wins, small faults) and
round 148 (the engine and its teardown, 0138), round 150 (charts, 0140), round 153 (the look, 0143) and
round 152 (the checker, 0144). **Being built:** 3.0.0.

## 3.0.0

The owner asked for it on 2026-12-24: a full, unbiased review of the design language and the skill, every open issue
fixed, and whatever would make Orion the best base for any app, any desktop app and any website, whether used as it comes
or pushed into something unique. The session leading it decides; the owner gives opinions.

The plan, its promises and the state of every round: [`plans/3.0.md`](plans/3.0.md). Now: 159 (the skill,
on `round159/skill`, waits for an independent review) and 161 (how menus close, issue 226: the lab on `round161/motion-lab`
waits for the owner's picks). Then 160: the two gates and the release. Sites (0148), languages (0150), frameworks (0151),
the assistant (0149), the workspace (0147), content first (0145) and the working table (0146) are done.

## Open issues

GitHub [#39](https://github.com/4RK0S4H4/Orion/issues/39) (only its question on standalone toggles is left) and
[#41 to #57](https://github.com/4RK0S4H4/Orion/issues), all reported by a real desktop app. They are part of 3.0.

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
