# Assistant

A [conversation](../message/) whose answers are written while the person reads: words as they arrive, Stop, what was done, sources, and a question before anything
that cannot be taken back. The chat's own thread, bubbles and composer, with what an answer needs beside them. A pack of its own
(`orion.assistant.min.css` and `.js`, after core). The template is [`assistant.html`](../../templates/assistant.html).

```html
<section class="s4-assistant" id="helper" aria-label="Assistant">
  <div class="s4-assistant-start"><p>Ask about the invoices. It asks before it pays or sends.</p><button class="s4-chip" type="button" data-ask>Which are overdue?</button></div>
  <ol class="s4-thread" aria-label="Conversation"></ol>
  <div class="s4-assistant-foot">
    <form class="s4-composer s4-glass">
      <div class="s4-text-field"><textarea rows="1" aria-label="Question" placeholder="Ask about the invoices"></textarea></div>
      <button class="s4-icon-button" data-variant="filled" type="submit" aria-label="Send"><span class="s4-icon" data-icon="send"></span></button>
    </form>
  </div>
</section>
```
```js
S4.assistant('#helper', { ask: async (question, answer) => {
  const step = answer.step('Reading 12 invoices');              // what it does, while it does it
  const rows = await read(answer.signal);                       // aborted by Stop
  step.done('Read 12 invoices', 'December 2026');
  answer.source({ title: 'Hallam Dairy 2274', note: '9 December' });
  await answer.from(myService(question, rows));                 // text as it comes; "[1]" in it is a mark for source 1
  const yes = await answer.approve({ title: 'Send this email to Hallam Dairy?', text: draft, facts: { To: 'accounts@hallam.example' }, yes: 'Send Email', no: 'Do Not Send' });
  if (yes) await send(draft);
} });
```

**When to use:** people ask in their own words about data the tool holds, or have it do several steps of it at once. **When not to:** one tap, a filter or a search
does it; the answer is one number (show the number); people talk to people (the plain [thread](../message/) stays as it is). A tool works without its assistant.

**Orion knows no service.** There is no address, key or name of one here. `ask` is your function: it gets the words and an `answer`, and hands in text, steps and sources.
When its promise ends the answer is done; when it throws, the answer failed.

| `answer` | What |
|---|---|
| `write(text)` | more words, in pieces of any size |
| `from(stream)` | all of a stream: an async generator, a `ReadableStream`, `response.body`. A piece is text, bytes, or `{ text, source }`. `ask` may also simply return one |
| `step(label, detail)` | a line for what is being done, with `.say(label)`, `.done(label, detail)`, `.fail(label, detail)`. `detail` shows when it is opened |
| `source({ title, href, note })` | gives its number; `[1]` in the text becomes a mark for it. Without an `href` the mark is a button and sends `s4-source`; fields of your own come along |
| `approve({ title, text, facts, yes, no, danger })` | a question in the thread; a promise of `true` or `false` |
| `done()`, `fail(words)`, `stop()` | its end, when your function does not simply return |
| `signal`, `text()` | aborted when the person stops it; what is written so far |

| `S4.assistant(el, options)` | What |
|---|---|
| `ask` | your function. Needed |
| `name`, `words` | who answers, for a screen reader ("Assistant"); your own words for its parts, by the names in `WORDS` at the top of `assistant.js`. `S4.assistant.words` sets them for every one. A word that says where things go (`source: 'Source {n}: {name}'`) may be given whole or as the word alone. Another language is `S4.words` (`components/words/`): these win over it |
| `link(address)` | returns the address to use for one in an answer, for pages of your own app; without it only full web and mail addresses are links |
| `.ask(text)`, `.stop()`, `.retry()` | what the buttons do |
| `.turns()`, `.add(turns)`, `.clear()` | the conversation as plain data, to keep and to give back. What is put back is not read aloud |
| `.running`, `.toEnd()` | the answer being written, or null; back to the end |

**Events** on the section: `s4-ask` `{ question, answer }`, `s4-answer` `{ state, answer }` (`done`, `stopped`, `failed`), `s4-decide` `{ allowed, title }`, `s4-source` `{ source, n }`.

**What it does by itself**

- **Follows, and lets go.** While the person is at the end, the end stays in view. One scroll up and the page stays where they read; **Latest** goes back.
- **Formats what is half there.** Headings, lists, tables, quotes, code, bold, italic and links are read again as they grow. Only what changed is touched, and nothing goes back.
- **Stops.** Send is Stop while an answer runs; Escape does it too. What was written stays, with "Stopped" and Try Again. An error does the same and says what to do.
- **Tries again.** Try Again and Edit Question keep the earlier try: "2 of 3".
- **Starts.** `.s4-assistant-start` stands there until the first question; a `button[data-ask]` asks its own words (or the attribute's). It never puts the cursor in the field.
- **Speaks in sentences.** A screen reader hears whole sentences every three seconds, "Code, 12 lines." for code, and the end once. An answer never moves the focus.

**Approval.** Say exactly what will happen: `title` asks it, `text` is the message or the consequence in full, `facts` are the who, what and how much. The answers are
named by what they do ("Send Email", "Do Not Send"), never OK or Yes; `danger: true` for what deletes. The answer and its time stay in the thread. While it waits nothing runs: the line says
"Waiting for your answer", and the person may type instead. Then nothing is done, and the record says so. Enter in the composer never answers it, and a double tap acts once.
A tap or click that began before the card had stood still for half a second does not count, since it may have been meant for what was there before. It is not lost in silence: the
line says "That press did not count…" and a screen reader hears it. From the keyboard, and from a screen reader's own action, the first press counts at once.

**Text from a model is never HTML.** It becomes a tree of a few known elements and text; a tag in it is shown as text. A link goes to `https:`, `http:` or `mailto:` and nothing else, and one
whose words name another site shows where it goes. A picture is shown as its words, since loading one would tell its owner. `S4.assistant.format(text)` gives the same as elements, for a note or a report.

**Where:** a page of its own, a pane beside a tool (`.s4-split-pane[data-sticky="fill"]`, a workspace's pane) or a small side sheet (`.s4-side-sheet[data-modeless]`): the
same markup in each. It finds what scrolls.

**Do**
- Say in the first words what it can see and that it asks before it acts, with two to four questions to start from.
- Put what it did into the tool itself: the table is what is true, the thread is how it came about.

**Don't**
- Don't make the thread a live region: the pack says it in batches.
- Don't use sparkles, a glow or a second accent to say who wrote it. Words do.
- Don't put a dialog in front of what it does. The question stands in the thread.

**Accessibility:** every step, mark and answer is a button or a link, in reading order; the approval is announced with what it needs. Right to left, forced colors, reduced
motion (nothing glides) and 390 wide with the on-screen keyboard's space gone are tested.

**Tokens:** the message's, prose's, card's and progress's own; `--s4-space-*`, `--md-sys-color-on-surface-variant`, `--md-sys-color-surface-container-high`, `--md-sys-color-surface-container-highest`.

<!-- sheet
<section class="s4-assistant" id="helper" aria-label="Assistant"><ol class="s4-thread" aria-label="Conversation"></ol><div class="s4-assistant-foot">… the message composer …</div></section>
~ before the thread, `.s4-assistant-start` with `data-ask` chips
> S4.assistant
-->
