# App frame

The frame of one app inside a larger one: a header with its icon and title, its modules as tabs, a breadcrumb, and the
app's content below.

## When to use

- A micro-app in a page or in a cockpit's content, with a few modules of its own.
- The user should always see where they are: the app, the module, the page.

When not:

- The outermost frame, with the navigation of all apps: the [cockpit](#cockpit).
- The header of one page, with its title and actions: the [page header](#page-header).
- Tabs that switch a part of a page: [tabs](#tabs).

## Features

- **Modules** as tabs, a folder of modules as a menu. See [Modules](#app-frame/modules).
- **A breadcrumb** from "Home" to the current page. See [Breadcrumb](#app-frame/breadcrumb).
- **Back and Forward** buttons, named by their pages. See [Back and Forward](#app-frame/back-and-forward).
- **An icon, a switcher and an end**: the app's icon, a menu of the other apps on its title, the app's own content at
  the end of the line. See [Icon, switcher and end](#app-frame/icon-switcher-and-end).
- **Narrow**: the tabs become one menu, on a phone the header is one row. See [Narrow](#app-frame/narrow).

## Good to know

- It never changes the URL: a click fires `navigate`, `back` or `forward`, the app's router does the rest.
- It follows its own width, not the window's: it is narrow in a narrow panel on a wide screen.
- It fills its container, whose height the app gives; the header stays on top.
- The modules have two levels at most.
