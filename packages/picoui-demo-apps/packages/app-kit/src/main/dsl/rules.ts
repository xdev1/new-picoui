import type {
  AnyEntity,
  ComputedValues,
  EntityFilters,
  RecordStore,
  RecordValuesOf,
  SaveRule,
  StoredRecord,
  ValuesOf,
} from '../api/index.js';

export { computedValues, entityFilters, onSave };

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
