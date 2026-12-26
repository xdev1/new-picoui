import { emptyAppFiles } from './app-files.js';
import type { AppRecord } from './apps.js';
import { client, rowsOf } from './apps.js';

export type { AppAccess, Group, GroupName, Member, MemberStatus, NewTenant, Page, Tenant, TenantRole };
export {
  addGroupMembers,
  addMember,
  createGroup,
  createTenant,
  deleteGroup,
  findGroups,
  findMembers,
  installApp,
  isOperator,
  isSelfService,
  leaveTenant,
  loadAppAccess,
  loadMyGroups,
  loadTenantApps,
  loadTenantCounts,
  loadTenantFacts,
  loadTenants,
  removeGroupMember,
  removeGroupMembers,
  removeMembers,
  renameGroup,
  renameTenant,
  saveMember,
  setAppAccess,
  setRoles,
  setTenantHeadlines,
  setTenantKeepsApps,
  setTenantLocale,
  slugErrorOf,
  slugOf,
  uninstallApp,
};

/** The first segments of the shell's own URLs, which no tenant has. */
const reservedSlugs: readonly string[] = ['desk', 'apps', 'assets', 'sample-apps', 'src', 'node_modules'];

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

/** The tenants the signed-in user is a member of. */
async function loadTenants(userId: string): Promise<Tenant[]> {
  const rows = rowsOf(
    await client()
      .from('memberships')
      .select(
        'role, tenants (id, slug, name, headline, subheadline, navigation, keep_apps_open, language, region, time_zone)',
      )
      .eq('user_id', userId)
      .is('removed_at', null),
  ) as unknown as readonly { role: TenantRole; tenants: Omit<Tenant, 'role'> }[];

  return rows
    .map(({ role, tenants }) => ({ ...tenants, role }))
    .sort((first, second) => first.name.localeCompare(second.name));
}

async function isOperator(): Promise<boolean> {
  return rowsOf(await client().from('operators').select('user_id')).length > 0;
}

/** Whether every signed-in user may create a tenant. */
async function isSelfService(): Promise<boolean> {
  const rows = rowsOf(await client().from('instance_settings').select('self_service'));

  return rows.some((row) => row.self_service === true);
}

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

/** A new tenant with the user as its first administrator. */
async function createTenant(tenant: NewTenant): Promise<void> {
  const { error } = await client().rpc('create_tenant', {
    slug: tenant.slug,
    name: tenant.name,
    headline: tenant.headline,
    subheadline: tenant.subheadline,
    keep_apps_open: tenant.keep_apps_open,
    language: tenant.language,
    region: tenant.region,
    time_zone: tenant.time_zone,
  });

  if (error) {
    throw new Error(error.code === '23505' ? `A workspace "${tenant.slug}" exists already.` : error.message);
  }
}

/** The apps a tenant has installed. */
async function loadTenantApps(tenantId: string): Promise<AppRecord[]> {
  const rows = rowsOf(
    await client().from('tenant_apps').select('apps (id, name, description, icon, module, admin)').eq(
      'tenant_id',
      tenantId,
    ),
  ) as unknown as readonly { apps: AppRecord }[];

  return rows.map(({ apps }) => apps).sort((first, second) => first.name.localeCompare(second.name));
}

/** Installs an app for a tenant, with the apps it needs. Returns the ids of what was installed. */
async function installApp(tenantId: string, appId: string): Promise<string[]> {
  return rowsOf(await client().rpc('install_app', { tenant: tenantId, app: appId })) as string[];
}

/**
 * Uninstalls an app for a tenant: the database deletes the tenant's data of the app with it, and refuses while an
 * installed app needs it. Then the shell removes the app's file contents, which the database cannot.
 */
async function uninstallApp(tenantId: string, appId: string): Promise<void> {
  const { error } = await client().rpc('uninstall_app', { tenant: tenantId, app: appId });

  if (error) {
    throw new Error(error.message);
  }

  await emptyAppFiles(tenantId, appId);
}

/** The user leaves a tenant, a former member then; the database refuses it to the only administrator. */
async function leaveTenant(tenantId: string): Promise<void> {
  const { error } = await client().rpc('leave_tenant', { tenant: tenantId });

  if (error) {
    throw new Error(error.message);
  }
}

