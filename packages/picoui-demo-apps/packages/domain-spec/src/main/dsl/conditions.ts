import type {
  AnyEntity,
  ChoicesDefinition,
  ChoicesFor,
  Condition,
  EntityMap,
  FilterDefinition,
  FilterType,
  FromToday,
  Model,
  NameOf,
  OwnRef,
  Ref,
  WhereWithRefs,
} from '../api/index.js';

export { and, choicesOf, exists, filter, fromToday, not, or };

/** From the business's today on, in a condition on a day or a time. */
const fromToday: FromToday = Object.freeze({ from: 'today' });

// Told from the conditions by field, whose names are the app's.
const made = new WeakSet<object>();

function conditionOf(condition: Condition): Condition {
  made.add(condition);

  return Object.freeze(condition);
}

/** There is a record of the entity for which these hold. */
function exists<E extends AnyEntity>({ name }: E, where: WhereWithRefs<E>): Condition {
  return conditionOf({ kind: 'exists', entity: name, where });
}

/** The condition does not hold. */
const not = (condition: Condition): Condition => conditionOf({ kind: 'not', condition });

/** All of them hold. */
const and = (...conditions: readonly Condition[]): Condition => conditionOf({ kind: 'and', conditions });

/** At least one of them holds. */
const or = (...conditions: readonly Condition[]): Condition => conditionOf({ kind: 'or', conditions });

const refTo = (ref: 'own' | 'from') => ((path: string) => Object.freeze({ ref, path })) as OwnRef<EntityMap, AnyEntity>;

/**
 * A filter of an entity that is no field of it. Its condition is described, not programmed: the function is called once.
 *
 * ```ts
 * // The meetings of a person's boards.
 * filter(model, meeting, 'attendee', PersonId, ({ own, given }) =>
 *   exists(membership, { board: own('board'), person: given }));
 * ```
 */
function filter<M extends EntityMap, E extends AnyEntity, const X extends string, V>(
  _model: Model<M>,
  { name: entity }: E,
  name: X,
  type: FilterType<V>,
  condition: (refs: { own: OwnRef<M, E>; given: Ref<V> }) => Condition,
): FilterDefinition<NameOf<E>, X, V> {
  return Object.freeze({
    entity,
    name,
    type,
    condition: condition({ own: refTo('own') as unknown as OwnRef<M, E>, given: Object.freeze({ ref: 'given' }) }),
  });
}

/** Which records the relations of an entity may point to: `own` is the candidate's, `from` the edited record's. */
function choicesOf<M extends EntityMap, E extends AnyEntity>(
  _model: Model<M>,
  { name: entity }: E,
  choices: ChoicesFor<M, E>,
): ChoicesDefinition {
  type AnyChoice = (refs: { own: unknown; from: unknown }) => object;

  const refs = { own: refTo('own'), from: refTo('from') };

  return Object.freeze({
    entity,
    choices: Object.fromEntries(
      Object.entries(choices as Readonly<Record<string, AnyChoice>>).map(([field, choice]) => {
        const given = choice(refs);

        return [
          field,
          made.has(given)
            ? given as Condition
            : conditionOf({ kind: 'where', where: given as Record<string, unknown> }),
        ];
      }),
    ),
  });
}
