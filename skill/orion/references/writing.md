<!-- GENERATED copy of docs/foundations/writing.md (scripts/build.mjs). Edit the original. -->
# Writing

**Where it lives:** the words on every Orion screen: labels, empty states, errors, loading, snackbars and the questions a
dialog asks. Decision 0120 sets the rules below; it builds on the capitalisation rule in `typography.md` (decision 0001),
the placement ladder (0047), dialogs (0064, 0090) and states (0051). Nothing here changes how a component looks.

## The voice

- **Plain words, short sentences.** Say what happened and what the person can do next. One idea per sentence.
- **Name the thing.** "Bill archived", "Couldn’t load your notes", "Delete this bill?": the object the person knows, never
  "item", "record" or "data" when the app has a better word.
- **No blame, no apology, no drama.** No "Oops", "Uh oh", "Sorry", "Invalid", "Error:", "Successfully", no exclamation
  marks. The app says what is true and what to do.
- **The same word all the way through.** The button that asks, the answer in the question and the snackbar after it use
  one verb: Delete Bill, then "Delete this bill?" with Delete, then "Bill deleted". Never Delete, then Remove, then Erase.
- **Figures, not words, for numbers** ("3 bills", "$72.40", "18:00"), in tabular figures where they are compared
  (`typography.md`).
- **Typographic marks:** a real ellipsis (…) for work in progress ("Saving…") and a real apostrophe (’) in shipped text.

## Labels and Title Case

A **label** names a thing or an action: buttons, tabs, chips, menu items, nav labels, headings, pane and card
titles, column headers, field labels, an empty state’s title, a snackbar’s action. Labels are **Title Case**. A
**sentence** says something: helper text, errors, snackbar text, banners, the line under an empty state’s title, and every
**question**, a dialog’s headline included. Sentences are **sentence case** (decision 0001, `typography.md`).

What Title Case means in Orion (decision 0120):
- Capitalise every word, except in the middle of a label: **a, an, the; and, but, or, nor; and short prepositions** (as,
  at, by, for, from, in, into, of, off, on, out, over, per, to, up, via, with, vs). Those stay lowercase: "Continue to
  Payment", "Notes for the Desk", "Share with My Team", "One Change at a Time".
