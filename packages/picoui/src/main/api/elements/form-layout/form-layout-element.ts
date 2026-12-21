export type { FormLayoutElement, FormLayoutLabels };

/**
 * A form's layout: its fields one below the other, their labels above them or aside, in a column of
 * their own.
 *
 * @tagname ui-form-layout
 * @slot - The fields, and the sections (`<fieldset>`, form sections) whose fields it lays out too.
 */
declare class FormLayoutElement extends HTMLElement {
  /**
   * Where the fields' labels go: above them, or aside in a column as wide as the longest label,
   * aligned to its end (`aside`) or its start (`aside-start`). Narrower than 17.5em, above.
   *
   * @default 'above'
   * @attr labels
   * @reflect
   */
  labels: FormLayoutLabels;
}

/**
 * Where the form layout puts its fields' labels: `above` (the default) above them; `aside` beside
 * them, in a column as wide as the longest, aligned to its end (next to the fields); `aside-start`
 * the same, aligned to its start.
 */
type FormLayoutLabels = 'above' | 'aside' | 'aside-start';
