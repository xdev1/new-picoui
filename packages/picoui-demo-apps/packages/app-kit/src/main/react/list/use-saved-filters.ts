import { useCallback, useEffect, useMemo, useState } from 'react';

import type { FilterValue, SavedFilters } from 'picoui/react';

import type { StoredFilter } from '../../api/index.js';
import { useKit } from '../shared/context.js';

export { useSavedFilters };

/**
 * A list's saved filters as picoui's table takes them, from the app's port (`AppRoot`'s `savedFilters`): `undefined`
 * without a port or without a name. Loaded with the list and again after each change.
 */
function useSavedFilters(name: string | undefined): SavedFilters | undefined {
  const { savedFilters: store } = useKit();
  const [items, setItems] = useState<readonly StoredFilter[]>([]);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (store === undefined || name === undefined) {
        return;
      }

      try {
        const found = await store.list(name, signal);

        if (signal?.aborted !== true) {
          setItems(found);
        }
      } catch (error) {
        if (signal?.aborted !== true) {
          console.error(error);
        }
      }
    },
    [name, store],
  );

  useEffect(() => {
    const controller = new AbortController();

    void load(controller.signal);

    return () => controller.abort();
  }, [load]);

  return useMemo(() => {
    if (store === undefined || name === undefined) {
      return undefined;
    }

    const { setShared } = store;

    const then = async (change: Promise<void>) => {
      await change;
      await load();
    };

    return {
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
    };
  }, [items, load, name, store]);
}
