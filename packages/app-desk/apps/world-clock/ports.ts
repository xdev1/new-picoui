import type { AppHost } from '../../src/main/apps.js';

export type { CitiesPort, City };
export { citiesOf, NAME_LIMIT };

/** The most characters of a city's name of the user's own. */
const NAME_LIMIT = 40;

/**
 * A city of the user's: its time zone, and the user's own name for it (`''`: the time zone's city). Several may
 * have one time zone, so each has an id.
 */
type City = {
  id: string;
  timeZone: string;
  name: string;
};

/** The cities whose time the user looks at in the tenant, each a time zone: the user's own. */
type CitiesPort = {
  /** The user's cities, in the user's order: a new city is the last. */
  list(): Promise<City[]>;
  /** A new city, after the others, with a name of the user's own or `''`; resolves its id. */
  add(timeZone: string, name: string): Promise<string>;
  remove(id: string): Promise<void>;
  /** A city's name of the user's own, at most 40 characters; `''`: the time zone's city again. */
  rename(id: string, name: string): Promise<void>;
  /** The cities in a new order: all of their ids. */
  reorder(ids: readonly string[]): Promise<void>;
};

/** The user's cities on the backend the app runs on: only its adapter is loaded. */
async function citiesOf({ backend, tenant, user }: Pick<AppHost, 'backend' | 'tenant' | 'user'>): Promise<CitiesPort> {
  return backend.kind === 'supabase'
    ? (await import('./infra/supabase.js')).citiesOf(backend.client, tenant.id)
    : (await import('./infra/in-memory.js')).citiesOf(tenant.id, user.id);
}
