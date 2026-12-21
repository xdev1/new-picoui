import type { GroupBy } from './query.js';

export type { LocalPageOptions };

/** How `localPage()` and `localSource()` search, filter, sort and group the rows. */
type LocalPageOptions<Row> = {
  /** The fields the search text is looked for in. */
  search: readonly (keyof Row & string)[];
  /**
   * A predicate per filter key, called with the filter's value; without one, the row's field of
   * that key is matched.
   */
  filters?: Partial<Record<string, (row: Row, value: unknown) => boolean>>;
  /** What a sort key sorts by, where it is not the row's field of that key. */
  sortValue?: Partial<Record<string, (row: Row) => string | number>>;
  /**
   * The table's `groupBy`: the rows of a group stay together (the group first, then the query's
   * sort), and the page has the groups' totals.
   */
  groupBy?: GroupBy<Row>;
  /**
   * The groups' order, by their keys; a group not named comes after them, in the order of its first
   * row. A named group without rows is shown empty.
   */
  groupOrder?: readonly string[];
};
