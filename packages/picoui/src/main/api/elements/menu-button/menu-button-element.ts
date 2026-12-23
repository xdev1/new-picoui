import type { MenuEntry, MenuPlacement } from '../../common/menu.js';
import type { ButtonSize, ButtonVariant } from '../button/button-element.js';

export type { MenuButtonElement };

/**
 * A button with a menu: the button's look with a chevron at its end; a click, Enter, Space or ↓
 * opens its menu, ↑ at its last item.
 *
 * @tagname ui-menu-button
 * @slot - The button's content: text, icons.
 * @csspart button - The native button inside.
 * @csspart chevron - The chevron at its end (a host hides it, e.g. for an icon-only button in a
 *   narrow layout).
 * @csspart menu - Every popup of its menu.
 * @csspart submenu - A submenu's or an item menu's popup (also a `menu`).
 * @csspart sheet - A menu as a sheet at the bottom of the window, on a phone (no `menu` then).
 */
declare class MenuButtonElement extends HTMLElement {
  /**
   * The menu's entries: actions with their `onSelect`, checkbox and radio items, sections,
   * submenus. A change applies at once, also to an open menu.
   *
   * @default []
   */
  items: readonly MenuEntry[];

  /**
   * Where the menu opens; it flips where there is no room.
   *
   * @default 'bottom-start'
   * @attr placement
   * @reflect
   */
  placement: MenuPlacement;

  /**
   * The look, the button's.
   *
   * @default 'secondary'
   * @attr variant
   * @reflect
   */
  variant: ButtonVariant;

  /**
   * In the danger color, like the button's: for a menu whose entries destroy something.
   *
   * @default false
   * @attr danger
   * @reflect
   */
  danger: boolean;

  /**
   * The size: the text size, which the padding follows.
   *
   * @default 'medium'
   * @attr size
   * @reflect
   */
  size: ButtonSize;

  /**
   * No chevron at its end (a ⋯ or icon-only menu button, named by the host's `aria-label`).
   *
   * @default false
   * @attr chevronless
   * @reflect
   */
  chevronless: boolean;

  /**
   * Whether it is off: no click, and an open menu closes.
   *
   * @default false
   * @attr disabled
   * @reflect
   */
  disabled: boolean;
}
