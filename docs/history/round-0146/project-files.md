# Round 146: the project files, for the current Claude models (2026-12-24)

The owner: "First thing is for you to review any project files such as Claude.md, next plan, etc, and see if you can optimize
it for the latest version of Claude." Audited against the official guidance on instruction files, skills and prompting.
What that guidance says and what it meant here:

| Guidance | What was wrong here | What changed |
|---|---|---|
| Keep `CLAUDE.md` well under 200 lines; put what matters for part of the repo in rules that load with those files | 16 KB in every session, half of it component rules, also loaded for a docs fix | `CLAUDE.md` is about 8 KB; components, labs and the skill have their own rules |
| Size is a tax on every load | "Start every session by reading" `NEXT.md` (925 lines, 95 KB) and `PLAN.md` (28 KB) | one page of `NEXT.md`; both logs archived |
| Instructions that disagree make a session pick one, often the more cautious | "at most two subagents at a time" against the owner's later "as many as you need"; "pause for approval at the points named in NEXT.md", which named none; "maintenance" against a queue of rounds | one rule each, the owner's latest |
| Current models follow rules literally and over-apply emphasis; a rule with its reason generalizes better | stacks of "never" with a decision number and no reason | said plainly, with the reason, grouped by what you are doing |
| Say when delegation pays instead of ordering it | "subagents do the building" for everything, one-line edits too | subagents for pieces worth the reading, small edits directly |
| A check that must always hold belongs in code or a separate step | the builder graded its own work, and unreadable rows shipped in 2.2.0 | a reviewer that didn't build it, before `main` and before a release |
| Fragile procedures keep exact steps | the release steps were spread over four files and round notes | one release procedure, loaded when a version ships |
| State facts that are true now | the README listed finished work as "awaiting the owner"; the roadmap planned 1.2; the spec called itself 1.3.0; the docs index said "Phase 3 done" | rewritten; the old table is in `../phases.md` |

Kept on purpose: the owner's preferences and quotes, exact commands, the generated-files list, and every design rule (they
moved, none was dropped; the full rulebook is still `docs/spec.md`).

Left for 3.0: `SKILL.md` and its references. Three fresh sessions are building with only the packaged skill right now; its
wording changes on what they stumble over, not on guesses.
