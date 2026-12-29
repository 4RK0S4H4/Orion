# Orion in other languages

Hand-written (not generated). Open it when an app is not in English, is in more than one language, or shows dates and amounts to people in another country (decision 0150).

## Which language

- **The app is in the language of the person's request.** Someone who writes "Bau mir eine Rechnungsliste" gets an app in German: every label, message, empty state and sample record, `lang="de"`, dates and amounts as they
  are written there. Reply in that language too. Class names, file names and code stay as they are.
- **Ask when the request points two ways:** it is in English and the people it is for are not ("for my customers in Lyon"), it names several languages, or it is a restyle of an app in another one. One short question:
  which language or languages, and which country. An app that exists keeps the language it has.
- **Say what nobody has read.** The words you wrote, and Orion's own language files, have not been read by a native speaker. Tell the person so when you hand the app over, and name what matters most to have read: payment,
  health, legal text, and every question before something final.

## An app in one language

```html
<html lang="de">                                            <!-- lang="ar" dir="rtl" for Arabic; en-GB, pt-BR, de-CH where the country decides -->
<link rel="stylesheet" href="orion.core.min.css">
<link rel="stylesheet" href="orion.words.min.css">          <!-- a pack: after core -->
…
<script src="orion.core.min.js"></script>
<script src="orion.words.min.js"></script>
<script src="orion.words.de.min.js"></script>               <!-- one language, after the pack -->
```

1. **Set `lang`, on every page.** Orion's dates, times, numbers, sorting, plural forms and the first day of the week go by it, and so does the page checker. `dir="rtl"` belongs beside a language written from right to left. A part in
   another language says both: `<section lang="en" dir="ltr">`; a few words in a line only `lang`.
2. **Write the app's own words in the markup,** in that language. Every template is in English: replace all of it, `aria-label`, `placeholder`, `data-tooltip`, `data-title`, `<title>` and the script's messages included.
3. **Link the language's file** for the words Orion writes itself ("Clear All", "3 selected", what a screen reader hears). There are files for Arabic (`ar`), Bengali (`bn`), French (`fr`), German (`de`), Japanese (`ja`) and
   Spanish (`es`): `assets/orion.words.<lang>.min.js`. With `orion.css` and `orion.js` the pack is
   in already and only this file is linked. A website links the pack and the file beside `orion.site.min.*` in the same way.
4. **No file for the language?** Set `lang` all the same: dates, numbers and sorting follow. Then give Orion the words this app shows with `S4.words` (below), and say that the others are still English.

`dashboard.html` is in three languages itself: its first comment says what to take out for an app in one.

## Words

- **Title Case is for English only.** Other languages write a label the way they write a sentence (Marquer comme payé), German with its nouns' capitals (Rechnung hinzufügen), Arabic, Bengali and Japanese with none. A name keeps its capitals:
  `Ouvrir <span translate="no">Google Drive</span>`.
- **The rest of `writing.md` holds in every language:** buttons say what they do, a question is about the thing, no "Are you sure?", never OK, Yes or No.
- **Use the terms people know from other software in that language,** not a word-for-word translation: Rückgängig, Annuler, تراجع.
- **How people are addressed is one choice for the whole app.** Orion's German says neither du nor Sie. Follow the person's own text; with nothing to go on, be polite and leave the address out where the sentence allows it.
- **Whole sentences, never glued ones.** `count + ' Rechnungen'` is wrong at 1 in German and at most counts in Arabic.
- **Amounts and dates by `Intl`, in the page's language:** `S4.util.intl(document.body, 'NumberFormat', { style: 'currency', currency: 'EUR' }).format(1840)` is "1.840,00 €". Never `toLocaleString()` with no language: that is the browser's. The language
  does not choose the currency. Data stays plain: `data-value="1840"`, `2026-11-20`, `data-format="currency:EUR"`.
- **A big amount orders itself:** `.s4-amount` with `data-value="84320" data-currency="USD"` is "$84,320" in English, "84.320 $" in German and "US$ 84,320" at the right in Arabic.

## Another word for one of Orion's, and the app's own tables

