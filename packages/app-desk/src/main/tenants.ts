import { emptyAppFiles } from './app-files.js';
import type { AppRecord } from './apps.js';
import { client, rowsOf } from './apps.js';

export type { AppAccess, Group, Member, Tenant, TenantRole };
export {
  addMember,
  createGroup,
  createTenant,
  deleteGroup,
  installApp,
  isOperator,
  isSelfService,
  leaveTenant,
  loadAppAccess,
  loadGroups,
  loadMembers,
  loadTenantApps,
  loadTenantFacts,
  loadTenants,
  removeMember,
  renameGroup,
  renameTenant,
  setAppAccess,
  setGroupMembers,
  setRole,
  setTenantHeadlines,
  uninstallApp,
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
};

/** A tenant's group of members, which an installed app may be only for. */
type Group = {
  id: string;
  name: string;
  /** The ids of the users in it. */
  members: readonly string[];
};

/** Who an installed app is for: every member, or (`restricted`) only the administrators and the groups. */
type AppAccess = {
  restricted: boolean;
  /** The ids of the groups. */
  groups: readonly string[];
};

/** The tenants the signed-in user is a member of. */
async function loadTenants(userId: string): Promise<Tenant[]> {
  const rows = rowsOf(
    await client()
      .from('memberships')
      .select('role, tenants (id, slug, name, headline, subheadline)')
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

/** A new tenant with the user as its first administrator; its slug is made of its name. Returns the slug. */
async function createTenant(name: string): Promise<string> {
  const slug = name.trim().toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

  if (!/^[a-z]/.test(slug)) {
    throw new Error('The name must start with a letter.');
  }

  const { error } = await client().rpc('create_tenant', { slug, name: name.trim() });

  if (error) {
    throw new Error(error.code === '23505' ? `A workspace "${slug}" exists already.` : error.message);
  }

  return slug;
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

async function loadMembers(tenantId: string): Promise<Member[]> {
  return rowsOf(await client().rpc('tenant_members', { tenant: tenantId })) as Member[];
}

async function addMember(tenantId: string, email: string): Promise<void> {
  const { error } = await client().rpc('add_member', { tenant: tenantId, email: email.trim() });

  if (error) {
    throw new Error(error.message);
  }
}

async function setRole(tenantId: string, userId: string, role: TenantRole): Promise<void> {
  rowsOf(
    await client().from('memberships').update({ role }).eq('tenant_id', tenantId).eq('user_id', userId).select('role'),
  );
}

/** Makes a member a former one, who reaches nothing of the tenant; adding them again undoes it. */
async function removeMember(tenantId: string, userId: string): Promise<void> {
  rowsOf(
    await client()
      .from('memberships')
      .update({ removed_at: new Date().toISOString(), role: 'member' })
      .eq('tenant_id', tenantId)
      .eq('user_id', userId)
      .select('role'),
  );
}

/** A tenant's groups, by their names. */
async function loadGroups(tenantId: string): Promise<Group[]> {
  const rows = rowsOf(
    await client().from('groups').select('id, name, group_members (user_id)').eq('tenant_id', tenantId).order('name'),
  ) as unknown as readonly { id: string; name: string; group_members: readonly { user_id: string }[] }[];

  return rows.map(({ id, name, group_members }) => ({ id, name, members: group_members.map((row) => row.user_id) }));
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

/** Makes exactly these users the group's members. */
async function setGroupMembers(tenantId: string, group: Group, userIds: readonly string[]): Promise<void> {
  const gone = group.members.filter((id) => !userIds.includes(id));
  const added = userIds.filter((id) => !group.members.includes(id));

  if (gone.length > 0) {
    rowsOf(await client().from('group_members').delete().eq('group_id', group.id).in('user_id', gone).select());
  }

  if (added.length > 0) {
    rowsOf(
      await client()
        .from('group_members')
        .insert(added.map((user_id) => ({ tenant_id: tenantId, group_id: group.id, user_id })))
        .select(),
    );
  }
}

/** Who each installed app of a tenant is for, by the app's id. */
async function loadAppAccess(tenantId: string): Promise<Map<string, AppAccess>> {
  const rows = rowsOf(
    await client()
      .from('tenant_apps')
      .select('app_id, restricted, tenant_app_groups (group_id)')
      .eq('tenant_id', tenantId),
  ) as unknown as readonly {
    app_id: string;
    restricted: boolean;
    tenant_app_groups: readonly { group_id: string }[];
  }[];

  return new Map(
    rows.map((row) => [
      row.app_id,
      { restricted: row.restricted, groups: row.tenant_app_groups.map(({ group_id }) => group_id) },
    ]),
  );
}

async function setAppAccess(tenantId: string, appId: string, access: AppAccess): Promise<void> {
  const { error } = await client().rpc('set_app_access', {
    tenant: tenantId,
    app: appId,
    restricted: access.restricted,
    groups: access.groups,
  });

  if (error) {
    throw new Error(error.message);
  }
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

async function renameTenant(tenantId: string, name: string): Promise<void> {
  rowsOf(await client().from('tenants').update({ name }).eq('id', tenantId).select('id'));
}
