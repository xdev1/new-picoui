# Menus

A button with a menu, and the context menu of an area. The entries are data, not markup: actions, checkbox and radio
items, sections and submenus.

## Live demo

```html live
<div class="app-row">
  <ui-menu-button>Actions</ui-menu-button>
  <ui-context-menu>
    <div class="app-area" tabindex="0" style="flex: 1">Right click here</div>
  </ui-context-menu>
</div>
```

```ts live
import 'picoui/context-menu';
import 'picoui/menu-button';

import { icons } from '../../icons.js';

document.querySelector('ui-menu-button')!.items = [
  {
    label: 'Edit',
    icon: icons.edit,
    shortcut: 'E',
  },
  {
    label: 'Duplicate',
    icon: icons.copy,
    shortcut: 'Ctrl D',
  },
  {
    label: 'Organize',
    items: [
      { label: 'Archive', disabled: true },
      { label: 'Move to…' },
    ],
  },
  {
    items: [{
      label: 'Delete',
      icon: icons.trash,
      danger: true,
    }],
  },
];

document.querySelector('ui-context-menu')!.items = [
  { label: 'Cut', shortcut: 'Ctrl X' },
  { label: 'Copy', shortcut: 'Ctrl C' },
  {
    label: 'Paste',
    shortcut: 'Ctrl V',
    disabled: true,
  },
];
```

## When to use

- **Menu button**: several actions behind one button, e.g. "More" in a toolbar or ⋯ in a row.
- **Context menu**: the actions of what is under the pointer, on a right click.
- Settings of a view that are on or off, or one of a few: checkbox and radio items.

When not:

- One action: a button, see [Buttons](#buttons).
- A value of a form: a select field, see [Choices](#choices). A menu has actions, not a value.
- The only way to an action: a context menu is a shortcut, since a touch screen may not have a right click.

## Features

- **Actions** with icons, shortcuts and a danger look. See [Actions](#menus/actions).
- **A description or own content** per item. See [Description and content](#menus/description-and-content).
- **The button**: the variants and sizes of a button, and where the menu opens. See [The button](#menus/the-button)
  and [Icon only](#menus/icon-only).
- **Checkbox and radio items**: the menu stays open while they change. See
  [Checkbox and radio items](#menus/checkbox-and-radio-items).
- **Submenus** and **item menus**: a menu beside an item, and a menu of an item that is an action itself. See
  [Submenus](#menus/submenus) and [Item menus](#menus/item-menus).
- **A context menu** around any content. See [Context menu](#menus/context-menu).
- **Own rendering**: the menu's behavior with markup of the app's. See [Own rendering](#menus/own-rendering).

## Keyboard

| Key                       | What it does                                                    |
| ------------------------- | --------------------------------------------------------------- |
| Enter, Space, Arrow Down  | On the button: opens the menu at its first item                 |
| Arrow Up                  | On the button: opens the menu at its last item                  |
| Arrow Up, Arrow Down      | In the menu: to the previous and the next item, around the ends |
| Home, End                 | To the first and the last item                                  |
| Letters                   | To the item that starts with them                               |
| Enter, Space              | Chooses the item, or opens its submenu                          |
| Arrow Right, Arrow Left   | Opens the submenu, and closes it                                |
| Escape                    | Closes the menu, the focus back on the button                   |
| Shift + F10, the menu key | Opens the context menu of the focused element                   |

## Good to know

- What a choice does is the item's `onSelect`: the elements fire no event for it.
- The state of checkbox and radio items is the app's: a change is a new `items` array.
- A submenu opens by a click or a key, not by the pointer alone.
- The menus are in the browser's top layer: no dialog and no scrolling container cuts them off.
- On a phone (a narrow window with a touch screen) a menu is a sheet at the bottom of the window, with rows for a
  finger; a submenu is a sheet over it, with an entry back. Nothing to set.
