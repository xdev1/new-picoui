import type {
  Access,
  ActionTarget,
  AnyEntity,
  Changes,
  Complete,
  Domain,
  Draft,
  Engine,
  EntityMap,
  Fields,
  FilterDefinition,
  Handler,
  HandlerData,
  Id,
  InitialValues,
  NameOf,
  ProvidedValues,
  RecordOf,
  Records,
  Reject,
  RightsData,
  RightsFor,
  RightsOf,
  Rule,
  RuleKind,
  ValuesProvider,
} from '../api/index.js';
import { actionKey } from '../dsl/domain-for.js';
import { targetOf } from '../reading/fields.js';
import { fieldAt } from '../reading/paths.js';

export { defineEngine, engineFor };

type ActionOf<E extends AnyEntity, N extends string, P extends Fields, R extends Fields, O extends ActionTarget> = {
  readonly kind: 'action';
  readonly entity: E;
  readonly name: N;
  readonly on: O;
  readonly params: P;
  readonly result: R;
};

type KeyOf<E extends AnyEntity, N extends string, O> = O extends 'entity' ? `${NameOf<E>}:${N}` : `${NameOf<E>}.${N}`;

// What a handler gives back: the action's result, where it names one.
type Returned<R extends Fields> = [keyof R] extends [never] ? unknown : InitialValues<R> | Promise<InitialValues<R>>;

type RuleData<M extends EntityMap, X extends FilterDefinition, E extends AnyEntity, U, C extends string> = {
  /** The record as it is after the change; before it goes, for `onRemove`. */
  readonly record: RecordOf<E>;
  /** Who asked for the change this is a part of; `undefined`: the engine's own code. */
  readonly user: U | undefined;
  /** The business's day, the same throughout the change. */
  readonly today: Temporal.PlainDate;
  readonly tx: Records<M, X>;
  readonly reject: Reject<E, C>;
};

const ruleOf = <U>(kind: RuleKind, { name: entity }: AnyEntity, run: Rule['run']): Rule<U> =>
  Object.freeze({ kind, entity, run });

type ModelOf<D> = D extends Domain<infer M, infer _X, infer _A, infer _C> ? M : never;
type FiltersOf<D> = D extends Domain<infer _M, infer X, infer _A, infer _C> ? X : never;
type ActionsOf<D> = D extends Domain<infer _M, infer _X, infer A, infer _C> ? A : never;
type CodesOf<D> = D extends Domain<infer _M, infer _X, infer _A, infer C> ? C : never;

/**
 * What the engine's code is written with, for the app's domain and its own type of a user:
 *
 * ```ts
 * const { allow, handle, onCreate, onSave, onRemove, provide } = engineFor<typeof domain, User>();
 *
 * allow(board, { read: () => true, write: ({ user }) => user.isAdmin });
 * ```
 */
// biome-ignore lint/suspicious/noExplicitAny: any domain, whose parts are read from it
function engineFor<D extends Domain<any, any, any, any>, U>() {
  type M = ModelOf<D>;
  type X = FiltersOf<D>;
  type A = ActionsOf<D>;
  type C = CodesOf<D>;

  return Object.freeze({
    /** Who may do what with the records of an entity, or of several. */
    allow: <E extends AnyEntity>(
      entities: E | readonly E[],
      rights: RightsOf<M, NoInfer<E>, A, U> | RightsFor<M, NoInfer<E>, A, U>,
    ): Access<U> =>
      Object.freeze({
        entities: (Array.isArray(entities) ? entities as readonly E[] : [entities as E]).map(({ name }) => name),
        rights: rights as unknown as RightsData,
      }),

    /**
     * Carries an action out, within a transaction: all it changes is saved, or nothing. What it
     * gives back is the action's `result`; one of the entity as a whole has no `record`.
     *
     * It may run more than once for one change, like every rule: it changes nothing but through
     * `tx`.
     */
    handle: <E extends AnyEntity, N extends string, P extends Fields, R extends Fields, O extends ActionTarget>(
      action: ActionOf<E, N, P, R, O>,
      run: (
        data: O extends 'entity' ? Omit<HandlerData<M, X, E, P, U, C>, 'record'> : HandlerData<M, X, E, P, U, C>,
      ) => Returned<R>,
    ): Handler<KeyOf<E, N, O>, U> => Object.freeze({ key: actionKey(action) as KeyOf<E, N, O>, action, handle: run }),

    /**
     * What a record gets before it is saved, new (`before` is `undefined`) or changed: the changes
     * it gives, also of `readOnly` fields, are part of the same write. Its `values` are not checked
     * yet. It may run more than once for one change.
     */
    beforeSave: <E extends AnyEntity>(
      entity: E,
      run: (
        data: Omit<RuleData<M, X, E, U, C>, 'record'> & {
          readonly id: Id<NameOf<E>>;
          readonly values: Draft<E['fields']>;
          readonly before: RecordOf<E> | undefined;
        },
      ) => Changes<E['fields']> | undefined | void | Promise<Changes<E['fields']> | undefined | void>,
    ): Rule<U> => ruleOf('beforeSave', entity, run),

    /**
     * What a new record brings along, within its transaction. It may run more than once for one
     * change.
     */
    onCreate: <E extends AnyEntity>(entity: E, run: (data: RuleData<M, X, E, U, C>) => unknown): Rule<U> =>
      ruleOf('create', entity, run),

    /**
     * What a new or changed record brings along; `before` is `undefined` for a new one. It may run
     * more than once for one change.
     */
    onSave: <E extends AnyEntity>(
      entity: E,
      run: (data: RuleData<M, X, E, U, C> & { readonly before: RecordOf<E> | undefined }) => unknown,
    ): Rule<U> => ruleOf('save', entity, run),

    /**
     * What a record that is deleted brings along, also one that goes with another. It may run more
     * than once for one change.
     */
    onRemove: <E extends AnyEntity>(entity: E, run: (data: RuleData<M, X, E, U, C>) => unknown): Rule<U> =>
      ruleOf('remove', entity, run),

    /** The values of an entity's `provided()` fields, each asked when a record is read. */
    provide: <E extends AnyEntity>({ name: entity }: E, values: ProvidedValues<M, X, E>): ValuesProvider =>
      Object.freeze({ entity, values: values as ValuesProvider['values'] }),
  });
}

