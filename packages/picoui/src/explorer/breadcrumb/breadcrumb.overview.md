# Breadcrumb

The way to the current page: the pages above it, each a step back, then the current one.

## Live demo

```html live
<ui-breadcrumb>
  <ui-breadcrumb-item href="#breadcrumb">Boards</ui-breadcrumb-item>
  <ui-breadcrumb-item href="#breadcrumb">Supervisory Board</ui-breadcrumb-item>
  <ui-breadcrumb-item>Meeting of December 14</ui-breadcrumb-item>
</ui-breadcrumb>
```

## When to use

- A page that lies below other pages (a board's meeting, a file in folders), above its header.

When not:

- In an app frame: it has its breadcrumb built in, this one. See [App frame](#app-frame).
- A single link in a text: see [Link](#link).
- Switching between pages of the same level: see [Tabs](#tabs).

## Features

- **Entries as data**, the last one the current page. See [Items](#breadcrumb/items).
- **An icon** before an entry's label. See [Icons](#breadcrumb/icons).
- **Entries as markup**, without a script. See [Markup](#breadcrumb/markup).
- **An app's router** navigates: a cancelable event. See [Router](#breadcrumb/router).
- **A short form** for a narrow place. See [Compact](#breadcrumb/compact).

## Keyboard

| Key            | What it does               |
| -------------- | -------------------------- |
| Tab            | Moves from entry to entry. |
| Enter or Space | Goes to the entry's page.  |

## Good to know

- It is one line: an entry that does not fit is cut with an ellipsis.
- Its entries are buttons, not links, like the navigation's: the browser shows no URL for them.
- The item elements count only while `items` is empty.
