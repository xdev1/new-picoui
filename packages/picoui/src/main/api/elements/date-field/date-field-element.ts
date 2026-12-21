import type { FormAssociatedElement } from '../../common/form-associated-element.js';
import type { DatePickerSelectionMode } from '../date-picker/date-picker-element.js';

export type { DateFieldElement };

/**
 * A date field: a button with the value in the locale, which opens the date picker in a popover;
 * every mode of the picker. Form-associated.
 *
 * @tagname ui-date-field
 * @csspart label - The label.
 * @csspart required-mark - The mark of a required field, in the label.
 * @csspart description - The note below the label.
 * @csspart frame - The frame around the button, the clear button and the icon.
 * @csspart input - The button that shows the value and opens the picker.
 * @csspart popup - The popover with the picker.
 * @csspart footer - A range's footer in the popover: what is picked so far, and Clear.
 * @csspart error - The message of its first error.
 * @fires {Event} input - The user picked or cleared a value.
 * @fires {Event} change - The user picked or cleared a value.
 */
declare class DateFieldElement extends FormAssociatedElement {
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
   * The picker's text: `2026-12-04`, `2026-W49`, `2026-12`, `2026-Q4`, `2026`, `14:30`,
   * `2026-12-04T14:30`; several comma-separated, a range its two ends; `''` for none. What does not
   * fit the mode is left out. A form's reset goes back to the value the app set last.
   *
   * @default ''
   * @attr value
   */
  value: string;

  /**
   * Shown while there is no value.
   *
   * @default ''
   * @attr placeholder
   * @reflect
   */
  placeholder: string;

  /**
   * What is picked: a date, several, a range; of days, weeks, months, quarters, years or times.
   *
   * @default 'date'
   * @attr selection-mode
   * @reflect
   */
  selectionMode: DatePickerSelectionMode;

  /**
   * The first selectable day (`2026-01-01`); `''` for none.
   *
   * @default ''
   * @attr min-date
   * @reflect
   */
  minDate: string;

  /**
   * The last selectable day (`2026-12-31`); `''` for none.
   *
   * @default ''
   * @attr max-date
   * @reflect
   */
  maxDate: string;

  /**
   * The most calendar sheets side by side (consecutive months, years, …), from 1 to 3, as many as
   * fit.
   *
   * @default 1
   * @attr max-sheet-count
   * @reflect
   */
  maxSheetCount: number;

  /**
   * The calendar system, by its id in `Intl` (`gregory`, `persian`, `hebrew`, `buddhist`,
   * `islamic-umalqura`, …). A month, a quarter and a year of the value are its own (`1405-09`); a
   * day and a week are ISO 8601's in every calendar.
   *
   * @default 'gregory'
   * @attr calendar
   * @reflect
   */
  calendar: string;

  /** An error of the app (e.g. the server's), shown before the field's own; `''` removes it. */
  setCustomValidity(message: string): void;
}
