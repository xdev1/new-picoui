import type { FieldOption } from '../../common/field-option.js';
import type { FormAssociatedElement } from '../../common/form-associated-element.js';

export type { SelectFieldElement, SelectFieldVariant };

/**
 * A select: one value of a fixed list (`options`, or its option elements), or several with
 * `multiple`, as chips. Typing jumps to an option by its first letters. Form-associated.
 *
 * @tagname ui-select-field
 * @slot - Its option elements (`FieldOptionElement`), while `options` was never set.
 * @csspart label - The label.
 * @csspart required-mark - The mark of a required field, in the label.
 * @csspart description - The note below the label.
 * @csspart frame - The frame around the chips, the input and the buttons.
 * @csspart input - The native input.
 * @csspart chip - A value's chip (with `multiple`); the `+N` chip is also `chip-more`.
 * @csspart chip-more - The chip of the values that are not shown.
 * @csspart values - The values as text (`maxChips` 0).
 * @csspart chevron - The button that opens and closes the list (the select and the combo field).
 * @csspart error - The message of its first error.
 * @fires {Event} input - The user picked or removed a value.
 * @fires {Event} change - The user picked or removed a value.
 */
declare class SelectFieldElement extends FormAssociatedElement {
  /**
   * The name of the value in the form's data.
   *
   * @default ''
   * @attr name
   * @reflect
   */
  name: string;

  /**
   * The label; none when empty.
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
   * Whether a value is needed; a required field has no clear button.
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
   * The values, in the order picked (one at most without `multiple`); `value` is the first. A
   * form's reset goes back to the values the app set last.
   *
   * @default []
   */
  values: readonly string[];

  /**
   * Shown while there is no value.
   *
   * @default ''
   * @attr placeholder
   * @reflect
   */
  placeholder: string;

  /**
   * Several values, as chips; a pick toggles an option, and the list stays open.
   *
   * @default false
   * @attr multiple
   * @reflect
   */
  multiple: boolean;

  /**
   * With `multiple`: how many values show as chips, the rest as one `+N` chip; `0`: the values as
   * text on one line. `Infinity`: every value a chip.
   *
   * @default Infinity
   * @attr max-chips
   * @reflect
   */
  maxChips: number;

  /**
   * Its look: `default` a form field, `subtle` a quiet control without a frame, as wide as its
   * value.
   *
   * @default 'default'
   * @attr variant
   * @reflect
   */
  variant: SelectFieldVariant;

  /**
   * The first value, `''` for none; setting it sets `values`. The attribute sets it too (a field
   * written as markup); not written back.
   *
   * @attr value
   */
  value: string;

  /**
   * The options of the values, in their order; a value without a known option has itself as its
   * label.
   */
  readonly selectedOptions: readonly FieldOption[];

  /**
   * The options to pick from, in their order. Set by the app, they replace the field's option
   * elements for good; else they are those of its option elements.
   */
  options: readonly FieldOption[];

  /** An error of the app (e.g. the server's), shown before the field's own; `''` removes it. */
  setCustomValidity(message: string): void;
}

/**
 * The look of a select field: `default` a form field (a frame, as wide as its place), `subtle` a
 * quiet control outside a form (a page size, a view's setting): no frame, a background only under
 * the pointer, as wide as its value.
 */
type SelectFieldVariant = 'default' | 'subtle';
