import type { DatePickerSelectionMode } from '../index.js';
import { constant } from './utils.js';

export type { CalendarView, SelectionModeInfo, SelectType, TimeSlot, View };
export { CALENDAR_VIEW_ORDER, SELECTION_MODES };

type CalendarView = 'month' | 'year' | 'decade' | 'century';
// The views: a calendar sheet, or the time rows alone (a time mode).
type View = CalendarView | 'time';
// Which time of the value: the first, or a range's second.
type TimeSlot = 'time1' | 'time2';
type SelectType = 'single' | 'multi' | 'range';

// `unit`: what a calendar key names (`kind` 'time' has none).
type SelectionModeInfo = {
  selectType: SelectType;
  initialView: View;
  kind: 'calendar' | 'time' | 'calendar+time';
  unit: 'day' | 'week' | 'month' | 'quarter' | 'year' | null;
};

const CALENDAR_VIEW_ORDER = constant<readonly CalendarView[]>(['month', 'year', 'decade', 'century']);

const SELECTION_MODES = constant<Readonly<Record<DatePickerSelectionMode, SelectionModeInfo>>>({
  date: { selectType: 'single', initialView: 'month', kind: 'calendar', unit: 'day' },
  dates: { selectType: 'multi', initialView: 'month', kind: 'calendar', unit: 'day' },
  dateRange: { selectType: 'range', initialView: 'month', kind: 'calendar', unit: 'day' },
  dateTime: { selectType: 'single', initialView: 'month', kind: 'calendar+time', unit: 'day' },
  dateTimeRange: { selectType: 'range', initialView: 'month', kind: 'calendar+time', unit: 'day' },
  time: { selectType: 'single', initialView: 'time', kind: 'time', unit: null },
  timeRange: { selectType: 'range', initialView: 'time', kind: 'time', unit: null },
  week: { selectType: 'single', initialView: 'month', kind: 'calendar', unit: 'week' },
  weeks: { selectType: 'multi', initialView: 'month', kind: 'calendar', unit: 'week' },
  weekRange: { selectType: 'range', initialView: 'month', kind: 'calendar', unit: 'week' },
  month: { selectType: 'single', initialView: 'year', kind: 'calendar', unit: 'month' },
  months: { selectType: 'multi', initialView: 'year', kind: 'calendar', unit: 'month' },
  monthRange: { selectType: 'range', initialView: 'year', kind: 'calendar', unit: 'month' },
  quarter: { selectType: 'single', initialView: 'year', kind: 'calendar', unit: 'quarter' },
  quarters: { selectType: 'multi', initialView: 'year', kind: 'calendar', unit: 'quarter' },
  quarterRange: { selectType: 'range', initialView: 'year', kind: 'calendar', unit: 'quarter' },
  year: { selectType: 'single', initialView: 'decade', kind: 'calendar', unit: 'year' },
  years: { selectType: 'multi', initialView: 'decade', kind: 'calendar', unit: 'year' },
  yearRange: { selectType: 'range', initialView: 'decade', kind: 'calendar', unit: 'year' },
});
