import type { AppEvent, Calendar, Task } from '../domain/calendar.js';

export { calendars, events, tasks };

// The app's made-up data, around today. In place of a server until the app edits and saves.

const today = Temporal.Now.plainDateISO();

/** The day so many days from today. */
const day = (days: number) => today.add({ days }).toString();

/** The day so many days after this week's Monday. */
const weekday = (days: number) => day(1 - today.dayOfWeek + days);

const calendars: readonly Calendar[] = [
  { id: 'work', name: 'Work', color: 'light-dark(#1c6fc4, #74c0fc)' },
  { id: 'personal', name: 'Personal', color: 'light-dark(#2b8a3e, #69db7c)' },
  { id: 'family', name: 'Family', color: 'light-dark(#d9480f, #ffa94d)' },
  { id: 'birthdays', name: 'Birthdays', color: 'light-dark(#a61e8c, #f29fdc)' },
  { id: 'holidays', name: 'Holidays', color: 'light-dark(#c92a2a, #ff8787)' },
];

const colorOf = (id: string) => calendars.find((calendar) => calendar.id === id)!.color;

let count = 0;

/** `time`: from and to on the clock (`09:00-10:30`); left out: whole days. */
function event(
  calendar: string,
  title: string,
  on: string,
  time?: string,
  more: { end?: string; description?: string } = {},
): AppEvent {
  const [from, to] = time?.split('-') ?? [];

  return {
    id: `event-${++count}`,
    calendar,
    title,
    color: colorOf(calendar),
    start: from === undefined ? on : `${on}T${from}`,
    ...(to === undefined ? {} : { end: `${on}T${to}` }),
    ...more,
  };
}

// What comes back every week, some weeks before and after this one.
const weekly = [-4, -3, -2, -1, 0, 1, 2, 3, 4].flatMap((week) => [
  event('work', 'Team meeting', weekday(week * 7), '09:30-10:30', { description: 'Room Berlin' }),
  event('work', 'One-on-one with Anna', weekday(week * 7 + 1), '14:00-14:30'),
  event('personal', 'Yoga', weekday(week * 7 + 2), '18:30-19:45', { description: 'Studio at the park' }),
  event('family', 'Swimming lesson', weekday(week * 7 + 4), '15:30-16:30'),
]);

const events: readonly AppEvent[] = [
  ...weekly,
  event('work', 'Quarterly planning', weekday(1), '10:00-12:00', { description: 'Bring the budget' }),
  event('work', 'Design review', weekday(2), '13:00-14:30', { description: 'Room Lisbon' }),
  event('work', 'Interview: developer', weekday(3), '11:00-12:00', { description: 'Video call' }),
  event('work', 'Customer call', day(0), '15:00-15:45'),
  event('personal', 'Dentist', day(1), '08:00-08:45', { description: 'Dr. Weber, Main Street 12' }),
  event('personal', 'Dinner with Tom', day(2), '19:00-21:30', { description: 'Trattoria Roma' }),
  event('family', 'Parents’ evening', day(6), '19:00-20:30'),
  event('family', 'Visit the grandparents', weekday(5), undefined, { end: weekday(6) }),
  event('work', 'Trade fair', weekday(8), undefined, { end: weekday(10), description: 'Hall 4, booth 12' }),
  event('birthdays', 'Clara’s birthday', day(3)),
  event('birthdays', 'Ben’s birthday', day(-9)),
  event('birthdays', 'Emma’s birthday', day(16)),
  event('holidays', 'Public holiday', weekday(11)),
];

const tasks: readonly Task[] = [
  { id: 'slides', title: 'Finish the slides', calendar: 'work', priority: 'high', due: day(0), progress: 60 },
  { id: 'budget', title: 'Send the budget', calendar: 'work', priority: 'high', due: day(-2), progress: 25 },
  { id: 'invoice', title: 'Check the invoice', calendar: 'work', priority: 'normal', due: day(1), progress: 0 },
  { id: 'travel', title: 'Book the train to the fair', calendar: 'work', priority: 'normal', due: day(4), progress: 0 },
  { id: 'gift', title: 'Buy a gift for Clara', calendar: 'family', priority: 'normal', due: day(2), progress: 0 },
  { id: 'insurance', title: 'Compare insurances', calendar: 'personal', priority: 'low', due: day(20), progress: 10 },
  { id: 'bike', title: 'Repair the bike', calendar: 'personal', priority: 'low', progress: 0 },
  { id: 'photos', title: 'Sort the holiday photos', calendar: 'family', priority: 'low', progress: 40 },
  { id: 'notes', title: 'Write the meeting notes', calendar: 'work', priority: 'normal', due: day(-1), progress: 100 },
  { id: 'passport', title: 'Renew the passport', calendar: 'personal', priority: 'high', due: day(-6), progress: 100 },
];
