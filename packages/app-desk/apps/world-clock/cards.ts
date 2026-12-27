import type { DashboardCard } from '../../src/main/apps.js';
import { citiesOf } from './ports.js';
import { cityOf } from './zones.js';

export { cards };

/** The cards of the world clock on a workspace's start page. */
const cards: readonly DashboardCard[] = [
  {
    id: 'times',
    title: 'World clock',
    priority: 20,

    async load(host) {
      const cities = await (await citiesOf(host)).list();
      const now = new Date();

      return {
        kind: 'list',
        empty: 'No cities yet.',
        items: cities.map(({ timeZone, name }) => ({
          label: name || cityOf(timeZone),
          detail: new Intl.DateTimeFormat(host.locale, { timeZone, weekday: 'long' }).format(now),
          time: new Intl.DateTimeFormat(host.locale, { timeZone, timeStyle: 'short' }).format(now),
        })),
      };
    },
  },
];
