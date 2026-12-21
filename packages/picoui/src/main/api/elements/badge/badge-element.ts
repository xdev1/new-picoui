export type { BadgeAppearance, BadgeElement, BadgeTone };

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

/**
 * How a badge shows its tone: `filled` a pill in the tone's color, `tinted` a pill in a light tint
 * of it, `outlined` only a line around it, `dot` a dot in the tone's color before plain text.
 */
type BadgeAppearance = 'filled' | 'tinted' | 'outlined' | 'dot';

/**
 * The color of a badge, by what it says: `neutral` (the default) gray, `info` the accent, `danger`
 * the danger color, `success` and `warning` the design language's status colors.
 */
type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
