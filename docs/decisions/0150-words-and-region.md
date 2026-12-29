# 0150: Words and region (2026-12-29)

**Status:** Accepted (round 156). Amends 0138 (which names the .min files keep), 0120 and 0001 (Title Case is English), 0058 (a field's label wraps) and 0094 (figures inside an icon
that mirrors); keeps 0076 (a typed number is read strictly) and 0140 (a chart writes its dates in the page's language); uses 0099 for the budget.

An app in German or Arabic got English from Orion: "Clear All", "3 selected", "Enter 1 to 8.", 471 words and sentences in 42 scripts, many of them only read aloud. Dates
came in the page's language in one part and the browser's in another. Sentences were glued from pieces, which no other language can put in its own order.

## One: English is the key

Every component asks for its words by their English: `W('Remove {name}', { name: x })`, `W(['{n} Row', '{n} Rows'], { n: 3 })`. English is therefore built in, needs no file, and is what shows when a
word has no translation. A page that asks for nothing shows what it showed.

- **A sentence is asked for whole**, with places for names and numbers. The language decides where they stand.
- **A counted word has the forms its language chooses between** (`Intl.PluralRules`): two in German, three in Spanish, six in Arabic, one in Japanese.
- **Two meanings of one English word** are told apart after a `^` (`Down^change`, `Esc^key`), which is never shown.
- A change to an English word changes its key. That is the price of having no second list of names, and `check:language` finds each file that still has the old one.

## Two: the words pack, and one file for each language

`S4.words` is a pack of its own (1.1 KB). It says another word for the page, for a language, or for one part of the page. Core keeps only the asking, because every component asks and few apps
answer. A language is one file, `orion.words.<lang>.min.js`, linked after the pack or fetched when the person picks it; no bundle holds one. The first six are Arabic, Bengali, French, German, Japanese and Spanish.

The nearest answer wins: the part of the page, then the page, then the language file, then English. An app's word always wins over a language file, whichever came first. `de-AT` is asked
before `de`. The labels and messages a component already takes in its markup or options (`data-msg-required`, `data-label-expand`, `S4.assistant.words`) win over all of it.

## Three: one source of language

`S4.util.locale(el)` is the nearest `lang`, and nothing else is asked. Dates, times, numbers, percent, lists, sorting, plural forms, the first day of the week and typed numbers go by it. What stands
elsewhere in the page (a menu, a tip, a calendar) has the `lang` and `dir` of the part it belongs to. Change `lang` on a live page and all of it follows; half-typed words stay.

Orion does not guess the language from the browser: a German date in an English sentence is wrong for every reader, and only the page knows what it is written in. With no `lang` on the page at all the
browser's language is used, as before.

## Four: Title Case is English

A label takes the case of its own language: a sentence's in French and Spanish, German with its nouns' capitals, none in Arabic, Bengali and Japanese. The page checker goes by the nearest `lang`.
A name inside a sentence is made lowercase in English only.

## What a language file must hold

`npm run check:language` holds each file to the list the build reads out of the scripts (`components/words/en.json`):

- every word that is asked for, and none that is not;
- every plural form that language chooses, and no other;
- every `{name}` that is put in, and no other;
- no markup, no `^`, no space at an end;
- in its first comment, whether a native speaker has read it. **None has been read yet**, and each file, its .min file and the documentation say so. A checked file is complete, not correct.

The same check fails a string in a component's script that reaches a person without being asked for.

## Letters, direction, long words

- Arabic, Bengali, Devanagari, Thai, Japanese, Korean and Chinese get lines tall enough for their marks and no letter spacing, from the words pack, by `lang`. No new font files: after Inter comes the
  system's own face, and for Japanese, Korean and Chinese the one the browser keeps for the language, so the characters they share have the right forms.
- Sides are named by the direction of the text everywhere (`check:logical`). Code, keys, phone numbers and color values read from left to right in every language.
- A field's label wraps now. Long German, Dutch and Nordic words may end a line with a hyphen.

## What is different in English

These are deliberate, and an app that upgrades will see them:

- **A count has a thousands separator** wherever Orion writes one: "1,204 selected".
- **Date fields, calendars, sorting and the first day of the week follow the page's `lang`,** no longer the browser's language. A page with `lang="en"` read in a German browser shows English dates and a week
  that starts on Sunday. `lang="en-GB"` starts it on Monday; `data-week-start` still wins.
- One file reads "Only 1 file can be added."

## The room

Every component asks, so the asking had to fit in core and site limits that were full. It was won in `scripts/mangle.mjs`, in the .min files only:

- **A function without a name becomes an arrow**, and one that only returns something becomes that something. It is left alone where it reads `this` or `arguments`, is made with `new`, or is called on the spot.
- **Short names go in the order things are declared**, parameters first, so nearly every function starts with the same letters and gzip finds the same run again. These two made 3.3 KB in the full bundle.
- Methods, line breaks and parameters that are never read made another 0.7 KB. `scripts/minify.mjs` gathers rules with one head, which paid for the letters' styles.

0138 kept the names of functions, so that a profile of a finished app says `paint()`. They are still kept: only functions that never had one changed.

Core, the site bundle and every other pack are inside the limits they had. **The full script's limit grew by what the words pack itself adds, 0.35 KB, from 168.5 to 168.9** (0099). The full stylesheet stays at 71.4.
A language file has a limit of its own, 12 KB; the first six are 7.8 to 9.7.

## A template in three languages

`templates/dashboard.html` opens in English and is as it was, but for Language in its More menu. It holds its own words in the same tables, with `S4.words` and `S4.util.words`, because an app needs exactly
what Orion needs: whole sentences, plural forms, amounts and dates written by the language. It fetches a language file only when that language is picked.

## Not done

- No native speaker has read any language file, or the template's German and Arabic.
- Calendars other than the Gregorian one: a date field steps through Gregorian months in every language.
- Vertical writing.
- An amount's currency sign stands where the markup puts it: `.s4-amount` does not move it behind the number in a language that writes it there. The template does so itself.
