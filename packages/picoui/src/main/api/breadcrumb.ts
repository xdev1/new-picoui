import type { IconContent } from './icon.js';

export type { BreadcrumbItem, BreadcrumbNavigateDetail };

/**
 * An entry of the breadcrumb: a page on the way to the current one, or the current one (the last).
 */
type BreadcrumbItem = {
  label: string;
  /** Before the label; left out: none. */
  icon?: IconContent;
  /** Where it leads; left out: only text. The last entry, the current page, is always text. */
  href?: string;
};

/**
 * The detail of the breadcrumb's cancelable `navigate` event (a click on an entry): a router
 * cancels it and navigates itself, else the breadcrumb opens `href` by script.
 */
type BreadcrumbNavigateDetail = {
  href: string;
};
