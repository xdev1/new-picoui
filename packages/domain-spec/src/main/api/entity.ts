import type { Field, Fields, FieldValue, InnerOf, RestrictedKeys, SeenValues, Values } from './fields.js';
import type { Brand, Id, IdType } from './values.js';

export type {
  AnyEntity,
  At,
  DomainEntity,
  Entity,
  EntityMap,
  FieldName,
  InModel,
  KnownBy,
  Model,
  ModelOf,
  NameOf,
  Path,
  PathSecret,
  RecordOf,
  RelationName,
  SeenRecordOf,
  Sort,
  TargetName,
};

/**
 * What records are sorted by: a path, or several, the first one first; an entry that names its
 * direction is `{ by: 'start', direction: 'desc' }`.
 */
type Sort<P extends string = string> = P | readonly (P | { readonly by: P; readonly direction: 'asc' | 'desc' })[];

/** An entity (`entity()`, `link()`): what the business has records of. */
type Entity<N extends string = string, F extends Fields = Fields> = {
  readonly kind: 'entity';
  readonly id: IdType<N>;
  readonly name: N;
  readonly fields: F;
  /** Its records have an order of their own among those of the same parent: the relation to that one. */
  readonly order?: string;
  /** An assignment of two records: the fields that name them. */
  readonly link?: readonly string[];
  /** The fields its records are sorted by where nothing else is said. */
  readonly sort?: Sort;
};

// biome-ignore lint/suspicious/noExplicitAny: an entity of any fields, in both directions of its functions.
type AnyEntity = Entity<any, any>;

type NameOf<E> = E extends Entity<infer N, infer _> ? N : never;

type FieldName<E extends AnyEntity> = keyof E['fields'] & string;

/** A record, as the engine's own code sees it. */
type RecordOf<E extends AnyEntity> =
  & { readonly id: Id<NameOf<E>>; readonly version: string }
  & Values<E['fields']>;

/** A record, as a user sees it: `hidden` names the restricted fields that are not shown to them. */
type SeenRecordOf<E extends AnyEntity> =
  & {
    readonly id: Id<NameOf<E>>;
    readonly version: string;
    readonly hidden: readonly (RestrictedKeys<E['fields']> & string)[];
  }
  & SeenValues<E['fields']>;

/** The entities of an app, by their names. */
type EntityMap = Readonly<Record<string, AnyEntity>>;

type ModelOf<L extends readonly AnyEntity[]> = { readonly [E in L[number] as NameOf<E>]: E };

/** The entities together (`defineModel()`): only here it is known which one an id belongs to. */
type Model<M extends EntityMap = EntityMap> = { readonly kind: 'model'; readonly entities: M };

declare const model: unique symbol;

/**
 * An entity that knows its domain (`domain.entities`): `M` its entities, so also the fields of the records its relations
 * point to, `X` its filters, `A` its actions.
 */
type InModel<M extends EntityMap, E extends AnyEntity, X = unknown, A = string> = E & {
  readonly [model]: { readonly entities: M; readonly filters: X; readonly actions: A };
};

/** An entity of a domain, as the views take it. */
type DomainEntity = AnyEntity & { readonly [model]: unknown };

/** What an entity of a domain knows. */
type KnownBy<E extends DomainEntity> = E extends { readonly [model]: infer K } ? K : never;

type NameInId<V> = V extends string & Brand<infer N> ? N
  : V extends readonly (string & Brand<infer N>)[] ? N
  : never;

/** The entity a relation points to; `never` for any other field. */
type TargetName<M extends EntityMap, F extends Field> = NameInId<FieldValue<F>> & keyof M;

/** The fields that are relations. */
type RelationName<M extends EntityMap, E extends AnyEntity> = {
  [K in FieldName<E>]: [TargetName<M, E['fields'][K]>] extends [never] ? never : K;
}[FieldName<E>];

type OwnPath<F extends Fields> =
  | 'id'
  | {
    [K in keyof F & string]: [InnerOf<F[K]>] extends [never] ? K
      : InnerOf<F[K]> extends Fields ? K | `${K}.${keyof InnerOf<F[K]> & string}`
      : K;
  }[keyof F & string];

/** A field, one within it (`address.city`), or one of a related record (`board.name`). */
type Path<M extends EntityMap, E extends AnyEntity> =
  | OwnPath<E['fields']>
  | {
    [K in FieldName<E>]: [TargetName<M, E['fields'][K]>] extends [never] ? never
      : `${K}.${OwnPath<M[TargetName<M, E['fields'][K]>]['fields']>}`;
  }[FieldName<E>];

// A state is asked for by its name.
type Asked<V> = V extends { readonly is: infer I } ? I : V;

/** The type of the value at a path. */
type At<M extends EntityMap, E extends AnyEntity, P> = Asked<ValueAt<M, E, P>>;

type ValueAt<M extends EntityMap, E extends AnyEntity, P> = P extends 'id' ? Id<NameOf<E>>
  : P extends keyof E['fields'] ? FieldValue<E['fields'][P]>
  : P extends `${infer K}.${infer Rest}`
    ? K extends keyof E['fields']
      ? [TargetName<M, E['fields'][K]>] extends [never]
        ? Rest extends keyof InnerOf<E['fields'][K]> ? FieldValue<InnerOf<E['fields'][K]>[Rest]> : never
      : At<M, M[TargetName<M, E['fields'][K]>], Rest>
    : never
  : never;

/** Whether the field at a path is restricted. */
type PathSecret<M extends EntityMap, E extends AnyEntity, P> = P extends keyof E['fields']
  ? P extends RestrictedKeys<E['fields']> ? true : false
  : P extends `${infer K}.${infer Rest}`
    ? K extends keyof E['fields']
      ? [TargetName<M, E['fields'][K]>] extends [never] ? K extends RestrictedKeys<E['fields']> ? true : false
      : PathSecret<M, M[TargetName<M, E['fields'][K]>], Rest>
    : false
  : false;
