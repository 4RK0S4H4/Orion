---
paths:
  - "explore/**"
---

# Review labs

A lab is how the owner decides something about the look or feel. They open it on an iPhone, tap answers, and paste them
back with Copy Answers.

- Ask big questions (a direction, a whole screen), not small tweaks. Decide the small ones yourself and mention them.
- Build it from `explore/lib/review.js`: `S4Review.page` and `S4Review.card`. They give the option cards, a Notes field under
  every question, saved answers and Copy Answers, so a lab writes none of these itself.
- Option A is always the one you recommend, first, with `recommended: true`. The other options are real alternatives you
  would stand behind, one of them usually "as it is today".
- The options are shown working, on the live Orion bundle, inside a card's Preview. A layout is the real screen in a 390
  frame (`explore/lib/phone-review.js`, starting from `explore/review-direction.html`), in light and dark where it matters.
- A lab about motion gets the scrubber (`explore/lib/scrub.js`), so the owner can stop on a moment and send a picture.
- The lab itself adds no colors, fonts or timings outside the Preview, and has no switches at the top.
- Link it from `index.html`, run `npm run test:labs`, and look at it at 390 before you send the link.
- When the answers come back, record them as a decision with the owner's own words and the date, then build.
