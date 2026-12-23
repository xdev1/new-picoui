# Buttons

The button of forms and toolbars: a text, an icon or both, in four variants and three sizes. It submits or resets its
form like a `<button>`.

## Live demo

Every variant, and below it the same in the danger color.

```html live
<ui-stack>
  <div class="app-buttons">
    <ui-button type="button" variant="primary">Primary</ui-button>
    <ui-button type="button">Secondary</ui-button>
    <ui-button type="button" variant="subtle">Subtle</ui-button>
    <ui-button type="button" variant="link">Link</ui-button>
  </div>
  <div class="app-buttons">
    <ui-button type="button" variant="primary" danger>Primary</ui-button>
    <ui-button type="button" danger>Secondary</ui-button>
    <ui-button type="button" variant="subtle" danger>Subtle</ui-button>
    <ui-button type="button" variant="link" danger>Link</ui-button>
  </div>
</ui-stack>
```

## When to use

- An action of the page: save, delete, open a dialog.
- The submit and the reset button of a form.

When not:

- Several actions behind one button: a menu button, see [Menus](#menus).
- A link to another page inside a text: an `<a>`. The variant `link` only looks like one.
- A setting that is on or off: a [switch](#switch).

## Features

- **Variants**: `secondary`, `primary`, `subtle` and `link`. See [Variants](#buttons/variants).
- **Danger**: every variant in the danger color, for a button that destroys something. See [Danger](#buttons/danger).
- **Sizes**: `small`, `medium` and `large`; a button is as high as a field of the same text size. See
  [Sizes](#buttons/sizes).
- **Icon only**: named by its `aria-label`. See [Icon](#buttons/icon).
- **In a form**: `submit` validates the form's fields, `reset` puts them back. See [In a form](#buttons/in-a-form).
- **Outside its form**: `form` names the form by its id. See [Outside its form](#buttons/outside-its-form).

## Keyboard

| Key          | What it does      |
| ------------ | ----------------- |
| Enter, Space | Clicks the button |

## Good to know

- Its `type` is `submit` by default, like a `<button>`'s: a button that only runs a script needs `type="button"`.
- One primary button per view: it is the answer the user most likely gives.
- A disabled button fires no click. With `aria-disabled="true"` it only looks disabled and still
  gets the click, e.g. to show what is missing.
- The form's `submit` event has no `submitter`: the browser takes only its own buttons as submitters. Which button
  submitted the form, its `name` and `value` in the form's data tell, as a `<button>`'s; they are there only while it
  submits. Enter in a field clicks the form's first submit button, as in a form of native buttons.
