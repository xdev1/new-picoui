export type { DatePickerCalendarSize, DatePickerElement, DatePickerSelectionMode };

// A copy of the date picker core's types of the same names (its `api/date-picker.ts`): the core
// imports nothing outside its folder, and the API nothing outside its own. A test checks that they
// match.

/**
 * What is picked: a date, a date and time, a time, a week, a month, a quarter or a year; one
 * (`date`), several (`dates`) or a range (`dateRange`).
 */
type DatePickerSelectionMode =
  | 'date'
  | 'dates'
  | 'dateRange'
  | 'dateTime'
  | 'dateTimeRange'
  | 'time'
  | 'timeRange'
  | 'week'
  | 'weeks'
  | 'weekRange'
  | 'month'
  | 'months'
  | 'monthRange'
  | 'quarter'
  | 'quarters'
  | 'quarterRange'
  | 'year'
  | 'years'
  | 'yearRange';

/**
 * The days of the adjacent months in a month's sheet: `minimal` none, `default` to the full weeks,
 * `maximal` six weeks.
 */
type DatePickerCalendarSize = 'default' | 'minimal' | 'maximal';

/**
 * A date picker: the calendar of the date field, always shown; every mode of the picker. Not a form
 * field: in a form, use the date field.
 *
 * @tagname ui-date-picker
 * @csspart calendar - The box of the calendar.
 * @fires {Event} change - The user picked or cleared a value.
 */
declare class DatePickerElement extends HTMLElement {
  /**
   * The picker's text: `2026-12-04`, `2026-W49`, `2026-12`, `2026-Q4`, `2026`, `14:30`,
   * `2026-12-04T14:30`; several comma-separated, a range its two ends; `''` for none. What does not
   * fit the mode is left out.
   *
   * @default ''
   * @attr value
   */
  value: string;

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

  /**
   * The days of the adjacent months in a month's sheet: `minimal` none, `default` to the full
   * weeks, `maximal` six weeks.
   *
   * @default 'minimal'
   * @attr calendar-size
   * @reflect
   */
  calendarSize: DatePickerCalendarSize;

  /**
   * The header in the accent color.
   *
   * @default false
   * @attr accentuate-header
   * @reflect
   */
  accentuateHeader: boolean;

  /**
   * The week numbers before the rows.
   *
   * @default false
   * @attr show-week-numbers
   * @reflect
   */
  showWeekNumbers: boolean;

  /**
   * Today (this month, this year) in the accent color.
   *
   * @default false
   * @attr highlight-current
   * @reflect
   */
  highlightCurrent: boolean;

  /**
   * The weekend columns tinted (the locale's weekend).
   *
   * @default false
   * @attr highlight-weekends
   * @reflect
   */
  highlightWeekends: boolean;

  /**
   * The weekend days not selectable.
   *
   * @default false
   * @attr disable-weekends
   * @reflect
   */
  disableWeekends: boolean;

  /**
   * The decade's title leads to a century view.
   *
   * @default false
   * @attr enable-century-view
   * @reflect
   */
  enableCenturyView: boolean;

  /**
   * The step of the minutes by the arrow keys, from 1 to 60.
   *
   * @default 1
   * @attr minute-step
   * @reflect
   */
  minuteStep: number;
}
