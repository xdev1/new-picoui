# App frame

The frame of one app inside a larger one: a header with its icon and title, its modules as tabs, a breadcrumb, and the
app's content below.

## Live demo

```html live
<div class="app-window" style="height: 16rem">
  <ui-app-frame heading="Board Manager" active="boards">
    <main class="app-page">/boards/supervisory/meeting</main>
  </ui-app-frame>
</div>
```

```ts live
import 'picoui/app-frame';

import { crumbsOf, modules, moduleOf } from './data.js';

const frame = document.querySelector('ui-app-frame')!;
const page = document.querySelector('main')!;

frame.modules = modules;
frame.crumbs = crumbsOf('/boards/supervisory/meeting');

frame.addEventListener('navigate', (event) => {
  const { href } = event.detail;

  event.preventDefault();
  frame.active = moduleOf(href);
  frame.crumbs = crumbsOf(href);
  page.textContent = href;
});
```

## When to use

- A micro-app in a page or in a cockpit's content, with a few modules of its own.
- The user should always see where they are: the app, the module, the page.

When not:

- The outermost frame, with the navigation of all apps: the [cockpit](#cockpit).
- The header of one page, with its title and actions: the [page header](#page-header).
- Tabs that switch a part of a page: [tabs](#tabs).

## Features

- **Modules** as tabs, a folder of modules as a menu. See [Modules](#app-frame/modules).
- **Navigation at the start**: the modules in a column beside the content, collapsible to a rail of icons. See
  [Navigation at the start](#app-frame/navigation-at-the-start); always a rail: see
  [Navigation as a rail](#app-frame/navigation-as-a-rail); by the width, the column or the tabs: see
  [Navigation by the width](#app-frame/navigation-by-the-width).
- **A breadcrumb** from "Home" to the current page, or none. See [Breadcrumb](#app-frame/breadcrumb) and
  [Without a breadcrumb](#app-frame/without-a-breadcrumb).
- **A resizable sidebar**: drag the open column's edge, or move it with the arrow keys; `sidebar-width` is its width,
  the event `resize` tells a change. See [Navigation at the start](#app-frame/navigation-at-the-start).
- **The signed-in user** with their menu: at the sidebar's foot, without a sidebar at the header's end.
  See [Navigation at the start](#app-frame/navigation-at-the-start).
- **Back and Forward** buttons, named by their pages. See [Back and Forward](#app-frame/back-and-forward).
- **A close button**, for an app that can be closed where it is shown. See [Closable](#app-frame/closable).
- **An icon, a switcher and an end**: the app's icon, a menu of the other apps on its title, the app's own content at
  the end of the line. See [Icon, switcher and end](#app-frame/icon-switcher-and-end).
- **Narrow**: the tabs become one menu, on a phone the header is one row. See [Narrow](#app-frame/narrow).

## Good to know

- It never changes the URL: a click fires `navigate`, `back` or `forward`, the app's router does the rest.
- It follows its own width, not the window's: it is narrow in a narrow panel on a wide screen.
- It fills its container, whose height the app gives; the header stays on top.
- It has the room at its sides itself: give the page around it no padding, so the column of modules is at the edge.
- The modules have two levels at most.

[Try its settings in the playground →](#app-frame/playground): every navigation, the widths, the user and
what else an app gives it.
