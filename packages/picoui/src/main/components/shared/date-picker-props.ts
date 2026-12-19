import type { PropDefinitions } from './component.js';
import type { DatePickerSelectionMode } from './date-picker/index.js';
import { constant } from './utils.js';

export type { DatePickerValues };
export { datePickerProps, plainDate, sheetsWidth };

/** The props of the date picker that the date field and the date picker element share. */
type DatePickerValues = {
  selectionMode: DatePickerSelectionMode;
  minDate: string;
  maxDate: string;
  maxSheetCount: number;
  calendar: string;
};

const selectionModes = constant(
  [
    'date',
    'dates',
    'dateRange',
    'dateTime',
    'dateTimeRange',
    'time',
    'timeRange',
    'week',
    'weeks',
    'weekRange',
    'month',
    'months',
    'monthRange',
    'quarter',
    'quarters',
    'quarterRange',
    'year',
    'years',
    'yearRange',
  ] as const satisfies readonly DatePickerSelectionMode[],
);

// The date picker's least width of a sheet (its `SHEET_WIDTH_EM`, internal there).
const SHEET_WIDTH_EM = 17.5;

/** Their props table; an element spreads it. */
const datePickerProps: PropDefinitions<DatePickerValues> = constant({
  selectionMode: {
    type: String,
    default: 'date' as DatePickerSelectionMode,
    check: (value) => (selectionModes as readonly string[]).includes(value),
    attr: { reflected: true },
    description: 'What is picked: a date, several, a range; of days, weeks, months, quarters, years or times.',
  },
  minDate: {
    type: String,
    default: '',
    check: (value) => value === '' || isDay(value),
    attr: { reflected: true },
    description: 'The first selectable day (`2026-01-01`); `\'\'` for none.',
  },
  maxDate: {
    type: String,
    default: '',
    check: (value) => value === '' || isDay(value),
    attr: { reflected: true },
    description: 'The last selectable day (`2026-12-31`); `\'\'` for none.',
  },
  maxSheetCount: {
    type: Number,
    default: 1,
    check: (value) => Number.isInteger(value) && value >= 1 && value <= 3,
    attr: { reflected: true },
    description: 'The most calendar sheets side by side (consecutive months, years, …), from 1 to 3, as many as fit.',
  },
  calendar: {
    type: String,
    default: 'gregory',
    check: (value) => Intl.supportedValuesOf('calendar').includes(value),
    attr: { reflected: true },
    description:
      'The calendar system, by its id in `Intl` (`gregory`, `persian`, `hebrew`, `buddhist`, `islamic-umalqura`, …). A month, a quarter and a year of the value are its own (`1405-09`); a day and a week are ISO 8601\'s in every calendar.',
  },
});

/** A day as the picker takes it: `null` for none (`''`). */
function plainDate(date: string): Temporal.PlainDate | null {
  return date === '' ? null : Temporal.PlainDate.from(date);
}

/**
 * The width of `count` sheets: the picker shows as many as its width takes, so a container only as wide as its
 * content (a popover) gets it, at most `limit`.
 */
function sheetsWidth(count: number, limit: string): string {
  return `min(${count * SHEET_WIDTH_EM}em, ${limit})`;
}

// A day like `2026-12-04`.
function isDay(value: string): boolean {
  try {
    return Temporal.PlainDate.from(value, { overflow: 'reject' }).toString() === value;
  } catch {
    return false;
  }
}
