# 0103: Orion is its own design language (2026-12-15)

**Status:** the owner's call, 2026-12-15. Amends 0071 (the name) and the identity lines of 0001, 0020 and 0043. Built in round 0100.

The owner, verbatim: "let's work on updating the internal and external branding of this design language and for the skill as well. I'm still seeing references to the old name S4 Orion, and references to material 3 expressive. I want this to be its own thing." (Earlier the same day: the direction "leave Material 3 Expressive behind and make Orion its own thing", explore/direction.html.)

## What changed
- **Identity:** Orion presents itself as a design language of its own: one seed color drives the accent roles on a neutral base, Inter is the typeface, shapes are round and filled, motion is eight named springy patterns, and a clear, contrast-guaranteed glass layer covers only what floats. It is no longer described as "Material 3 Expressive plus ...", as built on, the same as or a successor to another system, or as "formerly S4 Orion".
- **Where:** the README, the hub (`index.html`, its meta description), `package.json`, `CLAUDE.md`, the spec, philosophy, foundations and roadmap, the component READMEs, reference pages and source comments, the token descriptions and the tokens page, the skill (`SKILL.md`, its description, the references built from the docs, the evals) and the generated files that copy them.
- **The skill description** names Orion and "my design system" as triggers. The triggers for Material, Material You, M3, M3E and "a Google/Android look" are gone. One legacy clause stays so apps made earlier still upgrade: an app that already uses Orion or the older S4 Orion or S4 Material skills, or "update to latest Orion". It is the only place the old names stand outside records.
- **Credit, not identity:** the color math is Google's open-source Material Color Utilities, vendored as `m3color` and credited in `NOTICE.md`, the licenses folder and the bundle banners. That stays, as a factual credit.
- **The guard:** `npm run check:words` fails "S4 Orion", "Material 3", "M3 Expressive", "M3E", "Material You", "Material Design", "a Google/Android look" and "formerly ... S4" outside decisions, history, issue log, reviews, releases, migrations, CHANGELOG entries of 1.2.0 and older, the review labs in `explore/` (dated records of how the language was chosen; only the old name is banned there) and the skill description's one legacy clause (matched as an exact phrase). It tests itself on known-bad phrases every run.

## What did not change, on purpose
The technical namespaces stay: the `s4` prefix, `S4.*`, the `--md-sys-*` token names (a historical namespace, now said so in `docs/framework.md` and `tokens/README.md`), the `m3color` file names and `M3Color` in scripts. Renaming any of them is a breaking public change that needs a migration under 0075, and a name is not worth breaking every app. The skill id stays `orion`. S4 Glass, S4 Flat and S4 Material (the older skill) are other systems or older skills and keep their names.

## For work in flight
Rounds 0095 (`round95/feel-rules`) and 0097 (`round97/glass-family-figures`) and every later round follow this decision: when they merge, rebuild, run `npm run check:words`, and reword any line it fails. New docs, comments, labs' visible text and skill text describe Orion in its own words.

## Rules bullet (for CLAUDE.md)
- Decision 0103 (its own language): Orion is a design language of its own; never describe it as, or by comparison to, another system, or as "formerly S4 Orion", outside records (`npm run check:words`). The Material Color Utilities credit and the `--md-sys-*`/`m3color` names are technical facts and stay.
