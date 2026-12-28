import type { AnyAction, AnyEntity, FindQuery, FindResult, ParamsOf, RecordOf } from './entity.js';
import type { FileRef, NewValuesOf, ValuesOf } from './fields.js';

export type {
  CurrentUser,
  DataErrorKind,
  DataProvider,
  FieldMessage,
  FileStore,
  FileUploadOptions,
  MovePosition,
  UserProvider,
};

/**
 * Where a moved record goes: before or after another of the same parent, with the `values` it gets there (the group it
 * was dragged into; `undefined` clears one). Values alone: it keeps its place.
 */
type MovePosition =
  & ({ readonly before: string } | { readonly after: string } | { readonly values: MovedValues })
  & { readonly values?: MovedValues };

type MovedValues = Readonly<Record<string, unknown>>;

/**
 * The backend, one generic interface for every entity, typed by the definitions: an adapter is written once per
 * backend (the in-memory one: `inMemoryProvider()`). Errors are `DataError`s; several ids are all or nothing.
 */
type DataProvider = {
  find<E extends AnyEntity>(entity: E, query: FindQuery<E>, signal?: AbortSignal): Promise<FindResult<E>>;
  get<E extends AnyEntity>(entity: E, id: string, signal?: AbortSignal): Promise<RecordOf<E>>;
  create<E extends AnyEntity>(entity: E, values: NewValuesOf<E['fields']>): Promise<RecordOf<E>>;
  update<E extends AnyEntity>(
    entity: E,
    id: string,
    values: ValuesOf<E['fields']>,
    version: string,
  ): Promise<RecordOf<E>>;
  remove<E extends AnyEntity>(entity: E, ids: readonly string[]): Promise<void>;
  /** Moves a record within its parent (an entity with an `order`). No save: it calls no `onSave`. */
  move<E extends AnyEntity>(entity: E, id: string, to: MovePosition): Promise<void>;
  run<A extends AnyAction>(action: A, ids: readonly string[], params: ParamsOf<A>): Promise<void>;
};

/**
 * What a `DataError` is: not found, not allowed, changed by someone else (the kit offers to reload), invalid values
 * (messages per field path), or the backend not reachable (the kit offers to retry).
 */
type DataErrorKind = 'notFound' | 'forbidden' | 'conflict' | 'invalid' | 'unavailable';

/** A message of the backend: a text key of the kit's or the app's, with its values. */
type FieldMessage = { readonly key: string; readonly params?: Readonly<Record<string, unknown>> };

type FileUploadOptions = { signal?: AbortSignal; onProgress?: (loaded: number, total: number) => void };

/**
 * The files: an upload is staged until the record that names it is saved; `discard` drops the staged ones of a form
 * that was canceled.
 */
type FileStore = {
  upload(file: File, options?: FileUploadOptions): Promise<FileRef>;
  discard(files: readonly FileRef[]): Promise<void>;
  /** Where the file is downloaded and shown; `undefined`: it has no content here. */
  url(file: FileRef): string | undefined;
};

/** The signed-in user. */
type CurrentUser = {
  readonly id: string;
  readonly name: string;
  readonly email?: string;
  /** A URL of a picture. */
  readonly picture?: string;
};

/** The current user: the top bar's user and its menu. The rights come with the records, never from here. */
type UserProvider = {
  /** `null` when signed out. */
  current(): CurrentUser | null;
  /** Reports a change of the user; returns the function that ends the subscription. */
  onChange(listener: () => void): () => void;
  signOut?(): void | Promise<void>;
};
