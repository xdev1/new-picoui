import type { DatePickerSelectionMode } from '../shared/date-picker/index.js';

export { formatDateValue };

// A date picker's value as the field shows it, in the locale and the picker's calendar system: "Dec 4, 2026",
// "Dec 1 – 14, 2026", "Week 49, 2026", "Dec 2026", "Quarter 4, 2026", "2026", "2:30 PM", "Dec 4, 2026, 2:30 PM"; several
// comma-separated, a range's two ends with a dash (two days by `Intl`'s `formatRange`, which leaves out what both share).
// Always the picker's calendar, also where the locale has another one of its own: the field shows what was picked.
function formatDateValue(value: string, mode: DatePickerSelectionMode, locale: string, calendar: string): string {
  const keys = value === '' ? [] : value.split(',');
  const [start, end] = keys;

  if (mode.endsWith('Range') && start !== undefined && end !== undefined) {
    return mode === 'dateRange'
      ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium', calendar }).formatRange(
        Temporal.PlainDate.from(start),
        Temporal.PlainDate.from(end),
      )
      : `${formatKey(start, locale, calendar)} – ${formatKey(end, locale, calendar)}`;
  }

  return keys.map((key) => formatKey(key, locale, calendar)).join(', ');
}

// One key, by its shape; anything else as it is. A day is ISO 8601's, a month the calendar's own (`1405-09`).
function formatKey(key: string, locale: string, calendar: string): string {
  const fieldName = (field: 'weekOfYear' | 'quarter') => {
    const name = new Intl.DisplayNames(locale, { type: 'dateTimeField' }).of(field) ?? field;

    return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
  };

  const week = /^(\d{4})-W(\d{2})$/.exec(key);
  const quarter = /^(\d{4})-Q([1-4])$/.exec(key);
  const month = /^(\d{4})-(\d{2})$/.exec(key);

  if (week !== null) {
    return `${fieldName('weekOfYear')} ${Number(week[2])}, ${week[1]}`;
  }

  if (quarter !== null) {
    return `${fieldName('quarter')} ${quarter[2]}, ${quarter[1]}`;
  }

  // A month by its first day: `Intl` formats a `PlainYearMonth` only in the locale's own calendar.
  if (month !== null) {
    return Temporal.PlainDate.from({ year: Number(month[1]), month: Number(month[2]), day: 1, calendar })
      .toLocaleString(locale, { year: 'numeric', month: 'short', calendar });
  }

  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(key)
    ? Temporal.PlainDateTime.from(key).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short', calendar })
    : /^\d{4}-\d{2}-\d{2}$/.test(key)
    ? Temporal.PlainDate.from(key).toLocaleString(locale, { dateStyle: 'medium', calendar })
    : /^\d{1,2}:\d{2}$/.test(key)
    ? Temporal.PlainTime.from(key.padStart(5, '0')).toLocaleString(locale, { timeStyle: 'short' })
    : key;
}
