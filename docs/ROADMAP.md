# Where Orion is going

The long view. [`NEXT.md`](NEXT.md) says what is being done now; this says why, in what order, and what Orion will not become.

## What Orion is

**A framework for any app, in one recognisable language.** Three things together:

1. **A look:** any accent color on a neutral base (or, when an app asks for it, the fully tinted mode), filled and round, concentric corners, glass only on what floats, one motion philosophy.
2. **A set of behaviours:** where new things open (the placement ladder), how you go into a thing and back (pages),
   how lists, forms, charts and loading behave. The behaviours are as much "Orion" as the colors are.
3. **A skill** that applies both the same way every time, plus checks that fail when something drifts.

The owner's bar (2026-11-14): "make this framework for any app at all and super detailed", "polished, zero bugs,
ready for production", looking good on a phone and on a desktop.

## What it will not become

- **Not a copy of another system.** Orion's roles, scales, components and behaviours are its own, and stay named and fixed.
- **Not a kit of parts without opinions.** Every component says when to use it and when not to. If two things can do
  one job, one of them goes.
- **Not a dependency tree.** One stylesheet, one script, no build step for apps. Playwright is the only tool, for tests.
- **Not decorated.** No shadows, no outlines, no confetti, no motion without a reason.

## The principles that settle arguments

When two good ideas conflict, the earlier line wins.

1. **It works with a finger, a mouse and a keyboard.** Nothing is hover-only, drag-only or shortcut-only.
2. **The person is never interrupted.** No dialog for what can be undone, no keyboard popping up, no cursor moved for
   you, no page jumping.
3. **Things open where you asked for them;** you go *into* a thing only when it deserves the whole screen.
4. **One way to do each thing,** the same in every app. A new component must name the pattern it uses.
5. **Proof over taste.** Contrast, glass, accents, motion and behaviour are checked by a machine on every push.
6. **Any accent, any app.** Nothing may depend on black and white, on one kind of content, or on one screen size.
7. **The app is the app** (0053). Orion is a language, not a kit of parts: an app keeps its own screens and elements, and Orion grows the component the app needs. The app is never bent to fit what is on the shelf.

## Where it is going

1. **3.0: the best base for any app, desktop app or website.** Beautiful as it comes, and able to become something nobody
   would recognise as a kit. The plan is in [`NEXT.md`](NEXT.md).
2. **After 3.0: real apps lead.** Each app the owner builds with the skill is the test of "any app". What it stumbles on
   comes first, before new parts.
3. **Later: a language others could use.** A documentation site built in Orion from the READMEs, and a written contract
   for what a new component must bring (README, reference page, motion pattern, tests).

## How work is chosen

The owner's critiques come first, then what a real app or a check found, then the roadmap in order. A big visible choice goes
through a lab, and every choice becomes a numbered decision.

## Standing risks

| Risk | Guard |
|---|---|
| The system grows faster than it stays consistent | Every component names its motion pattern and its place on the ladder; `check:motion`; one name per concept (three clashes were caught on 2026-11-15: `s4-page`, `s4-page-header`, `data-expand`) |
| Looks right in Chromium, wrong on the owner's iPhone | WebKit and Firefox in CI; the owner's phone check before every release people can see |
| The session that builds the work also grades it | An independent review before every release (`.claude/skills/release/SKILL.md`) |
| The skill drifts from the repo | References are generated from the READMEs; templates are copied by the build |
| "Zero bugs" claimed, not proven | The suite only proves what it exercises: when a component gains an interaction, the suite learns it |