/**
 * A page of a tenant's members and former ones whose name or email address has a text. `status`: only those;
 * `inGroup`: only a group's members; `outsideGroup`: only the members who are not in it.
 */
async function findMembers(
  tenantId: string,
  asked: PageQuery<'name' | 'email' | 'role' | 'added' | 'seen'> & {
    status?: MemberStatus | '';
    /** Only those whose name has this text. */
    name?: string;
    inGroup?: string;
    outsideGroup?: string;
  } = {},
): Promise<Page<Member>> {
  const { status = '', name = '', inGroup, outsideGroup, ...page } = asked;

  const rows = rowsOf(
    await client().rpc('find_members', {
      tenant: tenantId,
      status,
      named: name,
      ...(inGroup ? { in_group: inGroup } : {}),
      ...(outsideGroup ? { outside_group: outsideGroup } : {}),
      ...page,
    }),
  ) as readonly (Member & { total: number })[];

  return { rows: rows.map(({ total: _, ...member }) => member), total: Number(rows[0]?.total ?? 0) };
}

async function addMember(tenantId: string, email: string): Promise<void> {
  const { error } = await client().rpc('add_member', { tenant: tenantId, email: email.trim() });

  if (error) {
    throw new Error(error.message);
  }
}

/** Saves a member's role and the groups they are in (their ids), together. */
async function saveMember(
  tenantId: string,
  userId: string,
  role: TenantRole,
  groupIds: readonly string[],
): Promise<void> {
  const { error } = await client().rpc('save_member', { tenant: tenantId, member: userId, role, groups: groupIds });

  if (error) {
    throw new Error(error.message);
  }
}

/** Makes members former ones, who reach nothing of the tenant; adding them again undoes it. */
async function removeMembers(tenantId: string, userIds: readonly string[]): Promise<void> {
  rowsOf(
    await client()
      .from('memberships')
      .update({ removed_at: new Date().toISOString(), role: 'member' })
      .eq('tenant_id', tenantId)
      .in('user_id', userIds)
      .select('role'),
  );
}

/** Gives members a role. */
async function setRoles(tenantId: string, userIds: readonly string[], role: TenantRole): Promise<void> {
  rowsOf(
    await client()
      .from('memberships')
      .update({ role })
      .eq('tenant_id', tenantId)
      .in('user_id', userIds)
      .is('removed_at', null)
      .select('role'),
  );
}

/** A page of a tenant's groups whose name has a text. */
async function findGroups(tenantId: string, asked: PageQuery<'name' | 'size'> = {}): Promise<Page<Group>> {
  const rows = rowsOf(await client().rpc('find_groups', { tenant: tenantId, ...asked })) as readonly {
    id: string;
    name: string;
    size: number;
    first_members: readonly string[];
    total: number;
  }[];

  return {
    rows: rows.map(({ id, name, size, first_members }) => ({
      id,
      name,
      size: Number(size),
      firstMembers: first_members,
    })),
    total: Number(rows[0]?.total ?? 0),
  };
}

/** The groups a user is in, in a tenant. */
async function loadMyGroups(tenantId: string, userId: string): Promise<GroupName[]> {
  const rows = rowsOf(
    await client().from('group_members').select('groups (id, name)').eq('tenant_id', tenantId).eq('user_id', userId),
  ) as unknown as readonly { groups: GroupName }[];

  return rows.map(({ groups }) => groups).sort((first, second) => first.name.localeCompare(second.name));
}

async function createGroup(tenantId: string, name: string): Promise<void> {
  const { error } = await client().from('groups').insert({ tenant_id: tenantId, name: name.trim() });

  if (error) {
    throw new Error(error.code === '23505' ? `A group "${name.trim()}" exists already.` : error.message);
  }
}

async function renameGroup(groupId: string, name: string): Promise<void> {
  const { error } = await client().from('groups').update({ name: name.trim() }).eq('id', groupId);

  if (error) {
    throw new Error(error.code === '23505' ? `A group "${name.trim()}" exists already.` : error.message);
  }
}

/** Deletes a group; an app that was only for it stays restricted, for the administrators. */
async function deleteGroup(groupId: string): Promise<void> {
  rowsOf(await client().from('groups').delete().eq('id', groupId).select('id'));
}

