import type { DashboardCard } from '../../src/main/apps.js';
import type { ChannelRecord, ChatPort } from './ports.js';
import { chatOf } from './ports.js';

export { cards };

/** The names of some of the user's channels, by their ids; a direct one is named by the others in it. */
async function namesOf(chat: ChatPort, ids: readonly string[]): Promise<Map<string, string>> {
  if (ids.length === 0) {
    return new Map();
  }

  const rows = (await chat.myChannels(null)).filter(({ id }) => ids.includes(id));
  const others = rows.flatMap((row) => row.others ?? []);
  const people = others.length > 0 ? await chat.people(others) : [];
  const names = new Map(people.map((person) => [person.user_id, person.name]));

  const nameOf = (channel: ChannelRecord) =>
    channel.kind === 'direct'
      ? ((channel.others ?? []).map((other) => names.get(other) ?? 'Somebody').join(', ') || 'Somebody')
      : `# ${channel.name}`;

  return new Map(rows.map((channel) => [channel.id, nameOf(channel)]));
}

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

      const names = await namesOf(chat, ids);

      return {
        kind: 'list',
        items: unread
          .map(({ channel, unread: count }) => ({ label: names.get(channel) ?? 'Somebody', count }))
          .sort((one, other) => other.count - one.count)
          .map(({ label, count }) => ({
            label,
            detail: count === 1 ? '1 unread message' : `${count} unread messages`,
          })),
      };
    },
  },
];
