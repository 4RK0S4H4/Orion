# Round 120: every sleep in the tests, and what was done to it (issue #30)

Issue #30 asked for an audit of every sleep or `waitForTimeout` in `tests/*.mjs` and `skill/orion/scripts/*.mjs`. This is the
list as it stood on `main` at `b96218c` (2026-12-19), line numbers from that commit, with what each is now. The rule they
now follow is [decision 0119](../../decisions/0119-tests-wait-on-the-page.md).

The tools (in `skill/orion/scripts/quiet.mjs`, used by the page checker and every suite):
- **quiet(page)**: waits until no animation or transition is running or about to run (paused ones and loops do not count),
  no timer of a second or less that the page set is still to fire, no clipboard write is on its way, for two frames in a
  row. 5s is a ceiling, never a pause. The timers are counted by a wrapper round `setTimeout` that `arm(page)` puts in, by
  an init script, before the page's own scripts run.
- **ready(page)**: after a load: the fonts in, then quiet().
- **until(page, fn, arg)**: a state check: true once `fn(arg)` holds in the page (5s at most), then the check reads it.
- **frame(page)**: one painted frame, where a check must look at a motion that has just begun.
- In the page, **window.__s4quiet.idle()** is quiet() for a check that runs inside `page.evaluate`.

## Counts