/** Puts members of the tenant into a group; one who is in it stays. */
async function addGroupMembers(tenantId: string, groupId: string, userIds: readonly string[]): Promise<void> {
  if (userIds.length > 0) {
    rowsOf(
      await client()
        .from('group_members')
        .upsert(userIds.map((user_id) => ({ tenant_id: tenantId, group_id: groupId, user_id })), {
          ignoreDuplicates: true,
        })
        .select(),
    );
  }
}

/** Takes members out of a group. */
async function removeGroupMembers(groupId: string, userIds: readonly string[]): Promise<void> {
  rowsOf(await client().from('group_members').delete().eq('group_id', groupId).in('user_id', userIds).select());
}

/** Takes a member out of a group. */
async function removeGroupMember(groupId: string, userId: string): Promise<void> {
  rowsOf(await client().from('group_members').delete().eq('group_id', groupId).eq('user_id', userId).select());
}

/** Who each installed app of a tenant is for, by the app's id. */
async function loadAppAccess(tenantId: string): Promise<Map<string, AppAccess>> {
  const rows = rowsOf(
    await client()
      .from('tenant_apps')
      .select('app_id, restricted, tenant_app_groups (groups (id, name))')
      .eq('tenant_id', tenantId),
  ) as unknown as readonly {
    app_id: string;
    restricted: boolean;
    tenant_app_groups: readonly { groups: GroupName }[];
  }[];

  return new Map(
    rows.map((row) => [
      row.app_id,
      { restricted: row.restricted, groups: row.tenant_app_groups.map(({ groups }) => groups) },
    ]),
  );
}

/** Says who an installed app is for: every member, or only the groups of these ids (and the administrators). */
async function setAppAccess(
  tenantId: string,
  appId: string,
  restricted: boolean,
  groupIds: readonly string[],
): Promise<void> {
  const { error } = await client().rpc('set_app_access', {
    tenant: tenantId,
    app: appId,
    restricted,
    groups: restricted ? groupIds : [],
  });

  if (error) {
    throw new Error(error.message);
  }
}

/** A tenant's numbers: its members, its administrators, its former members and its groups. */
async function loadTenantCounts(
  tenantId: string,
): Promise<{ members: number; administrators: number; former: number; groups: number }> {
  const [counts] = rowsOf(await client().rpc('tenant_counts', { tenant: tenantId })) as readonly {
    members: number;
    administrators: number;
    former: number;
    groups: number;
  }[];

  return {
    members: Number(counts?.members ?? 0),
    administrators: Number(counts?.administrators ?? 0),
    former: Number(counts?.former ?? 0),
    groups: Number(counts?.groups ?? 0),
  };
}

/** What a tenant's overview shows beyond what the shell has of it. */
async function loadTenantFacts(tenantId: string): Promise<{ created_at: string }> {
  const [facts] = rowsOf(await client().from('tenants').select('created_at').eq('id', tenantId));

  if (!facts) {
    throw new Error('There is no such workspace.');
  }

  return facts;
}

/** A tenant's new name; its part of the URL stays, so its links do. */
/** A tenant's own texts of the top bar; `''` for the shell's. */
async function setTenantHeadlines(
  tenantId: string,
  texts: Partial<Pick<Tenant, 'headline' | 'subheadline'>>,
): Promise<void> {
  rowsOf(await client().from('tenants').update(texts).eq('id', tenantId).select('id'));
}

/** Whether a tenant's members keep the apps they opened; a member's own setting comes first. */
async function setTenantKeepsApps(tenantId: string, keep: boolean): Promise<void> {
  rowsOf(await client().from('tenants').update({ keep_apps_open: keep }).eq('id', tenantId).select('id'));
}

/** The language, the formats and the time zone of a tenant's members who chose none of their own. */
async function setTenantLocale(
  tenantId: string,
  locale: Partial<Pick<Tenant, 'language' | 'region' | 'time_zone'>>,
): Promise<void> {
  rowsOf(await client().from('tenants').update(locale).eq('id', tenantId).select('id'));
}

async function renameTenant(tenantId: string, name: string): Promise<void> {
  rowsOf(await client().from('tenants').update({ name }).eq('id', tenantId).select('id'));
}
