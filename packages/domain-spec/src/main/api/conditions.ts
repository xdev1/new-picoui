import type { AnyEntity, At, EntityMap, FieldName, NameOf, Path } from './entity.js';
import type { FieldValue } from './fields.js';
import type { Id } from './values.js';

export type {
  AnyWhere,
  Combination,
  Condition,
  ConditionOn,
  Existence,
  LocalWhere,
  OwnRef,
  Ref,
  Today,
  WhereOf,
  WhereTree,
  WhereWithRefs,
};

/** The business's day (`defineDomain`'s time zone), known only when the condition is asked. */
type Today = { readonly ref: 'today' };

type Timed = Temporal.PlainDate | Temporal.PlainDateTime | Temporal.ZonedDateTime | Temporal.Instant;

type Ordered = number | Timed | Temporal.PlainTime;

type Element<V> = V extends readonly (infer X)[] ? X : V;

// Asked for by its name, like in a path.
type Asked<V> = V extends { readonly is: infer I } ? I : V;

type Operator = 'empty' | 'in' | 'not' | 'contains' | 'min' | 'max';

// One way to ask at a time.
type Alone<K extends Operator> = { readonly [P in Exclude<Operator, K>]?: never };

// A day or a time is also asked by the day it is of.
type Limit<V> = V extends Timed ? V | Today : V;

/**
 * What a value has to be: itself, one of several, another one (also none), empty or not, within
 * limits (both included; `today` for a day), a part of a text. One of these at a time.
 */
type ConditionOn<V> =
  | Element<V>
  | ({ readonly empty: boolean } & Alone<'empty'>)
  | ({ readonly in: readonly Element<V>[] } & Alone<'in'>)
  | ({ readonly not: Element<V> } & Alone<'not'>)
  | (V extends string ? { readonly contains: string } & Alone<'contains'> : never)
  | (V extends Ordered ? { readonly min?: Limit<V>; readonly max?: Limit<V> } & Alone<'min' | 'max'> : never);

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
 * field of the record that is edited (`from`), the business's day (`today`).
 */
type Ref<V = unknown> = {
  readonly ref: 'own' | 'given' | 'from' | 'today';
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

declare const combines: unique symbol;

/** Conditions combined by `and()`, `or()` or `not()`: `W` is what each of them may be. */
interface Combination<W> {
  readonly kind: 'and' | 'or' | 'not';
  readonly [combines]?: W;
}

/** There is another record (`exists()`): only in the description, not in a query. */
interface Existence {
  readonly kind: 'exists';
  readonly entity: string;
  readonly where: AnyWhere;
}

/** Conditions of the kind `L`, or any combination of them. */
type WhereTree<L> = L | Combination<WhereTree<L>>;

/** A condition as data: a database runs it within a query, a server in another language reads it. */
type Condition =
  | { readonly kind: 'exists'; readonly entity: string; readonly where: AnyWhere }
  | { readonly kind: 'where'; readonly where: AnyWhere }
  | { readonly kind: 'not'; readonly condition: Condition }
  | { readonly kind: 'and' | 'or'; readonly conditions: readonly Condition[] };
