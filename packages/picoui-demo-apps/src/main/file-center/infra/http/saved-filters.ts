import type { AppSettings } from 'app-api';

import type { SavedFilterRepository, SavedTableFilter } from '../../domain/index.js';

export { createSettingsSavedFilters };

// The key in the app's settings, and in it a list per table.
const KEY = 'savedFilters';

type Lists = Readonly<Partial<Record<string, readonly SavedTableFilter[]>>>;

/** The user's own saved filters, in what pico:apps keeps for them; nobody else sees them. */
function createSettingsSavedFilters(settings: AppSettings): SavedFilterRepository {
  const load = async (): Promise<Lists> => {
    const lists = (await settings.load())[KEY];

    return typeof lists === 'object' && lists !== null ? lists as Lists : {};
  };

  const change = async (
    table: string,
    changed: (filters: readonly SavedTableFilter[]) => readonly SavedTableFilter[],
  ): Promise<void> => {
    const lists = await load();

    await settings.save({ [KEY]: { ...lists, [table]: changed(lists[table] ?? []) } });
  };

  return {
    list: async (table) => (await load())[table] ?? [],
    save: (table, name, filters) =>
      change(table, (saved) => [
        ...saved.filter((filter) => filter.name !== name),
        { id: crypto.randomUUID(), name, filters, shared: false },
      ]),
    remove: (table, id) => change(table, (saved) => saved.filter((filter) => filter.id !== id)),
  };
}
