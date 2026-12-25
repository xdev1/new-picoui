import type { IconContent } from '../../common/icon.js';
import type { MenuEntry } from '../../common/menu.js';
import type { NavTreeFolder, NavTreeGroup, NavTreeItem } from '../nav-tree/nav-tree-element.js';

export type { TopBarAction, TopBarElement, TopBarUser };

/**
 * A top bar: one dark line with the brand, the navigation (the nav tree's data: entries, groups
 * with two-pane menus, "More"), the app's own content, the actions and the user.
 *
 * @tagname ui-top-bar
 * @slot logo - Before the headline (only with `headline`), in place of the default logo.
 * @slot end - After the navigation, before the actions and the user.
 * @slot user-menu-header - On top of the user's menu, in place of the avatar, the name and the
 *   detail: only to look at (no buttons, no links).
 * @fires {CustomEvent<NavTreeNavigateDetail>} navigate - The user chose an item or the brand
 *   (`detail.id`, `detail.href`); not canceled, it is opened by script.
 */
declare class TopBarElement extends HTMLElement {
  /**
   * The brand: the app's name at the start of the line, with `subheadline` and the slot `logo`;
   * `''`: none.
   *
   * @default ''
   * @attr headline
   * @reflect
   */
  headline: string;

  /**
   * Beside the app's name, muted (only with `headline`).
   *
   * @default ''
   * @attr subheadline
   * @reflect
   */
  subheadline: string;

  /**
   * Where the brand leads, e.g. the app's start page: the brand is a button whose click fires
   * `navigate` with the id `''`; `''`: the brand is no button.
   *
   * @default ''
   * @attr start-href
   * @reflect
   */
  startHref: string;

  /**
   * The navigation, the nav tree's items: those without a group are entries of the line, each group
   * an entry with a two-pane menu.
   *
   * @default []
   */
  items: readonly NavTreeItem[];

  /**
   * The folders' icons, by their name and group (their `menu` is the nav tree's only).
   *
   * @default []
   */
  folders: readonly NavTreeFolder[];

  /**
   * The groups' icons, by their name: before the name of a group's entry of the line.
   *
   * @default []
   */
  groups: readonly NavTreeGroup[];

  /**
   * The id of the active item (`aria-current="page"`; its group's entry is marked too); `''`: none.
   *
   * @default ''
   * @attr active
   * @reflect
   */
  active: string;

  /**
   * The icon buttons at the end of the line (with `menu` a menu button, else `onSelect`).
   *
   * @default []
   */
  actions: readonly TopBarAction[];

  /**
   * The signed-in user: an avatar at the very end (the picture, else the initials); `null`: none.
   *
   * @default null
   */
  user: TopBarUser | null;

  /**
   * The menu of the user's avatar (below the name); `[]`: the avatar is no button.
   *
   * @default []
   */
  userMenu: readonly MenuEntry[];
}

/**
 * A button at the end of the top bar: an icon with a tooltip. With `menu` it opens that menu, else
 * a click calls `onSelect`.
 */
type TopBarAction = {
  id: string;
  /** The tooltip and the name for assistive tech. */
  label: string;
  /** In the text color. */
  icon: IconContent;
  onSelect?: () => void;
  menu?: readonly MenuEntry[];
  /** In the cockpit's narrow layout: in its head line, not in the drawer. */
  pinned?: boolean;
};

/**
 * The signed-in user of the top bar: an avatar at its end (the picture, else the name's initials).
 */
type TopBarUser = {
  name: string;
  /** A second line below the name (e.g. a role, an email address), on top of the user's menu. */
  detail?: string;
  /** The URL of a picture. */
  avatar?: string;
  /**
   * In the cockpit's narrow layout: the avatar (with the user's menu) in its head line, not in the
   * drawer.
   */
  pinned?: boolean;
};
