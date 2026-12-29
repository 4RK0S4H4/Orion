# Words and Languages

Everything Orion writes by itself ("Clear All", "3 selected", "Enter 1 to 8.") in another language, or in the app's own words (decision 0150).
English is built in and needs none of this. Dates, numbers, sorting, plural forms and the first day of the week follow the nearest `lang` even without this pack.

```html
<html lang="de">
…
<link rel="stylesheet" href="orion.words.min.css">          <!-- after core: the lines and faces other scripts need -->
<script src="orion.words.min.js"></script>                  <!-- after core: S4.words -->
<script src="orion.words.de.min.js"></script>               <!-- after the pack: Orion in German -->
```

There are files for Arabic (`ar`), Bengali (`bn`), French (`fr`), German (`de`), Japanese (`ja`) and Spanish (`es`). The full bundle (`orion.css`, `orion.js`) holds the pack; no bundle holds a language. Beside the site bundle the pack is linked in the same way.

## Say another word

```js
S4.words({ 'Clear All': 'Start Over' });                                              // one word, in every language
S4.words('de', { 'Clear All': 'Alles verwerfen',                                      // in one language
                 '{n} Rows': { one: '{n} Zeile', other: '{n} Zeilen' } });
S4.words(document.getElementById('orders'), { 'Table': 'Figures' });                  // only inside this element
S4.words(document.getElementById('orders'), 'de', { 'Table': 'Zahlen' });             // and only in German
```

- **The key is Orion's English,** letter for letter, with its `{name}`s. Every key is in `en.json`, with a note on what it is for; `npm run check:language -- --list` prints them. A key of an earlier
  version that Orion no longer asks for does nothing.
- **What stands after a `^` in a key** tells two meanings apart (`Down^change`, `Esc^key`). It belongs to the key and is never written in the translation.
- **The nearest answer wins:** the element, then what is round it, then the page, then the language file, then English. `S4.words` of the app always wins over a language file, whichever was loaded first.
  `zh-Hant-TW` is asked first, then `zh-Hant`, then `zh`.
- **A label or message in the markup wins over all of them** (`data-msg-required`, `data-label-expand`, `aria-label`), and so do a component's own options (`S4.assistant.words`).
- It can be called at any time: what shows is written again, and with an element only what is in it.

## Plural forms

A counted word is an object with every form its language chooses between (`Intl.PluralRules`): `one` and `other` in English and German; `one`, `many` and `other` in Spanish and French; `zero`, `one`, `two`,
`few`, `many` and `other` in Arabic; only `other` in Japanese, where a plain string will do. A missing form falls back to `other`. A form that stands for one number only may leave the number out
(`one: 'Die andere Zelle einfügen'`). A word with a `number` in `en.json` that English does not count may be given forms too.

## A language, a region, a live page

`lang` decides, on the page or on any part of it: `<html lang="ar" dir="rtl">`, `<section lang="en" dir="ltr">`. Write `dir` beside every `lang` that is written the other way than what is round it. The country counts where it
changes something: `en-GB` writes 20 Nov and starts the week on Monday, `en` writes Nov 20 and starts it on Sunday. Dates are Gregorian in every language; `lang="fa-u-ca-persian"` or `{ calendar: 'persian' }` asks for another calendar.

Change `lang` and `dir` on a live page and Orion's words, dates, figures, sorting and icons follow. What is half typed stays. A language can be fetched at that moment: add its script to the page, and the
words are written when it is in. `templates/dashboard.html` does this for three languages, with its own words in `S4.words` tables too.

## The app's own words

An app that is in several languages can keep its words in the same tables and ask for them as Orion does:

```js
S4.words('de', { 'Reminders sent to {n} clients': { one: 'Erinnerung an {n} Kunden gesendet', other: 'Erinnerungen an {n} Kunden gesendet' } });
var W = S4.util.words(document.body);
S4.snackbar(W('Reminders sent to {n} clients', { n: 3 }));                            // n is counted, and written in the language's figures
S4.snackbar(W(['Reminder sent', '{n} reminders sent'], { n: count }));                // English with two forms: the second is the key
```

