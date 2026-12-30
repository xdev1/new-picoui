import type { I18nAdapter } from './i18n.js';
import type { OptionalValues } from './optional-values.js';
import type { DatePickerTheme } from './theme.js';

export type { DatePicker, DatePickerCalendarSize, DatePickerConfig, DatePickerProperties, DatePickerSelectionMode };

/**
 * What is picked: a date, a date and time, a time, a week, a month, a quarter or a year; one (`date`), several
 * (`dates`) or a range (`dateRange`).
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
 * The days of the adjacent months in a month's sheet: `minimal` none, `default` to the full weeks, `maximal` six
 * weeks.
 */
type DatePickerCalendarSize = 'default' | 'minimal' | 'maximal';

/** The picker's properties: given in the config, changed by `update()`. */
type DatePickerProperties = {
  /** What is picked, one, several or a range; `date` by default. */
  selectionMode: DatePickerSelectionMode;
  /** The most sheets side by side (consecutive months, years, …), from 1 to 3, as many as fit; 1 by default. */
  maxSheetCount: number;
  /** The days of the adjacent months (`DatePickerCalendarSize`); `minimal` by default. */
  calendarSize: DatePickerCalendarSize;
  /** The header in the accent color. */
  accentuateHeader: boolean;
  /** The week numbers before the rows. */
  showWeekNumbers: boolean;
  /** Today (this month, year) in the accent color. */
  highlightCurrent: boolean;
  /** The weekend columns tinted (the locale's weekend). */
  highlightWeekends: boolean;
  /** The weekend days not selectable. */
  disableWeekends: boolean;
  /** The decade's title leads to a century view. */
  enableCenturyView: boolean;
  /** The step of the minutes by the arrow keys, from 1 to 60; 1 by default. */
  minuteStep: number;
  /** The first selectable day; `null` for none. */
  minDate: Temporal.PlainDate | null;
  /** The last selectable day; `null` for none. */
  maxDate: Temporal.PlainDate | null;
};

/**
 * The config of `createDatePicker()`: the properties, the value at the start, the calendar system, the i18n, the
 * look, the change listener.
 */
type DatePickerConfig = OptionalValues<DatePickerProperties> & {
  /**
   * The calendar system, by its id in `Intl` (`gregory`, `persian`, `hebrew`, `buddhist`, `islamic-umalqura`, …);
   * `gregory` by default. Its months, quarters and years are the sheets', and the value's (`1405-09`); a day and a
   * week are ISO 8601's in every calendar. Only here: another calendar is another picker.
   */
  calendar?: string | undefined;
  /** The value at the start; `''` by default. */
  value?: string | undefined;
  /** The locale and the texts; en-US and English without one. */
  i18n?: I18nAdapter | undefined;
  /** The look; the picker's own without one (`createDatePickerTheme()`). Only here: a new theme is a new picker. */
  theme?: DatePickerTheme | undefined;
  /** CSS after the picker's own, in its shadow root. */
  styles?: string | undefined;
  /** After a change by the user (never after `value` or `update`). */
  onChange?: ((value: string) => void) | undefined;
};

/** A date picker, made by `createDatePicker()`: rendered into a container, or to a string on the server. */
type DatePicker = {
  /**
   * The selection as text (`2026-12-04`, `2026-W49`, `2026-12`, `2026-Q4`, `2026`, `14:30`, `2026-12-04T14:30`;
   * several comma-separated; a range its two ends); `''` for none.
   */
  value: string;
  /** Changes properties (an undefined key changes nothing). */
  update: (properties: OptionalValues<DatePickerProperties>) => void;
  /** Back to the month of today. */
  resetView: () => void;
  /** Into the container's shadow root (the server's, else a new one); renders again by itself after every change. */
  render: (container: HTMLElement) => void;
  /** The container's content as HTML: a Declarative Shadow DOM template with the styles (server-side rendering). */
  renderToString: () => string;
  /** Ends the picker in its container: no more renders, no reaction to the user; the markup stays. */
  destroy: () => void;
};
