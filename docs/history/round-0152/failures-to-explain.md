# Test failures to explain, not to rerun

For round 152. Each failed once in CI on a commit that did not touch the part it tests. Find out whether the page or the test is
wrong: a slow machine shows people's slow computers too.

| When | Job | What it said |
|---|---|---|
| 2026-12-24, `407908b1` | suite chromium 4/4 | `components/desktop/desktop.html`, phone, dark: menu closing at 0%, "something changes at once (snap)" at 273,383, 28x9, in the example board |
| 2026-12-24, `74881315` | site-misc | dark: the selected tab's copy ("Due") sits 2.1px off its tab. If the ink's copy is placed before the font or the final width is in, a person sees it too |
