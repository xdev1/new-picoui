export type { CardElement };

/**
 * A surface with a frame for content that belongs together: an optional header (its heading, its
 * actions), the content, and an optional footer.
 *
 * @tagname ui-card
 * @slot - The card's content.
 * @slot actions - At the end of the header, e.g. a small button or a badge.
 * @slot footer - Below the content, after a line; only with content.
 * @csspart card - The surface with its frame.
 * @csspart header - The line of the heading and the actions.
 * @csspart heading - The heading's text.
 * @csspart body - The box around the content.
 * @csspart footer - The box around the footer.
 */
declare class CardElement extends HTMLElement {
  /**
   * The card's heading, in its header; `''`: none. It names the card for assistive tech.
   *
   * @default ''
   * @attr heading
   * @reflect
   */
  heading: string;
}