A key of the app's that is also one of Orion's changes Orion's word too. Where that is not wanted, tell it apart: `'Open^invoice status'`.

## For component authors

**Every word a person sees, hears or hovers is asked for** (`npm run check:language` stops one that is not). The function is always called `W`; the check knows it by that name.

| Write | For |
|---|---|
| `W = S4.util.words(el)`, `W('Remove {name}', { name: x })` | a sentence, whole, with places for what is put in. Never glue one from pieces, and never put markup in it |
| `W(['{n} Row', '{n} Rows'], { n: 3 })` | a counted word: English's two forms. `by` names another number that chooses the form |
| `W.to(node, 'aria-label', 'Close')` | written once and left alone: it is written again when the language or the words change, unless the app has written its own there since; also when the node was out of the page meanwhile. `''` is the node's text |
| `S4.util.words(el, function (W) { … })` | a part that draws itself: the function runs now, and again at each change of language, direction or words in `el` or around it, for as long as `el` is in the page. Draw from the state, so that running twice changes nothing |
| `/* words */ { … }` before a table of words | words kept apart from where they are used |
| `W.low(name)` | a name inside a sentence: small letters in English only |
| `W.form({ one: …, other: … }, n)` | a noun the app gave, beside a number |
| `S4.util.intl(el, 'DateTimeFormat', options)` | every date, number, list and comparison: an `Intl` object in `el`'s language, made once. Never `toLocaleString()` and never `navigator.language` |
| `S4.util.piece(el, '40 GB')` | a number the script puts a currency or a unit to by hand: one piece in text that runs from right to left. `S4.util.intl` with a `currency` or a `unit` does it by itself |
| `S4.util.number(el, text)`, `S4.util.digits(text)` | a number as a person typed it, read in that language |
| `S4.util.weekStart(el)`, `S4.util.locale(el)`, `S4.util.rtl(el)` | the first day of the week, the language, the direction. `S4.util.right(el)` is the direction by the nearest `dir`, with no layout. Never `el.lang` or `el.dir`: on a form that is its field of that name |
| `S4.util.stand(el, node)` | a menu, a tip or a panel that stands elsewhere in the page: it gets the `lang` and `dir` of `el` |

A label or message the app gives in the markup is used as it is and wins over `W`. A new or changed word needs a build (which writes `en.json`), a note in `notes.json` where its meaning is not plain on its own, and a
translation in every language file.

## Add a language

1. Copy `de.js` to `<lang>.js` and translate its values. Say in the first comment "Not yet read by a native speaker", which terms you followed and how people are addressed.
2. Use the standard terms of software in that language, and the case it writes labels in. Read the note of each word in `en.json`.
3. `npm run check:language` lists what is missing: words, plural forms, placeholders. Then `npm run build` makes `orion.words.<lang>.min.js` (12 KB at most).
4. When a native speaker has read it, the comment says "Read by a native speaker:" and when.

A script with taller or joined letters that is not Arabic, Bengali, Devanagari, Thai, Japanese, Korean or Chinese needs its lines in `words.css` first.

| File | What it is |
|---|---|
| `en.json` | every word Orion asks for, read out of the scripts by the build: whether it is counted, the number that chooses its form, what is put into it, which scripts ask, and a note. Never edited by hand |
| `notes.json` | the notes for translators, written by hand |
| `<lang>.js` | one language, `S4.words('de', { … }, true)`: the `true` marks a language file, which every word of the app wins over |
| `words.css` | lines, spacing, faces and hyphens by `lang` |

## Do

- Set `lang` on every page, English ones too, and `dir="rtl"` with a language written from right to left.
- Give a sentence whole, and every plural form.
- Have a native speaker read what your people will see. **No file here has been read by one yet**: a checked file is complete, not correct.

## Don't

- Don't write over Orion's words after it has drawn them: say them with `S4.words`.
- Don't name a language by a flag, or only in the language the page is in now. Write Deutsch, العربية, 日本語, each with its own `lang` and `dir`.
- Don't format a date or an amount by hand.

**Accessibility:** a screen reader chooses its voice by `lang`; words in another language than the page need one of their own. Everything announced goes through the same tables as what is seen.
