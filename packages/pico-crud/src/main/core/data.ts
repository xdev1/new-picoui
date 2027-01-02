import type { QueryClient } from '@tanstack/react-query';

import type { AnyResource, RecordId, ResourceRecord } from '../api.js';

export { dataChanged, LIST_STALE_TIME, onDataChange, ROOT_KEY, recordQuery, referenceQuery };

const ROOT_KEY = 'pico-crud';

// A list shows at once when the user comes back within this time; after a change it is loaded again in any case.
const LIST_STALE_TIME = 30_000;

type Batch = { ids: Set<RecordId>; records: Promise<readonly ResourceRecord[]> };

const listeners = new WeakMap<QueryClient, Set<() => void>>();
const batches = new WeakMap<QueryClient, Map<string, Batch>>();

function onDataChange(client: QueryClient, listener: () => void): () => void {
  const all = listeners.get(client) ?? new Set();

  listeners.set(client, all.add(listener));

  return () => void all.delete(listener);
}

// A change may touch any record (a server's rules), so everything cached is stale.
function dataChanged(client: QueryClient): void {
  void client.invalidateQueries({ queryKey: [ROOT_KEY] });
  listeners.get(client)?.forEach((listener) => listener());
}

const recordQuery = (resource: AnyResource, id: string) => ({
  queryKey: [ROOT_KEY, resource.name, 'record', id],
  // `null`: there is none (a query's data is never `undefined`).
  queryFn: async ({ signal }: { signal: AbortSignal }) => await resource.data.get(id, signal) ?? null,
});

// The records that are asked for in one tick are loaded by one `getMany`.
function loadInBatch(client: QueryClient, resource: AnyResource, id: RecordId, signal: AbortSignal) {
  const open = batches.get(client) ?? new Map<string, Batch>();
  let batch = open.get(resource.name);

  batches.set(client, open);

  if (batch === undefined) {
    const ids = new Set<RecordId>();

    batch = {
      ids,
      records: Promise.resolve().then(() => {
        open.delete(resource.name);

        return resource.data.getMany([...ids], signal);
      }),
    };
    open.set(resource.name, batch);
  }

  batch.ids.add(id);

  return batch.records;
}

/** A referenced record, for its title. */
const referenceQuery = (client: QueryClient, resource: AnyResource, id: RecordId) => ({
  queryKey: [ROOT_KEY, resource.name, 'reference', String(id)],
  queryFn: async ({ signal }: { signal: AbortSignal }) =>
    (await loadInBatch(client, resource, id, signal)).find((each) => String(each.id) === String(id)) ?? null,
  staleTime: LIST_STALE_TIME,
});
