import { appRecordOf } from '../../apps.js';
import type { Backend } from '../../ports.js';
import { navigationOf, profilesOf, settingsOf } from './account.js';
import { authOf } from './auth.js';
import { catalogOf } from './catalog.js';
import { eventsOf } from './events.js';
import { filesOf } from './files.js';
import type { Store } from './store.js';
import { createStore } from './store.js';
import { groupsOf, membersOf, tenantsOf } from './tenants.js';

export { createBackend };

/** The apps the made-up instance starts with, by their folders: those with an adapter for the page's memory. */
const demoApps: readonly string[] = ['chat', 'files', 'notes', 'organizer', 'world-clock'];

/** An app's module: its source while the development server serves it, else the file the build made of it. */
function moduleOf(app: string): string {
  return import.meta.env.DEV ? `/apps/${app}/index.ts` : `${import.meta.env.BASE_URL}apps/${app}.js`;
}

/**
 * Registers the demo's apps, as an operator would, and installs them in the first workspace. A module that does
 * not load is left out.
 */
async function registerDemoApps(store: Store): Promise<void> {
  const [tenant] = store.tenants;

  for (const module of demoApps.map(moduleOf)) {
    try {
      const app = await appRecordOf(module);

      store.apps.push(app);

      if (tenant) {
        store.tenantApps.push({ tenant_id: tenant.id, app_id: app.id, restricted: false, groups: [] });
      }
    } catch (error) {
      console.warn(`The app of ${module} is not in the demo.`, error);
    }
  }
}

/**
 * The backend in the page's memory, for a demo without a server: a made-up instance with a signed-in user, gone
 * with the page. It keeps the rules the database has (who may what, what is refused).
 */
async function createBackend(): Promise<Backend> {
  const store = createStore();

  await registerDemoApps(store);

  return {
    auth: authOf(store),
    tenants: tenantsOf(store),
    members: membersOf(store),
    groups: groupsOf(store),
    catalog: catalogOf(store),
    profiles: profilesOf(store),
    settings: settingsOf(store),
    navigation: navigationOf(store),
    events: eventsOf(store),
    files: filesOf(store),
    apps: { kind: 'in-memory' },
  };
}
