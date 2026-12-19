export type { HeadingElement };

/**
 * A heading of the page's outline, its size the theme's for its level.
 *
 * @tagname ui-heading
 * @slot - The heading's text.
 */
declare class HeadingElement extends HTMLElement {
  /**
   * Its level in the page's outline, from 1 to 6 (like `<h1>` to `<h6>`); also its size.
   *
   * @default 2
   * @attr level
   * @reflect
   */
  level: number;
}
