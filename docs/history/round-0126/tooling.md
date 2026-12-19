# Round 126: faster checks, and the lab frame's radios

No GitHub issue: the owner asked for what slows the work to be found and fixed.

## `npm run check` side by side

`npm run check` ran its fifteen checks one after another: about 3.1 minutes on this four-core machine (187 s measured),
most of it three contrast sweeps (`check:accent` 81 s, `check:charts` 48 s, `check:glass` 37 s) and `check:bundle` (23 s).
The rest take under a second each.

- **No check depends on another.** Every `check:*` script only reads (the sources and the committed output) and compares;
  none writes a file. `check:series` and `check:bundle` compare generated files with what they would write, and
  `check:charts` reads the committed `series.css` and `gray.css`, which no check changes. So all of them can run at once.
- **`scripts/check-all.mjs`** is now `npm run check`: every `check:*` script of `package.json` (a new one is picked up by
  itself), run straight with node (no npm in between), in a pool as wide as the machine (`S4_JOBS` overrides), the slow
  ones first. Each check's output is printed whole under `== check:<name> ok|FAILED (seconds)` as it finishes, then one
  summary line; it exits 1 and names every failed check. Unlike the old `&&` chain it runs every check even when one
  fails, so one run shows every problem. `node scripts/check-all.mjs accent charts` runs only those. CI's `tokens` job
  runs `npm run check`, so it runs the same fifteen checks.
- **The sweeps work each scheme out once** (`scripts/color-memo.mjs`). They asked the color engine for the same scheme
  again and again: `check:accent` made 1,572 scheme calls for 312 different schemes, 70 of its 81 seconds. `memoColor(M3)`
  remembers `scheme()` and `palettes()` by their arguments (both pure) and hands each caller its own copy, so the color
  kit's tinted mode, which adds keys to the scheme it gets, changes nothing for the next caller.
- **And on worker threads.** `prefill()` works out every scheme a sweep will ask for on as many threads as the machine has,
  with the very same engine source (in `check:accent` and `check:glass`); `kitSchemes()` does the same for the color kit's
  seeded schemes with their chart series (`check:charts`, 568 schemes). The proofs then read them in their own order;
  their code is unchanged.
- **The minifier** (`scripts/minify.mjs`, used by `npm run build` and `check:bundle`) read the last character of its
  growing output after every token, which made the engine copy the whole output each time: 11.8 s for `orion.js`. It now
  keeps only the last few KB in the working string (every look back reaches a few characters): 0.12 s, the same bytes.
- **`check:accent` is now the same on every run.** The engine's picture quantizer (`seedsFromPixels`, behind the nine test
  pictures) starts its clusters from `Math.random`, so the night picture's suggestions, and with them the reported worst
  accent on a neutral surface, moved between 4.27 and 4.30:1 from run to run (seen while diffing before and after). The
  check now runs the engine with a fixed random sequence. The browser is unchanged.

| | before | after (alone) |
|---|---|---|
| `check:accent` | 80.7 s | 15.4 s |
| `check:charts` | 47.9 s | 14.6 s |
| `check:glass` | 37.5 s | 3.1 s |
| `check:bundle` | 23.5 s | 8.3 s |
| `npm run check` (4 cores) | 187 s | 26 to 29 s |

**Same results.** Before and after, each sweep's output was diffed byte for byte (glass, charts and bundle against the old
scripts; accent against the old script with the same fixed random sequence). With known-bad tokens (a lower glass tint,
grayer surfaces) the old and new scripts fail with the same lines (glass 589, accent 284); a chart surface that pushes two
series under the floor fails the same in both; `series.css` missing a quiet color, and a stale `orion.min.js`, still fail.
`check-all.mjs` exits 1 and names `check:bundle` when the bundle is stale. No check, floor or budget changed.

## The lab frame's Pay From radios

In `explore/selection-frame.html` the Pay From radios sat in the middle of the Settings pane. The frame's own
`.sf-radios` rule (in `@layer s4.components`) laid the fieldset out as a wrapping row with `align-items: center`. The radio
component's group rule (`fieldset:has(> .s4-radio)`, one class and one element) outranks one class in the same layer, so
the fieldset was a column anyway, and in a column `align-items: center` centres each row and shrinks it to its words. The
fix removes the frame's rule: the fieldset takes the component's group layout, as on `components/radio/radio.html` (the
label above one filled box, rows full width from the left edge). Not a component default: the component sets no
`align-items`, and only a rule in Orion's own layer with that one property would meet it. A temporary CI step measured
the frame at 390 (rows at the pane's edge, full width) and, with the old rule put back, the centred rows.
