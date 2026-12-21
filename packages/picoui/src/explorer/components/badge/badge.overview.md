# Badge

A short text in a pill, in one of five tones and four appearances: the status of a record, a count, a mark like "New". Only a display.

## Live demo

```html live
<ui-stack gap="small">
  <ui-cluster gap="small">
    <ui-badge>Draft</ui-badge>
    <ui-badge tone="info">New</ui-badge>
    <ui-badge tone="success">Active</ui-badge>
    <ui-badge tone="warning">Expiring</ui-badge>
    <ui-badge tone="danger">Overdue</ui-badge>
  </ui-cluster>
  <ui-cluster gap="small">
    <ui-badge appearance="tinted">Draft</ui-badge>
    <ui-badge tone="info" appearance="tinted">New</ui-badge>
    <ui-badge tone="success" appearance="tinted">Active</ui-badge>
    <ui-badge tone="warning" appearance="tinted">Expiring</ui-badge>
    <ui-badge tone="danger" appearance="tinted">Overdue</ui-badge>
  </ui-cluster>
  <ui-cluster gap="small">
    <ui-badge appearance="outlined">Draft</ui-badge>
    <ui-badge tone="info" appearance="outlined">New</ui-badge>
    <ui-badge tone="success" appearance="outlined">Active</ui-badge>
    <ui-badge tone="warning" appearance="outlined">Expiring</ui-badge>
    <ui-badge tone="danger" appearance="outlined">Overdue</ui-badge>
  </ui-cluster>
  <ui-cluster gap="small">
    <ui-badge appearance="dot">Draft</ui-badge>
    <ui-badge tone="info" appearance="dot">New</ui-badge>
    <ui-badge tone="success" appearance="dot">Active</ui-badge>
    <ui-badge tone="warning" appearance="dot">Expiring</ui-badge>
    <ui-badge tone="danger" appearance="dot">Overdue</ui-badge>
  </ui-cluster>
</ui-stack>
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
- **Appearances**: `filled`, `tinted`, `outlined` and `dot`. See [Appearances](#badge/appearances).
- **With an icon**: any content before the text. See [Icon](#badge/icon).
- **In a page header**: after the title. See [In a page header](#badge/in-a-page-header).

## Good to know

- The text says what the tone means: a color alone is not read by everyone.
- It has no role and no click: a badge that does something is a button.
- The same pill is the badge of a nav tree's and a top bar's item.
