import type { TreeViewNode } from '../tree-view.js';

export type { TreeViewElement };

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
   * The tree's nodes (`children` of any depth, `icon` a CSS image, `disabled`); `[]`: an empty
   * tree.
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
