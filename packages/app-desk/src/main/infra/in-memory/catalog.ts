import type { CatalogPort } from '../../ports.js';
import type { Store } from './store.js';
import { installFixedApps, later, signedIn } from './store.js';

export { catalogOf };

/** The catalog in memory, written only by an operator. */
function catalogOf(store: Store): CatalogPort {
  const operator = () => {
    if (!store.operators.has(signedIn(store))) {
      throw new Error('Only operators change the catalog.');
    }
  };

  return {
    list: () => later(() => store.apps.toSorted((first, second) => first.name.localeCompare(second.name))),

    // An app without an adapter for the page's memory is registered too: it says so when it is opened.
    register: (app) =>
      later(() => {
        operator();

        if (store.apps.some(({ id }) => id === app.id)) {
          throw new Error(`An app "${app.id}" is registered already.`);
        }

        const missing = app.dependencies.find((needed) => !store.apps.some(({ id }) => id === needed));

        if (missing !== undefined) {
          throw new Error(`It needs the app "${missing}", which is not registered.`);
        }

        store.apps.push({ ...app });
        installFixedApps(store);
      }),

    remove: (appId) =>
      later(() => {
        operator();

        if (store.apps.some(({ dependencies }) => dependencies.includes(appId))) {
          throw new Error('Another app of the catalog needs it.');
        }

        store.apps = store.apps.filter(({ id }) => id !== appId);
        store.tenantApps = store.tenantApps.filter(({ app_id }) => app_id !== appId);
      }),
  };
}
