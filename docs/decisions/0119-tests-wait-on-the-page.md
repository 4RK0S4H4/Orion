# 0119: Tests wait on the page, not on the clock (2026-12-19)

**Status:** built in round 120 for issue #30 ("Steady CI: deterministic motion clock, no timing races, faster workflow"),
which the owner listed in the plan of 2026-12-19. A rule for Orion's own tests and the page checker; it changes nothing an app
sees. Refines how the mid-motion check (issue 70, rounds 0067 and 0072) and the slider's 120ms (0096) are measured.

## Why
Most red CI runs were races in the tests, not bugs: a fixed sleep after an action guessed how fast the runner was. On a
loaded WebKit or Firefox runner the guess was short (a dialog "did not open", a panel "did not close", a tap that the page
saw as a 450ms hold stepped a number field twice), and everywhere else it was long (about 280 fixed sleeps, many run
hundreds of times a job). A red run has to mean a real bug, or nobody believes the red runs that are.

## The rule
1. **After an action, a test waits until the page holds still, never for a fixed time.** `quiet(page)`
   (`skill/orion/scripts/quiet.mjs`) waits until no animation or transition is running or about to run (paused ones and
   loops do not count), no timer of a second or less that the page set is still to fire (Orion's motion ends by such a
   timer; Emerge's way out has one between its two steps), no clipboard write is on its way, and that held for two frames
   in a row. The timers are counted by a wrapper round `setTimeout` that an init script puts in before the page's own
   scripts; every call still goes to the browser's timer. Its limit (5s) is a ceiling, never a pause. In a check that runs
   inside the page, `window.__s4quiet.idle()` is the same wait.
2. **A state check waits on the state.** "The dialog opened", "the folder is open", "the warning arrived" are waited for
   (`until(page, fn)`, 5s at most) and then read, not read once after a pause.
3. **A timing promise is measured from the page's own events.** The slider's 120ms is timed from the pointerup the page
   got; a number field's "a tap steps once" knows how long the press was from the page's own pointer events (held 450ms,
   repeating is the design). A failure says what the page heard (the slider: each value, the release, each glide).
4. **Motion is looked at on a held clock.** As before, the mid-motion check pauses every animation a step starts and seeks
   it (`getAnimations()`, `currentTime`); it never calls `quiet()` while a motion is held, because Orion's motion re-arms a
   short timer for as long as its animations are paused.
5. **What stays fixed is a gesture.** A press held for a while (the switch knob held 600ms, a button pressed to read its
   pressed shape, a drag held mid-way) is the input itself, not a wait; `quiet()` there would outlast the 450 and 500ms
   long-press timers of the direct and desktop packs. And the 120ms between the mid-motion check's two pictures is the
   interval of a loop that repeats until two pictures agree.
6. **Never weaken a check to make it steady.** Every known-bad page in `tests/fixtures` still fails (`npm run test:checker`).

Every sleep in `tests/*.mjs` and `skill/orion/scripts/*.mjs` on `main` before this round, and what became of it, is listed in
[`docs/history/round-0120/ci-audit.md`](../history/round-0120/ci-audit.md).
