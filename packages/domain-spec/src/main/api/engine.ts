import type { Existence, OwnRef, WhereOf, WhereTree } from './conditions.js';
import type { ActionName, EntityActionName, InitialValues, Records } from './data.js';
import type { AnyAction, Domain, FilterDefinition } from './domain.js';
import type { AnyEntity, EntityMap, FieldName, RecordOf, RelationName } from './entity.js';
import type { ComputedKeys, Fields, FieldValue, PresenceIn, RestrictedKeys, Values } from './fields.js';

export type {
  Access,
  Answer,
  AnyRecords,
  Engine,
  Handler,
  HandlerData,
  ProvidedValues,
  Reject,
  RightsData,
  RightsFor,
  RightsOf,
  Rule,
  RuleKind,
  SeedRecord,
  Seeds,
  ValuesProvider,
};

// For whose type of a user something is.
declare const userType: unique symbol;

/**
 * Refuses a change, with a code (the key of its text, one of the domain's `errors`) at a field;
 * `''`: at the whole record.
 */
type Reject<E extends AnyEntity, C extends string = string> = (
  field: FieldName<E> | '',
  code: C,
  params?: Readonly<Record<string, unknown>>,
) => never;

// The engine's own code as it is called at run time.
type AnyRecords = Records<EntityMap, FilterDefinition>;

type HandlerData<
  M extends EntityMap,
  X extends FilterDefinition,
  E extends AnyEntity,
  P extends Fields,
  U,
  C extends string = string,
> = {
  /** The record it is run with; none for an action of the entity as a whole. */
  readonly record: RecordOf<E>;
  /** Who runs the action; `undefined`: the engine's own code. */
  readonly user: U | undefined;
  readonly params: Values<P>;
  /** The business's day, the same throughout the change. */
  readonly today: Temporal.PlainDate;
  readonly tx: Records<M, X>;
  readonly reject: Reject<E, C>;
};

/** What carries an action out. */
type Handler<K extends string = string, U = never> = {
  readonly key: K;
  readonly action: AnyAction;
  readonly handle: (data: never) => unknown;
  readonly [userType]?: (user: U) => void;
};

type RuleKind = 'beforeSave' | 'create' | 'save' | 'remove';

/** What a change brings along, or why it is refused. */
type Rule<U = never> = {
  readonly kind: RuleKind;
  readonly entity: string;
  readonly run: (data: never) => unknown;
  readonly [userType]?: (user: U) => void;
};

/**
 * Yes or no, or for which records: `own` is a field of the record that is asked for, for an
 * `exists()`.
 */
type Answer<M extends EntityMap, E extends AnyEntity, U> = (
  data: { readonly user: U; readonly own: OwnRef<M, E> },
) => boolean | WhereTree<WhereOf<M, E> | Existence>;

type FieldRights<M extends EntityMap, E extends AnyEntity, U> = {
  readonly [K in FieldName<E>]?: K extends RestrictedKeys<E['fields']>
    ? { readonly read?: Answer<M, E, U>; readonly write?: Answer<M, E, U> }
    : { readonly write?: Answer<M, E, U> };
};

// Without any action, `{}` would take each name.
type ActionRights<M extends EntityMap, E extends AnyEntity, A extends string, U> =
  [ActionName<E, A> | EntityActionName<E, A>] extends [never] ? Readonly<Record<string, never>>
    : { readonly [K in ActionName<E, A> | EntityActionName<E, A>]?: Answer<M, E, U> };

/** Who may do what with an entity's records; what is not said is forbidden. */
type RightsOf<M extends EntityMap, E extends AnyEntity, A extends string, U> = {
  readonly read?: Answer<M, E, U>;
  /** Create, change, move and delete; only a record that may be read, too. */
  readonly write?: Answer<M, E, U>;
  /** Who may create one, where not all who may `write`, or others. */
  readonly create?: Answer<M, E, U>;
  /** Who may change and move one, likewise. */
  readonly update?: Answer<M, E, U>;
  /** Who may delete one, likewise. */
  readonly remove?: Answer<M, E, U>;
  readonly actions?: ActionRights<M, E, A, U>;
  /** Who may change a field, where fewer may than the record; who may see a restricted one. */
  readonly fields?: FieldRights<M, E, U>;
  /** What everybody sees where another record names this one, also without the right to read it. */
  readonly openFields?: readonly Exclude<FieldName<E>, RestrictedKeys<E['fields']>>[];
};

/**
 * The rights of the record a relation names: who may change that one (`update`) may create,
 * change and delete these, and run their actions.
 */
type RightsFor<M extends EntityMap, E extends AnyEntity, A extends string, U> =
  & { readonly as: RelationName<M, E> }
  & Pick<RightsOf<M, E, A, U>, 'actions' | 'fields' | 'openFields'>;

type AnyAnswer = (data: never) => unknown;

/** An entity's rights as they are read at run time. */
type RightsData = {
  readonly as?: string;
  readonly read?: AnyAnswer;
  readonly write?: AnyAnswer;
  readonly create?: AnyAnswer;
  readonly update?: AnyAnswer;
  readonly remove?: AnyAnswer;
  readonly actions?: Readonly<Record<string, AnyAnswer>>;
  readonly fields?: Readonly<Record<string, { readonly read?: AnyAnswer; readonly write?: AnyAnswer }>>;
  readonly openFields?: readonly string[];
};

type Access<U = never> = {
  readonly entities: readonly string[];
  readonly rights: RightsData;
  readonly [userType]?: (user: U) => void;
};

/** The values of `provided()` fields. What they get and find is without such values. */
type ProvidedValues<M extends EntityMap, X extends FilterDefinition, E extends AnyEntity> = {
  readonly [K in ComputedKeys<E['fields']> & string]?: (
    data: { readonly record: RecordOf<E>; readonly tx: Pick<Records<M, X>, 'find' | 'get'> },
  ) => ProvidedValue<E['fields'][K]> | Promise<ProvidedValue<E['fields'][K]>>;
};

type ProvidedValue<F extends Fields[string]> = PresenceIn<F> extends 'optional' ? FieldValue<F> | undefined
  : FieldValue<F>;

type ValuesProvider = {
  readonly entity: string;
  readonly values: Readonly<Record<string, (data: never) => unknown>>;
};

/**
 * A domain with what only the engine knows, `C` the codes its own code refuses with; any backend
 * runs it.
 */
type Engine<
  M extends EntityMap = EntityMap,
  X extends FilterDefinition = FilterDefinition,
  A extends string = string,
  U = never,
  C extends string = string,
> = {
  readonly domain: Domain<M, X, A, C>;
  readonly handlers: ReadonlyMap<string, Handler>;
  readonly rules: readonly Rule[];
  readonly access: ReadonlyMap<string, RightsData>;
  readonly provided: ReadonlyMap<string, ValuesProvider['values']>;
  /** What the engine notes a user by (a file's `uploadedBy`). */
  readonly userId?: (user: U) => string;
};

/** A record a backend starts with, by an id of its own; also with what only the engine sets. */
type SeedRecord<E extends AnyEntity> = { readonly id?: string } & InitialValues<E['fields']>;

type Seeds = { readonly entity: string; readonly records: readonly Readonly<Record<string, unknown>>[] };
