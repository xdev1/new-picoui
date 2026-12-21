import type { MenuEntry } from '../../common/menu.js';

export type { ContextMenuElement };

/**
 * A context menu of its content: a right click inside opens it at the pointer, the ContextMenu key
 * or Shift+F10 at the focused element's corner.
 *
 * @tagname ui-context-menu
 * @slot - The area whose context menu it is; no box of its own.
 * @csspart menu - Every popup of its menu.
 * @csspart submenu - A submenu's or an item menu's popup (also a `menu`).
 * @csspart sheet - A menu as a sheet at the bottom of the window, on a phone (no `menu` then).
 */
declare class ContextMenuElement extends HTMLElement {
  /**
   * The menu's entries (the menu button's); none: the browser's own menu shows. Per clicked
   * element: the app's `contextmenu` listener on it sets them.
   *
   * @default []
   */
  items: readonly MenuEntry[];

  /**
   * Whether it does not open (the browser's own menu shows); an open one closes.
   *
   * @default false
   * @attr disabled
   * @reflect
   */
  disabled: boolean;
}
