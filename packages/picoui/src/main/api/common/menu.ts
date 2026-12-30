import type { ItemContent } from './content.js';
import type { IconContent } from './icon.js';
import type { OptionalValues } from './optional-values.js';

export type {
  Menu,
  MenuConfig,
  MenuEntry,
  MenuHandle,
  MenuItem,
  MenuPlacement,
  MenuSection,
  MenuSettings,
  MenuState,
  SubmenuItem,
};

/** Where the popup opens at its anchor; it flips to the other side when there is no room. */
type MenuPlacement = 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'right-start' | 'right-end';

/**
 * What the client renders from: the popup's items, the highlight and the open submenu. Frozen; a
 * new one on each change.
 */
type MenuState<T> = Readonly<{
  /** The popup is shown. */
  open: boolean;
  /** The items, in the order to show. */
  items: readonly T[];
  /** The highlighted item (the keyboard's or the pointer's), `-1`: none. */
  activeIndex: number;
  /**
   * The item whose submenu (its `aria-expanded`) or item menu is open, `-1`: none. A bottom sheet
   * hides its menu meanwhile.
   */
  submenuIndex: number;
  /**
   * The `id` of each item's element (`role="menuitem"`, `menuitemcheckbox` or `menuitemradio`)
   * inside the popup.
   */
  itemId: (index: number) => string;
  /** Whether an item is disabled (`aria-disabled`): skipped by the keys, not chosen. */
  isDisabled: (item: T) => boolean;
}>;

/** The settings of a menu, also changed later by `update()`. */
type MenuSettings<T> = {
  /** The items, of any type. */
  items: readonly T[];
  /** An item was chosen (not one with a submenu: it opens the submenu). */
  onSelect: (item: T) => void;
  /**
   * Renders the popup's items from the state; called on every change. Or `subscribe()` to the menu
   * (several listeners, React's `useSyncExternalStore`).
   */
  render?: (state: MenuState<T>) => void;
  /** The text the type-ahead matches. Default: `String(item)`. */
  getLabel?: (item: T) => string;
  /** A disabled item. Default: none. */
  isDisabled?: (item: T) => boolean;
  /** Choosing the item keeps the menu open (a check or radio item). Default: it closes. */
  keepOpen?: (item: T) => boolean;
  /**
   * The item's submenu: a menu created with this one as its `parent`. Choosing the item opens it.
   */
  submenu?: (item: T) => MenuHandle | undefined;
  /**
   * The item's own menu, a menu created with this one as its `parent`, beside an item that stays an
   * action (choosing it calls `onSelect`): → (the ContextMenu key, Shift+F10) on the highlighted
   * item or `toggleItemMenu()` (its ⋯) opens it.
   */
  itemMenu?: (item: T) => MenuHandle | undefined;
  /** Default: `'bottom-start'`; a submenu's `'right-start'`. */
  placement?: MenuPlacement;
  /**
   * Where the focus goes back to when the menu closes from the keyboard or by a choice. Default:
   * the trigger.
   */
  returnFocus?: () => HTMLElement | null;
};

/**
 * The elements of the client. The menu makes the popup container a popover with `role="menu"` (it
 * has the focus while open), placed at the anchor; it inserts nothing into the client's DOM.
 */
type MenuConfig<T> = MenuSettings<T> & {
  /** The popup: the client renders the items inside it. */
  popupContainer: HTMLElement;
  /** The button that opens it. None for a context menu (`openAt()`) or a submenu. */
  triggerElement?: HTMLElement;
  /** What the popup is placed at. Default: the trigger. */
  anchorElement?: HTMLElement;
  /** Makes it a submenu of that menu, placed at the parent's item. */
  parent?: MenuHandle;
};

