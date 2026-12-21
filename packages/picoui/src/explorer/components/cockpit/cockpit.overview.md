# Cockpit

The frame of an app: its navigation, the app's content beside or below it, a start page and the pages that are open.
One set of data for all of it. The frame around this explorer is a cockpit too.

## Live demo

```html live
<div class="app-window" style="height: 26rem">
  <ui-cockpit headline="Back Office" subheadline="Acme Corporate" start-page>
    <main class="app-page"></main>
  </ui-cockpit>
</div>
```

```ts live
import 'picoui/cockpit';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const cockpit = document.querySelector('ui-cockpit')!;
const page = document.querySelector('main')!;

cockpit.items = navItems;
cockpit.folders = navFolders;
cockpit.groups = navGroups;
cockpit.user = { name: 'Anna Schmidt', detail: 'Administrator' };

cockpit.addEventListener('navigate', (event) => {
  const { id } = event.detail;

  event.preventDefault();
  cockpit.active = id;
  cockpit.open = id === '' || cockpit.open.includes(id) ? cockpit.open : [...cockpit.open, id];
  page.textContent = navItems.find((item) => item.id === id)?.label ?? '';
});

cockpit.addEventListener('close', (event) => {
  cockpit.open = cockpit.open.filter((id) => id !== event.detail.id);
  cockpit.active = cockpit.active === event.detail.id ? (cockpit.open.at(-1) ?? '') : cockpit.active;
  page.textContent = navItems.find((item) => item.id === cockpit.active)?.label ?? '';
});
```

## When to use

- The outermost frame of an app with several pages or micro-apps.
- The navigation should be a top bar or a sidebar by one attribute, and a drawer on a phone by itself.
- A start page of the app's pages as cards, without writing one.

When not:

- Only a navigation, in a frame of the app's own: a [top bar](#top-bar) or a [nav tree](#nav-tree).
- The frame of one app inside the cockpit's content: the [app frame](#app-frame).

## Features

- **Top navigation**: a top bar over the content. See [Top navigation](#cockpit/top-navigation).
- **Sidebar**: a dark sidebar with a nav tree, the user at its foot. See [Sidebar](#cockpit/sidebar).
- **Narrow**: a head line and the sidebar as a drawer. See [Narrow](#cockpit/narrow).
- **A start page**: the pages as cards, with a filter. See [Start page](#cockpit/start-page).
- **Actions and the user**: see [Actions and user](#cockpit/actions-and-user).
- **Open items**: a taskbar of the open pages, each to close. See [Open items](#cockpit/open-items).

## Keyboard

The navigation has the keys of the [top bar](#top-bar/overview/keyboard) or of the
[nav tree](#nav-tree/overview/keyboard).

| Key                     | What it does                                           |
| ----------------------- | ------------------------------------------------------ |
| Arrow Left, Arrow Right | In the taskbar: to the previous and the next open page |
| Home, End               | In the taskbar: to the first and the last one          |
| Delete                  | In the taskbar: closes the focused page                |
| Enter                   | In the start page's filter: opens the first card       |
| Escape                  | In the start page's filter: clears it                  |
| Arrow Down              | In the start page's filter: to the first card          |

## Good to know

- It fills its container: the app gives the height (`100dvh` for the window), and only the content scrolls.
- It loads nothing and opens nothing: `active` and `open` are the app's, set on `navigate` and `close`.
- The taskbar does not show in the narrow layout.

[Try its settings in the playground →](#cockpit/playground): both navigations, the narrow layout with its drawer,
and the taskbar.
