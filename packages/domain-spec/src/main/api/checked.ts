import type { Sort } from './entity.js';

export type {
  AnyInclude,
  AnyQuery,
  CheckedCondition,
  CheckedInclude,
  CheckedOperand,
  CheckedOperator,
  CheckedQuery,
  CheckedSortKey,
  ConditionScope,
};

/** A condition as everything but the builders reads it: checked, one form per thing. */
type CheckedCondition =
  | {
    readonly kind: 'compare';
    readonly path: string;
    readonly operator: CheckedOperator;
    readonly with: CheckedOperand;
  }
  | { readonly kind: 'empty'; readonly path: string }
  /** A named filter of the entity with its value: only in a query. */
  | { readonly kind: 'filter'; readonly name: string; readonly given: unknown }
  | { readonly kind: 'exists'; readonly entity: string; readonly where: CheckedCondition }
  | { readonly kind: 'not'; readonly condition: CheckedCondition }
  | { readonly kind: 'and' | 'or'; readonly conditions: readonly CheckedCondition[] };

type CheckedOperator = 'equals' | 'contains' | 'atLeast' | 'atMost';

type CheckedOperand =
  /** Values as a record has them (a day is a `Temporal.PlainDate`): one, or those of `in`. */
  | { readonly kind: 'values'; readonly values: readonly unknown[] }
  /** A field of the record that is asked for (`own`) or of the one that is edited (`from`). */
  | { readonly kind: 'ref'; readonly ref: 'own' | 'from'; readonly path: string }
  /** A filter's value. */
  | { readonly kind: 'given' }
  | { readonly kind: 'today' };

type CheckedSortKey = { readonly path: string; readonly direction: 'asc' | 'desc' };

/** By the relation's name, the fields that are read of the records it points to. */
type CheckedInclude = Readonly<Record<string, readonly string[]>>;

/** A query as it is answered: all of it there, all of it checked. */
type CheckedQuery = {
  readonly entity: string;
  /** `and` of none: every record. */
  readonly where: CheckedCondition;
  /** The words that are searched; none: no search. */
  readonly search: readonly string[];
  /** The query's sort, else the entity's. */
  readonly sort: readonly CheckedSortKey[];
  readonly page?: { readonly offset: number; readonly limit: number };
  readonly include: CheckedInclude;
};

/** Where a condition is written, so what it may use. */
type ConditionScope = {
  readonly refs: readonly ('own' | 'given' | 'from' | 'today')[];
  /** The entity `from` reads: a choice's edited record. */
  readonly from?: string;
  readonly exists: boolean;
  /** Whether a filter's name may be asked like a field: in a query. */
  readonly filters: boolean;
};

type AnyInclude = Readonly<Record<string, readonly string[] | undefined>>;

/** A query as it is written, read at run time. */
type AnyQuery = {
  /** Conditions by field, or a combination of them. */
  readonly where?: unknown;
  readonly search?: string;
  readonly sort?: Sort;
  readonly page?: { readonly offset: number; readonly limit: number };
  readonly include?: AnyInclude;
};
