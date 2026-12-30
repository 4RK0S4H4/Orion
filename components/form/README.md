# Forms

Forms that behave. Layout classes plus a script that gets the timing right.

```html
<form class="s4-form">
  <div class="s4-form-row">
    <div class="s4-text-field"><input id="f" required data-msg-required="Enter your first name."><label for="f">First Name</label></div>
    <div class="s4-text-field"><input id="l" required><label for="l">Last Name</label></div>
  </div>
  <div class="s4-text-field"><input id="e" type="email" required data-msg-type="That doesn’t look like an email address."><label for="e">Email</label></div>
  <div class="s4-form-actions"><span class="s4-form-status"></span><button class="s4-button" type="submit">Create Account</button></div>
</form>
```

| Rule | What happens |
|---|---|
| Errors on leaving a field | never while typing; typing in a field with an error clears it the moment it is right |
| Inline success | a field that was wrong and is now right shows a small check by its label |
| Submit with problems | every problem is shown, the first is scrolled into view, nothing is sent; `s4-invalid { fields }` |
| Submit when fine | `s4-submit { values }` (call `preventDefault()` to handle it yourself) |
| `data-autosave` on the form | `s4-save { values, done(ok), wait() }` after a change settles; `.s4-form-status` reads "Saving…" then "Saved" |
| Messages | `data-msg-required`, `-type`, `-pattern`, `-min`, `-max`, `-length`, or `data-msg` on the control. The names follow the problem, not the attribute: `minlength` and `maxlength` both read `data-msg-length` (`data-msg-min` and `data-msg-max` win over it for a value that is too short or too long), `min` reads `data-msg-min`, `max` `data-msg-max`. An unknown name (`data-msg-minlength`) is silently ignored |

Script: `S4.form.validate(form)`, `S4.form.values(form)`, `S4.form.saved(form, 'Saved')`.

**A rule the browser cannot check** (passwords that must match, an expiry in the past, a code the server refused): set it
on the control with the browser's own `setCustomValidity(message)`, and clear it with `setCustomValidity('')`. The form
then treats it like any other problem: shown on leaving the field and on submit, under the field, in Orion's words, and
`s4-submit` waits until it is cleared. Set it before the check runs, in the control's `input` or `change` handler:

```js
repeat.addEventListener('input', () => repeat.setCustomValidity(repeat.value === pass.value ? '' : 'The passphrases don’t match.'));
```

Your message shows unless the control also has a catch-all `data-msg`, which wins. A server's answer after submit goes
straight onto the field: `field.setAttribute('data-error', 'That code has expired. Ask for a new one.')`. Listen for
`s4-submit`, never the form's own `submit`: the form checks itself on submit, and a `submit` handler of yours may run
before it.

**In a floating panel** the form is the panel's content and its submit button stands in the panel's actions, with
`form="its-id"` and no `data-close`; the script closes the panel from `s4-submit` ([Floating Panels](../sheet/), "A form in a panel").

**When to use what**
- A form you send (sign up, checkout, a new record): a submit button, errors on blur.
- Settings and anything edited in place: `data-autosave`, no Save button, a quiet "Saved".
- Something reversible (remove, archive, move): do it and offer **Undo** in a snackbar. Keep "Are you sure?" for what
  is serious and cannot be undone (the placement ladder, decision 0047).

**Do** write messages that say how to fix it ("Enter the email you signed up with."), in sentence case.
**Don't** disable the submit button until the form is valid (people cannot tell why); don't validate on every key.

**Accessibility:** errors set `aria-invalid` and are tied to the field with `aria-describedby`; the cursor is never
moved into a field for you (decision 0049); the saved mark is a status region.
**Tokens:** `--s4-color-success`, label type scale, `--s4-space-*`. **Motion:** State.

<!-- sheet
<form class="s4-form" method="post">
  <div class="s4-text-field"><input id="e" name="email" type="email" required data-msg-required="Enter your email." data-msg-type="That doesn’t look like an email address."><label for="e">Email</label></div>
  <div class="s4-form-actions"><button class="s4-button" type="submit">Create Account</button></div>
</form>
~ `.s4-form-row` · `data-autosave` with `.s4-form-status` · messages: `data-msg-required`, `-type`, `-pattern`, `-min`, `-max`, `-length` · in a panel: [sheet](#sheet)
> S4.form.validate S4.form.values s4-submit s4-invalid s4-save
-->
