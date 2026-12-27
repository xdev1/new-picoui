import type { DashboardCard } from '../../src/main/apps.js';
import { notesOf } from './ports.js';

export { cards };

/** The cards of Notes on a workspace's start page. */
const cards: readonly DashboardCard[] = [
  {
    id: 'recent',
    title: 'Recent notes',
    priority: 60,

    async load(host) {
      const { locale, timeZone } = host;
      const notes = await (await notesOf(host)).recent(5);

      const format = new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        ...(timeZone ? { timeZone } : {}),
      });

      return {
        kind: 'list',
        empty: 'No notes yet.',
        items: notes.map((note) => ({
          label: note.title || 'Untitled',
          detail: note.author,
          time: format.format(new Date(note.updated_at)),
        })),
      };
    },
  },
  {
    id: 'numbers',
    title: 'All notes',
    priority: 20,

    async load(host) {
      const { notes, categories, deleted } = await (await notesOf(host)).counts();

      return {
        kind: 'numbers',
        items: [
          { value: String(notes), label: 'Notes' },
          { value: String(categories), label: 'Categories' },
          { value: String(deleted), label: 'In the trash' },
        ],
      };
    },
  },
];
