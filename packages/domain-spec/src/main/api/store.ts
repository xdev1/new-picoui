import type { FileValue, UploadOptions } from './data.js';
import type { StoreAnswer, StoreQuery } from './store-query.js';

export type {
  AddressedFile,
  FileStore,
  FileStoresByTenant,
  Store,
  StoredRow,
  StoreReader,
  StoresByTenant,
  StoreTransaction,
};

/**
 * A record as a store keeps it: its own values as JSON (a day and a time as their texts, an empty
 * field left out), not the computed ones.
 */
type StoredRow = {
  readonly id: string;
  /** Another one with each change of the values. */
  readonly version: string;
  /** Its place among the records of the same parent; without one, when it was made. */
  readonly position: number;
  readonly values: Readonly<Record<string, unknown>>;
};

type StoreReader = {
  /** The answer to a query, as `answerQuery()` gives it. */
  rows(query: StoreQuery): Promise<StoreAnswer>;
};

type StoreTransaction = StoreReader & {
  /** Writes rows, each new or in the place of the one with its id. No id is among them twice. */
  put(entity: string, rows: readonly StoredRow[]): Promise<void>;
  /** Deletes the rows with these ids; one that is not there is no error. */
  delete(entity: string, ids: readonly string[]): Promise<void>;
};

/**
 * Where the records are kept. The rules, the rights and the computed values are not its matter.
 *
 * It is one tenant's: where several share a place, it reads, writes and deletes that tenant's rows
 * alone, and the same id may be there once for each.
 *
 * It keeps the rows of the model's entities and of the engine's own: `storedModelOf(model)` has
 * both.
 */
type Store = {
  /** Reads of one moment: no change of another transaction shows between two of them. */
  read<R>(run: (reader: StoreReader) => Promise<R>): Promise<R>;
  /**
   * Reads and writes, all of them or none; a read sees the writes before it.
   *
   * Serializable: what it reads and writes is as if the transactions ran one after the other. A
   * store that cannot end one so throws a `StoreConflict`, from any call within it or at its end,
   * and has changed nothing. It does not run it again itself.
   */
  transaction<R>(run: (transaction: StoreTransaction) => Promise<R>): Promise<R>;
};

/**
 * The stores of one place, each a tenant's. A tenant's id has 1 to 64 small letters, digits, `.`, `_`
 * and `-`, and begins and ends with a letter or a digit; any other throws a `RangeError`.
 */
type StoresByTenant = (tenant: string) => Store;

/** The file stores of one place, each a tenant's; its id as for `StoresByTenant`. */
type FileStoresByTenant = (tenant: string) => FileStore;

/** What a file's address is made of: its name of now, which a download has, and its type. */
type AddressedFile = Pick<FileValue, 'id' | 'name' | 'type'>;

/**
 * Where the contents of files are kept, one tenant's like a `Store`. Which files there are,
 * whose, and whether a record has one is noted by the engine, in the `Store`.
 */
type FileStore = {
  /** Keeps a file's content under the id, in the place of one that is there: all of it or nothing. */
  put(id: string, file: File, options?: UploadOptions): Promise<void>;
  /** Drops the contents; an id that is not there is no error. */
  remove(ids: readonly string[]): Promise<void>;
  /** A file's address, for who may read it; `undefined` for one without content. */
  url(file: AddressedFile): Promise<string | undefined>;
};
