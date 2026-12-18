export type { CalendarSystem, CalendarUnit, NameLength, SelectableUnit };

// The periods a calendar counts in. A period is named by one day, its first: the month March 2026 is the day
// 2026-03-01, the year 2026 is 2026-01-01. (A week is named by its Monday, see `startOf`.)
type CalendarUnit = 'day' | 'week' | 'month' | 'quarter' | 'year' | 'decade' | 'century';

// The periods that can be chosen, so that the value's text names them.
type SelectableUnit = 'day' | 'week' | 'month' | 'quarter' | 'year';

type NameLength = 'short' | 'long';

// A calendar system (Gregorian, Persian, …) as the picker sees it: the only place that knows how days are counted,
// named and written. The rest of the picker asks it, and never reads the number of a month or a year itself. Its days
// are `Temporal.PlainDate`s in its calendar, and so are the days it is given.
type CalendarSystem = {
  // Its name in Temporal and in `Intl`: `gregory`, `persian`, …
  readonly id: string;

  // The first and the last day the picker shows.
  readonly firstDay: Temporal.PlainDate;
  readonly lastDay: Temporal.PlainDate;

  today(): Temporal.PlainDate;

  // The first day of the period of `unit` that `date` is in. A week is a row of the month sheet, seven days from the
  // locale's first day of the week; it has the number of the ISO 8601 week its Thursday is in, and is named by the
  // Monday of that week: the same day in every locale.
  startOf(unit: CalendarUnit, date: Temporal.PlainDate): Temporal.PlainDate;

  // The day `count` periods later (earlier, if negative): from the first day of a period, that of another one; from a
  // day in a month, the same day of another month, or its last day if it has no such day.
  add(unit: CalendarUnit, date: Temporal.PlainDate, count: number): Temporal.PlainDate;

  // Where a day is in its week: 0 on the locale's first day of the week, 6 on its last.
  weekdayIndex(date: Temporal.PlainDate): number;

  // Whether a day is on the locale's weekend.
  isWeekend(date: Temporal.PlainDate): boolean;

  // The name of the period that starts at `start`. Short, for a cell: "15", "Mar", "quarter 1", "2026", "2020 – 2029";
  // a week's is its number. Long, for a title and for assistive tech: "Sunday, March 15, 2026", "March 2026",
  // "quarter 1 2026".
  name(unit: CalendarUnit, start: Temporal.PlainDate, length: NameLength): string;

  // The name of a day's weekday: "Sun", "Sunday".
  weekdayName(date: Temporal.PlainDate, length: NameLength): string;

  // A day in a few words: "Mar 15, 2026".
  dateText(date: Temporal.PlainDate): string;

  // A period in the value's text (`2026-12-04`, `2026-W49`, `2026-12`, `2026-Q4`, `2026`), and back: the period's
  // first day, or `null` for a text that names none.
  toValue(unit: SelectableUnit, start: Temporal.PlainDate): string;
  fromValue(unit: SelectableUnit, text: string): Temporal.PlainDate | null;
};
