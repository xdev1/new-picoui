import type { SupabaseClient } from '@supabase/supabase-js';

import type { AppEvent } from '../../apps.js';
import type { EventsPort } from '../../ports.js';
import { rowsOf, voidOf } from './client.js';

export { eventsOf };

/** A row of the table `events`, with its actor's profile. */
type EventRow = {
  id: string;
  app_id: string;
  type: string;
  text: string;
  data: Readonly<Record<string, unknown>>;
  created_at: string;
  actor: { user_id: string; name: string } | null;
};

// The actor's profile by its column: the recipients are a second way from an event to profiles.
const EVENT_COLUMNS = 'id, app_id, type, text, data, created_at, actor:profiles!actor (user_id, name)';

function eventOf(row: EventRow): AppEvent {
  return {
    id: row.id,
    app: row.app_id,
    type: row.type,
    text: row.text,
    data: row.data,
    actor: row.actor ? { id: row.actor.user_id, name: row.actor.name } : null,
    time: row.created_at,
  };
}

/** The tables `events` and `event_recipients`; the new rows live by Supabase Realtime. */
function eventsOf(client: SupabaseClient): EventsPort {
  return {
    async publish({ tenantId, appId, type, text, data, to }) {
      const [row] = rowsOf(
        await client
          .from('events')
          .insert({ tenant_id: tenantId, app_id: appId, type, text, data })
          .select(EVENT_COLUMNS)
          .overrideTypes<EventRow[]>(),
      );

      if (!row) {
        throw new Error('The event could not be published.');
      }

      if (to.length > 0) {
        // Without the rows back: only who an event is addressed to reads its recipients.
        voidOf(await client.from('event_recipients').insert(to.map((user_id) => ({ event_id: row.id, user_id }))));
      }

      return eventOf(row);
    },

    watch(tenantId, userId, watcher) {
      let watching = true;

      const channel = client
        .channel(`events:${tenantId}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'events', filter: `tenant_id=eq.${tenantId}` },
          (change) => {
            // Read again: with the actor's name, and only what the user may read.
            void client
              .from('events')
              .select(EVENT_COLUMNS)
              .eq('id', (change.new as { id: string }).id)
              .overrideTypes<EventRow[]>()
              .then(({ data }) => {
                const [row] = data ?? [];

                if (row && watching) {
                  watcher.published(eventOf(row));
                }
              });
          },
        )
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'event_recipients', filter: `user_id=eq.${userId}` },
          () => watcher.addressed(),
        )
        .subscribe();

      return () => {
        watching = false;
        void client.removeChannel(channel);
      };
    },

    async latest(tenantId, limit) {
      const rows = rowsOf(
        await client
          .from('events')
          .select(EVENT_COLUMNS)
          .eq('tenant_id', tenantId)
          .order('created_at', { ascending: false })
          .limit(limit)
          .overrideTypes<EventRow[]>(),
      );

      return rows.map(eventOf);
    },

    async notifications(tenantId, userId, limit) {
      const rows = rowsOf(
        await client
          .from('event_recipients')
          .select(`read_at, event:events!inner (tenant_id, ${EVENT_COLUMNS})`)
          .eq('user_id', userId)
          .eq('event.tenant_id', tenantId)
          .order('created_at', { ascending: false })
          .limit(limit)
          .overrideTypes<{ read_at: string | null; event: EventRow }[]>(),
      );

      return rows.map(({ read_at, event }) => ({ event: eventOf(event), read: read_at !== null }));
    },

    // Counted by the database, no rows back.
    async numbers(tenantId, userId, since) {
      const [unread, recent] = await Promise.all([
        client
          .from('event_recipients')
          .select('event:events!inner (tenant_id)', { count: 'exact', head: true })
          .eq('user_id', userId)
          .is('read_at', null)
          .eq('event.tenant_id', tenantId),
        client
          .from('events')
          .select('id', { count: 'exact', head: true })
          .eq('tenant_id', tenantId)
          .gte('created_at', since),
      ]);

      voidOf(unread);
      voidOf(recent);

      return { unread: unread.count ?? 0, recent: recent.count ?? 0 };
    },

    async markRead(userId, eventIds) {
      if (eventIds.length > 0) {
        rowsOf(
          await client
            .from('event_recipients')
            .update({ read_at: new Date().toISOString() })
            .eq('user_id', userId)
            .in('event_id', eventIds)
            .select('event_id'),
        );
      }
    },
  };
}
