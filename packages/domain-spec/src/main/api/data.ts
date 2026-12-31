import type { WhereOf, WhereTree } from './conditions.js';
import type { AnyAction, Domain, FilterDefinition } from './domain.js';
import type {
  AnyEntity,
  EntityMap,
  FieldName,
  NameOf,
  Path,
  RecordOf,
  RelationName,
  SeenRecordOf,
  Sort,
  TargetName,
} from './entity.js';
import type { Fields, FieldValue, FreeKeys, InnerOf, PresenceIn, Values, WritableKeys } from './fields.js';
import type { Id, Problem } from './values.js';

export type {
  About,
  ActionName,
  Changes,
  ChoicesQuery,
  Data,
  Draft,
  EntityActionName,
  EntityRights,
  FilePath,
  FileValue,
  FiltersOf,
  Include,
  InitialValues,
  Page,
  Params,
  Place,
  Query,
  Records,
  Related,
  ResultOf,
  Rights,
  UploadOptions,
  UserChanges,
  UserInitialValues,
  UserRecord,
  WriteError,
  WriteResult,
};

/**
 * Why a write was refused, in the order it is asked: `malformed`, `notFound`, `forbidden`,
 * `conflict`, `notPossible`, `invalid`. The network and bugs throw.
 */
type WriteError =
  /**
   * What was asked is no request of this domain: the client's mistake, not the user's. `at` is its
   * place (`changes.titel`). Only from a backend elsewhere: in process it is thrown (`QueryError`).
   */
  | { readonly kind: 'malformed'; readonly code: string; readonly at: string }
  /** Something is wrong with the values, each at its field. */
  | { readonly kind: 'invalid'; readonly problems: readonly Problem[] }
  /** Somebody else changed the record since it was read. */
  | { readonly kind: 'conflict' }
  | { readonly kind: 'forbidden' }
  /**
   * The record does not allow it as it is: `state` (an action's `when`), `inUse` (others point to it; `params.entity`
   * is theirs).
   */
  | { readonly kind: 'notPossible'; readonly code: 'state' }
  | {
    readonly kind: 'notPossible';
    readonly code: 'inUse';
    /** Who points to it: their entity, and how many of them. */
    readonly params: { readonly entity: string; readonly count: number };
  }
  /** It is not there, or this user may not see it. */
  | { readonly kind: 'notFound' };

type WriteResult<V> = { readonly ok: true; readonly value: V } | { readonly ok: false; readonly error: WriteError };

/** The fields a new record needs: required ones without a default. */
type NeededKeys<F extends Fields> = {
  [K in FreeKeys<F>]: PresenceIn<F[K]> extends 'required' ? K : never;
}[FreeKeys<F>];

/** What changes; a field that is not named stays, `undefined` empties one. */
type Changes<F extends Fields> = {
  readonly [K in FreeKeys<F>]?: PresenceIn<F[K]> extends 'optional' ? FieldValue<F[K]> | undefined : FieldValue<F[K]>;
};

/** A record's values while it is made or changed: not checked yet, so any may be missing. */
type Draft<F extends Fields> = { readonly [K in FreeKeys<F>]?: FieldValue<F[K]> | undefined };

/** What a new record gets; a field that is not named has its default. */
type InitialValues<F extends Fields> = { readonly [K in NeededKeys<F>]: FieldValue<F[K]> } & Changes<F>;

/** What a user changes: not a read-only field, which only the engine sets. */
type UserChanges<F extends Fields> = Pick<Changes<F>, WritableKeys<F> & keyof Changes<F>>;

/** What a user gives a new record: not a read-only field, which only the engine sets. */
type UserInitialValues<F extends Fields> =
  & { readonly [K in NeededKeys<F> & WritableKeys<F>]: FieldValue<F[K]> }
  & UserChanges<F>;

