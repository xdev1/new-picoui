import { useMemo, useRef, useSyncExternalStore } from 'react';

import type { RowPage, RowQuery, RowSource } from 'picoui/react';

import type { AnyEntity, DataProvider, FindQuery, RecordOf } from '../../api/index.js';
import type { DataCache, DataState, Watch } from '../../data/data-cache.js';
import { keyText } from '../../data/data-cache.js';
import type { DataChanges } from '../../data/data-changes.js';
import { changesOf } from '../../data/data-changes.js';
import type { DataQuery } from '../../data/queries.js';
import { listQuery, ownQuery, recordQuery } from '../../data/queries.js';
import { createRowSource, ownRequests } from '../../list/row-source.js';
import { useKit } from '../shared/context.js';

export type { ListState, RecordState };
export { useBackend, useChanges, useData, useDataProvider, useDataSource, useList, useRecord, useWatch };

/** The data provider of the `AppRoot` around, and the cache of its data. */
function useBackend(): { readonly data: DataProvider; readonly cache: DataCache } {
  const { data, cache } = useKit();

  if (data === undefined || cache === undefined) {
    throw new Error('app-kit: no data provider; give one to the AppRoot (`data`).');
  }

  return { data, cache };
}

/** The data provider of the `AppRoot` around. */
function useDataProvider(): DataProvider {
  return useBackend().data;
}

/** The state of a watch; renders again with each change. The watch stays the same from render to render. */
function useWatch<T>(watch: Watch<T>): T {
  return useSyncExternalStore(watch.subscribe, watch.state);
}

// The data of a query, by its key: a query made on every render is fine.
function useQuery<T>(query: DataQuery<T>): DataState<T> {
  const { cache } = useBackend();
  const latest = useRef(query);
  const text = keyText(query.key);

  latest.current = query;

  // biome-ignore lint/correctness/useExhaustiveDependencies: the text stands for the query.
  const watch = useMemo(
    () => cache.watch<T>({ ...query, load: (signal) => latest.current.load(signal) }),
    [cache, text],
  );

  return useWatch(watch);
}

/** A record as it loads: `undefined` while it loads, and when there is none (`error`). */
type RecordState<E extends AnyEntity> = {
  readonly record: RecordOf<E> | undefined;
  readonly isPending: boolean;
  readonly error: unknown;
};

/** A record of an entity, loaded and cached, loaded again after a change of it or of what is related to it. */
function useRecord<E extends AnyEntity>(entity: E, id: string): RecordState<E> {
  const { data: record, isPending, error } = useQuery(recordQuery(useDataProvider(), entity, id));

  return { record, isPending, error };
}

/** Records of an entity as they load. */
type ListState<E extends AnyEntity> = {
  readonly records: readonly RecordOf<E>[];
  readonly total: number;
  readonly isPending: boolean;
  readonly error: unknown;
};

/** The records of an entity a query finds, loaded and cached like `useRecord`. */
function useList<E extends AnyEntity>(entity: E, query: FindQuery<E> = {}): ListState<E> {
  const { data: found, isPending, error } = useQuery(listQuery(useDataProvider(), entity, query));

  return {
    records: found?.records ?? [],
    total: found?.total ?? 0,
    isPending,
    error,
  };
}

/**
 * Data of the app's own (several lists, a summary), loaded and cached under its key, loaded again after a change of
 * an entity it depends on (`dependsOn`).
 */
function useData<T>(
  key: readonly unknown[],
  load: (data: DataProvider, signal: AbortSignal) => Promise<T>,
  dependsOn: readonly AnyEntity[],
): DataState<T> {
  return useQuery(ownQuery(useDataProvider(), key, load, dependsOn));
}

/**
 * The source of a table of the app's own (picoui's `DataTable`): rows made of the app's data, cached under their key
 * and loaded again after a change of an entity they depend on (`dependsOn`), like `useData`. The same source for the
 * component's life, with what its last render gave.
 */
function useDataSource<Row>(
  key: readonly (string | number)[],
  load: (data: DataProvider, query: RowQuery, signal: AbortSignal) => Promise<RowPage<Row>>,
  dependsOn: readonly AnyEntity[],
): RowSource<Row> {
  const { data, cache } = useBackend();
  const latest = useRef(ownRequests(data, key, load, dependsOn));

  latest.current = ownRequests(data, key, load, dependsOn);

  return useMemo(() => createRowSource(cache, () => latest.current), [cache]);
}

/** The data provider's changes, each followed by a refresh of the entities it touches and of those related to them. */
function useChanges(): DataChanges {
  const { data, cache } = useBackend();

  return useMemo(() => changesOf(data, cache), [data, cache]);
}
