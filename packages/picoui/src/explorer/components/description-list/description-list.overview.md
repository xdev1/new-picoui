# Description list

Labels with their values, e.g. a record's fields: the labels in one column, each value beside its label.

## Live demo

```html live
<ui-description-list style="max-width: 32rem">
  <ui-description-list-item label="Status"><ui-badge tone="info">Planned</ui-badge></ui-description-list-item>
  <ui-description-list-item label="Start">December 14, 2026, 10:00 AM</ui-description-list-item>
  <ui-description-list-item label="Room">Berlin, 4th floor</ui-description-list-item>
  <ui-description-list-item label="Website">
    <ui-link href="https://example.com">example.com</ui-link>
  </ui-description-list-item>
</ui-description-list>
```

## When to use

- The fields of a record that is only shown: a meeting's details, a member's data.
- A few facts about something, each with its name.

When not:

- Fields to fill in: see [Form layout](#form-layout).
- Many records with the same fields: see [Data table](#data-table).
- A list without labels: a plain list of the app's.

## Features

- **Labels in one column**, as wide as the longest, aligned to its end. See [Labels and values](#description-list/labels-and-values).
- **Any value**: a text, a badge, a link. See [Any value](#description-list/any-value).
- **With a heading** in a card. See [In a card](#description-list/in-a-card).
- **Labels above their values** in a narrow list. See [Narrow](#description-list/narrow).

## Good to know

- The entries are the list's item elements, its direct children.
- For assistive tech it is a list, each entry read as its label, then its value.
- An empty value is the app's to show, e.g. as a dash.
