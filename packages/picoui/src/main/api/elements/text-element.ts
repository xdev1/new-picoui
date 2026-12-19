import type { TextSize } from '../base.js';

export type { TextElement };

/**
 * A text, e.g. a paragraph, in one of the theme's three text sizes.
 *
 * @tagname ui-text
 * @slot - The text, with any inline content (links, emphasis).
 */
declare class TextElement extends HTMLElement {
  /**
   * The theme's `smallFontSize`, `fontSize` (`medium`) or `largeFontSize`.
   *
   * @default 'medium'
   * @attr size
   * @reflect
   */
  size: TextSize;
}
