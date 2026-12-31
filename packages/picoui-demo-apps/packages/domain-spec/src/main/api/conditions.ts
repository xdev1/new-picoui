import type { AnyEntity, At, EntityMap, FieldName, NameOf, Path } from './entity.js';
import type { FieldValue } from './fields.js';
import type { Id } from './values.js';

export type { AnyWhere, Condition, ConditionOn, FromToday, LocalWhere, OwnRef, Ref, WhereOf, WhereWithRefs };

/** From the business's today on (`defineDomain`'s time zone). */
type FromToday = { readonly from: 'today' };

type Day = Temporal.PlainDate | Temporal.PlainDateTime;

type Ordered = number | Day | Temporal.PlainTime | Temporal.ZonedDateTime | Temporal.Instant;

type Element<V> = V extends readonly (infer X)[] ? X : V;

// Asked for by its name, like in a path.
type Asked<V> = V extends { readonly is: infer I } ? I : V;

/** What a value has to be: itself, one of several, another one (also none), empty or not, within limits (both included), a part of a text. */
type ConditionOn<V> =
  | Element<V>
  | { readonly empty: boolean }
  | { readonly in: readonly Element<V>[] }
  | { readonly not: Element<V> }
  | (V extends string ? { readonly contains: string } : never)
  | (V extends Ordered ? { readonly min?: V; readonly max?: V } : never)
  | (V extends Day ? FromToday : never);

/** Conditions by path, all of which hold. */
type WhereOf<M extends EntityMap, E extends AnyEntity> = { readonly [P in Path<M, E>]?: ConditionOn<At<M, E, P>> };

/** Conditions on the entity's own fields: without a model, no path is known. */
type LocalWhere<E extends AnyEntity> = {
  readonly [K in FieldName<E> | 'id']?: ConditionOn<K extends 'id' ? Id<NameOf<E>> : Asked<FieldValue<E['fields'][K]>>>;
};

/** Conditions as they are read at run time. */
type AnyWhere = Readonly<Record<string, unknown>>;

declare const refersTo: unique symbol;

/**
 * A value that is known only when the condition is asked: a field of the record (`own`), the filter's value (`given`), a
 * field of the record that is edited (`from`).
 */
type Ref<V = unknown> = {
  readonly ref: 'own' | 'given' | 'from';
  readonly path?: string;
  /** For the compiler only: a value of exactly this type. */
  readonly [refersTo]?: (value: V) => V;
};

type OwnRef<M extends EntityMap, E extends AnyEntity> = <const P extends Path<M, E>>(
  path: P,
) => Ref<Element<At<M, E, P>>>;

type WhereWithRefs<E extends AnyEntity> = {
  readonly [K in FieldName<E>]?:
    | ConditionOn<Asked<FieldValue<E['fields'][K]>>>
    | Ref<Element<Asked<FieldValue<E['fields'][K]>>>>;
};

/** A condition as data: a database runs it within a query, a server in another language reads it. */
type Condition =
  | { readonly kind: 'exists'; readonly entity: string; readonly where: AnyWhere }
  | { readonly kind: 'where'; readonly where: AnyWhere }
  | { readonly kind: 'not'; readonly condition: Condition }
  | { readonly kind: 'and' | 'or'; readonly conditions: readonly Condition[] };
