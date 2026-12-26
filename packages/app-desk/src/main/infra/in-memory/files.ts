import type { FilesPort } from '../../ports.js';
import type { Store } from './store.js';
import { later, mayUseApp } from './store.js';

export { filesOf };

/** The apps' file contents in memory, for who may use the app. */
function filesOf(store: Store): FilesPort {
  const nameOf = (tenantId: string, appId: string, key: string) => {
    if (!mayUseApp(store, tenantId, appId)) {
      throw new Error('You may not use this app.');
    }

    return `${tenantId}/${appId}/${key}`;
  };

  return {
    upload: (tenantId, appId, key, content) =>
      later(() => {
        const name = nameOf(tenantId, appId, key);

        if (store.files.has(name)) {
          throw new Error('The resource already exists');
        }

        store.files.set(name, content);
      }),

    download: (tenantId, appId, key) =>
      later(() => {
        const content = store.files.get(nameOf(tenantId, appId, key));

        if (!content) {
          throw new Error('Object not found');
        }

        return content;
      }),

    remove: (tenantId, appId, keys) =>
      later(() => {
        for (const key of keys) {
          store.files.delete(nameOf(tenantId, appId, key));
        }
      }),
  };
}
