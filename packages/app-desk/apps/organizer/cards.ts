import { agendaOf, coloredEvents } from '../../../picoui-demo-apps/src/main/organizer/domain/calendar.js';
import type { DashboardCard } from '../../src/main/apps.js';
import { sourcesOf } from './ports.js';

export { cards };

/** When an event is on its day: "9:30 AM", or nothing for whole days. */
const timeOf = (start: string, locale: string) =>
  start.includes('T')
    ? new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(
      new Date(`${start.slice(0, 16)}Z`),
    )
    : '';

/** The organizer's card on a workspace's start page: the user's events of today, of all their calendars. */
const cards: readonly DashboardCard[] = [
  {
    id: 'today',
    title: 'Today',
    size: 'wide',
    priority: 70,

    async load(host) {
      const { calendar: source } = await sourcesOf(host);
      const [calendars, events] = await Promise.all([source.calendars(), source.events()]);
      const today = Temporal.Now.plainDateISO(host.timeZone).toString();
      const [{ events: todays = [] } = {}] = agendaOf(coloredEvents(events, calendars), today);

      return {
        kind: 'list',
        empty: 'No events today',
        items: todays.map(({ title, start, description }) => ({
          label: title,
          ...(description === undefined ? {} : { detail: description }),
          ...(timeOf(start, host.locale) === '' ? {} : { time: timeOf(start, host.locale) }),
        })),
      };
    },
  },
];
