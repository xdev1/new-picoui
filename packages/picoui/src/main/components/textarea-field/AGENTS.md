# The textarea, the email and the password field

- `TextareaFieldElement`: the text field (its properties, validity, messages, form) with a `<textarea>`. It always
  grows with its text (no switch): `rows` (`2` by default) the least lines, `maxRows` (`max-rows`, `Infinity`: none)
  the most, then it scrolls (`data-scrolls`); a whole number of at least 1, else a `RangeError` (an invalid attribute
  is the default). The height by script (`field-sizing: content` is not in every browser), measured on every change
  and when its width changes (a `ResizeObserver`); no resize handle. Enter starts a new line: no submit.
- `PasswordFieldElement`: the text field with a password input and a button at its end that shows the password
  (`aria-pressed`, one label `showPassword`: "Show password"; out of the Tab order, a press keeps the focus in the
  input; off while disabled). Hidden again on a form's reset.
- `EmailFieldElement`: the text field with an `<input type="email">` (a phone's keyboard for addresses) and an
  envelope at its end (decorative, inside its frame). Its value has no spaces at its ends (dropped, also from a value
  set by the app: the browser's email input drops them too). An address that is none is `typeMismatch`
  (`typeMismatchEmail`: "Please enter an email address."), after `valueMissing`, before `tooShort` and `tooLong`; the
  rule is the HTML standard's (the browser's own; `admin@localhost` is valid), checked by the field, so also in jsdom
  and for a value set by script. An empty field is no mismatch. One address: no `multiple`.
- An element each, not a `type` of the text field: each kind has what it needs (the button, the envelope, the
  growing), and finds by its name.
