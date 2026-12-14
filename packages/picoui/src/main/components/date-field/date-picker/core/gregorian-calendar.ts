import type {
  Calendar,
  CalendarTime,
  CenturySheet,
  DayItem,
  DecadeSheet,
  MonthItem,
  MonthSheet,
  SheetBounds,
  YearSheet,
} from './calendar.js';
import { CalendarLocale, plainDate } from './calendar-locale.js';

export { GregorianCalendar };

// The days a month sheet shows at most: six weeks.
const MAX_DAYS_PER_SHEET = 42;

class GregorianCalendar implements Calendar {
  readonly #locale: CalendarLocale;

  constructor(getLocale: () => string) {
    this.#locale = new CalendarLocale(getLocale);
  }

  today(): Temporal.PlainDate {
    return Temporal.Now.plainDateISO();
  }

  formatDate(date: Temporal.PlainDate): string {
    return this.#locale.formatDate(date, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  formatTime(time: CalendarTime): string {
    return this.#locale.formatDate(Temporal.PlainTime.from({ hour: time.hours, minute: time.minutes }), {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  getMonthSheet(params: Parameters<Calendar['getMonthSheet']>[0]): MonthSheet {
    const { year, month, minDate, maxDate } = params;
    const firstDayOfWeek = this.#locale.getFirstDayOfWeek();
    const weekendDays = this.#locale.getWeekendDays();
    const shown = Temporal.PlainYearMonth.from({ year, month });
    const first = shown.toPlainDate({ day: 1 });
    const today = this.today();
    const daysOfLastMonth = ((first.dayOfWeek % 7) - firstDayOfWeek + 7) % 7;

    let daysToShow = MAX_DAYS_PER_SHEET;

    if (params.calendarSize !== 'maximal') {
      daysToShow = first.daysInMonth + daysOfLastMonth;

      if (daysToShow % 7 > 0) {
        daysToShow += 7 - (daysToShow % 7);
      }
    }

    const items: DayItem[] = [];

    const start = first.subtract({ days: daysOfLastMonth });

    // A week is a row, from the locale's first day. Its number is the ISO week of its Thursday: a row from Sunday
    // (en-US) holds days of two ISO weeks, and the Thursday decides, as in ISO itself.
    const weekOfRow = (row: number) => isoWeek(start.add({ days: row * 7 + ((4 - firstDayOfWeek + 7) % 7) }));

    for (let index = 0; index < daysToShow; ++index) {
      const date = start.add({ days: index });
      const weekend = weekendDays.includes(date.dayOfWeek % 7);
      const outOfMinMaxRange = !inDateRange(date, minDate, maxDate);
      const calendarWeek = params.selectWeeks ? weekOfRow(Math.floor(index / 7)) : null;

      items.push({
        type: 'day',
        year: date.year,
        month: date.month,
        day: date.day,
        ...(calendarWeek === null ? null : { weekYear: calendarWeek.year, weekNumber: calendarWeek.week }),
        name: this.#locale.formatDay(date.day),
        label: this.#locale.formatDate(date, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
        disabled: (params.disableWeekends && weekend) || outOfMinMaxRange,
        outOfMinMaxRange,
        current: date.equals(today),
        highlighted: params.highlightWeekends && weekend,
        adjacent: date.month !== first.month,
      });
    }

    const previousMonth = shown.subtract({ months: 1 });
    const nextMonth = shown.add({ months: 1 });

    const rowNames = !params.showWeekNumbers
      ? null
      : Array.from({ length: items.length / 7 }, (_, row) => this.#locale.formatNumber(weekOfRow(row).week));

    return {
      type: 'month',
      name: this.#locale.formatDate(first, { year: 'numeric', month: 'long' }),
      items,
      columnCount: 7,
      highlightedColumns: params.highlightWeekends
        ? weekendDays.map((day) => (day - firstDayOfWeek + 7) % 7)
        : null,
      columnNames: this.#locale.getWeekdayNames('short'),
      columnLabels: this.#locale.getWeekdayNames('long'),
      rowNames,
      previous: previousMonth.year >= 2 && inMonthRange(previousMonth, minDate, null)
        ? { year: previousMonth.year, month: previousMonth.month }
        : null,
      next: inMonthRange(nextMonth, null, maxDate) ? { year: nextMonth.year, month: nextMonth.month } : null,
    };
  }

  // The months (or the quarters, by their first month) of a year.
  getYearSheet(params: SheetBounds & { selectQuarters: boolean }): YearSheet {
    const { year, minDate, maxDate, selectQuarters } = params;
    const today = this.today();
    const months = selectQuarters ? 3 : 1;
    const items: MonthItem[] = [];

    for (let month = 1; month <= 12; month += months) {
      const first = Temporal.PlainYearMonth.from({ year, month });
      const quarter = this.#locale.getQuarterName((month - 1) / 3 + 1);

      // Out of range when none of its months is in it.
      const outOfMinMaxRange = !inMonthRange(first.add({ months: months - 1 }), minDate, null)
        || !inMonthRange(first, null, maxDate);

      items.push({
        type: 'month',
        year,
        month,
        name: selectQuarters ? quarter : this.#locale.getMonthName(month, 'short'),
        label: selectQuarters
          ? `${quarter} ${this.#locale.formatYear(year)}`
          : this.#locale.formatDate(plainDate(year, month, 1), { year: 'numeric', month: 'long' }),
        current: year === today.year && month <= today.month && today.month < month + months,
        adjacent: false,
        highlighted: false,
        outOfMinMaxRange,
        disabled: outOfMinMaxRange,
      });
    }

    return {
      type: 'year',
      name: this.#locale.formatYear(year),
      columnCount: selectQuarters ? 2 : 4,
      highlightedColumns: null,
      columnNames: null,
      columnLabels: null,
      rowNames: null,
      ...neighbourSheets(year, 1, 0, params),
      items,
    };
  }

  // The years of a decade, with the one before and after it.
  getDecadeSheet(params: SheetBounds): DecadeSheet {
    const { year } = params;

    return {
      type: 'decade',
      name: this.#locale.formatDecade(year),
      columnCount: 4,
      columnNames: null,
      columnLabels: null,
      rowNames: null,
      highlightedColumns: null,
      ...neighbourSheets(year, 10, 10, params),
      items: this.#spans(year - (year % 10) - 1, 1, params).map((span) => ({
        ...span,
        type: 'year',
        name: this.#locale.formatYear(span.year),
        label: this.#locale.formatYear(span.year),
      })),
    };
  }

  // The decades of a century, with the one before and after it.
  getCenturySheet(params: SheetBounds): CenturySheet {
    const { year } = params;

    return {
      type: 'century',
      name: this.#locale.formatCentury(year),
      columnCount: 4,
      columnNames: null,
      columnLabels: null,
      highlightedColumns: null,
      rowNames: null,
      ...neighbourSheets(year, 100, 300, params),
      items: this.#spans(year - (year % 100) - 10, 10, params).map((span) => ({
        ...span,
        type: 'decade',
        // A break after the dash of "2020–2029", so a narrow cell wraps there.
        name: this.#locale.formatDecade(span.year).replaceAll('–', '–​'),
        label: this.#locale.formatDecade(span.year),
      })),
    };
  }

  // The twelve items of a decade or a century sheet: spans of `step` years (a year, a decade) from `start`, the first
  // and the last adjacent. Out of range when none of its years is between the min. and the max.
  #spans(start: number, step: number, { minDate, maxDate }: SheetBounds) {
    const currentYear = this.today().year;

    return Array.from({ length: 12 }, (_, index) => {
      const year = start + index * step;
      const outOfMinMaxRange = !inNumberRange(year + step - 1, minDate?.year ?? null, null)
        || !inNumberRange(year, null, maxDate?.year ?? null);

      return {
        year,
        current: year <= currentYear && currentYear < year + step,
        adjacent: index === 0 || index === 11,
        highlighted: false,
        outOfMinMaxRange,
        disabled: outOfMinMaxRange,
      };
    });
  }
}

