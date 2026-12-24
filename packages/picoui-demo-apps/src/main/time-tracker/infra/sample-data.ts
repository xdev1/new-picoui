import type { Project, TimeEntry } from '../domain/time.js';
import { dayAfter, daysFrom, mondayOf } from '../domain/time.js';

export { entries, projects };

// The app's made-up data, around today. In place of a server until the app tracks and saves.

const today = Temporal.Now.plainDateISO().toString();

// The colors in this order: neighbors in a chart differ also for color-blind people, in both color schemes.
const projects: readonly Project[] = [
  {
    id: 'website',
    name: 'Website relaunch',
    client: 'Example Ltd.',
    color: 'light-dark(#257de0, #338ced)',
    status: 'active',
    rate: 95,
    budget: 160,
    tracked: 118,
  },
  {
    id: 'fair',
    name: 'Trade fair',
    client: 'Rossi Trade Fairs',
    color: 'light-dark(#f47230, #e76624)',
    status: 'active',
    rate: 80,
    budget: 40,
    tracked: 37.5,
  },
  {
    id: 'app',
    name: 'Mobile app',
    client: 'Lind Consulting',
    color: 'light-dark(#00b894, #00a888)',
    status: 'active',
    rate: 105,
    budget: 240,
    tracked: 86,
  },
  {
    id: 'support',
    name: 'Support',
    client: 'Schmidt Printing',
    color: 'light-dark(#f2a600, #d28e05)',
    status: 'active',
    rate: 70,
    budget: 20,
    tracked: 23,
  },
  {
    id: 'internal',
    name: 'Internal',
    color: 'light-dark(#ee7fac, #e24d8b)',
    status: 'active',
    rate: 0,
    tracked: 64,
  },
  {
    id: 'brand',
    name: 'Brand book',
    client: 'Example Ltd.',
    color: 'light-dark(#008a17, #0aac23)',
    status: 'paused',
    rate: 90,
    budget: 60,
    tracked: 22,
  },
  {
    id: 'shop',
    name: 'Online shop',
    client: 'Schmidt Printing',
    color: 'light-dark(#6a4ce2, #9887ef)',
    status: 'done',
    rate: 85,
    budget: 120,
    tracked: 114,
  },
];

/** An entry of a day: its project, its text, its time on the clock (`09:00-10:30`), its tag. */
type Plan = readonly [project: string, text: string, time: string, tag?: string];

const minutesOf = (clock: string) => {
  const [hours = 0, minutes = 0] = clock.split(':').map(Number);

  return hours * 60 + minutes;
};

const entriesOf = (day: string, plans: readonly Plan[]): readonly TimeEntry[] =>
  plans.map(([project, text, time, tag], index) => {
    const [from = '', to = ''] = time.split('-');

    return {
      id: `${day}-${index}`,
      project,
      text,
      day,
      from: minutesOf(from),
      to: minutesOf(to),
      billable: project !== 'internal',
      ...(tag === undefined ? {} : { tag }),
    };
  });

// A week's working days, from Monday on; the weeks before today repeat it, every second one a bit different.
const week: readonly (readonly Plan[])[] = [
  [
    ['internal', 'Weekly planning', '08:45-09:30', 'Meeting'],
    ['website', 'Start page: layout', '09:30-12:15', 'Design'],
    ['website', 'Start page: navigation', '13:00-15:30', 'Development'],
    ['support', 'Printer templates', '15:30-16:45'],
  ],
  [
    ['app', 'Sign-in screen', '09:00-12:00', 'Development'],
    ['fair', 'Call about the booth', '13:00-13:45', 'Meeting'],
    ['app', 'Sign-in screen: tests', '13:45-17:15', 'Development'],
  ],
  [
    ['website', 'Review with the client', '09:00-10:30', 'Meeting'],
    ['website', 'Changes after the review', '10:30-12:30', 'Design'],
    ['app', 'Offline mode', '13:15-16:30', 'Development'],
  ],
  [
    ['fair', 'Flyer and posters', '08:30-12:00', 'Design'],
    ['website', 'Contact form', '12:45-16:00', 'Development'],
    ['internal', 'Interview', '16:00-17:00', 'Meeting'],
  ],
  [
    ['app', 'Offline mode', '09:00-12:30', 'Development'],
    ['support', 'Questions of the week', '13:15-14:30'],
    ['internal', 'Invoices', '14:30-15:45'],
  ],
];

const pastDays = daysFrom(dayAfter(mondayOf(today), -21), 28).filter((day) => day < today);

const entries: readonly TimeEntry[] = [
  ...pastDays.flatMap((day, index) => {
    const plans = week[index % 7] ?? [];

    return entriesOf(day, Math.floor(index / 7) % 2 === 0 ? plans.slice(0, 3) : plans);
  }),
  ...entriesOf(today, [
    ['internal', 'Mails and planning', '08:30-09:00'],
    ['website', 'Review with the client', '09:00-10:30', 'Meeting'],
    ['website', 'Changes after the review', '10:30-12:15', 'Design'],
    ['fair', 'Hotel and train', '12:45-13:15'],
  ]),
];
