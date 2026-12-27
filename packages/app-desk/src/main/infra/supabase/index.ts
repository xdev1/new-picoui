import type { Backend } from '../../ports.js';
import { dashboardOf, navigationOf, profilesOf, settingsOf } from './account.js';
import { authOf } from './auth.js';
import { catalogOf } from './catalog.js';
import { createSupabaseClient } from './client.js';
import { eventsOf } from './events.js';
import { filesOf } from './files.js';
import { groupsOf, membersOf, tenantsOf } from './tenants.js';

export { createBackend };

/** The backend on a Supabase instance; `null` while `.env.local` does not name one. */
function createBackend(): Backend | null {
  const client = createSupabaseClient();

  return client && {
    auth: authOf(client),
    tenants: tenantsOf(client),
    members: membersOf(client),
    groups: groupsOf(client),
    catalog: catalogOf(client),
    profiles: profilesOf(client),
    settings: settingsOf(client),
    navigation: navigationOf(client),
    dashboard: dashboardOf(client),
    events: eventsOf(client),
    files: filesOf(client),
    apps: { kind: 'supabase', client },
  };
}
