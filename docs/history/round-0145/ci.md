# Round 145: CI use and the random failures (2026-12-23)

Measured 2026-12-19 to 12-23 (241 runs): about 21,700 machine minutes, 118 for a full run. Cancelled runs 24%, failed 23%,
commits on `main` already green on their branch 19%. Orion is public, so minutes are free; the cost is waiting (the slowest
tenth of jobs queued 4 to 8 minutes).

**The snap at 0%.** Reproduced in Chromium on the FAB page with a stutter of up to 200ms between the press and the freeze: the
same button CI named. Every animation read `currentTime` 0 and the label's computed opacity 1, but the picture showed it later.
A paused animation put to the value the page already has gives the compositor nothing new to draw.

| Freeze, FAB folding in Chromium | Runs | False snaps |
|---|---|---|
| before | 256 | 6 |
| after (a hair to the side, drawn, then the time asked) | 238 | 0 |

**"bdcff" breaks across lines (Firefox, the copy page).** A real bug: the box added its `<wbr>` breaks before the generated
value was written. The ID is random, so it failed only when a part of letters met the end of the line.
