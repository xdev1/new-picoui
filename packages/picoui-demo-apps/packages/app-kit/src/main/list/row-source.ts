import type { RowPage, RowQuery } from 'picoui';

import type { AnyEntity, BaseRecord, DataProvider, FindQuery } from '../api/index.js';
import type { DataCache } from '../data/data-cache.js';
import type { DataKey, DataQuery } from '../data/queries.js';
import { entityKey, isBelow, listQuery, ownKey } from '../data/queries.js';
import { whereOf } from './filters.js';

export type { CachedRowSource, RecordRow, RowRequests };
export { createRowSource, findRequests, ownRequests, until };

/** A record as a table's row. */
type RecordRow = BaseRecord & Readonly<Record<string, unknown>>;

/** What a table's source asks for: the data of each of the table's queries, all of it below one key. */
type RowRequests<Row> = { readonly prefix: DataKey; readonly queryOf: (query: RowQuery) => DataQuery<RowPage<Row>> };

/** A table's source (picoui's `RowSource`). */
type CachedRowSource<Row> = {
  readonly load: (query: RowQuery, signal: AbortSignal) => Promise<RowPage<Row>>;
  readonly onChange: (listener: () => void) => () => void;
};

/**
 * A table's source through the cache: each page is data of its own, and the table loads again when a change made some
 * of it old. `requests` is read at each load, so one source serves a view whose conditions change.
 */
function createRowSource<Row>(cache: DataCache, requests: () => RowRequests<Row>): CachedRowSource<Row> {
  return {
    load: (query, signal) => until(signal, cache.load(requests().queryOf(query))),
    onChange: (listener) =>
      cache.onStale((key) => {
        if (isBelow(key, requests().prefix)) {
          listener();
        }
      }),
  };
}

/** A load whose waiting the table's signal ends, not the load itself: it may be another view's too. */
function until<T>(signal: AbortSignal, load: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    load.then(resolve, reject);
  });
}

/** An entity's list: the table's filters (with the list's own conditions), search, sort and page. */
function findRequests(
  data: DataProvider,
  entity: AnyEntity,
  where: Readonly<Record<string, unknown>>,
): RowRequests<RecordRow> {
  return {
    prefix: entityKey(entity),
    queryOf: ({ filters, search, sort, page, pageSize }) => {
      const { key, load } = listQuery(data, entity, {
        where: { ...whereOf(entity, filters), ...where } as FindQuery<AnyEntity>['where'] & object,
        search,
        sort: sort === undefined ? [] : [{ field: sort.key, direction: sort.direction }],
        page: { offset: (page - 1) * pageSize, limit: pageSize },
      });

      return {
        key: [...key, 'rows'],
        load: async (signal) => {
          const { records, total } = await load(signal);

          return { rows: records as readonly RecordRow[], total };
        },
      };
    },
  };
}

/** A table of the app's own: rows made of the app's data, which depend on entities. */
function ownRequests<Row>(
  data: DataProvider,
  key: DataKey,
  load: (data: DataProvider, query: RowQuery, signal: AbortSignal) => Promise<RowPage<Row>>,
  dependsOn: readonly AnyEntity[],
): RowRequests<Row> {
  const prefix = ownKey(dependsOn, key);

  return {
    prefix,
    queryOf: (query) => ({ key: [...prefix, query], load: (signal) => load(data, query, signal) }),
  };
}
