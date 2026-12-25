# List with detail

A list of entries and, beside it, what the app shows of the chosen one: messages, contacts, records. In a narrow place one of
the two shows, with a button back to the list.

## Live demo

```html live
<ui-list-detail label="Messages" selected="agenda" style="height: 24rem">
  <ui-stack gap="small">
    <ui-heading level="3"></ui-heading>
    <ui-text></ui-text>
  </ui-stack>
</ui-list-detail>
```

```ts live
import 'picoui/heading';
import 'picoui/list-detail';
import 'picoui/stack';
import 'picoui/text';

import { itemOf, messages } from './data.js';

const list = document.querySelector('ui-list-detail')!;

function show(id: string) {
  const message = messages.find((each) => each.id === id);

  document.querySelector('ui-heading')!.textContent = message?.subject ?? '';
  document.querySelector('ui-text')!.textContent = message?.text ?? '';
}

list.items = messages.map(itemOf);
list.addEventListener('select', (event) => show(event.detail.id));
show(list.selected);
```

## When to use

- The user goes through many entries and looks at one after the other: a mailbox, an address book, requests to answer.
- An entry is known by a name and a line of text.

When not:

- Entries that are compared by their columns, sorted or edited in place: the [data table](#data-table).
- A tree of folders or categories: the [tree view](#tree-view).
- The pages of an app: the [nav tree](#nav-tree).

## Features

- **Entries as data**: a label, a description, a detail and an icon. See [Entries](#list-detail/entries).
- **Groups and new entries**: headings, a dot and a bold label. See
  [Groups and new entries](#list-detail/groups-and-new-entries).
- **A search above the list**, and a content for "nothing chosen". See
  [Above the list, nothing chosen](#list-detail/above-the-list-nothing-chosen).
- **Menus**: by the right click and a ⋯. See [A menu per entry](#list-detail/a-menu-per-entry).
- **An action per group**: a button at a heading, e.g. to add an entry. See
  [An action per group](#list-detail/an-action-per-group).
- **Own look** of an entry. See [Own look](#list-detail/own-look).
- **A width to drag**: the line between the two sides. See [A width to drag](#list-detail/a-width-to-drag).
- **Narrow places**: one side at a time. See [In a narrow place](#list-detail/in-a-narrow-place).

## Keyboard

The list is one tab stop.

| Key                  | What it does                           |
| -------------------- | -------------------------------------- |
| Arrow Up, Arrow Down | Chooses the previous or the next entry |
| Home, End            | Chooses the first or the last entry    |
| Enter, Space         | Chooses the entry                      |
| Shift+F10            | Opens the entry's menu                 |

In a narrow place the arrows, Home and End only move; Enter opens the entry.

## Good to know

- Give it a height: then the list and the content scroll on their own.
- An entry that a search hides stays chosen, and its content stays in sight.
- The app may cancel `select`, e.g. while the content has unsaved changes; also on the way back to the list.
