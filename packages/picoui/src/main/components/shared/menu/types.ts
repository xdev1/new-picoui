import type { I18nAdapter } from '../../../api/common/i18n.js';
import type { Menu, MenuEntry, MenuPlacement } from '../../../api/common/menu.js';
import type { OptionalValues } from '../../../api/common/optional-values.js';
import type { Theme } from '../../../api/common/theme.js';

export type { PopupMenu, PopupMenuConfig, PopupMenuSettings };

// The ready popup menu (`createPopupMenu()`) and its look: internal, the menu button's.

/** What can be changed later by `update()`; an `undefined` field changes nothing. */
type PopupMenuSettings = {
  /** The entries; new ones build the submenus again. */
  items: readonly MenuEntry[];
  /** Default: `'bottom-start'`. */
  placement?: MenuPlacement;
  /** Where the focus goes back to when the menu closes from the keyboard or by a choice. Default: the trigger. */
  returnFocus?: () => HTMLElement | null;
  /**
   * Every menu of it a sheet at the bottom of the window (a phone's layout): a child sheet over its parent, with an
   * entry back to it first. Default: on a phone (a narrow window with a touch screen), and following it; a value
   * given, also by `update()`, is kept.
   */
  sheet?: boolean;
};

/**
 * The elements of the client, and the look. The menu creates its popup and its submenus' popups in the container
 * (each a `div` of its own, siblings: a submenu's popup must not be inside its parent's).
 */
type PopupMenuConfig = PopupMenuSettings & {
  /**
   * An empty element of the client; the menu owns its content (the popups: popovers with `role="menu"`, in the top
   * layer, so its place in the layout does not matter) and adds nothing outside it.
   */
  container: HTMLElement;
  /** The button that opens it. None for a context menu (`openAt()`). */
  triggerElement?: HTMLElement;
  /** What the popup is placed at. Default: the trigger. */
  anchorElement?: HTMLElement;
  /** The package's theme, the look of the menu and its submenus. Default: the default theme. */
  theme?: Theme | undefined;
  /** The library's texts ("Back to …" in a sheet) and the locale. Without: English. */
  i18n?: I18nAdapter | undefined;
};

/** A menu of the library's popup, from `createPopupMenu()`: its submenus are its own. */
type PopupMenu = Pick<Menu<never>, 'open' | 'openAt' | 'close' | 'toggle'> & {
  /** Changes settings; an `undefined` field changes nothing. */
  update: (settings: OptionalValues<PopupMenuSettings>) => void;
  /** Destroys the menu and its submenus and removes their popups (the container is left empty). */
  destroy: () => void;
};
