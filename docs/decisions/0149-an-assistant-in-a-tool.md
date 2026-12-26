# 0149: An assistant in a tool (2026-12-26)

**Status:** Accepted (round 155). Extends the chat (`.s4-thread`, `.s4-composer`); keeps 0049 (no cursor from a script), 0064 and 0120 (questions) and 0145 (words at once); uses 0099 for the budget.

Many tools have an assistant now. An Orion chat could not follow an answer while it was written: with 1,500 words over seven seconds the page stayed at the top of 4,102 px, nothing was announced, and
nothing could stop it. Each app would have written that itself, and the parts that go wrong quietly (safety, screen readers, a tap at the wrong moment) are the ones easily left out.

## What it is

`.s4-assistant` stands around the chat's own thread and composer. `S4.assistant(el, { ask })` hands the app's function the question and an `answer`; the app writes text, steps and sources to it, or a
stream. **There is no service, address or key in Orion**, and no name of one.

- **It follows and lets go.** The end stays in view while the person is at it. The first scroll up ends that, and Latest is the one way back.
- **Text from a model is never HTML.** A small reader turns a part of Markdown into a tree of a few known elements and text nodes. While an answer is half there, a mark is read as what it will be or waits,
  so nothing on the page is taken back. Links are web and mail addresses only and say where they go when their words name another site. Pictures are their words, since loading one would tell its owner.
- **Stop stands where Send was**, so the finger and the focus are there already. Words stay; "Stopped" is written, not colored.
- **Approval is content, not a dialog.** 0064 keeps dialogs for what the app cannot go on without; here everything else can. The card has the whole message or consequence, who and how much, and two answers
  named by what they do. The choice and its time stay as a record.
- **A screen reader hears sentences.** The thread is no live region. A quiet region of its own gets whole sentences every three seconds, code and tables by their size, and the end once.
- **It is said in words.** No sparkle, no glow, no second accent.

## A question that waits

While a question waits nothing runs, so the composer is for writing again and the line says "Waiting for your answer". A new message leaves the question undone and the record says so. Enter in the
composer never answers it.

A press of a pointer counts only when it began after the card had stood still for half a second: the card arrives in a thread that moves, and a finger may be on its way to something else. **A press that does
not count is not lost in silence:** the line says "That press did not count: the question had only just come. Press again to answer.", and it is announced. A key, and a screen reader's own action, count at
once: the focus never goes to the card by itself, so whoever presses there went to that button. The buttons are never called unavailable.

## One order of declarations

The full stylesheet had 0.7 KB left and the pack adds twice that. The room was made in `scripts/minify.mjs`: a rule's declarations stand in one order, so gzip finds the same runs again. Order decides
which declaration wins, so the build moves a line only where it is certain:

- Every property is in one family with everything it can override, reset or stand in for: a shorthand and its parts, logical and physical, prefixed and plain, a line and the fallback above it.
  **A family keeps the sequence it was written in**, so whichever lines a browser drops, the same one wins, in every state and mode.
- A property in no family leaves its rule as written. `font`, `all`, `grid` and `line-clamp` are left out on purpose.
- The build compares every rule before and after and stops on a difference. `test:minify` refuses 26 known-bad swaps, reads all 2,900 rules again, and asks three browsers what each property sets, to show
  that no two families share anything.

Writing `inline-size` as `width` would have saved more. It was tried and dropped: it is not the same in vertical writing.

## Where it bends a rule

- A question before something final is a dialog everywhere else in Orion. In an assistant it stands in the thread.
- Two filled buttons could meet, Send's and the approval's. While an answer runs or asks, Send is neutral, so the approval has the accent.
- The answers of an approval wait half a second for a pointer. Nothing else in Orion does.
- The template marks the row a source stands for by inverting it, as the open row of a list is (0143), in the app's own stylesheet.

## Size

The pack is 13.7 KB (2.1 css, 11.5 js), budget 15 (plus 10%, as every pack). The full script's limit grew by what the pack adds to it (0099), 10.9 KB, from 157.6 to 168.5. The full stylesheet's limit stayed at 71.4;
core (css 41.8 to 41.5) and site (43.8 to 43.4) became smaller.

## Not done

- Pictures and files in a question, speech, and several conversations beside each other: the app's, or a later round's when an app needs them.
- A real service, a real screen reader and a real phone's keyboard were not tried: the tests make the streams, read what is announced, and take the keyboard's space away.
