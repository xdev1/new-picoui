import type { FormAssociatedElement } from '../../common/form-associated-element.js';

export type { TextFieldElement };

/**
 * A field of one line of text, with its label, description and message. Form-associated.
 *
 * @tagname ui-text-field
 * @slot start - Before the text, inside the frame (a select of how the text matches, a currency).
 * @csspart label - The label.
 * @csspart required-mark - The mark of a required field, in the label.
 * @csspart description - The note below the label.
 * @csspart input - The native input.
 * @csspart error - The message of its first error.
 * @csspart frame - The frame around the slot `start`, the input and the clear button.
 * @fires {Event} input - Every change of the value by the user.
 * @fires {Event} change - The user committed a change (leaving the field).
 */
declare class TextFieldElement extends FormAssociatedElement {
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
   * The value. The attribute is the start value, also after a form's reset.
   *
   * @default ''
   * @attr value
   */
  value: string;

  /**
   * The text in the empty field.
   *
   * @default ''
   * @attr placeholder
   * @reflect
   */
  placeholder: string;

  /**
   * The browser's suggestions: none by default; with a value (`email`, `new-password`, …) its own.
   *
   * @default 'off'
   * @attr autocomplete
   * @reflect
   */
  autocomplete: string;

  /**
   * Shown and submitted, not changeable, not validated.
   *
   * @default false
   * @attr readonly
   * @reflect
   */
  readOnly: boolean;

  /**
   * The fewest characters of a value that is not empty; `0`: no minimum.
   *
   * @default 0
   * @attr minlength
   * @reflect
   */
  minLength: number;

  /**
   * The most characters; the user cannot type more. `Infinity`: no maximum.
   *
   * @default Infinity
   * @attr maxlength
   * @reflect
   */
  maxLength: number;

  /**
   * A clear button at the input's end while it has a value (not while it is required, disabled or
   * read-only).
   *
   * @default false
   * @attr clearable
   * @reflect
   */
  clearable: boolean;

  /** The value of a new field and after a form's reset: the attribute `value`. */
  defaultValue: string;

  /** An error of the app (e.g. the server's), shown before the field's own; `''` removes it. */
  setCustomValidity(message: string): void;

  /**
   * Selects the text from `start` to `end`, like an `<input>`'s (e.g. a file's name without its
   * extension).
   */
  setSelectionRange(start: number, end: number): void;

  /**
   * Where the selected text starts (the caret without a selection), like an `<input>`'s; `null`
   * where the input has none (an email field, as `<input type="email">`).
   */
  selectionStart: number | null;

  /** Where the selected text ends, like an `<input>`'s; `null` where the input has none. */
  selectionEnd: number | null;

  /** The direction the text was selected in, like an `<input>`'s; `null` where it has none. */
  selectionDirection: 'forward' | 'backward' | 'none' | null;

  /** Selects the whole text, like an `<input>`'s. */
  select(): void;
}
