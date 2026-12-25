# Why desktop apps feel slow: measured in a real app

2026-12-24. The owner's desktop app AP (Orion 2.2.1, about 8,600 elements) run in Chromium at 1440 by 900 with made-up data and the processor slowed 4 times.
Two runs of four actions each; the ranges are the two medians. Measured on Linux, not yet in the app's own window on Windows.

| One action | To the first paint | Work that follows, in all | Of that, style |
|---|---|---|---|
| Open a row in a list | 296 to 312 ms | 1,076 to 1,084 ms | 527 to 586 ms |
| Go to another screen | 168 to 184 ms | 928 to 1,072 ms | 510 to 610 ms |
| Open the palette and type | 232 to 248 ms | 410 to 428 ms | 155 to 180 ms |

## The cause: rules that look inside other elements

One click on a row makes the browser work out styles 30 times, for about 1,700 elements, among them the navigation rail and icons that did not change.
Taking out every `:has()` rule (201 loaded from Orion, 7 of the app's own) shows how much of it is theirs. It also breaks parts of the look, so it is a ceiling, not a fix:

| | Row: first paint | Row: style | Screen: first paint | Screen: style |
|---|---|---|---|---|
| As it is | 296 to 312 | 527 to 586 | 168 to 184 | 510 to 610 |
| Without Orion's | 184 to 272 | 257 to 288 | 128 | 312 to 351 |
| Without the app's own 7 | 224 to 240 | 489 to 499 | 136 to 152 | 356 to 407 |
| Without either | 128 to 152 | 145 to 163 | 128 | 176 to 187 |

## What it is not

- **Glass blur:** no difference with it off (software drawing; still to check on a real graphics chip).
- **Motion:** little difference with reduced motion.
- **Reading the timings (`timing()` in `motion.js`):** first in the profile, but caching it gave no reliable gain. It only sets off work already waiting.
- **The app's money formatting:** a small saving at most.

## What round 148 does with it

1. Rules on `.s4-app`, `.s4-app-body`, the rail, lists and tables stop using `:has()`: the script or the markup sets an attribute once. Rules that stay are held to small parts.
2. A click restyles what changed: find and join the 30 passes, and stop measuring between writes.
3. A budget for each action, in elements restyled and passes (steady on any machine), with a page over budget that fails. No new `:has()` on a large container.
4. The benchmark is an app this size, made for the repo, not the light template (which paints in 25 to 55 ms and hid all this).
5. The skill tells apps the same: an app's own `:has()` on the shell costs as much as Orion's.

## The first build of round 148, timed inside the same app (2026-12-25)

The benchmark app counted far less work (a row click restyled 644 elements, not 2,028). Inside the real app it was **not faster**.
Row click, 4x slower processor, medians of short runs on a shared machine:

| | First paint | Style work |
|---|---|---|
| Orion 2.2.1 | 232 to 304 ms | 477 to 572 ms |
| Round 148 at `8fe8ab67` | 256 to 352 ms | 454 to 545 ms |
| The same, without the app's own 7 `:has()` rules | 192 to 224 ms | 357 to 395 ms |
| The same, without any `:has()` rule | 152 ms | 209 ms |

- The app's own `.s4-app:has(.s4-view...)` rules hide the gain: apps need a cheap, supported way to style by the current view.
- Orion's own remaining rules still restyle the list about eight times a click. The benchmark app lacks what triggers it.

**So:** a speed claim counts once it is timed inside a real app, never on the benchmark alone.
