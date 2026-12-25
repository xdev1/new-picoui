# The menu

The behavior of a menu (`createMenu()`, public: data-table renders its menus headless with it): the trigger, the
keys, the focus, submenus, a context menu, showing and placing the popup. On top of it the ready popup menu
(`createPopupMenu()`, internal: the menu button's) of items of a fixed type (`MenuEntry`), which builds its submenus
itself. Or, headless, the client renders items of any type from the menu's state (`render(state)`, `subscribe()`).

- `createMenu(config)`: the client's `popupContainer`, optional `triggerElement` (none: a context menu or a submenu),
  `anchorElement` (default: the trigger), `parent` (a submenu), `items` (any type `T`), `onSelect`, `render`, the
  accessors. The menu inserts nothing into the client's DOM.
- Headless: `render(state)` (optional) and every listener of `subscribe(listener)` are called on every change
  (`render` also the first time, inside `createMenu`), synchronously. The state (`MenuState`, frozen, a new one each
  time): `open`, `items`, `activeIndex`, `submenuIndex` (the item whose submenu or item menu is open: its
  `aria-expanded`; a sheet hides its menu meanwhile), `itemId(index)` (the id the client gives each item's element, `role="menuitem"`,
  `menuitemcheckbox` or `menuitemradio`), `isDisabled(item)`.
- The client's events call the menu: `highlight(index)` (a pointer over an item; `-1` when it leaves the items; a
  disabled one ignored), `select(index)` (a click), `toggleItemMenu(index)` (an item's ⋯), `open(at?)` (`at`: `'first'`, `'last'`), `openAt(x, y, at?)`, `close(returnFocus?)`, `toggle()`.
- The ARIA: the trigger gets `aria-haspopup="menu"`, `aria-expanded`, and `aria-controls` to the popup; the popup
  `role="menu"`, `tabindex="-1"`, and `aria-activedescendant` to the highlighted item (found by its id inside the popup,
  after each render and again in the next animation frame, for a framework that renders later). By element reference
  (`ariaControlsElements`, `ariaActiveDescendantElement`; they reach out of a shadow root, e.g. a trigger inside a
  component), else by id (a test's DOM; the popup gets an id when it has none). The roles of the items, `aria-checked`
  and `aria-disabled` are the client's.
- The focus: on the popup itself while open (the highlighted item by `aria-activedescendant`), not on the items: the
  client manages no `tabindex`. Closed from the keyboard or by a choice, it goes back: to the trigger (or
  `returnFocus()`, e.g. a tree row whose ⋯ is no tab stop), a submenu's to its parent's popup, a context menu's to
  what had it before.
- The trigger: a click toggles (from the keyboard, Enter or Space, a click without pointer details: at the first item);
  ↓ opens at the first item, ↑ at the last.
- In the popup (only its own keys: `event.target` is the popup): ↑ and ↓ move and wrap around (the WAI menu pattern;
  the combo's listbox does not wrap), disabled items skipped; Home, End; typing jumps by the first letters (within
  500 ms one search; the same letter again goes on through the items with it); Enter or Space choose (a submenu's item
  opens it at its first item); Escape closes (the focus back); Tab closes the whole chain without being prevented, so
  the focus moves on from the trigger. A pointer down outside (the trigger, the popup and an open submenu are inside)
  closes it.
- An item menu (`itemMenu(item)`, a menu created with `parent`, like a submenu): the menu of an item that stays an
  action (choosing it calls `onSelect`). → (only when the item has no submenu), the ContextMenu key and Shift+F10 on
  the highlighted item open it at its first item; `toggleItemMenu(index)` (the client's ⋯; a click again closes it)
  without a highlight. Placed, closed and counted like a submenu (`submenuIndex`, ← and Escape, one at a time). The
  popup prevents the browser's own context menu.
- A choice: `onSelect(item)`, after the menu (and its whole chain) closed; `keepOpen(item)` keeps it open (a check or
  radio item; their state is the client's). An item with a submenu (`submenu(item)` gives it) opens it instead (a
  click again closes it).
- Submenus: a menu created with `parent` (a `MenuHandle`: any `Menu<T>`, what does not involve its items), returned by
  the parent's `submenu(item)`. Opened at the parent's item (its element, found by id; moved there again when the
  parent renders a new element), `right-start` by default; → opens it, ← and Escape close it (the focus back on the
  parent's popup). One open at a time; closing the parent closes it; a pointer down in it counts as inside the parent;
  a pointer down on another item of the parent closes it. Its popup must not be inside the parent's popup (its keys and
  clicks would reach the parent). No opening on hover.
- A context menu: `openAt(x, y, at?)` (the pointer's position, or a corner of the focused element from the keyboard:
  the ContextMenu key, Shift+F10, which the client listens for). `data-at-point`, fixed at the point (inline `left`,
  `top`: only known at run time), on the other side of it where there is no room, else moved into the window (8px
  from its edges).
- The popup: a `popover="manual"` in the top layer, marked `data-menu-popup`, placed by CSS anchor positioning (the
  anchor gets an inline `anchor-name`, added to a list it may have, e.g. a tooltip's; the popup `position-anchor`).
  `data-placement` (`MenuPlacement`): `bottom-start` (the default), `bottom-end`, `top-start`, `top-end`, `right-start`,
  `right-end`; the CSS (`:where()`, so the client overrides any of it) flips it where there is no room, `margin: 0`,
  `inset: auto`; hidden when the anchor scrolls out of view. The look is the popup menu's, or a headless client's
  (also its gap, `margin`, its own `max-height`, its scrolling, and a bottom sheet).
  - The first place that holds the whole popup, in the tries' order (`position-try-order: normal`): the placement,
    then its flips. Only when none does, the popup is cut to its room (`max-height: stretch`, which counts its
    margin; it scrolls): on the first side with room for a few items (`--menu-popup-fit`: at least `10em`), else on
    the placement's side whatever its room (`--menu-popup-squeeze`).
  - The popup menu has no fixed limit (at most the window's height): a menu scrolls only without room for it.
  - No `max-height: 100%` on the popup itself, and not by the most room (`most-height`): a browser then lays the
    popup out in a room of a few pixels too, and keeps the width of the scrollbar it has there.
- A child menu of the popup menu (a submenu, an item menu; `data-child` on its popup) opens beside its item, like a
  desktop's menus: on its right, its first item level with the item, else on its left (a menu at the window's end
  edge); else upwards, its last item level with it, on the right, else on the left; only without room on both sides
  below the item, else above it, its end at the item's end, over the parent's items (`--menu-popup-up`, `-below`,
  `-above`: global `@position-try` names, the same for every theme); with room nowhere, beside its item and cut to
  its room (`--menu-popup-squeeze`). So it works in a narrow window too. A headless client keeps the core's flips (`:where()`)
  or writes its own.
- A popup at another element's edge (a flyout touching the sidebar's right edge, a dropdown whose top is the bottom
  of a toolbar): no setting, the client's CSS. The placement rules are `:where()`, so the client names its element
  and moves the popup's edge there; the name must be in the popup's tree (anchor names are tree-scoped: the same
  document or shadow root). A popup menu's own gap (`margin: 4px`) goes too, for a popup that touches the edge
  (`margin: 0`).
  ```css
  .sidebar { anchor-name: --sidebar; }
  .flyout[data-placement^='right'] { left: anchor(--sidebar right); }
  .toolbar { anchor-name: --toolbar; }
  .dropdown[data-placement^='bottom'] { top: anchor(--toolbar bottom); }
  ```
- A popup as wide as its anchor (a select-like list): the client's CSS, like the edge.
  ```css
  .group-select[data-placement] { width: anchor-size(width); min-width: 0; }
  ```
- The popup menu: `createPopupMenu({ items, container, triggerElement?, anchorElement?, placement?,
  returnFocus?, sheet?, theme?, i18n? })` gives a `PopupMenu` (`open`, `openAt`, `close`, `toggle`, `update`,
  `destroy`).
  - An item's text: the `label`, with a `description` a second line below it (muted, smaller); with `content` the app's own look
    in place of both. The icon, the mark, the end stay. With either the label is the item's `aria-label`, the
    description its `aria-description`. Content has no controls: a menu item has none. It and a framework's icon are
    rendered once the menu opens, and stay then.
  - The items (`MenuEntry`): a `MenuItem` (`label`, `description?`, `content?`, `icon?`, `shortcut?`, `detail?`, `kind?` `'action' | 'checkbox' |
    'radio'`, `checked?`, `danger?`, `disabled?`, `onSelect?`, `menu?`: its item menu), a
    `SubmenuItem` (`label`, `description?`, `content?`, `icon?`, `detail?`,
    `disabled?`, `submenu`: entries; it only opens the submenu, so it has no `onSelect`, `kind` or `checked`), or a
    `MenuSection` (`{ label?, items }`). Items next to each other without a section are one section; a line between
    sections, a section's `label` its heading (`role="group"` with `aria-labelledby`). A fixed type: a menu's
    items are written for the menu, they are not the app's data (a combo's are).
  - Built on `createMenu()` with internal rows (an item, its section): `getLabel` the label, `isDisabled`,
    `keepOpen` for checkbox and radio items (their `checked` is the app's: new items by `update({ items })`), a choice
    calls the item's `onSelect`.
  - The container: an empty element of the client, whose content the menu owns; it adds nothing outside it (in a
    React or Lit tree, the framework owns the container's parent and siblings). In it, the menu's popup (a `div`, the
    first child), then the submenus' and item menus' popups (a menu per `SubmenuItem` or `MenuItem.menu`, `parent`),
    siblings in the order they are built, never inside a popup (their keys and clicks would reach it), nested ones in
    turn. The popups are popovers in the top layer, so the container's place in the layout does not matter. New items
    build the children again; `destroy()` destroys them all and removes their popups (the container left empty).
  - The rendering, on every change, anew: an item a grid row of the mark (`menu-popup__mark`, only when an item of
    the popup is a checkbox or radio item: `data-marks`), the icon (`menu-popup__icon`, only when an item has one:
    `data-icons`, see "Icons and content"; the same element is kept when the popup renders again; an item without one keeps the
    room empty, `data-empty`), the label (cut with an
    ellipsis) and the end (`menu-popup__end`: the detail, the shortcut as `<kbd>`, or the submenu's arrow). The roles
    `menuitem`, `menuitemcheckbox`, `menuitemradio`; `aria-checked`, `aria-disabled`, `data-danger`, `data-active`;
    a submenu item `aria-haspopup="menu"` and `aria-expanded`. An item with `menu`: a ⋯ at the end
    (`menu-popup__item-menu-button`, a `span`: no button inside a menu item; its click toggles the item menu and does
    not choose the item), shown on hover, on the highlighted item, while its menu is open (`data-item-menu-open`, the
    item highlighted meanwhile) and always without hover; drawn as a mask. A pointer over an item highlights it, leaving the popup
    clears it, a click chooses it.
  - A header on top of the items (`menu-header.ts`, internal: the user's menu of the top bar and the cockpit): the slot
    `menu-header` of the element with the container, a line below it. It belongs to the list of the entries (`withMenuHeader()`), so the
    menu button knows nothing of it. No item: no key reaches it, and its `label` names the popup for assistive tech.
  - The look: `theme`, the package's theme (`Theme`; default: the default theme), of the menu and its submenus;
    no theme of the menu's own. A stylesheet per look (its `var(--ui-…)` replaced by the theme's values, no custom
    properties; themes with the same values for the menu share one), adopted into the popups' document or shadow
    root, scoped to `.menu-popup[data-theme='n']` (each popup gets the class and the look's number, so menus with
    different themes share a document).
    - From the theme: the popup's border (`borderColor`), `popupBorderRadius`, `popupBoxShadow`, its ground and
      text (`fieldBackgroundColor`, `fieldTextColor`), `fontSize`; the highlighted item `hoverBackgroundColor`, the
      items' radius `borderRadius`, a danger item `dangerColor`, the lines `dividerColor`; the headings, the
      details, the icons, the submenu's arrow and the ⋯ `mutedTextColor`; the marks and the focus ring
      `accentColor`.
    - A danger item's icon and a disabled item's have their item's color, not the muted one.
    - Fixed: `margin: 4px` (a submenu, `right-…`: `-6px 4px`, its first item level with its parent's), `padding:
      5px`, at least `9em` wide (a menu is as wide as its longest item, at least a short button's width), at most
      the window's height, scrolling (`overscroll-behavior: none`); a disabled item's gray; a sheet's corners
      (`12px`) and what dims the page behind it.
    - The highlighted item shows a ring while the popup has the focus from the keyboard (`:focus-visible`).
  - The marks of checked checkbox and radio items: a tick and a dot, each a CSS image drawn as a `mask` (`::after`)
    filled with the accent; an unchecked item has none. The submenu's arrow and the ⋯ likewise, muted.
  - Sheets (`sheet`; left out: on a phone, a narrow window with a touch screen, `(max-width: 37.5em) and
    (pointer: coarse)`, followed while the menu lives, so every menu of the package's elements is one there with
    no property; a value given, also by `update({ sheet })`, is kept): every
    menu of it a sheet at the bottom of the window (`data-sheet`; `position: fixed`, not at its anchor or point), as
    wide as it, at most 85% of its height, rounded on top, room for the home indicator
    (`safe-area-inset-bottom`), rows of 44px, the page dimmed by its shadow (a popover has no
    backdrop, a pointer down there closes it), sliding up (none with reduced motion). A child sheet lies over its
    parent, which is hidden meanwhile (`data-covered`, by `submenuIndex`); its first entry is "Back to {label}" (the
    item that opened it; an arrow back, `data-back`, its own section), which closes it and puts the focus back on the
    parent. Switching builds the children again.
  - The texts (namespace `ui`; only `menuBackTo`): read on each render, no subscription to the adapter's `onChange`
    (they only show while a sheet is open).
- `update()` changes any setting live (an `undefined` field changes nothing); new items close an open submenu and clear
  a highlight past them. `destroy()` gives the elements back (the attributes, the id, the inline styles, the popover).
