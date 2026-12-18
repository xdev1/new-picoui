import { constant } from '../utils.js';
import type { CalendarSystem, CalendarUnit, NameLength, SelectableUnit } from './calendar-system.js';
import { isAfter, isBefore, isoText } from './dates.js';

export { TemporalCalendar };

// The days of the week count from 1 (Monday) to 7 (Sunday), in Temporal and in `Intl`'s week data.
const MONDAY = 1;
const THURSDAY = 4;
const DAYS_PER_WEEK = 7;

const MONTHS_PER_QUARTER = 3;
const YEARS_PER_DECADE = 10;
const YEARS_PER_CENTURY = 100;

// The years the picker shows: those the value's text writes with four digits.
const FIRST_YEAR = 1;
const LAST_YEAR = 9999;

// The value's text of a period, per unit: `2026-12-04`, `2026-W49`, `2026-12`, `2026-Q4`, `2026`.
const valuePatterns = constant({
  day: /^(\d{4})-(\d{2})-(\d{2})$/,
  week: /^(\d{4})-W(\d{2})$/,
  month: /^(\d{4})-(\d{2})$/,
  quarter: /^(\d{4})-Q(\d)$/,
  year: /^(\d{4})$/,
});

// What `Intl` gives per locale is expensive to make, and a sheet formats many days: each is made once, for every
// picker of the page.
const dateFormats = new Map<string, Intl.DateTimeFormat>();
const numberFormats = new Map<string, Intl.NumberFormat>();
const weekInfos = new Map<string, Intl.WeekInfo>();
const quarterWords = new Map<string, string>();

// A calendar system on Temporal, which has the arithmetic of every calendar that `Intl` can format: the Gregorian one
// (`gregory`), and likewise `persian`, `hebrew`, `buddhist`, … A day carries its calendar, so `date.month` and
// `date.add({ months: 1 })` count in it. The locale (`getLocale`, a valid tag, asked each time) gives the names, the
// first day of the week and the weekend.
class TemporalCalendar implements CalendarSystem {
  readonly id: string;
  readonly firstDay: Temporal.PlainDate;
  readonly lastDay: Temporal.PlainDate;
  readonly #getLocale: () => string;

  constructor(id: string, getLocale: () => string) {
    this.id = id;
    this.#getLocale = getLocale;
    this.firstDay = this.#dateOf(FIRST_YEAR, 1, 1);
    this.lastDay = this.#dateOf(LAST_YEAR + 1, 1, 1).subtract({ days: 1 });
  }

  today(): Temporal.PlainDate {
    return Temporal.Now.plainDateISO().withCalendar(this.id);
  }

  startOf(unit: CalendarUnit, date: Temporal.PlainDate): Temporal.PlainDate {
    switch (unit) {
      case 'day':
        return date;
      case 'week':
        return this.#startOfWeek(date);
      case 'month':
        return date.with({ day: 1 });
      case 'quarter':
        return date.with({ month: date.month - ((date.month - 1) % MONTHS_PER_QUARTER), day: 1 });
      case 'year':
        return date.with({ month: 1, day: 1 });
      case 'decade':
        return startOfYears(date, YEARS_PER_DECADE);
      case 'century':
        return startOfYears(date, YEARS_PER_CENTURY);
    }
  }

  add(unit: CalendarUnit, date: Temporal.PlainDate, count: number): Temporal.PlainDate {
    switch (unit) {
      case 'day':
        return date.add({ days: count });
      case 'week':
        return date.add({ weeks: count });
      case 'month':
        return date.add({ months: count });
      case 'quarter':
        return date.add({ months: count * MONTHS_PER_QUARTER });
      case 'year':
        return date.add({ years: count });
      case 'decade':
        return date.add({ years: count * YEARS_PER_DECADE });
      case 'century':
        return date.add({ years: count * YEARS_PER_CENTURY });
    }
  }

  weekdayIndex(date: Temporal.PlainDate): number {
    return (date.dayOfWeek - this.#weekInfo().firstDay + DAYS_PER_WEEK) % DAYS_PER_WEEK;
  }

  isWeekend(date: Temporal.PlainDate): boolean {
    return this.#weekInfo().weekend.includes(date.dayOfWeek);
  }

  name(unit: CalendarUnit, start: Temporal.PlainDate, length: NameLength): string {
    const long = length === 'long';

    switch (unit) {
      case 'day':
        // The day's number alone, in the locale's digits: `Intl` would add the word for "day" in some languages.
        return long ? this.#format(start, { dateStyle: 'full' }) : this.#formatNumber(start.day);
      case 'week':
        return this.#formatNumber(isoWeekOf(start).week);
      case 'month':
        return this.#format(start, long ? { month: 'long', year: 'numeric' } : { month: 'short' });
      case 'quarter': {
        const quarter = `${this.#quarterWord()} ${this.#formatNumber(quarterOf(start))}`;

        return long ? `${quarter} ${this.name('year', start, 'long')}` : quarter;
      }
      case 'year':
        return this.#format(start, { year: 'numeric' });
      case 'decade':
        return this.#formatYears(start, YEARS_PER_DECADE);
      case 'century':
        return this.#formatYears(start, YEARS_PER_CENTURY);
    }
  }

  weekdayName(date: Temporal.PlainDate, length: NameLength): string {
    return this.#format(date, { weekday: length });
  }

  dateText(date: Temporal.PlainDate): string {
    return this.#format(date, { dateStyle: 'medium' });
  }

  // A day and a week are written as in ISO 8601, in every calendar; a month, a quarter and a year by their numbers
  // in this calendar.
  toValue(unit: SelectableUnit, start: Temporal.PlainDate): string {
    const year = padded(start.year, 4);

    switch (unit) {
      case 'day':
        return isoText(start);
      case 'week': {
        const week = isoWeekOf(start);

        return `${padded(week.year, 4)}-W${padded(week.week, 2)}`;
      }
      case 'month':
        return `${year}-${padded(start.month, 2)}`;
      case 'quarter':
        return `${year}-Q${quarterOf(start)}`;
      case 'year':
        return year;
    }
  }

  fromValue(unit: SelectableUnit, text: string): Temporal.PlainDate | null {
    const match = valuePatterns[unit].exec(text);

    if (match === null) {
      return null;
    }

    // `number`: the month, the week or the quarter.
    const [year = 0, number = 0] = match.slice(1).map(Number);

    try {
      const start = this.#startByNumbers(unit, text, year, number);

      return isBefore(start, this.firstDay) || isAfter(start, this.lastDay) ? null : start;
    } catch {
      // No such day, week or month: Temporal threw a `RangeError`.
      return null;
    }
  }

  #startByNumbers(unit: SelectableUnit, text: string, year: number, number: number): Temporal.PlainDate {
    switch (unit) {
      case 'day':
        return Temporal.PlainDate.from(text).withCalendar(this.id);
      case 'week':
        return mondayOfIsoWeek(year, number).withCalendar(this.id);
      case 'month':
        return this.#dateOf(year, number, 1);
      case 'quarter':
        return this.#dateOf(year, (number - 1) * MONTHS_PER_QUARTER + 1, 1);
      case 'year':
        return this.#dateOf(year, 1, 1);
    }
  }

