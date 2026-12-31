import { useMemo, useState } from 'react';

import type { SavedFilter, SavedFilters } from 'picoui';

export { useSavedFilters };

/**
 * The user's saved filters of a table, kept in this browser (`localStorage`) under a key of the app's:
 * `<EntityTable savedFilters={useSavedFilters('my-app:meetings')} … />`. A name saved again replaces its filter.
 */
function useSavedFilters(key: string): SavedFilters {
  const [version, setVersion] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: another version, other filters.
  return useMemo(() => {
    const change = (next: (items: readonly SavedFilter[]) => readonly SavedFilter[]) => {
      // Read again: another tab may have saved one meanwhile.
      localStorage.setItem(key, JSON.stringify(next(read(key))));
      setVersion((count) => count + 1);
    };

    return {
      items: read(key),
      save: (name, filters) =>
        change((items) => [...items.filter((each) => each.name !== name), { id: name, name, filters }]),
      remove: (id) => change((items) => items.filter((each) => each.id !== id)),
    };
  }, [key, version]);
}

function read(key: string): readonly SavedFilter[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');

    return Array.isArray(stored) ? stored : [];
  } catch {
    // No storage (a server, a browser that blocks it), or not ours.
    return [];
  }
}
