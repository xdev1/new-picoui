import type { SupabaseClient } from '@supabase/supabase-js';

import type { AppRecord } from '../../apps.js';
import type { GroupsPort, MembersPort, TenantsPort } from '../../ports.js';
import type { GroupName, Member, Tenant, TenantRole } from '../../tenants.js';
import { rowsOf, voidOf } from './client.js';
import { emptyAppFiles } from './files.js';

export { groupsOf, membersOf, tenantsOf };

/** 23505: Postgres' unique violation. */
const UNIQUE_VIOLATION = '23505';

/** The tables `tenants`, `memberships` and `tenant_apps`, and the functions that write them. */
function tenantsOf(client: SupabaseClient): TenantsPort {
  return {
    async list(userId) {
      const rows = rowsOf(
        await client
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
    },

    async isOperator() {
      return rowsOf(await client.from('operators').select('user_id')).length > 0;
    },

    async instance() {
      const [row] = rowsOf(await client.from('instance_settings').select('workspaces, apps, self_service'));

      return {
        workspaces: row?.workspaces === 'one' ? 'one' : 'many',
        apps: row?.apps === 'bundle' ? 'bundle' : 'catalog',
        selfService: row?.self_service === true,
      };
    },

    async create(tenant) {
      voidOf(
        await client.rpc('create_tenant', {
          slug: tenant.slug,
          name: tenant.name,
          headline: tenant.headline,
          subheadline: tenant.subheadline,
          keep_apps_open: tenant.keep_apps_open,
          language: tenant.language,
          region: tenant.region,
          time_zone: tenant.time_zone,
        }),
        { [UNIQUE_VIOLATION]: `A workspace "${tenant.slug}" exists already.` },
      );
    },

    async leave(tenantId) {
      voidOf(await client.rpc('leave_tenant', { tenant: tenantId }));
    },

    async counts(tenantId) {
      const [counts] = rowsOf(await client.rpc('tenant_counts', { tenant: tenantId })) as readonly {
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
    },

    async facts(tenantId) {
      const [facts] = rowsOf(await client.from('tenants').select('created_at').eq('id', tenantId));

      if (!facts) {
        throw new Error('There is no such workspace.');
      }

      return facts;
    },

    async update(tenantId, changes) {
      rowsOf(await client.from('tenants').update(changes).eq('id', tenantId).select('id'));
    },

    async apps(tenantId) {
      // The row-level rule gives only the apps the user may use.
      const rows = rowsOf(
        await client.from('tenant_apps').select(
          'apps (id, name, description, icon, module, admin, fileHandlers:file_handlers)',
        ).eq(
          'tenant_id',
          tenantId,
        ),
      ) as unknown as readonly { apps: AppRecord }[];

      return rows.map(({ apps }) => apps).sort((first, second) => first.name.localeCompare(second.name));
    },

    async install(tenantId, appId) {
      return rowsOf(await client.rpc('install_app', { tenant: tenantId, app: appId })) as string[];
    },

    async uninstall(tenantId, appId) {
      // The database deletes the tenant's data of the app with it.
      voidOf(await client.rpc('uninstall_app', { tenant: tenantId, app: appId }));

      // The file contents here: Supabase refuses to delete objects by SQL.
      await emptyAppFiles(client, tenantId, appId);
    },

    async appAccess(tenantId) {
      const rows = rowsOf(
        await client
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
    },

    async setAppAccess(tenantId, appId, restricted, groupIds) {
      voidOf(
        await client.rpc('set_app_access', {
          tenant: tenantId,
          app: appId,
          restricted,
          groups: restricted ? groupIds : [],
        }),
      );
    },
  };
}

/** A tenant's members: paged, searched and sorted by the database (`find_members()`). */
function membersOf(client: SupabaseClient): MembersPort {
  return {
    async find(tenantId, asked = {}) {
      const { status = '', name = '', inGroup, outsideGroup, ...page } = asked;

      const rows = rowsOf(
        await client.rpc('find_members', {
          tenant: tenantId,
          status,
          named: name,
          ...(inGroup ? { in_group: inGroup } : {}),
          ...(outsideGroup ? { outside_group: outsideGroup } : {}),
          ...page,
        }),
      ) as readonly (Member & { total: number })[];

      return { rows: rows.map(({ total: _, ...member }) => member), total: Number(rows[0]?.total ?? 0) };
    },

    async add(tenantId, email) {
      voidOf(await client.rpc('add_member', { tenant: tenantId, email: email.trim() }));
    },

    async save(tenantId, userId, role, groupIds) {
      voidOf(await client.rpc('save_member', { tenant: tenantId, member: userId, role, groups: groupIds }));
    },

    async remove(tenantId, userIds) {
      rowsOf(
        await client
          .from('memberships')
          .update({ removed_at: new Date().toISOString(), role: 'member' })
          .eq('tenant_id', tenantId)
          .in('user_id', userIds)
          .select('role'),
      );
    },

    async setRoles(tenantId, userIds, role) {
      rowsOf(
        await client
          .from('memberships')
          .update({ role })
          .eq('tenant_id', tenantId)
          .in('user_id', userIds)
          .is('removed_at', null)
          .select('role'),
      );
    },
  };
}

/** A tenant's groups: paged, searched and sorted by the database (`find_groups()`). */
function groupsOf(client: SupabaseClient): GroupsPort {
  return {
    async find(tenantId, asked = {}) {
      const rows = rowsOf(await client.rpc('find_groups', { tenant: tenantId, ...asked })) as readonly {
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
    },

    async ofUser(tenantId, userId) {
      const rows = rowsOf(
        await client.from('group_members').select('groups (id, name)').eq('tenant_id', tenantId).eq('user_id', userId),
      ) as unknown as readonly { groups: GroupName }[];

      return rows.map(({ groups }) => groups).sort((first, second) => first.name.localeCompare(second.name));
    },

    async create(tenantId, name) {
      voidOf(await client.from('groups').insert({ tenant_id: tenantId, name: name.trim() }), {
        [UNIQUE_VIOLATION]: `A group "${name.trim()}" exists already.`,
      });
    },

    async rename(groupId, name) {
      voidOf(await client.from('groups').update({ name: name.trim() }).eq('id', groupId), {
        [UNIQUE_VIOLATION]: `A group "${name.trim()}" exists already.`,
      });
    },

    async delete(groupId) {
      rowsOf(await client.from('groups').delete().eq('id', groupId).select('id'));
    },

    async addMembers(tenantId, groupId, userIds) {
      if (userIds.length > 0) {
        rowsOf(
          await client
            .from('group_members')
            .upsert(userIds.map((user_id) => ({ tenant_id: tenantId, group_id: groupId, user_id })), {
              ignoreDuplicates: true,
            })
            .select(),
        );
      }
    },

    async removeMembers(groupId, userIds) {
      rowsOf(await client.from('group_members').delete().eq('group_id', groupId).in('user_id', userIds).select());
    },
  };
}