| What | How many |
|---|---|
| Fixed sleeps replaced by a wait on the page (quiet, ready, until, idle, a frame) | 278 |
| Kept: a press held (the gesture itself) or the interval of a loop that repeats until two pictures agree | 6 |
| Limits (`timeout:` on a Playwright action, a load, a wait for a condition, a child process): ceilings, not waits; kept | 40 |
| Not a wait (the page's own timer error rethrown in midmotion.mjs) | 1 |

A limit is a ceiling: the step goes on as soon as it can, and the limit only says when to give up. None was raised or
lowered. No check was weakened: every known-bad page in `tests/fixtures` still fails (`npm run test:checker`, CI).

## Every entry

### `tests/back.mjs`

| Line | What was there, and what it is now |
|---|---|
| 52 | 900ms; now quiet() |
| 59 | 300ms; now quiet() |
| 61 | 250ms; now quiet() |
| 64 | 700ms; now quiet() |
| 77 | 800ms; now quiet() |
| 96 | 700ms after a load; now ready(): fonts in, then quiet() |
| 105 | 800ms; now quiet() |
| 128 | 700ms after a load; now ready(): fonts in, then quiet() |
| 129 | 800ms; now quiet() |
| 131 | 700ms; now quiet() |
| 135 | 1000ms; now quiet() |
| 144 | 900ms; now quiet() |
| 154 | 700ms after a load; now ready(): fonts in, then quiet() |
| 155 | 800ms; now quiet() |
| 156 | 800ms; now quiet() |
| 157 | 700ms; now quiet() |
| 158 | 2200ms after Forward; now quiet() |
| 170 | 700ms after a load; now ready(): fonts in, then quiet() |
| 173 | 800ms; now quiet() |
| 179 | 800ms; now quiet() |

### `tests/checker.mjs`

| Line | What was there, and what it is now |
|---|---|
| 201 | a child process limit: a ceiling, not a wait; kept |
| 218 | a child process limit: a ceiling, not a wait; kept |
| 222 | a child process limit: a ceiling, not a wait; kept |
| 225 | a child process limit: a ceiling, not a wait; kept |
| 251 | a child process limit: a ceiling, not a wait; kept |
| 282 | a child process limit: a ceiling, not a wait; kept |
| 301 | 400ms; now quiet() |
| 393 | in-page 300ms before "S4.theme with a bad value changes nothing"; now idle(3): a change any timer would make has happened before the look |
| 419 | 100ms for a console warning; now polls in Node until the warning has arrived (3s): a console event crosses the wire |

### `tests/chip-scroll.mjs`

| Line | What was there, and what it is now |
|---|---|
| 35 | 500ms after a load; now ready(): fonts in, then quiet() |
| 47 | 150ms; now quiet() |
| 50 | 150ms; now quiet() |
| 53 | 300ms; now quiet() |
| 56 | 300ms; now quiet() |
| 76 | 100ms; now quiet() |
| 80 | 200ms; now quiet() |
| 87 | 250ms; now quiet() |
| 92 | 150ms; now quiet() |
| 95 | 150ms; now quiet() |
| 125 | in-page 900ms after removing a chip; now idle() |

### `tests/copy.mjs`

| Line | What was there, and what it is now |
|---|---|
| 45 | settle() 150ms; now quiet() (which also waits for a clipboard write still on its way) |
| 48 | 400ms after a load; now ready(): fonts in, then quiet() |
| 72 | 400/250ms; now quiet() |
| 87 | 250ms; now quiet() |
| 92 | 250ms; now quiet() |
| 106 | 40ms; now quiet() |
| 114 | 40ms; now quiet() |
| 123 | 400ms after a load; now ready(): fonts in, then quiet() |
| 128 | 250ms; now quiet() |
| 132 | KEPT: 150ms with the mouse held mid-drag (the gesture whose range is read) |
| 137 | 100ms; now quiet() |
| 141 | 60ms; now quiet() |
| 148 | 60ms; now quiet() |
| 151 | 150ms; now quiet() |
| 154 | 60ms; now quiet() |
| 158 | 400ms; now quiet() |
| 161 | 1800ms for the copy pill and fill to go (a 1.8s hold, longer than quiet() waits on); now until() they are gone (5s) then quiet() |
| 167 | 150ms; now quiet() |
| 168 | 60ms; now quiet() |
| 176 | 500ms after a load; now ready(): fonts in, then quiet() |
| 197 | 250ms; now quiet() |
| 207 | 1200ms after a load; now ready(): fonts in, then quiet() |
| 213 | 150/150ms; now quiet() |
| 215 | 200ms; now quiet() |
| 220 | 200ms; now quiet() |
| 222 | 150ms; now quiet() |
| 224 | 200ms; now quiet() |
| 228 | 200ms; now quiet() |
| 234 | 150ms; now quiet() |
| 237 | 150ms; now quiet() |
| 240 | 150ms; now quiet() |
| 245 | 150ms; now quiet() |
| 247 | 100ms; now quiet() |
| 250 | 300ms; now quiet() |
| 252 | 150ms; now quiet() |
| 257 | 250ms; now quiet() |
| 259 | 150ms; now quiet() |
| 263 | 250ms; now quiet() |
| 264 | 100ms; now quiet() |
| 266 | 80ms; now quiet() |
| 278 | 400ms after a load; now ready(): fonts in, then quiet() |
| 280 | 60ms to catch the copy icon mid-motion; now until() the icon is the check, read at once (the clipboard answered; the motion is under way) |
| 287 | 900ms; now quiet() |
| 290 | 500ms after a load; now ready(): fonts in, then quiet() |
| 291 | 60ms to catch the code block's icon mid-motion; now until() it is the check |

### `tests/custom-face.mjs`

| Line | What was there, and what it is now |
|---|---|
| 28 | 600ms after a load; now ready(): fonts in, then quiet() |

### `tests/fit.mjs`

| Line | What was there, and what it is now |
|---|---|
| 61 | 400ms after a load; now ready(): fonts in, then quiet() |
| 77 | 400ms after a load; now ready(): fonts in, then quiet() |
| 83 | 300ms after a load; now ready(): fonts in, then quiet() |
| 93 | 500ms after a load; now ready(): fonts in, then quiet() |
| 103 | a limit on a wait for a condition: a ceiling, kept |
| 104 | 300ms; now quiet() |
| 110 | 400ms; now quiet() |

### `tests/follow.mjs`

| Line | What was there, and what it is now |
|---|---|
| 44 | 400ms after a load; now ready(): fonts in, then quiet() |
| 50 | 400ms; now quiet() |
| 67 | 500ms; now quiet() |
| 72 | 400ms; now quiet() |
| 74 | 400ms; now quiet() |
| 84 | 400ms; now quiet() |
| 90 | 500ms; now quiet() |
| 94 | 500ms after a load; now ready(): fonts in, then quiet() |
| 98 | 500ms; now quiet() |
| 105 | 400ms; now quiet() |
| 107 | 500ms after a load; now ready(): fonts in, then quiet() |
| 111 | 500ms; now quiet() |
| 120 | 400ms; now quiet() |
| 124 | 500ms after a load; now ready(): fonts in, then quiet() |
| 127 | 600ms; now quiet() |
| 136 | 500ms; now quiet() |
| 137 | 500ms after a load; now ready(): fonts in, then quiet() |
| 148 | 600ms; now quiet() |

### `tests/frames-slider.mjs`

| Line | What was there, and what it is now |
|---|---|
| 65 | 400ms; now quiet() |
| 77 | 300ms; now quiet() |
| 82 | 400ms; now quiet() |

### `tests/frames.mjs`

| Line | What was there, and what it is now |
|---|---|
| 72 | 700ms; now quiet() |
| 109 | a limit on a wait for a condition: a ceiling, kept |
| 111 | in-page fonts then 300ms; now fonts then idle() |
| 121 | 300ms; now quiet() |
| 122 | 800ms; now quiet() |
| 127 | 900ms; now quiet() |

### `tests/group-labels.mjs`

| Line | What was there, and what it is now |
|---|---|
| 68 | 1200ms after a load; now ready(): fonts in, then quiet() |
| 91 | freeze(): finish, 60ms; now quiet() |
| 131 | 100ms; now quiet() |
| 168 | in-page 30ms to catch a swap mid-way; now one frame (the swap has begun; a fixed 30ms could outlast it on a stalled runner) |
| 170 | in-page sleep; now idle() |
| 172 | in-page sleep; now idle() |
| 178 | 400ms; now quiet() |
| 181 | 500ms; now quiet() |
| 185 | 300ms; now quiet() |
| 190 | in-page sleep; now idle() |
| 204 | in-page sleep; now idle() |
| 212 | in-page sleep; now idle() |
| 213 | in-page sleep; now idle() |
| 221 | in-page sleep; now idle() |
| 229 | in-page sleep; now idle() |
| 240 | 300ms; now quiet() |
| 241 | KEPT (first): a press held 200ms (the gesture); the 200ms after the release is now quiet() |

### `tests/lab-answers.mjs`

| Line | What was there, and what it is now |
|---|---|
| 23 | 600ms after a load; now ready(): fonts in, then quiet() |
| 34 | 150ms; now quiet() |
| 36 | 250ms; now quiet() |
| 47 | 100ms; now quiet() |
| 48 | 250ms; now quiet() |
| 53 | 600ms after a load; now ready(): fonts in, then quiet() |

### `tests/layout.mjs`

| Line | What was there, and what it is now |
|---|---|
| 129 | 400ms after a load; now ready(): fonts in, then quiet() |
| 132 | 450ms; now quiet() |

### `tests/lean.mjs`

| Line | What was there, and what it is now |
|---|---|
| 53 | 1500ms; now quiet() |
| 57 | 300ms; now quiet() |

### `tests/nav-labels.mjs`

| Line | What was there, and what it is now |
|---|---|
| 68 | 800ms after a load; now ready(): fonts in, then quiet() |
| 69 | 700ms; now quiet() |
| 92 | freeze(): 40ms, finish, 60ms; now quiet() around finish (the landing's own end timer runs before the next move) |
| 134 | 150ms; now quiet() |
| 187 | in-page 50ms after a click; now one frame (the change and its event are synchronous) |
| 191 | 700ms; now quiet() |
| 199 | 100ms; now quiet() |
| 217 | 900ms; now quiet() |
| 233 | 300ms; now quiet() |
| 237 | 60/60ms; now quiet() |

### `tests/network.mjs`

| Line | What was there, and what it is now |
|---|---|
| 70 | in-page fonts then 300ms; now fonts then idle() |

### `tests/reach.mjs`

| Line | What was there, and what it is now |
|---|---|
| 128 | 480ms; now quiet() |
| 137 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 151 | 650ms; now quiet(); its action limit (timeout:) kept, a ceiling |
| 154 | 250ms; now quiet() |
| 166 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 168 | 700ms; now quiet() |
| 436 | 30ms; now quiet() |
| 502 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 503 | 500ms; now quiet() |
| 519 | 400ms; now quiet() |
| 530 | 450ms; now quiet() |
| 541 | 700ms; now quiet() |
| 546 | 300ms; now quiet() |
| 552 | 250ms; now quiet() |
| 563 | 600ms; now quiet() |

### `tests/regress.mjs`

| Line | What was there, and what it is now |
|---|---|
| 36 | 1200ms; now quiet() |
| 65 | 900ms; now quiet() |
| 67 | in-page wait(ms); now idle(3) |
| 74 | in-page wait(); now idle(3) |
| 76 | in-page wait(); now idle(3) |
| 80 | in-page wait(); now idle(3) |
| 81 | in-page wait(); now idle(3) |
| 82 | in-page wait(); now idle(3) |

### `tests/suite.mjs`

| Line | What was there, and what it is now |
|---|---|
| 347 | the old settle(): a floor of up to 160ms, a wait for animations, then 120ms more; now quiet() (animations and short timers, two calm frames) |
| 348 | a limit on a wait for a condition: a ceiling, kept |
| 349 | (same settle(): the trailing 120ms) removed; quiet() |
| 351 | a limit on a wait for a condition: a ceiling, kept |
| 354 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 366 | eight looks 30ms apart for sideways scroll while views switch; now a look every frame until the page holds still |
| 483 | in-page 300ms after scrolling to the end; now every frame until the last link is marked (3s at most) |
| 565 | 60ms before reading focus after the palette closed; now quiet() |
| 587 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 590 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 633 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 707 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 708 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 818 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 1010 | desktopKeys settle() 260ms; now quiet() |
| 1073 | tree Right, 450ms, one look; now quiet() and until() the focused item says aria-expanded="true" |
| 1075 | tree Left, 450ms, one look; now quiet() and until() aria-expanded="false" |
| 1101 | mod+comma, 700ms; now quiet() and until() focus is inside the newly shown view (3s) |
| 1106 | 600ms; now quiet() |
| 1143 | 250ms; now quiet(); its action limit (timeout:) kept, a ceiling |
| 1145 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 1146 | 500ms; now quiet() |
| 1148 | 300ms; now quiet() |
| 1152 | a limit on a wait for a condition: a ceiling, kept |
| 1154 | 300ms; now quiet() |
| 1173 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 1174 | 500ms; now quiet() |
| 1178 | 200ms; now quiet() |
| 1184 | in-page wait(ms) of the API audit; now the page's own idle() (window.__s4quiet) |
| 1206 | in-page wait(); now idle() |
| 1211 | in-page wait(); now idle() |
| 1218 | in-page wait(); now idle() |
| 1220 | in-page wait(); now idle() |
| 1236 | in-page wait(); now idle() |
| 1253 | in-page 20ms after a frame; now idle() |
| 1271 | in-page wait(); now idle() |
| 1274 | in-page wait(); now idle() |
| 1323 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 1324 | 450ms; now quiet() |
| 1354 | in-page wait(ms) of the inline-edit audit; now idle() |
| 1358 | in-page wait(); now idle() |
| 1360 | in-page wait(); now idle() |
| 1364 | in-page wait(); now idle() |
| 1373 | 500ms; now quiet() |
| 1383 | 200ms; now quiet() |
| 1384 | 150ms; now quiet() |
| 1385 | 150ms; now quiet() |
| 1387 | 150ms; now quiet() |
| 1407 | 120ms; now quiet() |
| 1413 | 150ms; now quiet() |
| 1416 | 150ms; now quiet() |
| 1432 | 400ms; now quiet() |
| 1434 | 400ms; now quiet() |
| 1439 | 350ms; now quiet() |
| 1441 | 150ms; now quiet() |
| 1443 | 100ms; now quiet() |
| 1445 | 150ms; now quiet() |
| 1448 | 500ms; now quiet() |
| 1456 | in-page 80ms after requestSubmit; now idle() |
| 1458 | in-page 80ms after reset; now idle() |
| 1476 | 250ms; now quiet() |
| 1479 | 250ms; now quiet() |
| 1505 | 500ms after a load; now ready(): fonts in, then quiet(); its action limit (timeout:) kept, a ceiling |
| 1555 | 700ms after a load; now ready(): fonts in, then quiet(); its action limit (timeout:) kept, a ceiling |
| 1573 | 700ms after a load; now ready(): fonts in, then quiet(); its action limit (timeout:) kept, a ceiling |
| 1579 | in-page 900ms after S4.app.go; now idle() |
| 1580 | in-page 900ms for data to load; now every frame until the collection says loaded (5s) |
| 1587 | 80ms; now quiet() |
| 1588 | 60ms; now quiet() |
| 1605 | 150ms; now quiet() |
| 1655 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 1656 | 450ms; now quiet() |
| 1696 | 200ms; now quiet() |
| 1704 | 450ms after a load; now ready(): fonts in, then quiet(); its action limit (timeout:) kept, a ceiling |
| 1799 | pressAudit: pointer off, 200ms; now quiet() |
| 1801 | KEPT: a press held 300ms (the gesture whose shape is read); a quiet() here would outlast the 450 and 500ms long-press timers of the direct and desktop packs and turn the press into a long press |
| 1818 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 1819 | 300ms; now quiet() |
| 1822 | 350ms; now quiet() |
| 1824 | a limit on a wait for a condition: a ceiling, kept |
| 1836 | 450ms; now quiet() |
| 1839 | a limit on a wait for a condition: a ceiling, kept |
| 1850 | 380ms; now quiet(); its action limit (timeout:) kept, a ceiling |
| 1851 | a limit on a wait for a condition: a ceiling, kept |
| 1855 | 320ms; now quiet() |
| 1884 | 900ms after a load; now ready(): fonts in, then quiet(); its action limit (timeout:) kept, a ceiling |
| 1892 | 500ms; now quiet() |
| 1911 | 700ms after a load; now ready(): fonts in, then quiet(); its action limit (timeout:) kept, a ceiling |
| 1913 | 100ms; now quiet() |
| 1919 | 250ms; now quiet() |
| 1930 | 80ms; now quiet() |
| 1934 | 80ms; now quiet() |
| 1937 | 80ms; now quiet() |
| 1958 | 900ms after a load; now ready(): fonts in, then quiet(); its action limit (timeout:) kept, a ceiling |
| 1968 | 300ms; now quiet() |
| 1971 | 250ms; now quiet() |
| 1972 | 400ms; now quiet() |
| 1977 | 600ms; now quiet() |
| 1981 | 600ms; now quiet() |
| 1994 | 700ms after a load; now ready(): fonts in, then quiet(); its action limit (timeout:) kept, a ceiling |
| 1996 | 600ms; now quiet() |
| 2021 | 600ms after a load; now ready(): fonts in, then quiet(); its action limit (timeout:) kept, a ceiling |
| 2023 | 300ms; now quiet() |
| 2033 | 300ms; now quiet() |
| 2036 | 400ms; now quiet() |
| 2047 | 200ms; now quiet() |

### `tests/upgrade.mjs`

| Line | What was there, and what it is now |
|---|---|
| 33 | a child process limit: a ceiling, not a wait; kept |
| 125 | a limit on a wait for a condition: a ceiling, kept |

### `skill/orion/scripts/check.mjs`

| Line | What was there, and what it is now |
|---|---|
| 465 | 700ms; now quiet() |
| 513 | 900ms; now quiet() |

### `skill/orion/scripts/cursor.mjs`

| Line | What was there, and what it is now |
|---|---|
| 40 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 41 | 450ms; now quiet() |
| 46 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 48 | 450ms; now quiet() |

### `skill/orion/scripts/inklabels.mjs`

| Line | What was there, and what it is now |
|---|---|
| 82 | 40ms, finish, 80ms; now one frame, finish, quiet() |
| 83 | (the 80ms of the line above) now quiet() |
| 98 | 40ms then finish; now one frame, finish, quiet() |

### `skill/orion/scripts/midmotion.mjs`

| Line | What was there, and what it is now |
|---|---|
| 194 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 195 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 196 | 450ms; now quiet() |
| 208 | 350ms; now quiet() |
| 344 | not a wait: the page's own timer error rethrown |
| 565 | KEPT: the 120ms between two pictures of steady() (a convergence loop: it repeats until two pictures agree); quiet() cannot be used while a motion is held, since Orion's motion re-arms a short timer for as long as its animations are paused |
| 604 | 100ms after scrolling the opener into view; now quiet() |
| 618 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 663 | 350ms after a motion was finished, before the "after" picture; now quiet(): the page's end timers (what they drop is what "late" looks for) have run on any runner |

### `skill/orion/scripts/question.mjs`

| Line | What was there, and what it is now |
|---|---|
| 50 | 350ms; now quiet() |
| 56 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 57 | a Playwright action or load limit: a ceiling, not a wait; kept |
| 58 | 450ms; now quiet() |

### `skill/orion/scripts/slider.mjs`

| Line | What was there, and what it is now |
|---|---|
| 110 | 500ms; now quiet() |
| 129 | 400ms of recording after release; now until() the page has drawn frames 250ms past the release and the thumb has stopped (3s) |
| 180 | 500ms; now quiet() |
| 181 | 500ms; now quiet() |
| 182 | 500ms; now quiet() |
| 189 | 700ms with the finger resting between stops; now at least 300ms and until the drawn thumb has stopped for three frames (3s): the chase is a frame loop |
| 191 | 300ms; now quiet() |
| 219 | 300ms held before reading the row value ("shows twice", WebKit); now quiet() while held: the fade of the row value has ended (the slider sets no timer while held) |
| 233 | 250ms; now quiet() |

### `skill/orion/scripts/swap.mjs`

| Line | What was there, and what it is now |
|---|---|
| 60 | 350/350ms; now quiet() |

### `skill/orion/scripts/switch.mjs`

| Line | What was there, and what it is now |
|---|---|
| 57 | KEPT: the knob pressed and held 600ms (the gesture the audit measures) |
| 59 | KEPT: 150ms more of the same held press before the release (gesture) |
| 60 | a limit on a wait for a condition: a ceiling, kept |

### `skill/orion/scripts/upgrade.mjs`

| Line | What was there, and what it is now |
|---|---|
| 432 | a child process limit: a ceiling, not a wait; kept |


### Sleeps that arrived while this round was open
- `tests/regress.mjs` (round 116, merged 2026-12-19): five fixed waits (300, 300, 400, 500, 300ms) after `setContent`, a
  click and a check; now `quiet()`, the page armed before its content loads.
- `skill/orion/scripts/midmotion.mjs` (round 116): its new row-jump look after a rail motion followed the old 350ms; it now
  follows the same `quiet()`.
- `tests/speed.mjs` (round 117) and `tests/selection-audit.mjs` (round 123) keep their own timing: the first measures
  interaction time itself, the second is a one-off audit outside `npm test`. Left as their rounds wrote them.
