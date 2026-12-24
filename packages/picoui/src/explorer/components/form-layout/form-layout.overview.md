# Form layout

The layout of a form: its fields one below the other, their labels above or beside them, in sections with a heading.

## Live demo

```html live
<ui-form-layout labels="aside" style="max-width: 32rem">
  <ui-form-section heading="Person">
    <ui-text-field label="Full name" description="As on the passport"></ui-text-field>
    <ui-date-field label="Date of birth"></ui-date-field>
  </ui-form-section>
  <ui-form-section heading="Contact">
    <ui-email-field label="Email"></ui-email-field>
    <ui-checkbox label="Send me updates"></ui-checkbox>
  </ui-form-section>
</ui-form-layout>
```

## When to use

- Any form of more than a field or two: the labels line up, the gaps are the same everywhere.
- Labels beside the fields, in a column as wide as the longest label, without a fixed width.
- A long form in named sections, each with its own actions.

When not:

- Fields side by side in a toolbar or a filter line: a cluster, see [Layout](#layout).
- A page's layout: the form layout places fields, nothing else.

## Features

- **Labels above**: the default. See [Labels above](#form-layout/labels-above).
- **Labels aside**: in their own column, aligned to its end or its start. See
  [Labels aside](#form-layout/labels-aside).
- **Sections**: a heading, a line, and actions at its end. See [Sections](#form-layout/sections).
- **Buttons**: the form's buttons in the fields' column. See [Buttons](#form-layout/buttons).
- **A disabled section**: a `<fieldset disabled>` around it disables every control in it. See
  [Disabled section](#form-layout/disabled-section).

## Good to know

- Only its direct children are laid out, and those of its sections: a field in a `<div>` keeps its label above.
- In a narrow layout the labels go above their fields by themselves.
- A checkbox and a switch keep their label after the box, in the fields' column.
- Anything else, like a text, spans both columns; buttons belong in the form actions.
- One column: there are no fields side by side and no `colspan`.
