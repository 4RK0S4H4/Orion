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

## A Firefox mid-motion report the wording set off
The first CI run failed twice in Firefox (desktop, light) on `templates/list-detail.html`: the ticket menu's "Hand to
Billing" item showed an 18x11 block that differed between the held end of the menu's Emerge and the page at rest ("late"
on opening, "snap" on closing). Main passed with "Hand To Billing" and "Merge With Another". The likely cause: the menu is
as wide as its longest item and hangs from its button's end edge, so a new label width puts the menu at a new fractional
x, and Firefox places text at a fractional x differently in a transformed layer than at rest; "Billing" (four upright
strokes side by side) is the one word where the shift joins into a block of 80 pixels. The longest item became "Merge with
Another Ticket" (a clearer name, and a new width). Not proven, no browser here: for #30, a menu at a fractional x can
trip the mid-motion check in Firefox; `S4.position` rounding to whole pixels would remove the cause.

## Not changed, noticed
- Component reference pages and READMEs other than progress still have Title Case labels with a capitalised short word
  (e.g. the stat page's "Cash On Hand", the palette's "Search And Commands" in its README, page and CSS comment). Words
  only, for a later pass; not in this issue's scope.
