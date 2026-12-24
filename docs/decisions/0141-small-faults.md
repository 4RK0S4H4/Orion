# 0141: Small faults, and the rules they showed were missing (2026-12-24)

**Status:** built in round 151 for Orion 3.0, from the 3.0 reviews and GitHub #39, #44, #47, #48, #49, #50 and #51. Plain fixes
are in the CHANGELOG; this record holds only what became a rule.

## 1. Navigation: the last call wins

**The fault.** `show()` looked at which view was not hidden to learn where the app was. While a change is running, the view
being left still shows and the one arriving is still hidden, so a second click on the first item read as "already there" and
returned, and the first change went on to show the other view (#51, traced: at 40 ms the second click made no change at
all, and the swap to the other view came 60 ms later). `S4.pages.open` read the same thing and kept its own animation, so a
page opened right after a view change stood beside the view (#50). Back asked for and overtaken by a click had the same
cause, with the browser's `popstate` arriving last.

**The rule.** An app's views and pages are one stage: one screen it is heading to, set at once, and one change running at a
time. A later click, call or Back takes over, from where the motion stands. Once it settles the screen, its title, the
highlight, the address and the focus agree.

- Back and the browser's `popstate`: the screen follows the address by the entry's own name and id. Something asked for
  after Back and before its `popstate` stays on screen, and the address goes to it.
- `S4.app.go` writes the address at once, not through the link's own click a moment later, and also for a view with no
  navigation item (in an app whose navigation has links to `#view`).
- A click on the highlighted item shows its view when a script had put another one up.

**Proof.** `tests/navigate.mjs`: the steps of both issues and random sequences of clicks, calls and Back, 0 to 300 ms
apart, with and without reduced motion, on a rail, in a desktop window and on a phone.
