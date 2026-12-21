import type { IconContent } from '../icon.js';
import type { NavTreeDensity, NavTreeFolder, NavTreeGroupDisplay, NavTreeItem } from '../nav-tree.js';

export type { NavTreeElement };

/**
 * The navigation tree of a sidebar: the groups as headings, the folders (collapsible, with an icon
 * and a count), the items as buttons.
 *
 * @tagname ui-nav-tree
 * @slot top - Fixed above the list, below the headline (e.g. a filter).
 * @slot bottom - Fixed below the list (e.g. links, a user row).
 * @fires {CustomEvent<NavTreeNavigateDetail>} navigate - The user chose an item (`detail.id`,
 *   `detail.href`); not canceled, the tree opens its `href` by script.
 */
declare class NavTreeElement extends HTMLElement {
  /**
   * The items, in their order; the groups and folders in the order of their first item.
   *
   * @default []
   */
  items: readonly NavTreeItem[];

  /**
   * The folders' icons and menus, and the folder a subfolder is in, by their name and group.
   *
   * @default []
   */
  folders: readonly NavTreeFolder[];

  /**
   * The headline on top, with `headlineIcon` before it and a line between the fixed parts on top
   * and the list; `''`: none of them.
   *
   * @default ''
   * @attr headline
   * @reflect
   */
  headline: string;

  /**
   * The icon before the headline, in the accent; `''`: none.
   *
   * @default ''
   * @attr headline-icon
   * @reflect
   */
  headlineIcon: IconContent;

  /**
   * The id of the active item (`aria-current="page"`); `''`: none. The tree never changes it
   * itself.
   *
   * @default ''
   * @attr active
   * @reflect
   */
  active: string;

  /**
   * The ids of the items with a dot after their label (e.g. what is open).
   *
   * @default []
   */
  marked: readonly string[];

  /**
   * The group headings are toggles with a count. Open by default: the active item's group, the
   * items without a group, and every group while there are at most 30 items.
   *
   * @default false
   * @attr collapsible-groups
   * @reflect
   */
  collapsibleGroups: boolean;

  /**
   * The folders start closed, but the active item's: for a long navigation. Without it, every
   * folder starts open.
   *
   * @default false
   * @attr collapsed-folders
   * @reflect
   */
  collapsedFolders: boolean;

  /**
   * `sections`: every group under its heading; `select`: one group at a time, chosen in a select on
   * top, following the active item.
   *
   * @default 'sections'
   * @attr group-display
   * @reflect
   */
  groupDisplay: NavTreeGroupDisplay;

  /**
   * The rows' height and the gaps; a touch screen has rows of `2.75em` whatever the density.
   *
   * @default 'normal'
   * @attr density
   * @reflect
   */
  density: NavTreeDensity;
}
