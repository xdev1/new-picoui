import type { LayoutAlign, LayoutGap } from '../../common/layout.js';

export type { StackElement };

/**
 * A stack: its children one below the other, with an even gap.
 *
 * @tagname ui-stack
 * @slot - The children, one below the other.
 */
declare class StackElement extends HTMLElement {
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
   * `stretch` by default.
   *
   * @default 'stretch'
   * @attr align
   * @reflect
   */
  align: LayoutAlign;
}