// A sheet's `previous` and `next` of `years` years each (a year, a decade, a century): there while the min. and the
// max. date reach it, and `previous` not before `lowest`.
function neighbourSheets(
  year: number,
  years: number,
  lowest: number,
  { minDate, maxDate }: SheetBounds,
): Pick<YearSheet, 'previous' | 'next'> {
  const sheet = Math.floor(year / years);
  const minSheet = minDate === null ? null : Math.floor(minDate.year / years);
  const maxSheet = maxDate === null ? null : Math.floor(maxDate.year / years);
  const previous = year > lowest && inNumberRange(sheet - 1, minSheet, null);

  return {
    previous: previous ? { year: year - years } : null,
    next: inNumberRange(sheet + 1, null, maxSheet) ? { year: year + years } : null,
  };
}

// The ISO 8601 week of a day and the year it counts to (Temporal's; defined for the ISO calendar, the one used here).
function isoWeek(date: Temporal.PlainDate): { year: number; week: number } {
  return { year: date.yearOfWeek!, week: date.weekOfYear! };
}

// Whether a month has a day between the min. and the max. date.
function inMonthRange(
  value: Temporal.PlainYearMonth,
  start: Temporal.PlainDate | null,
  end: Temporal.PlainDate | null,
): boolean {
  return (start === null || Temporal.PlainYearMonth.compare(value, start.toPlainYearMonth()) >= 0)
    && (end === null || Temporal.PlainYearMonth.compare(value, end.toPlainYearMonth()) <= 0);
}

function inDateRange(
  value: Temporal.PlainDate,
  start: Temporal.PlainDate | null,
  end: Temporal.PlainDate | null,
): boolean {
  return (start === null || Temporal.PlainDate.compare(value, start) >= 0)
    && (end === null || Temporal.PlainDate.compare(value, end) <= 0);
}

function inNumberRange(value: number, start: number | null, end: number | null): boolean {
  return (start === null || value >= start) && (end === null || value <= end);
}