  // A day by its numbers in this calendar; a `RangeError` if it has no such day.
  #dateOf(year: number, month: number, day: number): Temporal.PlainDate {
    return Temporal.PlainDate.from({ year, month, day, calendar: this.id }, { overflow: 'reject' });
  }

  // See `CalendarSystem.startOf`: from the row of the day to the row's Thursday, and to the Monday before it.
  #startOfWeek(date: Temporal.PlainDate): Temporal.PlainDate {
    const rowStart = date.subtract({ days: this.weekdayIndex(date) });
    const thursday = rowStart.add({ days: thursdayOffset(this.#weekInfo().firstDay) });

    return thursday.subtract({ days: THURSDAY - MONDAY });
  }

  #format(date: Temporal.PlainDate, options: Intl.DateTimeFormatOptions): string {
    return this.#dateFormat(options).format(date);
  }

  // "2020 – 2029": the years from the one of `start` on.
  #formatYears(start: Temporal.PlainDate, count: number): string {
    return this.#dateFormat({ year: 'numeric' }).formatRange(start, start.add({ years: count - 1 }));
  }

  #formatNumber(value: number): string {
    const locale = this.#getLocale();

    return numberFormats.getOrInsertComputed(locale, () => new Intl.NumberFormat(locale)).format(value);
  }

  // A formatter of this calendar: `Intl` formats a day only in the day's own calendar.
  #dateFormat(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    const locale = this.#getLocale();
    const key = `${locale}|${this.id}|${JSON.stringify(options)}`;

    return dateFormats.getOrInsertComputed(
      key,
      () => new Intl.DateTimeFormat(locale, { ...options, calendar: this.id }),
    );
  }

  // The first day of the week and the weekend, as CLDR has them for the locale (also for its `-u-fw-` extension).
  #weekInfo(): Intl.WeekInfo {
    const locale = this.#getLocale();

    return weekInfos.getOrInsertComputed(locale, () => new Intl.Locale(locale).getWeekInfo());
  }

  // The locale's word for a quarter: "quarter", "Quartal".
  #quarterWord(): string {
    const locale = this.#getLocale();

    return quarterWords.getOrInsertComputed(
      locale,
      () => new Intl.DisplayNames(locale, { type: 'dateTimeField' }).of('quarter') ?? '',
    );
  }
}

// The first day of the span of `years` years (a decade, a century) that a day is in.
function startOfYears(date: Temporal.PlainDate, years: number): Temporal.PlainDate {
  return date.with({ year: Math.floor(date.year / years) * years, month: 1, day: 1 });
}

// How many days after the first day of a week its Thursday is.
function thursdayOffset(firstDayOfWeek: number): number {
  return (THURSDAY - firstDayOfWeek + DAYS_PER_WEEK) % DAYS_PER_WEEK;
}

// The quarter of a day's month, from 1.
function quarterOf(date: Temporal.PlainDate): number {
  return Math.floor((date.month - 1) / MONTHS_PER_QUARTER) + 1;
}

// The ISO 8601 week a day is in, and the year that week counts to (Temporal has them in the ISO calendar only).
function isoWeekOf(date: Temporal.PlainDate): { year: number; week: number } {
  const isoDate = date.withCalendar('iso8601');

  return { year: isoDate.yearOfWeek!, week: isoDate.weekOfYear! };
}

// The Monday of an ISO 8601 week; a `RangeError` if the year has no such week. January 4 is always in week 1.
function mondayOfIsoWeek(year: number, week: number): Temporal.PlainDate {
  const january4 = Temporal.PlainDate.from({ year, month: 1, day: 4 });
  const monday = january4.subtract({ days: january4.dayOfWeek - MONDAY }).add({ weeks: week - 1 });

  if (monday.yearOfWeek !== year) {
    throw new RangeError(`The year ${year} has no week ${week}`);
  }

  return monday;
}

function padded(value: number, length: number): string {
  return String(value).padStart(length, '0');
}
