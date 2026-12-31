import type {
  AnyEntity,
  FileStore,
  FileValue,
  Model,
  Store,
  StoredQuery,
  StoredRow,
  StoreReader,
  UploadOptions,
} from '../api/index.js';
import { matches, sorted } from './stored.js';

export { memoryFiles, memoryStore };

const noRows: readonly StoredRow[] = [];

/** The stored rows of every entity, in the order they were first put. */
class Tables {
  readonly #model: Model;
  readonly #rows: ReadonlyMap<string, Map<string, StoredRow>>;
  // By a relation's value, made when it is asked for; gone with the next change of the entity.
  readonly #pointers = new Map<string, Map<string, ReadonlyMap<string, readonly StoredRow[]>>>();

  constructor(model: Model, rows?: ReadonlyMap<string, ReadonlyMap<string, StoredRow>>) {
    this.#model = model;
    this.#rows = new Map(Object.keys(model.entities).map((each) => [each, new Map(rows?.get(each))]));
  }

  /** A copy to change: the rows themselves are shared. */
  copy(): Tables {
    return new Tables(this.#model, this.#rows);
  }

  get(entity: string, id: string): StoredRow | undefined {
    return this.#table(entity).get(id);
  }

  put(entity: string, row: StoredRow): void {
    this.#table(entity).set(row.id, row);
    this.#pointers.delete(entity);
  }

  delete(entity: string, id: string): void {
    this.#table(entity).delete(id);
    this.#pointers.delete(entity);
  }

  find(entity: string, { where, sort, page }: StoredQuery): readonly StoredRow[] {
    const definition = this.#model.entities[entity] as AnyEntity;
    const found = where === undefined
      ? [...this.#table(entity).values()]
      : this.#pointing(entity, where)
        ?? [...this.#table(entity).values()].filter((row) => matches(definition, row, where));
    const ordered = sort === undefined ? found : sorted(definition, found, sort);

    return page === undefined ? ordered : ordered.slice(page.offset, page.offset + page.limit);
  }

  // The rows with one value of one field, or one of several, which is what a relation is followed by: found
  // without a look at each row's values.
  #pointing(entity: string, where: NonNullable<StoredQuery['where']>): readonly StoredRow[] | undefined {
    const [[field, asked] = [], ...others] = where.kind === 'where' ? Object.entries(where.where) : [];
    const among = typeof asked === 'object' && asked !== null && 'in' in asked ? asked.in : undefined;
    const ids = typeof asked === 'string' ? [asked] : Array.isArray(among) ? among : undefined;

    if (field === undefined || ids === undefined || others.length > 0 || ids.some((id) => typeof id !== 'string')) {
      return undefined;
    }

    if (field === 'id') {
      return this.#inOrder(entity, new Set(ids.flatMap((id) => this.get(entity, id) ?? [])));
    }

    const byValue = this.#pointers
      .getOrInsertComputed(entity, () => new Map())
      .getOrInsertComputed(field, () => {
        const rows = new Map<string, StoredRow[]>();

        for (const row of this.#table(entity).values()) {
          for (const value of new Set([row.values[field]].flat())) {
            if (typeof value === 'string') {
              rows.getOrInsertComputed(value, () => []).push(row);
            }
          }
        }

        return rows;
      });
    const [first = ''] = ids;

    return ids.length === 1
      ? byValue.get(first) ?? noRows
      : this.#inOrder(entity, new Set(ids.flatMap((id) => byValue.get(id) ?? [])));
  }

  // Rows of the table as they were first put.
  #inOrder(entity: string, rows: ReadonlySet<StoredRow>): readonly StoredRow[] {
    return rows.size <= 1 ? [...rows] : [...this.#table(entity).values()].filter((row) => rows.has(row));
  }

  #table(entity: string): Map<string, StoredRow> {
    const table = this.#rows.get(entity);

    if (table === undefined) {
      throw new Error(`The entity "${entity}" is not in the model.`);
    }

    return table;
  }
}

/**
 * A store in memory, for demos and tests: what is changed stays until the page is left.
 * Transactions run one after the other.
 */
function memoryStore(model: Model): Store {
  let tables = new Tables(model);
  let last: Promise<unknown> = Promise.resolve();

  const readerOf = (from: Tables): StoreReader => ({
    get: async (entity, id) => from.get(entity, id),
    rows: async (entity, query = {}) => from.find(entity, query),
    count: async (entity, { where } = {}) => from.find(entity, where === undefined ? {} : { where }).length,
  });

  return Object.freeze({
    // A transaction changes a copy, which takes the rows' place at its end: these stay as they are.
    read: <R>(run: (reader: StoreReader) => Promise<R>) => run(readerOf(tables)),

    transaction<R>(run: Parameters<Store['transaction']>[0]) {
      const result = last.then(async () => {
        const copy = tables.copy();
        const value = await run({
          ...readerOf(copy),
          put: async (entity, row) => copy.put(entity, row),
          delete: async (entity, id) => copy.delete(entity, id),
        });

        tables = copy;

        return value as R;
      });

      last = result.catch(() => {});

      return result;
    },
  });
}

type Upload = { readonly value: FileValue; readonly user: string };

/** The contents of files in memory, each with an object URL as its address. */
function memoryFiles(): FileStore {
  const contents = new Map<string, Blob>();
  const urls = new Map<string, string>();
  const uploads = new Map<string, Upload>();

  return Object.freeze({
    async stage(file: File, user: string, { signal, onProgress }: UploadOptions = {}) {
      signal?.throwIfAborted();
      onProgress?.(1);

      const value = Object.freeze({
        id: crypto.randomUUID(),
        name: file.name,
        type: file.type === '' ? 'application/octet-stream' : file.type,
        size: file.size,
        uploadedAt: Temporal.Now.instant(),
        uploadedBy: user,
      });

      contents.set(value.id, file);
      uploads.set(value.id, { value, user });

      return value;
    },

    async staged(id: string, user: string | undefined) {
      const upload = uploads.get(id);

      return upload === undefined || (user !== undefined && upload.user !== user) ? undefined : upload.value;
    },

    async keep(ids: readonly string[]) {
      for (const id of ids) {
        uploads.delete(id);
      }
    },

    async remove(ids: readonly string[]) {
      for (const id of ids) {
        const url = urls.get(id);

        if (url !== undefined) {
          URL.revokeObjectURL(url);
        }

        urls.delete(id);
        contents.delete(id);
        uploads.delete(id);
      }
    },

    async url(id: string) {
      const content = contents.get(id);

      return content && urls.getOrInsertComputed(id, () => URL.createObjectURL(content));
    },
  });
}
