export type { DescriptionListItemElement };

/**
 * An entry of a description list, its direct child: a label and its value.
 *
 * @tagname ui-description-list-item
 * @slot - The value: a text, or anything else (a badge, a link).
 * @csspart label - The label.
 * @csspart value - The box around the value.
 */
declare class DescriptionListItemElement extends HTMLElement {
  /**
   * What the value is, e.g. a field's name.
   *
   * @default ''
   * @attr label
   * @reflect
   */
  label: string;
}
