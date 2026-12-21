import type { LayoutGap } from '../../common/layout.js';

export type { GridElement };

/**
 * A grid: its children in columns of equal width, as many as fit, each at least `minColumnWidth`
 * wide.
 *
 * @tagname ui-grid
 * @slot - The children, a cell each.
 */
declare class GridElement extends HTMLElement {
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
   * The least width of a column (a CSS length); as many columns as fit.
   *
   * @default '15em'
   * @attr min-column-width
   * @reflect
   */
  minColumnWidth: string;
}
