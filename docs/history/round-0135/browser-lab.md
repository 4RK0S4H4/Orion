# Round 135: the Browser Parts lab (GitHub #36)

Phase 2 of [`docs/plans/browser-parts.md`](../../plans/browser-parts.md), from the owner-requested review of 2.2.0 and
2.2.1. A lab only: nothing in components, tokens or decisions changed. The build (phase 3) waits for the owner's answers.

## The lab
[`explore/native-chrome.html`](../../../explore/native-chrome.html), two questions, option A first and recommended
(CLAUDE.md's lab rules), a Notes field under each, Copy Answers at the end.

1. **Scrollbar behaviour.** A (recommended): a thin round pill that appears where you point or scroll, with no track.
   B: always visible, quiet. C: the system scrollbar, tinted.
2. **Text selection color.** A (recommended): the accent's selection tone (`secondary-container`, the soft tint selected
   rows wore before 0124); the card says it bends 0124's "neutral for what you pick". B: the strong neutral of 0124.
   C: the system's.

An iPhone draws no classic scrollbar, so each question 1 card shows a **recording** made in Chromium with the classic
scrollbars of Windows and Linux, in dark mode, under a slider to drag through it and a Play button (`explore/lib/clip.js`,
built from Orion's icon button and slider). The same scene is live under it, for a look on a computer. Question 2 shows
pictures of one real selection (light and dark; a green accent and Mono) with the scene live under them.

## The fade proof (CI, Chromium, classic scrollbars)
Each way was a 2s linear transition from white to black, sampled on screen every ~150ms (`capture.mjs`, part 1):

| Way | Fades in | Fades out |
|---|---|---|
| A registered color (`@property`) on the scroller, transitioned; the thumb paints `var()` | yes (251, 232, 213 … 0) | yes |
| A transition on `::-webkit-scrollbar-thumb` itself | no (255 throughout) | no |
| The standard `scrollbar-color`, transitioned | yes | yes |
| The registered color, turned on by an attribute (as "while it scrolls" is) | yes | yes |

So A's pill fades in and out in State and 0093 holds for that. The step to the firm paint, when the pointer is on the bar
itself, uses the thumb's own `:hover`, and nothing on the thumb animates: that step is instant in A and B, and the lab says
it bends 0093.

**Where a thumb's own state matches** (part 1, "h" cases; 0 means the hover paint showed): a plain
`.x::-webkit-scrollbar-thumb:hover` and `:active` match; so does `body .x` and two classes on one compound. Behind
`:root `, `:root:is(...)` or an attribute on `:root` they never match. The lab's rule is written on the scroller's own
class (four times, so it outweighs the resting pill's `:root:is(...) .nc-scroll` rule); the capture proves it (h11) and
reads the pill in the clip: quiet 6px at gray 104 off the bar, firm 8px at gray 156 on it (dark, A and B; C's system
thumb 131 to 178).

## The numbers on the cards
Measured from the tokens in Chromium (`capture.mjs`, part 4; WCAG contrast). The pill is `on-surface` at 38% (quiet) and
62% (firm) over what it sits on; C's tint is 50%. Glass is measured over a pure white and a pure black backdrop.

| | Light page | Dark page | Worst on glass |
|---|---|---|---|
| Quiet pill (A, B) | 2.41 | 3.16 | 2.11 |
| Firm pill | 5.02 | 6.69 | 3.50 |
| C's tint | 3.41 | 4.76 | 2.78 |

Selection: A with green 1.29:1 (light) and 1.72:1 (dark) from the page, words 13.18 and 8.65; A in Mono 1.45 and 2.01,
words 12.34 and 8.19. B 2.17 and 2.01, words 8.27 and 8.19 (7.63 and 7.22 on a pane).

## Files
- `explore/native-chrome.html` (the lab), `explore/native-chrome-frame.html` (the scene: real Orion components;
  `?s=scroll|select&theme&seed&q1&q2&cursor`), `explore/native-chrome.css` (the drafts, scoped to `data-nc1`/`data-nc2`).
- `explore/lib/clip.js` (a recording with a scrubber), `explore/lib/native-chrome-clips.js` (generated: frames and
  captions), `explore/img/native-chrome/` (54 frames as WebP, a frame that looks like the one before reuses its file, and 8
  selection pictures; 1.4 MB).
- `explore/lib/questions.js` (`native-chrome`), `tests/lab-answers.mjs` (the lab is in the default list).
- How the recordings were made: `capture.mjs` ran in CI on a throwaway branch with classic scrollbars and printed every
  frame into the job log (artifacts cannot be downloaded where the lab is built); `decode.py` turns the log into JPEGs and
  `assets.py` into the WebP files and `native-chrome-clips.js`. The branch is deleted.

## Not verified
- The page checker fails the lab, and also `explore/review-mono-selection.html` (a lab that passed before), in its 1280
  light pass with scrollbars (round 131): "FAB folding or unfolding, 0%", every box 15px narrower, as if the picture
  before the fold had no page scrollbar. The page itself keeps its scrollbar throughout (measured: 1265 of 1280 at load,
  with the FAB in view and after the fold). This is the checker's, not the lab's; reported to the main session.
- iOS Safari only partly honours `::selection`; question 2's pictures are Chromium's.
