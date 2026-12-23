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

**The same in Firefox**, the rail moving back, held 8 to 16px late while its time read 0: CI's own fault, seen with
`stress.mjs --what=rail --browser=firefox --parallel=4` or `8` on CI runners. Before: 3 in about 660 runs. After: 0 in about
2,400. A stutter of 200ms is no use there: it outlasts a label's short fade, which is then over before the freeze, old or new.

**Seen once, not solved:** `templates/kanban.html`, Firefox, reduced motion: "the command palette did not open" (CI
2026-12-23). No lost release was logged. The check now says what the last press was, whether the palette was built and whether the
page had focus.

**"bdcff" breaks across lines (Firefox, the copy page).** A real bug: the box added its `<wbr>` breaks before the generated
value was written. The ID is random, so it failed only when a part of letters met the end of the line.
