import type { IconContent } from '../../common/icon.js';
import type { MenuEntry } from '../../common/menu.js';
import type { NavTreeBadge } from '../nav-tree/nav-tree-element.js';

export type { TreeViewElement, TreeViewNode, TreeViewSelectDetail };

/**
 * A tree of nodes of any depth, one of them selected: folders, categories, an outline.
 *
 * @tagname ui-tree-view
 * @csspart tree - The list of the top nodes.
 * @fires {CustomEvent<TreeViewSelectDetail>} select - The user chose a node (`detail.id`);
 *   canceled, it is not selected.
 * @fires {Event} toggle - The user expanded or collapsed a node; `expanded` has the new list.
 */
declare class TreeViewElement extends HTMLElement {
  /**
   * The tree's nodes (`children` of any depth, `icon` a CSS image, `badge` at its row's end,
   * `disabled`, `menu` its context menu); `[]`: an empty tree.
   *
   * @default []
   */
  nodes: readonly TreeViewNode[];

  /**
   * The selected node's id; `''`: none. The path to it expands whenever it or the nodes change.
   *
   * @default ''
   * @attr selected
   * @reflect
   */
  selected: string;

  /**
   * The ids of the expanded nodes. Set: exactly these (`[]` collapses all).
   *
   * @default []
   */
  expanded: readonly string[];

  /**
   * The tree's name for assistive tech, e.g. `'Folders'`; `''`: none.
   *
   * @default ''
   * @attr label
   * @reflect
   */
  label: string;
}

/** A node of the tree view, with the nodes below it; its `id` is unique in the tree. */
type TreeViewNode = {
  id: string;
  label: string;
  /** In the row's text color; without one, no icon. */
  icon?: IconContent;
  /** A badge at the end of its row, the nav tree's: e.g. a count (`neutral`: muted text). */
  badge?: NavTreeBadge;
  /** Not to be selected (it still expands and collapses). */
  disabled?: boolean;
  /**
   * Its context menu (the right click, the ContextMenu key, Shift+F10), the menu button's
   * entries; without one (or an empty list), the browser's own menu.
   */
  menu?: readonly MenuEntry[];
  /** The nodes below it; none (or an empty list): a leaf. */
  children?: readonly TreeViewNode[];
};

/** The detail of `select`: the node the user chose. */
type TreeViewSelectDetail = { id: string };
