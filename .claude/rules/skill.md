---
paths:
  - "skill/**"
  - "docs/foundations/**"
---

# Changing the skill

The skill is how Orion reaches an app. Its reader is a capable session that has never seen Orion, so write what only Orion
knows (names, rules and their reasons, where things are) and leave out what any good builder knows.

- `SKILL.md` is the path and the rules that matter most, about 180 lines at most (decisions 0117, 0152). A new rule goes in its
  reference, and every reference has one row in the index of `SKILL.md`, saying when to open it. References don't send the
  reader on to further references for something they need.
- Say each thing once, plainly, with its reason. No capitals for emphasis, no history of how a rule came about, no
  "now" or "no longer": the reader never saw the version before.
- `references/markup.md` is generated from the `<!-- sheet … -->` at the end of each component's README: change a component's markup, change its sheet.
- Most references are generated (from `docs/foundations`, the component READMEs and the tokens); the hand-written ones say
  so on their first line. Edit the source, then build.
- What the build can know (counts, names, what a file weighs) the build writes. A script the skill names must run with only the skill there (`test:static`).
- Test wording by using it. Give a fresh session only the packaged skill and a real job, and fix what it stumbled on.
  `skill/orion/evals/` keeps the prompts and the builds, `npm run test:builds` checks them.
- After any change, build, then package it, or the download keeps the old text:

```sh
PK=$(find / -name package_skill.py -path '*skill-creator*' 2>/dev/null | head -1); cd "$(dirname "$(dirname "$PK")")"
python3 scripts/quick_validate.py <repo>/skill/orion && python3 -m scripts.package_skill <repo>/skill/orion <repo>/skill/dist
```
