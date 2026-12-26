export type { TileElement, TileNavigateDetail };

/**
 * A card that is one button: an icon, a title and a short description, e.g. a way into a part of
 * an app. A click leads to its `href`, or is the app's to listen to.
 *
 * @tagname ui-tile
 * @slot icon - The icon before the texts. Without one, the heading's initials.
 * @slot end - At the end of the heading's line, e.g. a badge with a count. Nothing to click.
 * @csspart tile - The button, the whole tile.
 * @csspart icon - The icon's box.
 * @csspart heading - The title.
 * @csspart description - The description.
 * @fires {CustomEvent<TileNavigateDetail>} navigate - A click on a tile with an `href`, before
 * the page is opened; cancelable: a router cancels it and navigates itself.
 */
declare class TileElement extends HTMLElement {
  /**
   * The title, which also names the tile for assistive tech.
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
   * Where a click leads. Without one the tile is a plain button: the app listens to `click`.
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

/** The detail of a tile's `navigate` event. */
type TileNavigateDetail = {
  /** The tile's `href`, as given. */
  readonly href: string;
};
