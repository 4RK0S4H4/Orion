# 0136: Removals that migrate ship in a minor; a lighter dark gray for where you are (2026-12-23)

**Status:** the owner's answers in chat, 2026-12-23, to the two open questions that 2.3.0 waited on (GitHub #40 item 3,
and the dark Mono gray of [0130](0130-selection-in-mono.md)). Built and released in round 144 (Orion 2.3.0). Amends
[0075](0075-versions-migrations-and-upgrades.md)'s versioning policy and 0130's dark value.

## 1. The versioning policy: a removal that upgrade.mjs migrates may ship in a minor

**The question** (#40.3): 0075 and `docs/framework.md` said a rename or removal of anything public is a major, with the old
name an alias for one minor first. In practice 1.3.0 and 2.1.0 removed old motion names in a minor, and 2.2.0 removed a
legacy token and moved six components to the extras pack, because `upgrade.mjs` moved apps over. The policy and the
practice disagreed.

**The owner's answer: yes.** The policy now reads (`docs/framework.md`, Versioning):

> A minor may also remove or move a public name **when `upgrade.mjs` migrates apps over automatically**: a rename, a name
> that moves to a pack (the pack is linked), or a removed token whose old value the upgrade writes in its place. Its
> migration entry is mechanical, and `npm run test:upgrade` proves it on an app written against the version before.
>
> A removal or rename that `upgrade.mjs` cannot migrate (the app has to be changed by hand) is a major. Such a name is
> deprecated first: it keeps working as an alias for at least one minor version, listed under "Deprecated" and in that
> version's migration file, and goes only in the next major.

The same words, shorter, are in `docs/upgrading.md` (the skill's `references/upgrading.md`), the spec (§16) and the
CHANGELOG's header. `check:api` is unchanged: it still fails any public name gone without a migration entry.

**Earlier removals against the rule:**
- **2.1.0** removed `S4.transition.follow`, `pop`, `rise` and `tip`: four renames to `S4.transition.emerge` in
  `migrations/2.1.0.json`, applied by `upgrade.mjs`, proven by `test:upgrade` (1b: the upgraded app runs every transition;
  today's files without the upgrade throw). Fits.
- **2.2.0** moved the ring, milestones, slider, accordion, toolbar and reward to the extras pack: `upgrade.mjs` links the
  pack on every lean page whose markup or own scripts use one, proven by `test:upgrade` (6). Fits.
- **2.2.0** removed `--s4-motion-pattern-unfold-start-scale` (Legacy, read by nothing in Orion). It had a migration entry,
  but a removal entry was only listed ("never applied"), so an app had to delete it by hand: by the new rule, that would
  not have fit. **Added in this round:** a removal entry for a token may give the value it held, `"value"`, and
  `upgrade.mjs` writes that value in place of each `var(--name)` (with or without a fallback) in the app's CSS, tags and
  scripts; a declaration of the token stays listed, to delete by hand (it does nothing). The token's 2.2.0 entry now gives
  `"value": "0"` (its value in 2.1.0). `test:upgrade` (5) proves it: `scale: var(--…)` becomes `scale: 0`, a
  `calc(var(--…, 1) * 4px)` becomes `calc(0 * 4px)`, the declaration is listed at its line. With that, the removal fits.
- **2.3.0** removes nothing public (`check:api` against 2.2.1: all 1803 names present).

## 2. The dark Mono gray: #a6a6a6

**The question:** 0130 gave where you are in Mono #a1a1a1 in dark (the lab's 66%). Over a pure white picture seen through the
nav bar's glass (75% `surface-container`), it stood 2.84:1 from the glass: the one place it fell under 3:1 from what is
around it.

**The owner's answer: yes, #a6a6a6** in dark and dark high contrast (light stays #535353). `--s4-color-on-current` is unchanged
(#0e0e0e in dark, #000000 in dark high contrast). Changed in `tokens/src/status.tokens.json`; everything else is built.

| | light | dark (was #a1a1a1) | high contrast | dark high contrast (was) |
|---|---|---|---|---|
| words and icons on it | 7.69 | **7.93** (7.47) | 7.69 | **8.63** (8.13) |
| from the page (`surface`) | 7.69 | **7.93** (7.47) | 7.31 | **7.63** (7.19) |
| from a pane (`surface-container-low`) | 7.06 | **7.29** (6.87) | 6.81 | **6.77** (6.38) |
| from the bar (`surface-container`) | 6.69 | **6.85** (6.45) | 5.94 | **5.42** (5.11) |
| from a pick (`inverse-surface`) | 1.77 | **2.08** (2.21) | 1.72 | **1.88** (1.99) |
| from the filled button (`primary`) | 2.73 | **2.43** (2.58) | 2.73 | **2.43** (2.58) |
| from the bar's glass over white | 6.93 | **3.02** (2.84) | solid bar | solid bar |
| from the bar's glass over black | 3.67 | **7.36** (6.94) | solid bar | solid bar |

In high contrast the glass is solid (tint 1), so the bar's row applies. Every floor holds: 3:1 from every surface, words 7:1,
1.5:1 from a pick and the filled button, and now 3:1 from the bar's glass over any backdrop in light and dark.

**Held by** `check:accent`: it now fails where you are under 3:1 from the nav bar's glass over a pure white or a pure black
backdrop in light and dark (it only printed these before), and round 137's #a1a1a1 is the known-bad that must fail (2.84:1).
`check:tokens` keeps its pairs (146 per mode pass).
