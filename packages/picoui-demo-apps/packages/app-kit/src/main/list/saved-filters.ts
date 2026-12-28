import type { FilterValue, SavedFilters } from 'picoui';

import type { SavedFilterStore, StoredFilter } from '../api/index.js';
import type { Watch } from '../data/data-cache.js';

export { noSavedFilters, watchSavedFilters };

/** The saved filters of a list that saves none. */
const noSavedFilters: Watch<SavedFilters | undefined> = { state: () => undefined, subscribe: () => () => {} };

/**
 * A list's saved filters as picoui's table takes them, from the app's port: loaded when they are subscribed to, and
 * again after each change.
 */
function watchSavedFilters(store: SavedFilterStore, name: string): Watch<SavedFilters | undefined> {
  const { setShared } = store;
  const listeners = new Set<() => void>();
  let loading: AbortController | undefined;

  const load = async () => {
    loading?.abort();
    loading = new AbortController();

    const { signal } = loading;

    try {
      const items = await store.list(name, signal);

      if (!signal.aborted) {
        state = stateOf(items);
        listeners.forEach((listener) => listener());
      }
    } catch (error) {
      if (!signal.aborted) {
        console.error(error);
      }
    }
  };

  const then = async (change: Promise<void>) => {
    await change;
    await load();
  };

  const stateOf = (items: readonly StoredFilter[]): SavedFilters => ({
    items: items.map((filter) => ({
      id: filter.id,
      name: filter.name,
      filters: filter.filters as Record<string, FilterValue>,
      shared: filter.shared,
      removable: filter.owner === undefined,
      ...(filter.owner === undefined ? {} : { owner: filter.owner }),
    })),
    save: (title, filters, { shared }) => then(store.save(name, title, filters, shared)),
    remove: (id) => then(store.remove(name, id)),
    ...(setShared === undefined
      ? {}
      : { sharing: true, setShared: (id: string, shared: boolean) => then(setShared(name, id, shared)) }),
  });

  let state = stateOf([]);

  return {
    state: () => state,
    subscribe: (listener) => {
      listeners.add(listener);

      if (listeners.size === 1) {
        void load();
      }

      return () => {
        listeners.delete(listener);

        if (listeners.size === 0) {
          loading?.abort();
        }
      };
    },
  };
}
