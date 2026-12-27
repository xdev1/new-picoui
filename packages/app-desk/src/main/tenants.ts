export type {
  AppAccess,
  Group,
  GroupName,
  InstanceSettings,
  Member,
  MemberStatus,
  NewTenant,
  Page,
  PageQuery,
  Tenant,
  TenantRole,
};
export { slugErrorOf, slugOf };

/** The first segments of the shell's own URLs, which no tenant has. */
const reservedSlugs: readonly string[] = ['desk', 'apps', 'assets', 'sample-apps', 'src', 'node_modules'];

/** How an instance is run: what it has of tenants and of apps. */
type InstanceSettings = {
  /** `one`: the instance is one organization, with a single tenant; `many`: any number of them. */
  workspaces: 'one' | 'many';
  /**
   * `catalog`: a tenant's administrators install and uninstall the registered apps; `bundle`: a product's fixed
   * apps, each installed in every tenant.
   */
  apps: 'catalog' | 'bundle';
  /** With `many`: whether every signed-in user may create a tenant, not only an operator. */
  selfService: boolean;
};

type TenantRole = 'admin' | 'member';

/** A tenant the user is a member of ("workspace" for the users). */
type Tenant = {
  id: string;
  /** Its part of the URL. */
  slug: string;
  name: string;
  /** Its own texts of the top bar; `''`: the shell's (its title, the tenant's name). */
  headline: string;
  subheadline: string;
  /** Where its apps are in the top bar, as its administrators saved it (`placementsOf()` reads it). */
  navigation: unknown;
  /** Whether its members' opened apps stay alive, listed in the taskbar; a member may choose otherwise. */
  keep_apps_open: boolean;
  /**
   * For its members who chose none of their own: the language, the formats (`language`: the language's) and the time
   * zone (`''`: each member's device's).
   */
  language: string;
  region: string;
  time_zone: string;
  /** The user's role in it. */
  role: TenantRole;
};

/** A member of a tenant, or a former one (`removed`): its row stays, so what they wrote keeps its author. */
type Member = {
  user_id: string;
  name: string;
  /** The URL of their picture; `''`: none. */
  picture: string;
  email: string;
  role: TenantRole;
  removed: boolean;
  /** The names of the groups they are in. */
  groups: readonly string[];
  /** When they were added (an ISO time), who added them (a name) and their last sign-in: only for administrators. */
  added_at: string | null;
  added_by: string | null;
  last_seen: string | null;
};

/** What a member is in a tenant; `current`: a member of any role. */
type MemberStatus = TenantRole | 'former' | 'current';

/** A tenant's group of members, which an installed app may be only for. */
type Group = {
  id: string;
  name: string;
  /** How many members it has. */
  size: number;
  /** The names of its first five members. */
  firstMembers: readonly string[];
};

/** A group as others name it. */
type GroupName = { id: string; name: string };

/** Who an installed app is for: every member, or (`restricted`) only the administrators and the groups. */
type AppAccess = {
  restricted: boolean;
  groups: readonly GroupName[];
};

/** A page of a list that the database searches and sorts, and how many entries the whole list has. */
type Page<Row> = { rows: Row[]; total: number };

/** Which page of a list: what it is searched for, its order, and its place. */
type PageQuery<Sort extends string> = {
  query?: string;
  sort?: Sort;
  descending?: boolean;
  skip?: number;
  take?: number;
};

/** What a new tenant is made with. */
type NewTenant = Pick<
  Tenant,
  'slug' | 'name' | 'headline' | 'subheadline' | 'keep_apps_open' | 'language' | 'region' | 'time_zone'
>;

/** The slug made of a tenant's name: "Chat test" is `chat-test`; `''` where the name has nothing for one. */
function slugOf(name: string): string {
  return name.trim().toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^[-0-9]+|-+$/g, '');
}

/** Why a text is no slug, or `''`: the database's rule, to say it before the request. */
function slugErrorOf(slug: string): string {
  if (!/^[a-z][a-z0-9-]*$/.test(slug)) {
    return 'Lowercase letters, digits and hyphens, a letter first.';
  }

  return reservedSlugs.includes(slug) ? `"${slug}" is reserved.` : '';
}
