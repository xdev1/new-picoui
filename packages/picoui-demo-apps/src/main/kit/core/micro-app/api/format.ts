export type { LocaleFormatter };

/**
 * `Intl`'s formatting, bound to the app's language (`useFormat()`), with `Intl`'s own options. Nothing of a domain
 * (sizes, money, durations): the app builds those on `number` and `dateTime`.
 */
type LocaleFormatter = {
  /** The language the values are formatted in, e.g. `'de'` or `'en-US'`. */
  locale: string;
  number: (value: number, options?: Intl.NumberFormatOptions) => string;
  /**
   * A point in time: a `Date`, a timestamp, or a string `new Date()` reads (a local date and time, `2026-09-15T10:00`);
   * `''` gives `''`. Without options: `dateStyle: 'medium'`, `timeStyle: 'short'` (`Sep 15, 2026, 10:00 AM`).
   */
  dateTime: (value: Date | number | string, options?: Intl.DateTimeFormatOptions) => string;
  /**
   * A day without a time and a time zone, `2026-09-15` (a longer string: its first ten characters), the same day
   * everywhere; `''` gives `''`. Without options: `dateStyle: 'medium'` (`Sep 15, 2026`).
   */
  day: (value: string, options?: Intl.DateTimeFormatOptions) => string;
  /** `relativeTime(-3, 'day')`: `3 days ago`. */
  relativeTime: (value: number, unit: Intl.RelativeTimeFormatUnit, options?: Intl.RelativeTimeFormatOptions) => string;
};
