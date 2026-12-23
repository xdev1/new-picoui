import type { CalendarEvent } from '../../../../main/index.js';

export { isMoment, isWholeDays, timesOf, whenOf, zoneOf };

const isWholeDays = (event: CalendarEvent) => !event.start.includes('T');

/** Whether a time is a moment (`…Z`, `…+01:00`), which the time zone moves. */
const isMoment = (text: string) => /T.*(?:Z|[+-]\d{2}:\d{2})$/.test(text);

/** A calendar's time zone: `''` is the browser's. */
const zoneOf = (timeZone: string) => (timeZone === '' ? Temporal.Now.timeZoneId() : timeZone);

// A time without an offset (`2026-12-23T14:30`): a moment in the time zone.
const localText = (text: string, zone: string) =>
  isMoment(text)
    ? Temporal.Instant.from(text).toZonedDateTimeISO(zone).toPlainDateTime().toString({ smallestUnit: 'minute' })
    : text;

/** An event's start and end as the calendar shows them; one without an end takes a day, or an hour. */
function timesOf(event: CalendarEvent, zone: string): { start: string; end: string } {
  const start = localText(event.start, zone);

  if (event.end !== undefined) {
    return { start, end: localText(event.end, zone) };
  }

  return {
    start,
    end: isWholeDays(event)
      ? start
      : Temporal.PlainDateTime.from(start).add({ hours: 1 }).toString({ smallestUnit: 'minute' }),
  };
}

/** When an event is, as a text: "Dec 24, 2026, 12:00 – 1:00 PM". */
function whenOf(event: CalendarEvent, zone: string): string {
  const { start, end } = timesOf(event, zone);

  // The times are the clock's: read and shown in one zone, whichever.
  const format = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeZone: 'UTC',
    ...(isWholeDays(event) ? {} : { timeStyle: 'short' }),
  });

  const dateOf = (text: string) => new Date(isWholeDays(event) ? text : `${text}Z`);

  return format.formatRange(dateOf(start), dateOf(end));
}
