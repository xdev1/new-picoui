import type {
  DatePickerCalendarSize,
  DatePickerProperties,
  DatePickerSelectionMode,
} from '../../../main/components/shared/date-picker/index.js';
import { constant } from '../../../main/components/shared/utils.js';
import type { FieldOption } from '../../../main/index.js';

export type { PickerFlag };
export {
  calendarSizes,
  calendars,
  flags,
  flagsOn,
  hasDays,
  hasTimes,
  locales,
  minuteSteps,
  selectionModes,
  sheetCounts,
};

const selectionModes: readonly DatePickerSelectionMode[] = constant([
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
]);

// The modes whose sheet is made of days: only they have weekends and week numbers.
const modesOfDays: readonly DatePickerSelectionMode[] = constant([
  'date',
  'dates',
  'dateRange',
  'dateTime',
  'dateTimeRange',
  'week',
  'weeks',
  'weekRange',
]);

// The modes with time boxes: only they have a minute step.
const modesWithTimes: readonly DatePickerSelectionMode[] = constant(['dateTime', 'dateTimeRange', 'time', 'timeRange']);

// Different first days of the week, weekends, clocks, digits and directions.
const locales = constant([
  'en-US',
  'en-GB',
  'en-GB-u-hc-h12',
  'es-ES',
  'fr-FR',
  'de-DE',
  'de-AT',
  'de-CH',
  'it-IT',
  'ja-JP',
  'ar-SA',
]);

const sheetCounts = constant(['1', '2', '3']);

// Some of the calendar systems `Intl` has, by their ids there.
const calendars: readonly FieldOption[] = constant([
  { value: 'gregory', label: 'Gregorian' },
  { value: 'persian', label: 'Persian' },
  { value: 'hebrew', label: 'Hebrew' },
  { value: 'islamic-umalqura', label: 'Islamic (Umm al-Qura)' },
  { value: 'buddhist', label: 'Buddhist' },
  { value: 'japanese', label: 'Japanese' },
]);

const calendarSizes: readonly (FieldOption & { value: DatePickerCalendarSize })[] = constant([
  { value: 'default', label: 'Default' },
  { value: 'minimal', label: 'Minimal' },
  { value: 'maximal', label: 'Maximal' },
]);

// Divisors of 60, so the steps are even across the hour.
const minuteSteps = constant(['1', '5', '10', '15', '30', '60']);

// The picker's properties that are on or off.
type PickerFlag = {
  [Key in keyof DatePickerProperties]: DatePickerProperties[Key] extends boolean ? Key : never;
}[keyof DatePickerProperties];

// The on/off properties, with their labels; `ofDays`: only the modes of days have it.
const flags: readonly { value: PickerFlag; label: string; ofDays: boolean }[] = constant([
  { value: 'accentuateHeader', label: 'Accentuate header', ofDays: false },
  { value: 'highlightCurrent', label: 'Highlight current', ofDays: false },
  { value: 'highlightWeekends', label: 'Highlight weekends', ofDays: true },
  { value: 'disableWeekends', label: 'Disable weekends', ofDays: true },
  { value: 'showWeekNumbers', label: 'Show week numbers', ofDays: true },
  { value: 'enableCenturyView', label: 'Enable century view', ofDays: false },
]);

// On at the start; the others off.
const flagsOn: readonly PickerFlag[] = constant([
  'accentuateHeader',
  'highlightCurrent',
  'highlightWeekends',
  'showWeekNumbers',
]);

function hasDays(mode: DatePickerSelectionMode): boolean {
  return modesOfDays.includes(mode);
}

function hasTimes(mode: DatePickerSelectionMode): boolean {
  return modesWithTimes.includes(mode);
}
