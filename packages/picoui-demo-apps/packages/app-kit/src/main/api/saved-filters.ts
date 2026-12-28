export type { SavedFilterStore, StoredFilter };

/** A saved filter of a list as its store keeps it. */
type StoredFilter = {
  readonly id: string;
  readonly name: string;
  /** The filters' values by column, as the table has them. */
  readonly filters: Readonly<Record<string, unknown>>;
  readonly shared: boolean;
  /** Who shared it, when it is another user's: that one cannot be removed. */
  readonly owner?: string;
};

/**
 * Where the lists' saved filters are kept, by the list's name (its module): a port like the data's. `setShared` left
 * out: nothing is shared.
 */
type SavedFilterStore = {
  list(list: string, signal?: AbortSignal): Promise<readonly StoredFilter[]>;
  save(list: string, name: string, filters: StoredFilter['filters'], shared: boolean): Promise<void>;
  remove(list: string, id: string): Promise<void>;
  setShared?(list: string, id: string, shared: boolean): Promise<void>;
};
