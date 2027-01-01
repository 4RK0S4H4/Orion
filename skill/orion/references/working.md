# Working on an app

Hand-written (not generated). Open it when you start an app with someone, when they come back with changes, or when the app keeps
people's data. How things look and behave is in `app-rules.md` and `patterns.md`; where an app's own rules (its `CLAUDE.md`, a style guide)
say otherwise, they win.

## How much to ask

- **A new app or a redesign:** one round of at most four questions, each with the answer you recommend first. Then say in a few lines what you will
  build, and show the main screen as a mockup: a real page with real-looking content, on a phone and a desktop, light and dark. Build the rest after a yes.
- **A new screen:** a mockup only if its layout is open. **A small change:** do it.
- **"Just build it":** ask nothing, build, and list what you decided.
- **Worth asking:** the main job and how often it is done, the brand color, where it is used (a desk all day, a phone on the move), how data comes in
  and goes out, who else changes it. Never ask what Orion settles: type, icons, corners, capitals, motion.
- **A rule of their trade** (what counts as late, who may approve, how a price is rounded) is asked, never guessed.

## While you build

- Say what changed in plain words, with a picture; code only when they ask for it.
- "Not quite" means change that one thing. When a change went too far, go half the way back.
- A small choice of looks: two or three options on their real content, lettered, the one you recommend first.
- What has been settled is written down in the project and not opened again.
- Say what you did not check.

## An app that keeps data

Saving is quiet and losing is never silent.

- **Nothing changes data but a person.** A suggestion (a match, a category, an answer from an assistant) is shown as one, says where it comes from, and is
  taken with a tap or Enter; anything not suggested can still be chosen.
- **Every change can be undone,** also the large ones (a fill, an import, a delete of many): `<html data-undo>` and `S4.undo.add({ label: 'Order archived', undo, redo })`, one history,
  with the steps in plain words. The snackbar offers it first and then goes; the menu or a button keeps it.
- **A field edited in place saves when it is left** and on Enter, and Escape puts back what was there: no Save button (`data-autosave`, or `data-cells` in a table). What cannot be saved
  stays in the field with the reason beside it. A form that adds something has its button; closing it with something typed keeps the draft, or asks.
- **A save that fails says so and stays said** until it has worked: an error line in the place where "Saved" stands, with Try Again. What was typed is still on screen.
- **Never save over newer data.** Another tab or another person may have changed it: compare before writing, show theirs, and offer the change again.
- **Filters narrow only when a person says so.** They start with everything shown, or with what this person left. Adding or opening something the filter hides
  says so and offers Show All Records.
- **Back returns to the same row** at the same scroll position (the shell does it; don't draw the list anew on the way back).
- **An import is looked at before it counts:** what was read, and what will be added, changed and skipped. Likely duplicates are marked, not merged; rows that can't be read are listed with their line and the reason.
  Afterwards it is one step to undo.
- **Data that lives in one browser can be lost with it.** Say so, and give Save a Copy and Restore a Copy in the settings: one file, with the version it was written in. An older copy still loads;
  one that is damaged or newer than the app is refused in words and changes nothing. Restoring is undoable too.
- **An action keeps its place.** One that does not apply just now stays where it is, disabled; it does not go and come. Actions on picked rows are the exception: they come with the picking.
- **One word for one thing,** on screen, in exports and in what is printed. No internal codes on screen.
- **What people typed is text, never markup:** `textContent`, or `S4.util.esc(text)` where a script writes HTML.

The smallest store that keeps these, for one browser (anything shared or sensitive belongs on a server, where the same comparison is made):

```js
const KEY = 'harbor-stock-data', VERSION = 2;
let rev = 0;                                    // the save this tab has seen
function read() {                               // null: nothing saved yet. Throws: blocked or damaged, so say it and do not save over it
  const d = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (d && d.version > VERSION) throw new Error('saved by a newer version');
  return d;
}
function save(data) {                           // 'saved', 'newer' (show theirs, offer this change again) or 'failed' (say it, keep it on screen)
  try {
    const was = read(), next = (was ? was.rev : 0) + 1;
    if (next - 1 !== rev) return 'newer';
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, rev: next, data }));
    rev = next;
    return 'saved';
  } catch { return 'failed'; }
}
window.addEventListener('storage', (e) => { if (e.key === KEY) showTheirs(); });   // another tab saved
```

Set `rev` to what `read()` gave when the app starts, and bring an older `version` up to date there, after keeping the old text under another key.

## Look before you show it

1. Run the checker (`checker.md`). For a tool people use at a desk add `--desktop`: it goes through the usual sizes of a window there, from a small laptop to a large screen,
   and saves a picture of each.
2. Use the app for a minute: add, change, undo, filter, go Back, make the window small and large, load the page again. Most faults show only then.
3. Open every picture at full size. Look for words that are cut, the same message on every row, a card stretched over nothing, controls left disabled for no reason,
   one kind of thing drawn in two ways, and a main action you have to scroll to.
4. Show one screen a picture, readable on a phone; for a change, before and after.