type EngineOptions<
  M extends EntityMap,
  X extends FilterDefinition,
  A extends string,
  U,
  C extends string,
  H extends readonly Handler<string, U>[],
> = {
  domain: Domain<M, X, A, C>;
  /** Who may do what: what no entity's rights allow is forbidden. */
  access: readonly Access<U>[];
  /** One for each action. */
  handlers?: H & Complete<A, H[number]['key'], 'no handler for'>;
  /** Called in this order. */
  rules?: readonly Rule<U>[];
  provided?: readonly ValuesProvider[];
  /** What the engine notes a user by (a file's `uploadedBy`); an upload needs it. */
  userId?: (user: U) => string;
};

/** A domain with what only the engine knows. A backend runs it: `inMemory()`, `connect()`. */
function defineEngine<
  M extends EntityMap,
  X extends FilterDefinition,
  A extends string,
  U,
  C extends string,
  const H extends readonly Handler<string, U>[] = readonly [],
>(
  options: EngineOptions<M, X, A, U, C, H> & ([A] extends [never] ? unknown : { handlers: unknown }),
): Engine<M, X, A, U, C> {
  const { domain, access, rules = [], provided = [], userId } = options;
  const handlers = (options.handlers ?? []) as unknown as readonly Handler[];

  const known = (entity: string) => {
    if (!Object.hasOwn(domain.model.entities, entity)) {
      throw new Error(`The entity "${entity}" is not in the model.`);
    }

    return entity;
  };

  const engine: Engine<M, X, A, U, C> = Object.freeze({
    domain,
    handlers: once('handlers of', handlers.map((each) => [each.key, each])),
    rules: rules.filter(({ entity }) => known(entity)),
    access: once('rights for', access.flatMap(({ entities, rights }) => entities.map((each) => [known(each), rights]))),
    provided: once('provided values of', provided.map(({ entity, values }) => [known(entity), values])),
    ...(userId === undefined ? {} : { userId }),
  });

  checkEngine(engine as unknown as Engine);

  return engine;
}

function once<V>(what: string, entries: readonly (readonly [string, V])[]): ReadonlyMap<string, V> {
  const all = new Map(entries);

  if (all.size < entries.length) {
    const twice = entries.find(([name], index) => entries.findIndex(([each]) => each === name) < index);

    throw new Error(`There are two: ${what} "${twice?.[0]}".`);
  }

  return all;
}

// What the compiler does not see, or was told wrong.
function checkEngine({ domain, handlers, access, provided }: Engine): void {
  for (const [entity, actions] of Object.entries(domain.actions)) {
    for (const action of Object.values(actions)) {
      if (!handlers.has(actionKey(action))) {
        throw new Error(`The action "${entity}.${action.name}" has no handler.`);
      }
    }
  }

  for (const [entity, formulas] of Object.entries(domain.formulas)) {
    for (const [field, { kind }] of Object.entries(formulas)) {
      const isGiven = provided.get(entity)?.[field] !== undefined;

      if ((kind === 'provided') !== isGiven) {
        throw new Error(`The entity "${entity}": "${field}" ${isGiven ? 'has a formula' : 'is provided by nobody'}.`);
      }
    }
  }

  // The entity whose records say the rights of an entity's.
  const parentOf = (entity: string) => {
    const as = access.get(entity)?.as;

    return as === undefined ? undefined : targetOf(fieldAt(domain.model, entity, as));
  };

  for (const [entity, { as, fields = {}, actions = {}, openFields = [] }] of access) {
    if (as !== undefined && parentOf(entity) === undefined) {
      throw new Error(`The rights for "${entity}": "${as}" is no relation.`);
    }

    // A record would be asked for its own rights, without an end.
    for (let parent = parentOf(entity), seen = [entity]; parent !== undefined; parent = parentOf(parent)) {
      if (seen.includes(parent)) {
        throw new Error(`The rights for "${entity}": \`as\` leads back to "${parent}", so nobody says them.`);
      }

      seen.push(parent);
    }

    for (const name of Object.keys(actions)) {
      if (!Object.hasOwn(domain.actions[entity] ?? {}, name)) {
        throw new Error(`The rights for "${entity}": it has no action "${name}".`);
      }
    }

    for (const [name, { read }] of Object.entries(fields)) {
      const field = fieldAt(domain.model, entity, name);

      if (read !== undefined && !field.restricted) {
        throw new Error(`The rights for "${entity}": "${name}" is not restricted, so its readers cannot be said.`);
      }
    }

    for (const name of openFields) {
      if (fieldAt(domain.model, entity, name).restricted) {
        throw new Error(`The rights for "${entity}": "${name}" is restricted, so it is not open.`);
      }
    }
  }
}
