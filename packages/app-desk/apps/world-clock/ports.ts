import type { AppHost } from '../../src/main/apps.js';

export type { CitiesPort };
export { citiesOf };

/** The cities whose time the user looks at in the tenant, each a time zone: the user's own. */
type CitiesPort = {
  /** The time zones of the user's cities, in the order they were added. */
  list(): Promise<string[]>;
  /** A new city; one that is there already is refused. */
  add(timeZone: string): Promise<void>;
  remove(timeZone: string): Promise<void>;
};

/** The user's cities on the backend the app runs on: only its adapter is loaded. */
async function citiesOf({ backend, tenant, user }: Pick<AppHost, 'backend' | 'tenant' | 'user'>): Promise<CitiesPort> {
  return backend.kind === 'supabase'
    ? (await import('./infra/supabase.js')).citiesOf(backend.client, tenant.id)
    : (await import('./infra/in-memory.js')).citiesOf(tenant.id, user.id);
}
