export { clockText, dateText, dayText, durationText, euroText, hoursText, percentText, rangeText, weekdayText };

// English, like the app. A day is text without a zone: read and shown in one zone, whichever.
const dateOf = (day: string) => new Date(`${day}T00:00Z`);

const formatDay = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(dateOf(day));

const twoDigits = (count: number) => String(count).padStart(2, '0');

/** "Wed, Dec 23". */
const dayText = (day: string) => formatDay(day, { weekday: 'short', month: 'short', day: 'numeric' });

/** "Dec 23". */
const dateText = (day: string) => formatDay(day, { month: 'short', day: 'numeric' });

/** "Wed". */
const weekdayText = (day: string) => formatDay(day, { weekday: 'short' });

/** "Dec 21 – 27, 2026". */
const rangeText = (first: string, last: string) =>
  new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).formatRange(dateOf(first), dateOf(last));

/** A time on the clock, from the minutes since midnight: "9:30 AM". */
const clockText = (minutes: number) =>
  new Intl.DateTimeFormat('en-US', { timeStyle: 'short', timeZone: 'UTC' }).format(new Date(minutes * 60_000));

/** Minutes as hours and minutes: "7:45". */
const durationText = (minutes: number) => `${Math.floor(minutes / 60)}:${twoDigits(minutes % 60)}`;

/** Hours: "37.5 h". */
const hoursText = (hours: number) => `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(hours)} h`;

/** "€1,240". */
const euroText = (amount: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(amount);

/** A part of a whole: "42%". */
const percentText = (part: number, whole: number) =>
  new Intl.NumberFormat('en-US', { style: 'percent' }).format(whole === 0 ? 0 : part / whole);
