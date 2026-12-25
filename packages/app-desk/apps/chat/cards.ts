import type { DashboardCard } from '../../src/main/apps.js';

export { cards };

/** A channel of the user's, as `chat_my_channels()` gives it. */
type Row = { id: string; kind: string; name: string; other: string | null };

/** The cards of Chat on a workspace's start page. */
const cards: readonly DashboardCard[] = [
  {
    id: 'unread',
    title: 'Unread messages',
    priority: 70,

    async load({ supabase, tenant }) {
      const answer = await supabase.rpc('chat_unread', { tenant: tenant.id });

      if (answer.error) {
        throw new Error(answer.error.message);
      }

      const unread = answer.data as readonly { channel: string; unread: number }[];
      const ids = unread.map(({ channel }) => channel);

      if (ids.length === 0) {
        return { kind: 'list', items: [], empty: 'No unread messages.' };
      }

      // The user's channels; a direct one is named by the other one in it.
      const channels = await supabase.rpc('chat_my_channels', { tenant: tenant.id });

      if (channels.error) {
        throw new Error(channels.error.message);
      }

      const rows = (channels.data as readonly Row[]).filter(({ id }) => ids.includes(id));
      const others = rows.flatMap(({ other }) => other ?? []);

      const people = others.length > 0
        ? await supabase.rpc('chat_people', { tenant: tenant.id, ids: others })
        : { data: [], error: null };

      if (people.error) {
        throw new Error(people.error.message);
      }

      const names = new Map(
        (people.data as readonly { user_id: string; name: string }[]).map((p) => [p.user_id, p.name]),
      );

      const nameOf = (channel: Row) =>
        channel.kind === 'direct' ? (names.get(channel.other ?? '') ?? 'Somebody') : `# ${channel.name}`;

      return {
        kind: 'list',
        items: rows
          .map((channel) => ({
            label: nameOf(channel),
            count: Number(unread.find((row) => row.channel === channel.id)?.unread ?? 0),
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
