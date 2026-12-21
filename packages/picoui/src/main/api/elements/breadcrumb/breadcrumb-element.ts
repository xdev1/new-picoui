import type { IconContent } from '../../common/icon.js';

export type { BreadcrumbElement, BreadcrumbItem, BreadcrumbNavigateDetail };

/**
 * The way to the current page: the pages above it, each a step back, then the current one. Its
 * entries are the property `items`, or its item elements.
 *
 * @tagname ui-breadcrumb
 * @slot - The entries as markup: item elements (`<ui-breadcrumb-item>`), never shown themselves.
 * @slot item-<index> - In place of the label of the entry at that index (a name that is loaded).
 * @csspart breadcrumb - The navigation around the list.
 * @csspart list - The list of the entries.
 * @csspart item - An entry, with the separator before it.
 * @csspart crumb - An entry's button, or its text.
 * @fires {CustomEvent<BreadcrumbNavigateDetail>} navigate - The user chose an entry
 *   (`detail.href`); cancelable: a router cancels it and navigates itself, else the page is opened
 *   by script.
 */
declare class BreadcrumbElement extends HTMLElement {
  /**
   * The entries, the last one the current page, each with a label, and optionally where it leads
   * and an icon. Empty: the element's item elements.
   *
   * @default []
   */
  items: readonly BreadcrumbItem[];

  /**
   * The navigation's name for assistive tech; `''`: "Breadcrumb", in the provider's language.
   *
   * @default ''
   * @attr label
   * @reflect
   */
  label: string;

  /**
   * The short form, for a narrow place: only the entry before the current one, as a step back, and
   * the current page.
   *
   * @default false
   * @attr compact
   * @reflect
   */
  compact: boolean;
}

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
