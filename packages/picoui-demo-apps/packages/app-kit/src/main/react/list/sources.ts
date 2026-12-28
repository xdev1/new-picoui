import type { QueryKey } from '@tanstack/react-query';
import { useQueries, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef } from 'react';

import type { FieldOption, RowPage, RowQuery, RowSource } from 'picoui/react';
import { pagingOf } from 'picoui/react';

import type { AnyEntity, BaseRecord, DataProvider, FindQuery } from '../../api/index.js';
import { whereOf } from '../../list/filters.js';
import { fieldAt } from '../../shared/model.js';
import { entityKey, findKey, ownKey, useDataProvider } from '../data/queries.js';

export type { RecordRow };
export { useDataSource, useFindSource, useRelationOptions };

/** A record as a table's row. */
type RecordRow = BaseRecord & Readonly<Record<string, unknown>>;

const STALE_TIME = 30_000;

/** What a source asks for a table's query: the query's key below the source's, and how it loads. */
type Request<Row> = { readonly key: QueryKey; readonly load: (signal: AbortSignal) => Promise<RowPage<Row>> };

// A table's source through TanStack Query: each page a query below `prefix` (cached, shared), the table told to load
// again when one of these queries is invalidated (a change). The same source for the component's life.
function useQuerySource<Row>(prefix: QueryKey, requestOf: (query: RowQuery) => Request<Row>): RowSource<Row> {
  const client = useQueryClient();
  const latest = useRef({ prefix, requestOf });

  latest.current = { prefix, requestOf };

  const load = useCallback(
    (query: RowQuery, signal: AbortSignal) =>
      new Promise<RowPage<Row>>((resolve, reject) => {
        const request = latest.current.requestOf(query);

        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
        client
          .fetchQuery({
            queryKey: request.key,
            queryFn: ({ signal: querySignal }) => request.load(querySignal),
            staleTime: STALE_TIME,
          })
          .then(resolve, reject);
      }),
    [client],
  );

  const onChange = useCallback(
    (listener: () => void) =>
      client.getQueryCache().subscribe((event) => {
        if (
          event.type === 'updated' && event.action.type === 'invalidate'
          && latest.current.prefix.every((part, index) => event.query.queryKey[index] === part)
        ) {
          listener();
        }
      }),
    [client],
  );

  return useMemo(() => ({ load, onChange }), [load, onChange]);
}

/** The source of an entity's list: the table's filters (with the list's own conditions), search, sort and page. */
function useFindSource(entity: AnyEntity, where: Readonly<Record<string, unknown>>): RowSource<RecordRow> {
  const data = useDataProvider();

  return useQuerySource(entityKey(entity), (query) => {
    const find: FindQuery<AnyEntity> = {
      where: { ...whereOf(entity, query.filters), ...where } as FindQuery<AnyEntity>['where'] & object,
      search: query.search,
      sort: query.sort === undefined ? [] : [{ field: query.sort.key, direction: query.sort.direction }],
      page: pagingOf(query),
    };

    return {
      key: findKey(entity, find),
      load: async (signal) => {
        const result = await data.find(entity, find, signal);

        return { rows: result.records as readonly RecordRow[], total: result.total };
      },
    };
  });
}

/**
 * The source of a table of the app's own (picoui's `DataTable`): rows made of the app's data, cached under their key
 * and loaded again after a change of an entity they depend on (`dependsOn`), like `useData`.
 */
function useDataSource<Row>(
  key: readonly (string | number)[],
  load: (data: DataProvider, query: RowQuery, signal: AbortSignal) => Promise<RowPage<Row>>,
  dependsOn: readonly AnyEntity[],
): RowSource<Row> {
  const data = useDataProvider();
  const prefix = ownKey(dependsOn, key);

  return useQuerySource(prefix, (query) => ({
    key: [...prefix, query],
    load: (signal) => load(data, query, signal),
  }));
}

// So many records of another entity are a list to choose from, more are found by typing.
const LONG_RELATION = 50;

/**
 * The records of the columns' relations as options of their filters, by path: only for those with few records. A
 * relation is not there while it loads, and when it has too many.
 */
function useRelationOptions(
  entity: AnyEntity,
  columns: readonly string[],
): Readonly<Record<string, readonly FieldOption[]>> {
  const data = useDataProvider();

  const relations = columns.flatMap((path) => {
    const field = fieldAt(entity, path);
    const target = field?.kind === 'belongsTo' ? field.target?.() : undefined;

    return target === undefined ? [] : [{ path, target }];
  });

  const results = useQueries({
    queries: relations.map(({ target }) => {
      const query: FindQuery<AnyEntity> = {
        sort: [{ field: target.title, direction: 'asc' }],
        page: { offset: 0, limit: LONG_RELATION },
      };

      return {
        queryKey: findKey(target, query),
        queryFn: ({ signal }: { signal: AbortSignal }) => data.find(target, query, signal),
        staleTime: STALE_TIME,
      };
    }),
  });

  const options = Object.fromEntries(relations.flatMap(({ path, target }, index) => {
    const found = results[index]?.data;

    return found === undefined || found.total > LONG_RELATION
      ? []
      : [[path, found.records.map((record) => ({ value: record.id, label: titleOf(target, record) }))]];
  })) as Record<string, readonly FieldOption[]>;

  // The same object while the options stay the same: the table's filters are made of it.
  const text = JSON.stringify(options);

  // biome-ignore lint/correctness/useExhaustiveDependencies: the text stands for the options.
  return useMemo(() => options, [text]);
}

const titleOf = (entity: AnyEntity, record: object) =>
  String((record as RecordRow)[entity.title] ?? (record as RecordRow).id);
