import type { FieldMap, FieldPath, RecordValuesOf, ValueOf, ValuesOf } from './fields.js';
import type { RecordStore, StoredRecord } from './rules.js';

export type {
  ActionConfirm,
  ActionSpec,
  ActionTarget,
  AmongContext,
  AmongQuery,
  AmongResult,
  AnyAction,
  AnyEntity,
  BaseRecord,
  EntitySpec,
  FieldCondition,
  FindQuery,
  FindResult,
  FindSort,
  LinkSides,
  ParamsOf,
  RecordLoader,
  RecordOf,
  RecordRef,
  RecordRights,
  SortDirection,
  WhereOf,
};

/**
 * An entity: its fields, its record's title field, and what else the backend knows of it (`entity()`, `link()`). `N`
 * is its name, `F` its fields, `T` its title field, `X` its filters besides the fields.
 */
type EntitySpec<
  N extends string = string,
  F extends FieldMap = FieldMap,
  T extends string = string,
  X extends FieldMap = FieldMap,
> = {
  readonly kind: 'entity';
  readonly name: N;
  readonly fields: F;
  /** The field whose value names a record (its links, crumbs, questions); `''` for a link. */
  readonly title: T;
  /** Filters the backend knows besides the fields, by name. */
  readonly filters: X;
  /** The parent field within which the records have an order of their own. */
  readonly order?: string;
  /** A record that is a file. */
  readonly file: boolean;
  /** A link's two sides (the names of its two relation fields), in place of a module of its own. */
  readonly link?: LinkSides;
  /** The fields a search looks in. */
  readonly search: readonly string[];
  /** The fields the records are sorted by without a sort of their own. */
  readonly sort?: string;
  /** Choices of records of relation fields limited by the record's values, by field: a query of the other entity. */
  readonly among: Readonly<Record<string, AmongQuery>>;
};

type AmongResult = Readonly<Record<string, unknown>> | Promise<Readonly<Record<string, unknown>>>;

/** Loads a record while a form is filled in. */
type RecordLoader = <E extends AnyEntity>(entity: E, id: string) => Promise<RecordOf<E>>;

/** The context of an `among` query. */
type AmongContext = { readonly get: RecordLoader };

// A method's type: its parameters are compared both ways, so an entity's own query is one of any entity's.
type AmongQuery = {
  query(values: Readonly<Record<string, unknown>>, context: AmongContext): AmongResult;
}['query'];

/** Any entity. */
type AnyEntity = EntitySpec<string, FieldMap, string, FieldMap>;

/** A link's two relation fields. */
type LinkSides = readonly [string, string];

/** What every record has besides its values. */
type BaseRecord = {
  readonly id: string;
  /** Changes with each save: an update with an older one is a conflict. */
  readonly version: string;
  /** What the user may do with it (the server's rights): `edit`, `remove`, each action by its name. */
  readonly can: RecordRights;
  /** The records its relation fields point to, with their titles: for links and labels. */
  readonly refs: Readonly<Record<string, readonly RecordRef[]>>;
};

type RecordRights = Readonly<Record<string, boolean>>;

/** Another record, by its entity's name, its id and its title. */
type RecordRef = { readonly entity: string; readonly id: string; readonly title: string };

/** A record of an entity: its values (the computed ones too) and its id, version and rights. */
type RecordOf<E extends AnyEntity> = RecordValuesOf<E['fields']> & BaseRecord;

type SortDirection = 'asc' | 'desc';

type FindSort<E extends AnyEntity> = { readonly field: FieldPath<E['fields']>; readonly direction: SortDirection };

/**
 * A condition on a field by its value's type: the value itself (equal; a list: has one of them), `{ empty }`, a text's
 * `{ contains }` or `{ startsWith }`, a number's, a date's or a time's `{ min, max }` (both inclusive), a choice's or a
 * relation's `{ in }`.
 */
type FieldCondition<V> =
  | V
  | { readonly empty: boolean }
  | (V extends string ? { readonly contains: string } | { readonly startsWith: string } | { readonly in: readonly V[] }
    : V extends number | Temporal.PlainDate | Temporal.PlainDateTime | Temporal.PlainTime | Temporal.ZonedDateTime
      ? { readonly min?: V; readonly max?: V }
    : never);

type GroupFields<S> = S extends { readonly kind: 'group'; readonly fields?: infer G } ? G : never;

type PathValue<F, P> = P extends `${infer G}.${infer K}`
  ? G extends keyof F ? ValueOf<GroupFields<F[G]>[K & keyof GroupFields<F[G]>]>
  : never
  : P extends keyof F ? ValueOf<F[P]>
  : never;

/** The conditions of a query by field path, and by the entity's filters. */
type WhereOf<E extends AnyEntity> =
  & { readonly [P in FieldPath<E['fields']>]?: FieldCondition<NonNullable<PathValue<E['fields'], P>>> }
  & { readonly [K in keyof E['filters']]?: FieldCondition<NonNullable<ValueOf<E['filters'][K]>>> };

/** What `find` looks for: conditions, a text, a sort, a window of records. */
type FindQuery<E extends AnyEntity> = {
  readonly where?: WhereOf<E>;
  /** A text in the searchable fields. */
  readonly search?: string;
  readonly sort?: readonly FindSort<E>[];
  readonly page?: { readonly offset: number; readonly limit: number };
};

/** What `find` found: a page of records, how many match in all, and whether the user may create one. */
type FindResult<E extends AnyEntity> = {
  readonly records: readonly RecordOf<E>[];
  readonly total: number;
  readonly can: { readonly create: boolean };
};

/** An action asks first: `true`, or `'critical'` with the danger button. */
type ActionConfirm = boolean | 'critical';

/** What an action is done on: one record, several (a table's selection), or none (the module's toolbar). */
type ActionTarget = 'one' | 'many' | 'none';

/** An action of the business besides New, Edit and Delete (`action()`). */
type ActionSpec<E extends AnyEntity = AnyEntity, P extends FieldMap = FieldMap> = {
  readonly kind: 'action';
  readonly entity: E;
  readonly name: string;
  /** Asked in a form dialog first. */
  readonly params?: P;
  readonly confirm: ActionConfirm;
  readonly target: ActionTarget;
  /** The entities to refresh afterwards. */
  readonly changes: readonly AnyEntity[];
  /** Whether the record's state allows it. */
  when?(record: RecordOf<E>): boolean;
  /**
   * What it does, on whatever backend: the record's changed values (or nothing), or changes through `records`. Called
   * per record; once without one for the target `none`.
   */
  run?(record: StoredRecord<E>, params: ValuesOf<P>, records: RecordStore): Partial<ValuesOf<E['fields']>> | void;
};

/** Any action. */
type AnyAction = ActionSpec<AnyEntity, FieldMap>;

/** An action's parameters. */
type ParamsOf<A> = A extends ActionSpec<AnyEntity, infer P> ? ValuesOf<P> : never;
