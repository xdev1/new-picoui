import type { SupabaseClient } from '@supabase/supabase-js';

import type { ChannelRecord, ChatPort, FoundMessage, Message, PersonRecord, ThreadRecord } from '../ports.js';

export { chatOf };

const MESSAGE_COLUMNS = 'id, channel, parent, author, body, created_at, edited_at, deleted_at';

/** The rows of an answer of the database; a failed one throws. */
function rowsOf<Row>(answer: { data: Row | null; error: { message: string } | null }): Row {
  if (answer.error || answer.data === null) {
    throw new Error(answer.error?.message ?? 'No answer.');
  }

  return answer.data;
}

/** A page of a function that gives each row the number of all rows (`total`). */
function pageOf<Row>(answer: { data: unknown; error: { message: string } | null }): { rows: Row[]; total: number } {
  const rows = rowsOf(answer) as (Row & { total?: number })[];

  return { rows, total: Number(rows[0]?.total ?? 0) };
}

/**
 * The tables `chat_channels`, `chat_members` and `chat_messages` and the database's functions (`chat_…`); live by
 * the broadcasts the database sends on private topics of Supabase Realtime.
 */
function chatOf(client: SupabaseClient, tenant: string, me: string): ChatPort {
  const messages = () => client.from('chat_messages');
  const members = () => client.from('chat_members');

  return {
    async myChannels(also) {
      return rowsOf(await client.rpc('chat_my_channels', { tenant, also })) as ChannelRecord[];
    },

    async unread() {
      const rows = rowsOf(await client.rpc('chat_unread', { tenant })) as { channel: string; unread: number }[];

      return rows.map(({ channel, unread }) => ({ channel, unread: Number(unread) }));
    },

    async unreadMentions() {
      const rows = rowsOf(await client.rpc('chat_unread_mentions', { tenant })) as { channel: string }[];

      return rows.map(({ channel }) => channel);
    },

    async findChannels({ search, sort, descending, skip, take }) {
      return pageOf(await client.rpc('chat_find_channels', { tenant, query: search, sort, descending, skip, take }));
    },

    async createChannel(channel) {
      return rowsOf(await client.rpc('chat_create_channel', { tenant, ...channel })) as string;
    },

    async openDirect(others) {
      return rowsOf(await client.rpc('chat_open_direct', { tenant, others })) as string;
    },

    async renameChannel(id, names) {
      const { error } = await client.from('chat_channels').update(names).eq('id', id);

      if (error) {
        // 23505: Postgres' unique violation.
        throw new Error(error.code === '23505' ? 'A channel of this name exists already.' : error.message);
      }
    },

    async deleteChannel(id) {
      rowsOf(await client.from('chat_channels').delete().eq('id', id).select('id'));
    },

    async join(id) {
      rowsOf(await members().insert({ channel: id, tenant_id: tenant }).select('channel'));
    },

    async leave(id) {
      rowsOf(await members().delete().eq('channel', id).eq('user_id', me).select('channel'));
    },

    async addMembers(id, users) {
      const { error } = await members().insert(users.map((user_id) => ({ channel: id, tenant_id: tenant, user_id })));

      if (error) {
        throw new Error(error.message);
      }
    },

    async setFavorite(id, favorite) {
      const { error } = await client.rpc('chat_set_favorite', { channel: id, favorite });

      if (error) {
        throw new Error(error.message);
      }
    },

    async markRead(id) {
      const { error } = await client.rpc('chat_mark_read', { channel: id });

      if (error) {
        throw new Error(error.message);
      }
    },

    async readUntilOf(channel, user) {
      const { data } = await members().select('last_read_at').eq('channel', channel).eq('user_id', user).maybeSingle();

      return (data?.last_read_at as string | undefined) ?? null;
    },

    async people(ids) {
      return rowsOf(await client.rpc('chat_people', { tenant, ids })) as PersonRecord[];
    },

    async findMembers({ search, channel, inChannel, withMe, sort, descending, skip, take }) {
      return pageOf(
        await client.rpc('chat_find_members', {
          tenant,
          query: search,
          channel: channel ?? null,
          in_channel: inChannel ?? null,
          with_me: withMe ?? false,
          sort,
          descending: descending ?? false,
          skip,
          take,
        }),
      );
    },

    async beat(here) {
      const { error } = await client.rpc('chat_beat', { tenant, here });

      if (error) {
        throw new Error(error.message);
      }
    },

    async messages(channel, { before, take }) {
      let query = messages()
        .select(MESSAGE_COLUMNS)
        .eq('channel', channel)
        .is('parent', null)
        .order('created_at', { ascending: false })
        .limit(take);

      if (before !== undefined) {
        query = query.lt('created_at', before);
      }

      return rowsOf(await query) as Message[];
    },

    async replies(parent) {
      return rowsOf(
        await messages().select(MESSAGE_COLUMNS).eq('parent', parent).is('deleted_at', null).order('created_at').limit(
          1000,
        ),
      ) as Message[];
    },

    async threadSummaries(parents) {
      const rows = rowsOf(await client.rpc('chat_thread_summaries', { parents })) as {
        parent: string;
        replies: number;
        last_at: string;
      }[];

      return rows.map((row) => ({ ...row, replies: Number(row.replies) }));
    },

    async myThreads({ skip, take }) {
      const rows = rowsOf(await client.rpc('chat_my_threads', { tenant, skip, take })) as ThreadRecord[];

      return rows.map((row) => ({ ...row, replies: Number(row.replies) }));
    },

    async search({ terms, authors, channels, after, before }, { skip, take }) {
      // A text as a pattern that has it anywhere: its own `%`, `_` and `\` stand for themselves.
      const has = (text: string) => `%${text.replaceAll(/[\\%_]/g, '\\$&')}%`;

      return rowsOf(
        await client.rpc('chat_search', {
          tenant,
          terms: terms.map(has),
          authors: authors.map(has),
          channels,
          after: after ?? null,
          before: before ?? null,
          skip,
          take,
        }),
      ) as FoundMessage[];
    },

    async message(id) {
      const { data, error } = await messages().select(MESSAGE_COLUMNS).eq('id', id).maybeSingle();

      if (error) {
        throw new Error(error.message);
      }

      return data as Message | null;
    },

    async send(channel, body, parent) {
      return rowsOf(
        await messages()
          .insert({ tenant_id: tenant, channel, body, ...(parent === undefined ? {} : { parent }) })
          .select(MESSAGE_COLUMNS)
          .single(),
      ) as Message;
    },

    async editMessage(id, body) {
      return rowsOf(await messages().update({ body }).eq('id', id).select(MESSAGE_COLUMNS).single()) as Message;
    },

    async deleteMessage(id) {
      return rowsOf(
        await messages()
          .update({ deleted_at: new Date().toISOString() })
          .eq('id', id)
          .select(MESSAGE_COLUMNS)
          .single(),
      ) as Message;
    },

    // A topic per channel, for who may read it.
    watchChannel(id, watcher) {
      const topic = client
        .channel(`chat:${id}`, { config: { private: true } })
        .on('broadcast', { event: 'message-new' }, ({ payload }) => watcher.onMessage(payload as Message))
        .on('broadcast', { event: 'message-changed' }, ({ payload }) => watcher.onMessageChanged(payload as Message))
        .on('broadcast', { event: 'channel-changed' }, () => watcher.onChannelChanged())
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            watcher.onListening();
          }
        });

      return () => void client.removeChannel(topic);
    },

    // The user's own topic, of every tenant: only this one's counts.
    watchMemberships(listener) {
      const topic = client
        .channel(`chat-user:${me}`, { config: { private: true } })
        .on('broadcast', { event: 'membership' }, ({ payload }) => {
          if ((payload as { tenant?: string }).tenant === tenant) {
            listener();
          }
        })
        .subscribe();

      return () => void client.removeChannel(topic);
    },
  };
}
