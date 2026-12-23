import type { CalendarCreateDetail, CalendarEvent, EventCalendarView } from '../../index.js';

export type { PlacedEvent, ShownDays, WeekInfo };
export {
  createDetailOf,
  dayMinutesOf,
  isBefore,
  isDay,
  isTimeZone,
  MINUTES_PER_DAY,
  MINUTES_PER_HOUR,
  minutesBetween,
  movedEvent,
  placedEvent,
  resizedEvent,
  shownDays,
  steppedDate,
  weekInfoOf,
  weekNumberOf,
};

// The dates behind the calendar, without any DOM: an event's texts as times in the calendar's time zone and back, and
// the days a view shows.

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 1440;
const DAYS_PER_WEEK = 7;
const THURSDAY = 4;

// A day alone, and the offset (or `Z`) at a time's end, with an optional name of a zone after it.
const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
const offsetPattern = /(?:Z|[+-]\d{2}(?::?\d{2})?)(?:\[[^\]]+\])?$/i;

/** An event with its times as the calendar shows them. */
type PlacedEvent = {
  readonly event: CalendarEvent;
  readonly start: Temporal.PlainDateTime;
  /** The end, itself not included: whole days end at the next midnight. */
  readonly end: Temporal.PlainDateTime;
  /** The first and the last day it is on. */
  readonly firstDay: Temporal.PlainDate;
  readonly lastDay: Temporal.PlainDate;
  /** An event of whole days. */
  readonly allDay: boolean;
  /** Shown as a bar across days: whole days, or a time of at least a day. */
  readonly long: boolean;
};

/** A locale's week: its first day and its weekend, as `Temporal`'s `dayOfWeek` (1: Monday). */
type WeekInfo = { readonly firstDay: number; readonly weekend: readonly number[] };

/** The days a view shows, in rows (a month's weeks; else one), and the first and the last one of its period. */
type ShownDays = {
  readonly weeks: readonly (readonly Temporal.PlainDate[])[];
  readonly first: Temporal.PlainDate;
  readonly last: Temporal.PlainDate;
};

const isBefore = (date: Temporal.PlainDate, other: Temporal.PlainDate) => Temporal.PlainDate.compare(date, other) < 0;

function isDay(text: string): boolean {
  if (!dayPattern.test(text)) {
    return false;
  }

  try {
    Temporal.PlainDate.from(text);

    return true;
  } catch {
    return false;
  }
}

function isTimeZone(id: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: id });

    return true;
  } catch {
    return false;
  }
}

/** The minutes of a time since its day's start. */
const dayMinutesOf = (time: Temporal.PlainDateTime) => time.hour * MINUTES_PER_HOUR + time.minute;

const minutesBetween = (start: Temporal.PlainDateTime, end: Temporal.PlainDateTime) =>
  start.until(end, { largestUnit: 'minutes' }).minutes;

// An event's time as the calendar's clock shows it.
function timeOf(text: string, timeZone: string): Temporal.PlainDateTime {
  return offsetPattern.test(text) && text.includes('T')
    ? Temporal.Instant.from(text).toZonedDateTimeISO(timeZone).toPlainDateTime()
    : Temporal.PlainDateTime.from(text);
}

/** An event with its times in the calendar's time zone; `undefined` (with a warning) for texts that are none. */
function placedEvent(event: CalendarEvent, timeZone: string): PlacedEvent | undefined {
  try {
    return placed(event, timeZone);
  } catch {
    console.warn(`The event "${event.id}" has an invalid start or end: ${event.start}, ${event.end}.`);

    return undefined;
  }
}

function placed(event: CalendarEvent, timeZone: string): PlacedEvent {
  if (dayPattern.test(event.start)) {
    const firstDay = Temporal.PlainDate.from(event.start);
    const givenEnd = event.end === undefined ? firstDay : Temporal.PlainDate.from(event.end);
    const lastDay = isBefore(givenEnd, firstDay) ? firstDay : givenEnd;

    return {
      event,
      start: firstDay.toPlainDateTime(),
      end: lastDay.add({ days: 1 }).toPlainDateTime(),
      firstDay,
      lastDay,
      allDay: true,
      long: true,
    };
  }

  const start = timeOf(event.start, timeZone);
  const givenEnd = event.end === undefined ? start.add({ hours: 1 }) : timeOf(event.end, timeZone);
  const end = Temporal.PlainDateTime.compare(givenEnd, start) < 0 ? start : givenEnd;

  // One that ends at midnight is not on the next day.
  const lastMoment = Temporal.PlainDateTime.compare(end, start) > 0 ? end.subtract({ seconds: 1 }) : end;

  return {
    event,
    start,
    end,
    firstDay: start.toPlainDate(),
    lastDay: lastMoment.toPlainDate(),
    allDay: false,
    long: minutesBetween(start, end) >= MINUTES_PER_DAY,
  };
}

// A time as the text of a time, with seconds only where it has some.
const timeText = (time: Temporal.PlainDateTime) =>
  time.toString(time.second === 0 && time.millisecond === 0 ? { smallestUnit: 'minute' } : {});

