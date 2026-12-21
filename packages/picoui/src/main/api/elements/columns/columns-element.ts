import type { LayoutAlign, LayoutGap } from '../../common/layout.js';

export type { ColumnsElement };

/**
 * A grid of a fixed number of columns of equal width, whose children, column elements, say how
 * many of them each spans; they follow its own width, not the screen's.
 *
 * @tagname ui-columns
 * @slot - The columns: column elements.
 */
declare class ColumnsElement extends HTMLElement {
  /**
   * The number of columns, a whole number of at least 1.
   *
   * @default 12
   * @attr columns
   * @reflect
   */
  columns: number;

  /**
   * The space between its children, across and down: `none`, `extra-small` (0.25em), `small`
   * (0.5em), `medium` (1em) or `large` (2em).
   *
   * @default 'medium'
   * @attr gap
   * @reflect
   */
  gap: LayoutGap;

  /**
   * Where its children are in their rows: `start`, `center`, `end`, `stretch` or `baseline`;
   * `stretch` by default (the children of a row as high as the highest).
   *
   * @default 'stretch'
   * @attr align
   * @reflect
   */
  align: LayoutAlign;
}
