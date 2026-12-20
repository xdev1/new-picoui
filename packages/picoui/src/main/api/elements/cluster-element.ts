import type { LayoutAlign, LayoutGap, LayoutJustify } from '../base.js';

export type { ClusterElement };

/**
 * A cluster: its children side by side in a row that wraps, with an even gap.
 *
 * @tagname ui-cluster
 * @slot - The children, side by side.
 */
declare class ClusterElement extends HTMLElement {
  /**
   * The space between its children: `none`, `extra-small` (0.25em), `small` (0.5em), `medium` (1em)
   * or `large` (2em).
   *
   * @default 'medium'
   * @attr gap
   * @reflect
   */
  gap: LayoutGap;

  /**
   * Where its children are across its direction: `start`, `center`, `end`, `stretch` or `baseline`;
   * `center` by default.
   *
   * @default 'center'
   * @attr align
   * @reflect
   */
  align: LayoutAlign;

  /**
   * Where its children are along the row: `start`, `center`, `end`, or `space-between` (the room
   * between them).
   *
   * @default 'start'
   * @attr justify
   * @reflect
   */
  justify: LayoutJustify;
}
