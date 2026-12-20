# The text field

- Every field's host is a block (`display: flex`, a column): it fills its container's width, like a form's rows; a
  narrower one gets its width from its container (a grid's track, a flex item's size). A checkbox's, a switch's and
  an option's label is only as wide as its box and text: a click beside it changes nothing. (The subtle select field
  stays inline, as wide as its value.)
- Shadow DOM (`delegatesFocus`): a label (`label`, with a `*` when `required`), a description (`description`, between
  the label and the input), the input, the message. Each a part: `label`, `description`, `input`, `error`; the required mark in the label too (`required-mark`). An empty
  label or description is not rendered.
- Properties and attributes like an `<input>`: `value` (the property; the attribute `value` is `defaultValue`, the value
  until the user or the property changes it, and after a reset), `name`, `placeholder`, `autocomplete`, `required`,
  `disabled`, `readOnly` (`readonly`), `minLength` (`0`: none), `maxLength` (`Infinity`: none; the user cannot type
  more); a negative limit throws a `RangeError`. `form`, `labels`, `validity`, `validationMessage`, `willValidate`,
  `checkValidity()`, `reportValidity()`, `setCustomValidity()`, the selection's members (`setSelectionRange(start,
  end)`, e.g. a file's name without its extension; `select()`, `selectionStart`, `selectionEnd`,
  `selectionDirection`; the explorer's "Selecting the text"), so a library that gets the element as React's `ref`
  finds what an `<input>` has. They are the inner input's, with the element's value put in first (also before a
  render); an email field has no selection (`null`), like `<input type="email">`.
- `autocomplete`: `off` by default in all four fields of text (also the email and the password field), and for an
  empty attribute: business forms do not want the browser's old entries. Suggestions only with a value the app gives
  (`on`, `name`, `email`, `current-password`, `new-password`, …); a login form gives `current-password`, or a
  password manager may not offer its password.
- Form-associated: the value is submitted under `name`; a form's reset restores `defaultValue` and forgets the
  message; a disabled fieldset disables it; Enter submits the form, by a click on its default button (see "The button").
- Validity: the app's error (`setCustomValidity`) first, then `valueMissing`, `tooShort` (only a value that is not
  empty), `tooLong`; computed by the field (not the inner input's), so also for a value set by script. A disabled or
  read-only field is not validated.
- The message shows like the browser's `:user-invalid`: nothing while untouched; a change that makes the field invalid
  marks it at once (`aria-invalid`, the danger border); the message shows on blur after a change, or on a submit
  (the `invalid` event), then follows the value. `checkValidity()` shows nothing.
- The browser's bubble is suppressed (`invalid` canceled): the field shows its message itself; the first invalid field
  of a submit takes the focus.
- The text field (not the email, password or textarea field): the input in a frame (the part `frame`, with the
  border, the focus ring and the invalid border; the input inside it without its own), the slot `start` before the
  input (e.g. a select of how a search matches, a currency; as high as the frame, its content centered) and, with
  `clearable` (a boolean attribute), a clear button (×, `clearValue`) at its end while it has a value, not while it is
  required, disabled or read-only. The button empties it like the user (`input` and `change`, the user-invalid rule),
  out of the Tab order, a press keeps the focus in the input.
- Events: `input` (the input's, composed), `change` (fired by the field: the input's does not leave the shadow root).
- Its texts follow the adapter's `onChange` while connected.
