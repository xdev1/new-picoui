import type {
  AnyEntity,
  AnyWhere,
  Combination,
  Condition,
  EntityMap,
  Existence,
  OwnRef,
  Today,
  WhereWithRefs,
} from '../api/index.js';

export { and, conditionOf, exists, not, or, ownRef, refTo, today };

/**
 * The business's day, as a limit of a day or a time: `{ min: today }` is from today on,
 * `{ max: today }` until today.
 */
const today: Today = Object.freeze({ ref: 'today' });

// What `and()`, `or()`, `not()` and `exists()` gave is told by this mark from the conditions by field, whose
// names are the app's (`kind` too). A registered symbol: two copies of the package know each other's.
const made = Symbol.for('domain-spec.condition');

function node<N extends Condition>(condition: N): N {
  return Object.freeze(Object.defineProperty(condition, made, { value: true }));
}

/**
 * A condition as data, of what was written: conditions by field, or what `and()`, `or()`, `not()`
 * and `exists()` gave.
 */
function conditionOf(written: unknown): Condition {
  if (typeof written !== 'object' || written === null) {
    throw new TypeError('A condition is an object of fields, or what `and()`, `or()`, `not()` or `exists()` gave.');
  }

  return Object.hasOwn(written, made) ? written as Condition : node({ kind: 'where', where: written as AnyWhere });
}

/** There is a record of the entity for which these hold. */
function exists<E extends AnyEntity>({ name }: E, where: WhereWithRefs<E>): Existence {
  return node({ kind: 'exists', entity: name, where });
}

/** The condition does not hold. */
function not<W>(condition: NoInfer<W>): Combination<W> {
  return node({ kind: 'not', condition: conditionOf(condition) }) as Combination<W>;
}

/** All of them hold. */
function and<W>(...conditions: readonly NoInfer<W>[]): Combination<W> {
  return node({ kind: 'and', conditions: conditions.map(conditionOf) }) as Combination<W>;
}

/** At least one of them holds. */
function or<W>(...conditions: readonly NoInfer<W>[]): Combination<W> {
  return node({ kind: 'or', conditions: conditions.map(conditionOf) }) as Combination<W>;
}

const refTo = (ref: 'own' | 'from') => ((path: string) => Object.freeze({ ref, path })) as OwnRef<EntityMap, AnyEntity>;

/** A field of the record a condition is asked for. */
const ownRef = refTo('own');
