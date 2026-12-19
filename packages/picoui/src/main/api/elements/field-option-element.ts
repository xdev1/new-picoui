export type { FieldOptionElement };

/**
 * An option of a select or a combo field, as its direct child: its text is the label. Never shown
 * itself: the field reads it and follows its changes.
 *
 * @tagname ui-option
 * @slot - The label: text only.
 */
declare class FieldOptionElement extends HTMLElement {
  /**
   * A second line in the list, dimmed; `''`: none.
   *
   * @default ''
   * @attr description
   * @reflect
   */
  description: string;

  /**
   * Whether it cannot be picked; the keyboard skips it.
   *
   * @default false
   * @attr disabled
   * @reflect
   */
  disabled: boolean;

  /**
   * What the form gets, and the option's identity; without the attribute, the label.
   *
   * @attr value
   */
  value: string;

  /** What the user sees: the element's text, without the white space around it. */
  label: string;
}
