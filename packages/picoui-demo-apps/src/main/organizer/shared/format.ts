import type { AppEvent } from '../domain/calendar.js';

export { dateTimeText, dayText, eventTimeText, longDayText, messageTimeText, sizeText, todayParts };

// English, like the app. A day or a time is text without a zone: read and shown in one zone, whichever.
const format = (text: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(new Date(`${text}Z`));

const timeText = (text: string) => format(text, { hour: 'numeric', minute: '2-digit' });

/** A day: "Wed, Dec 23". */
const dayText = (day: string) =>
  format(`${day.slice(0, 10)}T00:00`, { weekday: 'short', month: 'short', day: 'numeric' });

/** A day with its year: "March 14, 1988". */
const longDayText = (day: string) => format(`${day}T00:00`, { dateStyle: 'long' });

/** A day and a time: "Wed, Dec 23, 9:42 AM". */
const dateTimeText = (text: string) => `${dayText(text)}, ${timeText(text)}`;

/** When a message came, as short as its list needs it: "9:42 AM" today, else "Dec 21". */
const messageTimeText = (text: string, today: string) =>
  text.startsWith(today) ? timeText(text) : format(text, { month: 'short', day: 'numeric' });

/** A file's size: "148 kB", "1.8 MB". */
const sizeText = (bytes: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'unit',
    unit: bytes < 1_000_000 ? 'kilobyte' : 'megabyte',
    maximumFractionDigits: bytes < 1_000_000 ? 0 : 1,
  }).format(bytes / (bytes < 1_000_000 ? 1000 : 1_000_000));

/** When an event is on its day: "3:00 PM – 3:45 PM", "All day"; `withDay`: its day before it. */
function eventTimeText(event: AppEvent, withDay: boolean): string {
  const wholeDays = !event.start.includes('T');
  const time = wholeDays
    ? 'All day'
    : [event.start, ...(event.end === undefined ? [] : [event.end])].map(timeText).join(' – ');

  return withDay ? `${dayText(event.start)}, ${time}` : time;
}

/** The parts of the today pane's head: "23", "Wednesday", "December 2026", "Week 52". */
function todayParts(day: string): { number: string; weekday: string; month: string; week: string } {
  const text = `${day}T00:00`;

  return {
    number: format(text, { day: 'numeric' }),
    weekday: format(text, { weekday: 'long' }),
    month: format(text, { month: 'long', year: 'numeric' }),
    week: `Week ${Temporal.PlainDate.from(day).weekOfYear}`,
  };
}
