import type { QueryObserverOptions } from '@tanstack/query-core';
import { hashKey, notifyManager, QueryClient, QueryObserver } from '@tanstack/query-core';

import type { AnyEntity, DomainSpec } from '../api/index.js';
import { relationsTo } from '../shared/model.js';
import type { DataKey, DataQuery } from './queries.js';
import { touches } from './queries.js';

export type { DataCache, DataState, Watch };
export { createDataCache, keyText };

/** Data as it loads: `undefined` while it loads the first time, and when that failed (`error`). */
type DataState<T> = { readonly data: T | undefined; readonly isPending: boolean; readonly error: unknown };

/**
 * Something that is followed while it is subscribed to. A framework's part of the kit needs no more to show it: it
 * subscribes, and renders the state again after each change.
 */
type Watch<T> = {
  /** The state; the same object until it changes. */
  state(): T;
  subscribe(listener: () => void): () => void;
};

/** The data of an app as it was loaded, shared by all its views. */
type DataCache = {
  /**
   * Follows the data of a query: loaded when it is subscribed to and not there yet (or old), and again after a change.
   * Another key is another watch.
   */
  watch<T>(query: DataQuery<T>): Watch<DataState<T>>;
  /** The data of a query, once: what is there and not old, else loaded. */
  load<T>(query: DataQuery<T>): Promise<T>;
  /** Tells the key of each data that a change made old. */
  onStale(listener: (key: DataKey) => void): () => void;
  /** Loads again what depends on the entities: at once what is watched, the rest when it is asked for. */
  refresh(entities: readonly AnyEntity[]): Promise<void>;
  /** Follows the network (what is old loads again once it is back), until the function it returns is called. */
  connect(): () => void;
};

const STALE_TIME = 30_000;

/** A key as a text: the same for equal keys. */
const keyText = (key: DataKey): string => hashKey(key);

/** The cache of an app's data: TanStack Query's core, of which nothing outside this file knows. */
function createDataCache(domain: DomainSpec): DataCache {
  const client = new QueryClient({
    defaultOptions: { queries: { refetchOnWindowFocus: false, staleTime: STALE_TIME } },
  });

  return {
    watch: (query) => watchOf(client, query),
    load: (query) =>
      client.fetchQuery({
        queryKey: query.key,
        queryFn: ({ signal }) => query.load(signal),
      }),
    onStale: (listener) =>
      client.getQueryCache().subscribe((event) => {
        if (event.type === 'updated' && event.action.type === 'invalidate') {
          listener(event.query.queryKey);
        }
      }),
    refresh: async (entities) => {
      const names = affectedBy(domain, entities);

      await client.invalidateQueries({ predicate: ({ queryKey }) => touches(queryKey, names) });
    },
    connect: () => {
      client.mount();

      return () => client.unmount();
    },
  };
}

function watchOf<T>(client: QueryClient, query: DataQuery<T>): Watch<DataState<T>> {
  const options: QueryObserverOptions<T> = {
    queryKey: query.key,
    queryFn: ({ signal }) => query.load(signal),
    // The state says that it loads before the first subscription has started it: no failure of an earlier load.
    _optimisticResults: 'optimistic',
    ...(query.once ? { retry: false } : {}),
  };
  const observer = new QueryObserver<T>(client, options);
  let state: DataState<T> | undefined;

  return {
    state: () => {
      const { data, isPending, error } = observer.getCurrentResult();

      if (state === undefined || state.data !== data || state.isPending !== isPending || state.error !== error) {
        state = { data, isPending, error };
      }

      return state;
    },
    subscribe: (listener) => {
      const end = observer.subscribe(notifyManager.batchCalls(listener));

      // What changed since the watch was made.
      observer.updateResult();

      return end;
    },
  };
}

// The entities, those their relations point to (their counts, their computed values) and those that point to them
// (their titles).
function affectedBy(domain: DomainSpec, entities: readonly AnyEntity[]): ReadonlySet<string> {
  return new Set(entities.flatMap((entity) => [
    entity.name,
    ...Object.values(entity.fields).flatMap((field) => field.target?.().name ?? []),
    ...relationsTo(domain, entity).map((relation) => relation.entity.name),
  ]));
}