```js
S4.words({ 'Clear All': 'Start Over' });                                       // in every language
S4.words('de', { 'Clear All': 'Alles verwerfen' });                            // in German; an app's word wins over the language file
S4.words(document.getElementById('orders'), { 'Table': 'Figures' });           // only inside this element

S4.words('de', { '{n} invoices': { one: '{n} Rechnung', other: '{n} Rechnungen' } });     // the app's own
var W = S4.util.words(document.body);
W('{n} invoices', { n: 1204 });                                                // "1.204 Rechnungen"
```

- **The key is Orion's English, letter for letter.** Find it in any `assets/orion.words.<lang>.min.js`. What stands after a `^` in a key (`Down^change`) belongs to the key and is never shown.
- **A counted word has every form its language chooses between:** `one`, `other` in German; `one`, `many`, `other` in Spanish and French; `zero`, `one`, `two`, `few`, `many`, `other` in Arabic; `other` alone in Japanese.
- A label or message in the markup (`data-msg-required`, `data-label-expand`) and an option of a component win over these. An app's key that is also Orion's changes Orion's: tell it apart with `^` (`'Open^invoice status'`).

## An app in several languages

Copy how `dashboard.html` does it; the part of its script marked "three languages" is short.

- **English, or the app's first language, is in the markup.** The others are tables of its own words, and every number and date is written from its value, never translated as text.
- **A quiet switch in a menu or in the settings** (in the More menu there; a row with a select on a settings page), never an accent button, never a flag. Each language is written in its own words, each with its `lang` and `dir`: English, Deutsch, العربية.
- **On a pick:** set `lang` and `dir` on `<html>`, write the app's words again, fetch Orion's file for that language once. Dates, figures, sorting, plural forms and Orion's words follow by themselves, and what is half typed stays.
- **Keep the choice,** and set `lang` and `dir` in the head before the first paint. A first visit may offer the browser's language; it does not switch by itself.
- A single self-contained file (`inline.mjs`) holds only the scripts the page links: link each language's file in the page, where the template fetches it.

## Right to left

- `dir="rtl"` turns everything Orion draws. In the app's own CSS name sides by the text: `margin-inline-start`, `inset-inline-end`, `text-align: start`, never left or right.
- Icons that point along the text turn by themselves (back, forward, send, undo). One of the app's own that does takes `data-mirror`; one that must not, `data-mirror="off"`. Clocks, checks, play and logos never turn.
- **An amount is one piece:** sign, digits and currency together, the currency to the left ("US$ 29,100"). `S4.util.intl` writes it so. `Intl.NumberFormat` by itself does not: in Arabic it is drawn "$US 29,100". For a unit you add by hand:
  `S4.util.piece(el, '40 GB')`.
- Code, keys, phone numbers (`<a href="tel:…">`) and addresses keep their order. Put a part number of your own in `<bdi dir="ltr">`, and a person's name in the middle of a sentence in `<bdi>`; `W` does that for what it puts in.

## Long words

German labels run about a third longer than English ones, and one word can be longer than a phone's button: Zahlungserinnerung, Benachrichtigungseinstellungen.

- Never shorten a word to make it fit, and never set a width for the English one. Buttons and labels wrap, tabs scroll, rows grow by themselves.
- Choose the shorter of two right words for the navigation bar and tabs (Konten, not Kontenübersicht); say the rest in the heading.
- A soft hyphen (`&shy;`) in a long word of a heading lets it break where it should.
- Japanese and Chinese run shorter, but need their lines: leave the line heights alone.

## Check it

1. `node <skill>/scripts/check.mjs page.html` reads the page in its own language: it fails a `lang` and a `dir` that disagree, words cut or split and sideways scroll, and holds labels to that language's case. In an app with several, check it
   once in each: serve or save the page with the other `lang` and `dir` set and its words in.
2. Look at 390 wide in the longest language and in the one written from right to left, every view, a menu and a panel open.
3. Search the finished page for English that was left: tooltips, `aria-label`s, empty and error states, snackbars, the `<title>`.
4. The checker cannot tell whether a word is right. A native speaker can.
