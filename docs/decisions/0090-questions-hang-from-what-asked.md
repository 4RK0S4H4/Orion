# 0090: Questions hang from what asked them (2026-12-09)

**Status:** accepted. The owner picked A (Anchored) in the Dialogs and Motion lab
(`explore/review-dialogs-motion.html`, 2026-12-09) and left the polish to us. Amends [0064](0064-calm-dialogs-docked-glass.md);
[0047](0047-placement-ladder.md) and [0089](0089-back-puts-the-open-layer-away.md) stand.

## What the owner said
"The concept of dialogue boxes feels awkward and where they pop up." Then, after the lab: "For dialogues I'd say I like anchored."

## The rules
1. **The placement ladder still comes first** (0047): act and offer Undo, or confirm in place, before asking anything.
2. **A question a button asked hangs from that button.** Delete for good, discard a draft, remove access: the question
   is a small floating glass card next to the button, aligned to it like a menu (below it, flipping above or to the side to
   stay on screen). It comes out of the button (0091) and goes back into it. It carries the question, an optional line, and
   two or three named answers, with the same answer rules as 0064 (Cancel tonal, a destructive answer tonal error, never one
   answer, never a form).
3. **From 600 wide there is no scrim.** The page stays in view, so you can see what you are being asked about. The question
   still holds focus: Tab stays inside it, and Escape, Back (0089) or a click outside answers Cancel. Focus then returns to
   the button.
4. **On a phone (under 600) it is the bottom card** of 0064, coming up from the bottom edge, with its scrim, grabber-free
   swipe down, and answers filling the width.
5. **A question nothing on screen asked** goes to the bottom card on every width: leaving unsaved work by Back or closing the
   window, a permission, or something the app starts itself. It sits centred along the bottom edge and inset, with the
   scrim. A question is never again centred in the middle of the window.
6. **No arrow.** Orion draws no pointers on menus either. Where the card sits and the way it comes out of its button show
   what asked.
7. **Built once:** `S4.dialog` takes the button that opened it as its anchor (`data-dialog-open`, or
   `S4.dialog.open(el, { anchor })`); an app never positions a question by hand. The page checker and suite fail a question
   with no anchor that a button opened, and a centred question.

## Why
A centred box breaks the line between the thing you touched and the question about it. It hides what you are deciding
about, and on a large screen your eye has to travel to the middle. Hanging the question from its button keeps cause and
question together, the way a menu already does. The bottom card stays for questions with no cause on screen, and on
phones, where the thumb is.

## Rules bullet (for CLAUDE.md)
- Decision 0090 (questions hang from what asked them, amends 0064): after the placement ladder, a question a button asked is a small floating glass card anchored to that button like a menu (flips to stay on screen, no arrow), coming out of it (0091); from 600 wide no scrim, focus held, Escape, Back or a click outside is Cancel, focus returns to the button; under 600, and on every width for a question nothing on screen asked (unsaved work on leaving, permissions), it is 0064's bottom card; never centred in the window; `S4.dialog` anchors to its opener by itself; the page checker and suite fail an unanchored or centred question.
