# Words and Languages

Draft: written with the round (decision 0150).

## Language files

| File | What it is |
|---|---|
| `en.json` | every word Orion asks for, read out of the scripts by the build: whether it is counted, the number that chooses its form, what is put into it, which scripts ask, and a note. Never edited by hand |
| `notes.json` | the notes for translators, written by hand: what a control does, what `{name}` stands for. Add one for a word whose meaning is not plain on its own |
| `<lang>.js` | one language, `S4.words('de', { … }, true)`; the build makes `orion.words.<lang>.min.js` of it (12 KB at most), linked after `orion.words.min.js` |

A counted word is an object with every form its language chooses (`Intl.PluralRules`): `one` and `other` in German, `one`, `many` and `other` in
Spanish, six in Arabic, only `other` in Japanese, where a string will do. A form that stands for a single number may leave the number out
(`one: 'Die andere Zelle einfügen'`). A word with a `number` in `en.json` that English does not count may be given forms too. What stands after a
`^` in a key tells two meanings apart and is never part of the translation. `npm run check:language` holds each file complete.

The first comment of a file says whether a native speaker has read it. None has yet: German was written with the round.
