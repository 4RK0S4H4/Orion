# 0092: A checkbox is a rounded square (2026-12-09)

**Status:** accepted (owner, 2026-12-09). Amends [0023](0023-filled-and-pills.md) and
[0025](0025-no-sharp-corners-fab-glass-more-components.md) for the checkbox and the selected filter chip. Comes from the Bank
Reconciliation app's GitHub issues #8 and #9 (issues 183 and 184 in `docs/issues/README.md`).

## Why
0023 made small things pills and drew the checkbox as a filled circle. In a real app a round checkbox read as a radio: the
two controls that mean "one of these" and "any of these" looked the same. And a selected filter chip in the primary fill was,
in a row of many chips, louder than the screen's one filled main action (0068, 0070, 0082).

## The rules
1. **A checkbox is a rounded square.** Its corner follows the corners dial and stops well short of a circle: 28% of the box
   on `round` (5.6 of 20), a third of the control corner (`--s4-shape-control`) on `soft` and `firm`
   (`min(box * 0.28, shape-control / 3)`). Never sharp, never a circle.
2. **Only a radio is round.** Shape alone tells the two apart.
3. **A selected filter chip is `secondary-container` with `on-secondary-container`**, never the primary fill, so it is never
   louder than the one filled main action. The page checker still counts a pressed chip at rest in any accent fill (0070).
4. Everything else in 0023 and 0025 stands: nothing outlined, small things that you click are pills, no sharp corners.

## Proof
The page checker (`silentAudit` shape) and the suite's dial pass fail a round or sharp checkbox box
(`tests/fixtures/bad-checkbox-round.html`); `loud-screen.html` still warns on a pressed "All" chip.
