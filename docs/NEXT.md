# Where Orion stands

One page: what is true today. Replace what it says as things change; the story goes in the CHANGELOG, a decision record or
`history/`. (`npm run check:docs` holds it to a page.)

**Released:** 2.3.0 (2026-12-23). **On `main`, unreleased:** all of 3.0.0, rounds 145 to 161, published on 2026-12-31.
**Being built:** round 162, what the last review found.

## 3.0.0

The owner asked for it on 2026-12-24: a full, unbiased review of the design language and the skill, every open issue
fixed, and whatever would make Orion the best base for any app, any desktop app and any website, whether used as it comes
or pushed into something unique. The session leading it decides; the owner gives opinions.

The plan, its promises and the state of every round: [`plans/3.0.md`](plans/3.0.md). The independent review of the whole is
done; its answer was "release after fixes". Round 162 is those fixes, on two branches: `round162/tables` (tables, filters, the palette) and
`round162/rest` (the release script, upgrades, the workspace, stats, the skill, the checker, `test:use`). Then, in this order:

1. Both branches on `main`, all checks and CI green.
2. The owner's own check on a phone ([`device-check.md`](device-check.md)).
3. The release ("Releases" in [`framework.md`](framework.md)), which closes the issues below.

## Open issues

GitHub [#39 and #41 to #60](https://github.com/4RK0S4H4/Orion/issues), nearly all from one real desktop app. Each is fixed or answered in
3.0.0 (`fixed_github` in `migrations/3.0.0.json`) and stays open until the release.

## Small questions left from 2.x

The 3.0 plan settles these; the owner doesn't have to.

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
