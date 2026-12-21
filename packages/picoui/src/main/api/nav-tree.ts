import type { BadgeTone } from './base.js';
import type { IconContent } from './icon.js';
import type { MenuEntry } from './menu.js';

export type {
  NavTreeBadge,
  NavTreeBadgeTone,
  NavTreeDensity,
  NavTreeFolder,
  NavTreeGroup,
  NavTreeGroupDisplay,
  NavTreeItem,
  NavTreeNavigateDetail,
};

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
};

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

/** The badge's tones (`BadgeTone`), except that `neutral` is muted text only, without a pill. */
type NavTreeBadgeTone = BadgeTone;

/**
 * A badge of an item: `text` (e.g. `'3'`, `'New'`; without one, a dot in its tone), `tone`
 * (`neutral` by default), `label` for assistive tech in place of the text (e.g. `'3 unread'`).
 */
type NavTreeBadge = {
  text?: string;
  tone?: NavTreeBadgeTone;
  label?: string;
};

/**
 * How the groups are shown: `sections` (each a heading, or a toggle with `collapsible-groups`), or
 * `select` (one group at a time, chosen in a select field on top; with one group only, as
 * sections).
 */
type NavTreeGroupDisplay = 'sections' | 'select';

/** The rows' height and the gaps. */
type NavTreeDensity = 'compact' | 'normal' | 'comfortable';

/** The detail of `navigate`: the item, and its `href`. */
type NavTreeNavigateDetail = { id: string; href: string };
