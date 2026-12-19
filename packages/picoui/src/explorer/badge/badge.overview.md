# Badge

A short text in a pill, in one of five tones: the status of a record, a count, a mark like "New". Only a display.

## Live demo

```html live
<div class="app-buttons">
  <ui-badge>Draft</ui-badge>
  <ui-badge tone="info">New</ui-badge>
  <ui-badge tone="success">Active</ui-badge>
  <ui-badge tone="warning">Expiring</ui-badge>
  <ui-badge tone="danger">Overdue</ui-badge>
</div>
```

## When to use

- A status beside a title or in a table's cell: "Active", "Overdue", "Draft".
- A short mark that should stand out from the text around it.

When not:

- Something to click or to remove: a button, or the chips of a field with several values, see [Choices](#choices).
- A message to the user: a toast, see [Toasts](#toasts), or a [status view](#status-view).
- A long text: a badge is a word or two.

## Features

- **Tones**: `neutral`, `info`, `success`, `warning` and `danger`. See [Tones](#badge/tones).
- **With an icon**: any content before the text. See [Icon](#badge/icon).
- **In a page header**: after the title. See [In a page header](#badge/in-a-page-header).

## Good to know

- The text says what the tone means: a color alone is not read by everyone.
- It has no role and no click: a badge that does something is a button.
- The same pill is the badge of a nav tree's and a top bar's item.
