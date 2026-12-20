# The button

- After the design language's `.ui-button`: a native `<button type="button">` in the shadow root (`delegatesFocus`, the
  part `button`) around the element's content (the default slot: text, icons).
- `type`: `submit` (the default, like a `<button>`), `reset`, `button`; `variant`: `secondary` (the default),
  `primary`, `danger`, `subtle`, `link`; `size`: `small`, `medium` (the default), `large` (only the text size, the
  padding in `em` follows it). As high as a field of the same text size (32px at 14px), also with only an icon. A missing or invalid attribute is the default; an invalid property throws a
  `RangeError`. `disabled`; `form`, `labels`.
- `link`: a text in the accent without padding, background or border, never underlined; under the pointer its
  letters get a stroke (bolder, the same width), pressed a darker accent.
- No adapter in its config: it has no texts; a provider gives it only the theme. Its React component registers one class (`internal-button-<n>`).
- Form-associated: `submit` calls the form's `requestSubmit()` (so the form's fields are validated), `reset` its
  `reset()`; after the click's whole dispatch (a task), so a listener anywhere on the way (also React's on its root)
  cancels it with `preventDefault()`, like a `<button>`'s activation.
- The form's `submit` event has no `submitter`, and the button sends no `name` and `value`: the browser takes only its
  own buttons as submitters.
- Disabled (also by a disabled fieldset): no `click` at all (stopped before the app's listeners: a click on its
  slotted content is not stopped by the inner button's `disabled`).
- The host's `aria-label`, `aria-description`, `aria-pressed`, `aria-expanded`, `aria-haspopup`, `aria-current`,
  `aria-keyshortcuts` and `aria-disabled` go to the inner button (the one assistive tech meets), and follow their
  changes: an icon-only button is named by `aria-label`.
- `aria-disabled="true"`: only the look of a disabled button; it keeps the focus and its click (a dialog's Confirm
  of an invalid form: the click shows what is missing).
