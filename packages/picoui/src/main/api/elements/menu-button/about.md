# The menu button

- `MenuButtonElement`: the button's look (`variant`, `danger`, `size`, `disabled`, its content in the slot) with a chevron at
  its end (turned while open), and a menu: the popup menu (`createPopupMenu()`, in its shadow root). No form
  association and no `type`: it only opens the menu.
- `items: readonly MenuEntry[]` (actions with their `onSelect`, icons, shortcuts, checkbox and radio
  items, sections, submenus, `danger`, `disabled`; their state is the app's, new items for a change, also while open),
  `placement` (`MenuPlacement`, `bottom-start` by default; an invalid attribute is the default, an invalid property
  throws). What a choice does is the item's `onSelect`: no event of the element. Both entries export
  the types (`MenuEntry`, `MenuItem`, `MenuSection`, `SubmenuItem`, `MenuPlacement`).
- The keys, the focus and the ARIA are the menu's (`aria-haspopup`, `aria-expanded`; a click, Enter, Space or ↓
  open it, ↑ at its last item; Escape back to the button).
- Its theme from the provider: the popup menu takes the package's theme as it is, the
  provider's adapter for the menu's one text (`menuBackTo`). A change makes the menu anew (it takes both only
  when made), also a change of the language (the popup menu does not follow the adapter itself).
- Disabled: no click (also not one on its content), an open menu closes. Disconnected: the menu closes.
- `chevronless` (an attribute): no chevron, for an icon-only menu button (⋯), which the host's `aria-label` names (it
  goes to the inner button).
- Parts: `base` (the native button inside); `chevron` (a host hides it, e.g. for an icon-only button in a narrow layout); `menu` (every popup of its menu) and `submenu` (a child's popup, also a `menu`; the popup menu
  sets both, so the context menu has them too): a host gives the popups a look of its own, e.g. the top bar's.
- On a phone its menu is a sheet (see "The menu"): by itself, no property. A sheet is the part `sheet`, not `menu`
  or `submenu`: a host's look of its popups (the top bar's square corners at the bar's line) is not a sheet's. The
  context menu's likewise.
