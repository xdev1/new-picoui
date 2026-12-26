import type { AppEvent } from '../../apps.js';
import type { NewAppRecord, StoredSettings } from '../../ports.js';
import type { Tenant, TenantRole } from '../../tenants.js';

export type { Account, Store };
export { adminOf, createStore, isAdmin, isMember, later, mayUseApp, nameOf, newId, signedIn };

/** An account, with what its profile shows. */
type Account = {
  id: string;
  email: string;
  password: string;
  name: string;
  /** The URL of its picture; `''`: none. */
  picture: string;
  /** Its last sign-in, an ISO time; `null`: never. */
  lastSeen: string | null;
};

/** Everything the backend keeps, in the page's memory: gone with the page. */
type Store = {
  accounts: Account[];
  /** The id of the signed-in account; `null`: nobody. */
  userId: string | null;
  operators: Set<string>;
  selfService: boolean;
  tenants: (Omit<Tenant, 'role'> & { created_at: string })[];
  memberships: {
    tenant_id: string;
    user_id: string;
    role: TenantRole;
    removed_at: string | null;
    added_at: string | null;
    added_by: string | null;
  }[];
  groups: { id: string; tenant_id: string; name: string }[];
  groupMembers: { group_id: string; user_id: string }[];
  /** The catalog. */
  apps: NewAppRecord[];
  /** The installed apps, each with who it is for. */
  tenantApps: { tenant_id: string; app_id: string; restricted: boolean; groups: string[] }[];
  /** By the user's id. */
  settings: Map<string, StoredSettings>;
  /** The pinned apps, by the tenant's id, `/` and the user's. */
  pins: Map<string, string[]>;
  events: (AppEvent & { tenantId: string })[];
  recipients: { eventId: string; userId: string; read: boolean }[];
  /** The apps' file contents, by the tenant's id, the app's and the key, a `/` between them. */
  files: Map<string, Blob>;
};

const firstNames = [
  ['Anna', 'Ben', 'Carla', 'David', 'Elena', 'Felix', 'Greta', 'Hugo', 'Ines', 'Jonas'],
  ['Kira', 'Liam', 'Mara', 'Noah', 'Olga', 'Paul', 'Rosa', 'Sven', 'Tara', 'Viktor'],
].flat();

const lastNames = ['Keller', 'Novak', 'Lindqvist', 'Moreau', 'Okafor', 'Tanaka'] as const;
const groupNames = ['Engineering', 'Finance', 'Sales', 'Support'] as const;

const DAY = 86_400_000;

function newId(): string {
  return crypto.randomUUID();
}

/** An answer as a backend gives it: not at once, so the pages show their loading as they would. */
function later<Value>(make: () => Value): Promise<Value> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(make());
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    }, 60);
  });
}

/** The id of the signed-in account; an error without one. */
function signedIn(store: Store): string {
  if (store.userId === null) {
    throw new Error('Not signed in.');
  }

  return store.userId;
}

/** How an account is named: its profile's name, else its email address. */
function nameOf(store: Store, userId: string | null): string | null {
  const account = store.accounts.find(({ id }) => id === userId);

  return account ? account.name || account.email : null;
}

function isMember(store: Store, tenantId: string, userId = store.userId): boolean {
  return store.memberships.some(
    (membership) => membership.tenant_id === tenantId && membership.user_id === userId && !membership.removed_at,
  );
}

function isAdmin(store: Store, tenantId: string, userId = store.userId): boolean {
  return store.memberships.some(
    (membership) =>
      membership.tenant_id === tenantId
      && membership.user_id === userId
      && !membership.removed_at
      && membership.role === 'admin',
  );
}

/** The signed-in account's id, where it is an administrator of the tenant; else an error with what it may not. */
function adminOf(store: Store, tenantId: string, refusal: string): string {
  const userId = signedIn(store);

  if (!isAdmin(store, tenantId)) {
    throw new Error(refusal);
  }

  return userId;
}

/** Whether the signed-in account may use an installed app: an administrator, or one of whom the app is for. */
function mayUseApp(store: Store, tenantId: string, appId: string): boolean {
  const installed = store.tenantApps.find((app) => app.tenant_id === tenantId && app.app_id === appId);

  if (!installed || !isMember(store, tenantId)) {
    return false;
  }

  return !installed.restricted
    || isAdmin(store, tenantId)
    || store.groupMembers.some(
      ({ group_id, user_id }) => user_id === store.userId && installed.groups.includes(group_id),
    );
}

/** The made-up instance a demo starts with: a signed-in operator, two workspaces, members and groups. */
function createStore(): Store {
  const now = Date.now();
  const before = (days: number) => new Date(now - days * DAY).toISOString();

  const accountOf = (name: string, index: number): Account => ({
    id: newId(),
    email: `${name.toLowerCase().replace(' ', '.')}@example.test`,
    password: 'demo',
    name,
    picture: '',
    lastSeen: index % 7 === 6 ? null : before(index % 30),
  });

  const me = accountOf('Alex Morgan', 0);

  const others = firstNames.flatMap((first, index) =>
    lastNames.slice(0, 1 + (index % 3)).map((last) => `${first} ${last}`)
  ).map((name, index) => accountOf(name, index + 1));

  const tenantOf = (slug: string, name: string, days: number): Store['tenants'][number] => ({
    id: newId(),
    slug,
    name,
    headline: '',
    subheadline: '',
    navigation: [],
    keep_apps_open: true,
    language: 'en',
    region: 'language',
    time_zone: '',
    created_at: before(days),
  });

  const acme = tenantOf('acme', 'Acme', 400);
  const globex = tenantOf('globex', 'Globex', 90);
  const groups = groupNames.map((name) => ({ id: newId(), tenant_id: acme.id, name }));

  const membershipOf = (
    tenant: Store['tenants'][number],
    account: Account,
    role: TenantRole,
    days: number,
    by: Account | null,
    removed = false,
  ): Store['memberships'][number] => ({
    tenant_id: tenant.id,
    user_id: account.id,
    role,
    removed_at: removed ? before(days / 2) : null,
    added_at: before(days),
    added_by: by?.id ?? null,
  });

  return {
    accounts: [me, ...others],
    userId: me.id,
    operators: new Set([me.id]),
    selfService: true,
    tenants: [acme, globex],
    memberships: [
      membershipOf(acme, me, 'admin', 400, null),
      ...others.map((account, index) =>
        membershipOf(acme, account, index % 13 === 0 ? 'admin' : 'member', 380 - index * 9, me, index % 11 === 10)
      ),
      membershipOf(globex, others[0]!, 'admin', 90, null),
      membershipOf(globex, me, 'member', 60, others[0]!),
      ...others.slice(1, 6).map((account) => membershipOf(globex, account, 'member', 50, others[0]!)),
    ],
    groups,
    // Not the former members: they are in no group.
    groupMembers: others.flatMap((account, index) =>
      index % 11 === 10
        ? []
        : groups
          .filter((_, at) => index % groups.length === at || index % 5 === at)
          .map((group) => ({ group_id: group.id, user_id: account.id }))
    ),
    apps: [],
    tenantApps: [],
    settings: new Map(),
    pins: new Map(),
    events: [],
    recipients: [],
    files: new Map(),
  };
}
