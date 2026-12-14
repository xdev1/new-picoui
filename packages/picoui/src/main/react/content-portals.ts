import type { ReactNode } from 'react';

export type { ContentPortals, PortalEntry, PortalGroup };
export { createContentPortals };

// React content in a place of an element that takes DOM nodes (a dialog, a toast): the element gets an empty
// container, a node of its own, and the `AppRoot` renders the content into it through a portal. So the content is
// in the app's React tree (its context, its state), wherever the element puts the container.

type PortalEntry = { id: number; container: HTMLElement; node: ReactNode };

// The places of one dialog or toast, by name.
type PortalGroup = {
  // The container of a place, with this content; the same container for the same place, so the element leaves a
  // place it has already alone.
  place(name: string, node: ReactNode): HTMLElement;
  // Only these places stay.
  keep(names: ReadonlySet<string>): void;
  // The dialog or toast is over: its content goes once its containers are out of the document (a dialog that closes
  // still shows it).
  release(): void;
};

type ContentPortals = {
  group(tag: 'div' | 'span'): PortalGroup;
  subscribe(listener: () => void): () => void;
  snapshot(): readonly PortalEntry[];
  clear(): void;
};

type Slot = { entry: PortalEntry; shown: boolean; group: { released: boolean } };

// How often the containers are looked at (ms): one that was in the document and is no longer, or whose dialog or
// toast is over, loses its content. Only while there is content.
const SWEEP_INTERVAL = 500;

function createContentPortals(): ContentPortals {
  // Replaced, never changed: `useSyncExternalStore` compares the snapshots by identity.
  let entries: readonly PortalEntry[] = [];
  let slots: Slot[] = [];
  let ids = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  const listeners = new Set<() => void>();

  const publish = (): void => {
    entries = slots.map((slot) => slot.entry);

    if (slots.length === 0 && timer !== undefined) {
      clearInterval(timer);
      timer = undefined;
    } else if (slots.length > 0 && timer === undefined) {
      timer = setInterval(sweep, SWEEP_INTERVAL);
    }

    for (const listener of listeners) {
      listener();
    }
  };

  const sweep = (): void => {
    const count = slots.length;

    slots = slots.filter((slot) => {
      if (slot.entry.container.isConnected) {
        slot.shown = true;

        return true;
      }

      return !slot.shown && !slot.group.released;
    });

    if (slots.length !== count) {
      publish();
    }
  };

  return {
    group(tag) {
      const state = { released: false };
      const own = new Map<string, Slot>();

      return {
        place(name, node) {
          let slot = own.get(name);

          if (slot === undefined || !slots.includes(slot)) {
            const container = document.createElement(tag);

            // No box of its own: the content is laid out as the place's.
            container.style.display = 'contents';
            slot = { entry: { id: ++ids, container, node }, shown: false, group: state };
            own.set(name, slot);
            slots = [...slots, slot];
          } else {
            slot.entry = { ...slot.entry, node };
          }

          publish();

          return slot.entry.container;
        },
        keep(names) {
          const gone = [...own].filter(([name]) => !names.has(name));

          if (gone.length > 0) {
            gone.forEach(([name]) => own.delete(name));
            slots = slots.filter((slot) => !gone.some(([, each]) => each === slot));
            publish();
          }
        },
        release() {
          state.released = true;
          sweep();
        },
      };
    },
    subscribe(listener) {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
    snapshot: () => entries,
    clear() {
      if (slots.length > 0) {
        slots = [];
        publish();
      }
    },
  };
}
