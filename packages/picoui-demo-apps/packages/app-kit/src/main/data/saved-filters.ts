import type { SavedFilterStore, StoredFilter } from '../api/index.js';

export { localSavedFilters };

/**
 * The saved filters' port in the browser (`localStorage`, `<prefix>:<list>`): the user's own ones, after `others`, the
 * shared ones of other users. Without storage (blocked, a private window) they last until the page is left.
 */
function localSavedFilters(
  prefix: string,
  others: Readonly<Record<string, readonly StoredFilter[]>> = {},
): SavedFilterStore {
  const memory = new Map<string, readonly StoredFilter[]>();
  const keyOf = (list: string) => `${prefix}:${list}`;

  const own = (list: string): readonly StoredFilter[] => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(keyOf(list)) ?? 'null');

      return Array.isArray(stored) ? stored : (memory.get(list) ?? []);
    } catch {
      return memory.get(list) ?? [];
    }
  };

  const store = (list: string, filters: readonly StoredFilter[]) => {
    memory.set(list, filters);

    try {
      localStorage.setItem(keyOf(list), JSON.stringify(filters));
    } catch {
      // Not stored: in memory only.
    }
  };

  return {
    async list(list) {
      return [...(others[list] ?? []), ...own(list)];
    },
    async save(list, name, filters, shared) {
      store(list, [
        ...own(list).filter((filter) => filter.name !== name),
        { id: crypto.randomUUID(), name, filters, shared },
      ]);
    },
    async remove(list, id) {
      store(list, own(list).filter((filter) => filter.id !== id));
    },
    async setShared(list, id, shared) {
      store(list, own(list).map((filter) => (filter.id === id ? { ...filter, shared } : filter)));
    },
  };
}
