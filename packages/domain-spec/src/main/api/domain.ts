import type { CheckedCondition } from './checked.js';
import type { Condition, Existence, OwnRef, WhereTree, WhereWithRefs } from './conditions.js';
import type {
  AnyEntity,
  At,
  EntityMap,
  FieldName,
  InModel,
  Model,
  NameOf,
  Path,
  PathSecret,
  RelationName,
  SeenRecordOf,
  TargetName,
} from './entity.js';
import type { ComputedKeys, Field, Fields, FieldValue, PresenceIn, RestrictedKeys } from './fields.js';
import type { Id } from './values.js';

export type {
  Action,
  ActionKey,
  ActionTarget,
  AnyAction,
  CheckDefinition,
  ChoicesDefinition,
  ChoicesFor,
  Complete,
  Derived,
  Domain,
  DomainAction,
  DomainData,
  DomainFilter,
  DomainFormula,
  FilterDefinition,
  FilterType,
  Formula,
  FormulaData,
  FormulasDefinition,
  FormulasOf,
  NeedsFormulas,
  Provided,
  RestrictedField,
  SearchDefinition,
  Through,
};

/** A formula of other records, which a database can compute. */
type OtherRecords =
  | { readonly kind: 'count'; readonly entity: string; readonly by: string; readonly where?: Condition }
  | {
    readonly kind: 'sum' | 'min' | 'max' | 'first' | 'collect';
    readonly entity: string;
    /** The relation that points to the record. */
    readonly by: string;
    /** The field whose values it takes. */
    readonly of: string;
    readonly where?: Condition;
  };

/** A formula as it is read at run time. */
type FormulaData =
  | OtherRecords
  | { readonly kind: 'through'; readonly path: string }
  | { readonly kind: 'derived'; readonly compute: (record: never) => unknown }
  | { readonly kind: 'provided' };

declare const formula: unique symbol;

/** A value of other records: those whose relation is an `Of`, giving a `V`, a restricted one with `S`. */
type Formula<Of, V, S extends boolean = false> = OtherRecords & {
  readonly [formula]: { readonly of: (value: Of) => void; readonly value: V; readonly secret: S };
};

/** A value of the record itself, by a function that runs everywhere. */
type Derived<R, V> = { readonly kind: 'derived'; readonly compute: (record: R) => V };

/** A value of a related record. */
type Through<P extends string> = { readonly kind: 'through'; readonly path: P };

/** A value the engine computes in its own way. */
type Provided = { readonly kind: 'provided' };

type RestrictedField<E extends AnyEntity, K> = K extends RestrictedKeys<E['fields']> ? true : false;

// The paths whose value fits; a restricted one only for a field that is restricted itself.
type PathsTo<M extends EntityMap, E extends AnyEntity, V, S> = {
  [P in Path<M, E>]: At<M, E, P> extends V ? (PathSecret<M, E, P> extends true ? (S extends true ? P : never) : P)
    : never;
}[Path<M, E>];

type Expected<F extends Field> = PresenceIn<F> extends 'optional' ? FieldValue<F> | undefined : FieldValue<F>;

/** A formula for each computed field of an entity. */
type FormulasOf<M extends EntityMap, E extends AnyEntity> = {
  readonly [K in ComputedKeys<E['fields']> & string]:
    | Formula<Id<NameOf<E>>, Expected<E['fields'][K]>, RestrictedField<E, K> extends true ? boolean : false>
    | Derived<SeenRecordOf<E>, Expected<E['fields'][K]>>
    // The other record may be missing, so it is nothing for a value that is always there.
    | (PresenceIn<E['fields'][K]> extends 'required' ? never
      : Through<PathsTo<M, E, FieldValue<E['fields'][K]>, RestrictedField<E, K>>>)
    | Provided;
};

type FormulasDefinition<N extends string = string> = {
  readonly entity: N;
  readonly formulas: Readonly<Record<string, FormulaData>>;
};

/** The fields a typed text is looked for in. */
type SearchDefinition = { readonly entity: string; readonly paths: readonly string[] };

/** What a filter's value is: an id or a value type. */
type FilterType<V> = { of(value: never): V; parse(value: unknown): unknown };

declare const filterValue: unique symbol;

type FilterDefinition<N extends string = string, X extends string = string, V = unknown> = {
  readonly entity: N;
  readonly name: X;
  readonly type: FilterType<unknown>;
  readonly condition: Condition;
  readonly [filterValue]?: V;
};

type Target<M extends EntityMap, E extends AnyEntity, K extends FieldName<E>> = M[TargetName<M, E['fields'][K]>];

