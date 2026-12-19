import type { BadgeTone } from '../base.js';

export type { BadgeElement };

/**
 * A short text in a pill, e.g. a status, in the color of its tone.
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
}
