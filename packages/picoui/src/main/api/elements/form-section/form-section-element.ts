export type { FormSectionElement };

/**
 * A section of a form: a heading with its actions, above its fields. No box: in a form layout its
 * fields line up with the layout's others.
 *
 * @tagname ui-form-section
 * @slot - The section's fields.
 * @slot actions - Its actions, at the end of the header (e.g. a small subtle button).
 * @csspart header - The header: the heading and the actions, a line below.
 * @csspart heading - The heading.
 */
declare class FormSectionElement extends HTMLElement {
  /**
   * The heading, also its name for assistive tech; `''`: no header (unless it has actions).
   *
   * @default ''
   * @attr heading
   * @reflect
   */
  heading: string;
}
