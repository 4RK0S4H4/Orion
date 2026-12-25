# Test failures to explain, not to rerun

For round 152. Each failed once in CI on a commit that did not touch the part it tests. Find out whether the page or the test is
wrong: a slow machine shows people's slow computers too.

| When | Job | What it said |
|---|---|---|
| 2026-12-24, `407908b1` | suite chromium 4/4 | `components/desktop/desktop.html`, phone, dark: menu closing at 0%, "something changes at once (snap)" at 273,383, 28x9, in the example board |
| 2026-12-24, `74881315` | site-misc | dark: the selected tab's copy ("Due") sits 2.1px off its tab. If the ink's copy is placed before the font or the final width is in, a person sees it too |
| 2026-12-24, `74881315` | speed | Showcase, wheel through a virtual table: 7 long tasks, 375 ms, against 102 ms for the plain table on the same machine, with the same 64 restyles and 8 layouts. Fits GitHub #55 (`paint()` reads sizes right after writing rows), so round 148 should make it go away; if it does not, look again |
| 2026-12-25, `24486f33` | speed | Showcase, wheel through a list: 30.7 ms of style against 16.7 ms with the system scrollbar, the same 19 restyles; green on a rerun, and on the same shipped files one commit earlier. The limit compares two short timings: count instead |
| 2026-12-25, `3f626ba0` (notes only) | suite chromium 4/4 | the same as `407908b1`: desktop.html, phone, dark, menu closing 0%, 28x9 at 273,517. It is the All Tabs menu of the tab strip (button 262 to 294, menu about 180 to 293 wide), so the spot crosses the menu's right edge. Passed 3 of 3 locally; look at the glass over the white button under it, and at the focus coming back to the button |

Also for this round: the suite's corner audit takes opaque black, `rgb(0, 0, 0)`, for transparent, so it misses square black corners.
`test:lean` and `test:layout` fail on `main` and do not run in CI: fix them and run them there.
The page checker gives three false "selected text" warnings on `templates/data-table.html` and `templates/dashboard.html`. A chart's
readout comes and goes without its Emerge, because base's `[hidden]` rule wins over it.
