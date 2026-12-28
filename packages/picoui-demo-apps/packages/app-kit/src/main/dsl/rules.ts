import type {
  AnyEntity,
  ChangeLimits,
  CheckRule,
  ComputedValues,
  EntityFilters,
  FieldMessage,
  FieldPath,
  RecordStore,
  RecordValuesOf,
  RemoveRule,
  SaveRule,
  StoredRecord,
  ValuesOf,
} from '../api/index.js';

export { allowChanges, checkSave, computedValues, entityFilters, onRemove, onSave };

/**
 * An entity's computed values, a function per field, of the record and the records. Rules of the domain
 * (`defineDomain()`'s `rules`), not of an entity's own options: they read other entities, which name this one.
 */
function computedValues<E extends AnyEntity>(
  entity: E,
  values: {
    readonly [K in keyof RecordValuesOf<E['fields']>]?: (
      record: StoredRecord<E>,
      records: RecordStore,
    ) => RecordValuesOf<E['fields']>[K];
  },
): ComputedValues {
  return Object.freeze({ kind: 'computed', entity, values: values as ComputedValues['values'] });
}

/** An entity's filters besides its fields: whether a record matches the filter's value. */
function entityFilters<E extends AnyEntity>(
  entity: E,
  filters: {
    readonly [K in keyof E['filters']]?: (
      record: StoredRecord<E>,
      value: ValuesOf<E['filters']>[K & keyof ValuesOf<E['filters']>],
      records: RecordStore,
    ) => boolean;
  },
): EntityFilters {
  return Object.freeze({ kind: 'filters', entity, filters: filters as EntityFilters['filters'] });
}

/**
 * What saving a record brings along: called after a record was created (`before`: `undefined`) or updated, with its new
 * values. It gives the record's further changes (or nothing), and changes others through `records`, whose changes call
 * no rule again.
 */
function onSave<E extends AnyEntity>(
  entity: E,
  run: (
    record: StoredRecord<E>,
    before: StoredRecord<E> | undefined,
    records: RecordStore,
  ) => Partial<ValuesOf<E['fields']>> | void,
): SaveRule {
  return Object.freeze({ kind: 'save', entity, run: run as SaveRule['run'] });
}

/**
 * Whether a record may be saved, where its own fields' `check` is not enough: it reads the other records. Called before
 * a record is created (`before`: `undefined`; its `id` is `''` still) or updated, with its new values. It gives nothing,
 * or why not: messages by field (a text key of the app's, or a text), or one for the whole record.
 *
 * ```ts
 * checkSave(meeting, (record, before, records) => isBusy(record, records) ? { start: 'boardIsBusy' } : undefined)
 * ```
 */
function checkSave<E extends AnyEntity>(
  entity: E,
  run: (
    record: StoredRecord<E>,
    before: StoredRecord<E> | undefined,
    records: RecordStore,
  ) => string | { readonly [P in FieldPath<E['fields']>]?: string | FieldMessage | undefined } | undefined,
): CheckRule {
  return Object.freeze({ kind: 'check', entity, run: run as CheckRule['run'] });
}

/**
 * Whether a record's state allows "Edit" and "Delete", by the other records too; one left out always is. The views show
 * it like a missing right, the backend refuses the change. What actions and rules change is not asked.
 *
 * ```ts
 * allowChanges(agendaItem, { edit: (record, records) => !records.get(meeting, record.meeting)?.minutesApproved })
 * ```
 */
function allowChanges<E extends AnyEntity>(
  entity: E,
  limits: {
    readonly edit?: (record: StoredRecord<E>, records: RecordStore) => boolean;
    readonly remove?: (record: StoredRecord<E>, records: RecordStore) => boolean;
  },
): ChangeLimits {
  return Object.freeze({ kind: 'allow', entity, ...limits });
}

/**
 * What deleting a record brings along: called once it is gone, with its last values, also for one that goes with another
 * (`cascade`). It changes others through `records`, whose changes call no rule again.
 */
function onRemove<E extends AnyEntity>(
  entity: E,
  run: (record: StoredRecord<E>, records: RecordStore) => void,
): RemoveRule {
  return Object.freeze({ kind: 'remove', entity, run: run as RemoveRule['run'] });
}
