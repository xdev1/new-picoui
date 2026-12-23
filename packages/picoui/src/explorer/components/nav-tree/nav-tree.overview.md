# Nav tree

The navigation of an app as a tree: items in groups and folders, one of them active. For a sidebar, or anywhere a list
of the app's pages is needed.

## Live demo

```html live
<nav class="app-sidebar">
  <ui-nav-tree active="home" headline="Back Office"></ui-nav-tree>
</nav>
```

```ts live
import 'picoui/nav-tree';

import { navFolders, navItems } from './data.js';

const tree = document.querySelector('ui-nav-tree')!;

tree.items = navItems;
tree.folders = navFolders;

tree.addEventListener('navigate', (event) => {
  event.preventDefault();
  tree.active = event.detail.id;
});
```

## When to use

- The sidebar of an app with more pages than fit in one line.
- Pages in two levels: groups with a heading, folders that open and close.
- The same data as a [top bar](#top-bar): an app may show its navigation either way.

When not:

- A whole frame with a sidebar, a user and a start page: the [cockpit](#cockpit), which has a nav tree in it.
- A tree of data of any depth, with a selected node: the [tree view](#tree-view).
- A handful of views of one record: [tabs](#tabs).

## Features

- **Items as data**: an id, a label, a link, an icon. See [Items](#nav-tree/items).
- **Groups and folders**: by the items' `group` and `folder`. See
  [Groups and folders](#nav-tree/groups-and-folders).
- **Many groups**: headings that close, or one group at a time, chosen in a select. See
  [Many groups](#nav-tree/many-groups).
- **Many folders**: closed but the active item's. See [Collapsed folders](#nav-tree/collapsed-folders).
- **Badges and marks**: a count, a status, a dot. See [Badges and marks](#nav-tree/badges-and-marks).
- **Item menus**: a ⋯ button and the right click. See [Item menus](#nav-tree/item-menus).
- **A headline and fixed parts** above and below the list. See
  [Headline and fixed parts](#nav-tree/headline-and-fixed-parts).
- **Density**: `compact`, `normal`, `comfortable`. See [Density](#nav-tree/density).
- **The active item** in the accent or in gray. See [Selection appearance](#nav-tree/selection-appearance).

## Keyboard

| Key                  | What it does                                       |
| -------------------- | -------------------------------------------------- |
| Arrow Up, Arrow Down | To the previous and the next item or heading       |
| Home, End            | To the first and the last one                      |
| Arrow Right          | Opens a folder or a group; open, to its first item |
| Arrow Left           | Closes it; on an item, to its folder or group      |
| Enter                | Opens the item                                     |

## Good to know

- It never changes `active` itself: a click fires `navigate`, the app's router does the rest.
- The items are buttons, not links: there is no "open in a new tab" from the navigation.
- It is no landmark: the app wraps it in a `<nav>`.
- With a height from the app only the list scrolls; without one the tree is as tall as its content.

[Try its settings in the playground →](#nav-tree/playground): a control per attribute, badges, menus and a dark
sidebar.
