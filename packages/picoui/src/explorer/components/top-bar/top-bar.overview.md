# Top bar

The navigation of an app as one dark line over its content: the brand, the entries, the app's own content, the actions
and the user.

## Live demo

```html live
<ui-top-bar headline="Back Office" subheadline="Acme Corporate" active="home"></ui-top-bar>
```

```ts live
import 'picoui/top-bar';

import { icons } from '../../icons.js';
import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const bar = document.querySelector('ui-top-bar')!;

bar.items = navItems;
bar.folders = navFolders;
bar.groups = navGroups;
bar.actions = [{
  id: 'notifications',
  label: 'Notifications',
  icon: icons.bell,
  onSelect: () => {},
}];
bar.user = { name: 'Anna Schmidt', detail: 'Administrator' };
bar.userMenu = [
  { label: 'Profile', icon: icons.user },
  {
    items: [{ label: 'Sign out', icon: icons.logout }],
  },
];

bar.addEventListener('navigate', (event) => {
  event.preventDefault();
  bar.active = event.detail.id;
});
```

## When to use

- An app with a handful of main entries, and room for the content below across the whole width.
- Groups of many pages behind an entry: a menu of two panes, folders on the left and their pages on the right.
- The same data as a [nav tree](#nav-tree): an app may show its navigation either way.

When not:

- A whole frame with the content, a start page and open pages: the [cockpit](#cockpit), which has a top bar in it.
- The header of one app inside a larger one: the [app frame](#app-frame).
- Deep navigation in more than two levels: a [nav tree](#nav-tree).

## Features

- **The navigation**: the nav tree's items. See [Navigation](#top-bar/navigation).
- **Groups**: an entry with a menu of its folders and pages. See [Groups](#top-bar/groups) and
  [Sections of folders](#top-bar/sections-of-folders).
- **The brand**: a logo, a headline and a subheadline, a button to the start page. See [Brand](#top-bar/brand).
- **Actions and the user**: icon buttons, and an avatar with a menu. See
  [Actions and user](#top-bar/actions-and-user) and [User menu](#top-bar/user-menu).
- **Narrow**: the entries that do not fit go into "More". See [Narrow](#top-bar/narrow).

## Keyboard

| Key                     | What it does                                          |
| ----------------------- | ----------------------------------------------------- |
| Arrow Left, Arrow Right | To the previous and the next entry                    |
| Home, End               | To the first and the last entry                       |
| Arrow Down              | On a group: opens its menu and goes into it           |
| Arrow Up, Arrow Down    | In a menu: to the previous and the next row of a pane |
| Arrow Right, Arrow Left | In a menu: into a folder's pages, and back            |
| Escape                  | Closes the menu, the focus back on its entry          |

## Good to know

- It is always dark, on a light page too; there is no light variant.
- A menu opens by a click, not by the pointer alone; while one is open, the pointer switches between them.
- It never navigates itself: a click fires `navigate`, the app's router does the rest.
- It has no search and no layout of its own for a phone: there everything is in "More".
