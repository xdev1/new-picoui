import type { LocaleFormatter } from './api/format.js';

export { localeFormatterOf };

// `Intl`'s formatters are costly to create: one per locale and options, kept.
const numberFormats = new Map<string, Intl.NumberFormat>();
const dateTimeFormats = new Map<string, Intl.DateTimeFormat>();
const relativeTimeFormats = new Map<string, Intl.RelativeTimeFormat>();

function cached<F>(cache: Map<string, F>, locale: string, options: object | undefined, create: () => F): F {
  const key = `${locale}|${JSON.stringify(options ?? {})}`;
  let format = cache.get(key);

  if (format === undefined) {
    format = create();
    cache.set(key, format);
  }

  return format;
}

const DATE_TIME: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' };
const DAY: Intl.DateTimeFormatOptions = { dateStyle: 'medium' };

const formatters = new Map<string, LocaleFormatter>();

// The formatter of a locale, the same object every time (a component may depend on it).
function localeFormatterOf(locale: string): LocaleFormatter {
  let formatter = formatters.get(locale);

  if (formatter !== undefined) {
    return formatter;
  }

  const dateTimeFormat = (options: Intl.DateTimeFormatOptions) =>
    cached(dateTimeFormats, locale, options, () => new Intl.DateTimeFormat(locale, options));

  formatter = {
    locale,
    number: (value, options) =>
      cached(numberFormats, locale, options, () => new Intl.NumberFormat(locale, options)).format(value),
    dateTime: (value, options = DATE_TIME) =>
      value === '' ? '' : dateTimeFormat(options).format(typeof value === 'string' ? new Date(value) : value),
    // Midnight in UTC, formatted in UTC: the day itself, whatever the time zone (`new Date('2026-09-15')` is UTC
    // midnight, shown as the day before west of UTC).
    day: (value, options = DAY) =>
      value === ''
        ? ''
        : dateTimeFormat({ ...options, timeZone: 'UTC' }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`)),
    relativeTime: (value, unit, options) =>
      cached(relativeTimeFormats, locale, options, () => new Intl.RelativeTimeFormat(locale, options)).format(
        value,
        unit,
      ),
  };
  formatters.set(locale, formatter);

  return formatter;
}
