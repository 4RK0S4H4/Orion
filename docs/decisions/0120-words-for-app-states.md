# 0120: Words for app states (2026-12-19)

**Status:** active. Built in round 121 for GitHub issue #31 ("Writing guide for app states"). Builds on 0001 (Title Case
labels, sentence-case sentences), 0047 (do, then offer Undo), 0051 (states), 0064 and 0090 (a question and its answers);
none of them changes.

## What was missing
Orion said "Title Case for labels, sentence case for sentences" and the dialog page said "answers named by what they do,
never OK". Nothing said which small words stay lowercase in Title Case, how an empty state, an error, a loading state or
a snackbar reads, or whether a heading that asks something is a label or a question. The templates showed it: "Continue
To Payment" next to "Continue to Payment"-style labels (about 75 labels capitalised a short word in the middle, about 150
kept it lowercase), questions set in Title Case ("Where Should We Send The Tickets?") and snackbars with and without a full
stop for the same kind of sentence.

## Decision
1. **The writing guide** is `docs/foundations/writing.md`, copied into the skill as `references/writing.md` and listed in
   the skill's reference index. It has short do/don't examples for the voice, labels, empty states, errors (field, page,
   offline, permission), loading, success snackbars and destructive confirmations.
2. **Title Case:** every word capitalised except, in the middle of a label, a, an, the; and, but, or, nor; and short
   prepositions (as, at, by, for, from, in, into, of, off, on, out, over, per, to, up, via, with, vs). The first and last
   word, a word that belongs to the verb (Sign In, Set Up), a word doing another job ("No Letters Yet") and names keep
   capitals. This is the majority use in the templates and the word list the page checker already allowed lowercase.
3. **Every question is sentence case**, a heading or a button that asks included ("Where should we send the tickets?",
   "Forgot password?"). The page checker's Title Case warning already skipped text ending in a question mark.
4. **Snackbars:** the thing, then what happened, in the past tense; one sentence has no full stop, two both end in one.
5. **A question asks about the thing and names its answers:** never "Are you sure?", never OK, Okay, Yes, No, Sure or
   Confirm as an answer. The answer that changes nothing is Cancel, or "Keep …" naming what stays (the Showcase's "Keep
   Writing"); three answers only for unsaved work that can be saved (Cancel, Discard, Save).

## Proof
- The page checker fails a `dialog.s4-dialog` or `.s4-confirm` whose headline asks "Are you sure?" or whose answer
  (`data-close`, `data-confirm-close`) reads one of those words: `tests/fixtures/bad-confirm-words.html` (a dialog
  asking "Are you sure?" with No and Yes, an inline confirm answering OK), two cases in `tests/checker.mjs`.
- `npm run check:words` fails the same written in markup (a dialog headline or confirm text with "Are you sure", a
  `data-close` or `data-confirm-close` button labelled OK, Yes or No) in the docs, the skill, the component pages, the
  templates and the Showcase; its built-in known-bad cases must all be caught and named answers must not be.
- No page in the repo had such a question before the rule, so nothing else changed for it.

## Not checked by a machine
Title Case's small words (the checker cannot tell a preposition from a verb's particle), sentence case in questions, and
the snackbar full stop. The guide carries them; the page checker's existing warning on labels that look sentence case
stays a warning.
