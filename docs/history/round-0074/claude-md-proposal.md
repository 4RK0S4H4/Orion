# Proposal: a short "Rules that are easy to break" for CLAUDE.md (round 0074)

**Status:** a proposal for the main session; CLAUDE.md is not edited. It goes with [`docs/spec.md`](../../spec.md), the one
current statement of Orion by topic.

## Why
CLAUDE.md's "Rules that are easy to break" is now about 55 bullets (about 36,000 characters), one per decision in the
order they were made. Later bullets amend earlier ones, so a reader has to hold the whole chain to know what is true, and
several earlier bullets now state replaced rules (spec.md, Appendix B, items 8 to 13: sheets that "pop", sites on
`orion.min.*`, a "1px" docked line, window icons "at 24", the icon set as an `S4.theme` dial). Every session loads this
file, so the length costs on every turn, and the stale lines are read as current.

## What changes
- The section becomes one pointer to `docs/spec.md` plus the fifteen rules sessions break most often, one line each,
  each with its decision numbers so a reader can go to the source.
- Everything else moves out of CLAUDE.md into `docs/spec.md` (already written). Nothing is dropped: every current rule in
  the old section is in the spec, and the replaced ones are left out on purpose.
- Optional, same spirit: the long decision list inside "How the owner works" ("Recorded decisions live in … 0001 audit,
  0002 repo, …") becomes one sentence pointing to `docs/decisions/README.md`, which already holds the same list with
  each record's status.
- Keeping them in step: whoever adds a decision updates `docs/spec.md` in the same commit (and this short list only if
  the rule is one sessions keep breaking). `docs/PLAN.md`'s "How we work" could say so.

## The proposed section (paste as is)

```markdown
## Rules that are easy to break

The full current rulebook is [`docs/spec.md`](docs/spec.md), by topic, each rule with its decision. Read the section you
are touching before you change it, and update it in the same commit as any new decision. The rules broken most often:

- **CSS:** tokens only (no hex/rgb, raw ms, `cubic-bezier`), everything in `@layer s4.*`, mode blocks in `:where()`; never edit generated files (`tokens/tokens.*`, `components/orion.*`, `gray.css`, `icons*.js`, `skill/orion/assets/*`, generated references). Grep before naming a class or attribute.
- **Glass only on what floats** (menus, tooltips, snackbars, FABs, floating toolbars, panels, dialogs, the palette; docked bars once content scrolls under them), at most two layers, text `on-surface`; content (cards, lists, panes, fields, tables) is always solid; tint 75%, blur 8, saturate 150%, never lowered (0004, 0021, 0052).
- **The glass edge is one device-pixel line** (`--s4-size-hairline`) in the glass's own text color (`--s4-glass-edge-line`), all round on floating glass, only the content-facing edge on docked bars; no rim, glow, shade or shadow; gone wherever glass turns solid (0088).
- **Motion is one of eight patterns** (State, Ink, Morph, Bend, Reveal, Emerge, Switch, Loop) through `--s4-motion-*` and `S4.transition.*` only; only transform and opacity; glass emerges out of its cause and its text never scales; nothing re-wraps while it moves (0046, 0072, 0091).
- **Filled and round:** nothing outlined; what you click reads `--s4-shape-control`, what you type into is 12; never sharp; a checkbox is a rounded square and only a radio is round; nested corners are concentric (0023, 0024, 0052, 0055, 0092).
- **One accent job per screen:** at rest one filled action and one accent selection (the navigation's); other actions beside the main one `data-color="neutral"`; button groups select neutral; no pressed "All" chip (0070, 0082, 0085).
- **In place first, then a menu, a pane, a panel; a dialog only asks** what the app cannot go on without, with two or three named answers, never a form; from 600 wide it hangs from the button that asked, otherwise it is the bottom card; never centred, never placed by hand (0047, 0064, 0090).
- **Never put the cursor in a field from a script** (no `autofocus`, no `.focus()` on open or after an error); only the person's own shortcut or their own click on a search button may (0049, 0067, 0087).
- **Focus never lands on `<body>`:** Escape returns to the opener, closing with no opener lands on main (`S4.util.land()`), `S4.util.release` before hiding what holds focus; Back with a layer open closes that layer and nothing else (0065, 0069, 0073, 0076, 0089).
- **Dials take only their listed values** (`S4.theme.dials`): never invent one; `S4.theme` warns and writes nothing; roomy density only on `body.s4-site`; dials on regions, never one component (0056, 0067, 0081).
- **Never hand-roll what Orion owns:** selection is `S4.util.multiselect`, the clipboard `S4.util.copy`, more than ~50 rows `S4.table`, desktop actions `S4.commands`; nothing is drag- or gesture-only (0061, 0062, 0073, 0076, 0078).
- **Text grows, it is not cut:** `min-block-size`, never a fixed height on a control; no word split to fit a box; truncation only in the listed places; logical properties only (right-to-left mirrors) (0058, 0073).
- **Bundles and budgets:** lean apps link core plus only the packs they use, sites the site bundle; budgets in `scripts/budgets.mjs` are never raised to fit; a public rename or removal needs a migration entry; `package.json` is the one version (0066, 0069, 0075, 0081).
- **A rule is only a rule once a known-bad page in `tests/fixtures` fails it** (`npm run test:checker`); never weaken a check to pass (0067).
- **The name is Orion;** never write "S4 Orion" outside records; the `s4` prefix is a technical namespace (0071).
```

That is fifteen lines (under 4,000 characters) against today's ~55 bullets.

## What stays elsewhere in CLAUDE.md
The app-session intake rules, "How the owner works" (minus the decision list, if taken), "Git and publishing", "Build and
check" and "Map" are not touched. The CI and round 0061 notes move to `docs/spec.md` §17 and §12, where they already are.
