# 0145: Words at once (2026-12-26)

**Status:** Accepted (round 149)

The owner, on apps built with Orion and desktop apps most of all: they feel laggy, even on fast machines. The clicks were quick by every
number we had. What people wait for is the words, and Orion made them wait.

## What was wrong with 0116

[0116](0116-speed-you-can-feel.md) looked at the 80 ms Emerge delay and called it harmless, because a menu's first frame came in the next
paint. That was wrong: the first frame had no words in it. The same was true of a view (the old one faded for 90 ms before the new one began)
and of a menu's items (25 ms apart each). Input to next paint, the only thing 0116 measured, cannot see it: it counts a frame, whatever is on it.

`tests/words.mjs` watches the words. Every frame after the release it reads up to eight of the arriving words, how visible they are and how far they
are from where they come to rest. Words can be read once the least visible is half there and within 8px of its place. On a
desktop at full speed, with nothing else to do, it was 141 to 261 ms, and nearly as long with reduced motion, where nothing moves and there is
nothing to wait for.

## The rule

**What a tap or a key brings can be read within 100 ms of the release on a desktop, and the motion happens around it.**

- **Swap first.** A view, a tab, a page or a step takes the old one's place at once, and only the new one slides and fades in. There is no exit to wait
  for. The slide, its spring and its direction are as they were.
- **The first frame has the words.** What brings words starts two frames in (`--s4-motion-lead`, -32ms). A fade that starts at nothing
  spends its first frame on nothing.
- **Words come with their glass.** `--s4-motion-emerge-delay` is the lead now, not 80 ms, and the glass is two frames ahead of its words, so they never
  stand on the bare page. Glass still comes out of its cause, and its text still never scales.
- **A stagger is 25 ms from first to last,** however many things arrive.
- **On a touch screen the pressed control is drawn first** and the view comes in the frame after. A phone takes longer to draw a view than a pill, and
  the finger wants its answer first.
- **Reduced motion** never waited for a movement and no longer waits for a fade either.
- **A token set to 0 is 0.** The delay was read as `parseFloat(…) || 80`, so an app that wrote 0ms got 80.

What stays: the eight patterns, their springs and their energies, Emerge out of the cause, nothing that re-wraps while it moves, and the
last call wins ([0141](0141-small-faults.md)). An app that wants its glass to come well before its words sets `--s4-motion-emerge-delay: 80ms`.

`npm run test:words` holds it by frames, on a phone with a 4x slower CPU and on a desktop at 1x and 4x, with and without motion. It counts frames because
a slow machine draws fewer of them in the same time, so it fails only when Orion waited. A page with the old wait must fail it.

### Timed in a real app

A private desktop app of about 8,000 elements, on `main` before this round and after it, in turn on a quiet machine at 1440 wide, medians of
seven, in ms from the release:

| | Full speed | 4x slower CPU | Reduced motion |
|---|---|---|---|
| A view with a table | 206, now 69 | 343, now 204 | 181, now 34 |
| A view with a split | 202, now 74 | 373, now 243 | 182, now 36 |
| A page over a view | 267, now 153 | 397, now 272 | 267, now 157 |
| Back | 181, now 60 | 337, now 203 | 169, now 28 |
| The command palette | 141, now 32 | 296, now 165 | 148, now 36 |
| A row, its details beside it | 23, still 23 | 114, now 117 | 32, now 25 |

**The price.** The view is drawn in the frame that answers the tap, not in one 100 ms later, so that frame is heavier: 40 to 56 ms from input to paint
at full speed, 96 to 152 with a CPU four times slower (200 is where the web calls it slow). A touch screen does not pay it.

### What the page checker sees now

A picture taken as a motion begins must look like the page before it; what changes at once is a snap. A switch now changes its box in that first
frame, by this decision, so the box it works in, what sits below it and what fades in along with it are the switch and no snap, as they already were between
its two halves. Everything else that changes in that frame still is one: `bad-switch-bar.html`, a line over the tabs that is gone at once, must fail.
Zero percent is where each animation begins, a lead included.

## Navigation answers

`S4.app.go`, `S4.pages.open`, `S4.pages.back` and `S4.pages.home` return a promise: true once the screen can be used, false when it will not come (a later call
took over, a handler refused, no such view or page, nothing to go back to). An app had no way to know, so it guessed with a timer, and guessed long.
Breaking: `S4.pages.open` answered true or false at once, so an `if` around it needs `await`.

## Parts read together

A button group, tabs and a navigation bar each made the browser lay the page out as they were put in it. They now look with every other part,
once a frame (`S4.util.tracks`: a highlight over what is picked), and so does a top app bar looking for what it scrolls in. `test:mount` puts
every component's page in again and counts the layouts Orion's script forces: none for most, and a ceiling for the few that measure words.

## Not done

- The fade of the view that leaves is gone, not moved: there is one view on screen at any moment. A cross-fade of two whole views costs twice the
  drawing on the frames that matter most.
- A view's first show still styles the whole view. That is 0138's ground, and the app's own size.
