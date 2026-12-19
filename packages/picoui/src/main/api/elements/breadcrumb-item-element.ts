export type { BreadcrumbItemElement };

/**
 * An entry of a breadcrumb, as its direct child: its text is the label. Never shown itself: the
 * breadcrumb reads it and follows its changes.
 *
 * @tagname ui-breadcrumb-item
 * @slot - The label: text only.
 */
declare class BreadcrumbItemElement extends HTMLElement {
  /**
   * Where the entry leads; `''`: only text.
   *
   * @default ''
   * @attr href
   * @reflect
   */
  href: string;

  /** What the user sees: the element's text, without the white space around it. */
  label: string;
}
