import type { BadgeAppearance, BadgeTone } from '../base.js';

export type { BadgeElement };

/**
 * A short text in a pill, e.g. a status, in the color of its tone; or, by its appearance, in a
 * tint of that color, with only a line around it, or as a dot before the text.
 *
 * @tagname ui-badge
 * @slot - The badge's content: a short text, icons.
 * @csspart badge - The pill.
 */
declare class BadgeElement extends HTMLElement {
  /**
   * What the color says.
   *
   * @default 'neutral'
   * @attr tone
   * @reflect
   */
  tone: BadgeTone;

  /**
   * How the tone shows: `filled` a pill in its color, `tinted` a pill in a light tint of it,
   * `outlined` a line around the text, `dot` a dot before plain text.
   *
   * @default 'filled'
   * @attr appearance
   * @reflect
   */
  appearance: BadgeAppearance;
}