/** Per relation, the fields that are needed of the other record. */
type Include<M extends EntityMap, E extends AnyEntity> = {
  readonly [K in RelationName<M, E>]?: readonly FieldName<M[TargetName<M, E['fields'][K]>]>[];
};

type RecordAs<E extends AnyEntity, Seen> = Seen extends true ? SeenRecordOf<E> : RecordOf<E>;

type RelatedRecord<M extends EntityMap, E extends AnyEntity, K extends keyof E['fields'], I, Seen> =
  & { readonly id: Id<TargetName<M, E['fields'][K]> & string> }
  & (I extends readonly (infer Q)[]
    ? Pick<RecordAs<M[TargetName<M, E['fields'][K]>], Seen>, Q & keyof RecordAs<M[TargetName<M, E['fields'][K]>], Seen>>
    : unknown);

/** The related records a query asked for; one the user may not see is not there. */
type Related<M extends EntityMap, E extends AnyEntity, I, Seen> = {
  readonly related: {
    readonly [K in keyof I & FieldName<E>]: FieldValue<E['fields'][K]> extends readonly unknown[]
      ? readonly RelatedRecord<M, E, K, I[K], Seen>[]
      : RelatedRecord<M, E, K, I[K], Seen> | undefined;
  };
};

type FiltersOf<X extends FilterDefinition, E extends AnyEntity> = {
  readonly [D in Extract<X, { readonly entity: NameOf<E> }> as D['name']]?: D extends
    FilterDefinition<string, string, infer V> ? V
    : never;
};

type Query<M extends EntityMap, E extends AnyEntity, I, X extends FilterDefinition> = {
  /**
   * By path, and the entity's filters by their names; all of them hold. Or these combined (`and()`,
   * `or()`, `not()`).
   */
  readonly where?: WhereTree<WhereOf<M, E> & FiltersOf<X, E>>;
  /** A typed text: each of its words is in one of the entity's `search` fields. */
  readonly search?: string;
  /**
   * Without one: their entity's `sort`, then their places (its `order`), else as they were created.
   */
  readonly sort?: Sort<Path<M, E>>;
  readonly page?: { readonly offset: number; readonly limit: number };
  readonly include?: I;
};

type Page<R> = {
  readonly records: readonly R[];
  /** Of all pages. */
  readonly total: number;
};

/** The names of the actions of an entity's records, of a domain's `meeting.cancel`. */
type ActionName<E extends AnyEntity, A extends string> = A extends `${NameOf<E>}.${infer X}` ? X : never;

/** The names of the actions of an entity as a whole, of a domain's `meeting:import`. */
type EntityActionName<E extends AnyEntity, A extends string> = A extends `${NameOf<E>}:${infer X}` ? X : never;

/** What this user may do with an entity: create a record like those asked for, and its own actions. */
type EntityRights<E extends AnyEntity, A extends string> =
  & { readonly create: boolean }
  & { readonly [X in EntityActionName<E, A>]: boolean };

/** What an action gives back; nothing where it names no result. */
type ResultOf<R extends Fields> = [keyof R] extends [never] ? undefined : Values<R>;

type ActionOn<O, E extends AnyEntity, P extends Fields, R extends Fields> =
  & { readonly entity: E; readonly params: P; readonly result: R; readonly on: O }
  & AnyAction;

/** What this user may do with a record as it is now. */
type Rights<E extends AnyEntity, A extends string> =
  & {
    readonly update: boolean;
    readonly remove: boolean;
    /** The fields that stay as they are even where the record may be changed. */
    readonly locked: readonly FieldName<E>[];
  }
  & { readonly [X in ActionName<E, A>]: boolean };

/** A record as a user gets it. */
type UserRecord<
  M extends EntityMap,
  E extends AnyEntity,
  A extends string = never,
  I = Readonly<Record<never, never>>,
> = SeenRecordOf<E> & Related<M, E, I, true> & { readonly can: Rights<E, A> };

