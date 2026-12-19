# Round 120: steady CI (issue #30)

Branch `round120/steady-ci`, decision [0119](../../decisions/0119-tests-wait-on-the-page.md). Tests and workflow only: no
component's behaviour changed. The list of every former sleep is [ci-audit.md](ci-audit.md).

## The evidence: what made CI red
The 30 newest failed runs (2026-12-14 to 12-17) split into real failures (every job red at once: a build, a budget, a check
that the round then fixed) and single red jobs in WebKit or Firefox. The single ones, from their logs:

| Check | Engine | Runs | What it was |
|---|---|---|---|
| the slider's thumb "not on its last stop 160 to 210ms after release" | WebKit | 5 | a glide on Ink, see below |
| "color field: Escape did not close the panel" | Firefox | 1 | one look after a fixed wait (Emerge's way out has a timer between its steps); fixed in round 115 with a wait, now `until` |
| "period switch did not change its texts" | WebKit | 1 | the same; fixed in round 115, now `until` |
| "dialog tl-new did not open" | Firefox | 1 | one look after a fixed wait; now `until` the dialog is open |
| "number field: the arrow key did not step back (17 -> 16, expected 15)" | Firefox | 1 | the click's pointerup reached a loaded page more than 450ms after its pointerdown, so the stepper repeated, as it should for a hold; now judged by the press the page saw |
| "aafcdc breaks across lines" (a copy box) | Firefox | 1 | read before the page held still; now after `ready()` |
| mid-motion "rail moving back, 0%: snap" | Firefox | 1 | the check's held frame was not the motion's 0%: see "The rail snap" |

## What changed, per suite
- **`skill/orion/scripts/quiet.mjs`** (new): `quiet`, `ready`, `until`, `frame`, `arm`, and `window.__s4quiet.idle()` in the
  page. What `quiet()` waits for is in decision 0119.
- **`tests/suite.mjs`**: `settle()` is `quiet()` (it was a floor of up to 160ms, a wait for animations, then 120ms more);
  desktopKeys' 260ms too. State checks wait on the state: a dialog, an expand and a site panel opening, the tree's Right and
  Left, mod+comma's view, the on-this-page contents' last link. Sideways scroll while views switch is read every frame until
  the page holds still (it was eight looks 30ms apart). The number field's tap is judged by the press the page saw. Every
  in-page sleep is `idle()`. Only the press held in `pressAudit` stays fixed.
- **`tests/reach.mjs`**: every settle and post-load wait is `quiet()` or `ready()`, the page armed before it loads.
- **`tests/checker.mjs`**: the page checker runs three fixtures at a time (frame-timed ones alone, after); a console
  warning is polled for in Node; "a bad dial value changes nothing" is read once the page is idle.
- **`tests/copy.mjs`, `group-labels.mjs`, `nav-labels.mjs`, `back.mjs`, `follow.mjs`, `fit.mjs`, `chip-scroll.mjs`,
  `lab-answers.mjs`, `layout.mjs`, `lean.mjs`, `regress.mjs`, `frames.mjs`, `frames-slider.mjs`, `custom-face.mjs`,
  `network.mjs`**: the same tools; the copy icon's mid-motion read happens as soon as the icon is the check; the pill's
  1.8s hold is waited for, not slept through.
- **The page checker's audits** (`check.mjs`, `midmotion.mjs`, `slider.mjs`, `cursor.mjs`, `question.mjs`, `swap.mjs`,
  `inklabels.mjs`): the same tools. The slider's fast drag records until the page has drawn well past the landing and, when
  it fails, prints what the page heard. The mid-motion check also holds what the step started after its collection.
- **`tests/pages.mjs`** (new, `npm run test:pages`): two pages at a time. **`tests/pool.mjs`** (new): the runner both use.
- **`tests/stress.mjs`** (new): one check again and again, to show a race as a rate.

## The workflow
- WebKit and Firefox run in four shards each (were three). WebKit's dial presets are shared out among its four shards and
  the slider and motion frames run in its fourth, so the `webkit-extras` job is gone (one job fewer, 15 heavy jobs).
