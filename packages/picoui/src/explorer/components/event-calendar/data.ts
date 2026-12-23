import type { CalendarEvent } from '../../../main/index.js';

export { colors, dayFrom, teamEvents };

// The colors of the made-up team's events, readable on a light and on a dark page.
const colors = {
  green: 'light-dark(#2b8a3e, #69db7c)',
  orange: 'light-dark(#d9480f, #ffa94d)',
  violet: 'light-dark(#6741d9, #b197fc)',
  red: 'light-dark(#c92a2a, #ff8787)',
} as const;

/** The day so many days after this week's Monday, so the examples always have events. */
function dayFrom(days: number): string {
  const today = Temporal.Now.plainDateISO();

  return today.add({ days: 1 - today.dayOfWeek + days }).toString();
}

/** The events of a made-up team around this week. */
const teamEvents: readonly CalendarEvent[] = [
  {
    id: 'standup-1',
    title: 'Stand-up',
    start: `${dayFrom(0)}T09:00`,
    end: `${dayFrom(0)}T09:30`,
  },
  {
    id: 'planning',
    title: 'Planning',
    start: `${dayFrom(0)}T10:00`,
    end: `${dayFrom(0)}T12:00`,
    description: 'Room Berlin',
    color: colors.violet,
  },
  {
    id: 'interview',
    title: 'Interview: designer',
    start: `${dayFrom(0)}T11:00`,
    end: `${dayFrom(0)}T12:30`,
    description: 'Video call',
    color: colors.orange,
  },
  {
    id: 'fair',
    title: 'Trade fair',
    start: dayFrom(1),
    end: dayFrom(3),
    description: 'Hall 4, booth 12',
    color: colors.green,
  },
  {
    id: 'standup-2',
    title: 'Stand-up',
    start: `${dayFrom(1)}T09:00`,
    end: `${dayFrom(1)}T09:30`,
  },
  {
    id: 'review',
    title: 'Design review',
    start: `${dayFrom(2)}T13:00`,
    end: `${dayFrom(2)}T14:30`,
    description: 'Room Lisbon',
    color: colors.violet,
  },
  {
    id: 'board',
    title: 'Board meeting',
    start: `${dayFrom(2)}T14:00`,
    end: `${dayFrom(2)}T16:00`,
    description: 'Its time is fixed',
    color: colors.red,
    fixed: true,
  },
  {
    id: 'lunch',
    title: 'Team lunch',
    start: `${dayFrom(3)}T12:00`,
    end: `${dayFrom(3)}T13:00`,
    color: colors.orange,
  },
  {
    id: 'demo',
    title: 'Customer demo',
    start: `${dayFrom(3)}T15:00`,
    end: `${dayFrom(3)}T16:00`,
    description: 'Acme Inc.',
    color: colors.green,
  },
  {
    id: 'one-on-one',
    title: 'One-on-one',
    start: `${dayFrom(4)}T10:00`,
    end: `${dayFrom(4)}T10:30`,
  },
  {
    id: 'retro',
    title: 'Retrospective',
    start: `${dayFrom(4)}T14:00`,
    end: `${dayFrom(4)}T15:30`,
    description: 'Room Berlin',
    color: colors.violet,
  },
  {
    id: 'vacation',
    title: 'Vacation: Mia',
    start: dayFrom(7),
    end: dayFrom(16),
    color: colors.orange,
  },
  {
    id: 'training',
    title: 'Security training',
    start: `${dayFrom(8)}T09:00`,
    end: `${dayFrom(8)}T17:00`,
    color: colors.red,
  },
  {
    id: 'release',
    title: 'Release',
    start: dayFrom(-4),
    color: colors.green,
  },
  {
    id: 'kickoff',
    title: 'Kick-off',
    start: `${dayFrom(-6)}T10:00`,
    end: `${dayFrom(-6)}T11:30`,
    color: colors.violet,
  },
];
