import type { DashboardCard } from '../../src/main/apps.js';

export { cards };

/** Made-up appointments, like all of the organizer's data. */
const agenda = [
  { time: '09:30', title: 'Stand-up', place: 'Room 2' },
  { time: '11:00', title: 'Offer review', place: 'Online' },
  { time: '14:30', title: 'Customer call', place: 'Phone' },
] as const;

/** The organizer's card on a workspace's start page: content of its own, an element. */
const cards: readonly DashboardCard[] = [
  {
    id: 'today',
    title: 'Today',
    priority: 70,

    load() {
      const list = document.createElement('div');

      list.style.cssText =
        'display: grid; grid-template-columns: auto 1fr auto; gap: 0.5rem 1rem; align-items: baseline;';

      for (const { time, title, place } of agenda) {
        const cells = [time, title, place].map((text) =>
          Object.assign(document.createElement('span'), { textContent: text })
        );

        cells[0]!.style.cssText = 'font-variant-numeric: tabular-nums; font-weight: 600;';
        cells[2]!.style.cssText = 'font-size: 0.8125rem; opacity: 0.65;';
        list.append(...cells);
      }

      return { kind: 'element', element: list };
    },
  },
];
