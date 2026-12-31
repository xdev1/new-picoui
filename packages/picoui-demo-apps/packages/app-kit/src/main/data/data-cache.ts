import { hashKey, notifyManager, QueryClient, QueryObserver } from '@tanstack/query-core';

export type { DataCache, DataState, Watch };
export { createDataCache, keyText };

/** Data as it loads: `undefined` while it loads the first time, and when that failed (`error`). */
type DataState<T> = { readonly data: T | undefined; readonly isPending: boolean; readonly error: unknown };

/** Something that is followed while it is subscribed to. */
type Watch<T> = {
  /** The state; the same object until it changes. */
  state(): T;
  subscribe(listener: () => void): () => void;
};

type Load<T> = (signal: AbortSignal) => Promise<T>;

/** What was loaded, shared by all views. A key says everything its load depends on. */
type DataCache = {
  /** Follows data: loaded when it is subscribed to and not there yet (or old), and again after a change. */
  watch<T>(key: readonly unknown[], load: Load<T>): Watch<DataState<T>>;
  /** Data, once: what is there and not old, else loaded. */
  load<T>(key: readonly unknown[], load: Load<T>): Promise<T>;
  /** Tells that all of it is old. */
  onStale(listener: () => void): () => void;
  /** Loads what is watched again, the rest when it is asked for. */
  refresh(): Promise<void>;
  /** Follows the network (what is old loads again once it is back), until the function it returns is called. */
  connect(): () => void;
};

const STALE_TIME = 30_000;

/** A key as a text: the same for equal keys. */
const keyText = (key: readonly unknown[]): string => hashKey(key);

/**
 * The cache of the data, TanStack Query's core, of which nothing outside this file knows.
 *
 * A change makes all of it old: the server's rules and formulas may have changed any other record, which no view can know.
 */
function createDataCache(): DataCache {
  const client = new QueryClient({
    defaultOptions: { queries: { refetchOnWindowFocus: false, staleTime: STALE_TIME } },
  });
  const listeners = new Set<() => void>();

  return {
    watch: (key, load) => watchOf(client, key, load),
    load: (key, load) => client.fetchQuery({ queryKey: key, queryFn: ({ signal }) => load(signal) }),
    onStale: (listener) => {
      listeners.add(listener);

      return () => void listeners.delete(listener);
    },
    refresh: async () => {
      const done = client.invalidateQueries();

      listeners.forEach((listener) => listener());
      await done;
    },
    connect: () => {
      client.mount();

      return () => client.unmount();
    },
  };
}

function watchOf<T>(client: QueryClient, key: readonly unknown[], load: Load<T>): Watch<DataState<T>> {
  const observer = new QueryObserver<T>(client, {
    queryKey: key,
    queryFn: ({ signal }) => load(signal),
    // The state says that it loads before the first subscription has started it: no failure of an earlier load.
    _optimisticResults: 'optimistic',
  });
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
