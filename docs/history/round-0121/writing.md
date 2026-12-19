# Round 121: a writing guide for app states (GitHub #31)

Branch `round121/writing`, decision [0120](../../decisions/0120-words-for-app-states.md).

## What was built
- `docs/foundations/writing.md` (copied into the skill's references by the build, listed in `SKILL.md`'s reference table
  and in `docs/foundations/README.md`): the voice; labels and Title Case; empty states; errors (inline field errors, page
  and pane errors, a failed background action, offline, permission); loading (nothing, skeleton, determinate progress,
  progress on refresh, a small circular one, work that runs on); success snackbars; destructive confirmations (the
  ladder first, the headline, two or three named answers); what the checks hold.
- `docs/spec.md` §3 gets a Words section; `typography.md` points to the guide.
- Page checker: a dialog or `.s4-confirm` that asks "Are you sure?" or answers OK, Okay, Yes, No, Sure or Confirm is an
  error (`tests/fixtures/bad-confirm-words.html`, two cases in `tests/checker.mjs`). `check:words` fails the same in
  markup, with a built-in self-test.

## Template wording (words only)
Found with a throwaway scan of every Title Case run of words in `templates/*.html`, `demo/index.html` and `demo/demo.js`:
- 65 distinct labels capitalised a short word in the middle (a, the, and, to, for, with, in, on, at, as, from, into…):
  lowercased where the word is a preposition, article or conjunction ("Continue to Payment", "Notes for the Desk",
  "Search and Commands" in five templates and the Showcase). Kept: a verb's particle ("Set Up Your Bar", "Come Up for a
  Coffee", "Sign Out on the Board"), an adverb ("No Letters Yet", "Money In and Out"), names ("The Quiet Hours",
  "Paper Moon Over Leith").
- Eight questions set in Title Case became sentence case: headings ("Where should we send the tickets?", "What are you
  growing?", "Something broken?", "Going with us?", "Was this page helpful?"), suggestion chips ("How muddy is she?") and
  the "Forgot password?" button.
- Four one-sentence snackbars lost their full stop (editor, settings, sign-in).
- Two field errors that asked a question now say what to do (calendar "Pick the boat that needs a fix.", tool "Enter how
  many you are baking.").
- The progress page's "a full-screen load" for a circular progress (against the states rule: never a spinner on an empty
  page) and its "Syncing With Your Bank" label.

## Not changed, noticed
- Component reference pages and READMEs other than progress still have Title Case labels with a capitalised short word
  (e.g. the stat page's "Cash On Hand", the palette's "Search And Commands" in its README, page and CSS comment). Words
  only, for a later pass; not in this issue's scope.
