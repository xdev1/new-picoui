import type { QueryKey } from '@tanstack/react-query';

import type { RowQuery, RowSource } from '../../../../main/react/index.js';
import { pagingOf, sortOf } from '../../../../main/react/index.js';
import type { FindRows } from './api/find.js';
import { useQuerySource } from './use-query-source.js';

export { useFindSource };

/**
 * A data table's source over a `find` that takes criteria, a sort and a window of rows (a repository, a server),
 * through TanStack Query: each page under `[...scope, 'page', query]` (the table's query, plain JSON), the query given
 * to the find as `toCriteria(query)`, the sort if its key is one of `sortKeys`, and the page as offset and limit. The
 * table reloads when a read under `scope` is invalidated (a change).
 */
function useFindSource<Row, Criteria, K extends string>(
  scope: QueryKey,
  sortKeys: readonly K[],
  toCriteria: (query: RowQuery) => Criteria,
  find: FindRows<Row, Criteria, K>,
): RowSource<Row> {
  return useQuerySource<Row>(
    (query) => [...scope, 'page', query],
    async (query, signal) => {
      const page = await find(toCriteria(query), sortOf(query, sortKeys), pagingOf(query), signal);

      return { rows: page.items, total: page.total };
    },
    scope,
  );
}
