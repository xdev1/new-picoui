export type { SavedFilterStore, StoredFilter };

/** A saved filter as the app stores it; `owner`: another user's (shared with everyone), not removable here. */
type StoredFilter = {
  id: string;
  name: string;
  filters: Readonly<Record<string, unknown>>;
  shared: boolean;
  owner?: string;
};

/** The app's store of the tables' saved filters, by the table's name. */
type SavedFilterStore = {
  list: (table: string, signal?: AbortSignal) => Promise<readonly StoredFilter[]>;
  save: (table: string, name: string, filters: Readonly<Record<string, unknown>>, shared: boolean) => Promise<void>;
  remove: (table: string, id: string) => Promise<void>;
  /** Left out: the filters are only the user's own, nothing is shared. */
  setShared?: (table: string, id: string, shared: boolean) => Promise<void>;
};
