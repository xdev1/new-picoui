import type { FieldOption } from '../../common/field-option.js';
import type { FormAssociatedElement } from '../../common/form-associated-element.js';
import type { OptionsOrientation } from '../../common/option-group.js';

export type { CheckboxGroupElement };

/**
 * A group of checkboxes, one per option. Form-associated.
 *
 * @tagname ui-checkbox-group
 * @csspart label - The label.
 * @csspart required-mark - The mark of a required group, in the label.
 * @csspart description - The note below the label.
 * @csspart options - The options' list (`data-appearance`: `default` or `segmented`).
 * @csspart option - An option: its box (or circle) and its texts.
 * @csspart error - The message of its first error.
 * @fires {Event} input - The user chose an option, or took one back.
 * @fires {Event} change - The user chose an option, or took one back.
 */
declare class CheckboxGroupElement extends FormAssociatedElement {
  /**
   * The name of the value in the form's data.
   *
   * @default ''
   * @attr name
   * @reflect
   */
  name: string;

  /**
   * The label above the options, the group's name; none when empty.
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
   * Whether an option must be chosen.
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
   * The options, in their order (`description` a second line, `disabled` not choosable). The same
   * options again change nothing.
   *
   * @default []
   */
  options: readonly FieldOption[];

  /**
   * How the options are laid out: a column, or a row that wraps.
   *
   * @default 'vertical'
   * @attr orientation
   * @reflect
   */
  orientation: OptionsOrientation;

  /**
   * The values of the checked options, each an entry under `name` in the form; `[]` for none.
   *
   * @default []
   */
  values: readonly string[];

  /** The options of the values, in the options' order. */
  readonly selectedOptions: readonly FieldOption[];

  /** An error of the app (e.g. the server's), shown before the field's own; `''` removes it. */
  setCustomValidity(message: string): void;
}
