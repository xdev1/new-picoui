import type {
  Access,
  AnyEntity,
  Complete,
  Domain,
  EntityMap,
  Fields,
  FilterDefinition,
  Handler,
  HandlerData,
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
  Server,
  ValuesProvider,
} from '../api/index.js';
import { fieldAt } from '../reading/paths.js';

export { defineServer, provide, serverFor };

type ActionOf<E extends AnyEntity, N extends string, P extends Fields> = {
  readonly kind: 'action';
  readonly entity: E;
  readonly name: N;
  readonly params: P;
};

type RuleData<M extends EntityMap, X extends FilterDefinition, E extends AnyEntity, U> = {
  /** The record as it is after the change; before it goes, for `onRemove`. */
  readonly record: RecordOf<E>;
  /** Who asked for the change this is a part of; `undefined`: the server's own code. */
  readonly user: U | undefined;
  readonly tx: Records<M, X>;
  readonly reject: Reject<E>;
};

const ruleOf = <U>(kind: RuleKind, { name: entity }: AnyEntity, run: Rule['run']): Rule<U> =>
  Object.freeze({ kind, entity, run });

/**
 * What the server's code is written with, for the app's own type of a user:
 *
 * ```ts
 * const { allow, handle, onCreate, onSave, onRemove } = serverFor<User>();
 *
 * allow(domain, board, { read: () => true, write: ({ user }) => user.isAdmin });
 * ```
 */
function serverFor<U>() {
  return Object.freeze({
    /** Who may do what with the records of an entity, or of several. */
    allow: <M extends EntityMap, X extends FilterDefinition, A extends string, E extends AnyEntity>(
      _domain: Domain<M, X, A>,
      entities: E | readonly E[],
      rights: RightsOf<M, NoInfer<E>, A, U> | RightsFor<M, NoInfer<E>, A, U>,
    ): Access<U> =>
      Object.freeze({
        entities: (Array.isArray(entities) ? entities as readonly E[] : [entities as E]).map(({ name }) => name),
        rights: rights as unknown as RightsData,
      }),

    /** Carries an action out, within a transaction: all it changes is saved, or nothing. */
    handle: <
      M extends EntityMap,
      X extends FilterDefinition,
      A extends string,
      E extends AnyEntity,
      N extends string,
      P extends Fields,
    >(
      _domain: Domain<M, X, A>,
      action: ActionOf<E, N, P>,
      run: (data: HandlerData<M, X, E, P, U>) => unknown,
    ): Handler<`${NameOf<E>}.${N}`, U> =>
      Object.freeze({ key: `${action.entity.name}.${action.name}` as `${NameOf<E>}.${N}`, action, handle: run }),

    /** What a new record brings along, within its transaction. */
    onCreate: <M extends EntityMap, X extends FilterDefinition, A extends string, E extends AnyEntity>(
      _domain: Domain<M, X, A>,
      entity: E,
      run: (data: RuleData<M, X, E, U>) => unknown,
    ): Rule<U> => ruleOf('create', entity, run),

    /** What a new or changed record brings along; `before` is `undefined` for a new one. */
    onSave: <M extends EntityMap, X extends FilterDefinition, A extends string, E extends AnyEntity>(
      _domain: Domain<M, X, A>,
      entity: E,
      run: (data: RuleData<M, X, E, U> & { readonly before: RecordOf<E> | undefined }) => unknown,
    ): Rule<U> => ruleOf('save', entity, run),

    /** What a record that is deleted brings along, also one that goes with another. */
    onRemove: <M extends EntityMap, X extends FilterDefinition, A extends string, E extends AnyEntity>(
      _domain: Domain<M, X, A>,
      entity: E,
      run: (data: RuleData<M, X, E, U>) => unknown,
    ): Rule<U> => ruleOf('remove', entity, run),
  });
}

/** The values of an entity's `provided()` fields, each asked when a record is read. */
function provide<M extends EntityMap, X extends FilterDefinition, A extends string, E extends AnyEntity>(
  _domain: Domain<M, X, A>,
  { name: entity }: E,
  values: ProvidedValues<M, X, E>,
): ValuesProvider {
  return Object.freeze({ entity, values: values as ValuesProvider['values'] });
}

type ServerOptions<
  M extends EntityMap,
  X extends FilterDefinition,
  A extends string,
  U,
  H extends readonly Handler<string, U>[],
> = {
  domain: Domain<M, X, A>;
  /** Who may do what: what no entity's rights allow is forbidden. */
  access: readonly Access<U>[];
  /** One for each action. */
  handlers?: H & Complete<A, H[number]['key'], 'no handler for'>;
  /** Called in this order. */
  rules?: readonly Rule<U>[];
  provided?: readonly ValuesProvider[];
  /** What the server notes a user by (a file's `uploadedBy`); an upload needs it. */
  userId?: (user: U) => string;
};

/** A domain with what only the server knows. A backend runs it: `inMemory(server)`. */
function defineServer<
  M extends EntityMap,
  X extends FilterDefinition,
  A extends string,
  U,
  const H extends readonly Handler<string, U>[] = readonly [],
>(
  options: ServerOptions<M, X, A, U, H> & ([A] extends [never] ? unknown : { handlers: unknown }),
): Server<M, X, A, U> {
  const { domain, access, rules = [], provided = [], userId } = options;
  const handlers = (options.handlers ?? []) as unknown as readonly Handler[];

  const known = (entity: string) => {
    if (!Object.hasOwn(domain.model.entities, entity)) {
      throw new Error(`The entity "${entity}" is not in the model.`);
    }

    return entity;
  };

  const server: Server<M, X, A, U> = Object.freeze({
    domain,
    handlers: once('handlers of', handlers.map((each) => [each.key, each])),
    rules: rules.filter(({ entity }) => known(entity)),
    access: once('rights for', access.flatMap(({ entities, rights }) => entities.map((each) => [known(each), rights]))),
    provided: once('provided values of', provided.map(({ entity, values }) => [known(entity), values])),
    ...(userId === undefined ? {} : { userId }),
  });

  checkServer(server as unknown as Server);

  return server;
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
function checkServer({ domain, handlers, access, provided }: Server): void {
  for (const [entity, actions] of Object.entries(domain.actions)) {
    for (const name of Object.keys(actions)) {
      if (!handlers.has(`${entity}.${name}`)) {
        throw new Error(`The action "${entity}.${name}" has no handler.`);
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

  for (const [entity, { as, fields = {}, openFields = [] }] of access) {
    if (as !== undefined && fieldAt(domain.model, entity, as).target === undefined) {
      throw new Error(`The rights for "${entity}": "${as}" is no relation.`);
    }

    for (const [name, { read }] of Object.entries(fields)) {
      if (read !== undefined && !fieldAt(domain.model, entity, name).restricted) {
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
