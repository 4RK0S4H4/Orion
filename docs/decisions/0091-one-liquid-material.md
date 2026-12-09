# 0091: One liquid material for glass and ink (2026-12-09)

**Status:** accepted. The owner picked 3 (Liquid Everywhere) in the Dialogs and Motion lab (2026-12-09): "making it all
consistent and applying liquid to both ink and glass is great, although some of the actual execution I didn't like. I'll let
you decide on stuff like that." Replaces Follow, Pop and Rise of [0046](0046-one-motion-philosophy.md). Amends
[0022](0022-simpler-motion.md) (glass now grows out of its cause) and [0042](0042-liquid-ink-motion.md) (liquid motion is no
longer ink-only).

## The idea
Glass and ink are one material. Ink already moves like liquid: a leading edge that runs a little past and a trailing edge
that settles. Glass now arrives the same way, and always out of whatever caused it.

## The rules
1. **Everything that appears comes out of its cause.** This covers menus, selects, the date picker, tooltips, anchored
   questions (0090), and a panel opened from a button or the FAB: they all come out of their button. Things with no button
   come out of the screen edge they live at: snackbars, the phone's bottom card, and a question with no cause.
2. **One pattern for it, Emerge.** Emerge replaces Follow, Pop and Rise. The glass surface grows from the edge that touches
   its cause:
   - the far edge leads on the ink spring and runs a little past (the same overshoot as ink);
   - the near edge holds;
   - the surface settles.
   Leaving is the reverse on the calm ink spring, quicker and with no overshoot.
3. **Text never stretches.** Only the glass layer itself (its tint, blur and line) grows. What sits on it fades in just behind
   it, rising 4px, with menu items one after another as today. Leaving, the content goes first.
4. **Transform and opacity only**, as before (0022's performance rule stands): the glass layer grows by transform from the
   cause's side, never by animating width, height, clip-path or blur. Nothing re-wraps mid-motion (0072).
5. **One timing family.** Emerge, Ink and Morph share the ink springs. Switch (views) keeps its slide, on the same springs, so
   a tab's ink and the view it brings arrive together. Energy (calm, standard, lively) scales the overshoot and distance for
   all of them alike. Reduced motion leaves only the fades.
6. **Docked bars do not emerge.** The tab bar, the top bar and the site header are always there.
7. **The patterns are now eight:** State, Ink, Morph, Bend, Reveal, Emerge, Switch, Loop. `S4.transition.emerge(el, { open,
   from })` takes an element or an edge (`'bottom'`, `'top'`, `'start'`, `'end'`). The old `pop`, `follow`, `rise` and `tip`
   stay as aliases for Emerge for one minor version (0075). `npm run check:motion` and the mid-motion check hold the rules: a
   surface that grows from the wrong side, text that scales, a size animated, or a glass entrance that is not Emerge.

## What "polished" means here (the calls we made on the execution)
The lab's version was loud: the surface overshot a lot and the content arrived with it. In the built version:
- the overshoot is the ink's own, small and quick;
- the content waits for the surface;
- small things (tooltips, short menus) travel less than big ones (a panel), scaled to their size so every surface takes the
  same time to land;
- leaving is always calm.

## Rules bullet (for CLAUDE.md)
- Decision 0091 (one liquid material, replaces Follow/Pop/Rise of 0046, amends 0022 and 0042): glass and ink are one material; everything that appears comes out of its cause (its button, or the screen edge it lives at) with one pattern, Emerge: the glass layer grows by transform from the cause's side, the far edge leading on the ink spring with ink's small overshoot, the near edge holding; its content never scales and fades in just behind (rising 4px, items in turn); leaving is the reverse on the calm spring, content first; Emerge, Ink, Morph and Switch share the ink springs and energy; docked bars never emerge; eight patterns (State, Ink, Morph, Bend, Reveal, Emerge, Switch, Loop), `S4.transition.emerge(el, { open, from })`, `pop`/`follow`/`rise`/`tip` aliases until 1.4.0; `check:motion` and the mid-motion check fail anything else.
