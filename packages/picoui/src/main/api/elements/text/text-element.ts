export type { TextElement, TextSize, TextTone };

/**
 * A text, e.g. a paragraph, in one of the theme's three text sizes and in the color of its tone.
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

  /**
   * What the color says.
   *
   * @default 'neutral'
   * @attr tone
   * @reflect
   */
  tone: TextTone;
}

/** The size of a text: the theme's `smallFontSize`, `fontSize` (`medium`) or `largeFontSize`. */
type TextSize = 'small' | 'medium' | 'large';

/**
 * The color of a text, by what it says: `neutral` (the default) the theme's text color, `muted`
 * its muted one (a secondary text), `danger` the danger color, `success` and `warning` the design
 * language's status colors.
 */
type TextTone = 'neutral' | 'muted' | 'success' | 'warning' | 'danger';
