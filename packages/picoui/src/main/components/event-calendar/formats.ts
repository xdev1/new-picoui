import type { EventCalendarView } from '../../index.js';
import type { PlacedEvent, ShownDays } from './dates.js';

export type { CalendarFormats };
export { formatsOf };

/** What the calendar writes of dates and times, in a locale. */
type CalendarFormats = {
  /** What a view shows: "December 2026", "Dec 21 – 27, 2026", "Wednesday, December 23, 2026". */
  title(view: EventCalendarView, date: Temporal.PlainDate, days: ShownDays): string;
  /** "Wednesday, December 23, 2026". */
  fullDay(day: Temporal.PlainDate): string;
  /** "Wed". */
  weekday(day: Temporal.PlainDate): string;
  /** "23". */
  dayNumber(day: Temporal.PlainDate): string;
  /** "Jan 1", for the first day of a month. */
  monthDay(day: Temporal.PlainDate): string;
  /** An hour of the axis: "2 PM", "14:00". */
  hour(hour: number): string;
  /** "2:30 PM". */
  time(time: Temporal.PlainDateTime): string;
  /** An event's times on one day: "2:00 – 3:30 PM". */
  times(placed: PlacedEvent): string;
  /** An event's whole time: "Wed, Dec 23, 2026, 2:00 – 3:30 PM". */
  when(placed: PlacedEvent): string;
  number(value: number): string;
};

const cache = new Map<string, CalendarFormats>();

/** The formats of a locale, made once: `Intl`'s formatters are slow to make. */
function formatsOf(locale: string): CalendarFormats {
  return cache.getOrInsertComputed(locale, createFormats);
}

function createFormats(locale: string): CalendarFormats {
  const formatter = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, options);

  const month = formatter({ month: 'long', year: 'numeric' });
  const fullDay = formatter({ dateStyle: 'full' });
  const mediumDay = formatter({ dateStyle: 'medium' });
  const weekday = formatter({ weekday: 'short' });
  const monthDay = formatter({ month: 'short', day: 'numeric' });
  const time = formatter({ hour: 'numeric', minute: '2-digit' });
  const number = new Intl.NumberFormat(locale);

  const dayTime = formatter({
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  // An hour alone reads well only with AM and PM.
  const hour = time.resolvedOptions().hour12 === true ? formatter({ hour: 'numeric' }) : time;

  return {
    title: (view, date, { first, last }) =>
      view === 'day'
        ? fullDay.format(date)
        : view === 'week'
        ? mediumDay.formatRange(first, last)
        : month.format(date),
    fullDay: (day) => fullDay.format(day),
    weekday: (day) => weekday.format(day),
    dayNumber: (day) => number.format(day.day),
    monthDay: (day) => monthDay.format(day),
    hour: (value) => hour.format(new Temporal.PlainTime(value)),
    time: (value) => time.format(value),
    times: ({ start, end }) => time.formatRange(start, end),
    when: ({ allDay, start, end, firstDay, lastDay }) =>
      !allDay
        ? dayTime.formatRange(start, end)
        : firstDay.equals(lastDay)
        ? fullDay.format(firstDay)
        : mediumDay.formatRange(firstDay, lastDay),
    number: (value) => number.format(value),
  };
}
