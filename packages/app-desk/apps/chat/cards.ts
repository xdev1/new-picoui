import type { DashboardCard } from '../../src/main/apps.js';
import type { ChannelRecord } from './ports.js';
import { chatOf } from './ports.js';

export { cards };

/** The cards of Chat on a workspace's start page. */
const cards: readonly DashboardCard[] = [
  {
    id: 'unread',
    title: 'Unread messages',
    priority: 70,

    async load(host) {
      const chat = await chatOf(host);
      const unread = await chat.unread();
      const ids = unread.map(({ channel }) => channel);

      if (ids.length === 0) {
        return { kind: 'list', items: [], empty: 'No unread messages.' };
      }

      // The user's channels; a direct one is named by the other one in it.
      const rows = (await chat.myChannels(null)).filter(({ id }) => ids.includes(id));
      const others = rows.flatMap(({ other }) => other ?? []);
      const people = others.length > 0 ? await chat.people(others) : [];
      const names = new Map(people.map((person) => [person.user_id, person.name]));

      const nameOf = (channel: ChannelRecord) =>
        channel.kind === 'direct' ? (names.get(channel.other ?? '') ?? 'Somebody') : `# ${channel.name}`;

      return {
        kind: 'list',
        items: rows
          .map((channel) => ({
            label: nameOf(channel),
            count: unread.find((row) => row.channel === channel.id)?.unread ?? 0,
          }))
          .sort((one, other) => other.count - one.count)
          .map(({ label, count }) => ({
            label,
            detail: count === 1 ? '1 unread message' : `${count} unread messages`,
          })),
      };
    },
  },
];
