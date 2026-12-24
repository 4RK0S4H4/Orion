---
paths:
  - "components/**"
  - "templates/**"
  - "tokens/src/**"
  - "demo/**"
  - "examples/**"
---

# Changing components, tokens and templates

These are the rules broken most often. Each is stated in full, with its reason, in the section of `docs/spec.md` on its
topic: read that section before you change something, and update it in the same commit as a new decision.

**How the code is written**

- CSS uses tokens only (no hex, rgb, raw milliseconds or `cubic-bezier`), everything sits in `@layer s4.*`, and mode blocks
  are in `:where()`, so an app can override anything with one plain class. Search before you name a class or attribute.
- Use logical properties, so right-to-left mirrors by itself. Use `min-block-size`, not a fixed height, so text can grow; truncate
  only in the places the spec lists, and never split a word to fit (0058, 0073).
- Lean apps link the core and the packs they use, sites the site bundle. A public rename or removal needs an entry in
  `migrations/` that `test:upgrade` proves (0069, 0136).
- `S4.theme.dials` lists every dial and its values. Dials go on the page or a region, never on one component (0055, 0067).

**How it looks**

- Glass is for what floats over content: menus, tooltips, snackbars, panels, dialogs, floating bars, docked bars once
  content is under them. Content itself is solid. At most two layers, text in `on-surface`; the tint, blur and saturation
  are what the contrast guarantee is proven with, so they are never lowered (0004, 0021, 0052, 0097).
- The glass edge is one device-pixel line in the glass's own text color. Nothing has a shadow, rim or glow (0088).
- Shapes are filled and round, with concentric nested corners. A checkbox is a rounded square and only a radio is round
  (0023, 0052, 0092).
- One accent job per screen at rest: one filled action and one accent selection, the navigation's. Other actions beside
  the main one are neutral, and so are button groups (0070, 0082, 0085).

**How it moves**

- Motion is one of eight patterns (State, Ink, Morph, Bend, Reveal, Emerge, Switch, Loop) through `--s4-motion-*` and
  `S4.transition.*`. Only transform and opacity move, text never scales, and nothing re-wraps on the way (0046, 0091, 0126).
- What changes because a person acted cross-fades or rolls (`S4.transition.swap`, `S4.icon.set`, `S4.transition.roll`).
  Typing, reduced motion and large refreshes are instant (0093).
- Speed is part of the look: a tap restyles what it changed, not the page. `test:speed` holds each interaction; run it when
  you touch a selector with `:has()`, a root property or a script that runs on input.

**How it behaves**

- Use the first of these that fits: in place, a menu, a pane, a panel, a dialog. A dialog only asks what the app can't go
  on without, with two or three named answers, and hangs from the button that asked (0047, 0064, 0090).
- A script never puts the cursor in a field; the person's own shortcut or click on search may (0049, 0087).
- Focus is never on `<body>`: Escape returns to the opener, `S4.util.release` runs before hiding what holds focus, and
  with no opener `S4.util.land()` goes to main. Back closes an open layer and nothing else (0065, 0069, 0089).
- Everything works by finger, mouse and keyboard; nothing is drag-only or hover-only.
- Use what Orion already owns: `S4.util.multiselect` for selection, `S4.util.copy` and the copy pack for the clipboard,
  `S4.table` past about 50 rows, `S4.commands` for desktop actions (0061, 0062, 0078, 0099).

**Before you call it done**

Look at it, at 390 and 1280 (1600 for desktop apps), in light and dark, in Mono and with a strong accent, and in every
state it has. A passing check says the rules hold; it can't say it looks good. Then run the tests your area touches.