// A time in the kind of text the event had: a moment stays a moment.
const textLike = (time: Temporal.PlainDateTime, previous: string, timeZone: string) =>
  offsetPattern.test(previous) && previous.includes('T')
    ? time.toZonedDateTime(timeZone).toInstant().toString()
    : timeText(time);

/**
 * The event moved to a start; `allDay`: as whole days. As long as before, unless it becomes another kind: then a day,
 * or an hour. An `end` it did not have it gets only then.
 */
function movedEvent(
  { event, start, end, allDay: wasAllDay }: PlacedEvent,
  to: Temporal.PlainDateTime,
  allDay: boolean,
  timeZone: string,
): CalendarEvent {
  if (allDay) {
    const firstDay = to.toPlainDate();
    const days = wasAllDay ? start.until(end, { largestUnit: 'days' }).days : 1;
    const { end: _end, ...rest } = event;

    return {
      ...rest,
      start: firstDay.toString(),
      ...(wasAllDay && event.end === undefined ? {} : { end: firstDay.add({ days: days - 1 }).toString() }),
    };
  }

  if (wasAllDay) {
    return { ...event, start: timeText(to), end: timeText(to.add({ hours: 1 })) };
  }

  const newEnd = to.add({ minutes: minutesBetween(start, end) });

  return {
    ...event,
    start: textLike(to, event.start, timeZone),
    ...(event.end === undefined ? {} : { end: textLike(newEnd, event.end, timeZone) }),
  };
}

/** The event with another end (not included, as in `PlacedEvent`). */
function resizedEvent({ event, allDay }: PlacedEvent, end: Temporal.PlainDateTime, timeZone: string): CalendarEvent {
  return {
    ...event,
    end: allDay
      ? end.toPlainDate().subtract({ days: 1 }).toString()
      : textLike(end, event.end ?? event.start, timeZone),
  };
}

/** A chosen stretch as `create` tells it. */
function createDetailOf(
  start: Temporal.PlainDateTime,
  end: Temporal.PlainDateTime,
  allDay: boolean,
): CalendarCreateDetail {
  return allDay
    ? { start: start.toPlainDate().toString(), end: end.toPlainDate().subtract({ days: 1 }).toString() }
    : { start: timeText(start), end: timeText(end) };
}

function weekInfoOf(locale: string): WeekInfo {
  return new Intl.Locale(locale).getWeekInfo();
}

function startOfWeek(date: Temporal.PlainDate, { firstDay }: WeekInfo): Temporal.PlainDate {
  return date.subtract({ days: (date.dayOfWeek - firstDay + DAYS_PER_WEEK) % DAYS_PER_WEEK });
}

/** The number of a row's week: the ISO week of its Thursday, like the date picker's. */
function weekNumberOf(week: readonly Temporal.PlainDate[]): number {
  const first = week[0]!;
  const thursday = first.add({ days: (THURSDAY - first.dayOfWeek + DAYS_PER_WEEK) % DAYS_PER_WEEK });

  return thursday.weekOfYear ?? 0;
}

/** The days a view shows around a day. */
function shownDays(
  view: EventCalendarView,
  date: Temporal.PlainDate,
  week: WeekInfo,
  hideWeekends: boolean,
): ShownDays {
  const weekFrom = (start: Temporal.PlainDate) =>
    Array.from({ length: DAYS_PER_WEEK }, (_, index) => start.add({ days: index }))
      .filter((day) => !hideWeekends || !week.weekend.includes(day.dayOfWeek));

  if (view === 'day') {
    return { weeks: [[date]], first: date, last: date };
  }

  if (view === 'week') {
    const days = weekFrom(startOfWeek(date, week));

    return { weeks: [days], first: days[0]!, last: days.at(-1)! };
  }

  const first = date.with({ day: 1 });
  const last = date.with({ day: date.daysInMonth });

  if (view === 'list') {
    return { weeks: [Array.from({ length: date.daysInMonth }, (_, index) => first.add({ days: index }))], first, last };
  }

  const weeks: Temporal.PlainDate[][] = [];

  for (let start = startOfWeek(first, week); !isBefore(last, start); start = start.add({ days: DAYS_PER_WEEK })) {
    const days = weekFrom(start);

    // Without the weekend, a month's first or last week may have none of its days.
    if (days.some((day) => day.month === date.month)) {
      weeks.push(days);
    }
  }

  return { weeks, first, last };
}

/** The day a step of the view leads to: the next or the previous month, week or day. */
function steppedDate(
  view: EventCalendarView,
  date: Temporal.PlainDate,
  step: 1 | -1,
  week: WeekInfo,
  hideWeekends: boolean,
): Temporal.PlainDate {
  if (view === 'week') {
    return date.add({ days: step * DAYS_PER_WEEK });
  }

  if (view !== 'day') {
    return date.with({ day: 1 }).add({ months: step });
  }

  let next = date.add({ days: step });

  while (hideWeekends && week.weekend.includes(next.dayOfWeek)) {
    next = next.add({ days: step });
  }

  return next;
}
