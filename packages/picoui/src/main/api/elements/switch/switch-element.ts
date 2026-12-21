import type { FormAssociatedElement } from '../../common/form-associated-element.js';

export type { SwitchElement };

/**
 * A switch to turn on and off, with its label beside it. Form-associated.
 *
 * @tagname ui-switch
 * @csspart label - The label around the box and its text.
 * @csspart text - The label's text and the description (a host that shows only the box hides it).
 * @csspart input - The native checkbox.
 * @csspart description - The note below the label.
 * @csspart error - The message of its first error.
 * @fires {Event} input - The user checked or unchecked it.
 * @fires {Event} change - The user checked or unchecked it.
 */
declare class SwitchElement extends FormAssociatedElement {
  /**
   * The name of the value in the form's data.
   *
   * @default ''
   * @attr name
   * @reflect
   */
  name: string;

  /**
   * The text beside the box.
   *
   * @default ''
   * @attr label
   * @reflect
   */
  label: string;

  /**
   * A note below the label; none when empty.
   *
   * @default ''
   * @attr description
   * @reflect
   */
  description: string;

  /**
   * An error of the app's form (its schema's, the server's), shown at once; it keeps the form from
   * being submitted until it is `''`.
   *
   * @default ''
   * @attr error
   * @reflect
   */
  error: string;

  /**
   * Whether it must be checked (on).
   *
   * @default false
   * @attr required
   * @reflect
   */
  required: boolean;

  /**
   * Whether it is off: not changeable, not submitted, not validated.
   *
   * @default false
   * @attr disabled
   * @reflect
   */
  disabled: boolean;

  /**
   * Whether it is checked (on). The attribute is the start value, also after a form's reset.
   *
   * @default false
   * @attr checked
   */
  checked: boolean;

  /**
   * What it submits under `name` while checked; nothing while not.
   *
   * @default 'on'
   * @attr value
   * @reflect
   */
  value: string;

  /**
   * Neither checked nor not: a dash in the box (a "select all" while some are selected). Only a
   * look: `checked` stays; the user's next change ends it.
   *
   * @default false
   */
  indeterminate: boolean;

  /** Checked at the start and after a form's reset: the attribute `checked`. */
  defaultChecked: boolean;

  /** An error of the app (e.g. the server's), shown before the field's own; `''` removes it. */
  setCustomValidity(message: string): void;
}
