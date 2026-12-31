import type { StoredRow } from './store.js';

export type {
  StoreAnswer,
  StoreAnswerRow,
  StoreOperand,
  StoreOperator,
  StoreQuery,
  StoreSortKey,
  StoreTest,
  StoreType,
  StoreValue,
};

/** How the values of a kind compare: the table of `DESIGN.md`, "What a store's query means". */
type StoreType =
  | 'text'
  | 'key'
  | 'number'
  | 'boolean'
  | 'date'
  | 'time'
  | 'dateTime'
  | 'instant'
  | 'zonedDateTime'
  /** A choice, or a state by its name. */
  | { readonly rank: readonly string[] }
  /** A group, a file, a list: only asked whether it is empty, and given as it is. */
  | 'json';

/** What is read of a row: none, one or several values. */
type StoreValue =
  | { readonly kind: 'id' }
  /** What is at a path within the row's `values`: `['title']`, `['address', 'city']`. */
  | { readonly kind: 'field'; readonly path: readonly string[]; readonly type: StoreType; readonly many: boolean }
  /** A value of the rows whose ids `by` gives; with a `where`, only of those it holds for. */
  | {
    readonly kind: 'related';
    readonly by: StoreValue;
    readonly entity: string;
    readonly value: StoreValue;
    readonly where?: StoreTest;
  }
  /** Of the rows for which `where` holds: how many, or of their `of` values the sum, … */
  | {
    readonly kind: 'others';
    readonly entity: string;
    readonly where: StoreTest;
    readonly take: 'count' | 'sum' | 'min' | 'max' | 'first' | 'collect';
    readonly of?: StoreValue;
    /** For `first` and `collect`: their order. */
    readonly sort?: readonly StoreSortKey[];
  }
  /** The value where the test holds for the row, else none. */
  | { readonly kind: 'guarded'; readonly where: StoreTest; readonly value: StoreValue };

type StoreOperand =
  /** Values in their stored form (JSON), of the type of the value they are compared with. */
  | { readonly kind: 'constant'; readonly values: readonly unknown[] }
  /**
   * A value of a row around: `up` 0 the row the test is asked for, 1 the row around its `exists`,
   * `others` or `related`, and so on.
   */
  | { readonly kind: 'outer'; readonly up: number; readonly value: StoreValue };

type StoreOperator = 'equals' | 'contains' | 'atLeast' | 'atMost' | 'under';

type StoreTest =
  | {
    readonly kind: 'compare';
    readonly value: StoreValue;
    readonly operator: StoreOperator;
    readonly with: StoreOperand;
  }
  | { readonly kind: 'empty'; readonly value: StoreValue }
  | { readonly kind: 'exists'; readonly entity: string; readonly where: StoreTest }
  | { readonly kind: 'not'; readonly test: StoreTest }
  | { readonly kind: 'and' | 'or'; readonly tests: readonly StoreTest[] };

type StoreSortKey = { readonly value: StoreValue; readonly direction: 'asc' | 'desc' };

type StoreQuery = {
  readonly entity: string;
  /** None: every row. */
  readonly where?: StoreTest;
  readonly sort?: readonly StoreSortKey[];
  readonly page?: { readonly offset: number; readonly limit: number };
  /** More to work out per row, by a name: a value, or whether a test holds. */
  readonly select?: Readonly<Record<string, StoreValue | StoreTest>>;
  /** Whether the answer has the number of rows the `where` holds for, whatever the page. */
  readonly total?: boolean;
};

type StoreAnswerRow = { readonly row: StoredRow; readonly selected: Readonly<Record<string, unknown>> };

type StoreAnswer = { readonly rows: readonly StoreAnswerRow[]; readonly total?: number };
