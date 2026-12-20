# Quick search

A dialog that finds what the user is looking for by a typed text: the app's pages, records, commands. A key opens it
anywhere on the page (Ctrl+K, on a Mac ⌘K), or the app does.

## Live demo

```html live
<ui-cluster>
  <ui-button type="button">Search</ui-button>
  <ui-quick-search placeholder="Search pages and customers"></ui-quick-search>
</ui-cluster>
```

```ts live
import 'picoui/button';
import 'picoui/quick-search';

import { pages } from './data.js';
import { findCustomers } from './server.js';

const search = document.querySelector('ui-quick-search')!;

search.items = pages;
search.load = (query, signal) => findCustomers(query, signal);

document.querySelector('ui-button')!.addEventListener('click', () => {
  search.open = true;
});
```

## When to use

- An app with more pages than its navigation shows at a glance: the way to any of them in a few letters.
- One place to find records of several kinds (customers, orders, documents).
- Commands for users who work with the keyboard.

When not:

- Choosing a value of a form: a choice field, see [Choices](#choices).
- Filtering what a page lists: the list's own search, see [Data table](#data-table).
- A few actions at a button: a menu, see [Menus](#menus).

## Features

- **Its own entries**, searched and ranked by the element. See [Entries](#quick-search/entries).
- **Recent entries** first, while nothing is typed. See [Recent entries](#quick-search/recent-entries).
- **Entries of a server**, loaded for the typed text. See [Loaded results](#quick-search/loaded-results).
- **Commands**: an entry may be a function. See [Commands](#quick-search/commands).
- **Any key** opens it, or none. See [Shortcut](#quick-search/shortcut).
- **Below a bar**, dark like it. See [Below a bar](#quick-search/below-a-bar).
- **In an app's frame**, opened by one of its actions. See [In a cockpit](#quick-search/in-a-cockpit).

## Entries and results

- Its `items` are a fixed list. Without a typed text all of them show, by their groups.
- A typed text shows the entries with every word in their label, description or group. The order: a label that starts
  with the text, one with a word that does, one that contains it, then the rest.
- What `load` gives comes after them, as it is: the source filters and orders it.
- Choosing an entry closes the dialog, then calls the entry's `onSelect`, else fires `select`. An entry's `href` is
  opened by script unless a router cancels `select`.

## Keyboard

| Key                | What it does                                    |
| ------------------ | ----------------------------------------------- |
| Ctrl+K, ⌘K         | Opens the quick search, and closes it.          |
| Up, Down           | To the entry before or after, around the ends.  |
| Page Up, Page Down | Ten entries up or down.                         |
| Enter              | Chooses the highlighted entry.                  |
| Escape             | Closes it; the focus goes back to where it was. |

## Good to know

- It has no box and no button: the app opens it by `open`, from a button of its own.
- A shortcut the app has taken already (a canceled key) is left alone, and so is one in a part of the page that is not
  shown.
- With several quick searches on a page that have the same shortcut, the first one opens.
