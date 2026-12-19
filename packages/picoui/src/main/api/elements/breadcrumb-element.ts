import type { BreadcrumbItem } from '../breadcrumb.js';

export type { BreadcrumbElement };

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
