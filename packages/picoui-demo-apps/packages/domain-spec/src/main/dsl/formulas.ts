import type {
  AnyEntity,
  Derived,
  EntityMap,
  FieldName,
  FieldValue,
  Formula,
  FormulaData,
  FormulasDefinition,
  FormulasOf,
  LocalWhere,
  Model,
  NameOf,
  Provided,
  RestrictedField,
  Through,
} from '../api/index.js';

export { collect, count, derived, first, formulas, max, min, provided, sum, through };

type Limited<E extends AnyEntity> = {
  /** Only of the records for which these hold. */
  where?: LocalWhere<E>;
};

type Of<E extends AnyEntity, K extends FieldName<E>> = FieldValue<E['fields'][K]>;

type Kind = 'count' | 'sum' | 'min' | 'max' | 'first' | 'collect';

const formulaOf = <F>(kind: Kind, entity: string, by: string, of: string | undefined, options: object = {}) =>
  Object.freeze({ kind, entity, by, ...(of === undefined ? {} : { of }), ...options }) as F;

/** How many records of the entity point to this one, by their relation `by`. */
function count<E extends AnyEntity, B extends FieldName<E>>(
  { name }: E,
  by: B,
  options?: Limited<E>,
): Formula<Of<E, B>, number> {
  return formulaOf('count', name, by, undefined, options);
}

/** The sum of their numbers, `0` without any. */
function sum<E extends AnyEntity, B extends FieldName<E>, K extends FieldName<E>>(
  { name }: E,
  by: B,
  of: Of<E, K> extends number ? K : never,
  options?: Limited<E>,
): Formula<Of<E, B>, number, RestrictedField<E, K>> {
  return formulaOf('sum', name, by, of, options);
}

/** The smallest or earliest of their values. */
function min<E extends AnyEntity, B extends FieldName<E>, K extends FieldName<E>>(
  { name }: E,
  by: B,
  of: K,
  options?: Limited<E>,
): Formula<Of<E, B>, Of<E, K> | undefined, RestrictedField<E, K>> {
  return formulaOf('min', name, by, of, options);
}

/** The largest or latest of their values. */
function max<E extends AnyEntity, B extends FieldName<E>, K extends FieldName<E>>(
  { name }: E,
  by: B,
  of: K,
  options?: Limited<E>,
): Formula<Of<E, B>, Of<E, K> | undefined, RestrictedField<E, K>> {
  return formulaOf('max', name, by, of, options);
}

/** The value of the first one, in their order. */
function first<E extends AnyEntity, B extends FieldName<E>, K extends FieldName<E>>(
  { name }: E,
  by: B,
  of: K,
  options?: Limited<E>,
): Formula<Of<E, B>, Of<E, K> | undefined, RestrictedField<E, K>> {
  return formulaOf('first', name, by, of, options);
}

/** All their values, each once. */
function collect<E extends AnyEntity, B extends FieldName<E>, K extends FieldName<E>>(
  { name }: E,
  by: B,
  of: K,
  options?: Limited<E>,
): Formula<Of<E, B>, readonly Of<E, K>[], RestrictedField<E, K>> {
  return formulaOf('collect', name, by, of, options);
}

/** A function of the record itself: it runs everywhere, also while a form is filled in. No list is sorted by it. */
const derived = <R, V>(compute: (record: R) => V): Derived<R, V> => Object.freeze({ kind: 'derived', compute });

/** The value of a related record, by its path (`person.email`). */
const through = <const P extends string>(path: P): Through<P> => Object.freeze({ kind: 'through', path });

/** A value the server computes in its own way. */
const provided = (): Provided => Object.freeze({ kind: 'provided' });

/** The formulas of an entity's computed fields, each of them. */
function formulas<M extends EntityMap, E extends AnyEntity>(
  _model: Model<M>,
  { name }: E,
  given: FormulasOf<M, E>,
): FormulasDefinition<NameOf<E>> {
  return Object.freeze({ entity: name, formulas: given as Readonly<Record<string, FormulaData>> });
}