/** A menu: its state, and what the client's events call. */
type Menu<T> = {
  /** The current state, as `render` last got it. */
  readonly state: MenuState<T>;
  /**
   * Calls the listener with each new state (like `render`); returns the function that ends the
   * subscription.
   */
  subscribe: (listener: (state: MenuState<T>) => void) => () => void;
  /**
   * Opens it at its anchor; `at`: the item highlighted first (the first or last enabled one), else
   * none.
   */
  open: (at?: 'first' | 'last') => void;
  /**
   * Opens it at a point of the window (a context menu: the pointer's, or a row's corner from the
   * keyboard).
   */
  openAt: (x: number, y: number, at?: 'first') => void;
  /**
   * Closes it (and its submenus); `returnFocus`: the focus goes back (to the trigger, or
   * `returnFocus()`).
   */
  close: (returnFocus?: boolean) => void;
  /** Opens or closes it. */
  toggle: () => void;
  /** The pointer is over an item (`-1`: it left the items); a disabled one is ignored. */
  highlight: (index: number) => void;
  /** A click on an item: chooses it, or opens its submenu. */
  select: (index: number) => void;
  /**
   * Opens or closes an item's own menu (a click on its ⋯); the client keeps the press from choosing
   * the item.
   */
  toggleItemMenu: (index: number) => void;
  /** Changes settings live (an `undefined` field changes nothing). */
  update: (settings: OptionalValues<MenuSettings<T>>) => void;
  /** Gives the elements back as they were. */
  destroy: () => void;
};

/**
 * A menu of any items, as its parent and its submenus see it (a `Menu<T>` of any `T` is one): what
 * does not involve its items.
 */
type MenuHandle = Pick<
  Menu<never>,
  'open' | 'openAt' | 'close' | 'toggle' | 'highlight' | 'select' | 'toggleItemMenu' | 'destroy'
>;

/**
 * An item of the library's popup menu (`createPopupMenu()`): an action, or a checkbox or radio
 * item.
 */
type MenuItem = {
  label: string;
  /** A second line under the label, muted; assistive tech reads it after the label. */
  description?: string;
  /**
   * Shown in place of the label and the description, which assistive tech still reads: the app's
   * own look of them.
   */
  content?: ItemContent;
  /** In the theme's `itemIconColor`. */
  icon?: IconContent;
  /**
   * The keys that do the same outside the menu, as text ("Ctrl C"); the menu does not listen for
   * them.
   */
  shortcut?: string;
  /** A muted text before the end, e.g. a setting's current value ("Dark"). */
  detail?: string;
  /** Default: `'action'`. A checkbox or radio item keeps the menu open when chosen. */
  kind?: 'action' | 'checkbox' | 'radio';
  /**
   * A checkbox's or radio item's state: the app's (new items for a change, `update({ items })`).
   */
  checked?: boolean;
  danger?: boolean;
  disabled?: boolean;
  /**
   * Called when the item is chosen, after the menu closed (a checkbox or radio item: it stays
   * open).
   */
  onSelect?: () => void;
  /**
   * The item's own menu, beside its action: a ⋯ at its end, → (the ContextMenu key, Shift+F10) on
   * the highlighted item open it; choosing the item still calls `onSelect`.
   */
  menu?: readonly MenuEntry[];
};

/** An item that opens a submenu: it does nothing else. */
type SubmenuItem = {
  label: string;
  /** Like `MenuItem.description`. */
  description?: string;
  /** Like `MenuItem.content`. */
  content?: ItemContent;
  /** Like `MenuItem.icon`. */
  icon?: IconContent;
  /** A muted text before the arrow, e.g. the submenu's current choice ("Dark"). */
  detail?: string;
  disabled?: boolean;
  /** The submenu's entries. */
  submenu: readonly MenuEntry[];
};

/** Items separated by lines from the others, with an optional heading. */
type MenuSection = { label?: string; items: readonly (MenuItem | SubmenuItem)[] };

/**
 * An entry of a menu: an item, or a section of items. Items next to each other without a section
 * are one.
 */
type MenuEntry = MenuItem | SubmenuItem | MenuSection;
