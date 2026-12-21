# Checkbox

One box with its label: a yes or no in a form, sent with the form like an `<input type="checkbox">`.

## Live demo

```html live
<div class="app-form">
  <ui-checkbox label="Newsletter" description="Once a month, no more" checked></ui-checkbox>
  <ui-checkbox label="Share it with the team"></ui-checkbox>
  <ui-checkbox label="Not available" disabled></ui-checkbox>
</div>
```

## When to use

- An option the user agrees to or turns on, which counts when the form is saved: "Send me the newsletter".
- A consent that is required: the terms of use.

When not:

- A setting that works at once, without a save: a [switch](#switch).
- Several options under one label: a [checkbox group](#checkbox-group).
- One out of several: a [radio group](#radio-group).

## Features

- **States**: checked, not checked, disabled, and a description below the label. See [States](#checkbox/states).
- **Its value in the form**: a checked box sends its `value` (`on` by default), a box that is not checked sends
  nothing. See [Value](#checkbox/value) and [In a form](#checkbox/in-a-form).
- **Some of them**: `indeterminate` shows a dash, for a box that stands for several others. See
  [Some of them](#checkbox/some-of-them).
- **Required**: the box must be checked, with a message in the app's language. See
  [In another language](#checkbox/in-another-language).

## Keyboard

| Key   | What it does                  |
| ----- | ----------------------------- |
| Space | Checks the box or unchecks it |

## Good to know

- Only the box and its label take the click, not the empty room beside them.
- `indeterminate` is a property only, and the user's next change ends it; `checked` stays what it was.
- The attribute `checked` is the start value, which a form's reset goes back to.
