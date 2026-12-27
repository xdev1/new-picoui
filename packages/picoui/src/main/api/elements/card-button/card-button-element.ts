export type { CardButtonElement, CardButtonNavigateDetail };

/**
 * A card that is one button: an icon, a title and a short description, e.g. a way into a part of
 * an app. A click leads to its `href`, or is the app's to listen to.
 *
 * @tagname ui-card-button
 * @slot icon - The icon before the texts. Without one, the heading's initials.
 * @slot end - At the end of the heading's line, e.g. a badge with a count. Nothing to click.
 * @csspart card-button - The button, the whole card button.
 * @csspart icon - The icon's box.
 * @csspart heading - The title.
 * @csspart description - The description.
 * @fires {CustomEvent<CardButtonNavigateDetail>} navigate - A click on a card button with an
 *   `href`, before the page is opened; cancelable: a router cancels it and navigates itself.
 */
declare class CardButtonElement extends HTMLElement {
  /**
   * The title, which also names the card button for assistive tech.
   *
   * @default ''
   * @attr heading
   * @reflect
   */
  heading: string;

  /**
   * A short text below the title, at most two lines; what does not fit is cut.
   *
   * @default ''
   * @attr description
   * @reflect
   */
  description: string;

  /**
   * Where a click leads. Without one the card button is a plain button: the app listens to `click`.
   *
   * @default ''
   * @attr href
   * @reflect
   */
  href: string;

  /**
   * Whether it cannot be used: no click, no focus.
   *
   * @default false
   * @attr disabled
   * @reflect
   */
  disabled: boolean;
}

/** The detail of a card button's `navigate` event. */
type CardButtonNavigateDetail = {
  /** The card button's `href`, as given. */
  readonly href: string;
};
