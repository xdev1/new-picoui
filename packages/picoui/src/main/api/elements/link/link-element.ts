export type { LinkElement, LinkNavigateDetail };

/**
 * A link in the theme's look, in the size of the text around it: with an `href` the element's own
 * link, without one the look of the link in its content (the app's `<a>`, a router's link).
 *
 * @tagname ui-link
 * @slot - The link's text; without an `href`, the app's own `<a>`.
 * @csspart link - The element's own `<a>`, only with an `href`.
 * @fires {CustomEvent<LinkNavigateDetail>} navigate - A plain click on the link (no modifier key,
 *   no `target`), only with an `href`; cancelable (`detail.href`): a router cancels it and
 *   navigates itself, else the browser follows the link.
 */
declare class LinkElement extends HTMLElement {
  /**
   * Where the link leads. Empty: the link is the `<a>` in the content.
   *
   * @default ''
   * @attr href
   * @reflect
   */
  href: string;

  /**
   * Where the link opens, like an `<a>`'s `target` (`_blank`: a new tab). Only with an `href`.
   *
   * @default ''
   * @attr target
   * @reflect
   */
  target: string;

  /**
   * What the linked page is to this one, like an `<a>`'s `rel`. Only with an `href`.
   *
   * @default ''
   * @attr rel
   * @reflect
   */
  rel: string;
}

/**
 * The detail of the link's cancelable `navigate` event (a plain click on a link with an `href`): a
 * router cancels it and navigates itself, else the browser follows the link.
 */
type LinkNavigateDetail = {
  href: string;
};
