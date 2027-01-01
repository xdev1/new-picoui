import type {
  AddressedFile,
  FileStore,
  Model,
  Store,
  StoredRow,
  StoreReader,
  StoresByTenant,
  UploadOptions,
} from '../api/index.js';
import { checkedTenant } from './checked-id.js';
import { answerQuery } from './reference.js';
import { storedModelOf } from './system.js';
import { textRules } from './texts.js';

export { memoryFiles, memoryStore, memoryStores };

/** The stored rows of every entity. */
class Tables {
  readonly #rows: ReadonlyMap<string, Map<string, StoredRow>>;
  // An entity's rows as a list: the same one until they change, as `answerQuery()` keeps what it
  // found there.
  readonly #lists: Map<string, readonly StoredRow[]>;

  constructor(
    rows: Iterable<readonly [string, ReadonlyMap<string, StoredRow>]>,
    lists: ReadonlyMap<string, readonly StoredRow[]> = new Map(),
  ) {
    this.#rows = new Map([...rows].map(([entity, table]) => [entity, new Map(table)]));
    this.#lists = new Map(lists);
  }

  /** A copy to change: the rows themselves are shared. */
  copy = (): Tables => new Tables(this.#rows, this.#lists);

  put(entity: string, rows: readonly StoredRow[]): void {
    const table = this.#table(entity);

    for (const row of rows) {
      table.set(row.id, row);
    }

    this.#lists.delete(entity);
  }

  delete(entity: string, ids: readonly string[]): void {
    const table = this.#table(entity);

    for (const id of ids) {
      table.delete(id);
    }

    this.#lists.delete(entity);
  }

  all = (entity: string): readonly StoredRow[] =>
    this.#lists.getOrInsertComputed(entity, () => [...this.#table(entity).values()]);

  #table(entity: string): Map<string, StoredRow> {
    const table = this.#rows.get(entity);

    if (table === undefined) {
      throw new Error(`The entity "${entity}" is not in the model.`);
    }

    return table;
  }
}

type MemoryOptions = {
  /** Whose order the texts have: `en` by default. */
  readonly locale?: string;
};

/**
 * A store in memory, for demos and tests: what is changed stays until the page is left.
 * Transactions run one after the other.
 */
function memoryStore(model: Model, { locale }: MemoryOptions = {}): Store {
  const rules = textRules(locale);
  let tables = new Tables(Object.keys(storedModelOf(model).entities).map((each) => [each, new Map()]));
  let last: Promise<unknown> = Promise.resolve();

  const readerOf = (from: Tables): StoreReader => ({ rows: async (query) => answerQuery(from.all, query, rules) });

  return Object.freeze({
    // A transaction changes a copy, which takes the rows' place at its end: these stay as they are.
    read: <R>(run: (reader: StoreReader) => Promise<R>) => run(readerOf(tables)),

    transaction<R>(run: Parameters<Store['transaction']>[0]) {
      const result = last.then(async () => {
        const copy = tables.copy();
        const value = await run({
          ...readerOf(copy),
          put: async (entity, rows) => copy.put(entity, rows),
          delete: async (entity, ids) => copy.delete(entity, ids),
        });

        tables = copy;

        return value as R;
      });

      last = result.catch(() => {});

      return result;
    },
  });
}

/**
 * The stores of several tenants in memory: a tenant's is the same one each time, and has nothing of
 * the others.
 *
 * ```ts
 * const storeOf = memoryStores(domain.model);
 * const backend = connect(engine, { store: storeOf('acme'), files, timeZone });
 * ```
 */
function memoryStores(model: Model, options: MemoryOptions = {}): StoresByTenant {
  const stores = new Map<string, Store>();

  return (tenant) => stores.getOrInsertComputed(checkedTenant(tenant), () => memoryStore(model, options));
}

/** The contents of files in memory, each with an object URL as its address. */
function memoryFiles(): FileStore {
  const contents = new Map<string, Blob>();
  const urls = new Map<string, string>();

  const forget = (id: string) => {
    const url = urls.get(id);

    if (url !== undefined) {
      URL.revokeObjectURL(url);
    }

    urls.delete(id);
    contents.delete(id);
  };

  return Object.freeze({
    async put(id: string, file: File, { signal, onProgress }: UploadOptions = {}) {
      signal?.throwIfAborted();
      onProgress?.(1);
      forget(id);
      contents.set(id, file);
    },

    async remove(ids: readonly string[]) {
      ids.forEach(forget);
    },

    async url({ id }: AddressedFile) {
      const content = contents.get(id);

      return content && urls.getOrInsertComputed(id, () => URL.createObjectURL(content));
    },
  });
}