/** A place among the records of the same parent. */
type Place<E extends AnyEntity> = { readonly before: Id<NameOf<E>> } | { readonly after: Id<NameOf<E>> };

/** An action's parameters: none where it has none, and they may be left out where none is needed. */
type Params<P extends Fields> = [keyof P] extends [never] ? readonly []
  : object extends InitialValues<P> ? readonly [params?: InitialValues<P>]
  : readonly [params: InitialValues<P>];

type None = Readonly<Record<never, never>>;

/** The records, for the engine's own code: it sees everything, and whatever is refused throws. */
type Records<M extends EntityMap, X extends FilterDefinition> = {
  find<E extends M[keyof M], const I extends Include<M, E> = None>(
    entity: E,
    query?: Query<M, E, I, X>,
  ): Promise<Page<RecordOf<E> & Related<M, E, I, false>>>;
  get<E extends M[keyof M], const I extends Include<M, E> = None>(
    entity: E,
    id: Id<NameOf<E>>,
    options?: { readonly include?: I },
  ): Promise<RecordOf<E> & Related<M, E, I, false>>;
  create<E extends M[keyof M]>(entity: E, values: InitialValues<E['fields']>): Promise<RecordOf<E>>;
  update<E extends M[keyof M]>(entity: E, id: Id<NameOf<E>>, changes: Changes<E['fields']>): Promise<RecordOf<E>>;
  /** All of them or none. */
  remove<E extends M[keyof M]>(entity: E, ids: readonly Id<NameOf<E>>[]): Promise<void>;
  /** To a place among its parent's records, with `changes` in one step (its group). */
  move<E extends M[keyof M]>(
    entity: E,
    id: Id<NameOf<E>>,
    to: Place<E> & { readonly changes?: Changes<E['fields']> },
  ): Promise<void>;
  /** With an entity as a whole. */
  run<E extends M[keyof M], P extends Fields, R extends Fields>(
    action: ActionOn<'entity', E, P, R>,
    ...params: Params<P>
  ): Promise<ResultOf<R>>;
  /** With several records, each in its turn: all of them or none. */
  run<E extends M[keyof M], P extends Fields, R extends Fields>(
    action: ActionOn<'record', E, P, R>,
    ids: readonly Id<NameOf<E>>[],
    ...params: Params<P>
  ): Promise<readonly ResultOf<R>[]>;
  run<E extends M[keyof M], P extends Fields, R extends Fields>(
    action: ActionOn<'record', E, P, R>,
    id: Id<NameOf<E>>,
    ...params: Params<P>
  ): Promise<ResultOf<R>>;
};

type ChoicesQuery<E extends AnyEntity, T extends AnyEntity, S> = {
  /** The record's own, for one that is there already. */
  readonly id?: Id<NameOf<E>>;
  /** What the record has so far: the choice may depend on it. */
  readonly values: Changes<E['fields']>;
  /** The fields of the other record the user sees; `search` looks in them, the first one sorts. */
  readonly show: readonly (S & FieldName<T>)[];
  readonly search?: string;
  readonly page?: { readonly offset: number; readonly limit: number };
};

type FileValue = {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly size: number;
  readonly uploadedAt: Temporal.Instant;
  readonly uploadedBy: string;
};

/** The path of a field that is a file, also of one within a group. */
type FilePath<F extends Fields> = {
  [K in keyof F & string]: [FieldValue<F[K]>] extends [FileValue] ? K
    : [InnerOf<F[K]>] extends [never] ? never
    : FieldValue<F[K]> extends { readonly is: unknown } ? never
    : `${K}.${FilePath<InnerOf<F[K]>>}`;
}[keyof F & string];

type UploadOptions = {
  readonly signal?: AbortSignal;
  /** A fraction from 0 to 1. */
  readonly onProgress?: (fraction: number) => void;
};

type About = { readonly timeZone: string; readonly today: Temporal.PlainDate };