- The first and the last word are always capitalised ("On the Lead", "What It Runs On").
- A word that belongs to the verb is capitalised: Sign In, Set Up, Log Out, Check In, Move On ("Sign In with a
  Passkey", "Set Up Your Bar"). So is a word doing another job: "No Letters Yet", "Money In and Out".
- Names keep their own spelling: "The Quiet Hours", "iPhone", "Paper Moon Over Leith".
- **A label that is a question is a question:** sentence case with its question mark ("Forgot password?", "What are you
  growing?", a suggestion chip "How muddy is she?").

| Do | Don’t |
|---|---|
| Delete Bill | Delete bill · DELETE BILL · Delete The Bill |
| Continue to Payment | Continue To Payment · Next · Submit |
| Add to Calendar | Add To Calendar · Click Here |
| Where should we send the tickets? (a heading that asks) | Where Should We Send The Tickets? |

**Buttons say what they do.** A verb, then the thing when it is not obvious from where the button sits: Save Draft, Send
and Solve, Add Bill. Never OK, Yes, No, Submit, Confirm or Click Here. The page checker warns on a label that is not
Title Case (`label may not be Title Case`).

**Title Case is an English habit.** In another language a label takes that language's own case: French, Spanish, Italian, Portuguese and most
others write it as a sentence (Marquer comme payé, Marcar como pagado), German keeps the capitals of its nouns (Rechnung hinzufügen, Als
bezahlt markieren), and Arabic, Bengali and Japanese have no capitals. The page checker goes by the nearest `lang`; put `translate="no"` on a
name in a label (`Ouvrir <span translate="no">Google Drive</span>`), so its capitals are read as a name's.

## Empty states

What a list, table, pane or search shows when it has nothing (`.s4-empty`, inside `.s4-states`; decision 0051). Three
kinds, each with a **title** (a label, Title Case), **one sentence** (sentence case) and at most **one action**:

| Kind | Title | Sentence | Action |
|---|---|---|---|
| First use | No Bills Yet | Bills you add or forward to your inbox show up here. | Add Bill |
| No results | No Tickets Match | Try a customer’s name or an order number. | Clear Search |
| Done | All Caught Up | Notes you write this week show up here. | none |

- **Do** say what will appear here and how it gets here. **Do** offer the one action that fills it, named like any button.
- **Don’t** blame ("You haven’t added anything"), joke, or apologise. **Don’t** show an empty state while loading: that is
  a skeleton (below). **Don’t** put an illustration where an icon will do.
- For no results, keep the search and filters in view and offer to clear them; say what was searched where it helps
  ("No bills match “staples”").

## Errors

Say what failed in plain words, then what is safe or what to do. Never a code alone, never a dialog for an error the person
can retry (decisions 0047, 0064).

**Inline field errors** (`.s4-form`; decisions 0024, 0043, 0051). One sentence under the field, in its supporting text, with
`aria-invalid="true"`; the field keeps its normal fill and the words carry the error. Shown when the person leaves the
field or sends the form, never while they type; the cursor is never moved to the field (0049).

| Do | Don’t |
|---|---|
| Enter the card number. | Required · This field is required. |
| A card number is 13 to 19 digits. | Invalid input. |
| That doesn’t look like an email address. Check for the @. | Error: email format. |
| Book by 18:00 so the boat is back before dark. | Value out of range! |

Say how to fix it: "Enter…", "Pick…", "Use month and year, like 08/28." A limit says the limit ("At least 80 g each").

**Page and pane errors** (`data-when="error"` in `.s4-states`). Where the content would be, an empty state with the
`error` icon: a title that says what failed (Title Case: "Couldn’t Load Your Notes", "Couldn’t Reach the Web Shop"), one
sentence about what is safe ("The connection dropped while loading. Nothing was lost."), and **Try Again** (`data-retry`).

- **Do** say what is still fine ("Nothing you changed is lost", "Tickets still work").
- **Don’t** say "Something went wrong", show a stack trace or a bare status code, or open a dialog.
- A **background action** that failed (a sync, a send) is a snackbar with **Retry**: "Couldn’t sync 3 bills. Check your
  connection."

**Offline** (`data-offline="auto"`). Keep showing what was loaded, with one banner (`.s4-banner`, `role="status"`) that says
what happens to changes: "You’re offline. Notes you change are kept and sent when you’re back." Never blank the content.

**Permission.** Two different things:
- **The app needs one from the person** (the camera, notifications, location, access to a file): the app asks only when
  the person does the thing that needs it, as a question with named answers (below). When nothing on screen asked, it is
  the bottom card (0090). Headline "Allow Lanternfish to use your camera?", answers Cancel and Allow.
- **The person lacks access** (a shared file, an admin page): an empty state in place, saying who can give access, with
  the one action that asks for it: "You Don’t Have Access" / "Ana owns this file. Ask Ana to share it with you." /
  Request Access. Never a dialog, never a dead end.

## Loading

Pick the lightest thing that tells the truth (decisions 0042, 0051; `components.md`: States, Skeleton, Progress):

| What is happening | Show | Words |
|---|---|---|
| Usually under a second | Nothing for the first 300ms; then the skeleton or progress below | none |
| A list, table or pane loads and you know its layout | **Skeleton** rows shaped like the content (`data-rows`) | none: `aria-busy` says it |
| You know how far along it is (an upload, an import, an export) | **Determinate progress** (linear), with the figure beside it when it means something | a label: "Uploading Receipts", "3 of 12" |
| Refreshing something already shown | Keep the content; a **linear progress** at the top of the area | none |
| A small thing is working: a button you pressed, a row, a card corner | **Circular indeterminate progress** in that spot | the button keeps its label, or reads "Saving…" |
| Work you started that runs on (a sync) | A snackbar or status text: "Reconnecting Savings…" | a sentence with … |

- **Never a lone spinner on an empty page**, and never more than one indeterminate indicator on a screen.
- **Never "Loading…" as the only content**: a skeleton already says it, and a progress has its label.
- Label progress with what is happening, as a label: "Uploading Receipts", "Syncing with Your Bank".
- Remove the indicator when the work is done; the content or a snackbar says it finished.

## Success: snackbars

After an action that already happened (`S4.snackbar`; decision 0047: do, then offer Undo):

- **The thing, then what happened, in the past tense:** "Note archived", "Bill deleted", "Moved to Done", "3 notes
  starred". Sentence case.
- **One sentence has no full stop; two sentences both end in one:** "Note archived" · "Signed out. Your recordings stay on
  this phone until you sign in again."
- **One action, one word or two, Title Case:** Undo, View, Retry, Open, Reopen. Undo whenever the action can be undone.
- **Don’t** say "Successfully", "Done!" or "Your note has been archived successfully." **Don’t** confirm what the screen
  already shows by itself (a switch that turned on), unless the snackbar carries Undo. **Don’t** use a snackbar for an
  error that needs a decision or a message that must stay: that is a banner or text in place.

## Destructive confirmations

**First, the ladder** (decision 0047): if the action can be undone, **do it and offer Undo**; if it needs a word in place,
the button turns into its question (`.s4-confirm`, "Remove this tag?" Keep / Remove). A **dialog** asks only what the app
cannot go on without: deleting for good, leaving unsaved work, a permission (0064). It hangs from the button that asked,
or is the bottom card when nothing on screen asked (0090).

**The headline is the question, about the thing, in sentence case:** "Delete this bill?", "Discard this draft?", "Delete
your notebook?". Under it, one or two lines of what happens: "Staples, $72.40. It goes from every device and can’t be
undone."

**Two answers, rarely three, each named by what it does** (decisions 0064, 0090):

| Question | Answers, in order | |
|---|---|---|
| Delete this bill? | **Cancel** · **Delete** | Delete is `tonal` + `error` (Orion fills it, 0141), the same verb as the button that asked |
| Discard this draft? | **Keep Writing** · **Discard** | the answer that changes nothing may say what stays ("Keep …") |
| Leave without saving? (a way to save exists) | **Cancel** · **Discard** · **Save** | three answers only here; Save is filled |
| Allow Lanternfish to use your camera? | **Cancel** · **Allow** | Allow is filled |

- The answer that changes nothing comes first and is **Cancel** (or "Keep …" naming what stays), `tonal`. Escape, Back and
  a click outside answer it.
- **Never "Are you sure?"**, never OK, Yes, No, Sure or Confirm as an answer, never one answer, never a form (0064).
- Don’t repeat the headline in the answers ("Yes, Delete This Bill"): the verb is enough.

## What the checks hold

- **Page checker** (`node skill/orion/scripts/check.mjs`): a dialog (`.s4-dialog`) or inline confirm (`.s4-confirm`)
  whose headline asks "Are you sure?" or whose answer reads OK, Okay, Yes, No, Sure or Confirm is an error (decision
  0120; known-bad page [`tests/fixtures/bad-confirm-words.html`](https://github.com/4RK0S4H4/Orion/blob/main/tests/fixtures/bad-confirm-words.html)). A dialog with one answer or a form is an error (0064). A
  label that is not Title Case is a warning.
- **`npm run check:words`**: the same answers and "Are you sure?" written in a dialog’s markup in the docs, the skill, the
  component pages, the templates and the Showcase fail (with a built-in known-bad case).
