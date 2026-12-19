export type { LinkNavigateDetail };

/**
 * The detail of the link's cancelable `navigate` event (a plain click on a link with an `href`): a
 * router cancels it and navigates itself, else the browser follows the link.
 */
type LinkNavigateDetail = {
  href: string;
};