/** The records as one user sees and changes them: what the views have. A write gives a result, all else throws. */
type Data<M extends EntityMap = EntityMap, X extends FilterDefinition = FilterDefinition, A extends string = string> = {
  /** The business it is of: the views read it here. */
  readonly domain: Domain<M, X, A>;
  /** The backend's time zone and its day, the same for everybody. */
  about(signal?: AbortSignal): Promise<About>;
  find<E extends M[keyof M], const I extends Include<M, E> = None>(
    entity: E,
    query?: Query<M, E, I, X>,
    signal?: AbortSignal,
  ): Promise<
    Page<UserRecord<M, E, A, I>> & {
      /** Whether the user may create one like those asked for, and run the entity's own actions. */
      readonly can: EntityRights<E, A>;
    }
  >;
  /** `undefined`: it is not there, or this user may not see it. */
  get<E extends M[keyof M], const I extends Include<M, E> = None>(
    entity: E,
    id: Id<NameOf<E>>,
    options?: { readonly include?: I },
    signal?: AbortSignal,
  ): Promise<UserRecord<M, E, A, I> | undefined>;
  /** The records a relation of a record that is edited may point to. */
  choices<E extends M[keyof M], K extends RelationName<M, E>, const S extends string>(
    entity: E,
    field: K,
    query: ChoicesQuery<E, M[TargetName<M, E['fields'][K]>], S>,
    signal?: AbortSignal,
  ): Promise<Page<RelatedRecord<M, E, K, readonly S[], true>>>;
  create<E extends M[keyof M]>(
    entity: E,
    values: UserInitialValues<E['fields']>,
  ): Promise<WriteResult<UserRecord<M, E, A>>>;
  /** With the `version` that was read, a change somebody else made meanwhile is a `conflict`. */
  update<E extends M[keyof M]>(
    entity: E,
    id: Id<NameOf<E>>,
    changes: UserChanges<E['fields']>,
    options?: { readonly version?: string },
  ): Promise<WriteResult<UserRecord<M, E, A>>>;
  /** All of them or none. */
  remove<E extends M[keyof M]>(entity: E, ids: readonly Id<NameOf<E>>[]): Promise<WriteResult<undefined>>;
  /** To a place among its parent's records, with `changes` in one step (its group). */
  move<E extends M[keyof M]>(
    entity: E,
    id: Id<NameOf<E>>,
    to: Place<E> & { readonly changes?: UserChanges<E['fields']> },
  ): Promise<WriteResult<undefined>>;
  /** With an entity as a whole. */
  run<E extends M[keyof M], P extends Fields, R extends Fields>(
    action: ActionOn<'entity', E, P, R>,
    ...params: Params<P>
  ): Promise<WriteResult<ResultOf<R>>>;
  /** With several records, each in its turn: all of them or none. */
  run<E extends M[keyof M], P extends Fields, R extends Fields>(
    action: ActionOn<'record', E, P, R>,
    ids: readonly Id<NameOf<E>>[],
    ...params: Params<P>
  ): Promise<WriteResult<readonly ResultOf<R>[]>>;
  run<E extends M[keyof M], P extends Fields, R extends Fields>(
    action: ActionOn<'record', E, P, R>,
    id: Id<NameOf<E>>,
    ...params: Params<P>
  ): Promise<WriteResult<ResultOf<R>>>;
  /** Stores a file; it belongs to no record until one is saved with it. */
  upload(file: File, options?: UploadOptions): Promise<FileValue>;
  /** Gives uploaded files up that no record was saved with. */
  discard(files: readonly FileValue[]): Promise<void>;
  /**
   * Where a record's file is loaded from, by the path of its field (`file`, `contract.file`);
   * `undefined` like `get`, or without a file.
   */
  fileUrl<E extends M[keyof M]>(
    entity: E,
    id: Id<NameOf<E>>,
    path: FilePath<E['fields']>,
  ): Promise<string | undefined>;
};
