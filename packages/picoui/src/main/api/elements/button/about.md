# The button

- After the design language's `.ui-button`: a native `<button type="button">` in the shadow root (`delegatesFocus`, the
  part `button`) around the element's content (the default slot: text, icons).
- `type`: `submit` (the default, like a `<button>`), `reset`, `button`; `variant`: `secondary` (the default),
  `primary`, `subtle`, `link`; `danger` (below); `size`: `small`, `medium` (the default), `large` (only the text size, the
  padding in `em` follows it). As high as a field of the same text size (32px at 14px), also with only an icon. A missing or invalid attribute is the default; an invalid property throws a
  `RangeError`. `disabled`; `form`, `labels`.
- `danger` (a boolean attribute, reflected; the menu button's too): the button destroys something. It is the danger
  color, the `variant` how loud: `secondary` outlined (deleting is only on offer), `primary` filled (it is the main
  action), `subtle` and `link` only the text. The text, the border and the focus ring in the theme's `dangerColor`,
  under the pointer a tint of it.
  - The only color of a button: success is a result (a toast, a badge), a warning is about the situation (an alert,
    a dialog). So no tone.
- `subtle`: no fill at rest (a resting fill is the `secondary` one's); under the pointer a translucent tint of the
  text color (6%, pressed 12%), not the theme's opaque grays, so it shows on any ground: a tinted card, a gray
  page, a dark bar. The menu button's too.
- On a touch screen (the package's "Theme"): 44px high and at least as wide, with a text. A small one, a link and
  one with only an icon keep their size, and their area to tap grows to 44px around their middle (a pseudo-element,
  so nothing moves).
  - Only an icon: its content has no text (`data-icon-only` on the inner button, read with each render, again
    when the slot's content changes); the menu button's also has no chevron (`chevronless`).
- `link`: a text in the accent without padding, background or border, never underlined; under the pointer its
  letters get a fine stroke (`0.02em`: a bit bolder, the same width), pressed a darker accent. Its focus ring has the other buttons' corners, `2px` out, like the
  link element's: the theme's offset would touch the letters. Beside the text it has `0.25em` more room, a padding
  that a negative margin takes back: the text stays in line with what is around it.
- No adapter in its config: it has no texts; a provider gives it only the theme. Its React component registers one class (`internal-button-<n>`).
- Form-associated: `submit` calls the form's `requestSubmit()` (so the form's fields are validated), `reset` its
  `reset()`; after the click's whole dispatch (a task), so a listener anywhere on the way (also React's on its root)
  cancels it with `preventDefault()`, like a `<button>`'s activation.
- The form's `submit` event has no `submitter`: the browser takes only its own buttons as submitters. No stand-in
  native button (its `submitter` would not be the element). Once the browsers let a custom element be a submit
  button, see `WAITING-FOR-BROWSERS.md`.
- `name` and `value` (attributes, reflected, `''` by default), like a `<button>`'s: the button's form value is its
  `value` only while `requestSubmit()` runs from its click (the `submit` event and the form's data are made in it:
  its listeners' `new FormData(form)`, React's form actions, the browser's own submission), else none. So only the
  button that submits is in the form's data, and the app learns which one.
- Enter in a field (the text kinds, the number field) clicks the form's default button, like a browser's implicit
  submission: its first submit button in `form.elements`, native or this package's (which says so by an internal
  key, `shared/implicit-submit.ts`: `isSubmitButton`). So its `onClick` runs, its value is sent, and a disabled one
  submits nothing; without a submit button the form is submitted by itself (`requestSubmit()`).
- Disabled (also by a disabled fieldset): no `click` at all (stopped before the app's listeners: a click on its
  slotted content is not stopped by the inner button's `disabled`).
- The host's `aria-label`, `aria-description`, `aria-pressed`, `aria-expanded`, `aria-haspopup`, `aria-current`,
  `aria-keyshortcuts` and `aria-disabled` go to the inner button (the one assistive tech meets), and follow their
  changes: an icon-only button is named by `aria-label`.
- `aria-disabled="true"`: only the look of a disabled button; it keeps the focus and its click (a dialog's Confirm
  of an invalid form: the click shows what is missing).
