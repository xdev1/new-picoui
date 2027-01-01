import type {
  Action,
  ActionTarget,
  AnyAction,
  AnyEntity,
  CheckDefinition,
  ChoicesDefinition,
  ChoicesFor,
  EntityMap,
  Existence,
  FieldName,
  Fields,
  FieldValue,
  FilterDefinition,
  FilterType,
  FormulaData,
  FormulasDefinition,
  FormulasOf,
  Model,
  NameOf,
  OwnRef,
  Path,
  Ref,
  SearchDefinition,
  WhereOf,
  WhereTree,
  WhereWithRefs,
} from '../api/index.js';
import { conditionOf, ownRef, refTo } from './conditions.js';
import { checkDescribed, checkName, checkOnDelete } from './described.js';

export { actionKey, domainFor };

// What a record's rights have besides the actions.
const reservedActions = ['create', 'update', 'remove', 'locked'];

type None = Readonly<Record<never, never>>;

type ActionOptions<M extends EntityMap, E extends AnyEntity, P, R, O> =
  & { params?: P; result?: R }
  & (O extends 'entity' ? { on: O } : { on?: O; when?: When<M, E> | ((refs: { own: OwnRef<M, E> }) => When<M, E>) });

type When<M extends EntityMap, E extends AnyEntity> = WhereTree<WhereOf<M, E> | Existence>;

type AnyChoice = (refs: { own: unknown; from: unknown }) => object;

/** An action's key among all of a domain: `meeting.cancel` of a record, `meeting:import` of the entity. */
const actionKey = ({ entity, name, on }: Pick<AnyAction, 'entity' | 'name' | 'on'>): string =>
  `${entity.name}${on === 'entity' ? ':' : '.'}${name}`;

/**
 * What is said about a model's entities is written with its builders:
 *
 * ```ts
 * const { formulas, search, filter, choicesOf, check, action } = domainFor(model);
 *
 * search(person, ['name', 'email', 'organization.name']);
 * ```
 *
 * Each throws for an entity that is not the model's.
 */
function domainFor<M extends EntityMap>(model: Model<M>) {
  const nameOf = ({ name }: AnyEntity): string => {
    if (!Object.hasOwn(model.entities, name)) {
      throw new Error(`"${name}" is no entity of the model.`);
    }

    return name;
  };

  return Object.freeze({
    /** The formulas of an entity's computed fields, each of them. */
    formulas: <E extends AnyEntity>(entity: E, given: FormulasOf<M, E>): FormulasDefinition<NameOf<E>> =>
      Object.freeze({
        entity: nameOf(entity) as NameOf<E>,
        formulas: given as Readonly<Record<string, FormulaData>>,
      }),

    /** The fields of an entity a typed text is looked for in, also those of related records. */
    search: <E extends AnyEntity>(entity: E, paths: readonly Path<M, E>[]): SearchDefinition =>
      Object.freeze({ entity: nameOf(entity), paths }),

    /**
     * A filter of an entity that is no field of it. Its condition is described, not programmed:
     * the function is called once.
     *
     * ```ts
     * // The meetings of a person's boards.
     * filter(meeting, 'attendee', PersonId, ({ own, given }) =>
     *   exists(membership, { board: own('board'), person: given }));
     * ```
     */
    filter: <E extends AnyEntity, const X extends string, V>(
      entity: E,
      name: X,
      type: FilterType<V>,
      condition: (refs: { own: OwnRef<M, E>; given: Ref<V> }) => WhereTree<WhereWithRefs<E> | Existence>,
    ): FilterDefinition<NameOf<E>, X, V> => {
      checkName('The filter', name);

      return Object.freeze({
        entity: nameOf(entity) as NameOf<E>,
        name,
        type,
        condition: conditionOf(
          condition({ own: ownRef as unknown as OwnRef<M, E>, given: Object.freeze({ ref: 'given' }) }),
        ),
      });
    },

    /**
     * Which records the relations of an entity may point to: `own` is the candidate's, `from` the
     * edited record's.
     */
    choicesOf: <E extends AnyEntity>(entity: E, choices: ChoicesFor<M, E>): ChoicesDefinition => {
      const refs = { own: ownRef, from: refTo('from') };

      return Object.freeze({
        entity: nameOf(entity),
        choices: Object.fromEntries(
          Object.entries(choices as Readonly<Record<string, AnyChoice>>)
            .map(([field, choice]) => [field, conditionOf(choice(refs))]),
        ),
      });
    },

    /**
     * A check of several fields, asked only when all of them have a value. Its name is the key of
     * its text, which shows at the last one.
     */
    check: <E extends AnyEntity, const K extends FieldName<E>>(
      entity: E,
      name: string,
      fields: readonly K[],
      test: (values: { readonly [P in K]: FieldValue<E['fields'][P]> }) => boolean,
    ): CheckDefinition => {
      checkName('The check', name);

      return Object.freeze({ entity: nameOf(entity), name, fields, test });
    },

    /**
     * What is done with a record besides creating, changing and deleting it; a handler on the
     * engine carries it out. With `on: 'entity'` it is run with the entity as a whole (an import),
     * so it has no `when`. Its `result` is what the handler gives back.
     *
     * `when` is the condition under which it is possible, of the record; a function where it asks
     * for other records: it is called once.
     *
     * ```ts
     * action(meeting, 'cancel', { when: { status: 'planned' } });
     * action(meeting, 'close', { when: ({ own }) => exists(item, { meeting: own('id') }) });
     * ```
     */
    action: <
      E extends AnyEntity,
      const X extends string,
      P extends Fields = None,
      R extends Fields = None,
      const O extends ActionTarget = 'record',
    >(
      entity: E,
      name: X,
      options?: ActionOptions<M, E, P, R, O>,
    ): Action<E, X, P, R, O> => {
      const { on, params, result, when } = (options ?? {}) as ActionOptions<M, E, P, R, 'record'>;

      nameOf(entity);
      checkName('The action', name);
      const given: Fields = { ...params, ...result };

      checkDescribed(`The action "${name}"`, given);

      for (const [key, field] of Object.entries(given)) {
        checkOnDelete(`The action "${name}"`, key, field, 'is kept in no record');
      }

      if (reservedActions.includes(name)) {
        throw new Error(`No action is named "${name}", as every record has that right.`);
      }

      if (on as ActionTarget === 'entity' && when !== undefined) {
        throw new Error(`The action "${name}" is the entity's, so no record says \`when\`.`);
      }

      return Object.freeze({
        kind: 'action',
        entity,
        name,
        on: (on ?? 'record') as O,
        params: params ?? {} as P,
        result: result ?? {} as R,
        ...(when === undefined
          ? {}
          : {
            when: conditionOf(typeof when === 'function' ? when({ own: ownRef as unknown as OwnRef<M, E> }) : when),
          }),
      });
    },
  });
}
