import type { ActionSpec, AnyEntity, RecordRights } from './entity.js';
import type { FieldMap, NewValuesOf, ValuesOf } from './fields.js';

export type { ActionHandler, ComputedValues, EntityFilters, InMemoryDb, InMemoryOptions, SeedRecords, StoredRecord };

/** A record as the in-memory adapter keeps it: its values (none computed) and its id. */
type StoredRecord<E extends AnyEntity> = ValuesOf<E['fields']> & { readonly id: string };

/** The in-memory adapter's records, for the functions of the app's: computed values, filters, actions. */
type InMemoryDb = {
  all<E extends AnyEntity>(entity: E): readonly StoredRecord<E>[];
  get<E extends AnyEntity>(entity: E, id: string): StoredRecord<E> | undefined;
  /** A new record (no checks); its id. */
  insert<E extends AnyEntity>(entity: E, values: NewValuesOf<E['fields']>): string;
  /** Changes a record's values (no checks). */
  patch<E extends AnyEntity>(entity: E, id: string, values: Partial<ValuesOf<E['fields']>>): void;
};

/** An entity's first records (`seed()`). */
type SeedRecords = {
  readonly entity: AnyEntity;
  readonly records: readonly (Readonly<Record<string, unknown>> & { readonly id?: string })[];
};

/** An entity's computed values (`computedValues()`): a function per field of the record and the records. */
type ComputedValues = {
  readonly entity: AnyEntity;
  readonly values: Readonly<Record<string, (record: never, db: InMemoryDb) => unknown>>;
};

/** An entity's filters besides its fields (`entityFilters()`): whether a record matches a filter's value. */
type EntityFilters = {
  readonly entity: AnyEntity;
  readonly filters: Readonly<Record<string, (record: never, value: never, db: InMemoryDb) => boolean>>;
};

/** What an action does (`handle()`): the record's changed values (or nothing), or changes through `db`. */
type ActionHandler = {
  readonly action: ActionSpec<AnyEntity, FieldMap>;
  run(record: never, params: never, db: InMemoryDb): object | void;
};

/** The options of `inMemoryProvider()`. */
type InMemoryOptions = {
  readonly seed?: readonly SeedRecords[];
  readonly computed?: readonly ComputedValues[];
  readonly filters?: readonly EntityFilters[];
  readonly actions?: readonly ActionHandler[];
  /** The rights of a record (every right without it). */
  readonly can?: (entity: AnyEntity, record: Readonly<Record<string, unknown>>) => RecordRights;
  /** Whether the user may create records of an entity (yes without it). */
  readonly canCreate?: (entity: AnyEntity) => boolean;
  /** Each call waits this long (milliseconds), like a server; `0` by default. */
  readonly delay?: number;
};
