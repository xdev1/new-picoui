import type { FieldMessage, MovePosition } from './data.js';
import type { AnyEntity } from './entity.js';
import type { NewValuesOf, ValuesOf } from './fields.js';

export type {
  ChangeLimits,
  CheckRule,
  ComputedValues,
  EntityFilters,
  EntityRules,
  RecordStore,
  RemoveRule,
  SaveRefusal,
  SaveRule,
  StoredRecord,
};

/** A record as a backend keeps it: its values (none computed) and its id. */
type StoredRecord<E extends AnyEntity> = ValuesOf<E['fields']> & { readonly id: string };

/**
 * The records as the app's rules read and change them (computed values, filters, actions, saves): whatever backend
 * the app runs on, its adapter gives them.
 */
type RecordStore = {
  all<E extends AnyEntity>(entity: E): readonly StoredRecord<E>[];
  get<E extends AnyEntity>(entity: E, id: string): StoredRecord<E> | undefined;
  /** A new record (no checks); its id. */
  insert<E extends AnyEntity>(entity: E, values: NewValuesOf<E['fields']>): string;
  /** Changes a record's values (no checks). */
  patch<E extends AnyEntity>(entity: E, id: string, values: Partial<ValuesOf<E['fields']>>): void;
  /** Deletes records, with what their relations say (`onDelete`). */
  remove(entity: AnyEntity, ids: readonly string[]): void;
  /** Moves a record of an entity with an `order`; a new record is at the end. */
  move(entity: AnyEntity, id: string, to: MovePosition): void;
};

/** An entity's computed values (`computedValues()`): a function per field of the record and the records. */
type ComputedValues = {
  readonly kind: 'computed';
  readonly entity: AnyEntity;
  readonly values: Readonly<Record<string, (record: never, records: RecordStore) => unknown>>;
};

/** An entity's filters besides its fields (`entityFilters()`): whether a record matches a filter's value. */
type EntityFilters = {
  readonly kind: 'filters';
  readonly entity: AnyEntity;
  readonly filters: Readonly<Record<string, (record: never, value: never, records: RecordStore) => boolean>>;
};

/** What saving a record brings along (`onSave()`): the record's further changes, or changes of others. */
type SaveRule = {
  readonly kind: 'save';
  readonly entity: AnyEntity;
  run(record: never, before: never, records: RecordStore): Readonly<Record<string, unknown>> | void;
};

/** Why a record cannot be saved: a message for the whole record, or one per field path (a text key, or a text). */
type SaveRefusal = string | Readonly<Record<string, string | FieldMessage | undefined>>;

/** Whether a record may be saved, by the other records too (`checkSave()`). */
type CheckRule = {
  readonly kind: 'check';
  readonly entity: AnyEntity;
  run(record: never, before: never, records: RecordStore): SaveRefusal | undefined;
};

/** What deleting a record brings along (`onRemove()`). */
type RemoveRule = {
  readonly kind: 'remove';
  readonly entity: AnyEntity;
  run(record: never, records: RecordStore): void;
};

/** Whether a record's state allows "Edit" and "Delete" (`allowChanges()`). */
type ChangeLimits = {
  readonly kind: 'allow';
  readonly entity: AnyEntity;
  readonly edit?: (record: never, records: RecordStore) => boolean;
  readonly remove?: (record: never, records: RecordStore) => boolean;
};

/** A rule of the app's business that its definition has and every backend's adapter carries out. */
type EntityRules = ChangeLimits | CheckRule | ComputedValues | EntityFilters | RemoveRule | SaveRule;
