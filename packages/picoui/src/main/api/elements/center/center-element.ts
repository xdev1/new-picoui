import type { LayoutGap } from '../../common/layout.js';

export type { CenterElement };

/**
 * A center: its content in a column of at most `maxWidth`, centered in its container.
 *
 * @tagname ui-center
 * @slot - The content.
 */
declare class CenterElement extends HTMLElement {
  /**
   * The widest its content gets (a CSS length), without the gutter.
   *
   * @default '60em'
   * @attr max-width
   * @reflect
   */
  maxWidth: string;

  /**
   * The space on both sides, also in a narrow container: `none` (the default), `extra-small`,
   * `small`, `medium` or `large`.
   *
   * @default 'none'
   * @attr gutter
   * @reflect
   */
  gutter: LayoutGap;
}
