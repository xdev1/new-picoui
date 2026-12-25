import type { StorageChanges, StorageSettings } from './api.js';
import type { Fetch } from './client.js';
import { createClient } from './client.js';

export type { StorageRepository };
export { createStorageRepository };

/** The storages as the administrators set them up. */
type StorageRepository = {
  readonly list: (signal?: AbortSignal) => Promise<readonly StorageSettings[]>;
  /** Changes one, or without an id makes a new one. */
  readonly save: (id: string | undefined, changes: StorageChanges) => Promise<void>;
};

/** `fetch`: the one of the app's administration. */
function createStorageRepository(fetch: Fetch): StorageRepository {
  const client = createClient(fetch);

  return {
    list: (signal) => client.get('/storages', signal),
    save: async (id, changes) => {
      await (id === undefined
        ? client.send('POST', '/storages', changes)
        : client.send('PATCH', `/storages/${id}`, changes));
    },
  };
}
