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

## An amount in text that runs from right to left

In Arabic the dashboard drew "$US 29,100" and "$−8,600 US". `Intl` writes the currency as `US$` and puts a mark of direction before the number, and that is not enough: the browser reads U and S as letters that run from left to
right and `$` as a sign that goes with whatever surrounds it, so the sign leaves its letters. With a minus in front, the marks pull the letters to the other side of the number as well.

**One piece, the currency to the left of the digits.** What `Intl` means to say is the same in the four languages, once the tearing is taken away:

| | drawn, from left to right | why |
|---|---|---|
| Arabic | `US$ -8,600`, `ر.س. 5` | the number comes first in reading order, then the currency, so the currency stands at its left. Saudi Arabia's rules for the riyal sign say the same: always to the left of the number, a space between |
| Hebrew | `$ -8,600`, `₪ 5` | the same order; `Intl` itself puts a mark before the sign to hold it there |
| Persian | `−$۸٬۶۰۰` | the currency is written before the digits, the whole from left to right |
| Urdu | `-$8,600` | the same, with 0 to 9 |

Turning the whole amount round instead (one left-to-right run, "29,100 US$") was considered: it holds together too, but it stands the currency on the right in Arabic and Hebrew, where neither has it, and it would put a different side
on "ر.س." than on "US$" in one column. Read from left to right "US$ 29,100" is what an English reader expects as well. `narrowSymbol` ("$") is not used: none of these languages asks for it, and in Arabic a bare `$` leaves open whose dollar it is.

- **Fixed at the source.** `S4.util.intl(el, 'NumberFormat', { style: 'currency' | 'unit' })` in Arabic, Hebrew, Persian, Urdu and the other languages written from right to left returns a formatter whose `format` puts the amount in an isolate, and the
  currency or the digits in one inside it. Table cells and totals, chart axes, readouts and tables, stats, numbers that count up and every app that asks `S4.util.intl` have it with nothing to change. `formatToParts` is the language's own.
  Safari knows no isolates in a drawing (SVG), so a chart writes the same picture with embeddings.
  `Intl`'s marks stay where they say on which side the sign stands (at the left of 0 to 9, at the right of ٠ to ٩).
- `S4.util.piece(el, text)` is the same for a number that a unit was put to by hand: a slider's `data-prefix` and `data-suffix`. A unit beside a field goes by what it holds, so `US$` and `°C` are whole.
- A number that is typed or pasted with these marks is read as before (`S4.util.digits` drops them).
- **`.s4-amount` puts its parts in the language's order** (`formatToParts`), with the language's own space: "84.320 $" in German. It starts at the side the text starts at; it used to stand at the left end of its card in Arabic. A page
  in English keeps the order it was written in. `data-currency` and `data-value` let Orion write the sign and the number too, so the template's own code for it is gone.
- **Rolling digits** are boxes, and boxes run the way the text does: from right to left "1,284" showed "791,2" on its way to "1,297". Each number now rolls in a run of its own.

`test:language`'s `money` part measures where every character is drawn, in three engines, with `Intl`'s own text as the case that must fail.

The room: the scrim of a dialog is left out of the site bundle, which has no dialog (`app only` in `motion.js`); the table of brand dials in `core.js` says each value once; three variables nobody read are gone; letter spacing of none is no
longer written again for each scale and face.

## After an independent review (round 158)

Another reader looked for faults in all of this. What changed as a rule, each with a test that failed before:

- **What a field holds is said by whoever set it last.** A time field kept the time a person chose and wrote that again after the app, a form's reset or a return to the page had set another: it showed one time and sent the other.
- **The attribute, not the property.** `form.lang` is the field named `lang`, so every reading of `lang` and `dir` goes by `getAttribute` (`S4.util.right` for the direction).
- **Only what changed is written again.** A `dir` anywhere used to write every table again and walk the whole page (85 ms at 20,000 rows). Now a part hears of a change in itself or around it; the nodes that `W.to` wrote are kept by weak
  references and asked one by one, in the page or out of it, and once more when a part comes back. An app's words for an element no longer keep that element alive.
- **Numbers are read in the page's language everywhere:** in a table written in the page and in the exact field of a slider too, by the one `S4.util.number`, which is in core now because a site has sliders.
- **One calendar.** `Intl` writes Persian and Thai dates in the calendar of the country, so a table said 1405 beside a date field that said 2026. Gregorian everywhere, unless the page's `lang` or the app asks.
- **A tag is asked for step by step:** `zh-Hant-TW`, `zh-Hant`, `zh`.
- **The .min files.** Four things the renamer could have got wrong and had not yet: an operator on the line after a function that is a value; a function that is made with `new` and does not say so itself; a list of file types or a sentence that looks like
  a selector; a private mark whose name is put together. And two rules were joined, one with `:dir()`, so a browser that does not know it would have dropped both.
- **The page checker** warned about names (Ana García, Microsoft Teams), failed a button with one Arabic word, and, with no browser, a page whose script sets `dir`.
- **The languages:** German says Leeren and Zurücksetzen where nothing is deleted, forms for one file and several, and what the keys do to the selection; Spanish, French, Bengali, Arabic and Japanese have corrections of the same kinds. They are still not read by a native speaker.

The room: six kinds of divider and drag share `S4.util.grip` and `S4.util.drag`; guards for browsers without `ResizeObserver`, `matchMedia` or `clipboardData` are gone (Orion needs far newer ones); one way to fold a word for searching; and what
only an app's bar needs (`S4.transition._beside`) is left out of the site bundle. The full script has 0.55 KB free after all of the above.

## A template in three languages

`templates/dashboard.html` opens in English and is as it was, but for Language in its More menu. It holds its own words in the same tables, with `S4.words` and `S4.util.words`, because an app needs exactly
what Orion needs: whole sentences, plural forms, amounts and dates written by the language. It fetches a language file only when that language is picked.

## Not done

- No native speaker has read any language file, or the template's German and Arabic.
- Calendars other than the Gregorian one: a date field steps through Gregorian months in every language. A page can have them in its tables and charts (`fa-u-ca-persian`).
- Vertical writing.
- An app's own text around a number ("29,100 US$" typed into Arabic markup) is the app's: it is one piece when `S4.util.intl` or `S4.util.piece` writes it.
