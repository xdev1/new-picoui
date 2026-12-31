import type { FieldData, Fields } from '../api/index.js';

export { defaultOf, fieldsOf, isMany, isUnique, singleOf, startOf, targetOf };

/** Whether a field has a list of values: a choice or a relation with `multiple`. */
const isMany = (field: FieldData): boolean => (field.kind === 'choice' || field.kind === 'belongsTo') && field.multiple;

/** The field of one of a list's values. */
const singleOf = (field: FieldData): FieldData =>
  field.kind === 'choice' || field.kind === 'belongsTo' ? { ...field, multiple: false } : field;

/** The entity a relation points to, by its name; `undefined` for any other field. */
const targetOf = (field: FieldData | undefined): string | undefined =>
  field?.kind === 'belongsTo' ? field.target : undefined;

/** The fields within a group, a file or a list's parts; `undefined` for any other field. */
const fieldsOf = (field: FieldData): Fields | undefined =>
  field.kind === 'group' || field.kind === 'file' || field.kind === 'list' ? field.fields : undefined;

/** A new record's value, as it was written. */
const defaultOf = (field: FieldData): unknown => ('default' in field ? field.default : undefined);

/**
 * A new record's value: its default, `today` as the day it is; a group's is made of its fields'.
 * `undefined` without any.
 */
function startOf(field: FieldData, today: () => Temporal.PlainDate): unknown {
  const start = defaultOf(field);

  if (field.kind === 'group' && start === undefined) {
    const inner = Object.entries(field.fields)
      .map(([name, each]) => [name, startOf(each, today)] as const)
      .filter(([, value]) => value !== undefined);

    return inner.length === 0 ? undefined : Object.fromEntries(inner);
  }

  return typeof start === 'object' && start !== null && 'ref' in start ? today() : start;
}

/** Whether a value is there once among the entity's records. */
const isUnique = (field: FieldData | undefined): boolean => field !== undefined && 'unique' in field && field.unique;
