import type { DatePickerSelectionMode } from '../api/date-picker.js';
import type { SelectableUnit } from '../calendar/calendar-system.js';
import { constant } from '../utils.js';

export type { SelectionCount, SelectionModeInfo };
export { selectionModes };

// How many periods are chosen: one, any number, or all from one to another.
type SelectionCount = 'single' | 'multi' | 'range';

// What a selection mode chooses: periods of a unit (`null`: no calendar, only times), how many of them, and whether
// each has a time of day.
type SelectionModeInfo = Readonly<{
  unit: SelectableUnit | null;
  count: SelectionCount;
  withTime: boolean;
}>;

const selectionModes = constant<Record<DatePickerSelectionMode, SelectionModeInfo>>({
  date: { unit: 'day', count: 'single', withTime: false },
  dates: { unit: 'day', count: 'multi', withTime: false },
  dateRange: { unit: 'day', count: 'range', withTime: false },
  dateTime: { unit: 'day', count: 'single', withTime: true },
  dateTimeRange: { unit: 'day', count: 'range', withTime: true },
  time: { unit: null, count: 'single', withTime: true },
  timeRange: { unit: null, count: 'range', withTime: true },
  week: { unit: 'week', count: 'single', withTime: false },
  weeks: { unit: 'week', count: 'multi', withTime: false },
  weekRange: { unit: 'week', count: 'range', withTime: false },
  month: { unit: 'month', count: 'single', withTime: false },
  months: { unit: 'month', count: 'multi', withTime: false },
  monthRange: { unit: 'month', count: 'range', withTime: false },
  quarter: { unit: 'quarter', count: 'single', withTime: false },
  quarters: { unit: 'quarter', count: 'multi', withTime: false },
  quarterRange: { unit: 'quarter', count: 'range', withTime: false },
  year: { unit: 'year', count: 'single', withTime: false },
  years: { unit: 'year', count: 'multi', withTime: false },
  yearRange: { unit: 'year', count: 'range', withTime: false },
});
