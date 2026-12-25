import type { RealtimeChannel } from '@supabase/supabase-js';

import type { AppEvent, AppEvents } from './apps.js';
import { client, rowsOf } from './apps.js';

export type { EventNotification };
export { agoText, appEventsOf, closeEventHub, loadEvents, loadNotifications, markRead, onEvent, onNotification };

/** An event addressed to the user, in the bell. */
type EventNotification = { event: AppEvent; read: boolean };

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

type Listener = (event: AppEvent) => void;

/** A tenant's events while the page shows it: the live ones from Supabase Realtime, and who listens. */
type Hub = {
  tenantId: string;
  channel: RealtimeChannel;
  /** The apps' listeners, each with its pattern, and the shell's (`*`). */
  listeners: Set<{ pattern: string; listener: Listener }>;
  /** Called when something was addressed to the user. */
  addressed: Set<() => void>;
  /** The events given out already: the publisher's own tab has one at once, and again from Realtime. */
  delivered: Set<string>;
};

/** One at a time: the hub of the tenant shown. */
let hub: Hub | undefined;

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

/** Whether an event has the name a subscriber asked for: `*`, `notes.*` or `notes.note-changed`. */
function matches(pattern: string, event: AppEvent): boolean {
  return pattern === '*' || pattern === `${event.app}.*` || pattern === `${event.app}.${event.type}`;
}

function deliver(to: Hub, event: AppEvent) {
  if (to.delivered.has(event.id)) {
    return;
  }

  to.delivered.add(event.id);

  for (const { pattern, listener } of to.listeners) {
    if (matches(pattern, event)) {
      try {
        listener(event);
      } catch (error) {
        reportError(error);
      }
    }
  }
}

function hubOf(tenantId: string, userId: string): Hub {
  if (hub?.tenantId === tenantId) {
    return hub;
  }

  closeEventHub();

  const created: Hub = {
    tenantId,
    listeners: new Set(),
    addressed: new Set(),
    delivered: new Set(),
    channel: client()
      .channel(`events:${tenantId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'events', filter: `tenant_id=eq.${tenantId}` },
        (change) => {
          // Read again: with the actor's name, and only what the user may read.
          void client()
            .from('events')
            .select(EVENT_COLUMNS)
            .eq('id', (change.new as { id: string }).id)
            .overrideTypes<EventRow[]>()
            .then(({ data }) => {
              const [row] = data ?? [];

              if (row && hub === created) {
                deliver(created, eventOf(row));
              }
            });
        },
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'event_recipients', filter: `user_id=eq.${userId}` },
        () => {
          for (const listener of created.addressed) {
            listener();
          }
        },
      )
      .subscribe(),
  };

  hub = created;

  return created;
}

/** Ends the live events, when the user leaves the tenant. */
function closeEventHub() {
  if (hub) {
    void client().removeChannel(hub.channel);
    hub = undefined;
  }
}

/** An app's side of a tenant's events (its `host.events`). */
function appEventsOf(tenantId: string, userId: string, appId: string): AppEvents {
  return {
    async publish(type, { text, data = {}, to = [] }) {
      const [row] = rowsOf(
        await client()
          .from('events')
          .insert({ tenant_id: tenantId, app_id: appId, type, text, data })
          .select(EVENT_COLUMNS)
          .overrideTypes<EventRow[]>(),
      );

      if (!row) {
        throw new Error('The event could not be published.');
      }

      // Nobody is told of what they did themselves.
      const recipients = [...new Set(to)].filter((id) => id !== userId);

      if (recipients.length > 0) {
        // Without the rows back: only who an event is addressed to reads its recipients.
        const { error } = await client()
          .from('event_recipients')
          .insert(recipients.map((user_id) => ({ event_id: row.id, user_id })));

        if (error) {
          throw new Error(error.message);
        }
      }

      // At once in this tab, also where Realtime is slow or not there.
      deliver(hubOf(tenantId, userId), eventOf(row));
    },

    subscribe(pattern, listener) {
      return onEvent(tenantId, userId, pattern, listener);
    },
  };
}

/** Listens to a tenant's events of a name; returns the function that ends it. */
function onEvent(tenantId: string, userId: string, pattern: string, listener: Listener): () => void {
  const entry = { pattern, listener };
  const { listeners } = hubOf(tenantId, userId);

  listeners.add(entry);

  return () => listeners.delete(entry);
}

/** Listens for events addressed to the user in a tenant; returns the function that ends it. */
function onNotification(tenantId: string, userId: string, listener: () => void): () => void {
  const { addressed } = hubOf(tenantId, userId);

  addressed.add(listener);

  return () => addressed.delete(listener);
}

/** A tenant's latest events, the newest first: those of the apps the user may use. */
async function loadEvents(tenantId: string, limit: number): Promise<AppEvent[]> {
  const rows = rowsOf(
    await client()
      .from('events')
      .select(EVENT_COLUMNS)
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })
      .limit(limit)
      .overrideTypes<EventRow[]>(),
  );

  return rows.map(eventOf);
}

/** What was addressed to the user in a tenant, the newest first. */
async function loadNotifications(tenantId: string, userId: string, limit: number): Promise<EventNotification[]> {
  const rows = rowsOf(
    await client()
      .from('event_recipients')
      .select(`read_at, event:events!inner (tenant_id, ${EVENT_COLUMNS})`)
      .eq('user_id', userId)
      .eq('event.tenant_id', tenantId)
      .order('created_at', { ascending: false })
      .limit(limit)
      .overrideTypes<{ read_at: string | null; event: EventRow }[]>(),
  );

  return rows.map(({ read_at, event }) => ({ event: eventOf(event), read: read_at !== null }));
}

async function markRead(userId: string, eventIds: readonly string[]): Promise<void> {
  if (eventIds.length > 0) {
    rowsOf(
      await client()
        .from('event_recipients')
        .update({ read_at: new Date().toISOString() })
        .eq('user_id', userId)
        .in('event_id', eventIds)
        .select('event_id'),
    );
  }
}

/** How long ago a time was, in words ("2 hours ago"). */
function agoText(time: string, locale: string): string {
  const seconds = (new Date(time).getTime() - Date.now()) / 1000;
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

  const steps = [
    { unit: 'minute', size: 60 },
    { unit: 'hour', size: 3600 },
    { unit: 'day', size: 86_400 },
    { unit: 'month', size: 2_592_000 },
    { unit: 'year', size: 31_536_000 },
  ] as const;

  const step = steps.findLast(({ size }) => Math.abs(seconds) >= size);

  return step ? format.format(Math.round(seconds / step.size), step.unit) : format.format(0, 'minute');
}
