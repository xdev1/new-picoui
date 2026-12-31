import type { FileValue, UploadOptions } from './data.js';

export type {
  FileStore,
  Store,
  StoredCondition,
  StoredQuery,
  StoredRow,
  StoredSort,
  StoredWhere,
  StoreReader,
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
  /** Its place among the records of the same parent. */
  readonly position: number;
  readonly values: Readonly<Record<string, unknown>>;
};

/**
 * What is asked of stored fields, by name (`id` too), each as JSON: a value, or one of `{ in }`,
 * `{ not }`, `{ empty }`, `{ contains }`, `{ min, max }`. A field of several values fits with one
 * of them.
 */
type StoredWhere = Readonly<Record<string, unknown>>;

type StoredCondition =
  | { readonly kind: 'where'; readonly where: StoredWhere }
  | { readonly kind: 'not'; readonly condition: StoredCondition }
  | { readonly kind: 'and' | 'or'; readonly conditions: readonly StoredCondition[] };

type StoredSort = readonly (readonly [field: string, direction: 'asc' | 'desc'])[];

/** The part of a query a store answers itself, exactly: `matches()` and `sorted()` say how. */
type StoredQuery = {
  readonly where?: StoredCondition;
  /**
   * By stored fields, an empty value last in both directions; what is equal by its `position`, then
   * as it was first put. Without one: as the rows were first put.
   */
  readonly sort?: StoredSort;
  readonly page?: { readonly offset: number; readonly limit: number };
};

type StoreReader = {
  get(entity: string, id: string): Promise<StoredRow | undefined>;
  rows(entity: string, query?: StoredQuery): Promise<readonly StoredRow[]>;
  /** How many rows a query's `where` finds, whatever its page. */
  count(entity: string, query?: StoredQuery): Promise<number>;
};

type StoreTransaction = StoreReader & {
  /** A new row, or another one in the place of the one with its id. */
  put(entity: string, row: StoredRow): Promise<void>;
  delete(entity: string, id: string): Promise<void>;
};

/** Where the records are kept. The rules, the rights and the computed values are not its matter. */
type Store = {
  /** The rows as they are at one moment, for one request. */
  read<R>(run: (reader: StoreReader) => Promise<R>): Promise<R>;
  /**
   * A change that is kept as a whole once `run` is done, or not at all if it throws. What it put,
   * it reads; how it is kept apart from others at the same time is the store's.
   */
  transaction<R>(run: (transaction: StoreTransaction) => Promise<R>): Promise<R>;
};

/** Where the contents of files are kept. An uploaded one is staged until a record is saved with it. */
type FileStore = {
  stage(file: File, user: string, options?: UploadOptions): Promise<FileValue>;
  /** What a user staged and no record has yet; without a user, whoever staged it. */
  staged(id: string, user: string | undefined): Promise<FileValue | undefined>;
  /** Records have them now. */
  keep(ids: readonly string[]): Promise<void>;
  /** No record has them any more, or they were given up. */
  remove(ids: readonly string[]): Promise<void>;
  /** A file's address; `undefined` for one without content. */
  url(id: string): Promise<string | undefined>;
};
