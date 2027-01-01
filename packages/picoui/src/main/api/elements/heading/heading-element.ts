export type { HeadingElement, HeadingLevel };

/**
 * A heading of the page's outline, its size the theme's for its level, or for another one.
 *
 * @tagname ui-heading
 * @slot - The heading's text.
 */
declare class HeadingElement extends HTMLElement {
  /**
   * Its level in the page's outline, from 1 to 6 (like `<h1>` to `<h6>`); without a `size` also
   * its size.
   *
   * @default 2
   * @attr level
   * @reflect
   */
  level: HeadingLevel;

  /**
   * The level whose size it has, whatever its own level: a level 1 that looks like a level 3.
   * `null`: the size of its own level.
   *
   * @default null
   * @attr size
   * @reflect
   */
  size: HeadingLevel | null;
}

/** A level of the page's outline, like `<h1>` to `<h6>`: a heading's level, and its size. */
type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;
