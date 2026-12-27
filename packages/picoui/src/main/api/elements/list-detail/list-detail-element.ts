import type { ItemContent } from '../../common/content.js';
import type { IconContent } from '../../common/icon.js';
import type { MenuEntry } from '../../common/menu.js';

export type { ListDetailAction, ListDetailElement, ListDetailGroup, ListDetailItem, ListDetailSelectDetail };

/**
 * A list of entries and, beside it, what the app shows of the chosen one: messages, contacts,
 * records. In a narrow place one of the two shows, with a button back to the list.
 *
 * @tagname ui-list-detail
 * @slot - The chosen entry's content, by the app: shown while an entry is chosen.
 * @slot top - Fixed above the list, e.g. a search.
 * @slot empty - In place of the content while no entry is chosen.
 * @csspart list - The list's side, with the slot `top`.
 * @csspart entry - An entry of the list.
 * @csspart detail - The content's side.
 * @csspart divider - The line between the two sides.
 * @csspart back - The button back to the list, in a narrow place.
 * @fires {CustomEvent<ListDetailSelectDetail>} select - The user chose an entry (`detail.id`), or
 *   went back to the list (`''`); canceled, nothing changes.
 * @fires {Event} resize - The user gave the list another width (`resizable`); the app reads
 *   `listWidth`.
 */
declare class ListDetailElement extends HTMLElement {
  /**
   * The entries, in their order; the groups in the order of their first entry.
   *
   * @default []
   */
  items: readonly ListDetailItem[];

  /**
   * What the app says of the entries' groups, each found by its name: its action. Such a group
   * shows also without entries, and these groups come in the given order, before the others.
   *
   * @default []
   */
  groups: readonly ListDetailGroup[];

  /**
   * The chosen entry's id; `''`: none. Also one that is not among the entries (a search hides it):
   * its content stays.
   *
   * @default ''
   * @attr selected
   * @reflect
   */
  selected: string;

  /**
   * The list's name for assistive tech, e.g. `'Messages'`; `''`: none.
   *
   * @default ''
   * @attr label
   * @reflect
   */
  label: string;

  /**
   * The list's width beside the content, a CSS length.
   *
   * @default '20em'
   * @attr list-width
   * @reflect
   */
  listWidth: string;

  /**
   * The user may drag the line between the list and the content, which sets `listWidth`.
   *
   * @default false
   * @attr resizable
   * @reflect
   */
  resizable: boolean;
}

/** An entry of the list; its `id` is unique in it and not empty. */
type ListDetailItem = {
  id: string;
  /** The entry's first line, and its name for assistive tech. */
  label: string;
  /** A muted text below the label, at most two lines. */
  description?: string;
  /** A short muted text at the end of the label's line, e.g. a time. */
  detail?: string;
  /** Before the texts. */
  icon?: IconContent;
  /** The heading above it; entries without a group come first. */
  group?: string;
  /** Something about it is new (an unread message): its label bold, with a dot. */
  marked?: boolean;
  /**
   * The app's own look of the entry, in place of its icon, its texts and its dot; assistive tech
   * still reads those.
   */
  content?: ItemContent;
  /** What can be done with it: a ⋯ at its end, and the right click. */
  menu?: readonly MenuEntry[];
};

/** A group of the list, found by its `name`: the `group` of its entries. */
type ListDetailGroup = {
  name: string;
  /** Something to do for the group, e.g. to add an entry: a button at the end of its heading. */
  action?: ListDetailAction;
};

/** A group's action: a button with only the icon, named by its `label`, also its tooltip. */
type ListDetailAction = {
  icon: IconContent;
  label: string;
  onSelect: () => void;
};

/** The detail of `select`: the entry the user chose, `''` for the way back to the list. */
type ListDetailSelectDetail = { id: string };
