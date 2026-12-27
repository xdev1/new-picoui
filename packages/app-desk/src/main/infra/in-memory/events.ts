import type { AppEvent } from '../../apps.js';
import type { EventsPort, EventWatcher } from '../../ports.js';
import type { Store } from './store.js';
import { isMember, later, mayUseApp, nameOf, newId } from './store.js';

export { eventsOf };

/** The log of the events in memory; a new one is told to the page's watchers, the only ones there are. */
function eventsOf(store: Store): EventsPort {
  const watchers = new Set<{ tenantId: string; userId: string; watcher: EventWatcher }>();

  const readable = (tenantId: string) =>
    store.events
      .filter((event) => event.tenantId === tenantId && mayUseApp(store, tenantId, event.app))
      .toSorted((first, second) => second.time.localeCompare(first.time))
      .map(({ tenantId: _, ...event }): AppEvent => event);

  return {
    publish: ({ tenantId, appId, userId, type, text, data, to }) =>
      later(() => {
        if (!mayUseApp(store, tenantId, appId)) {
          throw new Error('The event could not be published.');
        }

        const event: AppEvent = {
          id: newId(),
          app: appId,
          type,
          text,
          data,
          actor: { id: userId, name: nameOf(store, userId) ?? '' },
          time: new Date().toISOString(),
        };

        // Only members of the tenant are told.
        const recipients = to.filter((id) => isMember(store, tenantId, id));

        store.events.push({ ...event, tenantId });
        store.recipients.push(...recipients.map((id) => ({ eventId: event.id, userId: id, read: false })));

        for (const watching of watchers) {
          if (watching.tenantId === tenantId) {
            watching.watcher.published(event);

            if (recipients.includes(watching.userId)) {
              watching.watcher.addressed();
            }
          }
        }

        return event;
      }),

    watch(tenantId, userId, watcher) {
      const watching = { tenantId, userId, watcher };

      watchers.add(watching);

      return () => watchers.delete(watching);
    },

    latest: (tenantId, limit) => later(() => readable(tenantId).slice(0, limit)),

    notifications: (tenantId, userId, limit) =>
      later(() =>
        readable(tenantId)
          .flatMap((event) => {
            const recipient = store.recipients.find(
              (candidate) => candidate.eventId === event.id && candidate.userId === userId,
            );

            return recipient ? [{ event, read: recipient.read }] : [];
          })
          .slice(0, limit)
      ),

    numbers: (tenantId, userId, since) =>
      later(() => {
        const events = readable(tenantId);

        return {
          unread: events.filter((event) =>
            store.recipients.some(
              (recipient) => recipient.eventId === event.id && recipient.userId === userId && !recipient.read,
            )
          ).length,
          recent: events.filter((event) => event.time >= since).length,
        };
      }),

    markRead: (userId, eventIds) =>
      later(() => {
        for (const recipient of store.recipients) {
          if (recipient.userId === userId && eventIds.includes(recipient.eventId)) {
            recipient.read = true;
          }
        }
      }),
  };
}
