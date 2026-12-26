import type { AppEvent, AppEvents } from './apps.js';
import { backend } from './backend.js';

export type { EventNotification };
export { agoText, appEventsOf, closeEventHub, onEvent, onNotification };

/** An event addressed to the user, in the bell. */
type EventNotification = { event: AppEvent; read: boolean };

type Listener = (event: AppEvent) => void;

/** A tenant's events while the page shows it: the live ones from the backend, and who listens. */
type Hub = {
  tenantId: string;
  /** Ends the backend's telling. */
  stop: () => void;
  /** The apps' listeners, each with its pattern, and the shell's (`*`). */
  listeners: Set<{ pattern: string; listener: Listener }>;
  /** Called when something was addressed to the user. */
  addressed: Set<() => void>;
  /** The events given out already: the publisher's own tab has one at once, and again from the backend. */
  delivered: Set<string>;
};

/** One at a time: the hub of the tenant shown. */
let hub: Hub | undefined;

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
    stop: backend().events.watch(tenantId, userId, {
      published: (event) => {
        if (hub === created) {
          deliver(created, event);
        }
      },
      addressed: () => {
        for (const listener of created.addressed) {
          listener();
        }
      },
    }),
  };

  hub = created;

  return created;
}

/** Ends the live events, when the user leaves the tenant. */
function closeEventHub() {
  if (hub) {
    hub.stop();
    hub = undefined;
  }
}

/** An app's side of a tenant's events (its `host.events`). */
function appEventsOf(tenantId: string, userId: string, appId: string): AppEvents {
  return {
    async publish(type, { text, data = {}, to = [] }) {
      // Nobody is told of what they did themselves.
      const recipients = [...new Set(to)].filter((id) => id !== userId);
      const event = await backend().events.publish({ tenantId, appId, userId, type, text, data, to: recipients });

      // At once in this tab, also where the backend's own telling is slow or not there.
      deliver(hubOf(tenantId, userId), event);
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
