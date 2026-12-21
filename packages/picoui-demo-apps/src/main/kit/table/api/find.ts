import type { ColumnSort, RowPaging } from 'picoui/react';

export type { FindRows, FoundPage };

/** A page of what a `find` found: its rows, and how many there are in all. */
type FoundPage<Row> = { items: readonly Row[]; total: number };

/**
 * A `find` that takes criteria, a sort (`undefined`: none, or none the find knows) and a window of rows: a repository,
 * a server.
 */
type FindRows<Row, Criteria, K extends string> = (
  criteria: Criteria,
  sort: ColumnSort<K> | undefined,
  paging: RowPaging,
  signal: AbortSignal,
) => Promise<FoundPage<Row>>;
