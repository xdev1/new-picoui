import type { IconContent } from './icon.js';

export type { TreeViewNode, TreeViewSelectDetail };

/** A node of the tree view, with the nodes below it; its `id` is unique in the tree. */
type TreeViewNode = {
  id: string;
  label: string;
  /** In the row's text color; without one, no icon. */
  icon?: IconContent;
  /** Not to be selected (it still expands and collapses). */
  disabled?: boolean;
  /** The nodes below it; none (or an empty list): a leaf. */
  children?: readonly TreeViewNode[];
};

/** The detail of `select`: the node the user chose. */
type TreeViewSelectDetail = { id: string };