/** Per relation, which records it may point to. */
type ChoicesFor<M extends EntityMap, E extends AnyEntity> = {
  readonly [K in RelationName<M, E>]?: (
    refs: { own: OwnRef<M, Target<M, E, K>>; from: OwnRef<M, E> },
  ) => WhereTree<WhereWithRefs<Target<M, E, K>> | Existence>;
};

type ChoicesDefinition = { readonly entity: string; readonly choices: Readonly<Record<string, Condition>> };

/** A check of several fields; its name is the key of its text. */
type CheckDefinition = {
  readonly entity: string;
  readonly name: string;
  readonly fields: readonly string[];
  readonly test: (values: never) => boolean;
};

/** What an action is run with: a record of its entity, or the entity as a whole. */
type ActionTarget = 'record' | 'entity';

/** What is done with a record besides creating, changing and deleting it, or with its entity as a whole. */
type Action<
  E extends AnyEntity = AnyEntity,
  X extends string = string,
  P extends Fields = Fields,
  R extends Fields = Fields,
  O extends ActionTarget = ActionTarget,
> = {
  readonly kind: 'action';
  readonly entity: E;
  readonly name: X;
  readonly on: O;
  readonly params: P;
  /** What it gives back; without fields, nothing. */
  readonly result: R;
  /** Whether it is possible for a record as it is. */
  readonly when?: Condition;
};

/** An action of any entity. */
type AnyAction = {
  readonly kind: 'action';
  readonly entity: AnyEntity;
  readonly name: string;
  readonly on: ActionTarget;
  readonly params: Fields;
  readonly result: Fields;
  readonly when?: Condition;
};

/** An action in the types: `meeting.cancel` of a record, `meeting:import` of the entity. */
type ActionKey<A> = A extends {
  readonly entity: infer E;
  readonly name: infer X extends string;
  readonly on: infer O;
} ? (O extends 'entity' ? `${NameOf<E>}:${X}` : `${NameOf<E>}.${X}`)
  : never;

/** Entities with computed fields. */
type NeedsFormulas<M extends EntityMap> = {
  [N in keyof M & string]: [ComputedKeys<M[N]['fields']>] extends [never] ? never : N;
}[keyof M & string];

/** Nothing when all that is needed is there, else an object that names what is missing, for the compiler's message. */
type Complete<Need, Have, Message extends string> = [Exclude<Need, Have>] extends [never] ? unknown
  : { readonly [K in Message]: Exclude<Need, Have> };

type ByEntity<T> = Readonly<Record<string, T>>;

type WithChecked<F> = F extends OtherRecords ? Omit<F, 'where'> & { readonly where?: CheckedCondition } : F;

/** A formula of a domain: its condition is checked. */
type DomainFormula = WithChecked<FormulaData>;

/** A filter of a domain: its condition is checked. */
type DomainFilter = Pick<FilterDefinition, 'entity' | 'name' | 'type'> & { readonly condition: CheckedCondition };

/** An action of a domain: its condition is checked. */
type DomainAction = Omit<AnyAction, 'when'> & { readonly when?: CheckedCondition };

/** A domain as it is read at run time: everything by the entity's name, every condition checked. */
type DomainData = {
  readonly kind: 'domain';
  readonly model: Model;
  readonly formulas: ByEntity<Readonly<Record<string, DomainFormula>>>;
  readonly search: ByEntity<readonly string[]>;
  readonly filters: ByEntity<Readonly<Record<string, DomainFilter>>>;
  readonly choices: ByEntity<Readonly<Record<string, CheckedCondition>>>;
  readonly checks: ByEntity<readonly CheckDefinition[]>;
  readonly actions: ByEntity<Readonly<Record<string, DomainAction>>>;
  /** The codes a rule or a handler refuses with, as the app named them. */
  readonly errors: readonly string[];
  /** Every code of what can be wrong: the built-in ones, the checks' names, the `errors`. Each has a text. */
  readonly codes: readonly string[];
};

declare const known: unique symbol;

/**
 * The business of an app: `M` its entities, `F` its filters, `A` its actions (`meeting.cancel`),
 * `C` the codes its rules refuse with.
 */
type Domain<
  M extends EntityMap = EntityMap,
  F extends FilterDefinition = FilterDefinition,
  A extends string = string,
  C extends string = string,
> = DomainData & {
  /** The entities, each knowing the others: what the views take. */
  readonly entities: { readonly [N in keyof M]: InModel<M, M[N], F, A> };
  readonly [known]?: { readonly filters: F; readonly actions: A; readonly codes: C };
};
