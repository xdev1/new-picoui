import { constant } from './utils.js';

export { CalendarLocale, plainDate };

// The week data of a locale, from `Intl` (`Intl.Locale.prototype.getWeekInfo()`, CLDR's data; it follows a
// locale's `-u-fw-` extension too). The days are numbered from 0 (Sunday) to 6 (Saturday): Temporal's `dayOfWeek % 7`.
type WeekInfo = {
  firstDay: number;
  weekend: readonly number[];
};

// A formatter is expensive to create (a month sheet formats 42 days), so they are cached by locale and options, for
// every picker of the page: they are immutable.
const dateFormatters = new Map<string, Intl.DateTimeFormat>();
const numberFormatters = new Map<string, Intl.NumberFormat>();

const weekInfos = new Map<string, WeekInfo>();

// `getWeekInfo()` is not in TypeScript's libraries of this target yet.
type IntlLocaleWithWeekInfo = Intl.Locale & {
  getWeekInfo: () => { firstDay: number; weekend: readonly number[] };
};

// The locale's formatting and week data for a calendar, in the locale of the moment (`getLocale`, a valid tag).
class CalendarLocale {
  readonly #getLocale: () => string;

  constructor(getLocale: () => string) {
    this.#getLocale = getLocale;
  }

  get locale(): string {
    return this.#getLocale();
  }

  formatDate(date: Temporal.PlainDate | Temporal.PlainTime, options?: Intl.DateTimeFormatOptions): string {
    return this.#dateFormatter(options).format(date);
  }

  formatDateRange(date1: Temporal.PlainDate, date2: Temporal.PlainDate, options?: Intl.DateTimeFormatOptions): string {
    return this.#dateFormatter(options).formatRange(date1, date2);
  }

  formatNumber(value: number): string {
    const locale = this.locale;
    let formatter = numberFormatters.get(locale);

    if (formatter === undefined) {
      formatter = new Intl.NumberFormat(locale);
      numberFormatters.set(locale, formatter);
    }

    return formatter.format(value);
  }

  formatDay(day: number): string {
    return this.formatDate(plainDate(1970, 1, day), { day: 'numeric' });
  }

  formatYear(year: number): string {
    return this.formatDate(plainDate(year, 1, 1), { year: 'numeric' });
  }

  formatDecade(year: number): string {
    const startYear = Math.floor(year / 10) * 10;

    return this.formatDateRange(plainDate(startYear, 1, 1), plainDate(startYear + 9, 1, 1), { year: 'numeric' });
  }

  formatCentury(year: number): string {
    const startYear = Math.floor(year / 100) * 100;

    return this.formatDateRange(plainDate(startYear, 1, 1), plainDate(startYear + 99, 1, 1), { year: 'numeric' });
  }

  getMonthName(month: number, format: 'long' | 'short' | 'narrow'): string {
    return this.formatDate(plainDate(1970, month, 1), { month: format });
  }

  getQuarterName(quarter: number): string {
    return `${new Intl.DisplayNames(this.locale, { type: 'dateTimeField' }).of('quarter')} ${
      this.formatNumber(quarter)
    }`;
  }

  // The names of the days of the week, from the locale's first day.
  getWeekdayNames(format: 'narrow' | 'short' | 'long'): string[] {
    const firstDay = this.getFirstDayOfWeek();

    // 2000-01-02 is a Sunday.
    return Array.from(
      { length: 7 },
      (_, index) => this.formatDate(plainDate(2000, 1, ((index + firstDay) % 7) + 2), { weekday: format }),
    );
  }

  getFirstDayOfWeek(): number {
    return this.#weekInfo().firstDay;
  }

  getWeekendDays(): readonly number[] {
    return this.#weekInfo().weekend;
  }

  // `Intl` numbers the days from 1 (Monday) to 7 (Sunday). A locale without a region takes its likely one (`de` is in
  // `DE`).
  #weekInfo(): WeekInfo {
    const locale = this.locale;
    let info = weekInfos.get(locale);

    if (info === undefined) {
      const { firstDay, weekend } = (new Intl.Locale(locale) as IntlLocaleWithWeekInfo).getWeekInfo();

      info = constant({ firstDay: firstDay % 7, weekend: weekend.map((day) => day % 7) });
      weekInfos.set(locale, info);
    }

    return info;
  }

  #dateFormatter(options?: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    const key = `${this.locale}|${JSON.stringify(options ?? null)}`;
    let formatter = dateFormatters.get(key);

    if (formatter === undefined) {
      formatter = new Intl.DateTimeFormat(this.locale, options);
      dateFormatters.set(key, formatter);
    }

    return formatter;
  }
}

// A day by its numbers.
function plainDate(year: number, month: number, day: number): Temporal.PlainDate {
  return Temporal.PlainDate.from({ year, month, day });
}
