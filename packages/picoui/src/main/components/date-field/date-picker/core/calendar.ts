import type { DatePickerCalendarSize } from '../index.js';

export type {
  Calendar,
  CalendarItem,
  CalendarSheet,
  CalendarTime,
  CenturySheet,
  DayItem,
  DecadeItem,
  DecadeSheet,
  MonthItem,
  MonthSheet,
  SheetBounds,
  YearItem,
  YearSheet,
};

type CalendarTime = {
  hours: number;
  minutes: number;
};

type BaseItem<T extends string> = {
  type: T;
  name: string;
  // The full name, for assistive tech: "Sunday, March 15, 2026", "March 2026", "Quarter 1 2026", "2020–2029".
  label: string;
  current: boolean;
  highlighted: boolean;
  adjacent: boolean;
  disabled: boolean;
  outOfMinMaxRange: boolean;
};

// An item's `month` counts from 1, like Temporal's and the value's (`2026-03`).
type DayItem = BaseItem<'day'> & {
  year: number;
  month: number;
  day: number;
  weekYear?: number;
  weekNumber?: number;
};

type MonthItem = BaseItem<'month'> & {
  year: number;
  month: number;
};

type YearItem = BaseItem<'year'> & {
  year: number;
};

type DecadeItem = BaseItem<'decade'> & {
  year: number;
};

type BaseSheet<S extends string, T extends BaseItem<string>> = {
  type: S;
  name: string;
  previous: { year: number; month?: number } | null;
  next: { year: number; month?: number } | null;
  columnCount: number;
  highlightedColumns: number[] | null;
  columnNames: string[] | null;
  // The full names of the columns, for assistive tech ("Monday" for "Mon").
  columnLabels: string[] | null;
  rowNames: string[] | null;
  items: T[];
};

type MonthSheet = BaseSheet<'month', DayItem>;
type YearSheet = BaseSheet<'year', MonthItem>;
type DecadeSheet = BaseSheet<'decade', YearItem>;
type CenturySheet = BaseSheet<'century', DecadeItem>;

type CalendarSheet = MonthSheet | YearSheet | DecadeSheet | CenturySheet;
type CalendarItem = DayItem | MonthItem | YearItem | DecadeItem;

// The selectable days of every sheet.
type SheetBounds = {
  year: number;
  minDate: Temporal.PlainDate | null;
  maxDate: Temporal.PlainDate | null;
};

// The sheets of a calendar system, behind which the picker does not know how days are counted.
type Calendar = {
  today: () => Temporal.PlainDate;
  formatDate: (date: Temporal.PlainDate) => string;
  formatTime: (time: CalendarTime) => string;

  getMonthSheet: (
    params: SheetBounds & {
      month: number;
      selectWeeks: boolean;
      calendarSize: DatePickerCalendarSize;
      showWeekNumbers: boolean;
      highlightWeekends: boolean;
      disableWeekends: boolean;
    },
  ) => MonthSheet;

  getYearSheet: (params: SheetBounds & { selectQuarters: boolean }) => YearSheet;
  getDecadeSheet: (params: SheetBounds) => DecadeSheet;
  getCenturySheet: (params: SheetBounds) => CenturySheet;
};
