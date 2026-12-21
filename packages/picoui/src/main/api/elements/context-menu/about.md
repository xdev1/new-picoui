# The context menu

- `ContextMenuElement`: the context menu of its content, the area it wraps (`display: contents`: it adds no box).
  `items: readonly MenuEntry[]` (the menu button's entries), `disabled`. The popup menu of the menu button
  (`createPopupMenu()` in its shadow root, its theme and its one text from the provider, made anew on a change).
- A right click inside opens it at the pointer; the ContextMenu key (a `contextmenu` without a pointer) and Shift+F10
  at the focused element's top start corner (8px inside), at its first item. The browser's own menu is suppressed;
  it shows without items, while disabled, and the element does nothing for a `contextmenu` canceled already (an
  inner context menu's: the innermost wins). Disabled or disconnected, an open menu closes.
- Entries per clicked element: no API of its own; the app's `contextmenu` listener on that element runs first and
  sets `items`. A long press on Android fires `contextmenu`; iOS does not.
- React: `ContextMenu` (`items`, `disabled`, `children`, `ref`); on the server only its children.