- The composite action caches the `.deb` files of the system libraries by runner image, engine and Playwright version, and
  puts them back in apt's cache before `playwright install --with-deps`: the Ubuntu mirror sent them at 128 kB/s in two of
  the four Chromium jobs of the last green run on `main` (3 minutes each).

## Wall time
Before, the last green runs on `main` with no queue (`b96218c`, `00be03a`): 13.5 and 12.7 minutes from start to end, the
longest job a Firefox shard (13.1 and 12.3 minutes: its suite about 4.5 minutes and its reach passes 6.8 to 7.5), then the
checker proofs (10.9 to 11.2 minutes) and the page checker (9.3); 117 to 127 job-minutes in 16 heavy jobs. With
CI shared by several builders this round, a run's start-to-end time was mostly queue, so the numbers that compare are the
jobs': the longest job is now 8.2 to 9.3 minutes (a WebKit shard: suite, reach passes and its quarter of the dial presets),
the checker proofs 5.7 (`test:checker` 615 to 315 seconds), the page checker 4.1 (`test:pages` 514 to 192 seconds),
`site-misc` 2.8 (4.3), a Firefox shard 6 to 8.5; 94 to 98 job-minutes in 15 heavy jobs. With no queue the run should end in
about 9 minutes instead of 13. Measured once with no queue (run 50507958735, attempt 1, after the merge of round 117's
speed job): 11.7 minutes start to end, the longest job now round 117's `speed` (11.2 minutes, new in that round); of the
jobs that were there before, the longest was a Firefox shard (9.3 minutes, was 13.1), so without `speed` the run ends at
about 9.8 minutes (was 12.7 to 13.5). 113 job-minutes with `speed`, 102 without (was 117 to 127). The system libraries came from the cache: the Playwright step took 18 to 51 seconds in every
job (it took 3 minutes in two jobs of the run before, when the mirror was slow).

## The rail snap (Firefox)
The one red run (2026-12-16, Firefox, `components/base/themes.html` at 1280 light) said "rail moving back, 0%: something
changes at once" at a strip 7px wide just outside the collapsed rail's edge. Since the check printed the rails' widths
(2026-12-17) it had not come back in CI, so `tests/stress.mjs --what=rail` ran the rail's motion again and again in Firefox,
four at a time to load the runner like the suite does: 25 runs one at a time and 32 four at a time, then 64 and 64 four at a
time. Under load it came back in 2 to 3 runs of 64, and the note now says what the rail's own transition was doing:

    rail widths 72 (computed 72px) at rest, 82.5 moving width paused at 0ms from 72px to 240px (computed 82.5167px) held

The rail's width transition **starts at the rest width (72px)**: the product moves from where it was, it does not jump. The
check had paused it and put it at 0ms, yet Firefox drew it later on (76 to 87px): the "0%" picture was not 0%. **A check race,
not a product snap.** The mid-motion check now puts a held animation's time again once it is ready (Firefox under load had it
still pending) and once more after a frame, before every picture: under the same load it came back in 1 run of 128 (was 4 of
128), again with the transition paused at 0ms from 72px and drawn at 76px. An earlier try that also held animations the step
started after the check's collection never fired (nothing joined late in 128 runs) and was taken out.

**Still open:** in Firefox under four-fold load, about one rail motion in 128 is drawn a few pixels past the time the check
held it at. The suite runs that motion twice per Firefox page run that has a rail; if it shows again, the note names the
rail's transition and its computed width, so it reads as this and not as a product snap. A further step would hold the rail's
width by a style the check sets for the picture, which is more than this round should do to a check.
## The slider's landing (WebKit)
The five red runs (2026-12-16 and 17) said the thumb was on its last stop 160 to 210ms after release. All five came before
round 115 timed the 120ms from the pointerup the page got instead of from when the test sent the release; on a loaded runner
the release reached the page 150ms or more after it was sent. The fast drag now prints what the page heard when it fails.
In this round's stress runs (`tests/stress.mjs --what=slider`, WebKit, 65 runs, 40 of them four at a time) the thumb landed
9 to 13ms after the page's pointerup every time; the last value arrived 2 to 4ms before the release, so there was no glide
to the last stop. **A check race, already fixed; not a product bug.** "The value shows twice while held" (WebKit) read the
row's value 300ms into its fade: it now waits until the fade has ended (24 stress runs four at a time, none failed).
