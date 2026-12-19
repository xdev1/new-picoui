import type { FormLayoutLabels } from '../base.js';

export type { FormLayoutElement };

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
