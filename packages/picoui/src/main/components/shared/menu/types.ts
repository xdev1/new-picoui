import type { I18nAdapter } from '../../../api/i18n.js';
import type { Menu, MenuEntry, MenuPlacement } from '../../../api/menu.js';

export type { MenuTheme, PopupMenu, PopupMenuConfig, PopupMenuSettings };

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
   * entry back to it first. Default: `false`.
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
  /** The look, of the menu and its submenus. Default: `createMenuTheme()`. */
  theme?: MenuTheme;
  /** The library's texts ("Back to …" in a sheet) and the locale. Without: English. */
  i18n?: I18nAdapter;
};

/** A menu of the library's popup, from `createPopupMenu()`: its submenus are its own. */
type PopupMenu = Pick<Menu<never>, 'open' | 'openAt' | 'close' | 'toggle'> & {
  /** Changes settings; an `undefined` field changes nothing. */
  update: (settings: Partial<PopupMenuSettings>) => void;
  /** Destroys the menu and its submenus and removes their popups (the container is left empty). */
  destroy: () => void;
};

/**
 * The look of the library's popup menu (`createPopupMenu()`): CSS values, put into its stylesheet. `item…`: an item
 * (`Active`: highlighted by keyboard or pointer, `Danger`, `Disabled`); `section…`: a section's heading; `separator…`:
 * the line between sections; `sheet…`: the menu as a sheet at the bottom of the window; `itemMenuButton…`: the ⋯ of an item with a menu of its own; `submenuArrow…`: the arrow of an item with a submenu; `checkboxMark…`, `radioMark…`: the
 * mark of a checkbox or radio item (`Unchecked`: not checked, e.g. an empty box; `none` by default). The default:
 * `createMenuTheme()`.
 *
 * An icon is a CSS image (`url(…)` of an SVG, or a variable of a UI library), drawn as a mask in its color: only its
 * shape counts. A two-color mark: a second layer behind it (`…SecondaryIcon`, `…SecondaryColor`; `none`: none).
 */
type MenuTheme = {
  backgroundColor: string;
  borderColor: string;
  borderRadius: string;
  boxShadow: string;
  checkboxMarkColor: string;
  checkboxMarkIcon: string;
  checkboxMarkSecondaryColor: string;
  checkboxMarkSecondaryIcon: string;
  checkboxMarkUncheckedColor: string;
  checkboxMarkUncheckedIcon: string;
  checkboxMarkUncheckedSecondaryColor: string;
  checkboxMarkUncheckedSecondaryIcon: string;
  /** The `detail` and the shortcut. */
  detailTextColor: string;
  fontFamily: string;
  /** The base size: everything else is relative to it (`em`). */
  fontSize: string;
  itemActiveBackgroundColor: string;
  itemBorderRadius: string;
  itemDangerTextColor: string;
  itemDisabledTextColor: string;
  /** The ring of the highlighted item while the menu has the focus from the keyboard. */
  itemFocusRingColor: string;
  itemIconColor: string;
  /** The ⋯ of an item with a menu of its own. */
  itemMenuButtonColor: string;
  itemMenuButtonIcon: string;
  /** The popup's height at most (never more than the room beside its anchor). */
  maxHeight: string;
  minWidth: string;
  radioMarkColor: string;
  radioMarkIcon: string;
  radioMarkSecondaryColor: string;
  radioMarkSecondaryIcon: string;
  radioMarkUncheckedColor: string;
  radioMarkUncheckedIcon: string;
  radioMarkUncheckedSecondaryColor: string;
  radioMarkUncheckedSecondaryIcon: string;
  sectionTextColor: string;
  separatorColor: string;
  /** What dims the page behind a sheet (`sheet`). */
  sheetBackdropColor: string;
  sheetBorderRadius: string;
  submenuArrowColor: string;
  submenuArrowIcon: string;
  textColor: string;
};
