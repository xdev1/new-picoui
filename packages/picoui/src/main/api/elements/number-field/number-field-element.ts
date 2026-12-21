import type { FormAssociatedElement } from '../../common/form-associated-element.js';

export type { NumberFieldElement };

/**
 * A field of a number, read and shown in the locale, with step buttons. Form-associated.
 *
 * @tagname ui-number-field
 * @csspart label - The label.
 * @csspart required-mark - The mark of a required field, in the label.
 * @csspart description - The note below the label.
 * @csspart input - The native input.
 * @csspart error - The message of its first error.
 * @fires {Event} input - Every change of the text by the user.
 * @fires {Event} change - The user committed a change (leaving the field, Enter) or stepped the
 *   value.
 */
declare class NumberFieldElement extends FormAssociatedElement {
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
   * Whether it must have a value.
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
   * The number; `null` for none (also while the text is no number). The attribute is the start
   * value, a plain number (`1234.5`), also after a form's reset.
   *
   * @default null
   * @attr value
   */
  value: number | null;

  /**
   * The text in the empty field.
   *
   * @default ''
   * @attr placeholder
   * @reflect
   */
  placeholder: string;

  /**
   * Shown and submitted, not changeable, not validated.
   *
   * @default false
   * @attr readonly
   * @reflect
   */
  readOnly: boolean;

  /**
   * The least value; `-Infinity`: none.
   *
   * @default -Infinity
   * @attr min
   * @reflect
   */
  min: number;

  /**
   * The greatest value; `Infinity`: none.
   *
   * @default Infinity
   * @attr max
   * @reflect
   */
  max: number;

  /**
   * What the step buttons, ArrowUp and ArrowDown add or take away; `null`: no step buttons, the
   * arrows step by 1. No rule for the value.
   *
   * @default null
   * @attr step
   * @reflect
   */
  step: number | null;

  /**
   * The value of a new field and after a form's reset: the attribute `value`, a plain number
   * (`1234.5`).
   */
  defaultValue: number | null;

  /** An error of the app (e.g. the server's), shown before the field's own; `''` removes it. */
  setCustomValidity(message: string): void;

  /** Selects the shown text from `start` to `end`, like an `<input>`'s. */
  setSelectionRange(start: number, end: number): void;

  /** Where the selected text starts (the caret without a selection), like an `<input>`'s. */
  selectionStart: number | null;

  /** Where the selected text ends, like an `<input>`'s. */
  selectionEnd: number | null;

  /** The direction the text was selected in, like an `<input>`'s. */
  selectionDirection: 'forward' | 'backward' | 'none' | null;

  /** Selects the whole text, like an `<input>`'s. */
  select(): void;
}
