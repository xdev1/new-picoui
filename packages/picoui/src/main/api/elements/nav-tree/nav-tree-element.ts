import type { IconContent } from '../../common/icon.js';
import type { MenuEntry } from '../../common/menu.js';
import type { BadgeTone } from '../badge/badge-element.js';
import type { SelectionAppearance } from '../data-table/settings.js';

export type {
  NavTreeAction,
  NavTreeBadge,
  NavTreeBadgeTone,
  NavTreeDensity,
  NavTreeElement,
  NavTreeFolder,
  NavTreeGroup,
  NavTreeGroupDisplay,
  NavTreeItem,
  NavTreeNavigateDetail,
};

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

  /**
   * How the active item (and the text under the pointer) shows: in the accent (`accent`), or in the
   * text color, the active item on a gray ground (`neutral`).
   *
   * @default 'accent'
   * @attr selection-appearance
   * @reflect
   */
  selectionAppearance: SelectionAppearance;
}

/**
 * A badge of an item: `text` (e.g. `'3'`, `'New'`; without one, a dot in its tone), `tone`
 * (`neutral` by default), `label` for assistive tech in place of the text (e.g. `'3 unread'`).
 */
type NavTreeBadge = {
  text?: string;
  tone?: NavTreeBadgeTone;
  label?: string;
};

/** The badge's tones (`BadgeTone`), except that `neutral` is muted text only, without a pill. */
type NavTreeBadgeTone = BadgeTone;

/** The rows' height and the gaps. */
type NavTreeDensity = 'compact' | 'normal' | 'comfortable';

/**
 * What a folder has besides its items: found by its name and its group (`NavTreeItem.folder`,
 * `group`).
 */
type NavTreeFolder = {
  name: string;
  /** The group it is in; without one, the folder of the items without a group. */
  group?: string;
  /**
   * The folder it is in (by its name, in the same group): a subfolder, a row of that folder with
   * its items a bit indented. One level: a folder in a subfolder shows in the subfolder. The top
   * bar and the cockpit show a subfolder's items in its folder.
   */
  folder?: string;
  /**
   * The section of the folders it is in, in the menu of its group in the top bar: a heading above
   * the folders of the same section, below those without one. The nav tree does not show it.
   */
  section?: string;
  /** Like an item's. */
  icon?: IconContent;
  /** Its menu, like an item's. */
  menu?: readonly MenuEntry[];
};

/**
 * What a group has besides its items, found by its `name` (the items' `group`): its icon in the top
 * bar, and whether the cockpit's narrow layout keeps it at hand.
 */
type NavTreeGroup = {
  name: string;
  /** Like an item's. */
  icon?: IconContent;
  /**
   * In the cockpit's narrow layout: a button in its head line (the icon, else the name's initials)
   * with a menu of the group's items. The group stays in the drawer's navigation.
   */
  pinned?: boolean;
};

/**
 * How the groups are shown: `sections` (each a heading, or a toggle with `collapsible-groups`), or
 * `select` (one group at a time, chosen in a select field on top; with one group only, as
 * sections).
 */
type NavTreeGroupDisplay = 'sections' | 'select';

/** An entry of the nav tree: an item that leads to `href`. */
type NavTreeItem = {
  id: string;
  label: string;
  href: string;
  /** In its row's text color; without one, no icon. */
  icon?: IconContent;
  /** The tooltip (the item's `title`). */
  description?: string;
  /** The heading it is under; the items without one come first. */
  group?: string;
  /**
   * The folder inside its group (collapsible, with a count): its innermost one, a subfolder's name
   * for an item in it (see `NavTreeFolder.folder`). The group's items without one come first.
   */
  folder?: string;
  /**
   * Its menu: a ⋯ button at the end of its row (shown on hover and focus, always on a touch
   * screen), the right click, the ContextMenu key and Shift+F10. Without one (or without entries),
   * none.
   */
  menu?: readonly MenuEntry[];
  /** A badge at the end of its row. */
  badge?: NavTreeBadge;
  /**
   * Its action: an icon button at the end of its row, beside the item and not part of it (dimmed
   * until the pointer or the focus is in the row, or it is pressed). In the top bar: at the item
   * in a menu, not at an entry of the line.
   */
  action?: NavTreeAction;
};

/**
 * An item's own action, an icon button: something to do with the item that does not lead to it (to
 * pin it, to mark it as a favorite).
 */
type NavTreeAction = {
  icon: IconContent;
  /** Its accessible name and tooltip. */
  label: string;
  /** For a toggle: whether it is on (`aria-pressed`; on, it is in the accent). */
  pressed?: boolean;
  /** Called on a click; the app gives new items for what changed. */
  onSelect: () => void;
};

/** The detail of `navigate`: the item, and its `href`. */
type NavTreeNavigateDetail = { id: string; href: string };
